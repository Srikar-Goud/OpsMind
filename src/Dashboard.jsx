import { useState } from 'react';
import { Link } from 'react-router-dom';
import { List } from './Pages';
function avg(items, key) {
  const times = items.filter((i) => i[key]).map((i) => i[key] - i.created);
  return times.length
    ? Math.round(times.reduce((a, b) => a + b, 0) / times.length / 60000) +
        ' min'
    : '—';
}
function Bars({ title, items, by }) {
  const counts = Object.entries(Object.groupBy(items, by)).sort(
    (a, b) => b[1].length - a[1].length,
  );
  return (
    <section className="box">
      <h2>{title}</h2>
      {counts.length ? (
        counts.slice(0, 8).map(([k, v]) => (
          <div key={k}>
            <div className="row">
              {k}
              <b>{v.length}</b>
            </div>
            <progress max={items.length} value={v.length} />
          </div>
        ))
      ) : (
        <p>No observations.</p>
      )}
    </section>
  );
}
function exportCSV(items) {
  const keys = [
    'id',
    'service',
    'severity',
    'description',
    'status',
    'created',
    'acknowledgedAt',
    'resolvedAt',
    'rootCause',
    'resolution',
    'outcome',
    'lesson',
  ];
  const cell = (v) =>
    '"' +
    String(v ?? '')
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const blob = new Blob(
    [
      [
        keys.join(','),
        ...items.map((i) => keys.map((k) => cell(i[k])).join(',')),
      ].join('\r\n'),
    ],
    { type: 'text/csv' },
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'incidents.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Dashboard({ ctx }) {
  const [days, set] = useState(0),
    { data, link } = ctx;
  const items = data.incident.filter(
    (i) => !days || i.created >= Date.now() - days * 86400000,
  );
  const active = items.filter((i) => i.status !== 'resolved'),
    done = items.filter((i) => i.status === 'resolved');
  const trend = Object.entries(
    Object.groupBy(items, (i) =>
      new Date(i.created).toISOString().slice(0, 10),
    ),
  )
    .sort()
    .slice(-14);
  return (
    <div className="stack">
      <div className="row">
        <select aria-label="Date range" onChange={(e) => set(+e.target.value)}>
          <option value="0">All creation dates</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
        <button onClick={() => exportCSV(items)}>Export CSV</button>
      </div>
      <div className="stats">
        {[
          ['Active', active.length],
          ['Critical · P1', active.filter((i) => i.severity === 'P1').length],
          ['Resolved', done.length],
          ['MTTA', avg(items, 'acknowledgedAt')],
          ['MTTR', avg(done, 'resolvedAt')],
        ].map(([label, v]) => (
          <div className="box" key={label}>
            <p>{label}</p>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="pair">
        <section className="box">
          <h2>Incident volume</h2>
          <p>Latest active dates · UTC</p>
          {trend.length ? (
            <div className="trend">
              {trend.map(([d, v]) => (
                <div key={d} title={d}>
                  <b>{v.length}</b>
                  <i
                    style={{
                      height:
                        (110 * v.length) /
                        Math.max(...trend.map((a) => a[1].length)),
                    }}
                  />
                  <small>{d.slice(5)}</small>
                </div>
              ))}
            </div>
          ) : (
            <p>Create an incident to start your timeline.</p>
          )}
        </section>
        <Bars title="Severity" items={items} by={(i) => i.severity} />
      </div>
      <div className="box">
        <h2>Recent incidents</h2>
        <List ctx={ctx} items={items.slice(0, 5)} />
        <Link to={link('incidents')}>View all incidents →</Link>
      </div>
      <div className="three">
        <Bars title="Service frequency" items={items} by={(i) => i.service} />
        <Bars title="Root causes" items={done} by={(i) => i.rootCause} />
        <Bars
          title="Resolution dates · UTC"
          items={done}
          by={(i) => new Date(i.resolvedAt).toISOString().slice(0, 10)}
        />
      </div>
      <div className="pair">
        <section className="box">
          <h2>Latest recommendations</h2>
          {!data.run.length && <p>No saved investigations.</p>}
          {data.run.slice(0, 3).map((r) => (
            <p key={r.id}>
              <Link to={link('incidents', r.incidentId)}>{r.incidentId}</Link> ·{' '}
              {r.suggestions[0].title}
            </p>
          ))}
        </section>
        <section className="box">
          <h2>Recent activity</h2>
          {data.event.slice(0, 5).map((e) => (
            <p key={e.id}>
              {e.action} {e.incidentId}
            </p>
          ))}
        </section>
      </div>
      <div className="box">
        <h2>Configured service health</h2>
        {data.service.map((i) => (
          <p key={i.id}>
            {i.name} · {i.health}
          </p>
        ))}
        <Link to={link('services')}>Service map →</Link>
      </div>
    </div>
  );
}
