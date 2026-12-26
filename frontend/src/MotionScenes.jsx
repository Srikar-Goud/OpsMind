import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from './atlas/Scene';

gsap.registerPlugin(ScrollTrigger);

const canMove = () => !reduced() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Original incident-specific choreography. No third-party animation snippets,
 * private workspace records, network calls, or scene-player dependencies.
 */
export function SignalAssembly() {
  const ref = useRef(null);
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !canMove()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.scatterCard',
        {
          x: (i) => window.innerWidth < 700 ? [28, -16, -26][i] : [190, 4, -190][i],
          y: (i) => window.innerWidth < 700 ? [58, -25, -65][i] : [95, -68, 92][i],
          rotation: (i) => [-13, 11, -9][i],
          scale: (i) => [0.87, 1.06, 0.91][i],
        },
        {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          ease: 'none',
          stagger: 0.04,
          scrollTrigger: {
            trigger: scene,
            start: 'top 88%',
            end: 'bottom 42%',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        },
      );
      gsap.fromTo(
        '.scatterOutcome',
        { autoAlpha: 0, y: 24, scale: 0.96 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: scene,
            start: 'top 35%',
            end: 'bottom 48%',
            scrub: 0.4,
          },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section className="motionScene signalAssembly" ref={ref} aria-label="Incident evidence assembly">
      <div className="motionHeading">
        <small>SIGNAL ASSEMBLY · SYNTHETIC EXAMPLE</small>
        <h2>Three scattered alerts. One investigation.</h2>
        <p>As you scroll, independent service signals align into evidence a responder can verify. This is an illustration, not a live incident.</p>
      </div>
      <div className="scatterField">
        <div className="scatterCard">
          <span className="scatterFlag danger">Application</span>
          <strong>HTTP 502</strong>
          <p>Payments request timed out</p>
          <code>upstream request failed</code>
        </div>
        <div className="scatterCard">
          <span className="scatterFlag amber">Database</span>
          <strong>20 / 20</strong>
          <p>Pool connections occupied</p>
          <code>acquisition timeout</code>
        </div>
        <div className="scatterCard">
          <span className="scatterFlag blue">Incident memory</span>
          <strong>Prior report</strong>
          <p>Matching historical symptoms</p>
          <code>check capacity and leaks</code>
        </div>
      </div>
      <div className="scatterOutcome">
        <span className="outcomePulse" aria-hidden="true" />
        <p><strong>Evidence assembled</strong><br />Review the request, logs and historical match before recommending a fix.</p>
      </div>
    </section>
  );
}

export function HandoffWipe() {
  const ref = useRef(null);
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !canMove()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.handoffAfter',
        { clipPath: 'inset(0 100% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          ease: 'none',
          scrollTrigger: {
            trigger: scene,
            start: 'top 82%',
            end: 'bottom 34%',
            scrub: 0.6,
          },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section className="handoffScene" ref={ref} aria-label="From incident noise to organized investigation">
      <div className="motionHeading">
        <small>CONTEXT HANDOFF · SCROLL TO COMPARE</small>
        <h2>From alert noise to an actionable investigation.</h2>
      </div>
      <div className="handoffBoard">
        <div className="handoffBefore" aria-hidden="true">
          <small>BEFORE · DISCONNECTED SIGNALS</small>
          <div className="noiseCards">
            <span>502 · payments-api</span>
            <span>Connection timeout</span>
            <span>Database saturation</span>
            <span>Previous incident?</span>
          </div>
        </div>
        <div className="handoffAfter" aria-hidden="true">
          <small>AFTER · EVIDENCE IN CONTEXT</small>
          <div className="handoffColumns">
            <div><span>OBSERVED</span><strong>HTTP 502</strong><p>Request and service trace</p></div>
            <div><span>RECALLED</span><strong>Pool capacity</strong><p>Historical match with provenance</p></div>
            <div><span>VERIFY</span><strong>Human review</strong><p>No automatic remediation</p></div>
          </div>
        </div>
      </div>
    </section>
  );
}

const evidence = [
  { kind: '01 · OBSERVED', title: 'Request trace', detail: 'The payments endpoint returned HTTP 502 after a connection acquisition timeout.', color: 'alert' },
  { kind: '02 · CORROBORATED', title: 'Database evidence', detail: 'All 20 configured connections were busy in the synthetic exercise.', color: 'warn' },
  { kind: '03 · VERIFIED', title: 'Historical learning', detail: 'Earlier investigation: check leaks, total replica capacity and verification before adjusting limits.', color: 'safe' },
];

export function EvidenceDeck() {
  const ref = useRef(null);
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !canMove()) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.evidenceCard');
      // Keep every card opaque while it moves. Scrubbing opacity caused
      // multiple layers of body text to become illegible at mid-scroll.
      gsap.fromTo(cards[1],
        { x: 80, y: 420, rotation: 7 },
        { x: 18, y: 30, rotation: -2, ease: 'none',
          scrollTrigger: { trigger: scene, start: 'top 80%', end: 'top 18%', scrub: 0.5 } });
      gsap.fromTo(cards[2],
        { x: -70, y: 440, rotation: -8 },
        { x: 38, y: 60, rotation: 2, ease: 'none',
          scrollTrigger: { trigger: scene, start: 'top 35%', end: 'bottom 42%', scrub: 0.5 } });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section className="motionScene evidenceScene" ref={ref} aria-label="Historical evidence stack">
      <div className="motionHeading">
        <small>HISTORICAL EVIDENCE · SYNTHETIC</small>
        <h2>Each conclusion has a source.</h2>
        <p>Logs, historical incidents and verified learnings remain separate. Scroll to see the evidence stack come together.</p>
      </div>
      <div className="evidenceViewport">
        {evidence.map((card) => (
          <div className={'evidenceCard ' + card.color} key={card.kind}>
            <small>{card.kind}</small>
            <h3>{card.title}</h3>
            <p>{card.detail}</p>
            <div className="evidenceRule" />
            <span>DEMO · CITED EVIDENCE</span>
          </div>
        ))}
      </div>
    </section>
  );
}
