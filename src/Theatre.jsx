import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  Maximize2,
  Minimize2,
  GripHorizontal,
  Minus,
  Play,
  Pause,
  X,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
} from 'lucide-react';
import { Button, reduced } from './ui';
import Visual from './Visual';
gsap.registerPlugin(Flip);
export function Analysis({ analysis: a, open }) {
  if (!a) return null;
  if (!a.suggestions)
    return (
      <article className="stack">
        <h3>Previous investigation</h3>
        <p>{a.summary || a.recommendedAction}</p>
        <details>
          <summary>Saved analysis</summary>
          <code>{JSON.stringify(a, null, 2)}</code>
        </details>
      </article>
    );
  const { recall, reflection } = a;
  const cited = new Set(
    a.suggestions.flatMap((s) => s.evidence.map((e) => e.evidenceId)),
  );
  return (
    <article className="stack">
      <div className="inline purple">
        <BrainCircuit /> <strong>Incident investigation</strong>
      </div>
      <small>
        {a.aiMode} · {recall.mode}
      </small>
      <p>{a.summary}</p>
      {a.warning && <p>{a.warning}</p>}
      {a.suggestions.map((s) => (
        <section key={s.id} className="finding stack">
          <div className="row">
            <small>
              {
                {
                  cause: 'PROBABLE CAUSE',
                  step: 'INVESTIGATION STEP',
                  action: 'RECOMMENDED ACTION',
                }[s.kind]
              }
            </small>
            <small>{s.confidence} confidence</small>
          </div>
          <h3>{s.title}</h3>
          <p>{s.reasoning}</p>
          <p>
            <b>Confidence basis</b> · {s.confidenceBasis}
          </p>
          <p>
            <b>Verify</b> · {s.verification}
          </p>
          {s.evidence.length ? (
            <details open={s.kind === 'cause'}>
              <summary>Evidence ({s.evidence.length})</summary>
              {s.evidence.map((r) => (
                <div className="citation stack" key={r.evidenceId}>
                  <div>
                    {r.linked ? (
                      <button
                        className="purple"
                        onClick={() => open(r.incidentId)}
                      >
                        {r.incidentId}
                        <ArrowUpRight />
                      </button>
                    ) : (
                      r.incidentId || 'Unlinked source'
                    )}{' '}
                    <small>
                      {r.source} · {r.service} {r.deployment}
                    </small>
                  </div>
                  <p>
                    <b>Why it applies</b> · {r.relevance}
                  </p>
                  <code>{r.excerpt}</code>
                  {r.historicalResolution && (
                    <p>Historical resolution · {r.historicalResolution}</p>
                  )}
                </div>
              ))}
            </details>
          ) : (
            <small>No historical citation</small>
          )}
        </section>
      ))}
      <details>
        <summary>
          Decision trace · {recall.records.length} recalled, {cited.size} cited
        </summary>
        <p>{recall.warning}</p>
        {recall.records.map((r) => (
          <div key={r.evidenceId}>
            <strong>
              {r.incidentId} · {cited.has(r.evidenceId) ? 'Cited' : 'Retrieved'}
            </strong>
            <p>{r.matched?.join?.(', ')}</p>
            <code>{r.excerpt}</code>
          </div>
        ))}
        <h3>Reflection</h3>
        <p>
          {reflection?.text ||
            reflection?.warning ||
            'No reflection available.'}
        </p>
        {reflection?.sourceCount > 0 && (
          <small>
            {reflection.sourceCount} reported sources ·{' '}
            {recall.records
              .filter((r) => reflection.evidenceIds?.includes(r.evidenceId))
              .map((r) => r.incidentId)
              .join(', ')}
          </small>
        )}
      </details>
    </article>
  );
}
function clock(n) {
  return [Math.floor(n / 60), Math.floor(n % 60)]
    .map((x) => String(x).padStart(2, '0'))
    .join(':');
}
function Player({ i, full, expand, playing, setPlay }) {
  const screen = useRef(),
    [onstage, on] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      on(entry.isIntersecting),
    );
    observer.observe(screen.current);
    return () => observer.disconnect();
  }, []);
  const [time, seek] = useState(reduced() ? 15 : 0);
  useEffect(() => {
    if (!playing || !onstage) return;
    const start = performance.now();
    const timer = setInterval(
      () => seek((time + (performance.now() - start) / 1000) % 30),
      80,
    );
    return () => clearInterval(timer);
  }, [playing, onstage]);
  const log = i.logs || 'No log line recorded.';
  return (
    <>
      <button
        className="screen"
        ref={screen}
        aria-label={full ? 'Toggle playback' : 'Open incident theatre'}
        onClick={full ? () => setPlay(!playing) : expand}
      >
        <Visual mode="services" playing={playing} incident={i} time={time} />
        <small>ILLUSTRATIVE · 30s LOOP</small>
      </button>
      <code className="log">
        {'> ' + log.slice(0, Math.floor(time * Math.max(22, log.length / 27)))}
        <span>▏</span>
      </code>
      <div className="controls">
        <button
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            if (time === 30) seek(0);
            setPlay(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          aria-label="Playback timeline"
          type="range"
          min="0"
          max="30"
          step=".05"
          value={time}
          onChange={(e) => {
            setPlay(false);
            seek(+e.target.value);
          }}
        />
        <small style={{ whiteSpace: 'nowrap' }}>{clock(time)}</small>
      </div>
    </>
  );
}
export default function Theatre({
  i,
  stack,
  open,
  close,
  demo,
  full,
  setFull,
  analyze,
  resolve,
  busy,
  error,
  memory,
}) {
  const node = useRef(),
    drag = useRef(),
    state = useRef(),
    [mini, hide] = useState(false),
    [playing, play] = useState(!reduced()),
    [now, tick] = useState(Date.now);
  const fixed = i.status === 'resolved',
    elapsed = Math.max(
      0,
      ((fixed ? Date.parse(i.resolvedAt) : now) - Date.parse(i.createdAt)) /
        1000,
    );
  useEffect(() => {
    if (fixed) return;
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [fixed]);
  function flip() {
    if (!reduced()) state.current = Flip.getState(node.current);
    setFull(!full);
  }
  useLayoutEffect(() => {
    const el = node.current;
    if (full) {
      el.style.removeProperty('left');
      el.style.removeProperty('top');
      if (mini) hide(false);
      el.focus();
      el.scrollTop = 0;
    }
    if (state.current) {
      Flip.from(state.current, {
        duration: 0.41,
        ease: 'power3.inOut',
        scale: true,
      });
      state.current = null;
    }
  }, [full]);
  useEffect(() => {
    if (full && !fixed && !i.investigationResult) analyze(i);
  }, [full, i.id]);
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (full) flip();
        else close();
      }
    }
    function reset() {
      node.current.style.removeProperty('left');
      node.current.style.removeProperty('top');
    }
    window.addEventListener('keydown', key);
    window.addEventListener('resize', reset);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', reset);
    };
  }, [full, close]);
  return (
    <section
      className={'theatre panel ' + (full ? 'full' : mini ? 'mini' : 'dock')}
      ref={node}
      tabIndex={-1}
      aria-label="Incident theatre"
    >
      <div className="bar">
        {!full && (
          <div
            className="grip"
            onPointerDown={(e) => {
              const r = node.current.getBoundingClientRect();
              drag.current = [e.clientX - r.left, e.clientY - r.top];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const el = node.current;
              el.style.left =
                Math.max(
                  0,
                  Math.min(
                    innerWidth - el.offsetWidth,
                    e.clientX - drag.current[0],
                  ),
                ) + 'px';
              el.style.top =
                Math.max(
                  0,
                  Math.min(
                    innerHeight - el.offsetHeight,
                    e.clientY - drag.current[1],
                  ),
                ) + 'px';
            }}
            onLostPointerCapture={() => (drag.current = null)}
          >
            <GripHorizontal size={17} />
          </div>
        )}
        <span className={'tag ' + (fixed ? 'resolved' : i.severity)}>
          {i.severity}
        </span>
        <button className="id" onClick={() => (mini ? hide(false) : flip())}>
          {i.id}
        </button>
        <small>
          {fixed
            ? 'RESOLVED'
            : demo
              ? 'DEMO'
              : i.status === 'open'
                ? 'LIVE'
                : i.status}
        </small>
        {!full && !mini && (
          <button
            aria-label="Minimize"
            onClick={() => {
              hide(true);
              node.current.style.removeProperty('top');
            }}
          >
            <Minus />
          </button>
        )}
        <button
          aria-label={full ? 'Collapse' : 'Expand'}
          onClick={() => {
            hide(false);
            flip();
          }}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
        <button aria-label="Close theatre" onClick={close}>
          <X />
        </button>
      </div>
      {stack.length > 1 && (
        <div className="tabs">
          {stack.map((v) => (
            <button
              key={v.id}
              onClick={() => open(v.id, full)}
              aria-current={v.id === i.id}
            >
              {v.severity} · {v.id}
            </button>
          ))}
        </div>
      )}
      <div className="stage" style={mini ? { display: 'none' } : undefined}>
        <div className="left stack">
          <div className="row">
            <strong>{i.service}</strong>
            <small>{clock(elapsed)} elapsed</small>
          </div>
          <Player
            i={i}
            full={full}
            expand={flip}
            playing={!mini && playing}
            setPlay={play}
          />
          {full ? (
            <>
              <h2>{i.description}</h2>
              {i.deployment && <small>{i.deployment}</small>}
              {i.logs && (
                <details>
                  <summary>Full incident log</summary>
                  <code>{i.logs}</code>
                </details>
              )}
              <ol className="events">
                {[
                  ['Observed', i.createdAt],
                  ['Investigated', i.investigationResult?.investigatedAt],
                  ['Resolved', i.resolvedAt],
                ]
                  .filter((v) => v[1])
                  .map(([k, v]) => (
                    <li key={k}>
                      {k} · {new Date(v).toLocaleString()}
                    </li>
                  ))}
              </ol>
            </>
          ) : (
            <Button onClick={flip}>
              {fixed ? 'Review incident' : 'Investigate'}
              <Maximize2 />
            </Button>
          )}
        </div>
        {full && (
          <div className="right stack">
            {error && <p role="alert">{error}</p>}
            {fixed ? (
              <>
                <div className="good inline">
                  <CheckCircle2 />
                  Resolved · saved to memory
                </div>
                {[
                  'rootCause',
                  'resolution',
                  'failedAttempts',
                  'outcome',
                  'lesson',
                  'investigation',
                ].map(
                  (k) =>
                    i[k] && (
                      <p key={k}>
                        <b>
                          {k.replace(/[A-Z]/g, (l) => ' ' + l.toLowerCase())}
                        </b>{' '}
                        · {i[k]}
                      </p>
                    ),
                )}
                <Button onClick={memory}>View memory</Button>
              </>
            ) : (
              <div className="row">
                <small>{demo ? 'DEMO · SIMULATED' : 'ADVISORY ONLY'}</small>
                <Button disabled={!!busy} onClick={resolve}>
                  Resolve & Learn
                </Button>
              </div>
            )}
            {busy === 'Investigating' ? (
              <div role="status" className="skeleton">
                Investigating…
              </div>
            ) : i.investigationResult ? (
              <Analysis analysis={i.investigationResult} open={open} />
            ) : (
              !fixed && (
                <button onClick={() => analyze(i)}>Retry investigation</button>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
