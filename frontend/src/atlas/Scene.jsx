import { memo, useEffect, useState, useRef } from 'react';
import { Play, Pause, Maximize } from 'lucide-react';
import { library } from '../../../shared/library.js';

export const reduced = () =>
  matchMedia('(prefers-reduced-motion:reduce)').matches ||
  document.documentElement.classList.contains('reduce');
const active = new Map();
let frame;
function tick(now) {
  const max = innerWidth < 650 ? 1 : 4;
  let count = 0;
  for (const [cb] of [...active].sort((a, b) => b[1] - a[1]))
    if (count++ < max) cb(now);
  frame = active.size && !document.hidden ? requestAnimationFrame(tick) : null;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = null;
  } else if (active.size && !frame) frame = requestAnimationFrame(tick);
});
export function useClock(
  ref,
  playing,
  speed,
  loop,
  end = 13,
  stop,
  priority = false,
) {
  const [time, seek] = useState(0);
  const clock = useRef(0);
  function jump(t) {
    clock.current = Math.max(0, Math.min(end, t));
    seek(clock.current);
  }
  useEffect(() => {
    if (!playing || !ref.current) return;
    let prior;
    function advance(now) {
      const t =
        clock.current + (Math.min(80, now - (prior ?? now)) * speed) / 1000;
      prior = now;
      jump(loop ? t % end : t);
      if (!loop && t >= end) stop?.();
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          prior = null;
          active.set(advance, Number(priority));
          if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
        } else active.delete(advance);
      },
      { threshold: 0.08 },
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      active.delete(advance);
    };
  }, [playing, speed, loop, end, priority, stop, ref]);
  return [time, jump];
}
const labels = ['Request', 'Failure', 'Evidence', 'Recovery'],
  starts = [0, 3, 7, 9.5, 13];
