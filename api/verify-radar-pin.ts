import {
  sendVercelPost,
  type VercelApiRequest,
  type VercelApiResponse,
} from './_lib/geminiServer.js';
import { handleVerifyRadarPin } from './_lib/radarAuth.js';
import { getClientIpFromHeaders, pinVerifyRateLimiter } from './_lib/rateLimit.js';

export default async function handler(
  req: VercelApiRequest & { headers?: Record<string, string | string[] | undefined> },
  res: VercelApiResponse
): Promise<void> {
  if (req.method === 'POST') {
    const clientIp = getClientIpFromHeaders(req.headers);
    const limit = pinVerifyRateLimiter.check(clientIp);
    if (!limit.allowed) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: `Demasiados intentos. Espera ${limit.retryAfterSeconds} segundos antes de volver a intentar.`,
      });
      return;
    }
  }
  await sendVercelPost(req, res, handleVerifyRadarPin);
}
