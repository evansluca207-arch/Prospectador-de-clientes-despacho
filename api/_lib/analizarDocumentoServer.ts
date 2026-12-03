import { GoogleGenAI, Type } from '@google/genai';
import { RADAR_PIN } from '../../src/config/firmConfig.js';
import {
  formatServerGeminiError,
  getGenAIClient,
  parseRequestBody,
  type ApiResult,
} from './geminiServer.js';
import { timingSafeStringEqual } from './triggerRadarServer.js';

export const ANALIZAR_DOCUMENTO_MODEL = 'gemini-2.5-flash';

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

// ~3.8 MB binary file encodes to ~5.19M base64 chars; allow slight overhead up to 5.8M chars
export const MAX_BASE64_LENGTH = 5_800_000;

export interface AnalyzedDocumentProspect {
  id: string;
  empresa: string;
  rfc: string;
  plaza: 'Villahermosa' | 'Cancún';
  fuente: 'Estrados' | 'DOF / Periódicos Oficiales';
  urgencia: 'Alta';
  impugnable: true;
  etapa_procesal: string;
  detalle: string;
  fecha_deteccion: string;
  telefono: string;
  correo: string;
}

export interface AnalizarDocumentoOptions {
  env?: NodeJS.ProcessEnv;
  aiOverride?: GoogleGenAI;
  now?: Date;
}

const DOCUMENT_ANALYSIS_SYSTEM_INSTRUCTION = `Eres un abogado fiscalista senior especialista en Derecho Fiscal y Administrativo de México (Tabasco y Quintana Roo) del despacho LG Consultoría Jurídica & Administrativa.

Analiza el documento PDF (incluyendo documentos escaneados) o captura de pantalla adjunta de Estrados del SAT/SATQ, Diario Oficial de la Federación (DOF) o Periódicos Oficiales Estatales.

REGLAS ESTRICTAS DE EXTRACCIÓN:
1. IGNORA por completo leyes generales, decretos legislativos, presupuestos de egresos, reglamentos, miscelánea fiscal, acuerdos generales sin destinatario específico, nombramientos o créditos ya firmes/sentencias definitivas.
2. EXTRAE ÚNICAMENTE actos fiscales o administrativos concretos e IMPUGNABLES dirigidos a personas morales o físicas con actividad empresarial: edictos de notificación, créditos fiscales determinados, oficios de observaciones, últimas actas parciales, inicios de facultades de comprobación, presuntos del Art. 69-B CFF, mandamientos de ejecución/requerimientos, clausuras, multas o suspensiones administrativas (SAT, SATQ, Secretaría de Finanzas de Tabasco, IMSS, INFONAVIT, PROFEPA, ASEA, COFEPRIS, PROFECO, STPS).
3. Si el documento NO contiene ningún acto impugnable concreto, devuelve un arreglo JSON vacío: [].
4. Para cada acto impugnable detectado, devuelve un objeto con:
   - empresa: razón social o nombre exacto del contribuyente/empresa afectada.
   - rfc: RFC detectado en el documento (o "No visible en documento" si no aparece).
   - plaza: exactamente "Villahermosa" (si corresponde a Tabasco o ámbito general de Tabasco) o "Cancún" (si corresponde a Quintana Roo / Cancún / Playa del Carmen / Tulum / Chetumal / SATQ).
   - fuente: exactamente "Estrados" (si proviene de estrados SAT, SATQ o Finanzas) o "DOF / Periódicos Oficiales" (si proviene de DOF, Periódico Oficial estatal o boletín/acto administrativo).
   - urgencia: siempre "Alta".
   - impugnable: siempre true.
   - etapa_procesal: etiqueta breve y precisa (ej. "Impugnable · Edicto en Estrados (Plazo activo)", "Impugnable · Oficio de Observaciones", "Impugnable · Acto Administrativo").
   - detalle: extracto concreto del acto, número de oficio/expediente si aparece, autoridad emisora y plazo legal aplicable (ej. 15 días hábiles 69-B, 30 días hábiles recurso de revocación / juicio de nulidad, 15 días hábiles amparo).
   - telefono: teléfono solo si aparece explícitamente en el documento, si no "".
   - correo: correo electrónico solo si aparece explícitamente en el documento, si no "".`;

