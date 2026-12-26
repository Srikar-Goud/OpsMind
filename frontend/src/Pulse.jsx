import { useState } from 'react';
import { Layers, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Pulse({ ctx, active }) {
  const [query, set] = useState(''),
    [level, filter] = useState('');
  const rows = active.filter(
    (i) =>
      (!level || i.severity === level) &&
      [i.id, i.title, i.description, i.service]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const source = ctx.data.run.find(
    (run) => run.records?.length && active.some((i) => i.id === run.incidentId),
  );
  const record = source?.records[0];
  return (
    <div className="pulseGrid">
      <section className="box">
        <div className="pulseHead">
          <h2>Active incidents ({active.length})</h2>
          <select
            aria-label="Active severity"
            value={level}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All severities</option>
            {['P1', 'P2', 'P3', 'P4'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input
            type="search"
            aria-label="Filter active incidents"
            placeholder="Search incidents…"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
        </div>
        {rows.length ? (
          <>
            <div className="pulseRow">
              <span>Incident</span>
              <span>Severity</span>
              <span>Service</span>
              <span>Opened</span>
            </div>
            {rows.slice(0, 6).map((i) => (
              <Link
                className="pulseRow"
                key={i.id}
                to={ctx.link('incidents', i.id)}
                onPointerEnter={() => ctx.prefetch?.(i.id)}
              >
                <span>
                  <small>{i.id}</small>
                  <b>{i.title || i.description}</b>
                </span>
                <strong className={'severity ' + i.severity}>
                  {i.severity}
                </strong>
                <span>{i.service}</span>
                <span>
                  {new Date(i.created).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
                <ChevronRight />
              </Link>
            ))}
          </>
        ) : (
          <p>
            {active.length
              ? 'No matches. Try another severity or service.'
              : 'No active incidents in this view.'}
          </p>
        )}
        {rows.length > 6 && (
          <Link to={ctx.link('incidents')}>View incident register →</Link>
        )}
      </section>
      <section className="box insight">
        <h2>
          <Layers /> Memory insights
        </h2>
        {record ? (
          <>
            <small>Historical match for {source.incidentId}</small>
            <h3>
              {record.incidentId} · {record.service}
            </h3>
            <p>{record.summary}</p>
            <b>Matching signals</b>
            <p>{record.matched.join(', ') || 'Same affected service'}</p>
            <b>Recorded resolution</b>
            <p>{record.historicalResolution}</p>
            <Link to={ctx.link('incidents', source.incidentId)}>
              View investigation →
            </Link>
          </>
        ) : (
          <>
            <p>
              Investigate an active incident to compare it with relevant
              resolutions.
            </p>
            <Link to={ctx.link('investigations')}>Open investigations →</Link>
          </>
        )}
      </section>
    </div>
  );
}
