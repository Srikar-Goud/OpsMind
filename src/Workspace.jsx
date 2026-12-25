import React, { useRef, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  LayoutDashboard,
  RadioTower,
  Orbit,
  NotebookText,
  Plus,
  Search,
  ArrowUpRight,
  Play,
  Menu,
  LogOut,
  CheckCircle2,
  TriangleAlert,
  History,
  RefreshCcw,
  ArrowRight,
} from 'lucide-react';
import { Button, Logo, Modal, date, reduced } from './ui';
import { samples, simulation, request, recall } from './data';
import Theatre from './Theatre';
const pages = {
  Dashboard: LayoutDashboard,
  Incidents: RadioTower,
  Memory: Orbit,
  Learnings: NotebookText,
};
function Total({ value }) {
  const el = useRef();
  useGSAP(() => {
    if (!reduced())
      gsap.fromTo(
        el.current,
        { innerText: 0 },
        { innerText: value, snap: { innerText: 1 }, duration: 0.48 },
      );
  }, [value]);
  return <strong ref={el}>{value}</strong>;
}
function Trend({ items }) {
  const bins = Array.from(
    { length: 14 },
    (_, j) =>
      items.filter(
        (i) =>
          Math.floor((Date.now() - Date.parse(i.createdAt)) / 86400000) ===
          13 - j,
      ).length,
  );
  const points = bins.map((n, j) => [
    j * 40,
    112 - (n * 87) / Math.max(...bins, 1),
  ]);
  return (
    <section className="panel pad stack trend">
      <div className="row">
        <h3>Incident volume</h3>
        <small>14 DAYS</small>
      </div>
      <svg
        viewBox="0 0 520 124"
        role="img"
        aria-label={'Daily incident counts, oldest first: ' + bins.join(', ')}
      >
        <defs>
          <linearGradient id="wash" x2="0" y2="1">
            <stop stopColor="#8971ff" stopOpacity=".42" />
            <stop offset="1" stopColor="#8971ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 50, 80, 110].map((y) => (
          <path
            key={y}
            d={'M0 ' + y + 'h520'}
            stroke="#ffffff16"
            strokeDasharray="3 5"
          />
        ))}
        <polygon
          points={'0,124 ' + points.join(' ') + ' 520,124'}
          fill="url(#wash)"
        />
        <polyline
          points={points.join(' ')}
          stroke="#a897ff"
          strokeWidth="2"
          fill="none"
        />
        {points.map(([x, y], j) => (
          <circle key={x} cx={x} cy={y} r="3" fill="#c4baff">
            <title>{bins[j]} incidents</title>
          </circle>
        ))}
      </svg>
      <div className="row">
        <small>13 days ago</small>
        <small>Today</small>
      </div>
    </section>
  );
}
function Form({ item, save, busy, error }) {
  const fields = item
    ? [
        ['rootCause', 'Root cause'],
        ['resolution', 'Verified fix'],
        ['outcome', 'Outcome'],
        ['lesson', 'Lesson'],
        ['failedAttempts', 'Failed attempts', true],
        ['investigation', 'Investigation notes', true],
      ]
    : [
        ['id', 'Incident ID'],
        ['service', 'Service'],
        ['severity', 'Severity'],
        ['description', 'Description'],
        ['deployment', 'Deployment', true],
        ['logs', 'Logs', true],
      ];
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        save(
          Object.fromEntries(
            [...new FormData(e.target)].map(([k, v]) => [k, v.trim()]),
          ),
        );
      }}
    >
      {fields.map(([key, label, optional]) => (
        <label key={key}>
          {label}
          {optional ? ' (optional)' : ''}
          {key === 'severity' ? (
            <select name={key}>
              {['P1', 'P2', 'P3', 'P4'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          ) : (
            React.createElement(
              ['service', 'id', 'deployment'].includes(key)
                ? 'input'
                : 'textarea',
              {
                name: key,
                required: !optional,
                maxLength: key === 'id' ? 64 : 4000,
                pattern:
                  key === 'id' ? '[A-Za-z0-9][A-Za-z0-9_\\-]*' : undefined,
                defaultValue:
                  key === 'id' ? 'INC-' + Date.now().toString().slice(-7) : '',
              },
            )
          )}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <Button disabled={!!busy}>
        {item ? 'Save resolution' : 'Create incident'}
      </Button>
    </form>
  );
}
export default function Workspace({ demo = false, getToken, exit }) {
  const [items, load] = useState(() => (demo ? samples() : [])),
    [health, ready] = useState(demo ? { memory: 'Demo memory' } : null),
    [page, setPage] = useState('Dashboard'),
    [term, search] = useState(''),
    [modal, show] = useState(''),
    [ids, stack] = useState([]),
    [full, expand] = useState(false),
    [busy, wait] = useState(''),
    [error, fail] = useState(''),
    [note, notify] = useState('');
  const root = useRef(),
    lock = useRef(false);
  const find = (id) => items.find((r) => r.id === id),
    current = find(ids[0]),
    fixed = items
      .filter((r) => r.status === 'resolved')
      .sort((a, b) => Date.parse(b.resolvedAt) - Date.parse(a.resolvedAt)),
    active = items.filter((r) => r.status !== 'resolved');
  const ordered = ids
    .map(find)
    .filter(Boolean)
    .sort((a, b) => a.severity.localeCompare(b.severity));
  const filtered = (
    modal !== 'Commands' && (page === 'Learnings' || page === 'Memory')
      ? fixed
      : items
  ).filter((i) =>
    [
      i.id,
      i.description,
      i.service,
      i.rootCause,
      i.lesson,
      i.severity,
      i.status,
      i.resolution,
    ]
      .join(' ')
      .toLowerCase()
      .includes(term.toLowerCase()),
  );
  function go(p) {
    setPage(p);
    show('');
    search('');
    expand(false);
    stack([]);
    fail('');
    scrollTo(0, 0);
  }
  function open(id, wide = true) {
    if (!find(id)) return;
    show('');
    search('');
    stack((old) => [id, ...old.filter((x) => x !== id)]);
    expand(wide);
    fail('');
  }
  async function run(name, fn) {
    if (lock.current) return;
    lock.current = true;
    wait(name);
    fail('');
    notify('');
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      lock.current = false;
      wait('');
    }
  }
  const api = (path, data) => request(getToken, path, data);
  const refresh = () =>
    run('Loading', async () => {
      const [h, rows] = await Promise.all([api('health'), api('incidents')]);
      load(rows);
      ready(h);
    });
  useEffect(() => {
    if (!demo) refresh();
  }, []);
  useEffect(() => {
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!modal) {
          search('');
          show('Commands');
        }
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [modal]);
  useGSAP(
    () => {
      if (!reduced())
        gsap.from('.line,.stats article', {
          opacity: 0.5,
          y: 9,
          stagger: { amount: 0.19 },
          duration: 0.3,
          clearProps: 'transform,opacity',
        });
    },
    { scope: root, dependencies: [page, health] },
  );
  const create = (data) =>
    run('Creating', async () => {
      const id = data.id.toUpperCase();
      if (!data.description || !data.service || !id)
        throw Error('Enter an ID, service and description.');
      if (find(id)) throw Error('ID already exists.');
      const item = demo
        ? { ...data, id, status: 'open', createdAt: new Date().toISOString() }
        : await api('incidents', data);
      load((old) => [item, ...old]);
      show('');
      stack((old) => [item.id, ...old]);
    });
  function simulate() {
    let num = 42;
    while (find('INC-' + String(num).padStart(3, '0'))) num++;
    create({ ...simulation, id: 'INC-' + String(num).padStart(3, '0') });
  }
  const update = (item) =>
    load((old) => old.map((v) => (v.id === item.id ? item : v)));
  const analyze = (i) =>
    run('Investigating', async () => {
      if (demo) {
        const result = recall(items, i);
        update({
          ...i,
          investigationResult: {
            ...result,
            investigatedAt: new Date().toISOString(),
          },
          memoryUsed: !!result.recall.records.length,
        });
      } else
        update(
          (
            await api(
              'incidents/' + encodeURIComponent(i.id) + '/investigate',
              {},
            )
          ).incident,
        );
    });
  const save = (data) =>
    run('Saving', async () => {
      if (
        ['resolution', 'rootCause', 'outcome', 'lesson'].some((k) => !data[k])
      )
        throw Error('Complete the required fields.');
      if (demo)
        update({
          ...current,
          ...data,
          status: 'resolved',
          resolvedAt: new Date().toISOString(),
        });
      else {
        const result = await api(
          'incidents/' + encodeURIComponent(current.id) + '/resolve',
          data,
        );
        update(result.incident);
        notify(result.retained.warning || 'Retained in Hindsight');
      }
      show('');
      if (!reduced()) {
        requestAnimationFrame(() => {
          const from = document
              .querySelector('.screen')
              ?.getBoundingClientRect(),
            to = document.querySelector('.good')?.getBoundingClientRect();
          if (!from || !to) return;
          const particle = document.createElement('i');
          particle.className = 'spark';
          document.body.append(particle);
          gsap.fromTo(
            particle,
            { x: from.x + from.width * 0.56, y: from.y + from.height * 0.48 },
            {
              x: to.x + 10,
              y: to.y + 10,
              scale: 0.3,
              duration: 0.65,
              ease: 'power3.inOut',
              onComplete: () => particle.remove(),
            },
          );
        });
      }
    });
  const sync = () =>
    run('Syncing', async () => notify((await api('memory/sync', {})).message));
  const groups = Array.from(
    filtered.reduce((map, i) => {
      const key = i.rootCause || 'Unclassified';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(i);
      return map;
    }, new Map()),
  );
  const nav = Object.entries(pages).map(([label, Icon]) => (
    <button
      key={label}
      onClick={() => go(label)}
      aria-current={page === label ? 'page' : undefined}
    >
      <Icon />
      {label}
    </button>
  ));
  const list = (rows) =>
    rows.length ? (
      rows.map((i) => (
        <button className="line" key={i.id} onClick={() => open(i.id)}>
          <span className={'tag ' + i.severity}>{i.severity}</span>
          <div>
            <strong>{i.description}</strong>
            <small>
              {i.id} · {i.service} · {date(i.createdAt)}
            </small>
          </div>
          <span className={i.status === 'resolved' ? 'good' : 'hot'}>
            {i.status}
          </span>
          <ArrowUpRight />
        </button>
      ))
    ) : (
      <p>No matching incidents.</p>
    );
  const dashboard = page === 'Dashboard';
  return (
    <main className="app" ref={root}>
      <div className="shell" inert={full ? '' : undefined}>
        <aside>
          <Logo />
          <small>WORKSPACE</small>
          {nav}
          <div className="spacer" />
          <small>{health?.memory}</small>
          <button onClick={demo ? () => (location.hash = '') : exit}>
            <LogOut />
            {demo ? 'Exit demo' : 'Sign out'}
          </button>
        </aside>
        <div className="body">
          <div className="top row">
            <button
              className="mobile"
              aria-label="Menu"
              onClick={() => show('Menu')}
            >
              <Menu />
            </button>
            <button
              onClick={() => {
                show('Commands');
                search('');
              }}
            >
              <Search /> Search <kbd>Ctrl K</kbd>
            </button>
            <small>{demo ? 'DEMO · SYNTHETIC DATA' : health?.memory}</small>
          </div>
          <div className="content stack enter" key={page}>
            <div className="row title">
              <h1>{page}</h1>
              <div className="inline">
                {demo && (
                  <Button disabled={!!busy} onClick={simulate}>
                    <Play />
                    Simulate incident
                  </Button>
                )}
                <button
                  className={demo ? 'btn' : 'btn primary'}
                  disabled={!!busy || !health}
                  aria-label="Create incident"
                  onClick={() => {
                    fail('');
                    show('Create incident');
                  }}
                >
                  <Plus />
                  <span>Create incident</span>
                </button>
              </div>
            </div>
            {demo && (
              <p className="hint">
                Demo memory · Simulated investigations · Changes clear when you
                leave.
              </p>
            )}
            {error && !modal && (
              <p role="alert">
                {error} {!health && <button onClick={refresh}>Retry</button>}
              </p>
            )}
            {note && <p role="status">{note}</p>}
            {!health ? (
              !error && <div className="skeleton">Loading incidents…</div>
            ) : (
              <>
                {dashboard ? (
                  <>
                    <section className="stats">
                      {[
                        [RadioTower, 'Open incidents', active.length],
                        [
                          TriangleAlert,
                          'Active P1',
                          active.filter((i) => i.severity === 'P1').length,
                        ],
                        [CheckCircle2, 'Resolved', fixed.length],
                        [
                          History,
                          'Memory used',
                          items.filter((i) => i.memoryUsed).length,
                        ],
                      ].map(([Icon, title, value]) => (
                        <article key={title} className="panel pad stack">
                          <div className="inline">
                            <Icon />
                            {title}
                          </div>
                          <Total value={value} />
                        </article>
                      ))}
                    </section>
                    <div className="duo">
                      <Trend items={items} />
                      <section className="panel pad stack">
                        <div className="eyebrow">
                          <Orbit />
                          LATEST LEARNING
                        </div>
                        {fixed.length ? (
                          <>
                            <h3>{fixed[0].service}</h3>
                            <p>{fixed[0].lesson}</p>
                            <button
                              className="purple"
                              onClick={() => open(fixed[0].id)}
                            >
                              {fixed[0].id} · View resolution <ArrowRight />
                            </button>
                          </>
                        ) : (
                          <p>
                            Resolve an incident to capture your first learning.
                          </p>
                        )}
                      </section>
                    </div>
                  </>
                ) : (
                  <div className="row">
                    <input
                      aria-label="Filter records"
                      placeholder="Filter by service, status, ID or keyword"
                      value={term}
                      onChange={(e) => search(e.target.value)}
                    />
                    {page === 'Memory' && !demo && (
                      <button className="btn" disabled={!!busy} onClick={sync}>
                        <RefreshCcw />
                        {busy === 'Syncing' ? 'Syncing…' : 'Sync Hindsight'}
                      </button>
                    )}
                  </div>
                )}
                {page === 'Learnings' ? (
                  filtered.length ? (
                    groups.map(([cause, rows]) => (
                      <details className="panel pad" key={cause}>
                        <summary>
                          {cause} · {rows.length}{' '}
                          {rows.length === 1 ? 'incident' : 'incidents'}
                        </summary>
                        {rows.map((i) => (
                          <article className="finding" key={i.id}>
                            <h3>{i.lesson}</h3>
                            <p>
                              {i.service} · {i.resolution}
                            </p>
                            <p>{i.outcome}</p>
                            <button onClick={() => open(i.id)}>
                              {i.id} <ArrowUpRight />
                            </button>
                          </article>
                        ))}
                      </details>
                    ))
                  ) : (
                    <p>No matching learnings.</p>
                  )
                ) : page === 'Memory' ? (
                  filtered.length ? (
                    filtered.map((i) => (
                      <section className="timeline" key={i.id}>
                        <svg width="28" height="100%">
                          <path d="M14 0V2000" stroke="#594ba4" />
                          <circle cx="14" cy="34" r="6" fill="#a590ff" />
                        </svg>
                        <button
                          className="panel pad stack"
                          onClick={() => open(i.id)}
                        >
                          <small>
                            {date(i.resolvedAt)} · {i.id} · {i.service}
                          </small>
                          <h3>{i.rootCause}</h3>
                          <p>{i.lesson}</p>
                        </button>
                      </section>
                    ))
                  ) : (
                    <p>No matching resolutions.</p>
                  )
                ) : (
                  <section className="panel pad">
                    <div className="row">
                      <h3>
                        {dashboard ? 'Recent incidents' : 'All incidents'}
                      </h3>
                      {dashboard && (
                        <button onClick={() => go('Incidents')}>
                          View all <ArrowRight />
                        </button>
                      )}
                    </div>
                    {list(dashboard ? items.slice(0, 6) : filtered)}
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {current && (
        <Theatre
          key={current.id}
          i={current}
          stack={ordered}
          full={full}
          setFull={expand}
          demo={demo}
          open={open}
          close={() => {
            stack(ordered.filter((i) => i.id !== current.id).map((i) => i.id));
            expand(false);
          }}
          analyze={analyze}
          resolve={() => show('Resolve & Learn')}
          busy={busy}
          error={error || note}
          memory={() => go('Memory')}
        />
      )}
      {modal && (
        <Modal
          title={modal}
          close={() => {
            show('');
            search('');
          }}
        >
          {modal === 'Menu' ? (
            <>
              {nav}
              <button onClick={demo ? () => (location.hash = '') : exit}>
                {demo ? 'Exit demo' : 'Sign out'}
              </button>
            </>
          ) : modal === 'Commands' ? (
            <>
              <input
                autoFocus
                placeholder="Search pages and incidents"
                value={term}
                onChange={(e) => search(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.target.nextElementSibling?.click();
                }}
              />
              {nav.filter((v) =>
                v.key.toLowerCase().includes(term.toLowerCase()),
              )}
              {list(filtered.slice(0, 8))}
            </>
          ) : (
            <Form
              item={modal === 'Resolve & Learn' ? current : null}
              save={modal === 'Resolve & Learn' ? save : create}
              busy={busy}
              error={error}
            />
          )}
        </Modal>
      )}
    </main>
  );
}
