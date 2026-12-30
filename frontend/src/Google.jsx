import { useState } from 'react';
import { api, Field } from './common';

export async function startGoogle(intent, extra = {}) {
  const { url } = await api('/auth/google/start', { intent, ...extra });
  if (new URL(url).origin !== 'https://accounts.google.com')
    throw Error('Unable to start Google sign-in.');
  location.assign(url);
}
export function GoogleLink({ user }) {
  const [error, fail] = useState(''),
    [busy, wait] = useState(false);
  if (!user.google) return null;
  if (user.googleLinked) return <p>Google sign-in linked</p>;
  return (
    <details>
      <summary>Link Google account</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          wait(true);
          try {
            await startGoogle('link', {
              password: form.elements.password.value,
            });
          } catch (e) {
            fail(e.message);
            wait(false);
          } finally {
            form.reset();
          }
        }}
      >
        <p>
          Confirm your OpsMind password, then choose the Google account for{' '}
          {user.email}.
        </p>
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          name="password"
          required
          minLength={12}
          maxLength={128}
        />
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>Link with Google</button>
      </form>
    </details>
  );
}
