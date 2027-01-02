import DecodeHeading from './DecodeHeading';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Preview, reduced } from './atlas/Scene';
import { featured as library, catalogSize } from '../../shared/featured.js';
import './atlas-covers.css';

// Art direction only. Full titles, evidence and destinations come from the Atlas.
const covers = [
  ['timeout', 'Upstream timeout', '#fc9b53', '#621e0b'],
  ['dns', 'Stale DNS records', '#80cafa', '#003960'],
  ['scan', 'Slow MongoDB queries', '#ffef9d', '#034e39'],
  ['pool', 'Payment gateway 502', '#100906', '#ffe1c7'],
  ['locks', 'Database deadlocks', '#ffb396', '#711508'],
  ['redis', 'Redis memory limits', '#00454b', '#88f7ea'],
  ['jwt', 'Expired access tokens', '#dfc5fc', '#461b67'],
  ['disk', 'Disk capacity', '#b0fbcb', '#053d31'],
  ['queue', 'Consumer lag', '#101010', '#ffd2a4'],
  ['heap', 'Node.js memory leak', '#00180b', '#aefbb7'],
  ['oauth', 'OAuth redirect errors', '#faf2e5', '#923000'],
  ['quota', 'HTTP 429 retries', '#ffbcc5', '#790b28'],
  ['socket', 'WebSocket reconnects', '#210e69', '#fff1a0'],
  ['herd', 'Cache stampede', '#fbe2be', '#552b12'],
  ['tls', 'TLS handshake errors', '#95edfa', '#002951'],
  ['probe', 'Startup probe failures', '#101b36', '#ffbd95'],
  ['image', 'Missing entrypoint', '#84c1fc', '#042858'],
  ['tokens', 'Context limits', '#020202', '#fff1ce'],
  ['vector', 'Vector search errors', '#c6a5ec', '#29113d'],
  ['cite', 'Unknown citations', '#ffeea2', '#462410'],
  ['cors', 'Blocked origins', '#ff8876', '#560d07'],
  ['tenant', 'Tenant isolation', '#acf9da', '#0a412a'],
  ['dupe', 'Duplicate webhooks', '#222025', '#ffbc89'],
  ['threads', 'Thread exhaustion', '#fff5e9', '#740e13'],
].map(([id, label, paper, ink], i) => {
  const grid = i < 9 ? 3 : 4;
  const cell = i < 9 ? i : i - 9;
  // Keep the sampling rectangle just inside each illustrated square.
  const position = (n) => ((n + 0.008) / (grid - 0.984)) * 100 + '%';
  return {
    incident: library.find((item) => item.id === id),
    label,
    style: {
      '--stock': paper,
      '--print': ink,
      '--sheet':
        grid === 3
          ? 'url(/incident-covers.png)'
          : 'url(/incident-covers-2.png)',
      '--size': (grid / 0.984) * 100 + '%',
      '--crop': position(cell % grid) + ' ' + position(Math.floor(cell / grid)),
    },
  };
});

const initial = covers.findIndex((card) => card.incident.id === 'pool');
const stride = (el) =>
  (el.lastElementChild.offsetLeft - el.firstElementChild.offsetLeft) /
  (covers.length - 1);
const wrap = (i) => ((i % covers.length) + covers.length) % covers.length;
function center(el, i) {
  const first = el.firstElementChild;
  return (
    first.offsetLeft + (first.offsetWidth - el.clientWidth) / 2 + i * stride(el)
  );
}

