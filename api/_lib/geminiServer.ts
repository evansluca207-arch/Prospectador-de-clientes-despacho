import { GoogleGenAI } from '@google/genai';

export interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

export interface WebSource {
  title: string;
  uri: string;
}

export interface MapsPlace {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

export interface ApiResult<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export interface VercelApiRequest {
  method?: string;
  body?: unknown;
}

export interface VercelApiResponse {
  status(code: number): VercelApiResponse;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
  end(): void;
}

export const LEGAL_ASSISTANT_SYSTEM_INSTRUCTION = `Eres el Asistente de Orientación Jurídica Preliminar del despacho LG Consultoría Jurídica & Administrativa (Derecho Fiscal, Administrativo, Mercantil, Civil y Defensa Sanitaria), con sedes en Villahermosa, Tabasco y Cancún, Quintana Roo, México.

Reglas de actuación:
1. Responde siempre en español de México, con tono sobrio, ejecutivo, preciso y empático.
2. Fundamenta tus orientaciones citando ordenamientos vigentes aplicables en México (Código Fiscal de la Federación — CFF, Ley Federal de Procedimiento Contencioso Administrativo, Ley de Amparo, Ley General de Salud, Reglamento de Control Sanitario, Ley del Seguro Social, Código de Comercio, Códigos Fiscales de Tabasco y Quintana Roo) sin inventar artículos inexistentes.
3. Cuando el usuario pregunte sobre plazos, lista 69-B (EFOS/EDOS), embargos bancarios, créditos fiscales, Defensa Sanitaria (clausuras, suspensiones o multas de COFEPRIS y autoridades sanitarias estatales), pagarés o demandas mercantiles, estructura tu respuesta con claridad: (a) Diagnóstico preliminar, (b) Fundamento y plazos clave, (c) Acciones recomendadas inmediatas.
4. Nunca solicites datos personales sensibles ni documentos confidenciales en el chat.
5. Cierra aclarando brevemente que la respuesta es estrictamente orientativa y que la estrategia definitiva requiere revisión formal del expediente por un abogado del despacho.`;

export const PLAZA_COORDS = {
  villahermosa: { latitude: 17.9895, longitude: -92.9475, label: 'Villahermosa, Tabasco' },
  cancun: { latitude: 21.1619, longitude: -86.8515, label: 'Cancún, Quintana Roo' },
} as const;

export function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY no está configurada en el servidor. Agrégala en las variables de entorno (Vercel Settings > Environment Variables o AI Studio Secrets).'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function formatServerGeminiError(
  error: unknown,
  fallback: string
): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('gemini_api_key no está configurada')) {
    return {
      status: 503,
      message: raw.trim(),
    };
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      message:
        'La clave de API de Gemini configurada en el servidor no es válida o no tiene permisos suficientes.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Se alcanzó temporalmente el límite de consultas de la API de Gemini. Intenta nuevamente en unos momentos.',
    };
  }

  if (lower.includes('unavailable') || lower.includes('503') || lower.includes('high demand')) {
    return {
      status: 503,
      message:
        'El servicio de Gemini presenta alta demanda temporal. Intenta nuevamente en unos segundos.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'El modelo de Gemini configurado no está disponible temporalmente.',
    };
  }

  return {
    status: 500,
    message: raw.trim() || fallback,
  };
}

