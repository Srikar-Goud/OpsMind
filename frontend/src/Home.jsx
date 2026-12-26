import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  Moon,
  Sun,
  Layers,
  CodeXml,
  Database,
  BrainCircuit,
  BookOpen,
  Zap,
  Activity,
} from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Brand } from './common';
import Infrastructure from './Infrastructure';
import { Diagram, reduced } from './atlas/Scene';
import { Tile, Assistant } from './atlas/Atlas';
gsap.registerPlugin(ScrollTrigger);
const Showcase = lazy(() => import('./Showcase'));
import { library } from '../../shared/library.js';
const Code = lazy(() => import('./atlas/Code'));

const beats = [
  [
    'Observe',
    'Follow a payment request.',
    'The API checks out a connection for each query. Watch the last free slot disappear.',
  ],
  [
    'Recall',
    'Trace the 502 upstream.',
    'A checkout times out. A previous report on payments-api mentions the same error.',
  ],
  [
    'Reflect',
    'Separate evidence from guesses.',
    'The log shows 20 active connections out of 20. A restart failed to fix this in the earlier case.',
  ],
  [
    'Reason',
    'Check the budget first.',
    'Look for leaks and slow transactions. Count every replica and leave capacity for maintenance.',
  ],
  [
    'Learn',
    'Keep the verified fix.',
    'In this exercise, a responder verified capacity and raised the pool to 50. Save the outcome for the next investigation.',
  ],
];
function Story() {
  const box = useRef(),
    [time, seek] = useState(1);
  const points = [1, 4, 6, 8, 11],
    step = Math.max(
      0,
      points.findLastIndex((t) => t <= time),
    );
  useEffect(() => {
    if (reduced() || innerHeight <= 620) return;
    const trigger = ScrollTrigger.create({
      trigger: box.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => seek(Math.round(progress * 120) / 10),
    });
    // A newly loaded sample or a different gallery page can shift the start.
    const resizes = new ResizeObserver(() => trigger.refresh());
    resizes.observe(box.current.closest('main'));
    return () => {
      resizes.disconnect();
      trigger.kill();
    };
  }, []);
  return (
    <section ref={box} id="workflow">
      <div className="workflowInner">
        <div>
          <small>From failure to verified solution</small>
          <h2>{beats[step][1]}</h2>
          <p>{beats[step][2]}</p>
          <div className="beatButtons">
            {beats.map(([name], i) => (
              <button
                key={name}
                aria-pressed={i === step}
                onClick={() => {
                  const el = box.current;
                  if (!reduced() && innerHeight > 620)
                    window.scrollTo({
                      top:
                        scrollY +
                        el.getBoundingClientRect().top +
                        ((el.offsetHeight - innerHeight) * points[i]) / 12,
                    });
                  seek(points[i]);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <Diagram t={time} />
      </div>
    </section>
  );
}
function Gallery() {
  const [first, set] = useState(0);
  return (
    <section className="siteSection" id="atlas">
      <div className="shelfHead">
        <div>
          <small>Incident Atlas</small>
          <h2>See how systems fail.</h2>
        </div>
        <div>
          <button
            aria-label="Previous incidents"
            onClick={() => set((first + library.length - 3) % library.length)}
          >
            <ArrowLeft />
          </button>{' '}
          <button
            aria-label="Next incidents"
            onClick={() => set((first + 3) % library.length)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="walkGrid">
        {[0, 1, 2]
          .map((i) => library[(i + first) % library.length])
          .map((c) => (
            <Tile key={c.id} c={c} to={'/demo/lesson/' + c.id} />
          ))}
      </div>
      <Link className="btn" to="/demo">
        Explore all {library.length} walkthroughs <ArrowRight />
      </Link>
    </section>
  );
}
function Stage() {
  const ref = useRef(),
    [ready, mount] = useState(false),
    [rendered, markRendered] = useState(false);
  useEffect(() => {
    if (!rendered || reduced() || innerWidth < 900) return;
    const group = gsap.context(() => {
      gsap.from('.consoleSample', {
        rotateX: 5,
        y: 32,
        scrollTrigger: {
          trigger: ref.current,
          start: 'top 85%',
          end: 'top 15%',
          scrub: 0.4,
        },
      });
      gsap.from('.insight', {
        y: 50,
        scrollTrigger: {
          trigger: ref.current,
          start: 'top 60%',
          end: 'top 8%',
          scrub: 0.5,
        },
      });
    }, ref);
    return () => group.revert();
  }, [rendered]);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          mount(true);
          watch.disconnect();
        }
      },
      { rootMargin: '600px' },
    );
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return (
    <section ref={ref} id="workspace" className="siteSection">
      <small>Inside the workspace</small>
      <h2>One view of what needs you.</h2>
      <p>
        Filter active incidents and follow the evidence behind a previous fix.
      </p>
      <div className="consoleSample">
        {ready && (
          <Suspense fallback={<div className="bones" />}>
            <Showcase onReady={markRendered} />
          </Suspense>
        )}
      </div>
      <Link className="btn primary" to="/demo/overview">
        Open demo workspace <ArrowRight />
      </Link>
    </section>
  );
}
export function Home() {
  const [light, theme] = useState(
      document.documentElement.dataset.theme === 'light',
    ),
    [open, toggle] = useState(false);
  const root = useRef(),
    menu = useRef();
  useEffect(() => {
    function close(e) {
      if (e.key === 'Escape') {
        toggle(false);
        menu.current?.focus();
      }
    }
    if (open) window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  useEffect(() => {
    const mm = gsap.matchMedia();
    if (!reduced())
      mm.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
          gsap.from('.intro h1 > *',{clipPath:'inset(0 0 18% 0)', y:10,duration:.55,stagger:.09,ease:'power3.out'})
          gsap.from('.intro>strong,.intro>p,.heroActions,.perks,.heroArt', {
            y: 22,
            opacity: 0.5,
            stagger: 0.075,
            duration: 0.72,
            ease: 'power3.out',
          });
          gsap.utils
            .toArray('.siteSection,.highlights')
            .forEach((el) =>
              gsap.from(el, {
                y: 36,
                duration: 0.75,
                ease: 'power2.out',
                scrollTrigger: { trigger: el, start: 'top 92%', once: true },
              }),
            );
          gsap.fromTo(
            '.heroArt .machine',
            { y: 0 },
            {
              y: innerWidth < 800 ? 14 : 44,
              ease: 'none',
              scrollTrigger: {
                trigger: '.siteHero',
                start: 'top top',
                end: 'bottom top',
                scrub: 0.45,
              },
            },
          );
        },
        root,
      );
    return () => mm.revert();
  }, []);
  const c = library[0];
  return (
    <div className="siteShell" ref={root}>
      <header className="mast">
        <Brand />
        <nav className={open ? 'opened' : ''} onClick={() => toggle(false)}>
          <a href="#workspace">Workspace</a>
          <a href="#atlas">Incident Atlas</a>
          <a href="#workflow">Workflow</a>
          <a href="#privacy">Security</a>
        </nav>
        <button
          aria-label="Switch theme"
          onClick={() => {
            localStorage.theme = document.documentElement.dataset.theme = light
              ? 'dark'
              : 'light';
            theme(!light);
          }}
        >
          {light ? <Moon /> : <Sun />}
        </button>
        <Link
          className="btn sign"
          aria-label="Sign in to workspace"
          to="/login"
        >
          Sign in
        </Link>
        <Link className="btn primary mastDemo" to="/demo">
          Try live demo <ArrowRight />
        </Link>
        <button
          aria-label="Menu"
          ref={menu}
          className="siteMenu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <main onClick={() => toggle(false)}>
        <section className="siteHero">
          <div className="intro">
            <strong>
              <Activity /> AI Incident Platform
            </strong>
            <h1>
              <span>Every failure.</span>{' '}
              <em>A smarter system<span>.</span></em>
            </h1>
            <p>
              Understand incidents. Discover proven solutions.
              <br />
              Build systems that learn.
            </p>
            <div className="heroActions">
              <Link className="btn primary" to="/demo">
                Explore live demo <ArrowRight />
              </Link>
              <Link className="btn" to="/login">
                Sign in
              </Link>
            </div>
            <div className="perks">
              <span>
                <Zap />
                Investigate
                <br />
                with evidence
              </span>
              <span>
                <Layers />
                Learn from
                <br />
                past incidents
              </span>
              <span>
                <CodeXml />
                Turn findings
                <br />
                into solutions
              </span>
            </div>
          </div>
          <div className="heroArt">
            <Infrastructure />
          </div>
        </section>
        <div className="highlights">
          {[
            [Database, library.length, 'Interactive incidents', '#atlas'],
            [BookOpen, 'Real-world', 'System design cases', '#workflow'],
            [CodeXml, 'Code & runbooks', 'With explanations', '#solutions'],
            [BrainCircuit, 'AI-assisted', 'Investigation', '#memory'],
          ].map(([Icon, title, label, to]) => (
            <a key={label} href={to}>
              <Icon />
              <span>
                <b>{title}</b>
                {label}
              </span>
            </a>
          ))}
        </div>
        <Gallery />
        <div className="night">
          <Stage />
          <Story />
          <section className="siteSection recallShow" id="memory">
            <div>
              <small>Intelligence & memory</small>
              <h2>What worked last time?</h2>
              <p>
                Compare today’s signal with the saved resolution. In this
                synthetic example, both incidents ran out of available database
                connections.
              </p>
              <Link to="/demo/memory">
                Browse demo memory <ArrowRight />
              </Link>
            </div>
            <Assistant c={c} />
          </section>
          <section id="solutions" className="siteSection">
            <h2>Check the fix before rollout.</h2>
            <Suspense fallback={<div className="bones" />}>
              <Code c={c} />
            </Suspense>
          </section>
        </div>
        <section id="privacy" className="siteSection">
          <h2>Security & privacy</h2>
          {[
            [
              'Who sees my reports?',
              'Only authorized workspace members can access private incidents. Use synthetic data in the public demo.',
            ],
            [
              'Does the demo use AI credits?',
              'No. The demo uses local rules and runs entirely in your browser.',
            ],
            [
              'Can OpsMind deploy a fix?',
              'No. Recommendations are advisory. Your team reviews the evidence, applies changes and verifies the result.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <div>
          <Brand />
          <p>Investigate with evidence. Keep the lessons.</p>
          <Link className="btn primary" to="/demo">
            Interactive demo <ArrowRight />
          </Link>
        </div>
        <div>
          <b>Product</b>
          <a href="#atlas">Incident Atlas</a>
          <a href="#workspace">Workspace</a>
          <a href="#workflow">Workflow</a>
        </div>
        <div>
          <b>Resources</b>
          <a href="#privacy">Security & privacy</a>
          <a href="https://github.com/Srikar-Goud/OpsMind">
            Source on GitHub ↗
          </a>
          <Link to="/login">Sign in</Link>
        </div>
        <small>
          © {new Date().getFullYear()} OpsMind · Demo uses synthetic data only
        </small>
      </footer>
    </div>
  );
}
