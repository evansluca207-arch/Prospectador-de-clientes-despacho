import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseApiJsonResponse,
  runLegalSearchWithGemini,
  searchLegalMapsWithGemini,
  sendLegalChatWithGemini,
} from './geminiClient';

test('sendLegalChatWithGemini posts sanitized messages to /api/gemini/chat', async () => {
  let capturedUrl = '';
  let capturedBody = '';

  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({
        text: 'El recurso de revocación cuenta con un plazo de 30 días hábiles.',
        sources: [{ title: 'CFF Art. 121', uri: 'https://www.diputados.gob.mx/' }],
        model: 'gemini-4-hydrogen',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const result = await sendLegalChatWithGemini({
    messages: [
      { role: 'user', text: '¿Cuál es el plazo del recurso de revocación?' },
    ],
    useSearch: true,
    mode: 'standard',
    fetchImpl: mockFetch,
  });

  assert.equal(capturedUrl, '/api/gemini/chat');
  const parsedBody = JSON.parse(capturedBody) as {
    messages: Array<{ role: string; text: string }>;
    useSearch: boolean;
    mode: string;
  };
  assert.equal(parsedBody.messages.length, 1);
  assert.equal(parsedBody.useSearch, true);
  assert.equal(parsedBody.mode, 'standard');
  assert.ok(result.text.includes('30 días hábiles'));
  assert.equal(result.sources.length, 1);
});

test('runLegalSearchWithGemini and searchLegalMapsWithGemini call dedicated server routes', async () => {
  const urls: string[] = [];

  const mockFetch = async (input: RequestInfo | URL) => {
    const url = String(input);
    urls.push(url);
    if (url === '/api/gemini/legal-search') {
      return new Response(
        JSON.stringify({ text: 'Actualización DOF vigente.', sources: [] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({
        text: 'SAT Villahermosa en Paseo Tabasco.',
        places: [{ title: 'SAT Villahermosa', uri: 'https://maps.google.com/?cid=1', reviewSnippets: [] }],
        plaza: 'Villahermosa, Tabasco',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const searchRes = await runLegalSearchWithGemini({
    query: 'Días inhábiles SAT 2026',
    fetchImpl: mockFetch,
  });
  const mapsRes = await searchLegalMapsWithGemini({
    query: 'Oficinas SAT',
    plaza: 'villahermosa',
    fetchImpl: mockFetch,
  });

  assert.deepEqual(urls, ['/api/gemini/legal-search', '/api/gemini/maps']);
  assert.equal(searchRes.text, 'Actualización DOF vigente.');
  assert.equal(mapsRes.places.length, 1);
});

test('parseApiJsonResponse handles server JSON errors and non-JSON responses safely', async () => {
  const jsonErrRes = new Response(
    JSON.stringify({ error: 'Límite temporal alcanzado.' }),
    { status: 429, headers: { 'Content-Type': 'application/json' } }
  );

  await assert.rejects(
    () => parseApiJsonResponse(jsonErrRes, 'Error genérico'),
    /Límite temporal alcanzado\./
  );

  const htmlErrRes = new Response('<html>404 Not Found</html>', {
    status: 404,
    headers: { 'Content-Type': 'text/html' },
  });

  await assert.rejects(
    () => parseApiJsonResponse(htmlErrRes, 'Servicio temporalmente no disponible.'),
    /Servicio temporalmente no disponible\./
  );
});
