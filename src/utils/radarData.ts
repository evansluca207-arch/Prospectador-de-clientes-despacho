import { buildWhatsAppUrl } from '../config/firmConfig';
import { parseCSVLine, normalizeText } from './csv69bParser';

export type RadarPlaza = 'Villahermosa (Tabasco)' | 'Cancún (Quintana Roo)';

export type RadarFuente =
  | 'DOF / Periódicos Oficiales'
  | 'Estrados SAT/Estatal'
  | '69-B Presuntos'
  | 'Art. 69 Créditos Exigibles'
  | 'DENUE (Preventivo)';

export type LeadStatus = 'Nuevo' | 'Contactado' | 'En Seguimiento' | 'Descartado';

export type RadarUrgency = 'Alta' | 'Media' | 'Preventivo';

export interface RadarProspect {
  id: string;
  rfc: string;
  razonSocial: string;
  plaza: RadarPlaza;
  fuente: RadarFuente;
  estado: LeadStatus;
  urgencia?: RadarUrgency;
  impugnable?: boolean;
  etapa_procesal?: string;
  fechaDeteccion: string;
  detalle: string;
  telefono: string;
  correo: string;
}

export const RADAR_PLAZAS: RadarPlaza[] = [
  'Villahermosa (Tabasco)',
  'Cancún (Quintana Roo)',
];

export const RADAR_FUENTES: RadarFuente[] = [
  'DOF / Periódicos Oficiales',
  'Estrados SAT/Estatal',
  '69-B Presuntos',
  'Art. 69 Créditos Exigibles',
  'DENUE (Preventivo)',
];

export const LEAD_STATUSES: LeadStatus[] = [
  'Nuevo',
  'Contactado',
  'En Seguimiento',
  'Descartado',
];

export const RADAR_STATUS_STORAGE_KEY = 'vega_salgado_radar_statuses_v1';
export const RADAR_NOTES_STORAGE_KEY = 'lg_radar_private_notes_v1';
export const RADAR_IMPORTED_PROSPECTS_STORAGE_KEY = 'lg_radar_imported_documents_v1';
export const CALCULATOR_PUBLIC_URL = 'https://lg-consultoria-juridica-fiscal.vercel.app';

