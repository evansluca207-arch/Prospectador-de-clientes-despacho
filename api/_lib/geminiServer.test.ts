import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMapsPlaces,
  extractWebSources,
  formatServerGeminiError,
  handleLegalChat,
  handleLegalMaps,
  handleLegalSearch,
  parseRequestBody,
  sendVercelPost,
  type VercelApiResponse,
} from './geminiServer.js';
import healthHandler from '../health.js';
import { GoogleGenAI } from '@google/genai';

function createMockResponse() {
  const state: {
    statusCode: number;
    headers: Record<string, string>;
    jsonBody: unknown;
    ended: boolean;
  } = {
    statusCode: 200,
    headers: {},
    jsonBody: undefined,
    ended: false,
  };

  const res: VercelApiResponse = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(body: unknown) {
      state.jsonBody = body;
      state.ended = true;
    },
    setHeader(name: string, value: string) {
      state.headers[name.toLowerCase()] = value;
    },
    end() {
      state.ended = true;
    },
  };

  return { res, state };
}

describe('api/_lib/geminiServer', () => {
  it('parses JSON strings and objects safely in parseRequestBody', () => {
    assert.deepEqual(parseRequestBody('{"query":"SAT"}'), { query: 'SAT' });
    assert.deepEqual(parseRequestBody({ query: 'IMSS' }), { query: 'IMSS' });
    assert.deepEqual(parseRequestBody('not-json'), {});
    assert.deepEqual(parseRequestBody(null), {});
  });

  it('formats Gemini errors into user-friendly Spanish messages and status codes', () => {
    const missing = formatServerGeminiError(
      new Error('GEMINI_API_KEY no está configurada en el servidor.'),
      'fallback'
    );
    assert.equal(missing.status, 503);
    assert.match(missing.message, /GEMINI_API_KEY/i);

    const quota = formatServerGeminiError(new Error('429 RESOURCE_EXHAUSTED'), 'fallback');
    assert.equal(quota.status, 429);

    const invalid = formatServerGeminiError(new Error('403 API_KEY_INVALID'), 'fallback');
    assert.equal(invalid.status, 403);
  });

  it('extracts deduplicated web sources and maps places', () => {
    const webSources = extractWebSources({
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: 'https://www.sat.gob.mx', title: 'SAT' } },
              { web: { uri: 'https://www.sat.gob.mx', title: 'SAT duplicado' } },
              { web: { uri: 'https://www.dof.gob.mx', title: 'DOF' } },
            ],
          },
        },
      ],
    });
    assert.equal(webSources.length, 2);
    assert.equal(webSources[0].uri, 'https://www.sat.gob.mx');

    const places = extractMapsPlaces({
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                maps: {
                  title: 'SAT Villahermosa',
                  uri: 'https://maps.google.com/?cid=1',
                  placeAnswerSources: {
                    reviewSnippets: [{ content: 'Atención con cita previa' }],
                  },
                },
              },
            ],
          },
        },
      ],
    });
    assert.equal(places.length, 1);
    assert.equal(places[0].title, 'SAT Villahermosa');
    assert.deepEqual(places[0].reviewSnippets, ['Atención con cita previa']);
  });

  it('validates chat, search, and maps inputs before calling Gemini', async () => {
    const emptyChat = await handleLegalChat({ messages: [] });
    assert.equal(emptyChat.status, 400);

    const modelLast = await handleLegalChat({
      messages: [{ role: 'model', text: 'Hola' }],
    });
    assert.equal(modelLast.status, 400);

    const badSearch = await handleLegalSearch({ query: 'ab' });
    assert.equal(badSearch.status, 400);

    const badMaps = await handleLegalMaps({ query: 'x' });
    assert.equal(badMaps.status, 400);
  });

  it('falls back to secondary model on transient 429/503 capacity error', async () => {
    const calledModels: string[] = [];
    const fakeAi = {
      models: {
        async generateContent(args: { model: string }) {
          calledModels.push(args.model);
          if (args.model === 'gemini-4-hydrogen') {
            throw new Error('503 UNAVAILABLE');
          }
          return {
            text: 'Respuesta de orientación jurídica.',
            candidates: [],
          };
        },
      },
    } as unknown as GoogleGenAI;

    const result = await handleLegalChat(
      { messages: [{ role: 'user', text: 'Plazo para recurso de revocación' }] },
      fakeAi
    );
    assert.equal(result.status, 200);
    assert.deepEqual(calledModels, [
      'gemini-4-hydrogen',
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
    ]);
    assert.equal(result.body.model, 'gemini-3.1-flash-lite');
  });

  it('enforces HTTP methods in Vercel handlers and health endpoint', async () => {
    const { res: res405, state: state405 } = createMockResponse();
    await sendVercelPost({ method: 'GET' }, res405, handleLegalChat);
    assert.equal(state405.statusCode, 405);
    assert.equal(state405.headers['allow'], 'POST');

    const { res: resOpt, state: stateOpt } = createMockResponse();
    await sendVercelPost({ method: 'OPTIONS' }, resOpt, handleLegalChat);
    assert.equal(stateOpt.statusCode, 204);

    const { res: healthRes, state: healthState } = createMockResponse();
    healthHandler({ method: 'GET' }, healthRes);
    assert.equal(healthState.statusCode, 200);
    assert.equal((healthState.jsonBody as { ok: boolean }).ok, true);
  });
});
