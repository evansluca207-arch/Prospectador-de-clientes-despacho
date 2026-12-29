import {
  handleLegalSearch,
  sendVercelPost,
  type VercelApiRequest,
  type VercelApiResponse,
} from '../_lib/geminiServer.js';
import { aiPublicRateLimiter, getClientIpFromHeaders } from '../_lib/rateLimit.js';

export default async function handler(
  req: VercelApiRequest & { headers?: Record<string, string | string[] | undefined> },
  res: VercelApiResponse
): Promise<void> {
  if (req.method === 'POST') {
    const decision = aiPublicRateLimiter.check(getClientIpFromHeaders(req.headers));
    if (!decision.allowed) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      res.status(429).json({
        error: `Demasiadas consultas seguidas. Espera ${decision.retryAfterSeconds} segundos antes de volver a intentar.`,
      });
      return;
    }
  }
  await sendVercelPost(req, res, handleLegalSearch);
}
