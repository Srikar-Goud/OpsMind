import { startGoogle } from './Google';
import { Verification } from './Verification';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { api, Brand, Field } from './common';
import Infrastructure from './Infrastructure';
import './access.css';
const preview = import.meta.env.VITE_DEMO_ONLY === 'true';
export function Missing() {
  return (
    <main className="missing">
      <Brand />
      <section>
        <small>404 / Page not found</small>
        <h1>There’s nothing at this address.</h1>
        <p>Check the link or start again from the homepage.</p>
        <Link className="btn primary" to="/">
          Go to home
        </Link>{' '}
        <Link className="btn" to="/demo">
          Open the demo
        </Link>
      </section>
    </main>
  );
}
function AccessNav() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);
  return (
    <div className="accessNav">
      <Brand />
      <Link to="/demo">Explore demo ↗</Link>
    </div>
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
      <main className="access authScene">
        <section>
          <Brand />
          <div className="unavailable">
            <small>Browser preview</small>
            <h1>{signup ? 'Registration is unavailable in this preview.' : 'Sign-in is not configured for this preview.'}</h1>
            <p>
              Explore a synthetic workspace in this tab. You won’t need an
              account or send data to an AI provider.
            </p>
            <Link className="btn primary" to="/demo">
              Open the live demo
            </Link>{' '}
            <Link className="btn" to="/">
              Back to home
            </Link>
          </div>
        </section>
        <Infrastructure />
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
    <main className="access authScene">
      <section>
        <AccessNav />
        <form
          key={String(signup)}
          className={signup ? 'enroll' : 'signin'}
          onSubmit={submit}
        >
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
          {!signup && canRecover && <Link to="/recover">Forgot password?</Link>}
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
      <Infrastructure />
    </main>
  );
}
export function Recovery() {
  const [code] = useState(() => location.hash.slice(1));
  const [message, set] = useState(''),
    [done, finish] = useState(false);
  useEffect(() => {
    if (location.hash) history.replaceState(history.state, '', '/recover');
  }, []);
  async function submit(e) {
    e.preventDefault();
    try {
      if (preview) return;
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
    <main className="access authScene">
      <section>
        <AccessNav />
        <form className="recover" onSubmit={submit}>
          <small>Workspace access</small>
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
      <Infrastructure />
    </main>
  );
}
