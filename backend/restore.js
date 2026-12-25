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
    if (
      !rows.length ||
      (
        await client.query(
          "select 1 from records where wid=$1 and kind!='event' limit 1",
          [target],
        )
      ).rows.length
    )
      throw Error('Expected an empty workspace');
    for (const r of records)
      await client.query(
        'insert into records(wid,kind,id,data,created) values($1,$2,$3,$4,$5)',
        [target, r.kind, r.id, JSON.stringify(r.data), r.created],
      );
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
