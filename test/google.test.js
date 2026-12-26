import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import express from 'express';
import { SignJWT, generateKeyPair, exportJWK } from 'jose';
import worker from '../edge/worker.js';

test('Google code flow, explicit linking, session rotation and workspace isolation', async (t) => {
  delete process.env.DATABASE_URL;
  delete process.env.EDGE_SECRET;
  delete process.env.TURNSTILE_SECRET_KEY;
  const origin = 'http://localhost:5173';
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DOTENV_CONFIG_PATH: '/dev/null',
    PGDATA_LOCAL: 'memory://',
    APP_ORIGIN: origin,
    GOOGLE_CLIENT_ID: 'example-client',
    GOOGLE_CLIENT_SECRET: 'test-only',
  });
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test' };
  const http = globalThis.fetch;
  let claims = {},
    params,
    exchanges = 0;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs')
      return Response.json({ keys: [jwk] });
    assert.equal(String(url), 'https://oauth2.googleapis.com/token');
    exchanges++;
    assert.equal(opts.body.get('client_secret'), 'test-only');
    assert.equal(opts.body.get('redirect_uri'), params.get('redirect_uri'));
    assert.equal(
      createHash('sha256')
        .update(opts.body.get('code_verifier'))
        .digest('base64url'),
      params.get('code_challenge'),
    );
    const jwt = await new SignJWT({
      iss: 'https://accounts.google.com',
      aud: 'example-client',
      nonce: params.get('nonce'),
      email_verified: true,
      email: 'alex@example.org',
      sub: 'alex-google',
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey);
    return Response.json({ id_token: jwt });
  });
  const { auth, identify, membership } = await import('../backend/auth.js');
  const { q } = await import('../backend/db.js');
  const api = express();
  api.use(express.json());
  api.get('/w/:wid', identify, membership, (req, res) => res.json(req.space));
  api.use(auth);
  api.use((e, req, res, next) =>
    res.headersSent ? next(e) : res.status(e.safe || 500).end(),
  );
  const server = api.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const call = (path, data, cookie = '') =>
    http('http://127.0.0.1:' + server.address().port + path, {
      redirect: 'manual',
      method: data ? 'POST' : 'GET',
      body: data ? JSON.stringify(data) : undefined,
      headers: { 'Content-Type': 'application/json', origin, cookie },
    });
  const getCookie = (r, k = 'ops') =>
    r.headers
      .getSetCookie()
      .find((x) => x.startsWith(k + '='))
      ?.split(';')[0];
  const password = 'synthetic-test-password';
  const original = getCookie(
    await call('/register', {
      name: 'Alex',
      email: 'alex@example.org',
      workspace: 'Private',
      password,
    }),
  );
  const me = async (cookie) => (await call('/me', null, cookie)).json();
  const initial = await me(original);
  async function start(intent, cookie = '') {
    const res = await call('/auth/google/start', { intent, password }, cookie);
    assert.equal(res.status, 200);
    const { url } = await res.json();
    assert.ok(!url.includes('test-only'));
    params = new URL(url).searchParams;
    assert.equal(params.get('scope'), 'openid email profile');
    assert.equal(
      params.get('redirect_uri'),
      origin + '/api/auth/google/callback',
    );
    assert.equal(params.get('code_challenge_method'), 'S256');
    return {
      path: '/auth/google/callback?code=test&state=' + params.get('state'),
      browser: [cookie, getCookie(res, 'ops-google')]
        .filter(Boolean)
        .join('; '),
    };
  }
  async function finish({ path, browser }, expected = '/login?google=failed') {
    const res = await call(path, null, browser);
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), expected);
    if (expected !== '/app') assert.equal(getCookie(res), undefined);
    return getCookie(res);
  }
  const stolen = await start('login');
  await finish({ ...stolen, browser: 'ops-google=' + 'a'.repeat(64) });
  await finish({ ...stolen, path: stolen.path + '0' });
  await q('update google_flows set expires=0');
  await finish(stolen);
  assert.equal(exchanges, 0);
  for (claims of [
    { nonce: 'wrong' },
    { email_verified: false },
    { aud: 'another-app' },
    { iss: 'https://example.org' },
  ])
    await finish(await start('login'));
  claims = {};
  await finish(await start('register'), '/login?google=unlinked');
  assert.equal(
    (
      await call(
        '/auth/google/start',
        { intent: 'link', password: 'invalid-password' },
        original,
      )
    ).status,
    403,
  );
  claims = { email: 'mismatch@example.org' };
  await finish(await start('link', original));
  claims = {};
  const pending = await start('link', original);
  await call('/logout', {}, original);
  await finish(pending);
  const session = getCookie(
    await call('/login', { email: 'alex@example.org', password }),
  );
  const link = await start('link', session);
  const linked = await finish(link, '/app');
  assert.notEqual(linked, session);
  assert.equal((await call('/me', null, session)).status, 401);
  assert.equal((await me(linked)).googleLinked, true);
  const count = exchanges;
  await finish(link);
  assert.equal(exchanges, count);
  const again = await finish(await start('login'), '/app');
  assert.deepEqual((await me(again)).spaces, initial.spaces);
  claims = { sub: 'other', email: 'other@example.org' };
  const other = await finish(await start('register'), '/app');
  assert.equal(
    (await call('/w/' + initial.spaces[0].id, null, other)).status,
    403,
  );
  assert.equal(
    (await call('/login', { email: claims.email, password })).status,
    400,
  );
  assert.equal((await me(other)).spaces.length, 1);
});
test('edge only permits fixed OAuth callback redirects', async (t) => {
  const env = { API_ORIGIN: 'https://example.org', EDGE_SECRET: 'test' };
  let location = '/app';
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 303, headers: { location } }),
  );
  const run = (path) =>
    worker.fetch(new Request('https://example.com/api/' + path), env);
  assert.equal((await run('auth/google/callback')).status, 303);
  assert.equal((await run('me')).status, 503);
  location = 'https://outside.example';
  assert.equal((await run('auth/google/callback')).status, 503);
});
