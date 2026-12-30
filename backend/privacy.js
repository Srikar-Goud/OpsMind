import { audit, check, tx } from './db.js';
import { z } from 'zod';
export async function eraseSpace(req, res) {
  const wid = req.space.id;
  check(req.space.role === 'owner', 403);
  check(
    req.body.confirm === req.space.name,
    400,
    'Enter the exact workspace name.',
  );
  await tx(async (sql) => {
    const [space] = await sql(
      'select name from spaces where id=$1 for update',
      wid,
    );
    check(space?.name === req.body.confirm, 409);
    for (const table of ['members', 'hooks', 'records', 'invites'])
      await sql('delete from ' + table + ' where wid=$1', wid);
    await sql('delete from spaces where id=$1', wid);
  });
  res.json({ ok: true });
}
export async function eraseAccount(req) {
  const user = req.user.id;
  check(req.body.confirm === req.user.email, 400, 'Enter your email address.');
  await tx(async (sql) => {
    await sql('select id from users where id=$1 for update', user);
    check(
      !(
        await sql("select wid from members where uid=$1 and role='owner'", user)
      ).length,
      409,
      'Delete your owned workspaces first.',
    );
    await sql('delete from members where uid=$1', user);
    await sql('delete from users where id=$1', user);
  });
}
export async function purgeLogs(req, res) {
  check(req.space.role === 'owner', 403);
  const days = z.number().int().min(1).max(3650).parse(req.body.days);
  const count = await tx(async (sql) => {
    await sql('select id from spaces where id=$1 for update', req.space.id);
    const rows = await sql(
      `update records set data=(data-'logs')||jsonb_build_object('revision',(data->>'revision')::int+1) where wid=$1 and kind='incident' and data->>'status'='resolved' and (data->>'resolvedAt')::bigint < $2 and data ? 'logs' returning id`,
      req.space.id,
      Date.now() - days * 86400000,
    );
    await audit(
      sql,
      req.space.id,
      req.user.id,
      'Cleared raw logs from ' + rows.length + ' resolved incidents',
    );
    return rows.length;
  });
  res.json({ count });
}
