import DecodeHeading from './DecodeHeading';
import { useState } from 'react';
import { CopyText } from './atlas/Atlas';

const examples = {
  JavaScript: [
    'pool.js',
    'In the shared pg module, update the existing pool before the API starts accepting requests.',
    (max, c) =>
      "import { Pool } from 'pg';\n\nexport " +
      c.code.replace('max: 50', 'max: ' + max),
  ],
  TypeScript: [
    'pool.ts',
    'Set the options once in your shared pg client. Reuse the exported pool across request handlers.',
    (max) => `import { Pool, type PoolConfig } from 'pg';

const config: PoolConfig = {
  max: ${max},
  connectionTimeoutMillis: 2000
};
export const pool = new Pool(config);`,
  ],
  Python: [
    'database.py',
    'In your psycopg_pool startup module, use the existing connection string and open the pool once per process.',
    (max) => `from psycopg_pool import ConnectionPool

pool = ConnectionPool(
    conninfo=dsn, max_size=${max}, timeout=2
)`,
  ],
  Go: [
    'db.go',
    'After sql.Open succeeds, set the limit on the shared *sql.DB. Keep request deadlines in the calling context.',
    (max) => `db.SetMaxOpenConns(${max})`,
  ],
  Java: [
    'Database.java',
    'Set the limit on your existing HikariConfig before creating the HikariDataSource.',
    (max) => `config.setMaximumPoolSize(${max});
config.setConnectionTimeout(2000);`,
  ],
  SQL: [
    'capacity.sql',
    'Run this read-only snapshot in a PostgreSQL query console for the target database before changing the app.',
    () => `SHOW max_connections;
SELECT state, count(*)
FROM pg_stat_activity
GROUP BY state;`,
  ],
};
export default function Runbook({ c }) {
  const [language, select] = useState(c.language);
  const [before, compare] = useState(false);
  const [file, where, sample] = examples[language];
  const sql = language === 'SQL';
  const text = sample(before ? 20 : 50, c);

  return (
    <section className="code">
      <DecodeHeading>Code & verification</DecodeHeading>
      <div className="line">
        <strong>{file}</strong>

        <select
          aria-label="Language"
          value={language}
          onChange={(e) => {
            select(e.target.value);
            compare(false);
          }}
        >
          {Object.keys(examples).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        {!sql && (
          <button onClick={() => compare(!before)}>
            {before ? 'Show after' : 'Show before'}
          </button>
        )}

        <CopyText text={text} label="Copy code" />
      </div>
      <p className="applyAt">
        <strong>
          {sql
            ? 'Capacity check'
            : before
              ? 'Original limit'
              : 'Example change'}
        </strong>{' '}
        {where}
      </p>
      <pre tabIndex={0} role="region" aria-label="Example code">
        <code>
          {text
            .split(/\b(20|50)\b/)
            .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}
        </code>
      </pre>
      <p>
        {sql
          ? 'Read-only snapshot. Include reserved slots, other clients and peak replicas.'
          : 'Only the sample case had approval for 50 connections per pool. Check for leaks and budget across peak replicas first. If capacity is tight, cap concurrency. To roll back, restore 20 and drain extra clients.'}
      </p>
      <h3>Verify</h3>
      <p>{c.verify}</p>
      <h3>Prevent recurrence</h3>
      <p>{c.prevent}</p>
    </section>
  );
}
