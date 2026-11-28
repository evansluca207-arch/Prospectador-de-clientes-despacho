import type { VercelApiRequest, VercelApiResponse } from './_lib/geminiServer.js';

export default function handler(req: VercelApiRequest, res: VercelApiResponse): void {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Método no permitido. Usa GET.' });
    return;
  }

  res.status(200).json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}
