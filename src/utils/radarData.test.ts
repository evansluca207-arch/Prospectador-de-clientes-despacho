import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterRadarProspects,
  isProspectImpugnable,
  normalizeFuente,
  parseRadarImport,
  RADAR_FUENTES,
  splitTextWithSafeLinks,
} from './radarData';

test('normalizeFuente maps DOF / Periódicos Oficiales exactly and includes it in RADAR_FUENTES', () => {
  assert.ok(RADAR_FUENTES.includes('DOF / Periódicos Oficiales'));
  assert.equal(normalizeFuente('DOF / Periódicos Oficiales'), 'DOF / Periódicos Oficiales');
  assert.equal(normalizeFuente('Periódico Oficial de Tabasco'), 'DOF / Periódicos Oficiales');
  assert.equal(normalizeFuente('69-B Presunto'), '69-B Presuntos');
  assert.equal(normalizeFuente('Art. 69 Exigible'), 'Art. 69 Créditos Exigibles');
  assert.equal(normalizeFuente('Estrados'), 'Estrados SAT/Estatal');
  assert.equal(normalizeFuente('DENUE Preventivo'), 'DENUE (Preventivo)');
});

test('parseRadarImport preserves impugnable and etapa_procesal from Python JSON feed', () => {
  const json = JSON.stringify([
    {
      id: 'DOF-101',
      empresa: 'CONSTRUCTORA MAYA SA DE CV',
      rfc: 'Publicación DOF',
      plaza: 'Cancún',
      fuente: 'DOF / Periódicos Oficiales',
      urgencia: 'Alta',
      impugnable: true,
      etapa_procesal: 'Impugnable · Notificación por Edictos (Plazo activo)',
      detalle: 'DOF hoy: Edicto fiscal | Enlace: https://www.dof.gob.mx/nota_detalle.php?codigo=123',
      fecha_deteccion: '2026-11-30',
      telefono: '',
      correo: '',
    },
    {
      id: 'ART69-202',
      empresa: 'LOGISTICA TABASCO SA DE CV',
      rfc: 'LTA120101AB1',
      plaza: 'Villahermosa',
      fuente: 'Art. 69 Exigible',
      urgencia: 'Alta',
      impugnable: false,
      etapa_procesal: 'En cobro / Revisar notificación PAE',
      detalle: 'Crédito fiscal exigible',
      fecha_deteccion: '2026-11-30',
      telefono: '',
      correo: '',
    },
    {
      id: '69B-LEGACY-303',
      empresa: 'PROVEEDOR LEGACY SA DE CV',
      rfc: 'PLE150505CD2',
      plaza: 'Villahermosa',
      fuente: '69-B Presunto',
      urgencia: 'Alta',
      detalle: 'Sin campo impugnable explícito',
      fecha_deteccion: '2026-11-28',
      telefono: '',
      correo: '',
    },
  ]);

  const parsed = parseRadarImport(json, 'radar_prospectos.json');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].fuente, 'DOF / Periódicos Oficiales');
  assert.equal(parsed[0].impugnable, true);
  assert.equal(parsed[0].etapa_procesal, 'Impugnable · Notificación por Edictos (Plazo activo)');
  assert.equal(parsed[1].impugnable, false);
  assert.equal(isProspectImpugnable(parsed[0]), true);
  assert.equal(isProspectImpugnable(parsed[1]), false);
  assert.equal(isProspectImpugnable(parsed[2]), true);

  const onlyImp = filterRadarProspects(parsed, {
    plaza: 'Todas',
    fuente: 'Todas',
    estado: 'Todos',
    search: '',
    onlyImpugnable: true,
  });
  assert.deepEqual(
    onlyImp.map((p) => p.id),
    ['DOF-101', '69B-LEGACY-303']
  );

  const onlyDof = filterRadarProspects(parsed, {
    plaza: 'Todas',
    fuente: 'DOF / Periódicos Oficiales',
    estado: 'Todos',
    search: '',
    onlyImpugnable: false,
  });
  assert.deepEqual(
    onlyDof.map((p) => p.id),
    ['DOF-101']
  );
});

test('splitTextWithSafeLinks turns https/http links into safe link parts and strips trailing punctuation', () => {
  const parts = splitTextWithSafeLinks(
    'Revisar acuerdo en: https://www.dof.gob.mx/nota_detalle.php?codigo=555. Gracias.'
  );
  assert.equal(parts.length, 3);
  assert.deepEqual(parts[0], { type: 'text', value: 'Revisar acuerdo en: ' });
  assert.deepEqual(parts[1], {
    type: 'link',
    href: 'https://www.dof.gob.mx/nota_detalle.php?codigo=555',
    label: 'https://www.dof.gob.mx/nota_detalle.php?codigo=555',
  });
  assert.deepEqual(parts[2], { type: 'text', value: '. Gracias.' });

  const noJavascript = splitTextWithSafeLinks('Ignorar javascript:alert(1) en texto');
  assert.equal(noJavascript.some((p) => p.type === 'link'), false);
});
