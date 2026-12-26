import { Router } from 'express';
import { z } from 'zod';
import { q, tx, check } from './db.js';
import { derive, hash, token } from './session.js';
import { limit, consume } from './abuse.js';
export const recovery = Router();
const origin = process.env.APP_ORIGIN;
export const recoveryEnabled = Boolean(
  process.env.RESEND_API_KEY &&
  process.env.RECOVERY_FROM &&
  origin &&
  new URL(origin).origin === origin &&
  origin.startsWith('https://'),
);
recovery.use((req, res, next) => {
  check(recoveryEnabled, 404, 'Recovery unavailable');
  next();
});
recovery.post('/request', limit(4, 900000, 'recover'), async (req, res) => {
  const email = z.email().max(250).toLowerCase().parse(req.body.email);
  await consume(q, 'recovery:' + email, 3, 3600000);
  const raw = token();
  // Do the same work for unknown addresses. Never email a usable code for a social-only account.
  const rows = await q(
    `insert into password_resets(uid,digest,expires)
 select id,$1,$2 from users where email=$3 and password <> '!google-only'
 on conflict(uid) do update set digest=excluded.digest,expires=excluded.expires returning uid`,
    hash(raw),
    Date.now() + 900000,
    email,
  );
  res.json({ ok: true });
  if (!rows.length) return;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
      headers: {
        Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RECOVERY_FROM,
        to: [email],
        subject: 'Reset your OpsMind password',
        text:
          'Use this one-time link within 15 minutes. Ignore this message if you did not request it.\n' +
          origin +
          '/recover#' +
          raw,
      }),
    });
    if (!response.ok) throw Error();
  } catch {
    console.warn('Password reset delivery failed');
  }
});
recovery.post('/confirm', limit(6, 900000, 'reset'), async (req, res) => {
  const { code, password } = z
    .object({
      code: z.string().regex(/^[0-9a-f]{64}$/),
      password: z.string().min(12).max(128),
    })
    .parse(req.body);
  const salt = token(),
    key = await derive(password, salt);
  await tx(async (sql) => {
    const [row] = await sql(
      'delete from password_resets where digest=$1 and expires>$2 returning uid',
      hash(code),
      Date.now(),
    );
    check(row, 400, 'Invalid or expired link.');
    await sql(
      'update users set password=$1 where id=$2',
      salt + ':' + key.toString('hex'),
      row.uid,
    );
    await sql('delete from sessions where uid=$1', row.uid);
    await sql('delete from google_flows where link_uid=$1', row.uid);
  });
  res.json({ ok: true });
});