export default function Gallery() {
  const rail = useRef(),
    drag = useRef(),
    suppress = useRef(false);
  const restUntil = useRef(0);
  const [current, setCurrent] = useState(initial);
  const [preview, show] = useState(null);
  useLayoutEffect(() => {
    const el = rail.current;

    const preference = document.querySelector(
      '.field .ambientPreference input',
    );
    const motion = matchMedia('(prefers-reduced-motion:reduce)');
    const cards = Array.from(el.children);
    let frame,
      visible = false,
      previous = 0,
      selected = initial,
      offset = 0,
      step,
      origin,
      radius,
      width;
    // One accessible link per case. Reposition offscreen cards by a full turn.
    function update() {
      if (!step || !radius) return;
      let cursor = (el.scrollLeft - origin + offset) / step;
      if (Math.abs(cursor) > covers.length * 0.72 && !drag.current) {
        cursor -= Math.sign(cursor) * covers.length;
        el.scrollLeft = origin + cursor * step;
      }
      const index = wrap(Math.round(cursor));
      if (index !== selected) {
        selected = index;
        setCurrent(index);
      }
      cards.forEach((card, i) => {
        const turns = Math.round((cursor - i) / covers.length);
        const d = ((i + turns * covers.length - cursor) * step) / radius;
        // Park distant cards once instead of restyling the full Atlas.
        if (Math.abs(d) > 1 + (step * 2) / radius && !card.matches(':focus')) {
          if (card.style.transform !== 'scale(0)')
            card.style.transform = 'scale(0)';
          return;
        }

        const x = Math.max(-1, Math.min(1, d));
        const angle = -x * 0.55;
        const shift = turns * step * covers.length - offset;
        card.style.transform =
          'translateX(' +
          shift +
          'px) perspective(' +
          width * 3.2 +
          'px) rotateY(' +
          angle +
          'rad) scaleX(' +
          1 / Math.cos(angle) +
          ') scaleY(' +
          (1 + 0.44 * x * x) +
          ')';
      });
    }
    function tick(now) {
      const elapsed = previous ? Math.min(50, now - previous) : 0;
      previous = now;
      if (
        now > restUntil.current &&
        !drag.current &&
        !el.matches(':focus-within, :hover')
      ) {
        offset -= elapsed * 0.044;
        const pixels = Math.trunc(offset);
        if (pixels) {
          el.scrollLeft += pixels;
          offset -= pixels;
        }
        update();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden && !reduced() && !preference?.checked)
        frame = requestAnimationFrame(tick);
    }
    function resize() {
      radius = el.clientWidth / 2;
      step = stride(el);
      width = el.firstElementChild.offsetWidth;
      origin = center(el, 0);
      el.scrollLeft = origin + selected * step;
      update();
    }
    resize();
    // Defer both illustration sheets until the rail approaches the viewport.
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.art = 'ready';
      preload.disconnect();
    }, {rootMargin:'900px 0px'});
    preload.observe(el);
    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    ro.observe(el);
    io.observe(el);
    el.addEventListener('scroll', update);
    preference?.addEventListener('change', sync);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      preload.disconnect();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', update);
      preference?.removeEventListener('change', sync);
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  function seek(i) {
    const el = rail.current;
    const cursor = (el.scrollLeft - center(el, 0)) / stride(el);
    const nearest =
      i + Math.round((cursor - i) / covers.length) * covers.length;
    el.scrollTo({
      left: center(el, nearest),
      behavior: reduced() ? 'instant' : 'smooth',
    });
  }
  function start(e) {
    restUntil.current = performance.now() + 1800;
    suppress.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = {
      card: e.target.closest('.caseJacket'),
      origin: e.clientX,
      prev: e.clientX,
      at: e.timeStamp,
      velocity: 0,
      left: rail.current.scrollLeft,
    };
  }
  function move(e) {
    const d = drag.current,
      el = rail.current;
    if (!d || !e.buttons) return;
    const delta = d.origin - e.clientX;
    if (!suppress.current) {
      if (Math.abs(delta) < 6) return;
      suppress.current = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add('pulling');
      d.card?.classList.add('lifted');
      show(null);
    }
    d.velocity =
      0.45 * d.velocity +
      (0.55 * (d.prev - e.clientX)) / Math.max(8, e.timeStamp - d.at);
    d.prev = e.clientX;
    d.at = e.timeStamp;
    el.scrollLeft = d.left + delta;
  }
  function finish(e) {
    const d = drag.current,
      el = rail.current;
    restUntil.current = performance.now() + 1800;
    drag.current = null;
    if (!d || !suppress.current) return;
    const step = stride(el);
    const momentum =
      e.timeStamp - d.at < 100
        ? Math.min(step, Math.max(-step, d.velocity * 170))
        : 0;
    const target = Math.round(
      (el.scrollLeft + momentum - center(el, 0)) / step,
    );
    d.card?.classList.remove('lifted');
    el.classList.remove('pulling');
    seek(target);
  }
  function keys(e) {
    const i = Number(
      e.target.closest('[data-slide]')?.dataset.slide ?? current,
    );
    const target = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: covers.length - 1,
    }[e.key];
    if (target == null) return;
    e.preventDefault();
    rail.current.children[wrap(target)].firstElementChild.focus({
      preventScroll: true,
    });
  }
  const active = covers[preview ?? current].incident;
  return (
    <section
      id="atlas"
      className="atlasShow"
      aria-labelledby="atlasHeading"
      aria-roledescription="carousel"
    >
      <DecodeHeading id="atlasHeading">Incident Atlas</DecodeHeading>
      <Link className="allCases" to="/demo">
        Explore all {catalogSize} walkthroughs
      </Link>
      <div
        ref={rail}
        className="atlasArc"
        style={{ '--total': covers.length }}
        role="group"
        aria-label="Incident walkthroughs. Swipe or use the left and right arrow keys."
        onKeyDown={keys}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (suppress.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
          }
          suppress.current = false;
        }}
      >
        {covers.map(({ incident, label, style }, i) => (
          <div
            key={incident.id}
            data-slide={i}
            className="caseJacket"
            style={style}
          >
            <Link
              to={'/demo/lesson/' + incident.id}
              viewTransition={!reduced()}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) {
                  seek(i);
                  show(i);
                }
              }}
              onBlur={() => show(null)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !e.buttons) show(i);
              }}
              onPointerLeave={() => show(null)}
            >
              <strong>{label}</strong>
              <span className="coverArt" aria-hidden="true" />
              {preview === i && (
                <div className="caseDiagram" aria-hidden="true">
                  <Preview c={incident} />
                </div>
              )}
              <span className="srRail">
                {incident.title}. {incident.symptom} {incident.category} /{' '}
                {incident.tech} / {incident.difficulty}
              </span>
            </Link>
          </div>
        ))}
      </div>
      <div className="caseNotes">
        <div>
          <strong>{active.title}</strong>
          <p>{active.symptom}</p>
          <small>
            {[active.category, active.tech, active.difficulty].join(' · ')}
          </small>
        </div>
      </div>
    </section>
  );
}
