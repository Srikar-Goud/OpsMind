import { WorkspaceSkeleton } from './WorkspaceSkeleton';
import { library } from '../../shared/library.js';
import { workspaceCache } from './workspaceCache';
import { Theatre } from './Theatre';
import { GoogleLink } from './Google';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Activity,
  TriangleAlert,
  BrainCircuit,
  Network,
  Database,
  BookOpen,
  ChartColumn,
  History,
  Plug,
  Settings,
  Bell,
  Search,
  Menu,
  Plus,
  UserRound,
} from 'lucide-react';
import { Brand, Modal, api, Field } from './common';
import Pages from './Pages';
import { setPreference } from './preferences';
import './console.css';
import './workspace.css';
const simulation = {
  severity: 'P1',
  service: 'payments-api',
  description: 'Payment requests return 502 after deployment',
  logs: 'connection acquisition timeout; pool active=20 max=20',
};
const nav = [
  ['', 'Incident Atlas', BookOpen],
  ['overview', 'Overview', Activity],
  ['incidents', 'Incidents', TriangleAlert],
  ['investigations', 'Investigations', BrainCircuit],
  ['services', 'Service map', Network],
  ['memory', 'Memory', Database],
  ['runbooks', 'Runbooks', BookOpen],
  ['analytics', 'Analytics', ChartColumn],
  ['activity', 'Activity', History],
  ['integrations', 'Integrations', Plug],
  ['settings', 'Settings', Settings],
];
export default function Console({ demo }) {
  const [cache] = useState(() => workspaceCache(api));
  useEffect(() => () => cache.clear(), [cache]);
  const draft = useRef({}),
    [queue, setQueue] = useState([]);
  const go = useNavigate(),
    [user, setUser] = useState(),
    [data, setData] = useState(),
    [wid, select] = useState(sessionStorage.workspace),
    [panel, setPanel] = useState(''),
    [notice, say] = useState(''),
    [busy, wait] = useState(false),
    [collapsed, collapse] = useState(false),
    [hits, results] = useState(null),
    [query, search] = useState(''),
    [theme, color] = useState(localStorage.theme || 'system');
  const root = demo ? '/demo' : '/app',
    [page = '', id, ...extra] = useLocation()
      .pathname.replace(/\/+$/, '')
      .split('/')
      .slice(2);
  const space = user?.spaces.find((s) => s.id === wid) || user?.spaces[0];
  const base = demo ? '/demo' : '/w/' + space?.id;
  const statePath =
    base +
    '/state' +
    (!demo && page === 'incidents' && id
      ? '?focus=' + encodeURIComponent(id)
      : '');
  const close = () => {
    setPanel('');
    search('');
  };
  const load = useCallback(async () => {
    if (demo) {
      setUser({
        id: 'demo',
        name: 'Demo responder',
        spaces: [
          { id: 'demo', role: 'owner', name: 'Simulation', memory: true },
        ],
      });
      return;
    }
    try {
      setUser(await api('/me'));
    } catch (e) {
      if (e.status === 401) go('/login', { replace: true });
      else say(e.message);
    }
  }, [demo]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!space) return;
    let active = true;
    function refresh(force = false) {
      cache
        .read(statePath, force)
        .then((v) => {
          if (active) setData(v);
        })
        .catch((e) => {
          if (!active || e.name === 'AbortError') return;
          if ([401, 403].includes(e.status)) {
            cache.clear();
            setData(null);
            go('/login', { replace: true });
          } else say(e.message);
        });
    }
    refresh();
    const focus = () => {
      if (!demo) refresh(true);
    };
    window.addEventListener('focus', focus);
    return () => {
      active = false;
      window.removeEventListener('focus', focus);
    };
  }, [space, statePath, cache, demo]);
  useEffect(() => {
    close();
    say('');
    window.scrollTo(0, 0);
  }, [page, id]);
  useEffect(() => {
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setPanel('Search');
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    results(null);
    if (demo || !space || !query.trim() || panel !== 'Search') return;
    let active = true;
    const handle = setTimeout(
      () =>
        api(
          base + '/incidents?limit=8&term=' + encodeURIComponent(query.trim()),
        )
          .then((v) => {
            if (active) results(v.items);
          })
          .catch((e) => {
            if (active) say(e.message);
          }),
      180,
    );
    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [demo, space, query, panel, base]);
  const switchTo = (value) => {
    cache.clear();
    results(null);
    setData(null);
    setQueue([]);
    draft.current = {};
    sessionStorage.workspace = value;
    select(value);
    close();
    go(root);
  };
  async function act(path, body, after) {
    if (busy) return;
    wait(true);
    say('');
    try {
      const result = await api(
        path.startsWith('!') ? path.slice(1) : base + path,
        body,
      );
      cache.clear();
      if (path === '/incident') setQueue((old) => [result.id, ...old]);
      if (path === '/reset') {
        setQueue([]);
        draft.current = {};
        sessionStorage.removeItem('learning');
      }
      if (path === '/delete-workspace') {
        sessionStorage.removeItem('workspace');
        location.assign('/app');
        return;
      }
      if (path === '!/logout' || path === '!/delete-account') {
        sessionStorage.clear();
        go('/');
        return;
      }
      close();
      if (path.startsWith('!') || path === '/settings') {
        await load();
      } else setData(await cache.read(statePath));
      after?.(result);
      if (!result.token && path !== '/incident') say('Saved');
    } catch (e) {
      if (e.name === 'AbortError') return;
      if (e.status === 401) go('/login');
      else say(e.message);
    } finally {
      wait(false);
    }
  }
  const toast = notice && (
    <div className="toast" role="status">
      {notice}{' '}
      <button aria-label="Dismiss" onClick={() => say('')}>
        ×
      </button>
    </div>
  );
  const deleteAccount = () => {
    const confirm = prompt(
      'Delete your account permanently? Delete owned workspaces first. Type your email to continue.',
    );
    if (confirm) act('!/delete-account', { confirm });
  };
  if (user && !space)
    return (
      <main className="skeleton">
        <h1>No workspaces</h1>
        <button
          onClick={() => {
            const name = prompt('New workspace name');
            if (name) act('!/spaces', { name });
          }}
        >
          Create workspace
        </button>
        <button onClick={deleteAccount}>Delete account</button>
        <button onClick={() => act('!/logout', {})}>Sign out</button>
        {toast}
      </main>
    );
  if (!data || !space)
    return notice ? (
      <div className="skeleton" role="alert">
        {notice} <button onClick={() => location.reload()}>Retry</button>
      </div>
    ) : (
      <WorkspaceSkeleton page={page} />
    );
  const link = (p = '', i) => root + (p ? '/' + p : '') + (i ? '/' + i : '');
  const incidentCount =
    String(data.incident.length) + (data.limited ? '+' : '');
  const detail =
    page === 'incidents' && id
      ? data.incident.find((item) => item.id === id)
      : null;
  const entries = nav.map(([p, t, Icon]) => (
    <Link
      key={p}
      title={t}
      aria-label={t}
      aria-description={
        p === 'incidents' ? incidentCount + ' incidents' : undefined
      }
      aria-current={
        page === p ? 'page' : page === 'lesson' && !p ? 'location' : undefined
      }
      to={link(p)}
      onClick={close}
    >
      <Icon />
      <span>{t}</span>
      {p === 'incidents' && (
        <span
          aria-hidden="true"
          className="navCount"
          data-count={incidentCount}
        />
      )}
    </Link>
  ));
  const missingRecord = demo && id && (
    (page === 'incidents' && !detail) ||
    (page === 'services' && !data.service.some(item => item.id === id)) ||
    (page === 'runbooks' && !data.runbook.some(item => item.id === id))
  );
  const missing =
    missingRecord || extra.length > 0 ||
    (page === 'lesson'
      ? !library.some((x) => x.id === id)
      : !nav.some(([p]) => p === page) ||
        (id && !['services', 'runbooks', 'incidents'].includes(page)));
  const title = missing
    ? 'Page not found'
    : nav.find(([p]) => p === page)?.[1] || 'Walkthrough';
  const links = (
    <>
      <small>Workspace</small>
      {entries.slice(0, 5)}
      <small>Knowledge</small>
      {entries.slice(5, 7)}
      <small>Management</small>
      {entries.slice(7)}
    </>
  );
  const picker = (
    <select
      aria-label="Workspace"
      value={space.id}
      disabled={busy || demo}
      onChange={(e) => switchTo(e.target.value)}
    >
      {user.spaces.map((s) => (
        <option value={s.id} key={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
  const viewer = space.role === 'viewer',
    admin = ['admin', 'owner'].includes(space.role);
  const unread = demo ? [] : data.event.slice(0, 20).filter((e) => !e.read);
  const ctx = {
    cache,
    prefetch: (key) => {
      if (!demo)
        cache
          .read(base + '/state?focus=' + encodeURIComponent(key))
          .catch(() => {});
    },
    draft,
    base,
    user,
    space,
    demo,
    viewer,
    admin,
    act,
    go,
    link,
    data,
    id,
    page,
    busy,
    switchTo,
    setPanel,
    close,
    notice,
    say,
  };
  return (
    <main className={'console ' + theme + (collapsed ? ' compact' : '')}>
      <Theatre ctx={ctx} queue={queue} setQueue={setQueue} />
      <aside>
        <Brand />
        <div className="picker">
          {picker}
          <small>{demo ? 'Synthetic data · Local' : space.role}</small>
        </div>
        <div className="links" role="navigation" aria-label="Workspace pages">
          {links}
        </div>
        <Link to="/" className="home">
          ← Home
        </Link>
        <div className="identity">
          <span>
            {demo
              ? 'Browser demo'
              : data.provider && space.ai
                ? 'AI enabled'
                : 'Local rules'}
          </span>
          <button onClick={() => setPanel('Profile')}>
            <UserRound />
            {user.name}
          </button>
          <small>{space.role}</small>
        </div>
      </aside>
      <div className="body">
        <div className="top">
          <button
            aria-label="Navigation"
            onClick={() =>
              matchMedia('(max-width:900px)').matches
                ? setPanel('Navigation')
                : collapse(!collapsed)
            }
          >
            <Menu />
          </button>
          <div className="miniSpace">{picker}</div>
          <div className="crumb">
            <Link to="/">Home</Link> /{' '}
            {detail ? (
              <>
                <Link to={link('incidents')}>Incidents</Link> / {detail.id}
              </>
            ) : (
              title
            )}
          </div>{' '}
          <button
            className="search"
            aria-label="Search incidents and services ⌘ K"
            aria-keyshortcuts="Control+k Meta+k"
            onClick={() => setPanel('Search')}
          >
            <Search />
            <span>Search incidents and services ⌘ K</span>
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel('Notifications')}
          >
            <Bell />
            {unread.length > 0 && <small>{unread.length}</small>}
          </button>
          <button aria-label="Profile" onClick={() => setPanel('Profile')}>
            <UserRound />
          </button>
        </div>
        {demo && (
          <div className="demo row">
            <strong>Demo · Synthetic data · Simulated AI</strong>
            <button
              disabled={busy}
              onClick={() =>
                act('/incident', {
                  id: 'SIM-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
                  ...simulation,
                  simulatedPool: true,
                })
              }
            >
              Simulate incident
            </button>
            <button
              disabled={busy}
              aria-label="Customize simulation"
              onClick={() => setPanel('Customize simulation')}
            >
              Customize
            </button>
            <button
              disabled={busy}
              onClick={() => act('/reset', {}, () => go(root))}
            >
              Reset demo
            </button>
          </div>
        )}
        <div className="content enter" key={base + page + id}>
          {missing ? (
            <section className="box absent">
              <small>404</small>
              <h1>{missingRecord ? "Record not found" : "Page not found"}</h1>
              <p>{missingRecord ? "This record is not in the current simulation. Check the ID or choose another record." : "Check the link or return to your workspace."}</p>
              <Link to={missingRecord ? link(page) : root} className="btn primary">
                {missingRecord ? "Back to "+nav.find(([p])=>p===page)[1] : "Back to Incident Atlas"}
              </Link>
            </section>
          ) : (
            <>
              {' '}
              {page !== 'lesson' && (
                <>
                  <div className="row title">
                    <div>
                      {detail && (
                        <Link className="incidentParent" to={link('incidents')}>
                          Back to incidents
                        </Link>
                      )}
                      <h1>
                        {detail
                          ? detail.title || detail.description
                          : page === 'overview'
                            ? 'Team incident intelligence'
                            : title}
                      </h1>
                      {page === 'overview' && (
                        <p>
                          Investigate, resolve and learn from operational
                          incidents.
                        </p>
                      )}
                    </div>
                    {!viewer && (
                      <button
                        className={
                          !detail && ['overview', 'incidents'].includes(page)
                            ? 'primary'
                            : 'newIncident'
                        }
                        onClick={() => setPanel('New incident')}
                      >
                        <Plus />
                        New incident
                      </button>
                    )}
                  </div>
                </>
              )}
              <Pages {...ctx} panel={panel} simulation={simulation} />
            </>
          )}
        </div>
      </div>
      {['Profile', 'Search', 'Notifications', 'Navigation'].includes(panel) && (
        <Modal title={panel} close={close}>
          {panel === 'Navigation' && <div className="links">{links}</div>}
          {panel === 'Search' && (
            <div className="stack">
              <input
                aria-label="Search workspace"
                maxLength={160}
                onKeyDown={(e) => {
                  if (e.key === 'Enter')
                    e.currentTarget.parentElement.querySelector('a')?.click();
                }}
                autoFocus
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Go to a page, incident, service or runbook"
              />
              {[
                ...nav.map(([p, t]) => [t, link(p)]),
                ...(hits ?? data.incident).map((i) => [
                  i.id + ' ' + i.description,
                  link('incidents', i.id),
                  !!hits,
                ]),
                ...['service', 'runbook'].flatMap((k) =>
                  data[k].map((i) => [i.name, link(k + 's', i.id)]),
                ),
              ]
                .filter(
                  ([t, , match]) =>
                    match || t.toLowerCase().includes(query.toLowerCase()),
                )
                .slice(0, 20)
                .map(([t, l]) => (
                  <Link key={l} to={l} onClick={close}>
                    {t}
                  </Link>
                ))}
            </div>
          )}
          {panel === 'Notifications' && (
            <div className="stack">
              {unread.length > 0 && (
                <button
                  onClick={() => act('/read', { ids: unread.map((e) => e.id) })}
                >
                  Mark visible notifications read
                </button>
              )}
              {data.event.length
                ? data.event.slice(0, 20).map((e) => (
                    <Link
                      key={e.id}
                      onClick={close}
                      to={
                        e.incidentId
                          ? link('incidents', e.incidentId)
                          : link('activity')
                      }
                    >
                      {!demo && !e.read && <strong>New · </strong>}
                      {e.action} {e.incidentId} ·{' '}
                      {new Date(e.created).toLocaleString()}
                    </Link>
                  ))
                : 'No notifications yet.'}
            </div>
          )}
          {panel === 'Profile' && (
            <div className="stack">
              <strong>
                {user.name} · {user.email}
              </strong>
              <label>
                Theme
                <select
                  value={theme}
                  onChange={(e) => {
                    const v = e.target.value;
                    color((localStorage.theme = v));
                    document.documentElement.dataset.theme =
                      v === 'system'
                        ? matchMedia('(prefers-color-scheme: light)').matches
                          ? 'light'
                          : 'dark'
                        : v;
                  }}
                >
                  <option>system</option>
                  <option>dark</option>
                  <option>light</option>
                </select>
              </label>
              <label>
                <span>
                  <input
                    type="checkbox"
                    defaultChecked={localStorage.motion === 'reduce'}
                    onChange={(e) =>
                      setPreference(
                        'motion',
                        e.target.checked ? 'reduce' : 'auto',
                      )
                    }
                  />{' '}
                  Reduce motion
                </span>
              </label>
              {!demo && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act(
                        '!/account',
                        Object.fromEntries(new FormData(e.target)),
                      );
                    }}
                  >
                    <Field
                      label="Display name"
                      required
                      name="name"
                      defaultValue={user.name}
                    />
                    <label>
                      <span>
                        <input type="checkbox" name="revoke" /> Revoke other
                        sessions
                      </span>
                    </label>
                    <button>Update account</button>
                  </form>
                  <GoogleLink user={user} />
                  <details>
                    <summary>Data and privacy</summary>
                    <div className="stack">
                      {space.role === 'owner' && (
                        <>
                          <a href={'/api' + base + '/export'} download>
                            Download workspace JSON
                          </a>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  'Clear raw logs from incidents resolved over 30 days ago? Investigation history stays intact.',
                                )
                              )
                                act('/purge-logs', { days: 30 });
                            }}
                          >
                            Clear old logs
                          </button>
                          <button
                            onClick={() => {
                              const confirm = prompt(
                                'Permanently delete this workspace and all history for everyone? Type ' +
                                  space.name +
                                  ' to confirm.',
                              );
                              if (confirm)
                                act('/delete-workspace', { confirm });
                            }}
                          >
                            Delete workspace
                          </button>
                        </>
                      )}
                      <button onClick={deleteAccount}>Delete account</button>
                    </div>
                  </details>
                  <button onClick={() => act('!/logout', {})}>Sign out</button>
                </>
              )}
            </div>
          )}
          {notice && <p role="status">{notice}</p>}
        </Modal>
      )}
      {!panel && toast}
      {busy && <div className="toast">Working…</div>}
    </main>
  );
}
