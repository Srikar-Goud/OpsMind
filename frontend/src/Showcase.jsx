import IncidentScenes from './IncidentScenes';
import { useState, useEffect, useMemo, useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import useCenteredReplay from './useCenteredReplay.jsx';
import Dashboard from './Dashboard';
import { sampleState } from './demo';
import './console.css';
import './workspace-palette.css';
import SamplePointer from './SamplePointer';

const scenes = [
  [
    'Before',
    'Requests flowing',
    'Healthy',
    'Connections available',
    'M0 60 L32 56 64 60 96 54 128 59 160 55 192 61 224 56 256 58 288 54 320 57',
  ],
  [
    'Failure',
    'Gateway timeout',
    'HTTP 502',
    'Pool full · 20 of 20',
    'M0 60 L32 56 64 60 96 54 128 59 160 55 192 20 224 34 256 8 288 22 320 6',
  ],
  [
    'Investigate',
    'Check the connection budget',
    '20 / 20',
    'Check leaks and replica count',
    'M0 60 L32 55 64 18 96 26 128 10 160 12 192 9 224 14 256 10 288 14 320 10',
  ],
  [
    'After',
    'Verify the fix under load',
    'Recovered',
    'Pool limit 50 · capacity verified',
    'M0 20 L32 8 64 15 96 9 128 40 160 56 192 61 224 56 256 58 288 54 320 57',
  ],
];
function Investigation({ report, match }) {
  const [ref, step, select, playing] = useCenteredReplay(3, 1);
  const [, , value, detail, path] = scenes[step];
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    if (!document.documentElement.classList.contains('reduce'))
      media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from(ref.current.querySelectorAll('.deskEvidence > div'), {
          y: i => [18, 38, 12][i],
          x: i => (i - 1) * 14,
          rotation: i => (i - 1) * 3,
          ease: 'none',
          scrollTrigger: {trigger: ref.current, start:'top bottom',end:'top 18%',scrub:true},
        });
      });
    return () => media.revert();
  },[ref]);
  const story = [
    'The API borrows a database connection for each query. Requests finish while slots are available.',
    report.description +
      '. The API cannot acquire a connection before the deadline.',
    'A restart failed in the earlier case. Check for long transactions and leaks, then count every replica before changing the limit.',
    'In this example the responder confirms spare database capacity, raises the pool limit and replays peak traffic to check latency and CPU.',
  ];
  return (
    <div className="centerTrack deskTrack" data-playing={playing} ref={ref}>
      <section className="deskStory" data-scene={step}>
        <div className="deskVisual">
          <img
            loading="lazy"
            src="/responder.png"
            width="1536"
            height="1024"
            alt="A responder reviews the payments incident at her desk."
          />
          <div className="deskScreen" key={step} aria-hidden="true">
            <span>Synthetic pool utilization</span>
            <strong>{value}</strong>
            <svg viewBox="0 0 320 72" preserveAspectRatio="none">
              <path d="M0 12H320 M0 36H320 M0 60H320" stroke="#ffffff20" />
              <path d={path + ' L320 72 H0 Z'} fill="currentColor" opacity=".09" />
              <path
                className="deskLine"
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                pathLength="1"
              />
              <circle cx="317" cy={[57,6,10,57][step]} r="4" fill="currentColor" />
            </svg>
            <span>{detail}</span>
          </div>
        </div>
        <div className="deskNarrative">
          <small>Synthetic investigation · {report.service}</small>
          <div className="deskCopy">
            {scenes.map(([label, title], i) => (
              <div key={label} aria-hidden={step !== i}>
                <h3>{title}</h3>
                <p>{story[i]}</p>
              </div>
            ))}
          </div>
          <div
            className="deskTabs"
            role="group"
            aria-label="Investigation stages"
          >
            {scenes.map(([label], i) => (
              <button
                key={label}
                aria-pressed={step === i}
                onClick={() => select(i)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="deskEvidence">
          <div data-lit={step === 1}>
            <small>Observed · {report.id}</small>
            <strong>{report.description}</strong>
          </div>
          <div data-lit={step === 2}>
            <small>Log evidence</small>
            <code>{report.logs}</code>
          </div>
          {match && (
            <div data-lit={step === 3}>
              <small>Historical resolution · {match.incidentId}</small>
              <strong>{match.historicalResolution}</strong>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Overview({ data, match }) {
  // Unroll earlier P1 resolutions in a presentation-only copy. Preserve the
  // cited match and current investigation throughout the replay.
  const history = useMemo(
    () =>
      data.incident
        .filter(
          (i) =>
            i.status === 'resolved' &&
            i.severity === 'P1' &&
            i.id !== match?.incidentId,
        )
        .sort((a, b) => a.resolvedAt - b.resolvedAt),
    [data, match],
  );
  const [ref, step] = useCenteredReplay(history.length, history.length);
  const [examples, example, choose, running] = useCenteredReplay(4);
  const replay = useMemo(() => {
    const pending = history.slice(step);
    const other = data.incident.filter((i) => !pending.includes(i));
    return {
      ...data,
      incident: [
        ...pending.map((i) => ({
          ...i,
          status: 'investigating',
          resolvedAt: null,
          resolution: '',
          outcome: '',
          lesson: '',
          rootCause: '',
        })),
        ...other,
      ],
    };
  }, [step, data, history]);
  // Keep the next section in place as resolved rows leave the list.
  useLayoutEffect(() => {
    const grid = ref.current.querySelector('.pulseGrid');
    const list = grid.firstElementChild;
    let width = 0,
      height = 0;
    const reserve = () => {
      if (width !== list.offsetWidth) {
        width = list.offsetWidth;
        height = 0;
      }
      height = Math.max(height, list.offsetHeight);

      grid.style.setProperty('--list-space', height + 'px');
    };
    const sizes = new ResizeObserver(reserve);
    sizes.observe(list);
    reserve();
    return () => sizes.disconnect();
  }, [ref]);
  useEffect(() => {
    if (document.documentElement.classList.contains('reduce')) return;
    const media = gsap.matchMedia();
    media.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        gsap.from('.pulseGrid a.pulseRow', {
          x: -8,
          stagger: 0.026,
          duration: 0.33,
          ease: 'power2.out',
        });
      },
      ref,
    );
    return () => media.revert();
  }, [ref, step]);
  return (
    <div className="consoleSample">
      <div className="centerTrack overviewTrack" ref={ref}>
        <div className="sampleBody">
          <SamplePointer />
          <strong>OpsMind / Overview</strong>
          <p>Synthetic workspace · independent sample</p>
          <Dashboard
            ctx={{
              demo: true,
              page: 'overview',
              sample: true,
              data: replay,
              link: (p, id) => '/demo/' + p + (id ? '/' + id : ''),
            }}
          />
        </div>
      </div>
      <div
        className="centerTrack incidentTrack"
        data-playing={running}
        ref={examples}
      >
        <IncidentScenes
          data={data}
          step={example}
          select={choose}
        />
      </div>
    </div>
  );
}

export default function Showcase() {
  const [data, update] = useState();
  useEffect(() => {
    sampleState().then(update);
  }, []);
  if (!data) return <div className="bones" />;
  const run = data.run[0],
    report = data.incident.find((i) => i.id === run.incidentId),
    match = run.records[0];
  return (
    <>
      <Investigation report={report} match={match} />
      <Overview data={data} match={match} />
    </>
  );
}