export const DEMO_RADAR_PROSPECTS: RadarProspect[] = [
  {
    id: 'rad-vhsa-01',
    rfc: 'IMP200903KL4',
    razonSocial: 'IMPULSORA DE LOGISTICA Y SUMINISTROS PETROLEROS TABASCO S DE RL',
    plaza: 'Villahermosa (Tabasco)',
    fuente: '69-B Presuntos',
    estado: 'Nuevo',
    impugnable: true,
    etapa_procesal: 'Impugnable · 69-B Presunto (15 días hábiles)',
    fechaDeteccion: '2026-11-18',
    detalle: 'Oficio global de presunción 500-05-2026-04119 · Ventana activa de 15 días hábiles para desvirtuar.',
    telefono: '529931120044',
    correo: 'direccion@impulsorapetroleratab.mx',
  },
  {
    id: 'rad-vhsa-02',
    rfc: 'CIV150821TR9',
    razonSocial: 'CONSTRUCTORA E INGENIERIA INTEGRAL DEL SURESTE SA DE CV',
    plaza: 'Villahermosa (Tabasco)',
    fuente: 'Estrados SAT/Estatal',
    estado: 'En Seguimiento',
    impugnable: true,
    etapa_procesal: 'Impugnable · Notificación por estrados activa',
    fechaDeteccion: '2026-11-14',
    detalle: 'Notificación por estrados de mandamiento de ejecución · Secretaría de Finanzas de Tabasco. Portal: https://www.sat.gob.mx/aplicacion/operacion/77770/consulta-las-notificaciones-por-estrados',
    telefono: '529932458810',
    correo: 'administracion@ciisureste.com.mx',
  },
  {
    id: 'rad-dof-01',
    rfc: 'Publicación DOF',
    razonSocial: 'EDICTO FISCAL · GRUPO CONSTRUCTOR DEL CARIBE SA DE CV',
    plaza: 'Cancún (Quintana Roo)',
    fuente: 'DOF / Periódicos Oficiales',
    estado: 'Nuevo',
    urgencia: 'Alta',
    impugnable: true,
    etapa_procesal: 'Impugnable · Notificación por Edictos (Plazo activo)',
    fechaDeteccion: '2026-11-28',
    detalle: 'DOF hoy: Edicto de notificación de oficio de observaciones en materia fiscal federal | Enlace: https://www.dof.gob.mx/index.php',
    telefono: '',
    correo: '',
  },
  {
    id: 'rad-cun-01',
    rfc: 'SCT210220MN8',
    razonSocial: 'SOLUCIONES CORPORATIVAS Y TURISTICAS PENINSULARES SA DE CV',
    plaza: 'Cancún (Quintana Roo)',
    fuente: '69-B Presuntos',
    estado: 'Nuevo',
    impugnable: true,
    etapa_procesal: 'Impugnable · 69-B Presunto (15 días hábiles)',
    fechaDeteccion: '2026-11-20',
    detalle: 'Publicado en listado de presuntos SAT · Proveedor hotelero en Zona Hotelera Cancún.',
    telefono: '529988401290',
    correo: 'contraloria@sctpeninsulares.mx',
  },
  {
    id: 'rad-cun-02',
    rfc: 'INM180314QP6',
    razonSocial: 'INMOBILIARIA Y DESARROLLOS NAUTICOS PUERTO MAYA SA DE CV',
    plaza: 'Cancún (Quintana Roo)',
    fuente: 'Art. 69 Créditos Exigibles',
    estado: 'Contactado',
    impugnable: false,
    etapa_procesal: 'En cobro / Revisar notificación PAE',
    fechaDeteccion: '2026-11-12',
    detalle: 'Registro en listado Art. 69 CFF por crédito exigible + revisión estatal SATQ.',
    telefono: '529981904432',
    correo: 'juridico@desarrollospuertomaya.mx',
  },
  {
    id: 'rad-vhsa-03',
    rfc: 'TRA171009DF2',
    razonSocial: 'TRANSPORTES ESPECIALIZADOS Y GRUAS DEL GOLFO SA DE CV',
    plaza: 'Villahermosa (Tabasco)',
    fuente: 'Art. 69 Créditos Exigibles',
    estado: 'Nuevo',
    impugnable: false,
    etapa_procesal: 'En cobro / Revisar notificación PAE',
    fechaDeteccion: '2026-11-22',
    detalle: 'Crédito fiscal exigible publicado · Riesgo inminente de inmovilización bancaria.',
    telefono: '529933519022',
    correo: 'finanzas@gruasdelgolfo.mx',
  },
  {
    id: 'rad-cun-03',
    rfc: 'OPH190425BV7',
    razonSocial: 'OPERADORA DE HOSPITALIDAD Y CLUBES DE PLAYA CARIBE SA DE CV',
    plaza: 'Cancún (Quintana Roo)',
    fuente: 'DENUE (Preventivo)',
    estado: 'Nuevo',
    impugnable: false,
    etapa_procesal: 'Preventivo · Auditoría / Blindaje',
    fechaDeteccion: '2026-11-19',
    detalle: 'Empresa con más de 120 colaboradores (DENUE) · Candidato a auditoría preventiva REPSE/IMSS y 69-B.',
    telefono: '529982157780',
    correo: 'gerencia@clubescaribe.com.mx',
  },
];

export function sanitizeId(raw: string, fallbackIndex: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return cleaned || `prospect-${fallbackIndex + 1}`;
}

export function sanitizeRfc(raw: string): string {
  const cleaned = normalizeText(raw).replace(/[^A-Z0-9&-]/g, '').slice(0, 20);
  return cleaned.length >= 3 ? cleaned : 'XAXX010101000';
}

export function normalizePlaza(raw: string): RadarPlaza {
  const clean = normalizeText(raw);
  if (clean.includes('CANCUN') || clean.includes('QUINTANA') || clean.includes('QROO')) {
    return 'Cancún (Quintana Roo)';
  }
  return 'Villahermosa (Tabasco)';
}