export function normalizeDocumentMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  return ALLOWED_DOCUMENT_MIME_TYPES.has(cleaned) ? cleaned : null;
}

export function extractCleanBase64(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim();
  const dataUrlIdx = cleaned.indexOf(';base64,');
  if (cleaned.startsWith('data:') && dataUrlIdx !== -1) {
    cleaned = cleaned.slice(dataUrlIdx + ';base64,'.length);
  }
  cleaned = cleaned.replace(/\s+/g, '');
  if (!cleaned || cleaned.length > MAX_BASE64_LENGTH) {
    return null;
  }
  // Quick structural base64 check
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function normalizeExtractedPlaza(raw: unknown): 'Villahermosa' | 'Cancún' {
  const value = String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (
    value.includes('CANCUN') ||
    value.includes('QUINTANA') ||
    value.includes('Q. ROO') ||
    value.includes('QROO') ||
    value.includes('PLAYA DEL CARMEN') ||
    value.includes('TULUM') ||
    value.includes('CHETUMAL') ||
    value.includes('SATQ')
  ) {
    return 'Cancún';
  }
  return 'Villahermosa';
}

function normalizeExtractedFuente(raw: unknown): 'Estrados' | 'DOF / Periódicos Oficiales' {
  const value = String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (value.includes('ESTRADO')) {
    return 'Estrados';
  }
  return 'DOF / Periódicos Oficiales';
}

export function sanitizeAnalyzedProspects(
  rawJsonText: string,
  nombreArchivo: string,
  now: Date = new Date()
): AnalyzedDocumentProspect[] {
  const cleanedText = stripJsonCodeFences(rawJsonText);
  if (!cleanedText) return [];

  const parsed = JSON.parse(cleanedText) as unknown;
  const arr = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).prospectos)
      ? ((parsed as Record<string, unknown>).prospectos as unknown[])
      : [];

  const today = now.toISOString().slice(0, 10);
  const ts = now.getTime().toString(36);
  const safeFileTag = nombreArchivo
    .replace(/[^a-zA-Z0-9._-\s]/g, '')
    .trim()
    .slice(0, 80);

  const items: AnalyzedDocumentProspect[] = [];
  for (let i = 0; i < arr.length && items.length < 30; i += 1) {
    const row = arr[i];
    if (!row || typeof row !== 'object') continue;
    const obj = row as Record<string, unknown>;

    const empresa = String(obj.empresa ?? obj.razonSocial ?? obj.nombre ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    if (!empresa) continue;

    const rawRfc = String(obj.rfc ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 32);
    const rfc = rawRfc || 'Documento IA';

    const etapa = String(obj.etapa_procesal ?? obj.etapaProcesal ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140);
    const detalleBase = String(obj.detalle ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 420);
    const detalle = safeFileTag
      ? `${detalleBase || 'Acto impugnable extraído de documento oficial.'} [Doc: ${safeFileTag}]`.slice(0, 500)
      : (detalleBase || 'Acto impugnable extraído de documento oficial.');

    const telefono = String(obj.telefono ?? '')
      .replace(/[^\d+\s()-]/g, '')
      .trim()
      .slice(0, 28);
    const correoRaw = String(obj.correo ?? '').trim().slice(0, 140);
    const correo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoRaw) ? correoRaw : '';

    items.push({
      id: `DOC-${ts}-${i + 1}`,
      empresa,
      rfc,
      plaza: normalizeExtractedPlaza(`${obj.plaza ?? ''} ${detalle}`),
      fuente: normalizeExtractedFuente(obj.fuente),
      urgencia: 'Alta',
      impugnable: true,
      etapa_procesal: etapa || 'Impugnable · Acto detectado en documento',
      detalle,
      fecha_deteccion: today,
      telefono,
      correo,
    });
  }

  return items;
}

