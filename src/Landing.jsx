import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowDown,
  Play,
  Check,
  CornerDownRight,
  Layers3,
  Activity,
} from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { Logo, Button, reduced } from './ui';
import Visual from './Visual';
gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
const scenes = [
  [
    'Observe',
    'Make every',
    'production failure',
    'useful the next time.',
    'OpsMind turns incident history into evidence-led investigations, so every fix makes your team smarter.',
  ],
  [
    'Recall',
    'Find the signals',
    'you’ve seen',
    'before.',
    'Bring similar incidents, prior fixes and failed attempts into view with Hindsight memory.',
  ],
  [
    'Reflect',
    'Separate the',
    'patterns from',
    'the noise.',
    'Compare the symptoms and see why each past incident matters to this one.',
  ],
  [
    'Reason',
    'Trace a path',
    'from symptom',
    'to cause.',
    'Review evidence, confidence and verification steps before deciding what to do.',
  ],
  [
    'Learn',
    'Resolve once.',
    'Remember',
    'what worked.',
    'Save the verified fix, outcome and lesson for the next engineer on call.',
  ],
];
export default function Landing() {
  const [step, set] = useState(0),
    root = useRef(),
    track = useRef(),
    progress = useRef(0),
    smoother = useRef(),
    headline = useRef();
  const [, a, b, c, desc] = scenes[step];
  function scroll(i) {
    const y = track.current.offsetHeight * (i / 5);
    if (smoother.current) smoother.current.scrollTo(y, true);
    else scrollTo({ top: y, behavior: reduced() ? 'instant' : 'smooth' });
  }
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        '(prefers-reduced-motion: no-preference) and (pointer: fine)',
        () => {
          const s = ScrollSmoother.create({
            wrapper: root.current,
            content: track.current.parentElement,
            smooth: 0.7,
            effects: false,
          });
          smoother.current = s;
          return () => {
            s.kill();
            smoother.current = null;
          };
        },
      );
      const t = ScrollTrigger.create({
        trigger: track.current,
        start: 'top top',
        end: 'bottom bottom',
        pin: track.current.firstChild,
        pinSpacing: false,
        onUpdate: (self) => {
          progress.current = self.progress * 4;
          set(Math.round(progress.current));
        },
      });
      return () => {
        t.kill();
        mm.revert();
      };
    },
    { scope: root },
  );
  useGSAP(
    () => {
      if (reduced()) return;
      const split = SplitText.create(headline.current, { type: 'words' });
      gsap.from(split.words, {
        y: 13,
        opacity: 0.66,
        stagger: 0.022,
        duration: 0.4,
        ease: 'power3.out',
      });
      return () => split.revert();
    },
    { dependencies: [step], revertOnUpdate: true },
  );
  return (
    <div ref={root}>
      <main className="landing">
        <section ref={track} className="track">
          <div className="hero">
            <header>
              <Logo />
              <nav>
                <button onClick={() => scroll(0)}>Overview</button>
                <button onClick={() => scroll(2)}>How it works</button>
                <button onClick={() => scroll(5)}>Evidence</button>
              </nav>
              <div className="inline">
                <a href="#auth">Sign in</a>
                <a className="btn glass" href="#demo">
                  Try live demo <ArrowRight />
                </a>
              </div>
            </header>
            <div className="sky" aria-hidden="true">
              <Visual mode="signal" step={step} progress={progress} />
              <div className="locator">
                <i />{' '}
                <span>
                  {
                    [
                      'Alert detected',
                      'Memory match',
                      'Related signals',
                      'Probable cause',
                      'Fix retained',
                    ][step]
                  }
                </span>
              </div>
            </div>
            <div className="copy">
              <div className="eyebrow">
                <Activity size={17} /> AI INCIDENT RESPONSE
              </div>
              <h1 key={step} ref={headline}>
                {a}
                <br />
                {b}
                <br />
                <em>{c}</em>
              </h1>
              <p>{desc}</p>
              <div className="inline">
                <Button href="#demo">
                  Try live demo <ArrowRight />
                </Button>
                <button
                  className="btn glass"
                  onClick={() => scroll(step === 4 ? 5 : step + 1)}
                >
                  <Play size={15} />{' '}
                  {step === 4 ? 'See evidence' : 'Explore the loop'}
                </button>
              </div>
            </div>
            <footer>
              <div className="steps">
                {scenes.map(([s], i) => (
                  <button
                    key={s}
                    aria-current={step === i ? 'step' : undefined}
                    onClick={() => scroll(i)}
                  >
                    <small>0{i + 1}</small>
                    {s}
                  </button>
                ))}
              </div>
              <button
                className="down"
                onClick={() => scroll(step === 4 ? 5 : step + 1)}
              >
                <ArrowDown /> Scroll to explore
              </button>
            </footer>
          </div>
        </section>
        <section className="showcase">
          <div>
            <div className="eyebrow">
              <Layers3 /> EVIDENCE PANEL
            </div>
            <h2>
              See what shaped
              <br />
              the answer.
            </h2>
            <p>
              Follow each hypothesis back to the incident that informed it.
              Check the original log, review the fix and decide what to verify.
            </p>
            <div className="inline">
              <Button href="#demo">
                Try live demo <ArrowRight />
              </Button>
              <a className="btn glass" href="#auth">
                Sign in
              </a>
            </div>
          </div>
          <article className="panel pad stack">
            <div className="row">
              <small>DEMO MEMORY</small>
              <span className="tag P1">P1</span>
            </div>
            <h3>Payment requests returned 502 after deployment.</h3>
            <code>connection acquisition timeout; pool active=20 max=20</code>
            <div className="inline">
              <CornerDownRight />
              INC-001 · payments-api
            </div>
            <strong>Database connection pool exhaustion</strong>
            <p>
              Both incidents report a connection acquisition timeout. Confirm
              pool saturation before changing capacity.
            </p>
            <div className="inline good">
              <Check /> Historical fix · increased pool size
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
