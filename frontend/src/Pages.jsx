import Atlas, { Assistant } from './atlas/Atlas';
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
const optional = {
  environment: 'Production',
  stack: 'Node.js, PostgreSQL',
  started: '2026-01-01T12:00Z',
  error: 'HTTP 502',
  configuration: 'Pool limit changed',
  dependencies: 'Payments database',
  userImpact: 'Checkout unavailable',
  businessImpact: 'Orders delayed',
  reproduce: 'Submit a test order',
  tried: 'Compared healthy replicas',
  monitoring: 'https://example.org/metrics',
  commit: 'Release SHA or PR number',
};
function ReportField({ hint, label, ...props }) {
  const [open, set] = useState(false);
  return (
    <div className="reportField">
      <Field {...props} label={label} placeholder={hint} />
      <button
        type="button"
        className="info"
        aria-label={'Help for ' + label}
        aria-expanded={open}
        onClick={() => set(!open)}
        onBlur={() => set(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            set(false);
            e.currentTarget.blur();
          }
        }}
      >
        ⓘ
      </button>
      <span role="tooltip" hidden={!open}>
        Example · {hint}
      </span>
    </div>
  );
}
function IncidentForm({ ctx, item, simulation }) {
  const draft = simulation || ctx.draft.current;
  const hintsByName = {
    ...optional,
    deployment: 'v2.0.1',
    tags: 'checkout, database',
  };
  function fields(names) {
    return names.map((name) => (
      <ReportField
        key={name}
        label={
          name[0].toUpperCase() +
          name.slice(1).replace(/[A-Z]/g, (x) => ' ' + x.toLowerCase())
        }
        name={name}
        type={name === 'monitoring' ? 'url' : 'text'}
        maxLength={300}
        hint={hintsByName[name]}
        defaultValue={item?.context?.[name] ?? item?.[name] ?? draft[name]}
      />
    ));
  }
  const identifier = (
    <>
      {!item && (
        <ReportField
          label="Incident ID"
          name="id"
          required
          pattern="[A-Za-z0-9][A-Za-z0-9_\-]{0,47}"
          defaultValue={
            (simulation ? 'SIM-' : 'INC-') +
            crypto.randomUUID().slice(0, 6).toUpperCase()
          }
          hint="INC-123"
        />
      )}
    </>
  );
  const logs = (
    <ReportField
      label="Logs · remove secrets"
      name="logs"
      area
      maxLength={4000}
      hint="connection acquisition timeout"
      defaultValue={item?.logs ?? simulation?.logs}
    />
  );
  const assignment = (
    <>
      {' '}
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
      <ReportField
        label="Future evidence retrieval"
        name="retrieval"
        hint="Exclude to omit this report from future recall"
        options={['Include', 'Exclude']}
        defaultValue={item?.retrieval}
      />
    </>
  );
  const [template, set] = useState('');
  const hints = {
    Database: 'Connection acquisition timeout',
    Networking: 'Upstream timeout on checkout',
    Authentication: 'Sign-in fails after redirect',
  };
  return (
    <Editor
      ctx={ctx}
      title={
        simulation
          ? 'Start simulation'
          : item
            ? 'Save changes'
            : 'Create incident'
      }
      submit={(v) => {
        v.context = Object.fromEntries(
          Object.keys(optional).map((k) => [k, v[k]]),
        );
        for (const k in optional) delete v[k];
        if (simulation) {
          v.simulatedPool =
            v.service === simulation.service &&
            v.logs === simulation.logs &&
            v.description === simulation.description;
          ctx.act('/incident', v);
          return;
        }
        ctx.act(
          item ? '/change' : '/incident',
          item ? { ...v, id: item.id, revision: item.revision } : v,
          (r) => {
            ctx.draft.current = {};
            ctx.go(ctx.link('incidents', r.id || item.id));
          },
        );
      }}
    >
      <div
        onInput={(e) => {
          if (!item && !simulation && e.target.name !== 'logs')
            ctx.draft.current[e.target.name] = e.target.value;
        }}
        className="stack"
      >
        {simulation ? (
          <p>
            Use synthetic inputs only. Change the service, description or logs
            to switch from the pool example to the general incident diagram.
          </p>
        ) : (
          <label>
            Report template
            <select value={template} onChange={(e) => set(e.target.value)}>
              <option value="">Quick report</option>
              {Object.keys(hints).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}
        <ReportField
          label="Incident title"
          name="title"
          required
          minLength={3}
          maxLength={160}
          hint={hints[template] || 'Checkout returns 502'}
          defaultValue={
            item?.title ||
            item?.description.slice(0, 160) ||
            simulation?.description ||
            draft.title
          }
        />
        <ReportField
          label="Description"
          name="description"
          area
          required
          minLength={3}
          maxLength={1500}
          hint={
            template
              ? hints[template] + ' · add observed timing and impact'
              : 'Describe what changed and when'
          }
          defaultValue={item?.description || draft.description}
        />
        <div className="pair">
          <ReportField
            label="Service"
            name="service"
            list="services"
            required
            maxLength={160}
            hint="payments-api"
            defaultValue={item?.service || draft.service}
          />
          <datalist id="services">
            {ctx.data.service.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </datalist>
          <ReportField
            label="Severity"
            name="severity"
            hint="P1 for critical impact, P4 for minor issues"
            options={['P1', 'P2', 'P3', 'P4']}
            defaultValue={item?.severity || draft.severity || 'P2'}
          />
        </div>
        {simulation ? (
          <>
            <details>
              <summary>Logs &amp; error signals</summary>
              <div className="stack">
                {logs}
                {fields(['error', 'monitoring', 'started'])}
              </div>
            </details>
            <details>
              <summary>Environment &amp; deployment</summary>
              <div className="stack">
                {fields([
                  'environment',
                  'stack',
                  'configuration',
                  'dependencies',
                  'deployment',
                  'commit',
                ])}
              </div>
            </details>
            <details>
              <summary>Impact &amp; troubleshooting</summary>
              <div className="stack">
                {fields(['userImpact', 'businessImpact', 'reproduce', 'tried'])}
              </div>
            </details>
            <details>
              <summary>Incident ID, tags &amp; responder</summary>
              <div className="stack">
                {identifier}
                {fields(['tags'])}
                {assignment}
              </div>
            </details>
          </>
        ) : (
          <details>
            <summary>Additional context &amp; logs</summary>
            <div className="stack">
              {identifier}
              {logs}
              {fields(Object.keys(hintsByName))}
              {assignment}
            </div>
          </details>
        )}
        {!simulation && (
          <small>
            Quick draft in memory only · Logs excluded ·{' '}
            {ctx.demo ? 'Use synthetic inputs only' : 'Do not enter secrets'}
          </small>
        )}
      </div>
    </Editor>
  );
}
export function List({ ctx, items }) {
  return (
    <div className="list">
      {items.length ? (
        items.map((i) => (
          <Link
            key={i.id}
            onPointerEnter={() => ctx.prefetch(i.id)}
            onFocus={() => ctx.prefetch(i.id)}
            to={ctx.link('incidents', i.id)}
          >
            <span className={'tag ' + i.severity}>{i.severity}</span>
            <div>
              <b>{i.title || i.description}</b>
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
    const controller = new AbortController();
    show(null);
    const t = setTimeout(
      () =>
        api(ctx.base + '/incidents?' + params, null, controller.signal)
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
      controller.abort();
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
        {memory && (
          <section className="box memoryIndex">
            <h2>Resolution memory</h2>
            <div className="timeline">
              {rows.slice(0, 5).map((i) => (
                <Link key={i.id} to={ctx.link('incidents', i.id)}>
                  <small>
                    {i.id} / {i.service}
                  </small>{' '}
                  {i.rootCause} → {i.resolution}
                </Link>
              ))}
            </div>
            <p>
              Workspace history · Retrieval{' '}
              {ctx.space.memory ? 'enabled' : 'disabled'} · External memory off
            </p>
            <div className="causeGroups">
              {Object.entries(Object.groupBy(rows, (i) => i.rootCause)).map(
                ([cause, group]) => (
                  <details key={cause}>
                    <summary>
                      {cause || 'No root cause recorded'} · {group.length}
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
          </section>
        )}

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
  const [investigationState, setInvestigationState] = useState('idle');
  const { data, act, viewer, busy, panel, setPanel } = ctx;
  if (!i)
    return (
      <p>
        Checking this incident in the current workspace. If it remains
        unavailable, check the ID and membership.{' '}
        <Link to={ctx.link('incidents')}>Back to incidents</Link>
      </p>
    );
  const runs = data.run.filter((r) => r.incidentId === i.id);
  const change = (status, fields = {}) =>
    act('/change', { status, id: i.id, revision: i.revision, ...fields });
  return (
    <div className="stack">
      <section className="box">
        <div className="reportMeta">
          <small>
            {i.id} / {i.service}
          </small>
          <span className={'tag ' + i.severity}>{i.severity}</span>
          <span className="tag">{i.status}</span>
        </div>
        {i.title && <p>{i.description}</p>}
        {i.context && Object.values(i.context).some(Boolean) && (
          <details>
            <summary>Reported context</summary>
            {Object.entries(i.context).map(
              ([k, v]) =>
                v && (
                  <p key={k}>
                    {k} · {v}
                  </p>
                ),
            )}
          </details>
        )}
        <p>
          {date(i.created)} ·{' '}
          {data.members.find((m) => m.id === i.owner)?.name || 'Unassigned'}
          {i.deployment && <> · {i.deployment}</>}
          {i.tags && <> · {i.tags}</>}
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
              onClick={async () => {
                setInvestigationState('loading');
                let refreshed = false;
                await act('/investigate', { id: i.id }, () => {
                  refreshed = true;
                });
                setInvestigationState(refreshed ? 'idle' : 'error');
              }}
            >
              Investigate incident
            </button>
          </div>
        )}
      </section>
      <Assistant
        item={i}
        run={runs[0]}
        investigationState={investigationState}
      />{' '}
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
      {ctx.demo && panel === 'Customize simulation' && (
        <IncidentForm ctx={ctx} simulation={ctx.simulation} />
      )}
      {panel === 'New incident' && <IncidentForm ctx={ctx} />}
      {!page || page === 'lesson' ? (
        <Atlas ctx={ctx} />
      ) : page === 'incidents' && id ? (
        <Detail ctx={ctx} item={data.incident.find((i) => i.id === id)} />
      ) : page === 'incidents' || page === 'memory' ? (
        <Browse ctx={ctx} />
      ) : page === 'investigations' ? (
        <div className="stack">
          <section className="box">
            <h2>Ready to investigate</h2>
            <p>
              Open an active report and choose Investigate incident. Each run
              keeps its own evidence.
            </p>
            <List
              ctx={ctx}
              items={data.incident.filter(
                (i) =>
                  i.status !== 'resolved' &&
                  !data.run.some((r) => r.incidentId === i.id),
              )}
            />
            <Link to={ctx.link('incidents')}>Browse all incidents →</Link>
          </section>
          <h2>Saved runs</h2>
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
      ) : page === 'overview' || page === 'analytics' ? (
        <Dashboard ctx={ctx} />
      ) : (
        <Extras ctx={ctx} />
      )}
    </>
  );
}
