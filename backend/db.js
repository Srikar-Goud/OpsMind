import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const url = process.env.DATABASE_URL;
if (process.env.NODE_ENV === 'production' && !url)
  throw Error('DATABASE_URL required');
const db = url
  ? new (await import('pg')).Pool({
      connectionString: url,
      max: 4,
      connectionTimeoutMillis: 12000,
      idleTimeoutMillis: 15000,
      query_timeout: 20000,
    })
  : new (await import('@electric-sql/pglite')).PGlite(
      process.env.PGDATA_LOCAL || 'backend/data/pg',
    );
if (url) {
  db.on('error', (e) => console.error('Idle connection lost', e.code));
} else {
  for (const file of [
    './schema.sql',
    './migrations/001-platform.sql',
    './migrations/002-google.sql',
    './migrations/003-atlas.sql',
  ])
    await db.exec(readFileSync(new URL(file, import.meta.url), 'utf8'));
}
const query =
  (conn) =>
  async (sql, ...args) =>
    (await conn.query(sql, args)).rows;
export const q = query(db);
export async function tx(fn) {
  if (!url) return db.transaction((c) => fn(query(c)));
  const c = await db.connect();
  try {
    await c.query('begin');
    const value = await fn(query(c));
    await c.query('commit');
    return value;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
export const uid = randomUUID;
export function check(ok, status = 400, message = 'Check your input.') {
  if (!ok) throw Object.assign(Error(message), { safe: status });
}
export async function add(sql, wid, kind, data, id = uid()) {
  const created = Date.now();
  await sql(
    'insert into records values($1,$2,$3,$4,$5)',
    wid,
    kind,
    id,
    JSON.stringify(data),
    created,
  );
  return { ...data, id, created };
}
export const audit = (sql, wid, actor, action, incidentId) =>
  add(sql, wid, 'event', { actor, action, incidentId });
export const allowedAI = (wid) =>
  process.env.NODE_ENV !== 'production' ||
  (process.env.AI_WORKSPACES || '').split(',').includes(wid);
