import { useState } from 'react';
import { blocks } from './Trace';
import { labs, initialValues, simulate } from './labs';

// Contrast two other documented failure signatures with this observation.
// Keep all of the explanation, the answer key and runbook below the reveal.
export function Investigate({ c, alternatives, resolve }) {
  const [hint, setHint] = useState(0);
  const [picked, pick] = useState(null);
  const choices = alternatives.slice(0, 2);
  choices.splice([...c.id].reduce((n, v) => n + v.charCodeAt(0), 0) % 3, 0, c);
  const steps = [c.normal, c.check];
  return (
    <section className="caseStudy">
      <div>
        <small>Case file · Synthetic evidence</small>
        <h2>{c.symptom}</h2>
        <div className="caseRoute">{blocks(c).flat().join(' → ')}</div>
        <pre>{c.log}</pre>
        {steps.slice(0, hint).map((text, i) => (
          <p key={i}>
            <strong>{i ? 'Next check' : 'Healthy baseline'} · </strong>
            {text}
          </p>
        ))}
        {hint < steps.length && (
          <button onClick={() => setHint(hint + 1)}>
            Reveal hint {hint + 1} of {steps.length}
          </button>
        )}
      </div>
      <div>
        <h2>Which hypothesis fits?</h2>
        <div className="hypotheses">
          {choices.map((x) => (
            <button
              key={x.id}
              aria-pressed={picked === x}
              onClick={() => pick(x)}
            >
              {x.cause}
            </button>
          ))}
        </div>
        <div role="status" className="feedback" data-ok={picked === c}>
          {!picked ? (
            'Compare the log to the path above. Select a hypothesis to test it.'
          ) : picked === c ? (
            <>
              <strong>Consistent with the evidence</strong>
              <p>
                {c.cause} {c.check}
              </p>
            </>
          ) : (
            <>
              <strong>Different failure signature</strong>
              <p>
                That explanation fits “{picked.log}”. Here the recorded signal
                is “{c.log}”. Check the {c.nodes[2].toLowerCase()} step again.
              </p>
            </>
          )}
        </div>
        {picked === c && (
          <button className="primary" onClick={resolve}>
            Continue to resolution
          </button>
        )}
      </div>
    </section>
  );
}

export function Lab({ c }) {
  const lab = labs[c.id];
  const [values, update] = useState(() => initialValues(c.id));
  let outcome, error;
  try {
    outcome = simulate(c.id, values);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    error = e.message;
  }
  return (
    <section className="lab">
      <div>
        <small>Interactive lab · Synthetic inputs</small>
        <h2>Test a change</h2>
        <p>{lab.assumption}</p>
        <div className="labSettings">
          {Object.entries(lab.controls).map(
            ([key, { label, min, max, options }]) => {
              const props = {
                value: values[key],
                onChange: (e) =>
                  update({
                    ...values,
                    [key]: e.target.value === '' ? '' : Number(e.target.value),
                  }),
              };
              return (
                <label key={key}>
                  <span>{label}</span>
                  {options ? (
                    <select {...props}>
                      {options.map((v, i) => (
                        <option key={v} value={i}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      min={min}
                      max={max}
                      step="1"
                      required
                      {...props}
                    />
                  )}
                </label>
              );
            },
          )}
        </div>
        <div className="line">
          <button
            onClick={() => update({ ...initialValues(c.id), ...lab.reference })}
          >
            Try reference settings
          </button>
          <button onClick={() => update(initialValues(c.id))}>Reset lab</button>
        </div>
      </div>
      <div
        className="labReadout"
        role="status"
        aria-atomic="true"
        data-ok={outcome?.ok}
      >
        <small>Model output · Browser only</small>
        {error ? (
          <>
            <h2>Check your inputs</h2>
            <p>{error}</p>
          </>
        ) : (
          <>
            <h2>{outcome.ok ? 'Target met' : 'Needs attention'}</h2>
            <svg viewBox="0 0 384 90" aria-hidden="true" className="labGraph">
              <path d="M20 28 H364" stroke="var(--line)" strokeWidth="3" />
              <path
                d="M20 28 H364"
                className="labPath"
                stroke="currentColor"
                strokeWidth="3"
              />
              {[c.nodes[1], c.nodes[2], c.nodes[3]].map((v, i) => (
                <g key={i} transform={'translate(' + (55 + i * 137) + ' 28)'}>
                  <circle
                    r="13"
                    fill="var(--panel)"
                    stroke={
                      i === 2 && !outcome.ok ? 'var(--soft)' : 'currentColor'
                    }
                    strokeWidth="2"
                  />
                  <text y="5" fill="currentColor" textAnchor="middle">
                    {i === 1 && !outcome.ok
                      ? '!'
                      : i === 2 && !outcome.ok
                        ? '–'
                        : '✓'}
                  </text>
                  <text
                    y="43"
                    fill="var(--ink)"
                    textAnchor="middle"
                    fontSize="15"
                  >
                    {v}
                  </text>
                </g>
              ))}
            </svg>
            <dl>
              {Object.entries(outcome.metrics).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p>{outcome.reason}</p>
          </>
        )}
        <small>Illustrative model only. No operational changes are made.</small>
      </div>
    </section>
  );
}
