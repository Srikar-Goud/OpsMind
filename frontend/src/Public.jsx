import { startGoogle } from './Google';
import { Verification } from './Verification';
import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Play,
  Eye,
  EyeOff,
  Activity,
  Layers,
  Network,
  Search,
  CheckCircle,
  Menu,
} from 'lucide-react';
import { api, Brand, Field } from './common';
const scenes = [
  [
    'Steady traffic',
    'Checkout requests flow through the gateway to the payments API.',
    '200 OK',
    'Normal',
  ],
  [
    'Gateway failure',
    'A release is followed by intermittent payment failures.',
    '502',
    'Open',
  ],
  [
    'A pattern emerges',
    'Errors rise as active connections reach the pool limit.',
    '20 / 20',
    'Acknowledged',
  ],
  [
    'Start an investigation',
    'A responder compares the release and timeout signals.',
    'Timeout',
    'Investigating',
  ],
  [
    'Retrieve history',
    'A resolved payments incident contains the same acquisition timeout.',
    'INC-001',
    'Evidence',
  ],
  [
    'Test the hypothesis',
    'Pool exhaustion is plausible. Check current saturation before changing limits.',
    '1 source',
    'Review',
  ],
  [
    'A human decides',
    'The responder verifies capacity and manually approves a pool adjustment.',
    'Approved',
    'Mitigated',
  ],
  [
    'Learn from the fix',
    'After monitoring recovery, the responder records the outcome for future investigations.',
    '200 OK',
    'Resolved',
  ],
];
function Waves() {
  return (
    <svg
      className="waves"
      viewBox="0 0 1440 550"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tone">
          <stop stopColor="#6341ff" />
          <stop offset=".24" stopColor="#ac98ff" />
          <stop offset=".52" stopColor="#5245e2" />
          <stop offset=".81" stopColor="#528fff" />
          <stop offset="1" stopColor="#3ee6ff" />
        </linearGradient>
      </defs>
      {Array.from({ length: 49 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="url(#tone)"
          opacity={0.24 + 0.38 * Math.sin((i / 49) * Math.PI)}
          strokeWidth={i % 12 === 0 ? 1.7 : 0.74}
          d={
            'M-30 ' +
            (115 + i * 5) +
            ' C240 ' +
            (505 - i * 8) +
            ' 255 ' +
            (20 + i * 9) +
            ' 534 ' +
            (349 + i * 2) +
            ' S872 ' +
            (380 - i * 3) +
            ' 1050 ' +
            (303 - i * 2) +
            ' S1260 ' +
            (10 + i * 10) +
            ' 1480 ' +
            (230 - i * 3)
          }
        />
      ))}
      <path
        className="pulse"
        d="M0 320 H410 L460 314 490 332 519 280 544 390 567 242 600 320 H855 L896 300 925 340 963 280 980 320 H1440"
        stroke="url(#tone)"
        fill="none"
        strokeWidth="2"
      />
    </svg>
  );
}
function Preview({ step = 4 }) {
  const [title, body, metric, status] = scenes[step];
  return (
    <div className="preview">
      <div className="row bar">
        <span>
          <Activity /> Incident workspace
        </span>
        <small>SIMULATION · INC-042</small>
      </div>
      <div className="previewBody">
        <div>
          <small>PAYMENTS / GATEWAY</small>
          <h2 className="subtitle">
            Payment gateway{' '}
            {step === 0 ? 'healthy' : step === 7 ? 'recovered' : 'failure'}
          </h2>
          <span className="tag">{status}</span>{' '}
          <span className="mono">{metric}</span>
          <svg
            key={step}
            className="chart"
            viewBox="0 0 480 112"
            role="img"
            aria-label="Simulated gateway errors"
          >
            <defs>
              <linearGradient id="fill" x2="0" y2="1">
                <stop stopColor="#8172ff" stopOpacity=".48" />
                <stop offset="1" stopColor="#8172ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[20, 50, 80, 110].map((y) => (
              <path key={y} d={'M0 ' + y + 'h480'} stroke="#28344d" />
            ))}
            <path
              stroke="#a598ff"
              fill="url(#fill)"
              strokeWidth="2"
              d={
                'M0 98 ' +
                Array.from(
                  { length: 81 },
                  (_, i) =>
                    'L' +
                    i * 6 +
                    ' ' +
                    (95 -
                      8 * Math.sin(i * 4) ** 2 -
                      (step && i > 32 && !(step === 7 && i > 60)
                        ? 42 + 35 * Math.sin(i * 0.82) ** 2
                        : 0)),
                ).join(' ') +
                ' V112 H0'
              }
            />
          </svg>
        </div>
        <div key={title} className="enter">
          <small>
            <Layers /> INVESTIGATION TRACE
          </small>
          <h2 className="subtitle">{title}</h2>
          <p>{body}</p>
          <Link to="/demo">
            Open simulation <ArrowRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