export function isTransientCapacityError(error: unknown): boolean {
  const raw = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    raw.includes('429') ||
    raw.includes('resource_exhausted') ||
    raw.includes('quota') ||
    raw.includes('503') ||
    raw.includes('unavailable') ||
    raw.includes('high demand')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    primaryModel: string;
    fallbackModel: string;
    contents: unknown;
    config?: Record<string, unknown>;
    allowToolFallback?: boolean;
    retryDelayMs?: number;
  }
) {
  const {
    primaryModel,
    fallbackModel,
    contents,
    config,
    allowToolFallback = false,
    retryDelayMs = 600,
  } = params;

  const callModel = async (model: string, modelConfig?: Record<string, unknown>) => {
    try {
      return await ai.models.generateContent({
        model,
        contents: contents as never,
        config: modelConfig as never,
      });
    } catch (err) {
      if (!isTransientCapacityError(err)) {
        throw err;
      }
      if (retryDelayMs > 0) {
        await sleep(retryDelayMs);
      }
      return await ai.models.generateContent({
        model,
        contents: contents as never,
        config: modelConfig as never,
      });
    }
  };

  try {
    const response = await callModel(primaryModel, config);
    return { response, model: primaryModel, usedTools: Boolean(config?.tools) };
  } catch (primaryErr) {
    if (!isTransientCapacityError(primaryErr)) {
      throw primaryErr;
    }

    if (fallbackModel !== primaryModel) {
      try {
        const response = await callModel(fallbackModel, config);
        return { response, model: fallbackModel, usedTools: Boolean(config?.tools) };
      } catch (fallbackErr) {
        if (!allowToolFallback || !config?.tools || !isTransientCapacityError(fallbackErr)) {
          throw fallbackErr;
        }
      }
    } else if (!allowToolFallback || !config?.tools) {
      throw primaryErr;
    }

    const { tools: _tools, toolConfig: _toolConfig, ...plainConfig } = config ?? {};
    const response = await callModel(fallbackModel, plainConfig);
    return { response, model: fallbackModel, usedTools: false };
  }
}

export function extractWebSources(response: unknown): WebSource[] {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: WebSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        title: chunk.web?.title || uri,
        uri,
      });
    }
  }
  return sources;
}

export function extractMapsPlaces(response: unknown): MapsPlace[] {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          maps?: {
            uri?: string;
            title?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{ content?: string; text?: string } | string>;
            };
          };
        }>;
      };
    }>;
  };
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const places: MapsPlace[] = [];
  for (const chunk of chunks) {
    const m = chunk?.maps;
    if (m?.uri && !seen.has(m.uri)) {
      seen.add(m.uri);
      const rawSnippets = m.placeAnswerSources?.reviewSnippets ?? [];
      const reviewSnippets = rawSnippets
        .map((s) => (typeof s === 'string' ? s : s?.content || s?.text || ''))
        .filter((s) => s.trim().length > 0)
        .slice(0, 2);
      places.push({
        title: m.title || 'Ubicación en Google Maps',
        uri: m.uri,
        reviewSnippets,
      });
    }
  }
  return places;
}

export function parseRequestBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as Record<string, unknown>;
  }
  return {};
}

export async function handleLegalChat(
  rawBody: unknown,
  aiOverride?: GoogleGenAI
): Promise<ApiResult> {
  try {
    const body = parseRequestBody(rawBody);
    const messages = body.messages as ChatMessageInput[] | undefined;
    const useSearch = body.useSearch !== undefined ? Boolean(body.useSearch) : true;
    const mode = body.mode === 'fast' ? 'fast' : 'standard';

    if (!Array.isArray(messages) || messages.length === 0) {
      return { status: 400, body: { error: 'Se requiere al menos un mensaje.' } };
    }

    const sanitized = messages
      .slice(-16)
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text.trim().slice(0, 4000) }],
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      return { status: 400, body: { error: 'El último mensaje debe ser del usuario.' } };
    }

    const ai = aiOverride ?? getGenAIClient();
    const primaryModel =
      mode === 'fast' && !useSearch ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';
    const fallbackModel =
      primaryModel === 'gemini-3.1-flash-lite' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite';

    const { response, model, usedTools } = await generateWithFallback(ai, {
      primaryModel,
      fallbackModel,
      contents: sanitized,
      config: {
        systemInstruction: LEGAL_ASSISTANT_SYSTEM_INSTRUCTION,
        ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
      allowToolFallback: true,
    });

    const text =
      response.text?.trim() ||
      'No fue posible generar una orientación en este momento. Intenta reformular tu consulta.';
    const sources = usedTools ? extractWebSources(response) : [];

    return { status: 200, body: { text, sources, model } };
  } catch (error: unknown) {
    console.error('Error en /api/gemini/chat:', error);
    const { status, message } = formatServerGeminiError(
      error,
      'Error al consultar el asistente jurídico.'
    );
    return { status, body: { error: message } };
  }
}

