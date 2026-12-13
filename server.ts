import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  analyzeClientRequestWithGemini,
  regenerateQuestionsWithGemini,
} from './server/geminiService.ts';
import {
  verifyAndAssembleAnalysis,
  verifyQuoteAgainstSource,
  verifyRequirementEvidenceAndSupport,
} from './server/quoteVerifier.ts';
import type {
  ConfirmedRequirement,
  MissingDecision,
  UnclearItem,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIN_REQUEST_LENGTH = 5;
const MAX_REQUEST_LENGTH = 10000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 25;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateLimitBucket>();

function rateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const ip =
    (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();
  const existing = rateBuckets.get(ip);

  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests in a short window. Please wait a minute and try again.',
    });
    return;
  }

  existing.count += 1;
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '120kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'BriefReady API',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/analyze', rateLimitMiddleware, async (req, res) => {
    try {
      const requestText = req.body?.requestText;
      if (typeof requestText !== 'string') {
        res.status(400).json({ error: 'Please enter a valid text project request.' });
        return;
      }

      const trimmed = requestText.trim();
      if (!trimmed) {
        res.status(400).json({ error: 'Please enter a project request.' });
        return;
      }

      if (trimmed.length < MIN_REQUEST_LENGTH) {
        res.status(400).json({
          error: `Please provide at least ${MIN_REQUEST_LENGTH} characters so requirements can be analysed meaningfully.`,
        });
        return;
      }

      if (requestText.length > MAX_REQUEST_LENGTH) {
        res.status(400).json({
          error: `Project request exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()} character limit.`,
        });
        return;
      }

      const rawAiOutput = await analyzeClientRequestWithGemini(requestText);
      const verifiedAnalysis = verifyAndAssembleAnalysis(requestText, rawAiOutput);

      res.json(verifiedAnalysis);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
      console.error('[BriefReady /api/analyze error]:', message);

      if (message === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error: 'AI analysis service is not configured on the server.',
        });
        return;
      }

      if (message === 'INVALID_AI_JSON' || message === 'EMPTY_AI_RESPONSE') {
        res.status(502).json({
          error:
            'The AI returned an incomplete or malformed structure. Please retry the analysis.',
        });
        return;
      }

      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI request quota or rate limit temporarily reached. Please retry shortly.',
        });
        return;
      }

      res.status(502).json({
        error: 'Analysis is temporarily unavailable. Please try again.',
      });
    }
  });

  app.post('/api/questions/regenerate', rateLimitMiddleware, async (req, res) => {
    try {
      const sourceText = req.body?.sourceText;
      const confirmed = Array.isArray(req.body?.confirmed)
        ? (req.body.confirmed as ConfirmedRequirement[])
        : [];
      const unclear = Array.isArray(req.body?.unclear)
        ? (req.body.unclear as UnclearItem[])
        : [];
      const missing = Array.isArray(req.body?.missing)
        ? (req.body.missing as MissingDecision[])
        : [];

      if (typeof sourceText !== 'string' || !sourceText.trim()) {
        res.status(400).json({ error: 'Original request text is required to regenerate questions.' });
        return;
      }

      if (sourceText.length > MAX_REQUEST_LENGTH) {
        res.status(400).json({
          error: `Request text exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()} character limit.`,
        });
        return;
      }

      const questions = await regenerateQuestionsWithGemini({
        sourceText,
        confirmed,
        unclear,
        missing,
      });

      res.json({ questions });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
      console.error('[BriefReady /api/questions/regenerate error]:', message);
      res.status(502).json({
        error: 'Unable to regenerate client questions right now. Please try again.',
      });
    }
  });

  app.post('/api/verify-quote', (req, res) => {
    const sourceText = req.body?.sourceText;
    const evidence = req.body?.evidence;
    const requirementText = req.body?.requirementText;

    if (typeof sourceText !== 'string' || typeof evidence !== 'string') {
      res.status(400).json({ error: 'Both sourceText and evidence strings are required.' });
      return;
    }

    if (typeof requirementText === 'string' && requirementText.trim().length > 0) {
      res.json(verifyRequirementEvidenceAndSupport(sourceText, requirementText, evidence));
      return;
    }

    res.json(verifyQuoteAgainstSource(sourceText, evidence));
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://localhost:${port}`);
  });
}

// Start server when executed directly (not imported by tests)
const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start BriefReady server:', err);
    process.exit(1);
  });
}
