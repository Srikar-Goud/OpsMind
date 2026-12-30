import { recovery, recoveryEnabled } from './recovery.js';
import { learning } from './learning.js';
import { googleEnabled } from './google.js';
import { reports } from './queries.js';
import { timingSafeEqual, createHash } from 'node:crypto';
import { demo } from './demo.js';
import express from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { fileURLToPath } from 'node:url';
import { auth, limit, identify, membership, settings } from './auth.js';
import { q, check } from './db.js';
import { resources, hook } from './resources.js';
const app = express(),
  prod = process.env.NODE_ENV === 'production';
if (
  prod &&
  (!process.env.APP_ORIGIN?.startsWith('https://') ||
    !(process.env.EDGE_SECRET?.length >= 32))
)
  throw Error('HTTPS APP_ORIGIN and private EDGE_SECRET required');
if (process.env.RENDER) app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'upgrade-insecure-requests': prod ? [] : null,
        'script-src': ["'self'", 'https://challenges.cloudflare.com'],
        'frame-src': ['https://challenges.cloudflare.com'],
        'frame-ancestors': ["'none'"],
      },
    },
  }),
);
const version =
  process.env.RENDER_GIT_COMMIT || process.env.RELEASE_SHA || 'local';
app.get('/healthz', (_, res) => res.json({ ok: true, version }));
app.get('/readyz', async (_, res) => {
  const result = await q(
    "select 1 from platform_migrations where version='003-atlas'",
  );
  res.status(result.length ? 200 : 503).json({ ok: !!result.length, version });
});
const digest = (s) => createHash('sha256').update(s).digest();
app.use('/api', (req, res, next) => {
  const secret = process.env.EDGE_SECRET;
  if (secret)
    check(
      timingSafeEqual(digest(secret), digest(req.get('X-Ops-Edge') || '')),
      403,
    );
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(
  '/api',
  limit(240),
  express.json({ limit: '48kb' }),
  (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET' && req.path !== '/hook') {
      check(req.headers['x-ops'] === '1' && req.is('application/json'), 403);
      const expected =
        process.env.APP_ORIGIN ||
        (prod
          ? 'https://' + process.env.RENDER_EXTERNAL_HOSTNAME
          : 'http://' + req.headers.host);
      check(!req.headers.origin || req.headers.origin === expected, 403);
    }
    next();
  },
);
app.get('/api/config', (_, res) =>
  res.json({
    google: googleEnabled,
    recovery: recoveryEnabled,
    siteKey: process.env.TURNSTILE_SITE_KEY || null,
    registration:
      !prod ||
      !!(process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY),
    version,
  }),
);
app.use('/api/recovery', recovery);
app.use('/api/learning', identify, learning);
app.use('/api/demo', demo);
app.post('/api/hook', limit(30, 60000, 'hook'), hook);
app.use('/api/w/:wid', identify, membership, settings, reports, resources);
app.use('/api', auth, (_, res) => res.status(404).json({ error: 'Not found' }));
const root = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
app.use(express.static(root));
app.get('/{*path}', (_, res) => res.sendFile('index.html', { root }));
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e);
  if (
    [
      '53100',
      '53400',
      'ECONNREFUSED',
      'ETIMEDOUT',
      '57P03',
      '08006',
      'ENOTFOUND',
      '53300',
      'ECONNRESET',
      'EAI_AGAIN',
    ].includes(e.code) ||
    (!(e instanceof ZodError) &&
      !e.safe &&
      /timeout|connection terminated/i.test(e.message))
  ) {
    return res
      .status(503)
      .set('Retry-After', '5')
      .json({ error: 'Database unavailable. Retry shortly.' });
  }
  if (e.safe === 429) res.set('Retry-After', '60');
  const status =
    e.safe ||
    (e instanceof ZodError
      ? 400
      : e.code === '23505'
        ? 409
        : [400, 413].includes(e.status)
          ? e.status
          : 500);
  if (status === 500) console.error('Request failed', e.name, e.code);
  res.status(status).json({
    error: e.safe
      ? e.message
      : status === 409
        ? 'Already exists or changed. Refresh and retry.'
        : status === 500
          ? 'Service error.'
          : 'Check your input.',
  });
});
app.listen(process.env.PORT || 8787, prod ? '0.0.0.0' : '127.0.0.1', () =>
  console.log('OpsMind ready'),
);
