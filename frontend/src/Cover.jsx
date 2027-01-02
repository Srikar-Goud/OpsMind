import DecodeHeading from './DecodeHeading';
import Odometer from './Odometer';
import { Closeup } from './LightGallery';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Instrument from './Instrument';

const signals = [
  ['HTTP 502', 'Request timeout', 'payments-api'],
  ['20 / 20', 'Connections in use', 'Database pool'],
  ['Prior match', 'Same timeout', 'Incident memory'],
];

function Intro({ light, reveal }) {
  const [visible, show] = useState(
    () =>
      !location.hash &&
      !scrollY &&
      !document.documentElement.classList.contains('reduce') &&
      !matchMedia('(prefers-reduced-motion:reduce)').matches,
  );
  useEffect(() => {
    if (!visible) {
      reveal(true);
      return;
    }
    const dismiss = () => show(false);
    const events = ['pointerdown', 'keydown', 'scroll', 'focusin'];
    events.forEach((event) => window.addEventListener(event, dismiss));
    const fade = setTimeout(() => reveal(true), 2140);
    const timer = setTimeout(dismiss, 2800);
    return () => {
      clearTimeout(fade);
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, dismiss));
    };
  }, [visible, reveal]);
  return (
    visible && (
      <div className="opening" aria-hidden="true">
        <div className="brandAssembly">
          {/* The two interlocking parts of /brand/dark.svg, split at the orange seam. */}
          <svg className="monogram" viewBox="0 0 119 85" fill="#FFFDF9">
            <g className="markRight">
              <path d="M46 1Q48 1 50 2L89 25 105 16Q108 14 111 16L115 19Q117 21 117 24V33L92 47Q89 49 86 47L46 20Z" />
              <path
                fill="#E46D35"
                d="M102 42 117 33V61Q117 64 114 66L104 72Q102 73 102 71Z"
              />
            </g>
            <g className="markLeft">
              <path d="M1 28 16 21V51L39 64 63 51V40Q63 37 66 39L76 45Q78 46 78 49V59Q78 63 74 65L43 83Q39 85 35 83L4 65Q1 63 1 59Z" />
              <path
                fill="#E46D35"
                d="M1 44V29Q1 26 5 24L42 2Q46 0 50 2L64 10 46 20 16 37Z"
              />
              <path fill="#E46D35" d="m23 40 16-8 17 8-17 9Z" />
              <path d="m23 45 16 8 17-8v6l-17 9-16-9Z" />
            </g>
          </svg>
          <img src={light ? '/brand/light.svg' : '/brand/dark.svg'} alt="" />
        </div>
      </div>
    )
  );
}

export default function Cover({ light }) {
  const scene = useRef(null);
  const [ready, reveal] = useState(false);
  const [index, select] = useState(0);
  const [metric, label, source] = signals[index];
  return (
    <section className="fieldCover" ref={scene} aria-labelledby="headline">
      <Intro light={light} reveal={reveal} />
      <div className="studio">
        <div className="backLight" aria-hidden="true">
          <Closeup index={0} />
          <Closeup index={1} />
          <Closeup index={2} />
        </div>
        <DecodeHeading as="h1" id="headline" ready={ready}>
          OpsMind
        </DecodeHeading>
        <div className="instrumentMotion">
          <Instrument light={light} scene={scene} onStep={select} />
        </div>
        <div className="studioText">
          <h2>
            Find the cause.
            <br />
            See what worked.
          </h2>
          <p>
            Trace an incident from the first error to a fix your team has
            verified.
          </p>
          <div className="heroActions">
            <Link className="action" to="/demo">
              Explore live demo
            </Link>
            <Link className="heroSignIn" to="/login">
              Sign in
            </Link>
          </div>
        </div>
        <div className="readout">
          <span className="signalOrigin">Synthetic incident</span>
          <div aria-live="polite">
            <button
              className="signalChange"
              title="Show next signal"
              onClick={() => select((index + 1) % signals.length)}
            >
              <small>{source}</small>
              <strong key={index}>
                {ready ? <Odometer value={metric} /> : metric}
              </strong>
              {label}
              <span className="srRail">Show next signal</span>
            </button>
          </div>
        </div>
        <a className="descend" href="#workflow">
          Investigate the 502
        </a>
      </div>
    </section>
  );
}
