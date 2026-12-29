import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSanitaryFines,
  CRISIS_PROTOCOL_STEPS,
  DEFAULT_UMA_2026,
  evaluateSanitaryRisk,
  SANITARY_ESTABLISHMENTS,
  SANITARY_FINE_INFRACTIONS,
} from './sanitaryDefense';

test('SANITARY_ESTABLISHMENTS provides complete obligations matrix and checklists for all 9 giros', () => {
  assert.equal(SANITARY_ESTABLISHMENTS.length, 9);
  const ids = SANITARY_ESTABLISHMENTS.map((e) => e.id);
  assert.ok(ids.includes('psicologia'));
  assert.ok(ids.includes('nutricion'));
  for (const est of SANITARY_ESTABLISHMENTS) {
    assert.ok(est.name.length > 5);
    assert.ok(est.authorization.type.length > 0);
    assert.ok(est.noms.length >= 2);
    assert.ok(est.checklist.length >= 5);
    const totalWeight = est.checklist.reduce((sum, q) => sum + q.weight, 0);
    assert.equal(totalWeight, 100, `${est.id} checklist weights should total 100`);
  }
});

test('evaluateSanitaryRisk classifies pending, green, yellow, and red risk levels accurately', () => {
  const est = SANITARY_ESTABLISHMENTS.find((e) => e.id === 'estetica')!;

  const empty = evaluateSanitaryRisk('estetica', {});
  assert.equal(empty.level, 'pendiente');
  assert.equal(empty.label, 'Pendiente de evaluar');
  assert.equal(empty.answeredCount, 0);

  const allYes = Object.fromEntries(est.checklist.map((q) => [q.id, 'si' as const]));
  const green = evaluateSanitaryRisk('estetica', allYes);
  assert.equal(green.level, 'bajo');
  assert.equal(green.compliancePercent, 100);
  assert.equal(green.closureAlert, false);
  assert.equal(green.redFlags.length, 0);

  const minorIssue = { ...allYes, 'est-pub': 'no' as const };
  const yellow = evaluateSanitaryRisk('estetica', minorIssue);
  assert.equal(yellow.level, 'medio');
  assert.equal(yellow.closureAlert, false);
  assert.equal(yellow.redFlags.length, 1);

  const criticalIssue = { ...allYes, 'est-autorizacion': 'no' as const };
  const red = evaluateSanitaryRisk('estetica', criticalIssue);
  assert.equal(red.level, 'alto');
  assert.equal(red.closureAlert, true);
  assert.equal(red.redFlags[0].id, 'est-autorizacion');

  const psi = SANITARY_ESTABLISHMENTS.find((e) => e.id === 'psicologia')!;
  const psiAllYes = Object.fromEntries(psi.checklist.map((q) => [q.id, 'si' as const]));
  assert.equal(evaluateSanitaryRisk('psicologia', psiAllYes).level, 'bajo');
  assert.equal(
    evaluateSanitaryRisk('psicologia', { ...psiAllYes, 'psi-aviso': 'no' }).level,
    'alto'
  );

  const nut = SANITARY_ESTABLISHMENTS.find((e) => e.id === 'nutricion')!;
  const nutAllYes = Object.fromEntries(nut.checklist.map((q) => [q.id, 'si' as const]));
  assert.equal(evaluateSanitaryRisk('nutricion', nutAllYes).level, 'bajo');
  assert.equal(
    evaluateSanitaryRisk('nutricion', { ...nutAllYes, 'nut-suplementos': 'no' }).closureAlert,
    true
  );
});

test('calculateSanitaryFines uses UMA 2026 default, sums ranges, flags closure risk, and doubles on recidivism', () => {
  assert.equal(DEFAULT_UMA_2026, 117.31);
  assert.ok(SANITARY_FINE_INFRACTIONS.length >= 6);

  const empty = calculateSanitaryFines([]);
  assert.equal(empty.totalMinUma, 0);
  assert.equal(empty.totalMaxMxn, 0);
  assert.equal(empty.maxSeverity, 'Ninguna');

  const single = calculateSanitaryFines(['publicidad_sin_permiso'], 117.31, false);
  assert.equal(single.totalMinUma, 200);
  assert.equal(single.totalMaxUma, 2000);
  assert.equal(single.totalMinMxn, Math.round(200 * 117.31 * 100) / 100);
  assert.equal(single.totalMaxMxn, Math.round(2000 * 117.31 * 100) / 100);
  assert.equal(single.hasClosureRisk, false);
  assert.equal(single.maxSeverity, 'Media');

  const comboRecidivist = calculateSanitaryFines(
    ['sin_licencia_sanitaria', 'rpbi_manejo_irregular'],
    117.31,
    true
  );
  assert.equal(comboRecidivist.multiplier, 2);
  assert.equal(comboRecidivist.totalMinUma, (6000 + 2000) * 2);
  assert.equal(comboRecidivist.totalMaxUma, (12000 + 6000) * 2);
  assert.equal(comboRecidivist.hasClosureRisk, true);
  assert.equal(comboRecidivist.maxSeverity, 'Crítica');
});

test('CRISIS_PROTOCOL_STEPS includes both verification and closure scenarios with legal deadlines', () => {
  assert.ok(CRISIS_PROTOCOL_STEPS.verificacion.length >= 5);
  assert.ok(CRISIS_PROTOCOL_STEPS.clausura.length >= 4);
  const clausuraText = CRISIS_PROTOCOL_STEPS.clausura
    .map((s) => `${s.badge} ${s.title} ${s.detail}`)
    .join(' ');
  assert.ok(clausuraText.includes('5 días hábiles'));
  assert.ok(clausuraText.includes('15 días hábiles'));
  assert.ok(clausuraText.includes('30 días hábiles'));
});
