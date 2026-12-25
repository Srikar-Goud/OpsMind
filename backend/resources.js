import { reserveAI } from './abuse.js';
import { Router } from 'express';
import { z } from 'zod';
import { q, uid, check, tx, audit, allowedAI } from './db.js';
import { repository } from './repository.js';
import { analyze } from './investigation.js';
import { limit, hash, token } from './auth.js';
const text = z.string().trim().min(1).max(160),
  opt = z.string().trim().max(300).default('');
const id = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9_-]{0,47}$/);
export const fields = z.object({
  title: opt,
  context: z
    .record(
      z.enum([
        'environment',
        'stack',
        'started',
        'error',
        'configuration',
        'dependencies',
        'userImpact',
        'businessImpact',
        'reproduce',
        'tried',
        'monitoring',
        'commit',
      ]),
      opt,
    )
    .optional(),
  description: z.string().trim().min(3).max(1500),
  service: text,
  severity: z.enum(severities),
  logs: z.string().max(4000).default(''),
  tags: opt,
  retrieval: z.enum(['Include', 'Exclude']).default('Include'),
  owner: opt,
  deployment: opt,
});
const create = fields.extend({ id });
import { transitions, severities } from '../shared/domain.js';
export const resources = Router();
resources.use((req, res, next) => {
  req.repo ??= repository(req.space.id);
  next();
});
resources.get('/state', async (req, res) => {
  const state = await req.repo.state(
    req.query.focus ? id.parse(req.query.focus) : undefined,
  );
  if (!req.demo) {
    const seen = new Set(
      (
        await q(
          'select event from notification_reads where wid=$1 and uid=$2 and event=any($3::text[])',
          req.space.id,
          req.user.id,
          state.event.map((e) => e.id),
        )
      ).map((r) => r.event),
    );
    state.event = state.event.map((e) => ({ ...e, read: seen.has(e.id) }));
  }
  if (!req.admin) state.delivery = [];
  res.json({
    ...state,
    provider:
      !req.demo &&
      allowedAI(req.space.id) &&
      !!(process.env.AI_PROVIDER === 'groq'
        ? process.env.GROQ_API_KEY
        : process.env.OPENROUTER_API_KEY),
  });
});
async function insert(repo, actor, input, key) {
  const item = create.parse(input);
  return repo.write(async (store) => {
    if (key) await store.add('delivery', { incidentId: item.id }, key);
    await store.add(
      'incident',
      {
        ...item,
        serviceId: await store.serviceId(item.service),
        status: 'open',
        revision: 1,
      },
      item.id,
    );
    await store.add('event', {
      incidentId: item.id,
      actor,
      action: 'Created incident',
      status: 'open',
    });
    return { id: item.id };
  });
}
async function checkOwner(req) {
  const owner = opt.parse(req.body.owner);
  if (owner)
    check(
      req.demo
        ? owner === 'demo'
        : (
            await q(
              'select uid from members where wid=$1 and uid=$2',
              req.space.id,
              owner,
            )
          ).length,
      400,
      'Choose a workspace member.',
    );
}
resources.post('/incident', async (req, res) => {
  await checkOwner(req);
  res.json(await insert(req.repo, req.user.id, req.body));
});
resources.post('/change', async (req, res) => {
  await checkOwner(req);
  const input = req.body,
    key = id.parse(input.id);
  await req.repo.write(async (store) => {
    const old = await store.get('incident', key);
    check(old, 404);
    check(
      old.revision === input.revision,
      409,
      'Record changed. Reload before editing.',
    );
    const row = { ...old, revision: old.revision + 1 };
    if (input.status) {
      check(
        transitions[old.status]?.includes(input.status),
        409,
        'Invalid transition.',
      );
      row.status = input.status;
      if (row.status === 'acknowledged') row.acknowledgedAt ??= Date.now();
      if (row.status === 'resolved')
        Object.assign(
          row,
          z
            .object({
              rootCause: text,
              resolution: text,
              outcome: text,
              lesson: text,
              failedAttempts: opt,
              investigation: opt,
            })
            .parse(input),
          { resolvedAt: Date.now() },
        );
      if (row.status === 'open') row.resolvedAt = null;
    } else {
      Object.assign(row, fields.parse(input));
      row.serviceId = await store.serviceId(row.service);
    }
    await store.update('incident', key, row);
    await store.add('event', {
      actor: req.user.id,
      incidentId: key,
      action: input.status ? 'Moved to ' + row.status : 'Edited incident',
      status: row.status,
      previous: { ...old, logs: undefined },
      resolution: row.status === 'resolved' ? row.resolution : null,
    });
  });
  res.json({ ok: true });
});
resources.post(
  '/investigate',
  limit(8, 60000, 'investigate'),
  async (req, res) => {
    const key = id.parse(req.body.id),
      state = await req.repo.state(key),
      incident = state.incident.find((i) => i.id === key);
    check(incident, 404);
    if (!req.demo && req.space.ai && allowedAI(req.space.id))
      await reserveAI(req.user.id, req.space.id);
    const run = await analyze(incident, state.incident, req.space, req.demo);
    await req.repo.write(async (store) => {
      check(
        (await store.get('incident', key))?.revision === incident.revision,
        409,
      );
      await store.add('run', run, run.id);
      await store.add('event', {
        actor: req.user.id,
        incidentId: key,
        action: 'Investigated · ' + run.records.length + ' sources retrieved',
        runId: run.id,
        status: incident.status,
      });
    });
    res.json({ id: run.id });
  },
);
resources.post('/decision', async (req, res) => {
  const data = z
    .object({
      runId: text,
      suggestion: text,
      decision: z.enum(['Verified', 'Rejected']),
    })
    .parse(req.body);
  await req.repo.write(async (store) => {
    const run = await store.get('run', data.runId);
    check(
      run?.suggestions.some((s) => s.id === data.suggestion),
      404,
    );
    await store.add('decision', {
      ...data,
      actor: req.user.id,
      incidentId: run.incidentId,
    });
    await store.add('event', {
      actor: req.user.id,
      incidentId: run.incidentId,
      action: data.decision + ' ' + data.suggestion,
      runId: data.runId,
    });
  });
  res.json({ ok: true });
});
export async function hook(req, res) {
  const auth = req.headers.authorization;
  check(auth?.startsWith('Bearer '), 401);
  const [hook] = await q(
    'select wid from hooks where digest=$1',
    hash(auth.slice(7)),
  );
  check(hook, 401);
  const key = text.parse(req.headers['idempotency-key']);
  res.json(
    await insert(
      repository(hook.wid),
      'Webhook',
      { ...req.body, owner: '' },
      hash(key),
    ),
  );
}

