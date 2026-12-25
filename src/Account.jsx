import React, { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk } from '@clerk/react';
import { gsap } from 'gsap';
import { Logo, Button, reduced } from './ui';
import Visual from './Visual';
import Workspace from './Workspace';
const SPLINE_URL = '';
const Spline = SPLINE_URL
  ? lazy(() => import('@splinetool/react-spline'))
  : null;
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
function Screen({ children }) {
  return (
    <main className="account">
      <div className="art">
        <Logo />
        {SPLINE_URL && !reduced() ? (
          <Suspense fallback={null}>
            <Spline scene={SPLINE_URL} />
          </Suspense>
        ) : (
          <Visual mode="orb" />
        )}
      </div>
      <div className="formSide">{children}</div>
    </main>
  );
}
function Session() {
  const { isLoaded, isSignedIn, getToken } = useAuth(),
    { signOut } = useClerk();
  const [signup, set] = useState(false),
    [entered, enter] = useState(false),
    form = useRef();
  useEffect(() => {
    if (!isSignedIn) {
      enter(false);
      return;
    }
    if (reduced()) {
      enter(true);
      return;
    }
    const tween = gsap.to('.art>div', {
      x: () => 38 - document.querySelector('.art').clientWidth / 2,
      y: () => 39 - document.querySelector('.art').clientHeight / 2,
      scale: 0.055,
      duration: 0.46,
      ease: 'power3.inOut',
      onComplete: () => enter(true),
    });
    return () => tween.kill();
  }, [isSignedIn]);
  useEffect(() => {
    const el = form.current;
    if (!el || reduced()) return;
    const observer = new MutationObserver(() => {
      if (el.querySelector('[role=alert],.cl-formFieldErrorText'))
        gsap.fromTo(
          el,
          { x: -5 },
          {
            x: 0,
            repeat: 3,
            yoyo: true,
            duration: 0.065,
            overwrite: true,
            onComplete: () => gsap.set(el, { x: 0 }),
          },
        );
    });
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [isLoaded, isSignedIn, signup]);
  if (isSignedIn && entered)
    return (
      <Workspace
        getToken={getToken}
        exit={() => signOut({ redirectUrl: location.origin })}
      />
    );
  const Form = signup ? SignUp : SignIn;
  return (
    <Screen>
      {!isLoaded || isSignedIn ? (
        <div className="skeleton">Opening workspace…</div>
      ) : (
        <div key={String(signup)} ref={form} className="stack enter">
          <Form
            routing="virtual"
            forceRedirectUrl={location.origin + '/#app'}
            appearance={{ elements: { footer: 'hidden' } }}
          />
          <button onClick={() => set(!signup)}>
            {signup ? 'Already registered? Sign in' : 'Create an account'}
          </button>
        </div>
      )}
    </Screen>
  );
}
export default function Account() {
  return key ? (
    <ClerkProvider
      publishableKey={key}
      appearance={{
        variables: {
          colorPrimary: '#8B7CFF',
          colorBackground: '#141621',
          colorText: '#ffffff',
          colorInputBackground: '#090b13',
          colorInputText: '#fff',
          fontFamily: 'Manrope Variable',
          borderRadius: '12px',
        },
      }}
    >
      <Session />
    </ClerkProvider>
  ) : (
    <Screen>
      <article className="stack">
        <small>ACCOUNT ACCESS</small>
        <h2>Sign-in not configured</h2>
        <p>
          This installation has no Clerk configuration. Explore the workspace
          with synthetic data instead.
        </p>
        <Button href="#demo">Try live demo</Button>
        <a href="#">Back to home</a>
      </article>
    </Screen>
  );
}
