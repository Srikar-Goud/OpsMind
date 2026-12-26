import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Tile } from './atlas/Atlas';
import { reduced } from './atlas/Scene';
import { library } from '../../shared/library.js';

const Lesson = memo(({ incident }) => (
  <Tile c={incident} to={'/demo/lesson/' + incident.id} />
));
const stride = (el) => el.children[1].offsetLeft - el.children[0].offsetLeft;

// Native touch scrolling and CSS snap. Only mouse dragging needs momentum.
export default function Gallery() {
  const rail = useRef(),
    drag = useRef(),
    suppress = useRef(false);
  const [first, setFirst] = useState(0);
  const [count, setCount] = useState(3);
  useEffect(() => {
    const el = rail.current;
    let frame;
    function update() {
      const step = stride(el);
      if (!step) return;
      const visible = Math.max(1, Math.round(el.clientWidth / step));
      setFirst(
        Math.max(
          0,
          Math.min(library.length - visible, Math.round(el.scrollLeft / step)),
        ),
      );
      setCount(visible);
      // Visible depth/parallax is tied to actual rail position, including touch momentum.
      // It is cosmetic; the 24 educational preview definitions are never modified.
      const mid = el.scrollLeft + el.clientWidth / 2;
      const still = reduced();
      for (const slide of el.children) {
        const position = (slide.offsetLeft + slide.offsetWidth / 2 - mid) / Math.max(1, el.clientWidth);
        if (Math.abs(position) > 1.5) continue;
        const direction = Math.max(-1, Math.min(1, position));
        slide.style.setProperty('--rail-parallax', (still ? 0 : -direction * 18) + 'px');
        slide.style.setProperty('--rail-depth-y', (still ? 0 : Math.abs(direction) * 8) + 'px');
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    el.addEventListener('scroll', schedule);
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  function seek(index) {
    const el = rail.current;
    el.scrollTo({
      left: Math.max(0, Math.min(library.length - count, index)) * stride(el),
      behavior: reduced() ? 'instant' : 'smooth',
    });
  }
  function start(e) {
    suppress.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = {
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
    drag.current = null;
    if (!d || !suppress.current) return;
    const step = stride(el);
    const momentum =
      e.timeStamp - d.at < 100
        ? Math.min(step, Math.max(-step, d.velocity * 170))
        : 0;
    const target = Math.round((el.scrollLeft + momentum) / step);
    el.classList.remove('pulling');
    seek(target);
  }
  function keys(e) {
    const current = e.target.closest('[data-slide]');
    const i = current ? Number(current.dataset.slide) : first;
    const target = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: library.length - 1,
    }[e.key];
    if (target == null) return;
    e.preventDefault();
    if (current) rail.current.focus({ preventScroll: true });
    seek(target);
  }
  return (
    <section
      className="siteSection"
      id="atlas"
      aria-label="Incident Atlas"
      aria-roledescription="carousel"
    >
      <div className="shelfHead">
        <div>
          <small>Incident Atlas</small>
          <h2>See how systems fail.</h2>
        </div>
        <div>
          <button
            aria-label="Previous incidents"
            onClick={() =>
              seek(first === 0 ? library.length - count : first - 1)
            }
          >
            <ArrowLeft />
          </button>{' '}
          <button
            aria-label="Next incidents"
            onClick={() =>
              seek(first >= library.length - count ? 0 : first + 1)
            }
          >
            <ArrowRight />
          </button>
        </div>
      </div>
      <div
        className="lessonRail"
        role="group"
        tabIndex={0}
        aria-label="Walkthroughs. Use left and right arrows to browse."
        ref={rail}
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
        {library.map((incident, i) => (
          <div
            key={incident.id}
            data-slide={i}
            role="group"
            aria-label={i + 1 + ' of ' + library.length}
            aria-hidden={i < first || i >= first + count}
            inert={i < first || i >= first + count ? '' : undefined}
          >
            {i >= first - 2 && i < first + count + 2 && (
              <Lesson incident={incident} />
            )}
          </div>
        ))}
      </div>
      <span className="srRail" aria-live="polite">
        {library[first]?.title}
      </span>
      <Link className="btn" to="/demo">
        Explore all {library.length} walkthroughs <ArrowRight />
      </Link>
    </section>
  );
}
