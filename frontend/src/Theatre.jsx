import { useRef, useState, useEffect } from 'react';
import { GripHorizontal, Maximize2, Minus, X, Play, Pause } from 'lucide-react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { useClock, reduced, Diagram } from './atlas/Scene';
gsap.registerPlugin(Flip);
export function Theatre({ ctx, queue, setQueue }) {
  const ref = useRef(),
    grip = useRef(),
    [mini, minimize] = useState(false),
    [play, toggle] = useState(!reduced()),
    [now, set] = useState(Date.now());
  const items = ctx.data.incident
    .filter((x) => queue.includes(x.id))
    .sort(
      (a, b) =>
        Number(a.status === 'resolved') - Number(b.status === 'resolved') ||
        a.severity.localeCompare(b.severity),
    );
  const i = items[0],
    resolved = i?.status === 'resolved';
  const [t] = useClock(
    ref,
    !!i && play && !mini,
    1,
    true,
    9.4,
    undefined,
    true,
  );
  useEffect(() => {
    if (!i) return;
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [i]);
  const place = (x, y) => {
    const el = ref.current;
    // Switch anchors together so dragging up cannot stretch the player.
    el.style.bottom = 'auto';
    el.style.right = 'auto';
    el.style.left =
      Math.max(0, Math.min(innerWidth - el.offsetWidth, x)) + 'px';
    el.style.top =
      Math.max(0, Math.min(innerHeight - el.offsetHeight, y)) + 'px';
  };
  const visible = !!i;
  useEffect(() => {
    if (!visible) return;
    const el = ref.current;
    function contain() {
      if (el.style.left && !el.classList.contains('opening'))
        place(el.offsetLeft, el.offsetTop);
    }
    const observer = new ResizeObserver(contain);
    observer.observe(el);
    window.addEventListener('resize', contain);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', contain);
    };
  }, [visible]);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    function stop() {
      if (reduced()) toggle(false);
    }
    query.addEventListener('change', stop);
    window.addEventListener('ops-motion', stop);
    return () => {
      query.removeEventListener('change', stop);
      window.removeEventListener('ops-motion', stop);
    };
  }, []);
  if (!i) return null;
  function expand() {
    const box = ref.current;
    const from = Flip.getState(box);
    box.classList.add('opening');
    const done = () => {
      box.classList.remove('opening');
      minimize(true);
      ctx.go(ctx.link('incidents', i.id));
    };
    if (reduced()) done();
    else
      Flip.from(from, {
        duration: 0.42,
        ease: 'power2.inOut',
        onComplete: done,
      });
  }
  return (
    <section
      className={'theatre ' + (mini ? 'folded' : '')}
      ref={ref}
      aria-label="Incident theatre"
      onKeyDown={(e) => {
        if (e.key === 'Escape') minimize(true);
      }}
    >
      <div className="line">
        <button
          aria-label="Move player"
          className="handle"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            grip.current = [
              e.clientX - ref.current.offsetLeft,
              e.clientY - ref.current.offsetTop,
            ];
          }}
          onPointerMove={(e) => {
            if (grip.current) {
              ref.current.classList.add('lifted');
              place(e.clientX - grip.current[0], e.clientY - grip.current[1]);
            }
          }}
          onLostPointerCapture={() => {
            grip.current = null;
            ref.current?.classList.remove('lifted');
          }}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow')) {
              e.preventDefault();
              place(
                ref.current.offsetLeft +
                  ({ ArrowLeft: -20, ArrowRight: 20 }[e.key] || 0),
                ref.current.offsetTop +
                  ({ ArrowUp: -20, ArrowDown: 20 }[e.key] || 0),
              );
            }
          }}
        >
          <GripHorizontal />
        </button>
        <strong>
          {i.severity} · {i.id}
        </strong>
        <button aria-label="Expand investigation" onClick={expand}>
          <Maximize2 />
        </button>
        <button
          aria-label={mini ? 'Restore player' : 'Minimize player'}
          onClick={() => minimize(!mini)}
        >
          {mini ? '+' : <Minus />}
        </button>
        <button
          aria-label="Dismiss player"
          onClick={() => setQueue(queue.filter((x) => x !== i.id))}
        >
          <X />
        </button>
      </div>
      {!mini && (
        <>
          <small>
            {ctx.demo ? 'SIMULATED' : resolved ? 'RESOLVED' : 'LIVE'} /{' '}
            {i.service} / {i.status} ·{' '}
            {Math.max(
              0,
              Math.floor(((resolved ? i.resolvedAt : now) - i.created) / 1000),
            )}
            s
          </small>
          {ctx.demo && i.simulatedPool ? (
            <Diagram t={resolved ? 12 : t} />
          ) : (
            <svg
              viewBox="0 0 300 65"
              width="100%"
              fill="var(--ink)"
              textAnchor="middle"
            >
              <path stroke="var(--soft)" d="M40 22H255" />
              <circle
                cx={40 + ((215 * t) % 215)}
                cy="22"
                r="5"
                fill={resolved ? 'var(--good)' : 'var(--warn)'}
              />
              {['Report', 'Review', resolved ? 'Memory' : 'Pending'].map(
                (n, j) => (
                  <g key={n}>
                    <circle
                      cx={40 + 105 * j}
                      cy="22"
                      r="9"
                      fill={resolved ? 'var(--good)' : 'var(--soft)'}
                    />
                    <text x={40 + 105 * j} y="55" fontSize="12">
                      {n}
                    </text>
                  </g>
                ),
              )}
            </svg>
          )}
          <div className="line">
            <button aria-label="Toggle animation" onClick={() => toggle(!play)}>
              {play ? <Pause /> : <Play />}
            </button>
            <small>
              {resolved
                ? 'Resolved → Memory'
                : 'Illustrative · Cause unverified'}{' '}
              · {items.length} queued
            </small>
          </div>
        </>
      )}
      {resolved && <div className="recovered">✓ Saved in memory</div>}
    </section>
  );
}
