import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCourtesyMailtoUrl,
  buildCourtesyOutreachMessage,
  buildFirstContactWhatsAppUrl,
  buildGoogleInvestigateUrl,
  CALCULATOR_PUBLIC_URL,
  filterRadarProspects,
  isProspectImpugnable,
  mergeProspectLists,
  normalizeFuente,
  parseRadarImport,
  RADAR_FUENTES,
  splitTextWithSafeLinks,
  type RadarProspect,
} from './radarData';
import { MAX_PDF_UPLOAD_BYTES, validatePdfFileSize } from './documentImport';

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

test('buildGoogleInvestigateUrl builds exact Tabasco/Cancún/Quintana Roo contact query', () => {
  const prospect: RadarProspect = {
    id: 'inv-1',
    rfc: 'ABC120101AA1',
    razonSocial: 'CONSTRUCTORA OLMECA SA DE CV',
    plaza: 'Villahermosa (Tabasco)',
    fuente: 'Estrados SAT/Estatal',
    estado: 'Nuevo',
    fechaDeteccion: '2026-12-03',
    detalle: 'Edicto fiscal',
    telefono: '',
    correo: '',
  };
  const url = new URL(buildGoogleInvestigateUrl(prospect));
  assert.equal(url.origin, 'https://www.google.com');
  assert.equal(
    url.searchParams.get('q'),
    '"CONSTRUCTORA OLMECA SA DE CV" Tabasco OR Cancún OR "Quintana Roo" teléfono OR contacto OR LinkedIn'
  );
});

test('courtesy outreach adapts by source, includes calculator link, and handles missing phone/email', () => {
  const base: RadarProspect = {
    id: 'p-1',
    rfc: 'PRO200101AA1',
    razonSocial: 'HOTELERA CARIBE SA DE CV',
    plaza: 'Cancún (Quintana Roo)',
    fuente: '69-B Presuntos',
    estado: 'Nuevo',
    fechaDeteccion: '2026-12-03',
    detalle: 'Oficio global de presunción 69-B',
    telefono: '',
    correo: '',
  };

  const msg69b = buildCourtesyOutreachMessage(base);
  assert.equal(msg69b.category, '69b');
  assert.ok(msg69b.body.includes(CALCULATOR_PUBLIC_URL));
  assert.ok(msg69b.body.includes('69-B'));

  // Without phone, WhatsApp opens wa.me/?text=... ready to pick contact
  const waNoPhone = buildFirstContactWhatsAppUrl(base);
  assert.ok(waNoPhone.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(waNoPhone).includes(CALCULATOR_PUBLIC_URL));

  // Without email, mailto returns null so UI copies courtesy message to clipboard
  assert.equal(buildCourtesyMailtoUrl(base), null);

  // Administrative act detection
  const adminProspect: RadarProspect = {
    ...base,
    id: 'p-2',
    fuente: 'DOF / Periódicos Oficiales',
    etapa_procesal: 'Impugnable · Acto Administrativo (Juicio/Amparo)',
    detalle: 'PROFEPA clausura desarrollo en Tulum',
    correo: 'contacto@hoteleracaribe.mx',
    telefono: '529981112233',
  };
  const msgAdmin = buildCourtesyOutreachMessage(adminProspect);
  assert.equal(msgAdmin.category, 'administrativo');
  assert.ok(msgAdmin.body.includes(CALCULATOR_PUBLIC_URL));

  const mailto = buildCourtesyMailtoUrl(adminProspect);
  assert.ok(mailto && mailto.startsWith('mailto:contacto%40hoteleracaribe.mx?subject='));
  assert.ok(decodeURIComponent(mailto!).includes(CALCULATOR_PUBLIC_URL));

  const waWithPhone = buildFirstContactWhatsAppUrl(adminProspect);
  assert.ok(waWithPhone.startsWith('https://wa.me/529981112233?text='));

  // Estrados / DOF detection
  const dofProspect: RadarProspect = {
    ...base,
    id: 'p-3',
    fuente: 'Estrados SAT/Estatal',
    detalle: 'Notificación por estrados de oficio de observaciones',
  };
  assert.equal(buildCourtesyOutreachMessage(dofProspect).category, 'estrados_dof');
});

test('mergeProspectLists prepends imported documents at top and deduplicates by id', () => {
  const mk = (id: string): RadarProspect => ({
    id,
    rfc: 'AAA010101AAA',
    razonSocial: `Empresa ${id}`,
    plaza: 'Villahermosa (Tabasco)',
    fuente: 'Estrados SAT/Estatal',
    estado: 'Nuevo',
    fechaDeteccion: '2026-12-03',
    detalle: 'Detalle',
    telefono: '',
    correo: '',
  });
  const merged = mergeProspectLists([mk('DOC-1'), mk('SHARED')], [mk('SHARED'), mk('FEED-1')]);
  assert.deepEqual(
    merged.map((p) => p.id),
    ['DOC-1', 'SHARED', 'FEED-1']
  );
});

test('validatePdfFileSize enforces 3.8 MB Vercel limit with actionable message', () => {
  assert.equal(validatePdfFileSize(MAX_PDF_UPLOAD_BYTES), null);
  const err = validatePdfFileSize(MAX_PDF_UPLOAD_BYTES + 1024);
  assert.ok(err && err.includes('3.8 MB') && err.includes('captura'));
});

