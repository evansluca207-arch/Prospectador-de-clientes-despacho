import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY no está configurada en el entorno del servidor.'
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

function formatServerGeminiError(error: unknown, fallback: string): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      message:
        'La clave de API de Gemini configurada en Settings > Secrets no es válida o no tiene permisos suficientes.',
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

function isTransientCapacityError(error: unknown): boolean {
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

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    primaryModel: string;
    fallbackModel: string;
    contents: unknown;
    config?: Record<string, unknown>;
    allowToolFallback?: boolean;
  }
) {
  const { primaryModel, fallbackModel, contents, config, allowToolFallback = false } = params;

  try {
    const response = await ai.models.generateContent({
      model: primaryModel,
      contents: contents as never,
      config: config as never,
    });
    return { response, model: primaryModel, usedTools: Boolean(config?.tools) };
  } catch (primaryErr) {
    if (!isTransientCapacityError(primaryErr)) {
      throw primaryErr;
    }

    if (fallbackModel !== primaryModel) {
      try {
        const response = await ai.models.generateContent({
          model: fallbackModel,
          contents: contents as never,
          config: config as never,
        });
        return { response, model: fallbackModel, usedTools: Boolean(config?.tools) };
      } catch (fallbackErr) {
        if (!allowToolFallback || !config?.tools || !isTransientCapacityError(fallbackErr)) {
          throw fallbackErr;
        }
      }
    } else if (!allowToolFallback || !config?.tools) {
      throw primaryErr;
    }

    // Final graceful fallback when grounding tool quota is temporarily exhausted
    const { tools: _tools, toolConfig: _toolConfig, ...plainConfig } = config ?? {};
    const response = await ai.models.generateContent({
      model: fallbackModel,
      contents: contents as never,
      config: plainConfig as never,
    });
    return { response, model: fallbackModel, usedTools: false };
  }
}

const LEGAL_ASSISTANT_SYSTEM_INSTRUCTION = `Eres el Asistente de Orientación Jurídica Preliminar del despacho LG Consultoría Jurídica & Administrativa (Derecho Fiscal, Administrativo, Mercantil, Civil y Bancario), con sedes en Villahermosa, Tabasco y Cancún, Quintana Roo, México.

Reglas de actuación:
1. Responde siempre en español de México, con tono sobrio, ejecutivo, preciso y empático.
2. Fundamenta tus orientaciones citando ordenamientos vigentes aplicables en México (Código Fiscal de la Federación — CFF, Ley Federal de Procedimiento Contencioso Administrativo, Ley de Amparo, Ley del Seguro Social, Código de Comercio, Códigos Fiscales de Tabasco y Quintana Roo) sin inventar artículos inexistentes.
3. Cuando el usuario pregunte sobre plazos, lista 69-B (EFOS/EDOS), embargos bancarios, créditos fiscales, pagarés o demandas mercantiles, estructura tu respuesta con claridad: (a) Diagnóstico preliminar, (b) Fundamento y plazos clave, (c) Acciones recomendadas inmediatas.
4. Nunca solicites datos personales sensibles ni documentos confidenciales en el chat.
5. Cierra aclarando brevemente que la respuesta es estrictamente orientativa y que la estrategia definitiva requiere revisión formal del expediente por un abogado del despacho.`;

const PLAZA_COORDS = {
  villahermosa: { latitude: 17.9895, longitude: -92.9475, label: 'Villahermosa, Tabasco' },
  cancun: { latitude: 21.1619, longitude: -86.8515, label: 'Cancún, Quintana Roo' },
} as const;

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

interface WebSource {
  title: string;
  uri: string;
}

interface MapsPlace {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

function extractWebSources(response: unknown): WebSource[] {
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

function extractMapsPlaces(response: unknown): MapsPlace[] {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // External Python data feeds (serves public/data/*.json if present, or clean 200 empty status)
  app.get('/data/:feed', (req, res, next) => {
    const allowedFeeds = new Set(['lista_69b.json', 'radar_prospectos.json']);
    const feed = req.params.feed;
    if (!allowedFeeds.has(feed)) return next();

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const candidatePaths = [
      path.resolve(__dirname, 'public', 'data', feed),
      path.resolve(__dirname, 'dist', 'data', feed),
    ];
    for (const filePath of candidatePaths) {
      if (fs.existsSync(filePath)) {
        res.type('application/json');
        return res.sendFile(filePath);
      }
    }
    return res.status(200).json({ ready: false, records: [] });
  });

  // 1. Multi-turn Legal Assistant Chat (with optional Google Search Grounding)
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const { messages, useSearch = true, mode = 'standard' } = req.body as {
        messages?: ChatMessageInput[];
        useSearch?: boolean;
        mode?: 'standard' | 'fast';
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Se requiere al menos un mensaje.' });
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
        return res.status(400).json({ error: 'El último mensaje debe ser del usuario.' });
      }

      const ai = getGenAIClient();
      const primaryModel =
        mode === 'fast' && !useSearch ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const { response, model, usedTools } = await generateWithFallback(ai, {
        primaryModel,
        fallbackModel: 'gemini-3.1-flash-lite',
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

      return res.json({ text, sources, model });
    } catch (error: unknown) {
      console.error('Error en /api/gemini/chat:', error);
      const { status, message } = formatServerGeminiError(
        error,
        'Error al consultar el asistente jurídico.'
      );
      return res.status(status).json({ error: message });
    }
  });

  // 2. Search Grounding for live Mexican legal/tax updates (RMF, CFF, 69-B, DOF)
  app.post('/api/gemini/legal-search', async (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (typeof query !== 'string' || query.trim().length < 3) {
        return res.status(400).json({ error: 'Consulta de búsqueda inválida.' });
      }

      const ai = getGenAIClient();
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

      return res.json({ text, sources });
    } catch (error: unknown) {
      console.error('Error en /api/gemini/legal-search:', error);
      const { status, message } = formatServerGeminiError(
        error,
        'Error al consultar Google Search.'
      );
      return res.status(status).json({ error: message });
    }
  });

  // 3. Maps Grounding for Courts, SAT, TFJA, IMSS & Fiscal Offices in Tabasco & Q. Roo
  app.post('/api/gemini/maps', async (req, res) => {
    try {
      const { query, plaza = 'villahermosa', lat, lng } = req.body as {
        query?: string;
        plaza?: 'villahermosa' | 'cancun';
        lat?: number;
        lng?: number;
      };

      if (typeof query !== 'string' || query.trim().length < 3) {
        return res.status(400).json({ error: 'Indica qué autoridad o tribunal deseas ubicar.' });
      }

      const baseCoords = PLAZA_COORDS[plaza] ?? PLAZA_COORDS.villahermosa;
      const latitude =
        typeof lat === 'number' && Number.isFinite(lat) ? lat : baseCoords.latitude;
      const longitude =
        typeof lng === 'number' && Number.isFinite(lng) ? lng : baseCoords.longitude;

      const ai = getGenAIClient();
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

      return res.json({ text, places, plaza: baseCoords.label });
    } catch (error: unknown) {
      console.error('Error en /api/gemini/maps:', error);
      const { status, message } = formatServerGeminiError(
        error,
        'Error al consultar Google Maps.'
      );
      return res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LG Consultoría Jurídica & Administrativa LegalTech PWA listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
