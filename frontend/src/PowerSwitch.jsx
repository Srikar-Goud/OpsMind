import { flushSync } from 'react-dom';
import { reduced } from './atlas/Scene';

export default function PowerSwitch({ light, theme }) {
  function change(event) {
    const root = document.documentElement;
    const apply = () => {
      localStorage.theme = root.dataset.theme = light ? 'dark' : 'light';
      theme(!light);
    };
    if (reduced() || !document.startViewTransition) return apply();
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    root.style.setProperty('--power-origin', x + 'px ' + y + 'px');
    root.style.setProperty('--power-radius', radius + 'px');
    root.dataset.bloom = light ? 'in' : 'out';
    const transition = document.startViewTransition(() => flushSync(apply));
    transition.finished.finally(() => {
      delete root.dataset.bloom;
      root.style.removeProperty('--power-origin');
      root.style.removeProperty('--power-radius');
    });
  }
  return (
    <button
      className="powerSwitch"
      aria-label="Switch theme"
      aria-pressed={light}
      title={light ? 'Unplug USB for dark mode' : 'Plug in USB for light mode'}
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
  );
}
