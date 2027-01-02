import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { reduced } from './atlas/Scene';
import { powerCircuit } from './PowerCircuit';

export default function PowerSwitch({ light, theme }) {
  const [pulse, setPulse] = useState(null);
  const canvas = useRef(null);
  const contact = useRef(null);
  function apply(next) {
    localStorage.theme = document.documentElement.dataset.theme = next
      ? 'light'
      : 'dark';
    theme(next);
  }
  function change() {
    if (pulse !== null) return;
    if (reduced()) return apply(!light);
    setPulse(!light);
  }
  useLayoutEffect(() => {
    if (pulse === null) return;
    const root = document.documentElement;
    root.dataset.current = '';
    const cleanup = powerCircuit(
      canvas.current,
      contact.current,
      pulse,
      () => apply(pulse),
      () => setPulse(null),
    );
    return () => {
      cleanup?.();
      delete root.dataset.current;
    };
  }, [pulse]);
  return (
    <>
      {pulse !== null &&
        createPortal(
          <canvas className="powerCircuit" aria-hidden="true" ref={canvas} />,
          document.body,
        )}
      <button
        className="powerSwitch"
        data-powered={pulse ?? light}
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
            ref={contact}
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
