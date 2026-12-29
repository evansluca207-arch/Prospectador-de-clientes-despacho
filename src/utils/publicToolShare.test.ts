import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeadlineStrategyWhatsAppMessage,
  buildDeadlineStrategyWhatsAppUrl,
  buildSanitaryCrisisWhatsAppMessage,
  buildSanitaryFinesWhatsAppMessage,
  buildSanitaryRiskWhatsAppMessage,
  buildSanitaryRiskWhatsAppUrl,
  buildToolShareWhatsAppUrl,
  getShareToolPayload,
  PUBLIC_APP_URL,
} from './publicToolShare';
import { WHATSAPP_NUMBER } from '../config/firmConfig';

test('share tool payload and WhatsApp fallback include Defensa Sanitaria copy and public URL', () => {
  const payload = getShareToolPayload();
  assert.equal(payload.url, PUBLIC_APP_URL);
  assert.ok(payload.text.includes('LG Consultoría Jurídica & Administrativa'));
  assert.ok(payload.text.includes('COFEPRIS'));
  assert.ok(payload.text.includes('Defensa Sanitaria'));
  assert.equal(payload.text.includes('69-B'), false);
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

test('sanitary defense WhatsApp helpers contain only anonymous evaluation context', () => {
  const riskMsg = buildSanitaryRiskWhatsAppMessage({
    establishmentName: 'Clínica de Medicina Estética o Spa Médico',
    riskLabel: 'Semáforo Rojo · Riesgo Alto',
    compliancePercent: 42,
    redFlagsCount: 3,
    closureAlert: true,
  });
  assert.ok(riskMsg.includes('Defensa Sanitaria'));
  assert.ok(riskMsg.includes('42%'));
  assert.ok(riskMsg.includes('suspensión/clausura'));
  assert.equal(riskMsg.toUpperCase().includes('RFC'), false);

  const riskUrl = buildSanitaryRiskWhatsAppUrl({
    establishmentName: 'Farmacia',
    riskLabel: 'Semáforo Amarillo',
    compliancePercent: 72,
    redFlagsCount: 1,
    closureAlert: false,
  });
  assert.ok(riskUrl.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));

  const finesMsg = buildSanitaryFinesWhatsAppMessage({
    infractionsCount: 2,
    totalMinUma: 4000,
    totalMaxUma: 16000,
    totalMinMxnFormatted: '$469,240.00',
    totalMaxMxnFormatted: '$1,876,960.00',
    isRecidivist: true,
  });
  assert.ok(finesMsg.includes('reincidente x2'));
  assert.ok(finesMsg.includes('16000 UMAs'));

  const crisisMsg = buildSanitaryCrisisWhatsAppMessage('clausura');
  assert.ok(crisisMsg.includes('clausura sanitaria'));
});
