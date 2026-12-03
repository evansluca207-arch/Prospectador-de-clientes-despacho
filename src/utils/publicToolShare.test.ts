import test from 'node:test';
import assert from 'node:assert/strict';
import {
  build69BStrategyWhatsAppMessage,
  build69BStrategyWhatsAppUrl,
  buildDeadlineStrategyWhatsAppMessage,
  buildDeadlineStrategyWhatsAppUrl,
  buildToolShareWhatsAppUrl,
  getShareToolPayload,
  PUBLIC_APP_URL,
} from './publicToolShare';
import { WHATSAPP_NUMBER } from '../config/firmConfig';

test('share tool payload and WhatsApp fallback include required copy and public URL', () => {
  const payload = getShareToolPayload();
  assert.equal(payload.url, PUBLIC_APP_URL);
  assert.ok(payload.text.includes('LG Consultoría Jurídica & Administrativa'));
  assert.ok(payload.text.includes('SAT/IMSS'));
  assert.ok(payload.text.includes('retenciones'));
  assert.ok(payload.text.includes('69-B'));
  assert.ok(payload.text.includes('sin subir datos de clientes'));

  const waFallback = buildToolShareWhatsAppUrl();
  assert.ok(waFallback.startsWith('https://wa.me/?text='));
  const decoded = decodeURIComponent(waFallback);
  assert.ok(decoded.includes(PUBLIC_APP_URL));
  assert.ok(decoded.includes('100% anónima'));
});

test('deadline strategy WhatsApp message contains only calculated context and targets firm number', () => {
  const msg = buildDeadlineStrategyWhatsAppMessage({
    authorityName: 'SAT (Federal - Fiscal)',
    actName: 'Crédito Fiscal / Liquidación / Multa',
    primaryDays: 30,
    deadlineFormatted: '22 ene 2027',
    remainingBusinessDays: 14,
    isExpired: false,
  });

  assert.ok(msg.includes('SAT (Federal - Fiscal)'));
  assert.ok(msg.includes('Crédito Fiscal / Liquidación / Multa (30 días hábiles)'));
  assert.ok(msg.includes('22 ene 2027'));
  assert.ok(msg.includes('14 días hábiles restantes'));
  assert.equal(msg.toUpperCase().includes('RFC'), false);

  const url = buildDeadlineStrategyWhatsAppUrl({
    authorityName: 'IMSS / INFONAVIT',
    actName: 'Capital Constitutivo',
    primaryDays: 15,
    deadlineFormatted: '01 dic 2026',
    remainingBusinessDays: 0,
    isExpired: true,
  });
  assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  assert.ok(decodeURIComponent(url).includes('Plazo vencido (0 días hábiles restantes)'));
});

test('69-B strategy WhatsApp message includes only Presunto/Definitivo status without RFC or client data', () => {
  const msgPresunto = build69BStrategyWhatsAppMessage('Presunto');
  assert.ok(msgPresunto.includes('Presunto'));
  assert.ok(msgPresunto.includes('69-B'));
  assert.equal(msgPresunto.toUpperCase().includes('RFC'), false);

  const urlDefinitivo = build69BStrategyWhatsAppUrl('Definitivo');
  assert.ok(urlDefinitivo.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  const decoded = decodeURIComponent(urlDefinitivo);
  assert.ok(decoded.includes('Definitivo'));
  assert.equal(decoded.includes('CSE180412AB9'), false);
});
