import { useRef, useState } from 'react';
import { Closeup } from './LightGallery';
import useCenteredReplay from './useCenteredReplay.jsx';
import './memory-flow.css';

const frames = [
  [
    'Gateway response',
    'HTTP 502',
    'The gateway timed out while the payments API waited for a connection.',
  ],
  [
    'Pool snapshot',
    '20 of 20 busy',
    'Every slot was in use. The next query had to wait for a connection to return.',
  ],
  [
    'Prior incident',
    'Restart failed',
    'An earlier payments report recorded the same timeout. Restarting the pods didn’t clear it.',
  ],
  [
    'Capacity review',
    'Check headroom',
    'Check for leaks and slow transactions, then include every replica and reserve room for maintenance.',
  ],
  [
    'Saved resolution',
    'Verify at peak',
    'The responder confirmed capacity before moving from 20 to 50. Replay peak traffic and watch checkout latency and database CPU.',
  ],
];

export function EvidenceImage({ index }) {
  if (index === 3) return <img alt="" loading="lazy" src="/responder.png" />;
  if (index === 4)
    return (
      <svg viewBox="0 0 320 160" aria-hidden="true" fill="none" strokeWidth="2">
        <path stroke="#ffffff24" d="M0 40H320M0 80H320M0 120H320" />
        <path
          stroke="#ff985d"
          d="M0 48L20 34 40 56 60 23 80 31 100 18 120 48 132 42 150 95 170 117 181 112"
        />
        <path
          stroke="#95e6c4"
          d="M181 112L197 118 220 114 240 118 255 113 276 119 300 115 320 118"
        />
        <circle cx="181" cy="112" r="5" fill="#95e6c4" />
      </svg>
    );
  return <Closeup index={index} />;
}

export default function MemoryFlow() {
  const [track, index, select] = useCenteredReplay(frames.length - 1);
  const drag = useRef(null);
  const [offset, shift] = useState(0);
  function begin(e) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = {
      card: e.target.closest('button'),
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      stride: e.currentTarget.firstElementChild.offsetWidth * 0.67,
    };
  }
  function follow(e) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = d.x - e.clientX;
    if (!d.active) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dx) < Math.abs(d.y - e.clientY)) {
        drag.current = null;
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      d.card?.classList.add('lifted');
      d.active = true;
    }
    d.offset = Math.max(-2, Math.min(2, dx / d.stride));
    shift(d.offset);
  }
  function finish(e) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.active) return;
    d.card?.classList.remove('lifted');
    shift(0);
    if (e.type === 'pointerup' && Math.abs(d.offset) > 0.18)
      move(Math.sign(d.offset) * Math.max(1, Math.round(Math.abs(d.offset))));
  }
  function move(delta) {
    select((index + delta + frames.length) % frames.length);
  }
  return (
    <div className="centerTrack evidenceTrack" ref={track}>
      <div
        className="evidenceFlow"
        role="group"
        aria-label="Incident evidence"
        aria-roledescription="carousel"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            const delta = e.key === 'ArrowRight' ? 1 : -1;
            move(delta);
            const choices = e.currentTarget.querySelectorAll(
              '.flowChoices button',
            );
            choices[(index + delta + frames.length) % frames.length].focus({
              preventScroll: true,
            });
          }
        }}
      >
        <div
          className="evidenceDeck"
          data-dragging={offset !== 0}
          onPointerDown={begin}
          onPointerMove={follow}
          onPointerUp={finish}
          onLostPointerCapture={finish}
          onPointerCancel={finish}
          onDragStart={(e) => e.preventDefault()}
        >
          {frames.map(([name, title], i) => {
            const distance = ((i - index + 7) % 5) - 2;
            const d = ((distance - offset + 7.5) % 5) - 2.5;
            return (
              <button
                type="button"
                tabIndex={-1}
                aria-pressed={distance === 0}
                key={name}
                onClick={() => select(i)}
                style={{
                  zIndex: 30 - Math.round(Math.abs(d) * 10),
                  transform:
                    'translateX(' +
                    d * 67 +
                    '%) translateZ(' +
                    -Math.abs(d) * 105 +
                    'px) rotateY(' +
                    -d * 19 +
                    'deg)',
                }}
              >
                <span className="evidenceArt" aria-hidden="true">
                  <EvidenceImage index={i} />
                </span>
                <span>{name}</span>
                <strong>{title}</strong>
              </button>
            );
          })}
        </div>
        <p>{frames[index][2]}</p>
        <div className="flowChoices">
          {frames.map(([name], i) => (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
