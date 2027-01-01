import { useEffect, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { reduced } from './atlas/Scene';

// Split the supply into traces with 45-degree elbows and terminal pads.
function Circuit({ x, y, width, height }) {
  const paths = [];
  for (const direction of [-1, 1]) {
    const span = direction < 0 ? x : width - x;
    const count = span < 230 ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const fraction = (i + 1) / (count + 1);
      const start = x + direction * (count - i) * 3;
      const branch = y + 12 + i * 13;
      const bend = Math.min(46, span * 0.15);
      const end = x + direction * (span - 8) * (1 - fraction * 0.86);
      const corner = branch + bend;
      const tail = Math.min(42, Math.abs(end - start) * 0.25);
      const pad = corner + (height - corner) * (0.27 + 0.7 * fraction);
      const path = [
        'M',
        start,
        y,
        'V',
        branch,
        'l',
        direction * bend,
        bend,
        'H',
        end,
        'V',
        pad - tail,
        'l',
        -direction * tail,
        tail,
      ].join(' ');
      paths.push(
        <g key={direction * (i + 1)} style={{ '--lag': i * 22 + 'ms' }}>
          <path className="trace" d={path} pathLength="1" />
          <path className="current" d={path} pathLength="1" />
          <circle cx={end - direction * tail} cy={pad} r="3.5" />
        </g>,
      );
    }
  }
  return createPortal(
    <svg
      className="powerCircuit"
      aria-hidden="true"
      viewBox={'0 0 ' + width + ' ' + height}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {paths}
    </svg>,
    document.body,
  );
}

export default function PowerSwitch({ light, theme }) {
  const [pulse, setPulse] = useState(null);
  function apply(next) {
    localStorage.theme = document.documentElement.dataset.theme = next
      ? 'light'
      : 'dark';
    theme(next);
    setPulse(null);
  }
  function change(event) {
    if (pulse || document.documentElement.hasAttribute('data-current')) return;
    if (reduced() || !document.startViewTransition) return apply(!light);
    const rect = event.currentTarget.getBoundingClientRect();
    setPulse({
      x: rect.left + rect.width / 2,
      y: rect.bottom - 2,
      width: innerWidth,
      height: innerHeight,
      next: !light,
    });
  }
  useEffect(() => {
    if (!pulse) return;
    const timer = setTimeout(() => {
      if (reduced()) return apply(pulse.next);
      const root = document.documentElement;
      root.dataset.current = '';
      root.style.setProperty('--contact', pulse.x + 'px');
      const transition = document.startViewTransition(() =>
        flushSync(() => apply(pulse.next)),
      );
      transition.finished.finally(() => {
        delete root.dataset.current;
        root.style.removeProperty('--contact');
      });
    }, 490);
    return () => clearTimeout(timer);
  }, [pulse]);
  return (
    <>
      {pulse && <Circuit {...pulse} />}
      <button
        className="powerSwitch"
        data-powered={pulse ? pulse.next : light}
        aria-label="Switch theme"
        aria-pressed={light}
        title={
          light ? 'Unplug USB for dark mode' : 'Plug in USB for light mode'
        }
        onClick={change}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 60 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 3v4m5-4v4m5-4v4M10 25v4m5-4v4m5-4v4M2 11h4m-4 5h4m-4 5h4" />
          <rect x="6" y="7" width="18" height="18" rx="3" />
          <rect
            className="powerCore"
            x="11"
            y="12"
            width="8"
            height="8"
            rx="1.5"
          />
          <g className="powerCable">
            <path d="M74 16H50M39 12h-8v8h8m-5-5v2" />
            <rect
              x="39"
              y="10"
              width="11"
              height="12"
              rx="2"
              fill="currentColor"
            />
          </g>
        </svg>
      </button>
    </>
  );
}
