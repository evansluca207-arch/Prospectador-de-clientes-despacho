import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GITHUB_RADAR_DISPATCH_URL,
  handleTriggerRadar,
  timingSafeStringEqual,
} from './triggerRadarServer.js';
import triggerRadarHandler from '../trigger-radar.js';
import type { VercelApiResponse } from './geminiServer.js';

function createMockResponse() {
  const state: {
    statusCode: number;
    headers: Record<string, string>;
    jsonBody: unknown;
  } = {
    statusCode: 200,
    headers: {},
    jsonBody: undefined,
  };

  const res: VercelApiResponse = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(body: unknown) {
      state.jsonBody = body;
    },
    setHeader(name: string, value: string) {
      state.headers[name.toLowerCase()] = value;
    },
    end() {},
  };

  return { res, state };
}

describe('api/_lib/triggerRadarServer', () => {
  it('compares PINs in constant time without false positives', () => {
    assert.equal(timingSafeStringEqual('5427', '5427'), true);
    assert.equal(timingSafeStringEqual('5427', '2026'), false);
    assert.equal(timingSafeStringEqual('5427', '54270'), false);
  });

  it('rejects missing or invalid PIN with 401 before calling GitHub', async () => {
    let called = false;
    const res = await handleTriggerRadar(
      { pin: '0000' },
      {
        env: { GITHUB_TOKEN: 'test-token', ADMIN_PIN: '5427' },
        fetchImpl: async () => {
          called = true;
          return { status: 204, ok: true, text: async () => '' };
        },
      }
    );
    assert.equal(res.status, 401);
    assert.equal(res.body.ok, false);
    assert.equal(called, false);
  });

  it('returns 503 with helpful message when GITHUB_TOKEN is missing', async () => {
    const res = await handleTriggerRadar(
      { pin: '5427' },
      { env: { ADMIN_PIN: '5427' } }
    );
    assert.equal(res.status, 503);
    assert.match(String(res.body.error), /GITHUB_TOKEN/i);
  });

  it('dispatches radar_diario.yml to GitHub and returns 200 { ok: true } on 204', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;

    const res = await handleTriggerRadar(
      { pin: '5427' },
      {
        env: { GITHUB_TOKEN: 'ghp_example_test_token', ADMIN_PIN: '5427' },
        fetchImpl: async (url, init) => {
          capturedUrl = String(url);
          capturedInit = init;
          return { status: 204, ok: true, text: async () => '' };
        },
      }
    );

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
    assert.equal(capturedUrl, GITHUB_RADAR_DISPATCH_URL);
    assert.equal(capturedInit?.method, 'POST');
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer ghp_example_test_token');
    assert.equal(headers.Accept, 'application/vnd.github+json');
    assert.deepEqual(JSON.parse(String(capturedInit?.body)), { ref: 'main' });
  });

  it('maps GitHub 403 and 404 errors into clear Spanish messages', async () => {
    const forbidden = await handleTriggerRadar(
      { pin: '5427' },
      {
        env: { GITHUB_TOKEN: 'ghp_test', ADMIN_PIN: '5427' },
        fetchImpl: async () => ({
          status: 403,
          ok: false,
          text: async () => JSON.stringify({ message: 'Resource not accessible by integration' }),
        }),
      }
    );
    assert.equal(forbidden.status, 403);
    assert.match(String(forbidden.body.error), /permisos/i);

    const notFound = await handleTriggerRadar(
      { pin: '5427' },
      {
        env: { GITHUB_TOKEN: 'ghp_test', ADMIN_PIN: '5427' },
        fetchImpl: async () => ({
          status: 404,
          ok: false,
          text: async () => JSON.stringify({ message: 'Not Found' }),
        }),
      }
    );
    assert.equal(notFound.status, 404);
    assert.match(String(notFound.body.error), /radar_diario\.yml/i);
  });

  it('rejects non-POST methods on /api/trigger-radar Vercel handler with 405', async () => {
    const { res, state } = createMockResponse();
    await triggerRadarHandler({ method: 'GET' }, res);
    assert.equal(state.statusCode, 405);
    assert.equal(state.headers['allow'], 'POST');
  });
});
