import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { fields } from './resources.js';
import { tx, q, check, add, audit } from './db.js';
import { seedIncidents } from './seed.js';
const [file, wid, operator, flag] = process.argv.slice(2);
check(
  file && wid && operator,
  400,
  'Usage: node backend/import.js FILE WORKSPACE_ID OWNER_ID [--apply-reviewed]',
);
const [owner] = await q(
  "select 1 from members where wid=$1 and uid=$2 and role='owner'",
  wid,
  operator,
);
check(owner, 403, 'Owner and workspace do not match');
const rows = z
  .array(
    fields.extend({
      id: z
        .string()
        .toUpperCase()
        .regex(/^[A-Z0-9][A-Z0-9_-]{0,47}$/),
      status: z.enum(['open', 'resolved', 'investigating']),
      createdAt: z.iso.datetime(),
      resolvedAt: z.iso.datetime().optional(),
      rootCause: z.string().optional(),
      outcome: z.string().optional(),
      resolution: z.string().optional(),
      lesson: z.string().optional(),
    }),
  )
  .max(500)
  .parse(JSON.parse(readFileSync(file, 'utf8')));
for (const row of rows) {
  check(
    !seedIncidents.some(
      (i) => i.id === row.id || i.description === row.description,
    ),
    400,
    'Seed overlap. Exclude all sample records.',
  );
  check(
    row.status !== 'resolved' ||
      (row.resolvedAt && row.resolution && row.rootCause),
    400,
    'Missing resolution.',
  );
  check(
    !(
      await q(
        "select 1 from records where wid=$1 and kind='incident' and id=$2",
        wid,
        row.id,
      )
    ).length,
    409,
    'Duplicate ID',
  );
}
check(
  new Set(rows.map((r) => r.id)).size === rows.length,
  409,
  'Duplicate within file',
);
if (flag === '--apply-reviewed')
  await tx(async (sql) => {
    for (const row of rows) {
      await add(
        sql,
        wid,
        'incident',
        {
          ...row,
          owner: '',
          revision: 1,
          resolvedAt: row.resolvedAt ? Date.parse(row.resolvedAt) : null,
        },
        row.id,
      );
      await sql(
        "update records set created=$3 where wid=$1 and kind='incident' and id=$2",
        wid,
        row.id,
        Date.parse(row.createdAt),
      );
      await audit(sql, wid, operator, 'Imported legacy incident', row.id);
    }
  });
console.log(
  flag === '--apply-reviewed' ? 'Imported' : 'Dry run',
  rows.length,
  'records',
);
process.exit(0);
