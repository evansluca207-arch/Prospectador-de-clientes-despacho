import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_RADAR_PROSPECTS } from './radarData';
import {
  buildActiveFiltersSummary,
  buildRadarPdfFilename,
  buildRadarPdfRows,
  createRadarPdfDocument,
  sanitizePdfText,
} from './radarPdfExport';

test('buildRadarPdfFilename generates dated pdf filename', () => {
  const sampleDate = new Date(2026, 10, 28, 10, 30, 0); // 2026-11-28
  assert.equal(buildRadarPdfFilename(sampleDate), 'radar_fiscal_lg_2026-11-28.pdf');
});

test('buildActiveFiltersSummary handles empty and active filters', () => {
  assert.equal(
    buildActiveFiltersSummary({
      plaza: 'Todas',
      fuente: 'Todas',
      estado: 'Todos',
      search: '',
    }),
    'Filtros aplicados: Ninguno (listado completo)'
  );

  const summary = buildActiveFiltersSummary({
    plaza: 'Cancún (Quintana Roo)',
    fuente: 'DOF / Periódicos Oficiales',
    estado: 'Nuevo',
    search: 'hotel',
    onlyImpugnable: true,
  });
  assert.ok(summary.includes('Solo Impugnables (No firmes)'));
  assert.ok(summary.includes('Plaza: Cancún (Quintana Roo)'));
  assert.ok(summary.includes('Fuente: DOF / Periódicos Oficiales'));
  assert.ok(summary.includes('Estado: Nuevo'));
  assert.ok(summary.includes('Búsqueda: "hotel"'));
});

test('buildRadarPdfRows formats etapa_procesal, prospect details, and private notes', () => {
  const sample = DEMO_RADAR_PROSPECTS.slice(0, 2);
  const rows = buildRadarPdfRows(sample, {
    [sample[0].id]: 'Llamar el lunes al director fiscal',
  });

  assert.equal(rows.length, 2);
  assert.ok(rows[0].empresaRfc.includes(sample[0].razonSocial));
  assert.ok(rows[0].empresaRfc.includes(`RFC: ${sample[0].rfc}`));
  assert.ok(rows[0].fuenteUrgencia.includes('Urgencia Alta'));
  assert.ok(rows[0].detalleNotas.includes('Etapa procesal: Impugnable'));
  assert.ok(rows[0].detalleNotas.includes('Nota privada: Llamar el lunes al director fiscal'));
  assert.equal(rows[1].detalleNotas.includes('Nota privada:'), false);
});

test('sanitizePdfText replaces unsupported symbols while keeping Spanish accents', () => {
  assert.equal(
    sanitizePdfText('Oficio — “Atención” · Año 2026'),
    'Oficio - "Atención" · Año 2026'
  );
});

test('createRadarPdfDocument produces a valid non-empty PDF binary for filtered prospects', () => {
  const filtered = DEMO_RADAR_PROSPECTS.filter(
    (p) => p.plaza === 'Cancún (Quintana Roo)'
  );
  const doc = createRadarPdfDocument({
    prospects: filtered,
    notesMap: { [filtered[0].id]: 'Seguimiento prioritario' },
    filters: {
      plaza: 'Cancún (Quintana Roo)',
      fuente: 'Todas',
      estado: 'Todos',
      search: '',
    },
    dataSourceLabel: 'Modo demostración',
    generatedAt: new Date(2026, 10, 28, 12, 0, 0),
  });

  const buffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(buffer);
  assert.ok(bytes.byteLength > 1000, 'Expected non-trivial PDF output');
  const header = new TextDecoder('ascii').decode(bytes.slice(0, 5));
  assert.equal(header, '%PDF-');
  assert.ok(doc.getNumberOfPages() >= 1);
});
