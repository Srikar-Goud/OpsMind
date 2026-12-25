import { Router } from 'express';
import { q, tx, check } from './db.js';
import { limit, token, hash } from './auth.js';
import { kinds, transient } from './repository.js';
import { resources } from './resources.js';
import { seedIncidents } from './seed.js';
import { analyze } from './investigation.js';

async function seed() {
  const state = Object.fromEntries(kinds.map((k) => [k, []]));
  state.members = [{ id: 'demo', name: 'Demo responder', role: 'owner' }];
  state.incident = seedIncidents
    .map((i) => ({
      ...i,
      revision: 1,
      created: Date.parse(i.createdAt),
      resolvedAt: Date.parse(i.resolvedAt),
    }))
    .reverse();
  const scenarios = [
    [
      'payments-api',
      'Payment gateway returns 502 after release',
      'connection acquisition timeout pool active=20 max=20',
    ],
    [
      'orders-api',
      'API latency spike at checkout',
      'slow query detected on orders_status_idx',
    ],
    ['auth-service', 'Authentication outage', 'Redis connection timeout'],
    ['catalog-api', 'Inventory dependency failure', 'upstream timed out'],
    [
      'payments-db',
      'Database connection exhaustion',
      'too many connections for role payments',
    ],
  ];
  const t = Date.now();
  const active = scenarios.map(([service, description, logs], n) => ({
    service,
    description,
    logs,
    id: 'INC-0' + (42 + n),
    revision: 1,
    status: n ? 'open' : 'investigating',
    severity: n ? 'P2' : 'P1',
    created: t - 5400000 - n * 600000,
    acknowledgedAt: n ? null : t - 5100000,
  }));
  state.incident.unshift(...active);
  state.service = scenarios.map(([name], n) => ({
    id: 'service-' + n,
    name,
    revision: 1,
    health: 'Degraded',
    dependencies:
      n === 0
        ? ['service-4']
        : n === 1
          ? ['service-0', 'service-2', 'service-3']
          : [],
  }));
  state.runbook = [
    {
      id: 'pool',
      revision: 1,
      name: 'Pool saturation check',
      service: 'payments-api',
      steps: [
        'Compare pool usage against the configured maximum.',
        'Review database connection headroom with the on-call engineer.',
      ],
    },
  ];
  for (const item of [...state.incident, ...state.runbook])
    item.serviceId =
      state.service.find((s) => s.name === item.service)?.id || null;
  const run = await analyze(active[0], state.incident, { memory: true }, true);
  state.run = [run];
  state.event = [
    'Investigated · ' + run.records.length + ' sources retrieved',
    'Started investigation',
    'Acknowledged',
    'Created incident',
  ].map((action, n) => ({
    id: 'event-' + n,
    action,
    actor: 'demo',
    incidentId: 'INC-042',
    created: [t, t - 4800000, t - 5100000, t - 5400000][n],
  }));
  return state;
}
export const demo = Router();
demo.use(limit(100, 60000, 'demo'), async (req, res, next) => {
  const now = Date.now(),
    prior = req.headers.cookie
      ?.split('; ')
      .find((c) => c.startsWith('sim='))
      ?.slice(4);
  let key = hash(prior || '');
  let [row] = await q(
    'select payload from simulations where digest=$1 and expires>$2',
    key,
    now,
  );
  if (!row || req.path === '/reset') {
    const raw = token();
    row = { payload: await seed() };
    await tx(async (sql) => {
      await sql(
        'delete from simulations where expires<=$1 or digest=$2',
        now,
        key,
      );
      key = hash(raw);
      await sql(
        'insert into simulations values($1,$2,$3)',
        key,
        now + 1800000,
        JSON.stringify(row.payload),
      );
      await sql(
        'delete from simulations where digest in (select digest from simulations order by expires desc offset 64)',
      );
    });
    res.cookie('sim', raw, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/demo',
      maxAge: 1800000,
    });
  }
  req.repo = {
    state: async () => row.payload,
    write: (fn) =>
      tx(async (sql) => {
        const [latest] = await sql(
          'select payload from simulations where digest=$1 and expires>$2 for update',
          key,
          Date.now(),
        );
        check(latest, 409, 'Simulation expired. Reload to reset.');
        const repo = transient(latest.payload),
          value = await repo.write(fn);
        const payload = JSON.stringify(await repo.state());
        check(
          Buffer.byteLength(payload) < 512000,
          429,
          'Simulation full. Reset to continue.',
        );
        await sql(
          'update simulations set payload=$2 where digest=$1',
          key,
          payload,
        );
        return value;
      }),
  };
  req.user = { id: 'demo' };
  req.demo = true;
  req.space = { memory: true };
  next();
});
demo.post('/reset', (_, res) => res.json({ ok: true }));
demo.use(resources);
