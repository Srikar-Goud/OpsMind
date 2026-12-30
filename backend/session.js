import { randomBytes, scrypt, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { uid, audit } from './db.js';
export const token = () => randomBytes(32).toString('hex');
export const hash = (s) => createHash('sha256').update(s).digest('hex');
export const derive = (p, s) =>
  promisify(scrypt)(p, s, 64, { N: 32768, r: 8, p: 3, maxmem: 67108864 });
const secure = process.env.NODE_ENV === 'production';
export const cookie = secure ? '__Host-ops' : 'ops';
const ttl = 86400000;
export const options = { httpOnly: true, secure, sameSite: 'lax', path: '/' };

export async function workspace(sql, user, label) {
  const wid = uid();
  await sql('insert into spaces(id,name) values($1,$2)', wid, label);
  await sql("insert into members values($1,$2,'owner')", wid, user);
  await audit(sql, wid, user, 'Created workspace');
  return wid;
}
export const digest = (req) =>
  hash(
    (req.headers.cookie || '')
      .split('; ')
      .find((v) => v.startsWith(cookie + '='))
      ?.split('=')[1] || '',
  );

export async function matches(password, stored) {
  const [salt, expected] = stored?.split(':') || [token()];
  const key = await derive(password, salt);
  return !!expected && timingSafeEqual(key, Buffer.from(expected, 'hex'));
}
export async function rotate(sql, req, id, secret) {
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
}
export function setSession(res, secret) {
  return res.cookie(cookie, secret, { ...options, maxAge: ttl });
}
