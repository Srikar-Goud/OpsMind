// Operator-only import of a reviewed synthetic JSON workspace into an empty workspace.
// No accounts, credential material, delivery keys, sessions or roles are transferred.
import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
const snapshot = z.object({
  version: z.literal(1),
  records: z
    .array(
      z.object({
        kind: z.enum([
          'incident',
          'event',
          'service',
          'runbook',
          'run',
          'version',
          'completion',
          'decision',
        ]),
        id: z.string().min(1).max(300),
        created: z.coerce.number().int().nonnegative(),
        data: z.record(z.string(), z.unknown()),
      }),
    )
    .min(1),
});
export async function restore(client, target, value, dry = true) {
  const { records } = snapshot.parse(value);
  await client.query('begin');
  try {
    const { rows } = await client.query(
      'select id from spaces where id=$1 for update',
      [target],
    );
    if (!rows.length) throw Error('Unknown target workspace');
    const keys = new Set(records.map((r) => JSON.stringify([r.kind, r.id])));
    if (keys.size !== records.length) throw Error('Duplicate input record');
    const current = await client.query(
      "select count(*) n from records where wid=$1 and kind!='event'",
      [target],
    );
    let unchanged = 0;
    for (const r of records) {
      const args = [target, r.kind, r.id, JSON.stringify(r.data), r.created];
      const same = await client.query(
        'select 1 from records where wid=$1 and kind=$2 and id=$3 and data=$4::jsonb and created=$5',
        args,
      );
      if (same.rows.length) {
        unchanged++;
        continue;
      }
      if (Number(current.rows[0].n))
        throw Error('Expected an empty target or identical snapshot');
      await client.query(
        'insert into records(wid,kind,id,data,created) values($1,$2,$3,$4,$5)',
        args,
      );
    }
    if (unchanged && unchanged !== records.length)
      throw Error('Partial snapshot overlap');
    const count = await client.query(
      'select count(*) n from records r join jsonb_to_recordset($2::jsonb) as s(kind text,id text) using(kind,id) where r.wid=$1',
      [target, JSON.stringify(records)],
    );
    if (Number(count.rows[0].n) !== records.length)
      throw Error('Import count mismatch');
    await client.query(dry ? 'rollback' : 'commit');
    return records.length;
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { MIGRATION_DATABASE_URL, TARGET_WORKSPACE } = process.env;
  if (!MIGRATION_DATABASE_URL || !TARGET_WORKSPACE)
    throw Error('Missing migration settings');
  const client = new pg.Client({ connectionString: MIGRATION_DATABASE_URL });
  try {
    await client.connect();
    const dry = !process.argv.includes('--apply-reviewed-synthetic');
    const count = await restore(
      client,
      TARGET_WORKSPACE,
      JSON.parse(readFileSync(0, 'utf8')),
      dry,
    );
    console.log(dry ? 'Rolled back' : 'Imported', count);
  } catch (e) {
    console.error('Import failed', e.code);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