const artifact = z.object({
  id: text.optional(),
  name: text,
  revision: z.number().int().optional(),
});
const service = artifact.extend({
  health: z.enum(['Unknown', 'Healthy', 'Degraded', 'Offline']),
  dependencies: z.array(text).max(30),
});
const book = artifact.extend({
  service: text,
  steps: z.array(z.string().trim().min(1).max(500)).min(1).max(40),
});
for (const kind of ['service', 'runbook'])
  resources.post('/' + kind, async (req, res) => {
    const {
      id: key,
      revision,
      ...data
    } = (kind === 'service' ? service : book).parse(req.body);
    const saved = await req.repo.write(async (store) => {
      const value = { ...data, revision: 1 };
      if (kind === 'service')
        for (const ref of data.dependencies)
          check(
            ref !== key && (await store.get('service', ref)),
            400,
            'Unknown dependency.',
          );
      const id = key || uid();
      if (kind === 'service') await store.rename(id, data.name);
      else value.serviceId = await store.serviceId(data.service);
      if (key) {
        const old = await store.get(kind, key);
        check(old, 404);
        check(old.revision === revision, 409, 'Changed since opening. Reload.');
        if (kind === 'runbook')
          await store.add('version', { ...old, bookId: id });
        value.revision = revision + 1;
        await store.update(kind, id, value);
      } else await store.add(kind, value, id);
      await store.add('event', {
        actor: req.user.id,
        action: (key ? 'Updated ' : 'Created ') + kind + ' · ' + value.name,
      });
      return { id };
    });
    res.json(saved);
  });
resources.post('/complete', async (req, res) => {
  const d = z
    .object({
      incidentId: id,
      bookId: text,
      revision: z.number(),
      step: z.number().int().nonnegative(),
    })
    .parse(req.body);
  await req.repo.write(async (store) => {
    const book = await store.get('runbook', d.bookId);
    check(
      book &&
        book.revision === d.revision &&
        book.steps[d.step] &&
        (await store.get('incident', d.incidentId)),
      404,
    );
    await store.add(
      'completion',
      { ...d, actor: req.user.id },
      [d.incidentId, d.bookId, d.revision, d.step].join(':'),
    );
    await store.add('event', {
      incidentId: d.incidentId,
      actor: req.user.id,
      action: 'Completed ' + book.name + ' step ' + (d.step + 1),
    });
  });
  res.json({ ok: true });
});
resources.post('/rotate', limit(5, 60000, 'rotate'), async (req, res) => {
  check(req.admin && !req.demo, 403);
  const secret = token();
  await tx(async (sql) => {
    await sql(
      'insert into hooks values($1,$2) on conflict(wid) do update set digest=excluded.digest',
      req.space.id,
      hash(secret),
    );
    await audit(sql, req.space.id, req.user.id, 'Rotated webhook credential');
  });
  res.json({ token: secret });
});
