import crypto from 'crypto';
import { RADAR_PIN } from '../../src/config/firmConfig.js';
import { parseRequestBody, type ApiResult } from './geminiServer.js';

export const GITHUB_RADAR_DISPATCH_URL =
  'https://api.github.com/repos/evansluca207-arch/Prospectador-de-clientes-despacho/actions/workflows/radar_diario.yml/dispatches';

export type ServerFetchLike = (
  input: string | URL,
  init?: RequestInit
) => Promise<{ status: number; ok: boolean; text(): Promise<string> }>;

export interface TriggerRadarOptions {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: ServerFetchLike;
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare against itself to avoid leaking length timing trivially
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function handleTriggerRadar(
  rawBody: unknown,
  options: TriggerRadarOptions = {}
): Promise<ApiResult> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;

  const body = parseRequestBody(rawBody);
  const submittedPin = typeof body.pin === 'string' ? body.pin.trim() : '';
  const expectedPin = (env.ADMIN_PIN || RADAR_PIN).trim();

  if (!submittedPin || !expectedPin || !timingSafeStringEqual(submittedPin, expectedPin)) {
    return {
      status: 401,
      body: { ok: false, error: 'PIN inválido o no autorizado para ejecutar el Radar.' },
    };
  }

  const githubToken = env.GITHUB_TOKEN?.trim();
  if (!githubToken) {
    return {
      status: 503,
      body: {
        ok: false,
        error:
          'GITHUB_TOKEN no está configurado en el servidor. Agrégalo en Vercel Settings > Environment Variables.',
      },
    };
  }

  try {
    const ghResponse = await fetchImpl(GITHUB_RADAR_DISPATCH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'lg-consultoria-radar-dispatcher',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ref: 'main' }),
    });

    if (ghResponse.status === 204 || ghResponse.ok) {
      return { status: 200, body: { ok: true } };
    }

    let detail = '';
    try {
      const rawText = await ghResponse.text();
      if (rawText) {
        const parsed = JSON.parse(rawText) as { message?: string };
        detail = typeof parsed.message === 'string' ? parsed.message.trim() : '';
      }
    } catch {
      // Ignore non-JSON GitHub error body
    }

    if (ghResponse.status === 401 || ghResponse.status === 403) {
      return {
        status: ghResponse.status,
        body: {
          ok: false,
          error:
            'GITHUB_TOKEN no tiene permisos suficientes (se requiere permiso workflow / Actions: Read and write).',
        },
      };
    }

    if (ghResponse.status === 404 || ghResponse.status === 422) {
      return {
        status: ghResponse.status,
        body: {
          ok: false,
          error: detail
            ? `No se pudo iniciar radar_diario.yml en GitHub: ${detail}`
            : 'No se encontró el workflow radar_diario.yml en la rama main del repositorio.',
        },
      };
    }

    return {
      status: 502,
      body: {
        ok: false,
        error: detail
          ? `GitHub devolvió un error (${ghResponse.status}): ${detail}`
          : `GitHub devolvió un error inesperado (${ghResponse.status}). Intenta de nuevo en unos momentos.`,
      },
    };
  } catch (err: unknown) {
    console.error('Error en /api/trigger-radar:', err);
    return {
      status: 502,
      body: {
        ok: false,
        error: 'No fue posible conectar con GitHub Actions en este momento. Intenta nuevamente.',
      },
    };
  }
}
