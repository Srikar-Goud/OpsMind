import { useState, useEffect, useCallback } from 'react';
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
import './console.css';
const nav = [
  ['', 'Overview', Activity],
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
  const go = useNavigate(),
    [user, setUser] = useState(),
    [data, setData] = useState(),
    [wid, select] = useState(sessionStorage.workspace),
    [panel, setPanel] = useState(''),
    [notice, say] = useState(''),
    [busy, wait] = useState(false),
    [collapsed, collapse] = useState(false),
    [query, search] = useState(''),
    [theme, color] = useState(localStorage.theme || 'dark');
  const root = demo ? '/demo' : '/app',
    [page = '', id] = useLocation().pathname.split('/').slice(2);
  const space = user?.spaces.find((s) => s.id === wid) || user?.spaces[0];
  const base = demo ? '/demo' : '/w/' + space?.id;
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
  }, [demo, go]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!space) return;
    let active = true;
    setData(null);
    api(base + '/state')
      .then((v) => {
        if (active) setData(v);
      })
      .catch((e) => say(e.message));
    return () => {
      active = false;
    };
  }, [space, base]);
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
  const switchTo = (value) => {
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
      if (path === '!/logout') {
        sessionStorage.clear();
        go('/');
        return;
      }
      close();
      if (path.startsWith('!') || path === '/settings') {
        await load();
      } else setData(await api(base + '/state'));
      after?.(result);
      if (!result.token) say('Saved');
    } catch (e) {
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
  if (!data || !space)
    return <div className="skeleton">{notice || 'Loading workspace…'}</div>;
  const link = (p = '', i) => root + (p ? '/' + p : '') + (i ? '/' + i : '');
  const links = nav.map(([p, t, Icon]) => (
    <Link
      key={p}
      title={t}
      aria-label={t}
      aria-current={page === p ? 'page' : undefined}
      to={link(p)}
      onClick={close}
    >
      <Icon />
      <span>{t}</span>
    </Link>
  ));
  const viewer = space.role === 'viewer',
    admin = ['admin', 'owner'].includes(space.role);
  const ctx = {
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
      <aside>
        <Brand />
        <div className="links">{links}</div>
        <Link to="/" className="home">
          ← Home
        </Link>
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
          <button
            className="search"
            aria-label="Search ⌘ K"
            onClick={() => setPanel('Search')}
          >
            <Search />
            <span>Search ⌘ K</span>
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel('Notifications')}
          >
            <Bell />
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
              onClick={() => act('/reset', {}, () => go(root))}
            >
              Reset demo
            </button>
          </div>
        )}
        <div className="content enter" key={base + page + id}>
          <small>
            <Link to={root}>{space.name}</Link> / {space.role}
          </small>
          <div className="row title">
            <h1>{nav.find(([p]) => p === page)?.[1] || 'Overview'}</h1>
            {!viewer && (
              <button
                className="primary"
                onClick={() => setPanel('New incident')}
              >
                <Plus />
                New incident
              </button>
            )}
          </div>
          <Pages {...ctx} panel={panel} />
        </div>
      </div>
      {['Profile', 'Search', 'Notifications', 'Navigation'].includes(panel) && (
        <Modal title={panel} close={close}>
          {panel === 'Navigation' && <div className="links">{links}</div>}
          {panel === 'Search' && (
            <div className="stack">
              <input
                aria-label="Search workspace"
                autoFocus
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Go to a page, incident, service or runbook"
              />
              {[
                ...nav.map(([p, t]) => [t, link(p)]),
                ...data.incident.map((i) => [
                  i.id + ' ' + i.description,
                  link('incidents', i.id),
                ]),
                ...['service', 'runbook'].flatMap((k) =>
                  data[k].map((i) => [i.name, link(k + 's', i.id)]),
                ),
              ]
                .filter(([t]) => t.toLowerCase().includes(query.toLowerCase()))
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
                  onChange={(e) => color((localStorage.theme = e.target.value))}
                >
                  <option>dark</option>
                  <option>light</option>
                </select>
              </label>
              <label>
                <span>
                  <input
                    type="checkbox"
                    defaultChecked={localStorage.motion === 'reduce'}
                    onChange={(e) => {
                      localStorage.motion = e.target.checked
                        ? 'reduce'
                        : 'auto';
                      document.documentElement.classList.toggle(
                        'reduce',
                        e.target.checked,
                      );
                    }}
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
