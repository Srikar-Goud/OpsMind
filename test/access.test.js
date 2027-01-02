import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
const base = 'http://127.0.0.1:18912/api';
export async function request(
  route,
  body,
  cookie = '',
  code = 200,
  extra = {},
) {
  const response = await fetch(base + route, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Ops': '1',
      cookie,
      ...extra,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const out = await response.json();
  assert.equal(
    response.status,
    code,
    route + ' ' + JSON.stringify(out).slice(0, 120),
  );
  return { ...out, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
test('sessions, membership, one-time invitations, persistence', async (t) => {
  const dir = await mkdtemp(path.resolve('test-results-'));
  let child;
  async function start() {
    child = spawn(process.execPath, ['backend/index.js'], {
      env: {
        PORT: '18912',
        PGDATA_LOCAL: dir,
        DOTENV_CONFIG_PATH: '/dev/null',
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    await once(child.stdout, 'data', { signal: AbortSignal.timeout(60000) });
  }
  t.after(async () => {
    child.kill();
    await once(child, 'exit');
    await rm(dir, { force: true, recursive: true });
  });
  await start();
  const creds = {
    email: 'alpha@example.org',
    name: 'Alpha',
    password: 'test credential only',
    workspace: 'Alpha',
  };
  await request('/me', null, '', 401);
  await request('/register', creds, '', 403, {
    Origin: 'https://wrong.example',
  });
  const a = (await request('/register', creds)).cookie;
  const b = (
    await request('/register', { ...creds, email: 'beta@example.org' })
  ).cookie;
  await request('/learning', null, '', 401);
  await request('/learning', { lesson: 'unknown', note: 'test' }, a, 400);
  await request(
    '/learning',
    { lesson: 'pool', saved: true, note: 'private' },
    a,
  );
  const viewed = await request('/learning', { lesson: 'pool', view: true }, a);
  assert.ok(Number(viewed.viewed) > 2147483647);
  const updatedLesson = await request('/learning', { lesson: 'pool', completed: true }, a);
  assert.equal(updatedLesson.viewed, viewed.viewed);
  assert.equal((await request('/learning', null, a))[0].note, 'private');
  assert.equal((await request('/learning', null, b))[0], undefined);
  const wid = (await request('/me', null, a)).spaces[0].id;
  const w = '/w/' + wid;
  const i = {
    id: 'INC-1',
    service: 'checkout',
    severity: 'P1',
    description: 'Payment latency',
  };
  for (const [path, body] of Object.entries({
    state: null,
    incident: i,
    change: i,
    investigate: i,
    decision: i,
    member: i,
    settings: i,
    invite: i,
    service: i,
    runbook: i,
    complete: i,
    rotate: i,
  })) {
    await request(w + '/' + path, body, b, 403);
    await request(w + '/' + path, body, '', 401);
  }
  const results = await Promise.all(
    [1, 2].map(() =>
      fetch(base + w + '/incident', {
        method: 'POST',
        headers: {
          cookie: a,
          'X-Ops': '1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(i),
      }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const state = async () => request(w + '/state', null, a);
  assert.equal((await state()).incident.length, 1);
  await request(w + '/incident', i, a, 409);
  await request(
    w + '/change',
    { id: i.id, status: 'resolved', revision: 1 },
    a,
    409,
  );
  let revision = 1;
  for (const status of [
    'acknowledged',
    'investigating',
    'mitigated',
    'monitoring',
    'resolved',
  ]) {
    await request(
      w + '/change',
      {
        id: i.id,
        status,
        revision: revision++,
        rootCause: 'Pool saturation',
        resolution: 'Scale',
        lesson: 'Observe',
        outcome: 'Recovered',
      },
      a,
    );
  }
  const second = { ...i, id: 'INC-2' };
  await request(w + '/incident', second, a);
  for (let n = 0; n < 2; n++)
    await request(w + '/investigate', { id: second.id }, a);
  const runs = (await state()).run;
  assert.equal(runs.length, 2);
  assert.equal(runs[0].suggestions[0].evidence[0].incidentId, i.id);
  const service = await request(
    w + '/service',
    { name: 'checkout', health: 'Unknown', dependencies: [] },
    a,
  );
  await request(
    w + '/service',
    { name: 'web', health: 'Healthy', dependencies: [service.id] },
    a,
  );
  const book = {
    name: 'Check',
    service: 'checkout',
    steps: ['Compare metrics'],
  };
  const saved = await request(w + '/runbook', book, a);
  await request(w + '/runbook', { ...book, id: saved.id, revision: 1 }, a);
  await request(
    w + '/complete',
    { bookId: saved.id, revision: 2, incidentId: i.id, step: 0 },
    a,
  );
  assert.equal((await state()).version.length, 1);
  const credential = (await request(w + '/rotate', {}, a)).token;
  const headers = {
    Authorization: 'Bearer ' + credential,
    'Idempotency-Key': 'event-one',
  };
  await request('/hook', i, '', 401);
  await request('/hook', { ...i, id: 'INC-3' }, '', 200, headers);
  await request('/hook', { ...i, id: 'INC-4' }, '', 409, headers);
  await request(w + '/rotate', {}, a);
  await request('/hook', i, '', 401, headers);
  await request(w + '/invite', { role: 'admin' }, b, 403);
  const { token } = await request(w + '/invite', { role: 'viewer' }, a);
  await request('/join', { token }, b);
  await request('/join', { token }, b, 400);
  await request(
    w + '/settings',
    { name: 'Changed', ai: false, memory: false },
    b,
    403,
  );
  child.kill();
  await once(child, 'exit');
  await start();
  assert.equal((await request('/me', null, b)).spaces.length, 2);
  await request('/logout', {}, a);
  await request('/me', null, a, 401);
  await request('/login', { ...creds, password: 'wrong password' }, '', 400);
  const signed = (await request('/login', creds)).cookie;
  await request('/account', { name: 'Alpha', revoke: true }, signed, 403, {
    'X-Ops': '0',
  });
  await request(w + '/incident', second, b, 403);
  const member = (await request('/me', null, b)).id;
  await request(w + '/member', { member, role: 'responder' }, signed);
  await request(w + '/incident', { ...i, id: 'INC-7' }, b);
  await request(w + '/invite', { role: 'viewer' }, b, 403);
  await request(w + '/member', { member, role: 'admin' }, signed);
  await request(w + '/invite', { role: 'viewer' }, b);
  await request(w + '/member', { member, role: 'owner' }, b, 403);
  await request(w + '/member', { member, role: 'remove' }, signed);
  await request(w + '/state', null, b, 403);
  await request(
    w + '/incident',
    { ...i, id: 'INC-8', owner: member },
    signed,
    400,
  );
  const linked = (await request(w + '/state', null, signed)).incident.find(
    (r) => r.id === i.id,
  );
  assert.equal(linked.serviceId, service.id);
  await request(w + '/change', { ...i, revision: 6 }, signed, 409);
  await request(
    w + '/change',
    { ...i, revision: linked.revision, retrieval: 'Exclude' },
    signed,
  );
  await request(w + '/investigate', { id: second.id }, signed);
  const updated = await request(w + '/state', null, signed);
  assert.equal(updated.run[0].records.length, 0);
  assert.equal(updated.run[1].records[0].incidentId, i.id);
  const result = await request(
    w + '/incidents?term=Payment&limit=1&page=1',
    null,
    signed,
  );
  assert.ok(result.total >= 2);
  assert.equal(result.items.length, 1);
  assert.equal((await request(w + '/analytics', null, signed)).resolved, 1);
  await request(w + '/read', { ids: [updated.event[0].id] }, signed);
  assert.ok((await request(w + '/state', null, signed)).event[0].read);
  await request(w + '/export', null, b, 403);
  assert.ok((await request(w + '/export', null, signed)).records.length);
  await request(w + '/purge-logs', { days: 14 }, signed);
  await request('/delete-account', { confirm: creds.email }, signed, 409);
  const sample = await request('/demo/state');
  assert.equal(sample.provider, false);
  assert.ok(!sample.incident.some((i) => i.id === 'INC-1'));
  assert.ok(
    !(await request(w + '/state', null, signed)).incident.some(
      (i) => i.id === 'INC-042',
    ),
  );
  await request('/demo/rotate', {}, sample.cookie, 403);
  child.kill();
  await once(child, 'exit');
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(dir);
  await db.query('update sessions set expires=0');
  await db.query(
    `insert into records(wid,kind,id,data,created)
 select $1,'incident','ARCHIVE-'||i,jsonb_build_object('description','Synthetic archive','status','open','revision',1,'service','api','severity','P3'),i from generate_series(1,510) i`,
    [wid],
  );
  await db.close();
  await start();
  await request('/me', null, signed, 401);
  const fresh = (await request('/login', creds)).cookie;
  const archive = await request(
    w + '/incidents?term=archive&page=50',
    null,
    fresh,
  );
  assert.equal(archive.total, 510);
  assert.equal(archive.items.at(-1).id, 'ARCHIVE-1');
  assert.ok((await request(w + '/analytics', null, fresh)).total > 510);
  assert.ok(
    (await request(w + '/state?focus=ARCHIVE-1', null, fresh)).incident.some(
      (i) => i.id === 'ARCHIVE-1',
    ),
  );
  const edits = await Promise.all(
    ['one', 'two'].map((description) =>
      fetch(base + w + '/change', {
        method: 'POST',
        headers: {
          cookie: fresh,
          'X-Ops': '1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...i,
          id: 'ARCHIVE-1',
          description,
          revision: 1,
        }),
      }),
    ),
  );
  assert.deepEqual(edits.map((r) => r.status).sort(), [200, 409]);
  await request(w + '/delete-workspace', { confirm: 'wrong' }, fresh, 400);
  await request(w + '/delete-workspace', { confirm: 'Alpha' }, fresh);
  await request('/delete-account', { confirm: creds.email }, fresh);
  await request('/me', null, fresh, 401);
});
