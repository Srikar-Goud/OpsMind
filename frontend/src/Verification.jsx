import { useRef, useEffect, useState } from 'react';
import { api } from './common';
export function Verification({ ready }) {
  const holder = useRef(null),
    [message, set] = useState('Loading verification…');
  useEffect(() => {
    let active = true,
      widget,
      script;
    const fail = () => {
      if (active) {
        ready(false);
        set('Verification unavailable. Reload to retry.');
      }
    };
    api('/config')
      .then((config) => {
        if (!active) return;
        if (!config.registration) {
          set(
            'Registration is temporarily closed. You can explore the public demo.',
          );
          return;
        }
        if (!config.siteKey) {
          set('');
          ready(true);
          return;
        }
        function mount() {
          if (!active) return;
          set('');
          widget = window.turnstile.render(holder.current, {
            sitekey: config.siteKey,
            action: 'register',
            size: 'flexible',
            callback: () => ready(true),
            'expired-callback': () => ready(false),
            'error-callback': fail,
          });
        }
        if (window.turnstile) mount();
        else {
          script = document.createElement('script');
          script.src =
            'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.onload = mount;
          script.onerror = fail;
          document.head.appendChild(script);
        }
      })
      .catch(fail);
    return () => {
      active = false;
      if (widget !== undefined) window.turnstile?.remove(widget);
      script?.remove();
    };
  }, [ready]);
  return (
    <div>
      <div ref={holder} />
      {message && <p role="status">{message}</p>}
    </div>
  );
}