export function normalizeFuente(raw: string): RadarFuente {
  const clean = normalizeText(raw);
  if (clean.includes('DOF') || clean.includes('PERIODICO')) {
    return 'DOF / Periódicos Oficiales';
  }
  if (clean.includes('69-B') || clean.includes('69B') || clean.includes('PRESUNT')) {
    return '69-B Presuntos';
  }
  if (clean.includes('EXIGIBLE') || clean.includes('ART. 69') || clean.includes('ART 69')) {
    return 'Art. 69 Créditos Exigibles';
  }
  if (clean.includes('DENUE') || clean.includes('PREVENT')) {
    return 'DENUE (Preventivo)';
  }
  return 'Estrados SAT/Estatal';
}

export function normalizeLeadStatus(raw: string): LeadStatus {
  const clean = normalizeText(raw);
  if (clean.includes('CONTACT')) return 'Contactado';
  if (clean.includes('SEGUIM')) return 'En Seguimiento';
  if (clean.includes('DESCART')) return 'Descartado';
  return 'Nuevo';
}

export function normalizeUrgency(raw: string): RadarUrgency | undefined {
  const clean = normalizeText(raw);
  if (!clean) return undefined;
  if (clean.includes('ALTA') || clean.includes('CRITIC') || clean.includes('URGENT')) return 'Alta';
  if (clean.includes('MEDIA') || clean.includes('MODERAD')) return 'Media';
  if (clean.includes('BAJA') || clean.includes('PREVENT')) return 'Preventivo';
  return undefined;
}

export function getProspectUrgency(prospect: RadarProspect): RadarUrgency {
  if (prospect.urgencia) return prospect.urgencia;
  if (
    prospect.fuente === '69-B Presuntos' ||
    prospect.fuente === 'Art. 69 Créditos Exigibles' ||
    prospect.fuente === 'DOF / Periódicos Oficiales'
  ) {
    return 'Alta';
  }
  if (prospect.fuente === 'Estrados SAT/Estatal') {
    return 'Media';
  }
  return 'Preventivo';
}

export function isProspectImpugnable(prospect: RadarProspect): boolean {
  if (typeof prospect.impugnable === 'boolean') {
    return prospect.impugnable;
  }
  return (
    prospect.fuente === '69-B Presuntos' ||
    prospect.fuente === 'Estrados SAT/Estatal' ||
    prospect.fuente === 'DOF / Periódicos Oficiales'
  );
}

function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const clean = value.trim().toLowerCase();
    if (clean === 'true' || clean === 'si' || clean === 'sí' || clean === '1') return true;
    if (clean === 'false' || clean === 'no' || clean === '0') return false;
  }
  return undefined;
}

export interface RadarKpis {
  total: number;
  highUrgency: number;
  contacted: number;
}

export function computeRadarKpis(prospects: RadarProspect[]): RadarKpis {
  let highUrgency = 0;
  let contacted = 0;
  for (const p of prospects) {
    if (getProspectUrgency(p) === 'Alta') highUrgency += 1;
    if (p.estado === 'Contactado') contacted += 1;
  }
  return {
    total: prospects.length,
    highUrgency,
    contacted,
  };
}

