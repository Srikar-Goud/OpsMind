import { Router } from 'express';
import { createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import { limit, verifyChallenge } from './abuse.js';
import { q, tx, uid, check } from './db.js';
import {
  token,
  hash,
  digest,
  options,
  matches,
  rotate,
  setSession,
  workspace,
} from './session.js';

const clientId = process.env.GOOGLE_CLIENT_ID,
  clientSecret = process.env.GOOGLE_CLIENT_SECRET;
const origin = process.env.APP_ORIGIN || 'http://localhost:5173';
const local = !options.secure && /^http:\/\/localhost:\d+$/.test(origin);
export const googleEnabled = Boolean(clientId && clientSecret);
if (
  googleEnabled &&
  (new URL(origin).origin !== origin ||
    (!local && !origin.startsWith('https://')))
)
  throw Error('Check APP_ORIGIN');
const callback = origin + '/api/auth/google/callback';
const browserCookie = options.secure ? '__Host-ops-google' : 'ops-google';
const lifetime = 300000;
const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
);
const hex = z.string().regex(/^[0-9a-f]{64}$/);
export const google = Router();
google.use((req, res, next) => {
  check(googleEnabled, 503, 'Google sign-in is not configured.');
  res.set('Referrer-Policy', 'no-referrer');
  next();
});
google.post('/start', limit(12, 900000, 'google'), async (req, res) => {
  check(req.get('origin') === origin, 403);
  const intent = z.enum(['link', 'login', 'register']).parse(req.body.intent);
  let link = null;
  if (intent === 'link') {
    const [user] = await q(
      'select id,password from users join sessions on uid=id where digest=$1 and expires>$2',
      digest(req),
      Date.now(),
    );
    check(
      user &&
        (await matches(
          z.string().min(12).max(128).parse(req.body.password),
          user.password,
        )),
      403,
      'Confirm your password and try again.',
    );
    link = user.id;
  }
  if (intent === 'register')
    await verifyChallenge(
      req.body['cf-turnstile-response'],
      process.env.EDGE_SECRET ? req.get('X-Ops-Client-IP') : req.ip,
    );
  const state = token(),
    nonce = token(),
    verifier = token();
  await q('delete from google_flows where expires<=$1', Date.now());
  await q(
    'insert into google_flows(state_digest,browser_digest,session_digest,nonce,intent,link_uid,expires) values($1,$2,$3,$4,$5,$6,$7)',
    hash(state),
    hash(verifier),
    digest(req),
    nonce,
    intent,
    link,
    Date.now() + lifetime,
  );
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callback,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    state,
    nonce,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  res
    .cookie(browserCookie, verifier, { ...options, maxAge: lifetime })
    .json({ url: url.href });
});

async function exchange(code, verifier, nonce) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: callback,
      code,
      code_verifier: verifier,
    }),
  });
  check(response.ok);
  const { id_token } = await response.json();
  const { payload } = await jwtVerify(id_token, keys, {
    algorithms: ['RS256'],
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: clientId,
    requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
    maxTokenAge: '10m',
    clockTolerance: 5,
  });
  check(
    payload.nonce === nonce &&
      payload.email_verified === true &&
      payload.aud === clientId &&
      (payload.azp === undefined || payload.azp === clientId),
  );
  return {
    subject: z.string().min(1).max(255).parse(payload.sub),
    email: z.email().max(250).parse(payload.email).toLowerCase(),
    name:
      typeof payload.name === 'string' ? payload.name.trim().slice(0, 70) : '',
  };
}
google.get('/callback', async (req, res) => {
  let failure = '/login?google=failed';
  try {
    const state = hex.parse(req.query.state);
    const verifier = hex.parse(
      req.headers.cookie
        ?.split(/; */)
        .find((s) => s.startsWith(browserCookie + '='))
        ?.split('=')[1],
    );
    // Claim once, before contacting Google. A different browser cannot burn the state.
    const [flow] = await q(
      'delete from google_flows where state_digest=$1 and browser_digest=$2 and session_digest=$3 and expires>$4 returning *',
      hash(state),
      hash(verifier),
      digest(req),
      Date.now(),
    );
    check(flow);
    res.clearCookie(browserCookie, options);
    check(!req.query.error);
    const identity = await exchange(
      z.string().min(1).max(4096).parse(req.query.code),
      verifier,
      flow.nonce,
    );
    const secret = token();
    await tx(async (sql) => {
      const [linked] = await sql(
        'select uid from google_accounts where subject=$1',
        identity.subject,
      );
      let id = linked?.uid;
      if (flow.intent === 'link') {
        // Match both the authenticated principal and the same still-live session.
        const [user] = await sql(
          'select id,email from users join sessions on uid=id where digest=$1 and uid=$2 and expires>$3 for update',
          flow.session_digest,
          flow.link_uid,
          Date.now(),
        );
        check(user && user.email === identity.email && !linked);
        id = user.id;
      } else if (!linked) {
        failure = '/login?google=unlinked';
        check(flow.intent === 'register');
        id = uid();
        // No password credential exists for a Google-only account.
        await sql(
          'insert into users(id,email,name,password) values($1,$2,$3,$4)',
          id,
          identity.email,
          identity.name || 'Responder',
          '!google-only',
        );
        await workspace(sql, id, 'My workspace');
      }
      if (!linked)
        await sql(
          'insert into google_accounts(subject,uid) values($1,$2)',
          identity.subject,
          id,
        );
      await rotate(sql, req, id, secret);
    });
    setSession(res, secret).redirect(303, '/app');
  } catch {
    // Never echo authorization codes, identity claims or provider diagnostics.
    res.redirect(303, failure);
  }
});
