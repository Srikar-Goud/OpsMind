import DecodeHeading from './DecodeHeading';
import LightGallery from './LightGallery';
import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  History,
  ScanSearch,
  Scale,
  BookCheck,
  Menu,
  X,
} from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Cover from './Cover';
import './field.css';
import './daylight.css';
import { Diagram } from './atlas/Scene';
import Gallery from './Gallery';
import MemoryReplay from './MemoryReplay';
import './investigation.css';
import './details.css';
import PowerSwitch from './PowerSwitch';
import MemoryFlow from './MemoryFlow';
import './centered.css';
gsap.registerPlugin(ScrollTrigger);
const Showcase = lazy(() => import('./Showcase'));
import { featured as library } from '../../shared/featured.js';
const Code = lazy(() => import('./Runbook'));

const beats = [
  [
    'Observe',
    'Follow a payment request.',
    'The API checks out a connection for each query. When all 20 slots are busy, the next request has to wait.',
  ],
  [
    'Recall',
    'Trace the 502 upstream.',
    'A connection checkout times out and the gateway returns HTTP 502. A previous payments-api report describes the same error.',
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
const stageIcons = [Activity, History, ScanSearch, Scale, BookCheck];
const readings = [
  'Request received',
  'HTTP 502',
  'Pool full · 20 / 20',
  'Checking capacity',
  'Verified limit · 50',
];

function Story() {
  const box = useRef();
  const [step, setStep] = useState(0);
  const selectionY = useRef(null);
  function choose(index) {
    // A pending ScrollTrigger refresh must not override a click at the same position.
    selectionY.current = scrollY;
    setStep(index);
  }
  function jumpToStep(index) {
    const row = box.current.querySelectorAll('.stepsList button')[index];
    if (
      getComputedStyle(box.current.querySelector('.illustration')).position ===
      'sticky'
    ) {
      row.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    choose(index);
  }
  useEffect(() => {
    const media = gsap.matchMedia();
    if (!reducedByApp())
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const rows = Array.from(
          box.current.querySelectorAll('.stepsList button'),
        );
        gsap.fromTo(
          box.current.querySelector('.workflowFilm'),
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: box.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
        // On phones, read the next step in the space below the sticky diagram.
        const focusLine = () => {
          const illustration = box.current.querySelector('.illustration');
          if (
            innerWidth > 900 ||
            getComputedStyle(illustration).position !== 'sticky'
          )
            return '50%';
          return (
            Math.min(innerHeight * 0.83, illustration.offsetHeight + 155) + 'px'
          );
        };
        function followScroll(index) {
          if (
            selectionY.current !== null &&
            Math.abs(scrollY - selectionY.current) < 4
          )
            return;
          selectionY.current = null;
          setStep(index);
        }
        rows.forEach((trigger, i) =>
          ScrollTrigger.create({
            trigger,
            start: () => 'top ' + focusLine(),
            end: () => 'bottom ' + focusLine(),
            onEnter: () => followScroll(i),
            onEnterBack: () => followScroll(i),
          }),
        );
      });
    return () => media.revert();
  }, []);
  return (
    <section id="workflow" className="caseFile" ref={box}>
      <div className="workflowBackdrop" aria-hidden="true">
        <div>
          <div className="workflowFilm">
            {beats.map(([name], i) => (
              <span
                key={name}
                className={'exposure ' + name}
                data-current={i === step}
              />
            ))}
          </div>
        </div>
      </div>
      <small>Workflow · Synthetic incident</small>
      <DecodeHeading emphasis="payments">Why did payments fail?</DecodeHeading>
      <div className="caseGrid">
        <div className="illustration">
          <div className="flowStatus" data-state={step}>
            <span>payments-api</span>
            <strong key={step}>{readings[step]}</strong>
          </div>
          <div className="flowSchematic" key={step}>
            <Diagram mini t={[1, 5, 6, 8, 11][step]} />
          </div>
          <div className="flowTrack" aria-hidden="true">
            <span
              style={{ transform: 'scaleX(' + (step + 1) / beats.length + ')' }}
            />
          </div>
          <p aria-live="polite">
            {beats[step][0]} · {beats[step][1]}
          </p>
          <div
            className="diagramControls"
            role="group"
            aria-label="Diagram steps"
          >
            {beats.map(([name], i) => (
              <button
                key={name}
                aria-label={'Show ' + name}
                aria-pressed={step === i}
                onClick={() => jumpToStep(i)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div
          className="stepsList"
          role="group"
          aria-label="Investigation workflow"
        >
          {beats.map(([name, title, text], i) => {
            const Icon = stageIcons[i];
            return (
              <button
                key={name}
                aria-pressed={step === i}
                onClick={() => choose(i)}
              >
                <small>
                  <Icon size={16} aria-hidden="true" />
                  {name}
                </small>
                <strong>{title}</strong>
                {text}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function reducedByApp() {
  return document.documentElement.classList.contains('reduce');
}

function Stage() {
  const ref = useRef();
  useEffect(() => {
    // A direct jump below the asynchronously loaded sample can otherwise
    // move by several screens. Only realign an anchor still at its jump point.
    const slot = ref.current.querySelector('.sampleSlot');
    let height = slot.offsetHeight;
    const resize = new ResizeObserver(() => {
      const delta = slot.offsetHeight - height;
      height = slot.offsetHeight;
      const target = document.getElementById(location.hash.slice(1));
      if (
        delta &&
        target &&
        slot.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING
      ) {
        const prior = target.getBoundingClientRect().top - delta;
        if (
          Math.abs(
            prior - parseFloat(getComputedStyle(target).scrollMarginTop),
          ) < 3
        )
          target.scrollIntoView({ behavior: 'instant' });
      }
      if (slot.querySelector('.consoleSample')) resize.disconnect();
    });
    resize.observe(slot);
    return () => resize.disconnect();
  }, []);
  return (
    <section ref={ref} id="workspace" className="siteSection">
      <small>Workspace</small>
      <DecodeHeading>Follow the evidence.</DecodeHeading>
      <p>
        Filter active incidents and follow the evidence behind a previous fix.
      </p>
      <div className="sampleSlot">
        <Suspense fallback={<div className="bones" />}>
          <Showcase />
        </Suspense>
      </div>
      <Link className="btn primary" to="/demo/overview">
        Open demo workspace
      </Link>
    </section>
  );
}
export function Home() {
  const [light, theme] = useState(
      document.documentElement.dataset.theme === 'light',
    ),
    [open, toggle] = useState(false);
  // Keep the logo, instrument and USB state in sync with the system theme.
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: light)');
    const update = () =>
      theme(document.documentElement.dataset.theme === 'light');
    system.addEventListener('change', update);
    return () => system.removeEventListener('change', update);
  }, []);
  const [current, setCurrent] = useState('');
  const [floating, setFloating] = useState(() => scrollY > 32);
  useEffect(() => {
    function update() {
      setFloating(scrollY > 32);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const root = useRef(),
    menu = useRef(),
    firstLink = useRef();
  useEffect(() => {
    // Use a shallow band below the header for section orientation, even
    // when scroll animations are disabled.
    const page = root.current;
    const sections = [
      ...page.querySelectorAll(
        'main :is(#workflow,#workspace,#memory,#solutions,#atlas,#privacy,#gallery,.fieldCover)',
      ),
    ];
    let observer;
    function observe() {
      observer?.disconnect();
      const line = Math.round(innerHeight * 0.3);
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.find((entry) => entry.isIntersecting);
          if (visible) setCurrent(visible.target.id);
          else if (
            entries.some(
              (entry) => entry.target.getBoundingClientRect().top > line,
            )
          )
            setCurrent('');
        },
        {
          rootMargin:
            '-' + line + 'px 0px -' + (innerHeight - line - 2) + 'px 0px',
        },
      );
      sections.forEach((section) => observer.observe(section));
    }
    observe();
    window.addEventListener('resize', observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
    };
  }, []);
  useEffect(() => {
    function close(e) {
      if (e.key === 'Escape') {
        toggle(false);
        menu.current?.focus();
      }
    }
    if (open) firstLink.current.focus();
    if (open) window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  useEffect(() => {
    const mm = gsap.matchMedia();
    if (!reducedByApp())
      mm.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
          const handoff = gsap.timeline({
            scrollTrigger: {
              trigger: '.fieldCover',
              start: 'bottom bottom',
              end: 'bottom 20%',
              scrub: true,
            },
          });
          handoff
            .to(
              '.studio .instrumentMotion',
              { yPercent: -3, scale: 0.9, ease: 'none' },
              0,
            )
            .to('.studio .backLight', { yPercent: 5, ease: 'none' }, 0)
            .fromTo(
              '.workflowEntry',
              { '--bend': '14svh', '--rim': 1 },
              { '--bend': '0svh', '--rim': 0, ease: 'sine.inOut' },
              0,
            )
            .from('.caseFile > h2', { y: 32, ease: 'power1.out' }, 0);
          gsap.from('.photoStrip button', {
            yPercent: (i) => (i === 1 ? -8 : 8),
            ease: 'none',
            scrollTrigger: {
              trigger: '.lightGallery',
              start: 'top bottom',
              end: 'center center',
              scrub: true,
            },
          });
          gsap.utils
            .toArray('.chapter:not(.workflowEntry)')
            .forEach((trigger, i) => {
              gsap.from(trigger.querySelector('.swipe'), {
                xPercent: i % 2 ? -100 : 100,
                ease: 'none',
                scrollTrigger: {
                  trigger,
                  start: 'top bottom',
                  end: 'top 28%',
                  scrub: true,
                },
              });
            });
          const resize = new ResizeObserver(() => ScrollTrigger.refresh());
          resize.observe(root.current);
          return () => resize.disconnect();
        },
        root,
      );
    return () => mm.revert();
  }, []);
  const c = library[0];

  return (
    <div id="top" className="siteShell field" ref={root}>
      <div className="cursorShade" aria-hidden="true" />
      <a className="skipField" href="#content">
        Skip to content
      </a>
      <header
        className="fieldNav"
        data-floating={floating}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
        }}
      >
        <a
          className="brand"
          href="#top"
          aria-label="OpsMind, back to top of page"
        >
          <img
            src={light ? '/brand/light.svg' : '/brand/dark.svg'}
            width="166"
            height="34"
            alt="OpsMind"
          />
        </a>
        <nav
          id="fieldLinks"
          aria-label="Main"
          className={open ? 'opened' : ''}
          onClick={() => toggle(false)}
        >
          {Object.entries({
            workflow: 'Workflow',
            workspace: 'Workspace',
            memory: 'Memory',
            atlas: 'Incident Atlas',
            privacy: 'Security',
          }).map(([id, label], i) => (
            <a
              key={id}
              ref={i === 0 ? firstLink : null}
              href={'#' + id}
              aria-current={
                (current === 'solutions' ? 'memory' : current) === id
                  ? 'location'
                  : undefined
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <PowerSwitch light={light} theme={theme} />
        <Link className="enter" aria-label="Sign in to workspace" to="/login">
          Sign in
        </Link>
        <Link className="action" to="/demo">
          Try live demo
        </Link>
        <button
          aria-label="Menu"
          ref={menu}
          aria-controls="fieldLinks"
          className="fieldMenu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <main id="content" tabIndex={-1} onClick={() => toggle(false)}>
        <Cover light={light} />
        <div className="chapter workflowEntry">
          <Story />
        </div>
        <div className="night chapter">
          <div className="swipe" aria-hidden="true" />
          <Stage />
          <section className="siteSection recallShow" id="memory">
            <div>
              <small>Incident memory</small>
              <DecodeHeading emphasis="last time?">
                What worked last time?
              </DecodeHeading>
              <p>
                Compare today’s signal with the saved resolution. In this
                synthetic example, both incidents ran out of available database
                connections.
              </p>
              <Link to="/demo/memory">Browse demo memory</Link>
            </div>
            <MemoryFlow />
            <MemoryReplay incident={c} />
          </section>
          <section id="solutions" className="siteSection">
            <small>Runbook</small>
            <DecodeHeading>Check the fix before rollout.</DecodeHeading>
            <Suspense fallback={<div className="bones" />}>
              <Code c={c} />
            </Suspense>
          </section>
        </div>
        <div className="chapter">
          <div className="swipe" aria-hidden="true" />
          <Gallery />
        </div>
        <section id="privacy" className="siteSection">
          <DecodeHeading>Security & privacy</DecodeHeading>
          {[
            [
              'What can I safely enter in the demo?',
              'Use made-up service names and sample logs. Leave out customer details, passwords, API keys and production data.',
            ],
            [
              'Where are my demo changes saved?',
              "The demo saves simulated incidents in this tab's session storage. A reload keeps those changes. The saved simulation omits raw log fields.",
            ],
            [
              'How do I clear my demo changes?',
              'Choose Reset demo in the demo workspace to restore the original sample incidents in this tab. This leaves your connected workspace untouched.',
            ],
            [
              'Where does my Incident memory question go?',
              'The Ask box on this page matches your question to answers from the sample investigation in your browser. It sends no question to an AI service.',
            ],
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
        <LightGallery />
      </main>
      <footer className="endFrame">
        <DecodeHeading>Ready for the next incident?</DecodeHeading>
        <div>
          <Link className="btn primary" to="/demo">
            Interactive demo
          </Link>
        </div>
        <div>
          <b>Product</b>
          <a href="#gallery">Gallery</a>
          <a href="#atlas">Incident Atlas</a>
          <a href="#workspace">Workspace</a>
          <a href="#workflow">Workflow</a>
        </div>
        <div>
          <b>Resources</b>
          <a href="#privacy">Security & privacy</a>
          <a href="https://github.com/Srikar-Goud/OpsMind">Source on GitHub</a>
          <Link to="/login">Sign in</Link>
          <label className="ambientPreference">
            <input type="checkbox" /> Disable ambient motion
          </label>
        </div>
        <ReturnTop />
        <small>
          © {new Date().getFullYear()} OpsMind · Demo uses synthetic data only
        </small>
      </footer>
    </div>
  );
}

function ReturnTop() {
  function shuffle({ currentTarget: letter }) {
    const last = Number(letter.dataset.tone);
    const tone = Number.isInteger(last)
      ? (last + 1 + Math.floor(Math.random() * 6)) % 7
      : Math.floor(Math.random() * 7);
    letter.dataset.tone = tone;
    letter.style.setProperty('--tone', 'var(--tone' + tone + ')');
  }
  return (
    <a className="returnTop" href="#top" aria-label="OpsMind, back to top">
      <span aria-hidden="true">
        {Array.from('OpsMind', (letter) => (
          <span key={letter} onPointerEnter={shuffle}>
            {letter}
          </span>
        ))}
      </span>
    </a>
  );
}