export function parseRadarImport(content: string, filename: string): RadarProspect[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  const isJson = filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{');
  if (isJson) {
    const parsed = JSON.parse(trimmed) as unknown;
    const obj = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    const arr = Array.isArray(parsed)
      ? parsed
      : obj && Array.isArray(obj.prospectos)
      ? obj.prospectos
      : obj && Array.isArray(obj.records)
      ? obj.records
      : [];

    return arr
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item, idx) => {
        const rawEtapa = item.etapa_procesal ?? item.etapaProcesal;
        const etapa_procesal =
          typeof rawEtapa === 'string' && rawEtapa.trim().length > 0
            ? rawEtapa.trim().slice(0, 160)
            : undefined;
        const impugnable = parseOptionalBoolean(item.impugnable);

        return {
          id: sanitizeId(String(item.id ?? item.rfc ?? `imp-${idx}`), idx),
          rfc: sanitizeRfc(String(item.rfc ?? '')),
          razonSocial: String(item.razonSocial ?? item.razon_social ?? item.empresa ?? item.nombre ?? 'Empresa sin denominación').trim().slice(0, 200),
          plaza: normalizePlaza(String(item.plaza ?? item.ciudad ?? '')),
          fuente: normalizeFuente(String(item.fuente ?? item.origen ?? '')),
          estado: normalizeLeadStatus(String(item.estado ?? 'Nuevo')),
          urgencia: normalizeUrgency(String(item.urgencia ?? '')),
          ...(impugnable !== undefined ? { impugnable } : {}),
          ...(etapa_procesal ? { etapa_procesal } : {}),
          fechaDeteccion: String(item.fechaDeteccion ?? item.fecha_deteccion ?? item.fecha ?? new Date().toISOString().slice(0, 10)).slice(0, 32),
          detalle: String(item.detalle ?? item.notas ?? 'Registro importado desde Radar Fiscal.').slice(0, 500),
          telefono: String(item.telefono ?? item.whatsapp ?? '').slice(0, 30),
          correo: String(item.correo ?? item.email ?? '').slice(0, 160),
        };
      });
  }

  // CSV fallback
  const lines = trimmed
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCSVLine(lines[0]).map(normalizeText);
  const col = (keys: string[], fallback: number) => {
    for (const k of keys) {
      const idx = headers.findIndex((h) => h.includes(k));
      if (idx !== -1) return idx;
    }
    return fallback;
  };

  const rfcIdx = col(['RFC'], 0);
  const nameIdx = col(['RAZON', 'NOMBRE', 'EMPRESA'], 1);
  const plazaIdx = col(['PLAZA', 'CIUDAD', 'ESTADO_GEO'], 2);
  const fuenteIdx = col(['FUENTE', 'ORIGEN'], 3);
  const statusIdx = col(['ESTATUS', 'ESTADO'], 4);
  const dateIdx = col(['FECHA'], 5);
  const detailIdx = col(['DETALLE', 'NOTA', 'ACTO'], 6);
  const phoneIdx = col(['TELEFONO', 'WHATSAPP', 'TEL'], 7);
  const emailIdx = col(['CORREO', 'EMAIL'], 8);
  const etapaIdx = col(['ETAPA'], -1);
  const impugnableIdx = col(['IMPUGNABLE'], -1);

  const items: RadarProspect[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCSVLine(lines[i]);
    const razon = (cols[nameIdx] ?? '').trim();
    if (!razon) continue;
    const rfc = sanitizeRfc(cols[rfcIdx] ?? '');
    const etapa = etapaIdx !== -1 ? (cols[etapaIdx] ?? '').trim().slice(0, 160) : '';
    const imp = impugnableIdx !== -1 ? parseOptionalBoolean(cols[impugnableIdx]) : undefined;
    items.push({
      id: sanitizeId(`${rfc}-${i}`, i),
      rfc,
      razonSocial: razon.slice(0, 200),
      plaza: normalizePlaza(cols[plazaIdx] ?? ''),
      fuente: normalizeFuente(cols[fuenteIdx] ?? ''),
      estado: normalizeLeadStatus(cols[statusIdx] ?? 'Nuevo'),
      ...(imp !== undefined ? { impugnable: imp } : {}),
      ...(etapa ? { etapa_procesal: etapa } : {}),
      fechaDeteccion: (cols[dateIdx] ?? new Date().toISOString().slice(0, 10)).trim().slice(0, 32),
      detalle: (cols[detailIdx] ?? 'Prospecto importado vía CSV.').trim().slice(0, 500),
      telefono: (cols[phoneIdx] ?? '').trim().slice(0, 30),
      correo: (cols[emailIdx] ?? '').trim().slice(0, 160),
    });
  }
  return items;
}

