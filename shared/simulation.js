import { seedIncidents } from './seed.js';
export async function seed(kinds, analyze) {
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
