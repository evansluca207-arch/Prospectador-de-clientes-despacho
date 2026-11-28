import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_69B_RECORDS,
  isHighRisk69BStatus,
  parseSAT69BCSV,
  search69BRecords,
} from './csv69bParser';

test('parses official SAT 69-B CSV format with preamble lines and quoted commas', () => {
  const satCsv = [
    'Listado completo de contribuyentes artículo 69-B CFF',
    'No.,RFC,Nombre del Contribuyente,Situación del contribuyente,Número y fecha de oficio global de presunción,Publicación página SAT presuntos',
    '1,ABC190101XY9,"SERVICIOS PETROLEROS, S.A. DE C.V.",Definitivo,"500-05-2026-00123 de fecha 10/02/2026",2026-02-18',
    '2,XYZ210505KL2,"HOTELERA CARIBE MAYA, S. DE R.L.",Presunto,500-05-2026-00999,2026-09-01',
    '3,DES180303MN1,CONSTRUCTORA TABASCO SA,Desvirtuado,500-05-2025-00412,2025-07-11',
  ].join('\n');

  const parsed = parseSAT69BCSV(satCsv);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].rfc, 'ABC190101XY9');
  assert.equal(parsed[0].razonSocial, 'SERVICIOS PETROLEROS, S.A. DE C.V.');
  assert.equal(parsed[0].estatus, 'Definitivo');
  assert.equal(parsed[1].estatus, 'Presunto');
  assert.equal(parsed[2].estatus, 'Desvirtuado');
});

test('searches by RFC and accent-insensitive Razón Social', () => {
  const byRfc = search69BRecords(DEMO_69B_RECORDS, 'cse180412');
  assert.equal(byRfc.length, 1);
  assert.equal(byRfc[0].estatus, 'Definitivo');

  const byName = search69BRecords(DEMO_69B_RECORDS, 'hoteleros caribe');
  assert.equal(byName.length, 0); // non-contiguous substring
  const byContiguous = search69BRecords(DEMO_69B_RECORDS, 'petroleros tabasco');
  assert.equal(byContiguous.length, 1);
  assert.equal(byContiguous[0].rfc, 'IMP200903KL4');
});

test('identifies Presunto and Definitivo as high-risk statuses', () => {
  assert.equal(isHighRisk69BStatus('Presunto'), true);
  assert.equal(isHighRisk69BStatus('Definitivo'), true);
  assert.equal(isHighRisk69BStatus('Desvirtuado'), false);
  assert.equal(isHighRisk69BStatus('Sentencia Favorable'), false);
});