export function filterRadarProspects(
  prospects: RadarProspect[],
  filters: {
    plaza: 'Todas' | RadarPlaza;
    fuente: 'Todas' | RadarFuente;
    estado: 'Todos' | LeadStatus;
    search: string;
    onlyImpugnable?: boolean;
  }
): RadarProspect[] {
  const q = normalizeText(filters.search);
  return prospects.filter((p) => {
    if (filters.onlyImpugnable && !isProspectImpugnable(p)) return false;
    if (filters.plaza !== 'Todas' && p.plaza !== filters.plaza) return false;
    if (filters.fuente !== 'Todas' && p.fuente !== filters.fuente) return false;
    if (filters.estado !== 'Todos' && p.estado !== filters.estado) return false;
    if (q.length >= 2) {
      const hay = normalizeText(
        `${p.rfc} ${p.razonSocial} ${p.detalle} ${p.etapa_procesal ?? ''} ${p.correo}`
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type TextLinkPart =
  | { type: 'text'; value: string }
  | { type: 'link'; href: string; label: string };

const URL_TOKEN_REGEX = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi;
const TRAILING_PUNCTUATION_REGEX = /[.,;:!?)]+$/;

export function splitTextWithSafeLinks(text: string): TextLinkPart[] {
  if (!text) return [];
  const parts: TextLinkPart[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(URL_TOKEN_REGEX)) {
    const rawUrl = match[0];
    const startIndex = match.index ?? 0;

    if (startIndex > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, startIndex) });
    }

    const trailingMatch = rawUrl.match(TRAILING_PUNCTUATION_REGEX);
    const trailing = trailingMatch ? trailingMatch[0] : '';
    const candidate = trailing ? rawUrl.slice(0, -trailing.length) : rawUrl;

    let validatedHref: string | null = null;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        validatedHref = parsed.toString();
      }
    } catch {
      validatedHref = null;
    }

    if (validatedHref) {
      parts.push({ type: 'link', href: validatedHref, label: candidate });
      lastIndex = startIndex + candidate.length;
    } else {
      parts.push({ type: 'text', value: rawUrl });
      lastIndex = startIndex + rawUrl.length;
    }
  }

  if (lastIndex < text.length) {
    const remaining = text.slice(lastIndex);
    const prev = parts[parts.length - 1];
    if (prev && prev.type === 'text') {
      prev.value += remaining;
    } else {
      parts.push({ type: 'text', value: remaining });
    }
  }

  return parts;
}

export type CourtesyCategory = '69b' | 'administrativo' | 'estrados_dof' | 'general';

export interface CourtesyOutreachMessage {
  category: CourtesyCategory;
  subject: string;
  body: string;
  clipboardText: string;
}

const ADMIN_ACT_KEYWORDS = [
  'ACTO ADMINISTRATIVO',
  'PROFEPA',
  'ASEA',
  'COFEPRIS',
  'PROFECO',
  'STPS',
  'CLAUSURA',
  'SUSPENSION',
  'SANCION',
  'MEDIDA DE SEGURIDAD',
  'ALERTA SANITARIA',
];

export function detectCourtesyCategory(prospect: RadarProspect): CourtesyCategory {
  const combined = normalizeText(
    `${prospect.fuente} ${prospect.etapa_procesal ?? ''} ${prospect.detalle} ${prospect.rfc}`
  );
  if (
    prospect.fuente === '69-B Presuntos' ||
    combined.includes('69-B') ||
    combined.includes('69B')
  ) {
    return '69b';
  }
  if (ADMIN_ACT_KEYWORDS.some((kw) => combined.includes(kw))) {
    return 'administrativo';
  }
  if (
    prospect.fuente === 'Estrados SAT/Estatal' ||
    prospect.fuente === 'DOF / Periódicos Oficiales'
  ) {
    return 'estrados_dof';
  }
  return 'general';
}

