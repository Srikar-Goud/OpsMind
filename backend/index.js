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
if (process.env.RENDER) app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'upgrade-insecure-requests': prod ? [] : null,
        'frame-ancestors': ["'none'"],
      },
    },
  }),
);
app.get('/healthz', (_, res) => res.json({ ok: true }));
app.get('/readyz', async (_, res) => {
  await q('select 1 from users limit 1');
  res.json({ ok: true });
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
app.use('/api/demo', demo);
app.post('/api/hook', limit(30), hook);
app.use('/api/w/:wid', identify, membership, settings, resources);
app.use('/api', auth, (_, res) => res.status(404).json({ error: 'Not found' }));
const root = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
app.use(express.static(root));
app.get('/{*path}', (_, res) => res.sendFile('index.html', { root }));
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e);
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
  res
    .status(status)
    .json({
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