const clamp = (x) => Math.max(0, Math.min(1, x));
const cases = {
  oauth: ['/callback', '/callback/', 'URI mismatch', '/callback'],
  jwt: ['valid', 'exp reached', '401 rejected', 'new token'],
  dns: ['IP A', 'A cached', 'A retired', 'IP B'],
  tls: ['valid', 'expired', 'TLS alert', 'renewed'],
  cors: ['OPTIONS', 'new origin', 'deny', 'allow exact'],
  tenant: ['A · 14', 'ID only', 'B · 14', 'A + ID'],
  cite: ['A  B  C', 'ref D', 'D rejected', 'ref B'],
  vector: ['dim 384', 'dim 768', '384 ≠ 768', '768 = 768'],
  image: ['/app', '/server.js', 'missing', '/app/server.js'],
  dupe: ['event A', 'A + A', 'two writes', 'A · deduped'],
  socket: ['40 → 41', '41  ×  44', 'gap 42–43', '42 → 43 → 44'],
  locks: ['A → 1   B → 2', 'A ⇄ B', 'B rolled back', '1 → 2 · retry'],
  scan: ['find #17', 'scan rows', 'no index', 'key → #17'],
  herd: ['hit', 'expired', '8 reads', '1 shared read'],
  quota: ['allowed', 'HTTP 429', 'wait + jitter', 'retry once'],
  redis: ['hot keys', 'evict', 'miss → DB', 'bounded keys'],
  heap: ['allocate', 'retained', 'OOM', 'release'],
  probe: ['boot', 'restart', 'too early', 'ready'],
  queue: ['drain', 'lag grows', 'sink blocked', 'batch + commit'],
  disk: ['append', 'full', 'ENOSPC', 'rotate'],
  timeout: ['fetch', 'waiting', '504', 'cancel early'],
  tokens: ['prompt', 'over limit', 'no reserve', 'fit + reserve'],
  threads: ['running', 'queued', 'blocked', 'backpressure'],
};
export function snapshot(c, t) {
  const stage = t < 3 ? 0 : t < 7 ? 1 : t < 9.5 ? 2 : 3,
    recovery = stage === 3,
    failed = t >= 4.65 && !recovery;
  const pool = c.id === 'pool';
  const used =
    t < 3
      ? 1 + (Math.floor(t * 4) % 3)
      : t < 9.5
        ? Math.round(3 + 17 * clamp((t - 3) / 1.65))
        : Math.round(20 - 17 * clamp((t - 9.5) / 1.9));
  const detail = cases[c.id]?.[stage];
  return {
    stage,
    recovery,
    failed,
    used,
    detail,
    pool,
    caption: [c.normal, c.symptom, c.log, c.fix][stage],
  };
}
function Mechanism({ c, t, state, color }) {
  const { stage, pool, used, detail, recovery, failed } = state;
  const phase = t % 1;
  const text = (str, y = 97) => (
    <text x="120" y={y} fill={color} fontSize="16">
      {str}
    </text>
  );
  const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  if (c.id === 'quota')
    return (
      <>
        {rows(6, (i) => (
          <rect
            key={i}
            x={20 + i * 34}
            y={65}
            width="27"
            height="25"
            rx="4"
            fill={
              i < (stage === 0 ? 2 : recovery ? 1 : 6) ? color : 'var(--well)'
            }
          />
        ))}
        {failed &&
          rows(3, (i) => (
            <circle
              key={i}
              cx={32 + ((t / 2 ** i) % 1) * 170}
              cy={40 + i * 7}
              r="4"
              fill={color}
            />
          ))}
        {text(detail, 123)}
      </>
    );
  if (c.id === 'locks')
    return (
      <>
        {[0, 1].map((i) => (
          <g key={i} transform={'translate(0 ' + i * 38 + ')'}>
            <text x="32" y="65">
              Tx {'AB'[i]}
            </text>
            <text x="198" y="65">
              Row {i + 1}
            </text>
            <path d="M58 59H162" stroke={color} />
            <circle r="5" fill={color} cx={58 + 104 * phase} cy="59" />
          </g>
        ))}
        {stage === 1 && (
          <path
            d="M58 59L162 97M58 97L162 59"
            stroke={color}
            strokeDasharray="6 4"
            strokeDashoffset={-phase * 20}
          />
        )}{' '}
        {text(detail, 136)}
      </>
    );
  if (c.id === 'herd')
    return (
      <>
        {rows(8, (i) => (
          <g key={i}>
            <path
              d={
                'M20 ' +
                (44 + i * 10) +
                ' L110 80 L215 ' +
                (failed ? 44 + i * 10 : 80)
              }
              stroke={color}
              fill="none"
            />
            <circle
              r="4"
              fill={color}
              cx={20 + 195 * phase}
              cy={
                80 +
                (i * 10 - 36) *
                  (phase < 0.47
                    ? 1 - phase / 0.47
                    : failed
                      ? (phase - 0.47) / 0.53
                      : 0)
              }
            />
          </g>
        ))}
        {text(detail, 135)}
      </>
    );
  if (c.id === 'socket')
    return (
      <>
        <path
          stroke={color}
          d={failed ? 'M15 70H94M148 70H225' : 'M15 70H225'}
        />
        <circle
          cx={15 + phase * (failed ? 79 : 210)}
          cy="70"
          r="6"
          fill={color}
        />
        {text(detail, 118)}
      </>
    );
  if (
    [
      'oauth',
      'jwt',
      'tls',
      'dns',
      'tenant',
      'cors',
      'image',
      'cite',
      'vector',
      'dupe',
    ].includes(c.id)
  )
    return (
      <>
        <rect
          x="25"
          y="44"
          width="190"
          height="37"
          rx="4"
          stroke={color}
          fill="none"
        />
        {text(detail, 68)}
        <path
          d="M30 92H210"
          stroke={color}
          strokeDasharray="5 4"
          strokeDashoffset={phase * (failed ? 18 : -18)}
        />
        {text(['check', 'compare', '× invalid', '✓ accepted'][stage], 121)}
      </>
    );
  const scan = c.id === 'scan',
    total = pool && t >= 10 ? 50 : 20;
  const filled = recovery && !pool ? Math.floor(3 + phase * 4) : used;
  return (
    <>
      {rows(total, (i) => {
        let on = i < filled;
        if (scan) on = recovery ? i === 16 : i <= Math.floor(t * 6) % 20;
        if (pool && stage === 0) on = (i + 20 - Math.floor(t * 4)) % 20 < used;
        if (c.id === 'redis' && failed) on = i !== Math.floor(t * 9) % 20;
        if (c.id === 'heap' && recovery) on = i < Math.floor(phase * 10);

        if (c.id === 'queue' && recovery)
          on = i < 16 - 4 * Math.floor(((t - 9.5) % 2) * 2);
        return (
          <rect
            key={i}
            x={11 + (i % 10) * 22}
            y={
              (total === 50 ? 38 : 52) +
              Math.floor(i / 10) * (total === 50 ? 15 : 22)
            }
            width="18"
            height={total === 50 ? 11 : 17}
            rx="3"
            fill={on ? color : 'var(--well)'}
            stroke={on ? color : 'var(--line)'}
            opacity={pool && t >= 10 && t < 10.5 && i >= 20 ? 2 * (t - 10) : 1}
          />
        );
      })}
      {text(
        pool ? used + '/' + total + (failed ? ' · waiting' : ' slots') : detail,
        134,
      )}
    </>
  );
}
// Slots change in discrete steps. Avoid reconciling a 50-cell grid for every packet frame.
const Cells = memo(
  Mechanism,
  (a, b) =>
    a.c.id === b.c.id &&
    a.color === b.color &&
    a.state.pool &&
    a.state.used === b.state.used &&
    (a.t >= 10) === (b.t >= 10) &&
    (a.t < 3
      ? Math.floor(a.t * 4) === Math.floor(b.t * 4)
      : a.t < 10 || a.t >= 10.5),
);
export function Diagram({ c = library[0], t, mini = false }) {
  const s = snapshot(c, t),
    { stage, recovery, failed } = s;
  const color = recovery
    ? 'var(--good)'
    : failed
      ? 'var(--bad)'
      : stage === 1
        ? 'var(--warn)'
        : 'var(--accent)';
  const phase = t % 1;
  const returning =
    failed && c.id !== 'redis' && c.id !== 'herd' && c.id !== 'scan';
  const [mobile, resize] = useState(() => innerWidth < 560);
  useEffect(() => {
    if (mini) return;
    const query = matchMedia('(max-width:559px)');
    const update = () => resize(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [mini]);
  const narrow = mobile || mini;
  if (narrow)
    return (
      <svg
        className="diagram"
        role="img"
        aria-label={c.nodes.join(' → ') + '. ' + s.caption}
        viewBox="-4 -6 416 294"
        textAnchor="middle"
        fill="var(--ink)"
        fontSize="16"
      >
        <path
          d="M75 31 H332 V106 H120 V140 M240 207H294"
          fill="none"
          stroke="var(--soft)"
          strokeWidth="2"
        />
        {[
          [0, 0, 138],
          [239, 0, 166],
          [0, 128, 240],
          [278, 176, 130],
        ].map(([x, y, w], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <rect
              width={w}
              height={i === 2 ? 155 : 62}
              rx="7"
              fill="var(--panel)"
              stroke={i === 2 || (i === 1 && failed) ? color : 'var(--line)'}
              strokeWidth="2"
            />
            <text
              x={w / 2}
              y={i === 2 ? 24 : 37}
              fontWeight="600"
              fontSize="18"
            >
              {c.nodes[i]}
            </text>
            {i === 2 && <Cells c={c} state={s} color={color} t={t} />}
          </g>
        ))}
        <path
          d="M230 26l8 5-8 5M115 119l5 8 5-8M269 202l8 5-8 5"
          fill={color}
        />
        <circle cx={138 + 101 * phase} cy="31" r="5" fill={color} />
        <circle cx={332 - 212 * phase} cy="106" r="5" fill={color} />
        {!returning && (
          <circle cx={240 + 38 * phase} cy="207" r="5" fill={color} />
        )}
        {returning && (
          <g fill={color}>
            <path d="M240 62V82H70V62" stroke={color} fill="none" />
            <circle cx={240 - 170 * phase} cy="82" r="5" />
            <text x="52" y="111">
              {s.pool ? '502' : 'error'}
            </text>
          </g>
        )}
      </svg>
    );
  const nodes = [
    [0, 120],
    [172, 156],
    [388, 240],
    [686, 132],
  ];
  return (
    <svg
      className={'diagram ' + (mini ? 'mini' : '')}
      role="img"
      aria-label={c.nodes.join(' → ') + '. ' + s.caption}
      viewBox="-6 -6 830 210"
      textAnchor="middle"
      fill="var(--ink)"
      fontSize="16"
    >
      {nodes.slice(1).map(([x], i) => {
        const left = nodes[i][0] + nodes[i][1];
        return (
          <g key={x}>
            <path
              d={'M' + left + ' 79H' + x}
              stroke="var(--soft)"
              strokeWidth="1.4"
            />
            <path d={'M' + (x - 10) + ' 74l9 5-9 5'} fill="var(--soft)" />
            {!(returning && i === 2) && (
              <circle
                cx={left + (x - left) * phase}
                cy="79"
                r={mini ? 8 : 5}
                fill={color}
              />
            )}
          </g>
        );
      })}
      {nodes.map(([x, w], i) => (
        <g key={x} transform={'translate(' + x + ' 0)'}>
          <rect
            x="0"
            y={i === 2 ? 1 : 40}
            width={w}
            height={i === 2 ? 154 : 78}
            rx="9"
            fill="var(--panel)"
            stroke={i === 2 || (i === 1 && failed) ? color : 'var(--line)'}
            strokeWidth="2"
          />
          <text
            x={w / 2}
            y={i === 2 ? 25 : 76}
            fontSize={mini ? 20 : 17}
            fontWeight="600"
          >
            {c.nodes[i]}
          </text>
          {i === 2 ? (
            <Cells c={c} t={t} state={s} color={color} />
          ) : (
            <text
              x={w / 2}
              y="100"
              fontSize="13"
              fill={i === 1 ? color : 'var(--soft)'}
            >
              {i === 0
                ? 'request'
                : i === 3
                  ? 'target'
                  : recovery
                    ? 'recovered'
                    : failed
                      ? 'degraded'
                      : 'handling'}
            </text>
          )}
        </g>
      ))}
      {returning && (
        <g fill={color}>
          <path
            d="M250 118V177H60V118"
            fill="none"
            stroke={color}
            strokeWidth="2"
          />
          <circle cx={250 - phase * 190} cy="177" r="6" />
          <text x="155" y="197">
            {s.pool ? 'HTTP 502' : s.detail}
          </text>
        </g>
      )}
    </svg>
  );
}
export function Preview({ c = library[0], compact = true }) {
  const [paused, pause] = useState(reduced);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion:reduce)');
    const update = () => pause(reduced());
    query.addEventListener('change', update);
    window.addEventListener('ops-motion', update);
    return () => {
      query.removeEventListener('change', update);
      window.removeEventListener('ops-motion', update);
    };
  }, []);
  const ref = useRef(),
    [time] = useClock(ref, !paused, 1, true, 13);
  const t = paused ? 7.5 : time;
  const fade = clamp((13 - t) * 2);
  return (
    <div ref={ref} className="poster">
      {fade < 1 && (
        <div className="bridge" style={{ opacity: 1 - fade }}>
          <Diagram c={c} t={0} mini={compact} />
        </div>
      )}
      <div style={{ opacity: fade }}>
        <Diagram c={c} t={t} mini={compact} />
      </div>
    </div>
  );
}
export function Player({ c }) {
  const ref = useRef(),
    [play, set] = useState(!reduced()),
    [speed, rate] = useState(1),
    [wide, expand] = useState(false);
  const [t, jump] = useClock(
    ref,
    play,
    speed,
    true,
    c.duration,
    undefined,
    true,
  );
  useEffect(() => {
    if (t >= c.duration) set(false);
  }, [t, c]);
  useEffect(() => {
    const stop = () => {
      if (reduced()) set(false);
    };
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    preference.addEventListener('change', stop);
    window.addEventListener('ops-motion', stop);
    return () => {
      preference.removeEventListener('change', stop);
      window.removeEventListener('ops-motion', stop);
    };
  }, []);
  const { stage, caption } = snapshot(c, t);
  const toggle = () => {
    if (t >= 13) jump(0);
    set(!play);
  };
  const move = (n) => {
    jump([0, 5, 7, 12][Math.max(0, Math.min(3, stage + n))]);
    set(false);
  };
  const full = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.fullscreenEnabled)
      ref.current.requestFullscreen().catch(() => expand(!wide));
    else expand(!wide);
  };
  return (
    <section
      ref={ref}
      className={'player ' + (wide ? 'expanded' : '')}
      aria-label="Interactive incident player"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false);
        if (e.target !== ref.current) return;
        if (e.key === ' ') {
          e.preventDefault();
          toggle();
        }
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
      }}
    >
      <div className="ticks">
        {labels.map((label, i) => (
          <button
            key={i}
            aria-current={stage === i ? 'step' : undefined}
            onClick={() => {
              jump(i === 1 ? 5 : i === 3 ? 12 : starts[i]);
              set(false);
            }}
          >
            <i
              style={{
                transform:
                  'scaleX(' +
                  clamp((t - starts[i]) / (starts[i + 1] - starts[i])) +
                  ')',
              }}
            />
            {i + 1} {i === 1 && c.id === 'pool' ? 'Saturation' : label}
          </button>
        ))}
      </div>
      <div className="storyFrame">
        <div className="sceneWindow">
          {t > 12.5 && (
            <div
              className="underFrame"
              aria-hidden="true"
              style={{ opacity: (t - 12.5) * 2 }}
            >
              <Diagram c={c} t={0} />
            </div>
          )}
          <div style={{ opacity: Math.min(1, (13 - t) * 2) }}>
            <Diagram c={c} t={t} />
          </div>
          <button
            className="frameToggle"
            aria-label={play ? 'Pause' : 'Play'}
            onClick={toggle}
          >
            <span>{play ? <Pause /> : <Play />}</span>
          </button>
          <button className="frameFull" aria-label="Fullscreen" onClick={full}>
            <Maximize />
          </button>
        </div>
        <div className="caption" aria-live="polite">
          <strong>
            {stage === 2
              ? 'Evidence from the log'
              : stage === 3
                ? 'Recovery'
                : stage === 1
                  ? 'What breaks'
                  : c.title}
          </strong>
          <p className={stage === 2 ? 'mono' : ''}>{caption}</p>
        </div>
      </div>
      <div className="playStrip">
        <input
          style={{ '--played': (100 * t) / c.duration + '%' }}
          aria-label="Playback position"
          type="range"
          min="0"
          max={c.duration}
          step=".01"
          value={t}
          onChange={(e) => {
            set(false);
            jump(+e.target.value);
          }}
        />
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.5, 1, 1.5, 2].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
      </div>
      <small>
        Illustrative replay · Synthetic values · Space to play, arrows for
        stages
      </small>
      <details>
        <summary>Text walkthrough</summary>
        {c.nodes.join(' → ')}
        <ol>
          {[c.normal, c.symptom, c.log, c.fix].map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
