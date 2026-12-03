import test from 'node:test';
import assert from 'node:assert/strict';
import type { GoogleGenAI } from '@google/genai';
import {
  ANALIZAR_DOCUMENTO_MODEL,
  extractCleanBase64,
  handleAnalizarDocumento,
  MAX_BASE64_LENGTH,
  normalizeDocumentMimeType,
  sanitizeAnalyzedProspects,
} from './analizarDocumentoServer';

function createMockAi(responseText: string, capture?: { args?: unknown }): GoogleGenAI {
  return {
    models: {
      generateContent: async (args: unknown) => {
        if (capture) capture.args = args;
        return { text: responseText };
      },
    },
  } as unknown as GoogleGenAI;
}

test('normalizeDocumentMimeType enforces strict PDF/image allowlist', () => {
  assert.equal(normalizeDocumentMimeType('application/pdf'), 'application/pdf');
  assert.equal(normalizeDocumentMimeType('image/png'), 'image/png');
  assert.equal(normalizeDocumentMimeType('image/jpg'), 'image/jpeg');
  assert.equal(normalizeDocumentMimeType('image/webp'), 'image/webp');
  assert.equal(normalizeDocumentMimeType('text/html'), null);
  assert.equal(normalizeDocumentMimeType('application/javascript'), null);
});

test('extractCleanBase64 strips data URL prefix and rejects oversized payloads', () => {
  assert.equal(extractCleanBase64('data:image/png;base64,QUJDRA=='), 'QUJDRA==');
  assert.equal(extractCleanBase64(''), null);
  assert.equal(extractCleanBase64('not!valid@base64'), null);
  assert.equal(extractCleanBase64('A'.repeat(MAX_BASE64_LENGTH + 4)), null);
});

test('handleAnalizarDocumento rejects invalid PIN with 401', async () => {
  const res = await handleAnalizarDocumento(
    {
      pin: '0000',
      mimeType: 'application/pdf',
      base64Data: 'JVBERi0xLjQ=',
      nombreArchivo: 'edicto.pdf',
    },
    { env: { ADMIN_PIN: '5427' }, aiOverride: createMockAi('[]') }
  );

  assert.equal(res.status, 401);
  assert.equal(res.body.ok, false);
});

test('handleAnalizarDocumento rejects unsupported MIME type with 400', async () => {
  const res = await handleAnalizarDocumento(
    {
      pin: '5427',
      mimeType: 'text/plain',
      base64Data: 'SG9sYQ==',
      nombreArchivo: 'nota.txt',
    },
    { env: { ADMIN_PIN: '5427' }, aiOverride: createMockAi('[]') }
  );

  assert.equal(res.status, 400);
  assert.equal(res.body.ok, false);
});

test('handleAnalizarDocumento calls gemini-2.5-flash and returns normalized impugnable acts', async () => {
  const capture: { args?: unknown } = {};
  const mockJson = JSON.stringify([
    {
      empresa: 'CONSTRUCTORA RIVIERA MAYA SA DE CV',
      rfc: 'CRM190412AB3',
      plaza: 'Cancún',
      fuente: 'Estrados',
      urgencia: 'Alta',
      impugnable: true,
      etapa_procesal: 'Impugnable · Oficio de Observaciones SATQ',
      detalle: 'Oficio SATQ-2026-884 notificado por estrados. Plazo de 20 días hábiles para desvirtuar.',
      telefono: '998-123-4567',
      correo: 'fiscal@rivieramaya.mx',
    },
  ]);

  const res = await handleAnalizarDocumento(
    {
      pin: '5427',
      mimeType: 'image/png',
      base64Data: 'data:image/png;base64,iVBORw0KGgo=',
      nombreArchivo: 'estrados_satq.png',
    },
    {
      env: { ADMIN_PIN: '5427' },
      aiOverride: createMockAi(mockJson, capture),
      now: new Date('2026-12-03T12:00:00Z'),
    }
  );

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  const callArgs = capture.args as { model: string; contents: { parts: Array<{ inlineData?: { mimeType: string; data: string } }> } };
  assert.equal(callArgs.model, ANALIZAR_DOCUMENTO_MODEL);
  assert.equal(callArgs.contents.parts[0].inlineData?.mimeType, 'image/png');
  assert.equal(callArgs.contents.parts[0].inlineData?.data, 'iVBORw0KGgo=');

  const prospectos = res.body.prospectos as Array<Record<string, unknown>>;
  assert.equal(prospectos.length, 1);
  assert.equal(prospectos[0].empresa, 'CONSTRUCTORA RIVIERA MAYA SA DE CV');
  assert.equal(prospectos[0].plaza, 'Cancún');
  assert.equal(prospectos[0].fuente, 'Estrados');
  assert.equal(prospectos[0].urgencia, 'Alta');
  assert.equal(prospectos[0].impugnable, true);
  assert.equal(prospectos[0].fecha_deteccion, '2026-12-03');
  assert.ok(String(prospectos[0].detalle).includes('estrados_satq.png'));
});

test('sanitizeAnalyzedProspects handles empty arrays and strips code fences', () => {
  assert.deepEqual(sanitizeAnalyzedProspects('```json\n[]\n```', 'ley_ingresos.pdf'), []);
});