export function buildCourtesyOutreachMessage(prospect: RadarProspect): CourtesyOutreachMessage {
  const cityLabel =
    prospect.plaza === 'Villahermosa (Tabasco)' ? 'Villahermosa' : 'Cancún';
  const category = detectCourtesyCategory(prospect);

  let subject: string;
  let body: string;

  if (category === '69b') {
    subject = `Cortesía técnica: publicación Art. 69-B CFF — ${prospect.razonSocial}`;
    body =
      `Estimado equipo de ${prospect.razonSocial}, les saluda el área fiscal de LG Consultoría Jurídica & Administrativa (${cityLabel}). ` +
      `Como cortesía técnica e informativa, identificamos una publicación reciente vinculada al listado de presuntos del Art. 69-B del CFF, la cual abre un plazo acotado de 15 días hábiles para desvirtuar. ` +
      `Como valor gratuito para su equipo interno, les compartimos nuestra calculadora anónima de plazos legales: ${CALCULATOR_PUBLIC_URL}`;
  } else if (category === 'administrativo') {
    subject = `Cortesía técnica: acto administrativo detectado — ${prospect.razonSocial}`;
    body =
      `Estimado equipo de ${prospect.razonSocial}, les saluda el área de defensa administrativa y fiscal de LG Consultoría Jurídica & Administrativa (${cityLabel}). ` +
      `Como cortesía técnica e informativa, detectamos un aviso reciente sobre un acto o medida administrativa en la región que suele activar términos procesales breves (Juicio de Nulidad o Amparo). ` +
      `Para apoyo inmediato de su área interna, les compartimos sin costo ni registro nuestra calculadora anónima de plazos: ${CALCULATOR_PUBLIC_URL}`;
  } else if (category === 'estrados_dof') {
    subject = `Cortesía técnica: publicación en Estrados / DOF — ${prospect.razonSocial}`;
    body =
      `Estimado equipo de ${prospect.razonSocial}, les saluda el área de defensa fiscal de LG Consultoría Jurídica & Administrativa (${cityLabel}). ` +
      `Como cortesía técnica e informativa, identificamos una publicación reciente en Estrados, DOF o Periódico Oficial relacionada con su empresa que podría activar plazos de impugnación. ` +
      `Como herramienta gratuita y anónima para verificar fechas límite hábiles, les compartimos nuestra calculadora: ${CALCULATOR_PUBLIC_URL}`;
  } else {
    subject = `Cortesía técnica: monitoreo fiscal público — ${prospect.razonSocial}`;
    body =
      `Estimado equipo de ${prospect.razonSocial}, les saluda LG Consultoría Jurídica & Administrativa (${cityLabel}). ` +
      `Como cortesía técnica e informativa, identificamos un registro público en fuentes fiscales que conviene revisar oportunamente con su equipo contable o legal. ` +
      `Les compartimos sin costo ni registro nuestra calculadora anónima de plazos procesales: ${CALCULATOR_PUBLIC_URL}`;
  }

  return {
    category,
    subject,
    body,
    clipboardText: `Asunto: ${subject}\n\n${body}`,
  };
}

export function buildFirstContactWhatsAppUrl(prospect: RadarProspect): string {
  const { body } = buildCourtesyOutreachMessage(prospect);
  const targetPhone = prospect.telefono.replace(/[^\d]/g, '');
  if (targetPhone.length >= 10) {
    return buildWhatsAppUrl(body, targetPhone);
  }
  return `https://wa.me/?text=${encodeURIComponent(body)}`;
}

export function buildCourtesyMailtoUrl(prospect: RadarProspect): string | null {
  const email = prospect.correo.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  const { subject, body } = buildCourtesyOutreachMessage(prospect);
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGoogleInvestigateUrl(prospect: RadarProspect): string {
  const query = `"${prospect.razonSocial}" Tabasco OR Cancún OR "Quintana Roo" teléfono OR contacto OR LinkedIn`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function buildGoogleMapsSearchUrl(prospect: RadarProspect): string {
  const query = `${prospect.razonSocial} ${prospect.plaza}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mergeProspectLists(
  imported: RadarProspect[],
  base: RadarProspect[]
): RadarProspect[] {
  const seen = new Set<string>();
  const combined: RadarProspect[] = [];
  for (const item of [...imported, ...base]) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      combined.push(item);
    }
  }
  return combined;
}

