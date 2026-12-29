import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleLegalChat,
  handleLegalMaps,
  handleLegalSearch,
} from './api/_lib/geminiServer.js';
import { handleTriggerRadar } from './api/_lib/triggerRadarServer.js';
import { handleAnalizarDocumento } from './api/_lib/analizarDocumentoServer.js';
import { handleVerifyRadarPin } from './api/_lib/radarAuth.js';
import {
  aiPublicRateLimiter,
  getClientIpFromHeaders,
  pinVerifyRateLimiter,
} from './api/_lib/rateLimit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  // Multimodal PDF / screenshot analysis for Estrados & Periódicos Oficiales (needs higher body limit before global 1mb parser)
  app.post('/api/analizar-documento', express.json({ limit: '6mb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await handleAnalizarDocumento(req.body);
    return res.status(result.status).json(result.body);
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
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

  // Rate limit helper for public AI endpoints
  const checkAiRateLimit = (req: express.Request, res: express.Response): boolean => {
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const decision = aiPublicRateLimiter.check(ip);
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      res.status(429).json({
        error: `Demasiadas consultas seguidas. Espera ${decision.retryAfterSeconds} segundos antes de volver a intentar.`,
      });
      return false;
    }
    return true;
  };

  // 1. Multi-turn Legal Assistant Chat (with optional Google Search Grounding)
  app.post('/api/gemini/chat', async (req, res) => {
    if (!checkAiRateLimit(req, res)) return;
    const result = await handleLegalChat(req.body);
    return res.status(result.status).json(result.body);
  });

  // 2. Search Grounding for live Mexican legal/tax updates (RMF, CFF, 69-B, DOF)
  app.post('/api/gemini/legal-search', async (req, res) => {
    if (!checkAiRateLimit(req, res)) return;
    const result = await handleLegalSearch(req.body);
    return res.status(result.status).json(result.body);
  });

  // 3. Maps Grounding for Courts, SAT, TFJA, IMSS & Fiscal Offices in Tabasco & Q. Roo
  app.post('/api/gemini/maps', async (req, res) => {
    if (!checkAiRateLimit(req, res)) return;
    const result = await handleLegalMaps(req.body);
    return res.status(result.status).json(result.body);
  });

  // 4. Server-side PIN verification for Private Radar Panel
  app.post('/api/verify-radar-pin', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIpFromHeaders(req.headers, req.ip || req.socket.remoteAddress);
    const decision = pinVerifyRateLimiter.check(ip);
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      return res.status(429).json({
        ok: false,
        error: `Demasiados intentos. Espera ${decision.retryAfterSeconds} segundos antes de volver a intentar.`,
      });
    }
    const result = await handleVerifyRadarPin(req.body);
    return res.status(result.status).json(result.body);
  });

  // 5. Manual GitHub Actions trigger for Radar Fiscal workflow (radar_diario.yml)
  app.post('/api/trigger-radar', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await handleTriggerRadar(req.body);
    return res.status(result.status).json(result.body);
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true' || Boolean(process.env.K_SERVICE);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        // Attach Vite's WebSocket endpoint to the Express HTTP server on port 3000.
        // In Vite 8 middlewareMode, leaving ws unspecified or false still makes @vite/client
        // dial port 24678 and throw "WebSocket closed without opened." behind single-port proxies.
        ws: { server: httpServer },
        watch: disableHmr ? null : {},
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `LG Consultoría Jurídica & Administrativa LegalTech PWA listening on http://0.0.0.0:${PORT}`
    );
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
