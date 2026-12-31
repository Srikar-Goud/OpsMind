import { Link } from 'react-router-dom';
import { useRef, useLayoutEffect } from 'react';
import { X } from 'lucide-react';
export async function api(path, body, signal) {
  if (path.startsWith('/demo/'))
    return (await import('./demo')).simulate(path, body);
  const r = await fetch('/api' + path, {
    signal,
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Ops': '1' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const v = await r.json().catch(() => {
    throw Error('Service unavailable. Try again shortly.');
  });
  if (!r.ok) throw Object.assign(Error(v.error), { status: r.status });
  return v;
}
export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="OpsMind">
      <img
        className="wordLight"
        width="166"
        height="34"
        alt=""
        src="/brand/light.svg"
      />
      <img
        className="wordDark"
        width="166"
        height="34"
        alt=""
        src="/brand/dark.svg"
      />
      <img
        className="compactMark"
        width="38"
        height="38"
        alt=""
        src="/brand/icon.svg"
      />
    </Link>
  );
}
export function Modal({ title, close, children }) {
  const el = useRef();
  useLayoutEffect(() => {
    const d = el.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={el} aria-label={title} onCancel={close}>
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Field({ label, name, options, area, ...props }) {
  const example = {
    name: 'Alex Morgan',
    workspace: 'Platform engineering',
    email: 'alex@example.com',
    service: 'payments-api',
    title: 'Pool saturation response',
    steps: 'Check pool usage against the configured limit',
    rootCause: 'What caused the failure?',
    resolution: 'What did you change?',
    outcome: 'How did you confirm recovery?',
    lesson: 'What will prevent a recurrence?',
  }[name];
  return (
    <label>
      {label}
      {options ? (
        <select name={name} {...props}>
          {options.map((v) => (
            <option key={v} value={v}>
              {v || 'Unassigned'}
            </option>
          ))}
        </select>
      ) : area ? (
        <textarea placeholder={example} name={name} rows="3" {...props} />
      ) : (
        <input placeholder={example} name={name} {...props} />
      )}
    </label>
  );
}
