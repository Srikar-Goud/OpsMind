import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { restore } from '../backend/restore.js';
process.env.PGDATA_LOCAL = 'memory://';
process.env.DOTENV_CONFIG_PATH = '/dev/null';
delete process.env.DATABASE_URL;
test('additive schema, import rollback, backfill and retry', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const run = (file) =>
    db.exec(readFileSync('backend/' + file + '.sql', 'utf8'));
  await run('schema');
  await db.exec("insert into spaces(id,name) values('a','Synthetic')");
  const data = {
    version: 1,
    records: [
      { id: 's1', kind: 'service', created: 10, data: { name: 'API' } },
      { id: 'i', kind: 'incident', created: 11, data: { service: 'API' } },
    ],
  };
  await restore(db, 'a', data);
  assert.equal((await db.query('select * from records')).rows.length, 0);
  await assert.rejects(
    restore(
      db,
      'a',
      { ...data, records: [...data.records, data.records[0]] },
      false,
    ),
  );
  await restore(db, 'a', data, false);
  assert.equal(await restore(db, 'a', data, false), 2);
  await run('migrations/001-platform');
  await run('migrations/001-rollback');
  assert.equal(
    (await db.query('select * from platform_migrations')).rows.length,
    0,
  );
  await run('migrations/001-platform');
  assert.equal(
    (await db.query("select data from records where id='i'")).rows[0].data
      .serviceId,
    's1',
  );
});
test('Turnstile action, host, expiry and transport checks', async (t) => {
  const { verifyChallenge } = await import('../backend/abuse.js');
  process.env.TURNSTILE_SECRET_KEY = 'test';
  process.env.TURNSTILE_SITE_KEY = 'test';
  process.env.APP_ORIGIN = 'https://qa.example.org';
  let verdict;
  const valid = {
    action: 'register',
    hostname: 'qa.example.org',
    success: true,
  };
  t.mock.method(globalThis, 'fetch', async () => {
    if (!verdict) throw Error();
    return Response.json(verdict);
  });
  for (verdict of [
    null,
    { ...valid, success: false },
    { ...valid, action: 'login' },
    { ...valid, hostname: 'other.example.org' },
  ])
    await assert.rejects(verifyChallenge('t'), { safe: verdict ? 400 : 503 });
  verdict = valid;
  await verifyChallenge('t');
});
test('quota reservations roll back atomically at all three limits', async () => {
  const { reserveAI } = await import('../backend/abuse.js');
  const { q } = await import('../backend/db.js');
  for (let i = 0; i < 100; i++) {
    await reserveAI('u' + Math.floor(i / 10), 'w' + Math.floor(i / 30));
    if (i === 9) await assert.rejects(reserveAI('u0', 'w0'), { safe: 429 });
    if (i === 29) await assert.rejects(reserveAI('u3', 'w0'), { safe: 429 });
  }
  await assert.rejects(reserveAI('new', 'new'), { safe: 429 });
  assert.equal(
    Number((await q('select sum(used) as n from budgets'))[0].n),
    300,
  );
});