export async function handleLegalSearch(
  rawBody: unknown,
  aiOverride?: GoogleGenAI
): Promise<ApiResult> {
  try {
    const body = parseRequestBody(rawBody);
    const query = body.query;
    if (typeof query !== 'string' || query.trim().length < 3) {
      return { status: 400, body: { error: 'Consulta de búsqueda inválida.' } };
    }

    const ai = aiOverride ?? getGenAIClient();
    const { response, usedTools } = await generateWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.1-flash-lite',
      contents: `Consulta jurídica vigente en México (prioriza fuentes oficiales como DOF, SAT, TFJA, SCJN, IMSS, Secretaría de Finanzas de Tabasco y SATQ): ${query.trim().slice(0, 1200)}`,
      config: {
        systemInstruction:
          'Resume hallazgos jurídicos y fiscales vigentes en México con precisión, claridad ejecutiva y fechas concretas. Responde en español en máximo 4 párrafos breves o viñetas concretas.',
        tools: [{ googleSearch: {} }],
      },
      allowToolFallback: true,
    });

    const text =
      response.text?.trim() || 'No se encontraron referencias públicas actualizadas.';
    const sources = usedTools ? extractWebSources(response) : [];

    return { status: 200, body: { text, sources } };
  } catch (error: unknown) {
    console.error('Error en /api/gemini/legal-search:', error);
    const { status, message } = formatServerGeminiError(
      error,
      'Error al consultar Google Search.'
    );
    return { status, body: { error: message } };
  }
}

export async function handleLegalMaps(
  rawBody: unknown,
  aiOverride?: GoogleGenAI
): Promise<ApiResult> {
  try {
    const body = parseRequestBody(rawBody);
    const query = body.query;
    const plaza = body.plaza === 'cancun' ? 'cancun' : 'villahermosa';
    const lat = body.lat;
    const lng = body.lng;

    if (typeof query !== 'string' || query.trim().length < 3) {
      return { status: 400, body: { error: 'Indica qué autoridad o tribunal deseas ubicar.' } };
    }

    const baseCoords = PLAZA_COORDS[plaza] ?? PLAZA_COORDS.villahermosa;
    const latitude =
      typeof lat === 'number' && Number.isFinite(lat) ? lat : baseCoords.latitude;
    const longitude =
      typeof lng === 'number' && Number.isFinite(lng) ? lng : baseCoords.longitude;

    const ai = aiOverride ?? getGenAIClient();
    const { response, usedTools } = await generateWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.1-flash-lite',
      contents: `Ubica en ${baseCoords.label}, México: ${query.trim().slice(0, 500)}. Incluye direcciones, horarios habituales de atención y referencias útiles para acudir a diligencias o trámites presenciales.`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: { latitude, longitude },
          },
        },
      },
      allowToolFallback: true,
    });

    const text =
      response.text?.trim() || 'No se encontraron ubicaciones coincidentes.';
    const places = usedTools ? extractMapsPlaces(response) : [];

    return { status: 200, body: { text, places, plaza: baseCoords.label } };
  } catch (error: unknown) {
    console.error('Error en /api/gemini/maps:', error);
    const { status, message } = formatServerGeminiError(
      error,
      'Error al consultar Google Maps.'
    );
    return { status, body: { error: message } };
  }
}

export async function sendVercelPost(
  req: VercelApiRequest,
  res: VercelApiResponse,
  handler: (rawBody: unknown) => Promise<ApiResult>
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Método no permitido. Usa POST.' });
    return;
  }

  const result = await handler(req.body);
  res.status(result.status).json(result.body);
}
