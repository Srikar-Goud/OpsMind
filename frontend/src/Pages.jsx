import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Field, Modal, api } from './common';
import { Extras, Replay, Books } from './Operations';
import Dashboard from './Dashboard';
import { transitions as next } from '../../shared/domain.js';
const labels = {
  acknowledged: 'Acknowledge',
  investigating: 'Start investigation',
  mitigated: 'Mitigate',
  monitoring: 'Monitor',
  resolved: 'Resolve',
  open: 'Reopen',
};
export const date = (v) => new Date(v).toLocaleString();
export function Editor({ ctx, title, children, submit }) {
  return (
    <Modal title={title} close={ctx.close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(Object.fromEntries(new FormData(e.target)));
        }}
      >
        {children}
        {ctx.notice && <p role="alert">{ctx.notice}</p>}
        <button className="primary" disabled={ctx.busy}>
          {ctx.busy ? 'Saving…' : title}
        </button>
      </form>
    </Modal>
  );
}
function IncidentForm({ ctx, item }) {
  return (
    <Editor
      ctx={ctx}
      title={item ? 'Save changes' : 'Create incident'}
      submit={(v) =>
        ctx.act(
          item ? '/change' : '/incident',
          item ? { ...v, id: item.id, revision: item.revision } : v,
          (r) => ctx.go(ctx.link('incidents', r.id || item.id)),
        )
      }
    >
      {!item && (
        <Field
          label="Incident ID"
          name="id"
          required
          pattern="[A-Za-z0-9][A-Za-z0-9_\-]{0,47}"
          defaultValue={'INC-' + crypto.randomUUID().slice(0, 6).toUpperCase()}
        />
      )}
      <Field
        label="Description"
        name="description"
        area
        required
        minLength={3}
        defaultValue={item?.description}
      />
      <div className="pair">
        <Field
          label="Service"
          name="service"
          list="services"
          required
          defaultValue={item?.service}
        />
        <datalist id="services">
          {ctx.data.service.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </datalist>
        <Field
          label="Severity"
          name="severity"
          options={['P1', 'P2', 'P3', 'P4']}
          defaultValue={item?.severity || 'P2'}
        />
      </div>
      <label>
        Assigned responder
        <select name="owner" defaultValue={item?.owner}>
          <option value="">Unassigned</option>
          {ctx.data.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Deployment"
        name="deployment"
        defaultValue={item?.deployment}
      />
      <Field
        label="Future evidence retrieval"
        name="retrieval"
        options={['Include', 'Exclude']}
        defaultValue={item?.retrieval}
      />
      <Field label="Tags" name="tags" defaultValue={item?.tags} />
      <Field
        label="Logs · remove secrets first"
        name="logs"
        area
        defaultValue={item?.logs}
      />
    </Editor>
  );
}
export function List({ ctx, items }) {
  return (
    <div className="list">
      {items.length ? (
        items.map((i) => (
          <Link key={i.id} to={ctx.link('incidents', i.id)}>
            <span className={'tag ' + i.severity}>{i.severity}</span>
            <div>
              <b>{i.description}</b>
              <p>
                {i.id} · {i.service} · {date(i.created)}
              </p>
            </div>
            <span className="tag">{i.status}</span>
          </Link>
        ))
      ) : (
        <p>No matching incidents.</p>
      )}
    </div>
  );
}
function Browse({ ctx }) {
  const [term, set] = useState(''),
    [status, filter] = useState(''),
    [sev, level] = useState(''),
    [sort, order] = useState('Newest'),
    [page, jump] = useState(0);
  const memory = ctx.page === 'memory';
  const [owner, assign] = useState(''),
    [service, choose] = useState(''),
    [result, show] = useState(null),
    [retry, again] = useState(0);
  const params = new URLSearchParams({
    page,
    sort,
    term,
    owner,
    service,
    status: memory ? 'resolved' : status,
    severity: sev,
  }).toString();
  useEffect(() => {
    if (ctx.demo) return;
    let current = true;
    show(null);
    const t = setTimeout(
      () =>
        api(ctx.base + '/incidents?' + params)
          .then((v) => {
            if (current) show(v);
          })
          .catch((e) => {
            if (current) show({ error: e.message });
          }),
      180,
    );
    return () => {
      current = false;
      clearTimeout(t);
    };
  }, [ctx.base, ctx.demo, ctx.data, params, retry]);
  const rows = !ctx.demo
    ? result?.items || []
    : ctx.data.incident.filter(
        (i) =>
          (memory ? i.status === 'resolved' : !status || i.status === status) &&
          (!owner || i.owner === owner) &&
          (!service || i.service === service) &&
          (!sev || sev === i.severity) &&
          [
            i.service,
            i.description,
            i.tags,
            i.id,
            i.rootCause,
            i.resolution,
            i.lesson,
          ]
            .join(' ')
            .toLowerCase()
            .includes(term.toLowerCase()),
      );
  const total = ctx.demo ? rows.length : result?.total || 0;
  if (ctx.demo && sort === 'Severity')
    rows.sort((a, b) => a.severity.localeCompare(b.severity));
  if (ctx.demo && sort === 'Oldest') rows.reverse();
  const update = (fn) => (e) => {
    jump(0);
    fn(e.target.value);
  };
  return (
    <div className="stack">
      {memory && (
        <div className="box">
          <h2>Resolution memory</h2>
          <p>
            Workspace history · Retrieval{' '}
            {ctx.space.memory ? 'enabled' : 'disabled'} · External memory off
          </p>
          {Object.entries(Object.groupBy(rows, (i) => i.rootCause)).map(
            ([cause, group]) => (
              <details key={cause}>
                <summary>
                  {cause} · {group.length}
                </summary>
                {group.map((i) => (
                  <p key={i.id}>
                    <Link to={ctx.link('incidents', i.id)}>{i.id}</Link>{' '}
                    {i.lesson} · {i.resolution}
                  </p>
                ))}
              </details>
            ),
          )}
        </div>
      )}
      <div className="box">
        <div className="filters">
          <input
            aria-label="Find incident"
            maxLength={160}
            placeholder="Search incidents"
            onChange={update(set)}
          />
          {!memory && (
            <select aria-label="Filter status" onChange={update(filter)}>
              <option value="">All states</option>
              {Object.keys(next).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
          <select aria-label="Filter severity" onChange={update(level)}>
            <option value="">All severities</option>
            {['P1', 'P2', 'P3', 'P4'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select aria-label="Filter service" onChange={update(choose)}>
            <option value="">All services</option>
            {ctx.data.service.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
          <select aria-label="Filter responder" onChange={update(assign)}>
            <option value="">All responders</option>
            {ctx.data.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select aria-label="Sort" onChange={update(order)}>
            <option>Newest</option>
            <option>Oldest</option>
            <option>Severity</option>
          </select>
        </div>
        {result?.error ? (
          <p role="alert">
            {result.error}{' '}
            <button onClick={() => again(retry + 1)}>Retry</button>
          </p>
        ) : !ctx.demo && !result ? (
          <p role="status">Searching…</p>
        ) : (
          <List
            ctx={ctx}
            items={ctx.demo ? rows.slice(page * 10, page * 10 + 10) : rows}
          />
        )}
        <div className="row">
          <button disabled={!page} onClick={() => jump(page - 1)}>
            Previous
          </button>
          {total} results · Page {page + 1}
          <button
            disabled={total <= (page + 1) * 10}
            onClick={() => jump(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
export function Results({ ctx, run }) {
  return (
    <article className="box">
      <small>
        {run.mode} · {date(run.created)}
      </small>
      <h3>{run.summary}</h3>
      <p>
        {run.warning} Advisory only. Match counts do not establish causation.
        Review capacity and rollback risk before any manual change.
      </p>
      {run.suggestions.map((s) => {
        const review = ctx.data.decision.find(
          (d) => d.runId === run.id && d.suggestion === s.id,
        );
        return (
          <section className="suggestion" key={s.id}>
            <small>
              {s.kind.toUpperCase()} · {review?.decision || 'Unverified'}
            </small>
            <h3>{s.title}</h3>
            <p>{s.reasoning}</p>
            <p>
              Confidence · {s.confidence} (uncalibrated). {s.confidenceBasis}
            </p>
            <p>
              <b>Verify</b> {s.verification}
            </p>
            {s.evidence.length ? (
              <details>
                <summary>Evidence ({s.evidence.length})</summary>
                {s.evidence.map((r) => (
                  <div key={r.evidenceId}>
                    <Link to={ctx.link('incidents', r.incidentId)}>
                      {r.incidentId} · {r.service}
                    </Link>
                    <p>
                      {date(r.timestamp)} · {r.source}
                    </p>
                    <blockquote>{r.excerpt}</blockquote>
                    <p>{r.relevance}</p>
                    <p>
                      Matched terms · {r.matched.join(', ') || 'Service only'}
                    </p>
                    <p>Historical resolution · {r.historicalResolution}</p>
                  </div>
                ))}
              </details>
            ) : (
              <p>No historical citation.</p>
            )}
            {!ctx.viewer && (
              <div className="actionsSmall">
                {['Verified', 'Rejected'].map((d) => (
                  <button
                    key={d}
                    disabled={ctx.busy}
                    onClick={() =>
                      ctx.act('/decision', {
                        runId: run.id,
                        suggestion: s.id,
                        decision: d,
                      })
                    }
                  >
                    {d === 'Verified' ? 'Mark verified' : 'Reject'}
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <details>
        <summary>Retrieved records ({run.records.length})</summary>
        {run.records.map((r) => (
          <p key={r.incidentId}>
            <Link to={ctx.link('incidents', r.incidentId)}>{r.incidentId}</Link>{' '}
            {r.summary}
          </p>
        ))}
      </details>
    </article>
  );
}
function report(i, events, runs, demo) {
  const lines = [
    demo ? 'SYNTHETIC DEMO' : 'Incident report',
    i.id + ' · ' + i.service,
    i.severity + ' · ' + i.status,
    i.description,
    'Created ' + date(i.created),
    '',
    'Timeline',
    ...events
      .filter((e) => e.incidentId === i.id)
      .reverse()
      .map((e) => date(e.created) + ' · ' + e.action),
    '',
    'Investigations',
    ...runs.map(
      (r) =>
        date(r.created) +
        ' · ' +
        r.mode +
        ' · ' +
        r.summary +
        ' · sources: ' +
        r.records.map((s) => s.incidentId).join(', '),
    ),
    '',
    'Recorded outcome',
    i.rootCause,
    i.resolution,
    i.outcome,
    i.lesson,
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join('\n')], { type: 'text/plain' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = i.id + '-summary.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Detail({ ctx, item: i }) {
  const [compare, set] = useState('');
  const { data, act, viewer, busy, panel, setPanel } = ctx;
  if (!i) return <p>Incident unavailable in this workspace.</p>;
  const runs = data.run.filter((r) => r.incidentId === i.id);
  const change = (status, fields = {}) =>
    act('/change', { status, id: i.id, revision: i.revision, ...fields });
  return (
    <div className="stack">
      <section className="box">
        <small>
          {i.id} / {i.service}
        </small>
        <h2>{i.description}</h2>
        <span className={'tag ' + i.severity}>{i.severity}</span>
        <span className="tag">{i.status}</span>
        <p>
          {date(i.created)} ·{' '}
          {data.members.find((m) => m.id === i.owner)?.name || 'Unassigned'} ·{' '}
          {i.deployment} {i.tags}
        </p>
        <button onClick={() => report(i, data.event, runs, ctx.demo)}>
          Download summary
        </button>
        {i.retrieval === 'Exclude' && (
          <p>
            Excluded from future evidence retrieval. Saved runs are preserved.
          </p>
        )}
        {i.logs && <pre>{i.logs}</pre>}
        {i.resolution && (
          <div>
            <h3>
              {i.status === 'resolved'
                ? 'Resolution record'
                : 'Previous resolution'}
            </h3>
            <p>
              {i.rootCause} · {i.resolution} · {i.outcome}
            </p>
            <p>{i.lesson}</p>
          </div>
        )}
        {!viewer && (
          <div className="actionsSmall">
            <button onClick={() => setPanel('Edit')}>Edit</button>
            {next[i.status].map((t) => (
              <button
                key={t}
                disabled={busy}
                onClick={() =>
                  t === 'resolved' ? setPanel('Resolve') : change(t)
                }
              >
                {labels[t]}
              </button>
            ))}
            <button
              className="primary"
              disabled={busy}
              onClick={() => act('/investigate', { id: i.id })}
            >
              Investigate incident
            </button>
          </div>
        )}
      </section>
      {panel === 'Edit' && <IncidentForm ctx={ctx} item={i} />}
      {panel === 'Resolve' && (
        <Editor
          ctx={ctx}
          title="Resolve incident"
          submit={(v) => change('resolved', v)}
        >
          {[
            'rootCause',
            'resolution',
            'outcome',
            'lesson',
            'investigation',
            'failedAttempts',
          ].map((n, j) => (
            <Field
              key={n}
              label={
                [
                  'Root cause',
                  'Resolution',
                  'Outcome',
                  'Lesson',
                  'Investigation performed',
                  'Failed attempts',
                ][j]
              }
              name={n}
              required={j < 4}
              maxLength={160}
            />
          ))}
        </Editor>
      )}
      <Replay ctx={ctx} />
      <Books ctx={ctx} incident={i} />
      {runs.length > 0 && (
        <>
          <div className="row">
            <h2>Investigation history · {runs.length}</h2>
            {runs.length > 1 && (
              <select
                aria-label="Compare runs"
                value={compare}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">Compare with a previous run</option>
                {runs.slice(1).map((r) => (
                  <option key={r.id} value={r.id}>
                    {date(r.created)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className={compare ? 'pair' : 'stack'}>
            <Results ctx={ctx} run={runs[0]} />
            {compare && (
              <Results ctx={ctx} run={runs.find((r) => r.id === compare)} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
export default function Pages(ctx) {
  const { page, id, data, panel } = ctx;
  return (
    <>
      {data.limited && (
        <p>
          Incident search and metrics cover all dates. Other views use the
          latest 500 records per category.
        </p>
      )}
      {panel === 'New incident' && <IncidentForm ctx={ctx} />}
      {page === 'incidents' && id ? (
        <Detail ctx={ctx} item={data.incident.find((i) => i.id === id)} />
      ) : page === 'incidents' || page === 'memory' ? (
        <Browse ctx={ctx} />
      ) : page === 'investigations' ? (
        <div className="stack">
          {!data.run.length && (
            <p>Investigate an incident to see saved runs here.</p>
          )}
          {data.run.map((r) => (
            <details key={r.id}>
              <summary>
                {r.incidentId} · {date(r.created)} · {r.mode}
              </summary>
              <Link to={ctx.link('incidents', r.incidentId)}>
                View incident
              </Link>
              <Results ctx={ctx} run={r} />
            </details>
          ))}
        </div>
      ) : !page || page === 'analytics' ? (
        <Dashboard ctx={ctx} />
      ) : (
        <Extras ctx={ctx} />
      )}
    </>
  );
}
