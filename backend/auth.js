import { eraseAccount, eraseSpace, purgeLogs } from './privacy.js';
import { randomBytes, scrypt, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { Router } from 'express';
import { limit, verifyChallenge } from './abuse.js';
export { limit };
import { q, tx, uid, check, audit, allowedAI } from './db.js';
export const token = () => randomBytes(32).toString('hex');
export const hash = (s) => createHash('sha256').update(s).digest('hex');
const derive = (p, s) =>
  promisify(scrypt)(p, s, 64, { N: 32768, r: 8, p: 3, maxmem: 67108864 });
const name = z.string().trim().min(2).max(70);
const login = z.object({
  email: z.email().max(250).toLowerCase(),
  password: z.string().min(12).max(128),
});
const secure = process.env.NODE_ENV === 'production';
const cookie = secure ? '__Host-ops' : 'ops';
const ttl = 86400000;
const options = { httpOnly: true, secure, sameSite: 'lax', path: '/' };
export const auth = Router();
async function workspace(sql, user, label) {
  const wid = uid();
  await sql('insert into spaces(id,name) values($1,$2)', wid, label);
  await sql("insert into members values($1,$2,'owner')", wid, user);
  await audit(sql, wid, user, 'Created workspace');
  return wid;
}
const digest = (req) =>
  hash(
    (req.headers.cookie || '')
      .split('; ')
      .find((v) => v.startsWith(cookie + '='))
      ?.split('=')[1] || '',
  );
auth.post(
  ['/login', '/register'],
  limit(12, 900000, 'identity'),
  async (req, res) => {
    const register = req.path === '/register';
    const input = (
      register ? login.extend({ name, workspace: name }) : login
    ).parse(req.body);
    if (register)
      await verifyChallenge(
        req.body['cf-turnstile-response'],
        process.env.EDGE_SECRET ? req.get('X-Ops-Client-IP') : req.ip,
      );
    const [user] = await q('select * from users where email=$1', input.email);
    const [salt, expected] = user?.password.split(':') || [token(), ''];
    const key = await derive(input.password, salt);
    const secret = token();
    const id = user?.id || uid();
    const deny =
      'Unable to sign in. Check your details or try signing in with an existing account.';
    await tx(async (sql) => {
      if (register) {
        check(!user, 400, deny);
        await sql(
          'insert into users values($1,$2,$3,$4)',
          id,
          input.email,
          input.name,
          salt + ':' + key.toString('hex'),
        );
        await workspace(sql, id, input.workspace);
      } else
        check(
          user && timingSafeEqual(key, Buffer.from(expected, 'hex')),
          400,
          deny,
        );
      await sql(
        'delete from sessions where digest=$1 or expires<=$2',
        digest(req),
        Date.now(),
      );
      await sql(
        'insert into sessions values($1,$2,$3)',
        hash(secret),
        id,
        Date.now() + ttl,
      );
    });
    res.cookie(cookie, secret, { ...options, maxAge: ttl }).json({ ok: true });
  },
);
auth.post('/logout', async (req, res) => {
  await q('delete from sessions where digest=$1', digest(req));
  res.clearCookie(cookie, options).json({ ok: true });
});
export async function identify(req, res, next) {
  const [user] = await q(
    'select id,name,email from users join sessions on uid=id where digest=$1 and expires>$2',
    digest(req),
    Date.now(),
  );
  check(user, 401, 'Sign in required.');
  req.user = user;
  next();
}
auth.use(identify);
auth.get('/me', async ({ user }, res) =>
  res.json({
    ...user,
    spaces: await q(
      'select id,name,role,memory,ai from spaces join members on wid=id where uid=$1 order by name',
      user.id,
    ),
  }),
);
auth.post('/account', async (req, res) => {
  await q(
    'update users set name=$1 where id=$2',
    name.parse(req.body.name),
    req.user.id,
  );
  if (req.body.revoke)
    await q(
      'delete from sessions where uid=$1 and digest<>$2',
      req.user.id,
      digest(req),
    );
  res.json({ ok: true });
});
auth.post('/spaces', limit(10, 60000, 'spaces'), async (req, res) =>
  res.json({
    id: await tx((sql) =>
      workspace(sql, req.user.id, name.parse(req.body.name)),
    ),
  }),
);
auth.post('/join', limit(12, 60000, 'join'), async (req, res) => {
  const id = await tx(async (sql) => {
    const [invite] = await sql(
      'delete from invites where digest=$1 and expires>$2 returning *',
      hash(z.string().length(64).parse(req.body.token)),
      Date.now(),
    );
    check(invite, 400, 'Invitation invalid or expired.');
    await sql(
      'insert into members values($1,$2,$3)',
      invite.wid,
      req.user.id,
      invite.role,
    );
    await audit(sql, invite.wid, req.user.id, 'Joined workspace');
    return invite.wid;
  });
  res.json({ id });
});
export async function membership(req, res, next) {
  const [m] = await q(
    'select role,spaces.* from members join spaces on id=wid where wid=$1 and uid=$2',
    req.params.wid,
    req.user.id,
  );
  check(m, 403, 'Workspace access denied.');
  req.space = m;
  req.admin = ['admin', 'owner'].includes(m.role);
  if (req.method !== 'GET' && req.path !== '/read')
    check(m.role !== 'viewer', 403, 'Read-only workspace access.');
  next();
}
export const settings = Router();
settings.post('/invite', limit(20, 60000, 'invite'), async (req, res) => {
  const role = z.enum(['admin', 'responder', 'viewer']).parse(req.body.role);
  check(req.admin && (role !== 'admin' || req.space.role === 'owner'), 403);
  const secret = token();
  await tx(async (sql) => {
    await sql(
      'insert into invites values($1,$2,$3,$4)',
      hash(secret),
      req.space.id,
      role,
      Date.now() + 86400000,
    );
    await audit(sql, req.space.id, req.user.id, 'Invited ' + role);
  });
  res.json({ token: secret });
});
settings.post('/settings', async (req, res) => {
  check(req.admin, 403);
  const data = z
    .object({ name, memory: z.boolean(), ai: z.boolean() })
    .parse(req.body);
  check(!data.ai || allowedAI(req.space.id), 403);
  await tx(async (sql) => {
    await sql(
      'update spaces set name=$2,memory=$3,ai=$4 where id=$1',
      req.space.id,
      data.name,
      data.memory,
      data.ai,
    );
    await audit(sql, req.space.id, req.user.id, 'Updated settings');
  });
  res.json({ ok: true });
});

// Ownership cannot be transferred through this endpoint.
settings.post('/member', async (req, res) => {
  check(req.space.role === 'owner', 403);
  const { member, role } = z
    .object({
      member: z.uuid(),
      role: z.enum(['admin', 'responder', 'viewer', 'remove']),
    })
    .parse(req.body);
  const wid = req.space.id;
  await tx(async (sql) => {
    const rows =
      role === 'remove'
        ? await sql(
            "delete from members where wid=$1 and uid=$2 and role!='owner' returning uid",
            wid,
            member,
          )
        : await sql(
            "update members set role=$3 where wid=$1 and uid=$2 and role!='owner' returning uid",
            wid,
            member,
            role,
          );
    check(rows.length, 404);
    await audit(sql, wid, req.user.id, 'Membership ' + member + ' · ' + role);
  });
  res.json({ ok: true });
});

auth.post('/delete-account', async (req, res) => {
  await eraseAccount(req);
  res.clearCookie(cookie, options).json({ ok: true });
});
settings.post('/delete-workspace', eraseSpace);
settings.post('/purge-logs', purgeLogs);
