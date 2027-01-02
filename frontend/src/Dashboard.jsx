import Odometer from './Odometer';
import Pulse from './Pulse';
import { Zap, AlertTriangle, CircleCheck, Clock, Timer } from 'lucide-react';
import { api } from './common';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { List } from './Pages';
function avg(items, key) {
  const times = items.filter((i) => i[key]).map((i) => i[key] - i.created);
  return times.length
    ? Math.round(times.reduce((a, b) => a + b, 0) / times.length / 60000) +
        ' min'
    : '—';
}
function Bars({ title, items, by, groups, total }) {
  const counts = (groups ?? Object.entries(Object.groupBy(items, by))).sort(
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
            <progress max={total ?? items.length} value={v.length} />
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
  const metricsPath = ctx.base + '/analytics?days=' + days;
  const [stats, setStats] = useState(() => ctx.cache?.peek(metricsPath)),
    [retry, again] = useState(0),
    [saving, save] = useState(false);
  useEffect(() => {
    if (ctx.demo) return;
    let active = true;
    setStats(ctx.cache.peek(metricsPath));
    ctx.cache
      .read(metricsPath, retry > 0)
      .then((v) => {
        if (active) setStats(v);
      })
      .catch((e) => {
        if (active) setStats({ error: e.message });
      });
    return () => {
      active = false;
    };
  }, [metricsPath, ctx.cache, ctx.demo, data, retry]);
  async function download() {
    if (ctx.demo) return exportCSV(items);
    save(true);
    try {
      const all = [];
      for (let page = 0; ; page++) {
        const v = await api(
          ctx.base + '/incidents?days=' + days + '&limit=100&page=' + page,
        );
        all.push(...v.items);
        if (!v.items.length || all.length >= v.total) break;
      }
      exportCSV(all);
    } catch (e) {
      ctx.say(e.message);
    } finally {
      save(false);
    }
  }
  if (!ctx.demo && !stats)
    return (
      <div className="metricBones" role="status" aria-label="Loading metrics">
        <div className="stats">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bones" />
          ))}
        </div>
        <div className="bones" />
      </div>
    );
  if (stats?.error)
    return (
      <p role="alert">
        {stats.error} <button onClick={() => again(retry + 1)}>Retry</button>
      </p>
    );
  const groups = (k) =>
    stats
      ? (stats.categories || [])
          .filter((g) => g.k === k)
          .map((g) => [g.label, { length: Number(g.n) }])
      : null;
  const items = data.incident.filter(
    (i) => !days || i.created >= Date.now() - days * 86400000,
  );
  const active = items.filter((i) => i.status !== 'resolved'),
    done = items.filter((i) => i.status === 'resolved');
  const trend = (
    groups('trend') ??
    Object.entries(
      Object.groupBy(items, (i) =>
        new Date(i.created).toISOString().slice(0, 10),
      ),
    )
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
        <button disabled={saving} onClick={download}>
          Export CSV
        </button>
      </div>
      <div className="stats">
        {[
          ['Active', stats?.active ?? active.length],
          [
            'Critical · P1',
            stats?.critical ?? active.filter((i) => i.severity === 'P1').length,
          ],
          ['Resolved', stats?.resolved ?? done.length],
          [
            'MTTA',
            stats
              ? stats.mtta == null
                ? '—'
                : stats.mtta + ' min'
              : avg(items, 'acknowledgedAt'),
          ],
          [
            'MTTR',
            stats
              ? stats.mttr == null
                ? '—'
                : stats.mttr + ' min'
              : avg(done, 'resolvedAt'),
          ],
        ].map(([label, v], index) => {
          const Icon = [Zap, AlertTriangle, CircleCheck, Timer, Clock][index];
          return (
            <div className="box" key={label}>
              <p>
                <Icon /> {label}
              </p>
              <strong>
                <Odometer value={v} />
              </strong>
            </div>
          );
        })}
      </div>
      {ctx.page === 'overview' && <Pulse ctx={ctx} active={active} />}
      {ctx.sample ? null : (
        <>
          <div className="pair">
            <section className="box">
              <h2>Incident volume</h2>
              <p>Latest active dates · UTC</p>
              {trend.length ? (
                <div className="trend">
                  {trend.map(([d, v]) => (
                    <div key={d} title={d}>
                      <small>
                        <time dateTime={d}>
                          {new Date(d + 'T00:00:00Z').toLocaleDateString(
                            undefined,
                            { month: 'short', day: 'numeric', timeZone: 'UTC' },
                          )}
                        </time>
                      </small>
                      <i
                        style={{
                          width:
                            (100 * v.length) /
                              Math.max(...trend.map((a) => a[1].length)) +
                            '%',
                        }}
                      />
                      <b>{v.length}</b>
                    </div>
                  ))}
                </div>
              ) : (
                <p>Create an incident to start your timeline.</p>
              )}
            </section>
            <Bars
              title="Severity"
              groups={groups('severity')}
              total={stats?.total}
              items={items}
              by={(i) => i.severity}
            />
          </div>
          <div className="box">
            <h2>Recent incidents</h2>
            <List ctx={ctx} items={items.slice(0, 5)} />
            <Link to={link('incidents')}>View all incidents →</Link>
          </div>
          <div className="three">
            <Bars
              title="Service frequency"
              groups={groups('services')}
              total={stats?.total}
              items={items}
              by={(i) => i.service}
            />
            <Bars
              title="Root causes"
              groups={groups('causes')}
              total={stats?.resolved}
              items={done}
              by={(i) => i.rootCause}
            />
            <Bars
              title="Resolution dates · UTC"
              groups={groups('resolutions')}
              total={stats?.resolved}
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
                  <Link to={link('incidents', r.incidentId)}>
                    {r.incidentId}
                  </Link>{' '}
                  · {r.suggestions[0].title}
                </p>
              ))}
            </section>
            <section className="box">
              <h2>Recent activity</h2>
              {!data.event.length && (
                <p>New reports and changes will appear here.</p>
              )}
              {data.event.slice(0, 5).map((e) => (
                <p key={e.id}>
                  {e.action} {e.incidentId}
                </p>
              ))}
            </section>
          </div>
          <div className="box">
            <h2>Configured service health</h2>
            {!data.service.length && (
              <p>Add your first dependency on the service map.</p>
            )}
            {data.service.map((i) => (
              <p key={i.id}>
                {i.name} · {i.health}
              </p>
            ))}
            <Link to={link('services')}>Service map →</Link>
          </div>
        </>
      )}
    </div>
  );
}