export async function handleAnalizarDocumento(
  rawBody: unknown,
  options: AnalizarDocumentoOptions = {}
): Promise<ApiResult> {
  const env = options.env ?? process.env;
  const now = options.now ?? new Date();

  const body = parseRequestBody(rawBody);
  const submittedPin = typeof body.pin === 'string' ? body.pin.trim() : '';
  const expectedPin = (env.ADMIN_PIN || RADAR_PIN).trim();

  if (!submittedPin || !expectedPin || !timingSafeStringEqual(submittedPin, expectedPin)) {
    return {
      status: 401,
      body: { ok: false, error: 'PIN inválido o no autorizado para analizar documentos.' },
    };
  }

  const mimeType = normalizeDocumentMimeType(body.mimeType);
  if (!mimeType) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Tipo de archivo no permitido. Usa PDF, PNG, JPG o WEBP.',
      },
    };
  }

  const cleanBase64 = extractCleanBase64(body.base64Data);
  if (!cleanBase64) {
    return {
      status: 400,
      body: {
        ok: false,
        error:
          'Archivo vacío, corrupto o demasiado grande (máximo 3.8 MB). Sube solo las páginas de edictos o una captura de pantalla.',
      },
    };
  }

  const nombreArchivo =
    typeof body.nombreArchivo === 'string'
      ? body.nombreArchivo.replace(/[\r\n\t]/g, ' ').trim().slice(0, 160)
      : 'documento';

  try {
    const ai = options.aiOverride ?? getGenAIClient();

    const response = await ai.models.generateContent({
      model: ANALIZAR_DOCUMENTO_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: `Analiza el archivo "${nombreArchivo}" y extrae en JSON únicamente los actos fiscales o administrativos impugnables concretos (edictos, créditos, oficios de observaciones, 69-B presuntos, clausuras, multas o requerimientos). Ignora leyes, decretos y reglamentos generales. Si no hay actos impugnables, responde [].`,
          },
        ],
      },
      config: {
        systemInstruction: DOCUMENT_ANALYSIS_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              empresa: {
                type: Type.STRING,
                description: 'Nombre o razón social del contribuyente o empresa afectada.',
              },
              rfc: {
                type: Type.STRING,
                description: 'RFC si es visible en el documento, de lo contrario cadena breve.',
              },
              plaza: {
                type: Type.STRING,
                description: 'Debe ser exactamente "Villahermosa" o "Cancún".',
              },
              fuente: {
                type: Type.STRING,
                description: 'Debe ser exactamente "Estrados" o "DOF / Periódicos Oficiales".',
              },
              urgencia: {
                type: Type.STRING,
                description: 'Siempre "Alta".',
              },
              impugnable: {
                type: Type.BOOLEAN,
                description: 'Siempre true.',
              },
              etapa_procesal: {
                type: Type.STRING,
                description: 'Etapa procesal y tipo de acto impugnable.',
              },
              detalle: {
                type: Type.STRING,
                description: 'Extracto del acto, número de oficio/expediente y plazo de defensa.',
              },
              telefono: {
                type: Type.STRING,
                description: 'Teléfono solo si aparece en el documento, si no cadena vacía.',
              },
              correo: {
                type: Type.STRING,
                description: 'Correo electrónico solo si aparece en el documento, si no cadena vacía.',
              },
            },
            required: [
              'empresa',
              'rfc',
              'plaza',
              'fuente',
              'urgencia',
              'impugnable',
              'etapa_procesal',
              'detalle',
              'telefono',
              'correo',
            ],
          },
        },
      },
    });

    const rawText = response.text ?? '[]';
    let prospectos: AnalyzedDocumentProspect[] = [];
    try {
      prospectos = sanitizeAnalyzedProspects(rawText, nombreArchivo, now);
    } catch {
      return {
        status: 502,
        body: {
          ok: false,
          error:
            'El análisis devolvió un formato inesperado. Intenta con una captura más nítida o menos páginas.',
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        prospectos,
        nombreArchivo,
      },
    };
  } catch (error: unknown) {
    console.error('Error en /api/analizar-documento:', error);
    const { status, message } = formatServerGeminiError(
      error,
      'No fue posible analizar el documento con Gemini.'
    );
    return { status, body: { ok: false, error: message } };
  }
}