const features = [
  [
    Search,
    'Explain each suggestion',
    'Compare investigation runs and open the original evidence behind a hypothesis.',
    'investigations',
  ],
  [
    Network,
    'Follow dependencies',
    'Explore service relationships and find incidents affecting a dependency.',
    'services',
  ],
  [
    CheckCircle,
    'Keep people in control',
    'Work through a runbook, record a decision and replay the incident with your team.',
    'runbooks',
  ],
];
const preview = import.meta.env.VITE_DEMO_ONLY === 'true';
export function Home() {
  const [step, set] = useState(0),
    [menu, toggle] = useState(false),
    story = useRef(),
    [manual, manualSet] = useState(false);
  useEffect(() => {
    let cancel = false,
      context;
    if (
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      localStorage.motion === 'reduce'
    ) {
      manualSet(true);
      return;
    }
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancel) return;
        gsap.registerPlugin(ScrollTrigger);
        context = gsap.context(() => {
          ScrollTrigger.create({
            trigger: story.current,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: (s) => set(Math.min(7, Math.floor(s.progress * 8))),
          });
        });
      })
      .catch(() => manualSet(true));
    return () => {
      cancel = true;
      context?.revert();
    };
  }, []);
  return (
    <main className="public">
      <header>
        <Brand />
        <nav className={menu ? 'open' : ''} onClick={() => toggle(false)}>
          <a href="#story">How it works</a>
          <a href="#product">Product</a>
          <a href="#security">Security</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div>
          {!preview && <Link to="/login">Sign in</Link>}
          <Link className="btn primary" to={preview ? '/demo' : '/register'}>
            {preview ? 'Explore demo' : 'Get started'} <ArrowRight />
          </Link>
          <button
            aria-label="Menu"
            className="mobile"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
        </div>
      </header>
      <section
        className="hero"
        onPointerMove={(e) => {
          if (
            e.pointerType === 'mouse' &&
            !document.documentElement.classList.contains('reduce') &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            e.currentTarget.style.setProperty(
              '--shift',
              (e.clientX / innerWidth - 0.5) * 22 + 'px',
            );
        }}
      >
        <Waves />
        <div className="enter">
          <small>
            <Activity /> INCIDENT INTELLIGENCE
          </small>
          <h1>
            Clarity in the <em>chaos.</em>
          </h1>
          <p>Investigate faster. Understand deeper. Resolve with confidence.</p>
          <div className="actions">
            {preview ? (
              <a className="btn primary" href="#story">
                See how it works <ArrowRight />
              </a>
            ) : (
              <Link className="btn primary" to="/register">
                Get started <ArrowRight />
              </Link>
            )}
            <Link className="btn" to="/demo">
              <Play /> Interactive demo
            </Link>
          </div>
        </div>
        <Preview />
      </section>
      <section
        className={'story ' + (manual ? 'manual' : '')}
        id="story"
        ref={story}
      >
        <div>
          <small>HOW IT WORKS / SIMULATED INCIDENT</small>
          <h2>From first signal to resolution.</h2>
          <Preview step={step} />
          <div className="steps">
            {scenes.map(([t], i) => (
              <button
                key={t}
                aria-label={'0' + (i + 1) + ' ' + t}
                className={step === i ? 'active' : ''}
                onClick={() => {
                  set(i);
                  if (!manual)
                    window.scrollTo(
                      0,
                      story.current.offsetTop +
                        ((i + 0.5) / 8) *
                          (story.current.offsetHeight - innerHeight),
                    );
                }}
              >
                0{i + 1}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="product" className="wrap">
        <small>PRODUCT / USE CASES</small>
        <h2>Built for the on-call shift.</h2>
        <div className="three">
          {features.map(([Icon, t, d, path]) => (
            <Link className="box" key={t} to={'/demo/' + path}>
              <Icon />
              <h2 className="subtitle">{t}</h2>
              <p>{d}</p>Try it <ArrowRight />
            </Link>
          ))}
        </div>
      </section>
      <section id="security" className="wrap">
        <small>SECURITY / ARCHITECTURE</small>
        <h2>Trace the reasoning.</h2>
        <p>
          A React client sends requests to a same-origin Express API. The server
          verifies your session and workspace membership before retrieving
          records from PostgreSQL. Recommendations link to saved evidence. Only
          a person can change incident status.
        </p>
      </section>
      <section id="faq" className="wrap">
        <small>FAQ</small>
        <h2>Before your first incident</h2>
        {[
          [
            'Does OpsMind run commands?',
            'No. Each recommendation is advisory. Verify it before acting.',
          ],
          [
            'Where does history come from?',
            'Resolved incidents in the current workspace. The demo uses isolated synthetic records.',
          ],
          [
            'Is a model required?',
            'No. Local rules can suggest checks without a provider. External reasoning requires explicit configuration.',
          ],
        ].map(([a, b]) => (
          <details key={a}>
            <summary>{a}</summary>
            <p>{b}</p>
          </details>
        ))}
        <Link className="primary btn" to={preview ? '/demo' : '/register'}>
          {preview ? 'Try the synthetic workspace' : 'Create your workspace'}{' '}
          <ArrowRight />
        </Link>
      </section>
      <footer>
        <Brand />
        <Link to="/demo">Demo</Link>
        {!preview && <Link to="/login">Sign in</Link>}
        <a href="#security">Security</a>
        <a href="#faq">FAQ</a>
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
  const [google, enable] = useState(false);
  useEffect(() => {
    if (preview) return;
    api('/config')
      .then((config) => enable(config.google === true))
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
      <aside>
        <Waves />
        <h2>
          Every incident
          <br />
          teaches the next.
        </h2>
      </aside>
    </main>
  );
}
