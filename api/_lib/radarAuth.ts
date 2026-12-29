import crypto from 'crypto';
import { parseRequestBody, type ApiResult } from './geminiServer.js';

// Server-side only fallback so the existing partner PIN continues working if ADMIN_PIN is not set.
// Never imported by frontend code under src/.
const DEFAULT_SERVER_RADAR_PIN = '5427';

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getExpectedRadarPin(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.ADMIN_PIN?.trim();
  return configured || DEFAULT_SERVER_RADAR_PIN;
}

export function isValidRadarPin(
  submittedPin: unknown,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const cleaned = typeof submittedPin === 'string' ? submittedPin.trim() : '';
  const expected = getExpectedRadarPin(env);
  if (!cleaned || !expected) return false;
  return timingSafeStringEqual(cleaned, expected);
}

export async function handleVerifyRadarPin(
  rawBody: unknown,
  options: { env?: NodeJS.ProcessEnv } = {}
): Promise<ApiResult> {
  const env = options.env ?? process.env;
  const body = parseRequestBody(rawBody);

  if (!isValidRadarPin(body.pin, env)) {
    return {
      status: 401,
      body: { ok: false, error: 'PIN incorrecto. Verifica la clave de acceso del despacho.' },
    };
  }

  return {
    status: 200,
    body: { ok: true },
  };
}
