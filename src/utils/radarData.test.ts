import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFirstContactWhatsAppUrl,
  computeRadarKpis,
  DEMO_RADAR_PROSPECTS,
  filterRadarProspects,
  getProspectUrgency,
  parseRadarImport,
} from './radarData';

test('filters Radar Fiscal prospects by plaza, fuente, estado, and search text', () => {
  const cancunOnly = filterRadarProspects(DEMO_RADAR_PROSPECTS, {
    plaza: 'Cancún (Quintana Roo)',
    fuente: 'Todas',
    estado: 'Todos',
    search: '',
  });
  assert.equal(cancunOnly.length, 3);

  const presuntosVhsa = filterRadarProspects(DEMO_RADAR_PROSPECTS, {
    plaza: 'Villahermosa (Tabasco)',
    fuente: '69-B Presuntos',
    estado: 'Nuevo',
    search: 'IMP200903',
  });
  assert.equal(presuntosVhsa.length, 1);
  assert.equal(presuntosVhsa[0].id, 'rad-vhsa-01');
});

test('parses JSON and CSV prospect imports cleanly', () => {
  const jsonInput = JSON.stringify([
    {
      id: 'ext-1',
      rfc: 'abc200101xy1',
      razonSocial: 'ENERGIA TABASCO SA DE CV',
      plaza: 'Villahermosa',
      fuente: 'Estrados SAT',
      estado: 'Contactado',
      telefono: '529931112233',
      correo: 'contacto@energiatabasco.mx',
    },
  ]);
  const parsedJson = parseRadarImport(jsonInput, 'radar_prospectos.json');
  assert.equal(parsedJson.length, 1);
  assert.equal(parsedJson[0].rfc, 'ABC200101XY1');
  assert.equal(parsedJson[0].plaza, 'Villahermosa (Tabasco)');
  assert.equal(parsedJson[0].estado, 'Contactado');

  const csvInput = [
    'RFC,Razon Social,Plaza,Fuente,Estado,Fecha,Detalle,Telefono,Correo',
    'HOT190202AA3,"HOTELERA MAYA SA",Cancun,69-B Presuntos,Nuevo,2026-11-21,"Oficio 123",529981234567,admin@hoteleramaya.mx',
  ].join('\n');
  const parsedCsv = parseRadarImport(csvInput, 'prospectos.csv');
  assert.equal(parsedCsv.length, 1);
  assert.equal(parsedCsv[0].plaza, 'Cancún (Quintana Roo)');
  assert.equal(parsedCsv[0].fuente, '69-B Presuntos');
});

test('builds consultative WhatsApp first-contact link', () => {
  const url = buildFirstContactWhatsAppUrl(DEMO_RADAR_PROSPECTS[0]);
  assert.ok(url.startsWith('https://wa.me/529931120044?text='));
  assert.ok(decodeURIComponent(url).includes('69-B'));
});

test('computes urgency levels and Radar KPI totals accurately', () => {
  assert.equal(getProspectUrgency(DEMO_RADAR_PROSPECTS[0]), 'Alta'); // 69-B Presuntos
  assert.equal(getProspectUrgency(DEMO_RADAR_PROSPECTS[1]), 'Media'); // Estrados SAT/Estatal
  assert.equal(getProspectUrgency(DEMO_RADAR_PROSPECTS[5]), 'Preventivo'); // DENUE

  const kpis = computeRadarKpis(DEMO_RADAR_PROSPECTS);
  assert.equal(kpis.total, 6);
  assert.equal(kpis.highUrgency, 4);
  assert.equal(kpis.contacted, 1);
});

