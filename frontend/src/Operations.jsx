import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import Preferences from './PreferencesPanel';
import { Field } from './common';
import { Editor, List, date } from './Pages';
export function Replay({ ctx }) {
  const events = ctx.data.event
    .filter((e) => e.incidentId === ctx.id)
    .reverse();
  const [step, set] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1);
  useEffect(() => {
    if (!playing) return;
    if (step >= events.length - 1) {
      play(false);
      return;
    }
    const timer = setTimeout(() => set((s) => s + 1), 1500 / speed);
    return () => clearTimeout(timer);
  }, [step, playing, speed, events.length]);
  if (!events.length) return <p>No timeline events recorded.</p>;
  const event = events[step] || events.at(-1);
  return (
    <section className="box replay">
      <header>
        <h2>Incident replay</h2>
        <small>
          Event {step + 1} of {events.length} ·{' '}
          {events.length === 1
            ? 'Playback requires a second event'
            : 'Fixed intervals'}
        </small>
      </header>
      <div key={event.id} className="enter" role="status">
        <strong>{event.action}</strong>
        <p>
          {date(event.created)} ·{' '}
          {ctx.data.members.find((m) => m.id === event.actor)?.name ||
            event.actor}{' '}
          {event.status && '· ' + event.status}
        </p>
      </div>
      <input
        type="range"
        aria-label="Timeline"
        aria-valuetext={`Event ${step + 1} of ${events.length}`}
        disabled={events.length === 1}
        min="0"
        max={events.length - 1}
        value={step}
        onChange={(e) => set(+e.target.value)}
      />
      <div className="replayControls" role="group" aria-label="Replay controls">
        <button
          disabled={events.length === 1}
          onClick={() => {
            if (step === events.length - 1) set(0);
            play(!playing);
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          aria-label="Previous event"
          disabled={!step}
          onClick={() => {
            play(false);
            set(step - 1);
          }}
        >
          Previous
        </button>
        <button
          aria-label="Next event"
          disabled={step >= events.length - 1}
          onClick={() => {
            play(false);
            set(step + 1);
          }}
        >
          Next
        </button>
        <label>
          Speed
          <select
            disabled={events.length === 1}
            aria-label="Playback speed"
            onChange={(e) => rate(+e.target.value)}
          >
            {[1, 2, 4].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <details>
        <summary>Timeline · {events.length}</summary>
        {events.map((e, i) => (
          <p key={e.id}>
            <button
              className={step === i ? 'active' : ''}
              onClick={() => set(i)}
            >
              {i + 1} · {e.action}
            </button>{' '}
            {date(e.created)}
          </p>
        ))}
      </details>
    </section>
  );
}
function MapView({ ctx }) {
  const { data, act, viewer, panel, setPanel } = ctx;
  const [chosen, pick] = useState(ctx.id),
    [query, filter] = useState(''),
    [scale, zoom] = useState(1),
    [pos, move] = useState([0, 0]),
    start = useRef();
  const items = data.service,
    selected = items.find((s) => s.id === chosen);
  const related = (s) =>
    data.incident.filter((i) =>
      i.serviceId ? i.serviceId === s.id : i.service === s.name,
    );
  const graph = useRef(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setNarrow(entry.contentRect.width < 540),
    );
    observer.observe(graph.current);
    return () => observer.disconnect();
  }, []);
  const width = narrow ? 340 : 720;
  const height = narrow
    ? items.length * 100
    : items.length > 6
      ? Math.ceil(items.length / 3) * 138
      : 308;
  const point = (e) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM().inverse(),
    );
  const healthColor = (s) =>
    ({
      Degraded: 'var(--warn)',
      Offline: 'var(--bad)',
      Healthy: 'var(--good)',
    })[s.health] || 'var(--soft)';
  function coords(i) {
    if (items.length === 1) return [width / 2, height / 2];
    if (narrow) return [108, 50 + 100 * i];
    if (items.length > 6)
      return [120 + (i % 3) * 240, 69 + 138 * Math.floor(i / 3)];
    const angle = (i * 2 * Math.PI) / items.length;
    return [360 + 248 * Math.cos(angle), height / 2 + 110 * Math.sin(angle)];
  }
  const edit = panel === 'Edit service' ? selected : null;
  return (
    <div className="stack">
      <div className="mapTools">
        {!viewer && (
          <button className="primary" onClick={() => setPanel('New service')}>
            New service
          </button>
        )}
        <div className="actionsSmall" role="group" aria-label="Map zoom">
          <button
            disabled={scale >= 3}
            aria-label="Zoom in"
            onClick={() => zoom(Math.min(3, scale + 0.25))}
          >
            +
          </button>
          <button
            disabled={scale <= 0.5}
            aria-label="Zoom out"
            onClick={() => zoom(Math.max(0.5, scale - 0.25))}
          >
            −
          </button>
          <button
            onClick={() => {
              zoom(1);
              move([0, 0]);
            }}
          >
            Fit view
          </button>
        </div>
        <p>Manual health · arrows point to dependencies</p>
      </div>
      <div className="box serviceGraph" ref={graph}>
        {items.length ? (
          <svg
            className="map"
            data-narrow={narrow}
            viewBox={`0 0 ${width} ${height}`}
            aria-label="Service dependencies"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = [point(e).x - pos[0], point(e).y - pos[1]];
            }}
            onPointerMove={(e) => {
              if (start.current)
                move([
                  point(e).x - start.current[0],
                  point(e).y - start.current[1],
                ]);
            }}
            onLostPointerCapture={() => (start.current = null)}
          >
            <defs>
              <marker
                id="arrow"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0 0L6 3L0 6" fill="var(--soft)" />
              </marker>
            </defs>
            <g
              transform={
                'translate(' +
                (pos[0] + (width / 2) * (1 - scale)) +
                ' ' +
                (pos[1] + (height / 2) * (1 - scale)) +
                ') scale(' +
                scale +
                ')'
              }
            >
              {items.map((s, i) =>
                s.dependencies.map((id) => {
                  const target = items.findIndex((v) => v.id === id);
                  if (target === -1 || target === i) return null;
                  const [x, y] = coords(i),
                    [a, b] = coords(target);
                  // Route around the single column instead of crossing intervening nodes.
                  if (narrow && Math.abs(i - target) > 1) {
                    const bend =
                      255 + Math.min(115, 36 * (Math.abs(i - target) - 2));
                    const offset = Math.sign(b - y) * 14;
                    return (
                      <path
                        key={s.id + id}
                        d={[
                          'M207',
                          y + offset,
                          'C',
                          bend,
                          y + offset,
                          bend,
                          b - offset,
                          210,
                          b - offset,
                        ].join(' ')}
                        fill="none"
                        markerEnd="url(#arrow)"
                        stroke="var(--soft)"
                        strokeWidth="2.5"
                      />
                    );
                  }
                  // Intersect the ray from target to source with the node's padded bounds.
                  const k =
                    1 / Math.max(Math.abs(x - a) / 101, Math.abs(y - b) / 38);
                  return (
                    <line
                      key={s.id + id}
                      x1={x}
                      y1={y}
                      x2={a + (x - a) * k}
                      y2={b + (y - b) * k}
                      markerEnd="url(#arrow)"
                      stroke="var(--soft)"
                      strokeWidth="3"
                    />
                  );
                }),
              )}
              {items.map((s, i) => (
                <g
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={s.id === chosen}
                  onKeyDown={(e) => {
                    if (['Enter', ' '].includes(e.key)) {
                      e.preventDefault();
                      pick(s.id);
                    }
                  }}
                  transform={'translate(' + coords(i).join(' ') + ')'}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    pick(s.id);
                  }}
                >
                  <rect
                    x="-98"
                    y="-35"
                    width="196"
                    height="70"
                    rx="10"
                    fill="var(--panel)"
                    stroke={healthColor(s)}
                    strokeWidth={s.id === chosen ? 4 : 2}
                  />
                  <text
                    y="-3"
                    textAnchor="middle"
                    fontSize={Math.min(18, 288 / s.name.length)}
                    fontWeight="600"
                    fill="currentColor"
                  >
                    {s.name.slice(0, 20)}
                  </text>
                  <text
                    y="21"
                    textAnchor="middle"
                    fill={healthColor(s)}
                    fontSize="16"
                  >
                    {s.health} ·{' '}
                    {related(s).filter((i) => i.status !== 'resolved').length}{' '}
                    active
                  </text>
                </g>
              ))}
            </g>
          </svg>
        ) : (
          <p>Add a service to build your map.</p>
        )}
        <input
          aria-label="Find service"
          placeholder="Find service"
          onChange={(e) => filter(e.target.value)}
        />
        {items
          .filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
          .map((s) => (
            <p key={s.id}>
              <button onClick={() => pick(s.id)}>{s.name}</button> {s.health} ·
              Depends on{' '}
              {s.dependencies
                .map((d) => items.find((v) => v.id === d)?.name)
                .join(', ') || 'none'}
            </p>
          ))}
      </div>
      {selected && (
        <div className="box">
          <h2>{selected.name}</h2>
          {!viewer && (
            <button onClick={() => setPanel('Edit service')}>
              Edit service
            </button>
          )}
          <List ctx={ctx} items={related(selected)} />
        </div>
      )}
      {['New service', 'Edit service'].includes(panel) && (
        <Editor
          ctx={ctx}
          title="Save service"
          submit={({ name, health, ...refs }) =>
            act(
              '/service',
              {
                name,
                health,
                id: edit?.id,
                revision: edit?.revision,
                dependencies: Object.keys(refs),
              },
              (r) => pick(r.id),
            )
          }
        >
          <Field
            label="Service name"
            name="name"
            required
            defaultValue={edit?.name}
          />
          <Field
            label="Health"
            name="health"
            options={['Unknown', 'Healthy', 'Degraded', 'Offline']}
            defaultValue={edit?.health}
          />
          <b>Dependencies</b>
          {items
            .filter((i) => i.id !== edit?.id)
            .map((s) => (
              <label key={s.id}>
                <span>
                  <input
                    type="checkbox"
                    name={s.id}
                    defaultChecked={edit?.dependencies.includes(s.id)}
                  />{' '}
                  {s.name}
                </span>
              </label>
            ))}
        </Editor>
      )}
    </div>
  );
}
export function Books({ ctx, incident }) {
  const { data, act, panel, setPanel, viewer } = ctx;
  const [query, filter] = useState(''),
    [edit, set] = useState();
  const items = data.runbook.filter((b) =>
    incident
      ? b.serviceId && incident.serviceId
        ? b.serviceId === incident.serviceId
        : b.service === incident.service
      : [b.name, b.service, ...b.steps]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
  );
  if (incident && !items.length) return null;
  return (
    <section className="box">
      {incident ? (
        <h3>Related runbooks</h3>
      ) : (
        <>
          <div className="row">
            <p>Manual procedures · no commands executed</p>
            {!viewer && (
              <button
                className="primary"
                onClick={() => {
                  set(null);
                  setPanel('Book');
                }}
              >
                New runbook
              </button>
            )}
          </div>
          <input
            aria-label="Find runbook"
            placeholder="Find by service, name or instruction"
            onChange={(e) => filter(e.target.value)}
          />
        </>
      )}
      {!items.length && (
        <p>
          No matching runbooks. Clear the filter or ask a responder to add a
          procedure.
        </p>
      )}
      {items.map((b) => (
        <details key={b.id} open={b.id === ctx.id}>
          <summary>
            {b.name} · {b.service} · v{b.revision}
          </summary>
          {b.steps.map((s, j) => {
            const done = data.completion.some(
              (c) =>
                c.bookId === b.id &&
                c.incidentId === incident?.id &&
                c.step === j &&
                c.revision === b.revision,
            );
            return (
              <p key={j}>
                {j + 1}. {s}{' '}
                {incident &&
                  (done
                    ? '✓ Complete'
                    : !viewer && (
                        <button
                          onClick={() =>
                            act('/complete', {
                              bookId: b.id,
                              revision: b.revision,
                              step: j,
                              incidentId: incident.id,
                            })
                          }
                        >
                          Complete step
                        </button>
                      ))}
              </p>
            );
          })}
          {!incident && !viewer && (
            <button
              onClick={() => {
                set(b);
                setPanel('Book');
              }}
            >
              Edit runbook
            </button>
          )}
          {data.version
            .filter((v) => v.bookId === b.id)
            .map((v) => (
              <p key={v.id}>
                v{v.revision} · {v.name} · {v.steps.join(' → ')}
              </p>
            ))}
        </details>
      ))}
      {panel === 'Book' && (
        <Editor
          ctx={ctx}
          title="Save runbook"
          submit={(v) =>
            act('/runbook', {
              ...v,
              steps: v.steps.split('\n').filter(Boolean),
              id: edit?.id,
              revision: edit?.revision,
            })
          }
        >
          <Field label="Title" name="name" defaultValue={edit?.name} required />
          <Field
            label="Service"
            name="service"
            required
            defaultValue={edit?.service}
          />
          <Field
            label="Steps, one per line"
            area
            name="steps"
            required
            defaultValue={edit?.steps.join('\n')}
          />
        </Editor>
      )}
    </section>
  );
}
export function Extras({ ctx }) {
  const { page, data, act, admin, space, switchTo, demo } = ctx;
  const [secret, show] = useState('');
  const reveal = (r) => show(r.token);
  if (page === 'services') return <MapView ctx={ctx} />;
  if (page === 'runbooks') return <Books ctx={ctx} />;
  if (page === 'activity')
    return (
      <div className="box">
        {!data.event.length && (
          <p>
            Workspace activity appears when an incident is reported or updated.
          </p>
        )}
        {data.event.length > 0 && (
          <table className="activityLog" aria-label="Workspace activity">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Incident</th>
              </tr>
            </thead>
            <tbody>
              {data.event.map((e) => (
                <tr key={e.id}>
                  <td data-label="Time">
                    <time dateTime={new Date(e.created).toISOString()}>
                      {date(e.created)}
                    </time>
                  </td>
                  <td data-label="Actor">
                    {data.members.find((m) => m.id === e.actor)?.name ||
                      e.actor}
                  </td>
                  <td data-label="Action">
                    <strong>{e.action}</strong>
                  </td>
                  <td data-label="Incident">
                    {e.incidentId ? (
                      <Link to={ctx.link('incidents', e.incidentId)}>
                        {e.incidentId}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  if (page === 'integrations')
    return (
      <div className="integrationGrid">
        <section className="box">
          <small>
            {demo ? 'Simulated' : data.provider ? 'Configured' : 'Local only'}
          </small>
          <h2>Investigation provider</h2>
          <p>
            {demo
              ? 'Simulated · No external requests'
              : data.provider
                ? ctx.space.ai
                  ? 'Enabled · Local fallback on errors'
                  : 'Configured · Opt-in required'
                : 'Local rules · Provider unavailable or restricted'}{' '}
          </p>
        </section>
        <section className="box">
          <small>
            {demo ? 'Off in demo' : data.connected ? 'Key issued' : 'Inactive'}
          </small>
          <h2>Incoming webhook</h2>
          <p>Receive a new incident from your monitoring service.</p>
          <p>
            {demo
              ? 'Disabled in demo'
              : data.connected
                ? 'Credential configured'
                : 'Not configured'}{' '}
            · POST /api/hook
          </p>
          {admin && !demo && (
            <>
              <p>
                Use Bearer authentication and an Idempotency-Key for each unique
                incident. Rotation immediately invalidates the old key.
              </p>
              <button onClick={() => act('/rotate', {}, reveal)}>
                {data.connected ? 'Rotate credential' : 'Generate credential'}
              </button>
              {secret && <pre>{secret}</pre>}
              <h3>Accepted deliveries</h3>
              {data.delivery.map((d) => (
                <p key={d.id}>
                  {d.incidentId} · {date(d.created)}
                </p>
              ))}
            </>
          )}
        </section>
        <section className="box">
          <small>Off</small>
          <h2>External memory</h2>
          <p>
            Hindsight sync is disabled.{' '}
            {demo
              ? 'The simulation uses synthetic records in this tab.'
              : space.memory
                ? 'Retrieval uses eligible resolutions from this workspace.'
                : 'Historical retrieval is disabled for this workspace.'}
          </p>
        </section>
      </div>
    );
  const send = (path, fn) => (e) => {
    e.preventDefault();
    act(path, Object.fromEntries(new FormData(e.target)), fn);
  };
  return (
    <div className="stack">
      <Preferences />
      <section className="box">
        <h2>Members</h2>
        {data.members.map((m) => (
          <div className="row" key={m.id}>
            <p>
              {m.name} · {m.role}
            </p>
            {!demo && space.role === 'owner' && m.role !== 'owner' && (
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const role = e.target.elements.role.value;
                  if (
                    role !== 'remove' ||
                    window.confirm('Remove this member from this workspace?')
                  )
                    act('/member', { member: m.id, role });
                }}
              >
                <select
                  name="role"
                  aria-label={'Role for ' + m.name}
                  defaultValue={m.role}
                >
                  {['viewer', 'responder', 'admin', 'remove'].map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
                <button disabled={ctx.busy}>Apply role</button>
              </form>
            )}
          </div>
        ))}
      </section>
      {demo ? (
        <section className="box">
          <h2>Available in a private workspace</h2>
          <p>
            Team and provider settings are disabled in the demo. Changes to
            simulated incidents stay in this tab. Reset demo restores the sample
            records.
          </p>
          <div className="pair">
            {[
              ['Invitations', 'Invite teammates with a code.'],
              [
                'Roles',
                'Choose who can investigate or administer the workspace.',
              ],
              ['Workspaces', 'Keep each team’s history separate.'],
              [
                'Retrieval',
                'Control whether eligible resolutions inform investigations.',
              ],
            ].map(([title, text]) => (
              <div key={title}>
                <b>{title}</b>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {admin && (
            <div className="pair">
              <form
                className="box"
                onSubmit={(e) => {
                  e.preventDefault();
                  act('/settings', {
                    name: e.target.elements.label.value,
                    memory: e.target.elements.memory.checked,
                    ai: e.target.elements.ai.checked,
                  });
                }}
              >
                <Field
                  label="Workspace name"
                  name="label"
                  defaultValue={space.name}
                  required
                  minLength={2}
                />
                <label>
                  <span>
                    <input
                      name="memory"
                      type="checkbox"
                      defaultChecked={space.memory}
                    />{' '}
                    Retrieve resolved incidents
                  </span>
                </label>
                <label>
                  <span>
                    <input
                      name="ai"
                      type="checkbox"
                      disabled={!data.provider}
                      defaultChecked={space.ai}
                    />{' '}
                    External reasoning ·{' '}
                    {data.provider
                      ? 'sends redacted description and service'
                      : 'unavailable'}
                  </span>
                </label>
                <button>Save settings</button>
              </form>
              <form className="box" onSubmit={send('/invite', reveal)}>
                <Field
                  label="Invitation role"
                  name="role"
                  options={
                    space.role === 'owner'
                      ? ['viewer', 'responder', 'admin']
                      : ['viewer', 'responder']
                  }
                />
                <button>Generate invitation</button>
                {secret && (
                  <>
                    <p>Single use · expires in 24 hours. Share privately.</p>
                    <pre>{secret}</pre>
                  </>
                )}
              </form>
            </div>
          )}
          <div className="pair">
            <form
              className="box"
              onSubmit={send('!/spaces', (r) => switchTo(r.id))}
            >
              <Field label="New workspace" name="name" minLength={2} required />
              <button>Create workspace</button>
            </form>
            <form
              className="box"
              onSubmit={send('!/join', (r) => switchTo(r.id))}
            >
              <Field label="Invitation code" name="token" required />
              <button>Join workspace</button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
