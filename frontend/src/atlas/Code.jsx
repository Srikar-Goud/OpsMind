import { useState } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-docker';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-http';
import 'prismjs/components/prism-nginx';
import { CopyText } from './Atlas';
export default function Code({ c }) {
  const [language, select] = useState(c.language);
  const [before, compare] = useState(false);
  const sql = language === 'SQL' && c.id === 'pool';
  const text = sql
    ? 'SHOW max_connections;\nSELECT state, count(*) FROM pg_stat_activity GROUP BY state;'
    : before
      ? (c.before ?? c.code.replace('max: 50', 'max: 20'))
      : c.code;
  const key = language.toLowerCase();
  const kind =
    language === 'Bash'
      ? 'Shell command'
      : ['HTTP', 'YAML', 'Docker', 'NGINX', 'JSON', 'text'].includes(language)
        ? 'Configuration'
        : language === 'SQL'
          ? 'SQL statement'
          : 'Application source';
  return (
    <section className="code">
      <h2>Code & verification</h2>
      <small>
        {kind} · {sql ? 'Capacity check' : before ? 'Before' : 'Reference'} ·
        Example only
      </small>
      {c.requires && (
        <p>
          <strong>Prerequisites</strong> · {c.requires}
        </p>
      )}
      <div className="line">
        <strong>{sql ? 'capacity.sql' : c.file}</strong>
        {c.id === 'pool' ? (
          <>
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => select(e.target.value)}
            >
              <option>JavaScript</option>
              <option>SQL</option>
            </select>
            {!sql && (
              <button onClick={() => compare(!before)}>
                {before ? 'Show after' : 'Show before'}
              </button>
            )}
          </>
        ) : (
          language
        )}
        {c.before && (
          <button onClick={() => compare(!before)}>
            {before ? 'Show after' : 'Show before'}
          </button>
        )}
        <CopyText key={text} text={text} label="Copy code" />
      </div>
      <pre>
        <code
          dangerouslySetInnerHTML={{
            __html: Prism.highlight(
              text,
              Prism.languages[key] ?? Prism.languages.plain,
              key,
            ),
          }}
        />
      </pre>
      <p>
        {sql
          ? 'Read-only snapshot. Include reserved slots, other clients and peak replicas.'
          : c.risk}
      </p>
      {c.rollback && (
        <p>
          <strong>Rollback</strong> · {c.rollback}
        </p>
      )}
      <h3>Verify</h3>
      <p>{c.verify}</p>
      <h3>Prevent recurrence</h3>
      <p>{c.prevent}</p>
    </section>
  );
}
