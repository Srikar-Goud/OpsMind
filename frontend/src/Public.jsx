import { startGoogle } from './Google';
import { Verification } from './Verification';
import { useEffect, useState, useRef, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { api, Brand, Field } from './common';
import { Diagram, Preview, Player, reduced } from './atlas/Scene';
import { Tile, Assistant } from './atlas/Atlas';
import { library } from '../../shared/library.js';
const Code = lazy(() => import('./atlas/Code'));
const preview = import.meta.env.VITE_DEMO_ONLY === 'true';
const beats = [
  [
    'Observe',
    'Follow a payment request.',
    'The API checks out a connection for each query. Watch the last free slot disappear.',
  ],
  [
    'Recall',
    'Trace the 502 upstream.',
    'A checkout times out. A previous report on payments-api mentions the same error.',
  ],
  [
    'Reflect',
    'Separate evidence from guesses.',
    'The log shows 20 active connections out of 20. A restart failed to fix this in the earlier case.',
  ],
  [
    'Reason',
    'Check the budget first.',
    'Look for leaks and slow transactions. Count every replica and leave capacity for maintenance.',
  ],
  [
    'Learn',
    'Keep the verified fix.',
    'In this exercise, a responder verified capacity and raised the pool to 50. Save the outcome for the next investigation.',
  ],
];
export function Home() {
  const [time, seek] = useState(0),
    [light, theme] = useState(
      document.documentElement.dataset.theme === 'light',
    );
  const story = useRef();
  useEffect(() => {
    if (reduced()) {
      seek(7);
      return;
    }
    let id;
    function scroll() {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(() => {
        const rect = story.current?.getBoundingClientRect();
        if (rect)
          seek(
            Math.min(
              12.99,
              Math.max(0, (-rect.top / (rect.height - innerHeight)) * 13),
            ),
          );
      });
    }
    scroll();
    window.addEventListener('scroll', scroll);
    return () => {
      window.removeEventListener('scroll', scroll);
      cancelAnimationFrame(id);
    };
  }, []);
  const step = [0, 3.4, 5.7, 7.7, 9.6].filter((t) => t <= time).length - 1;
  const c = library[0];
  return (
    <main className="publication">
      <header>
        <Brand />
        <nav>
          <a href="#story">Workflow</a>
          <a href="#atlas">Incident Atlas</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div>
          <button
            aria-label="Switch theme"
            onClick={() => {
              localStorage.theme = document.documentElement.dataset.theme =
                light ? 'dark' : 'light';
              theme(!light);
            }}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          {!preview && <Link to="/login">Sign in</Link>}
          <Link className="btn primary" to="/demo">
            Try live demo <ArrowRight />
          </Link>
        </div>
      </header>
      <div className="cover">
        <div className="eyebrow">
          <span /> INCIDENT INTELLIGENCE &nbsp; / &nbsp; FIELD GUIDE 01
        </div>
        <h1>
          Make every production failure <em>useful the next time.</em>
        </h1>
        <p>
          See how systems fail. Investigate with evidence.
          <br />
          Turn verified fixes into shared operational memory.
        </p>
        <Link className="lead" to="/demo/lesson/pool">
          <div className="line">
            <small>01 / PAYMENTS-API</small>
            <strong>Payment requests return 502</strong>
            <small>PLAY WALKTHROUGH ↗</small>
          </div>
          <Preview compact={false} />
          <small>Illustrative replay · Synthetic incident</small>
        </Link>
      </div>
      <div ref={story} className="scrollStory" id="story">
        <div>
          <div>
            <small>
              0{step + 1} / 05 &nbsp; — &nbsp; {beats[step][0]}
            </small>
            <h2>{beats[step][1]}</h2>
            <p>{beats[step][2]}</p>
            <div className="segments">
              {beats.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={step === i}
                  onClick={() => {
                    const t = [1, 4, 6, 8, 11][i];
                    if (reduced()) seek(t);
                    else
                      window.scrollTo({
                        top:
                          scrollY +
                          story.current.getBoundingClientRect().top +
                          ((story.current.offsetHeight - innerHeight) * t) / 13,
                        behavior: 'smooth',
                      });
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <Diagram t={time} />
        </div>
      </div>
      <section id="atlas">
        <small>INCIDENT ATLAS / 24 WALKTHROUGHS</small>
        <h2>Learn the failure modes.</h2>
        <div className="shelf">
          {[1, 2, 7].map((i) => (
            <Tile key={i} c={library[i]} to={'/demo/lesson/' + library[i].id} />
          ))}
        </div>
        <Link className="btn primary" to="/demo">
          Interactive demo
        </Link>
      </section>
      <section>
        <small>CASE STUDY / SYNTHETIC</small>
        <h2>Inspect the evidence.</h2>
        <div className="spread">
          <Player c={c} />
          <Assistant c={c} />
        </div>
        <div className="spread">
          <Suspense fallback={<div className="bones" />}>
            <Code c={c} />
          </Suspense>
          <div>
            <h3>Operational memory</h3>
            <p>
              Workspace AI can suggest a cause and cite a prior resolution.
              Inspect the matched signals, challenge the hypothesis and record
              what actually worked. Only people authorize changes.
            </p>
            <small>INC-001 · DEMO MEMORY</small>
            <blockquote>
              Restarting pods did not help. Check connection headroom before
              changing the pool.
            </blockquote>
          </div>
        </div>
      </section>
      <section id="faq">
        <h2>Security & privacy</h2>
        {[
          [
            'Who sees my reports?',
            'Workspace membership controls access. Atlas lessons use synthetic data. External Hindsight banks are disabled.',
          ],
          [
            'Does the demo use AI credits?',
            'No. The simulation runs in your tab with local rules. Use only synthetic inputs.',
          ],
          [
            'Can OpsMind deploy a fix?',
            'No. Suggestions are advisory. Engineers verify changes and record outcomes.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer>
        <Brand />
        <Link to="/demo">Try live demo ↗</Link>
      </footer>
    </main>
  );
}
export function Access({ signup = false }) {
  const [show, toggle] = useState(false),
    [pw, password] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    go = useNavigate();
  const [verified, ready] = useState(false),
    [attempt, retry] = useState(0);
  const [canRecover, configure] = useState(false);
  const [google, enable] = useState(false);
  useEffect(() => {
    if (preview) return;
    api('/config')
      .then((config) => {
        enable(config.google === true);
        configure(config.recovery === true);
      })
      .catch(() => enable(false));
    const result = new URLSearchParams(location.search).get('google');
    if (result === 'failed')
      fail(
        'Google sign-in could not be verified. Try again or sign in with your password.',
      );
    if (result === 'unlinked')
      fail(
        'To link Google, sign in with your password and open Profile. New here? Create an account with Google.',
      );
  }, []);
  async function googleStart(e) {
    wait(true);
    try {
      const challenge = new FormData(e.currentTarget.form).get(
        'cf-turnstile-response',
      );
      await startGoogle(signup ? 'register' : 'login', {
        'cf-turnstile-response': challenge,
      });
    } catch (e) {
      fail(e.message);
      wait(false);
      ready(false);
      retry((v) => v + 1);
    }
  }
  if (preview)
    return (
      <main className="skeleton">
        Sign-in is not configured for this preview.
        <Link to="/demo">Explore the synthetic preview</Link>
      </main>
    );
  async function submit(e) {
    e.preventDefault();
    wait(true);
    try {
      await api(
        signup ? '/register' : '/login',
        Object.fromEntries(new FormData(e.target)),
      );
      go('/app', { replace: true });
    } catch (e) {
      fail(e.message);
      ready(false);
      retry((v) => v + 1);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="access">
      <section>
        <Brand />
        <form key={String(signup)} className="enter" onSubmit={submit}>
          <Link to="/demo">Explore demo ↗</Link>
          <small>{signup ? 'NEW WORKSPACE' : 'WORKSPACE ACCESS'}</small>
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          {signup && (
            <>
              <Field label="Name" name="name" required minLength={2} />
              <Field
                label="Workspace"
                name="workspace"
                required
                minLength={2}
              />
            </>
          )}
          <Field
            label="Email"
            type="email"
            name="email"
            required
            autoComplete="username"
          />
          <div className="password">
            <Field
              label="Password"
              name="password"
              required
              minLength={12}
              maxLength={128}
              type={show ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'current-password'}
              onChange={(e) => password(e.target.value)}
            />
            <button
              type="button"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {signup && (
            <p>
              {pw.length < 12
                ? 'At least 12 characters'
                : pw.length < 16
                  ? 'Good length · add more for strength'
                  : 'Long passphrase · use a unique password'}
            </p>
          )}
          {signup && <Verification key={attempt} ready={ready} />}
          {google && (
            <button
              type="button"
              onClick={googleStart}
              disabled={busy || (signup && !verified)}
            >
              {signup ? 'Sign up with Google' : 'Sign in with Google'}
            </button>
          )}
          {!signup && canRecover && <Link to="/recover">Forgot password?</Link>}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy || (signup && !verified)}>
            {busy ? 'Please wait…' : signup ? 'Create workspace' : 'Sign in'}
          </button>
          <Link
            to={signup ? '/login' : '/register'}
            onClick={() => {
              fail('');
              password('');
              toggle(false);
            }}
          >
            {signup ? 'Already registered? Sign in' : 'Create an account'}
          </Link>
        </form>
      </section>
      <aside
        onPointerMove={(e) => {
          if (!reduced())
            e.currentTarget.style.setProperty(
              '--drift',
              (e.clientX / innerWidth - 0.75) * 30 + 'px',
            );
        }}
      >
        <Preview compact={false} />
        <h2>
          Every incident
          <br />
          teaches the next.
        </h2>
      </aside>
    </main>
  );
}
export function Recovery() {
  const [code] = useState(() => location.hash.slice(1));
  const [message, set] = useState(''),
    [done, finish] = useState(false);
  useEffect(() => {
    history.replaceState(null, '', '/recover');
  }, []);
  async function submit(e) {
    e.preventDefault();
    try {
      const values = Object.fromEntries(new FormData(e.target));
      await api(
        '/recovery/' + (code ? 'confirm' : 'request'),
        code ? { ...values, code } : values,
      );
      finish(true);
      set(
        code
          ? 'Password updated. Sign in again.'
          : 'If your account supports password recovery, check your email.',
      );
    } catch (e) {
      set(e.message);
    }
  }
  return (
    <main className="access">
      <section>
        <Brand />
        <form onSubmit={submit}>
          <h1>Password recovery</h1>
          {preview ? (
            <p>Recovery is unavailable in the demo.</p>
          ) : (
            !done && (
              <>
                {code ? (
                  <Field
                    label="New password"
                    name="password"
                    type="password"
                    required
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                  />
                ) : (
                  <Field label="Email" type="email" name="email" required />
                )}
                <button className="primary">
                  {code ? 'Reset password' : 'Request recovery link'}
                </button>
              </>
            )
          )}
          <p role="status">{message}</p>
          <Link to="/login">Back to sign in</Link>
        </form>
      </section>
    </main>
  );
}
