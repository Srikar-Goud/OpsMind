import { createHash } from 'node:crypto';
import { q, tx, check } from './db.js';
const digest = (value) => createHash('sha256').update(value).digest('hex');
export async function consume(sql, key, maximum, windowMs) {
  const [row] = await sql(
    `insert into budgets(bucket,used,expires)
 values ($1,1,$2::bigint+$3::bigint)
 on conflict(bucket) do update set
 used=case when budgets.expires<=$2 then 1 else budgets.used+1 end,
 expires=case when budgets.expires<=$2 then excluded.expires else budgets.expires end
 where budgets.used<$4 or budgets.expires<=$2 returning used`,
    digest(key),
    Date.now(),
    windowMs,
    maximum,
  );
  check(row, 429, 'Request limit reached. Please retry later.');
}
export const limit =
  (max, windowMs = 60000, scope = 'global') =>
  async (req, res, next) => {
    const ip = process.env.EDGE_SECRET ? req.get('X-Ops-Client-IP') : req.ip;
    await consume(q, 'ip:' + scope + ':' + ip, max, windowMs);
    if (Math.random() < 0.02)
      await q('delete from budgets where expires<$1', Date.now());
    next();
  };
export async function reserveAI(user, workspace) {
  return tx(async (sql) => {
    for (const [key, max] of [
      ['global', 100],
      ['workspace:' + workspace, 30],
      ['user:' + user, 10],
    ])
      await consume(sql, 'ai:' + key, max, 86400000);
  });
}
export async function verifyChallenge(response, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret && process.env.NODE_ENV !== 'production') return;
  check(
    secret && process.env.TURNSTILE_SITE_KEY,
    503,
    'Registration is temporarily unavailable.',
  );
  check(
    typeof response === 'string' &&
      response.length > 0 &&
      response.length <= 2048,
    400,
    'Complete the verification challenge.',
  );
  let verdict;
  try {
    const r = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: JSON.stringify({ secret, response, remoteip: ip }),
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!r.ok) throw Error();
    verdict = await r.json();
  } catch {
    check(false, 503, 'Verification unavailable. Try again later.');
  }
  const origin = process.env.APP_ORIGIN;
  check(
    verdict.success === true &&
      verdict.action === 'register' &&
      (origin
        ? verdict.hostname === new URL(origin).hostname
        : process.env.NODE_ENV !== 'production'),
    400,
    'Verification expired or invalid. Try again.',
  );
}
