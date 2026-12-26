import 'dotenv/config';
import { readFileSync } from 'node:fs';
import pg from 'pg';
const connectionString = process.env.MIGRATION_DATABASE_URL;
if (!connectionString)
  throw Error('Set MIGRATION_DATABASE_URL to the direct PostgreSQL endpoint.');
const client = new pg.Client({
  connectionString,
  connectionTimeoutMillis: 15000,
});
await client.connect();
try {
  await client.query('begin');
  await client.query('select pg_advisory_xact_lock(210021)');
  const rollback = process.argv.includes('--rollback');
  for (const file of rollback
    ? ['migrations/001-rollback.sql']
    : [
        'schema.sql',
        'migrations/001-platform.sql',
        'migrations/002-google.sql',
        'migrations/003-atlas.sql',
      ]) {
    await client.query(readFileSync(new URL(file, import.meta.url), 'utf8'));
  }
  await client.query(
    process.argv.includes('--dry-run') ? 'rollback' : 'commit',
  );
  console.log('Schema check completed');
} catch (e) {
  await client.query('rollback');
  console.error('Migration rolled back', e.code);
  process.exitCode = 1;
} finally {
  await client.end();
}
