import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLegalDeadline,
  classifyUrgency,
  countRemainingBusinessDays,
  getOfficialHolidaysForYear,
  isBusinessDay,
} from './legalCalendar';

test('official Mexican holidays per Art. 12 CFF and Art. 74 LFT are marked non-working', () => {
  const holidays2026 = getOfficialHolidaysForYear(2026);
  assert.ok(holidays2026.has('2026-01-01'), 'New Year should be non-working');
  assert.ok(holidays2026.has('2026-02-02'), 'First Monday of Feb 2026 should be Feb 2');
  assert.ok(holidays2026.has('2026-03-16'), 'Third Monday of Mar 2026 should be Mar 16');
  assert.ok(holidays2026.has('2026-05-01'), 'May 1 should be non-working');
  assert.ok(holidays2026.has('2026-09-16'), 'Sep 16 should be non-working');
  assert.ok(holidays2026.has('2026-11-16'), 'Third Monday of Nov 2026 should be Nov 16');
  assert.ok(holidays2026.has('2026-12-25'), 'Christmas should be non-working');

  assert.equal(isBusinessDay('2026-02-02', []), false);
  assert.equal(isBusinessDay('2026-02-03', []), true);
  // Saturday & Sunday
  assert.equal(isBusinessDay('2026-11-28', []), false);
  assert.equal(isBusinessDay('2026-11-29', []), false);
});

test('Art. 135 CFF surte efectos next business day and skips weekends + official holidays', () => {
  // Notified Friday 2026-11-13
  // Sat 14, Sun 15, Mon 16 (3rd Monday Nov holiday) skipped -> surte efectos Tue 2026-11-17
  // Term Day 1 -> Wed 2026-11-18
  // Juicio Ejecutivo Mercantil (8 business days):
  // Day 1: Nov 18 (Wed), Day 2: 19, Day 3: 20, [21-22 wknd], Day 4: 23, Day 5: 24, Day 6: 25, Day 7: 26, Day 8: Nov 27
  const result = calculateLegalDeadline({
    authorityId: 'juzgado_mercantil',
    actId: 'juicio_ejecutivo_mercantil',
    notificationDate: '2026-11-13',
    todayDate: '2026-11-25',
    vacationPeriods: [],
  });

  assert.equal(result.surteEfectosDate, '2026-11-17');
  assert.equal(result.termStartDate, '2026-11-18');
  assert.equal(result.deadlineDate, '2026-11-27');
  assert.equal(result.remainingBusinessDays, 3); // Nov 25, 26, 27
  assert.equal(result.urgency, 'critico');
  assert.equal(result.isExpired, false);
  assert.ok(result.whatsappMessage.includes('Demanda en Juicio Ejecutivo Mercantil'));
  assert.ok(result.whatsappMessage.includes('3 días hábiles'));
});

test('configurable vacation periods extend deadlines accurately', () => {
  const result = calculateLegalDeadline({
    authorityId: 'sat',
    actId: 'lista_69b_presunto',
    notificationDate: '2026-07-17', // Friday before July 20-31 vacation
    todayDate: '2026-07-22',
    vacationPeriods: [
      { label: 'Vacaciones SAT Julio 2026', start: '2026-07-20', end: '2026-07-31' },
    ],
  });

  // Surte efectos on first business day after vacation: Mon 2026-08-03
  assert.equal(result.surteEfectosDate, '2026-08-03');
  assert.equal(result.termStartDate, '2026-08-04');
  // 15 business days starting Aug 4 -> Aug 24
  assert.equal(result.deadlineDate, '2026-08-24');
  assert.equal(result.urgency, 'preventivo');
});

test('embargo PAE computes both 15-day Amparo and 30-day Revocación deadlines', () => {
  const result = calculateLegalDeadline({
    authorityId: 'sat',
    actId: 'embargo_cuentas_pae',
    notificationDate: '2026-11-10',
    todayDate: '2026-11-20',
    vacationPeriods: [],
  });

  assert.ok(result.secondaryDeadlineDate);
  assert.ok(result.secondaryDeadlineDate! > result.deadlineDate);
  assert.equal(result.act.primaryDays, 15);
  assert.equal(result.act.secondaryDays, 30);
});

test('urgency classification covers crítico, urgente, preventivo and expired deadlines', () => {
  assert.equal(classifyUrgency(0).urgency, 'critico');
  assert.equal(classifyUrgency(5).urgency, 'critico');
  assert.equal(classifyUrgency(6).urgency, 'urgente');
  assert.equal(classifyUrgency(12).urgency, 'urgente');
  assert.equal(classifyUrgency(13).urgency, 'preventivo');
  assert.equal(countRemainingBusinessDays('2026-12-01', '2026-11-20', []), 0);
});
