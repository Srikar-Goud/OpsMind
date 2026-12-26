import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
test('single-use email reset revokes existing sessions', async (t) => {
  process.env.DOTENV_CONFIG_PATH = '/dev/null';
  delete process.env.DATABASE_URL;
  Object.assign(process.env, {
    PGDATA_LOCAL: 'memory://',
    APP_ORIGIN: 'https://example.org',
    RESEND_API_KEY: 'fixture',
    RECOVERY_FROM: 'test@example.org',
  });
  const { q } = await import('../backend/db.js');
  const { recovery } = await import('../backend/recovery.js');
  const { matches } = await import('../backend/session.js');
  const app = express();
  app.use(express.json(), recovery);
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    res.sendStatus(err.safe || 500);
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const send = fetch;
  const call = (path, body) =>
    send('http://127.0.0.1:' + server.address().port + '/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  let code;
  t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    code = JSON.parse(options.body).text.split('#')[1];
    return { ok: true };
  });
  await q("insert into users values('a','a@example.org','Alpha','fixture')");
  await q("insert into sessions values('session','a',12345)");
  assert.equal((await call('request', { email: 'a@example.org' })).status, 200);
  const password = 'synthetic-test-phrase';
  assert.equal((await call('confirm', { code, password })).status, 200);
  assert.ok(
    await matches(
      password,
      (await q('select password from users'))[0].password,
    ),
  );
  assert.equal((await q('select * from sessions')).length, 0);
  assert.equal((await call('confirm', { code, password })).status, 400);
});
