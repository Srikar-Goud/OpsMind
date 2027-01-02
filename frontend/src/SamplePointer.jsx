import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { reduced } from './atlas/Scene';
import './sample-pointer.css';

const stops = [
  '.stats .box:nth-child(2)',
  'a.pulseRow:has(.P1)',
  '.insight h3',
  '.insight p:last-of-type',
  '.stats .box:nth-child(3)',
];

export default function SamplePointer() {
  const ref = useRef(null);
  useEffect(() => {
    const pointer = ref.current;
    const sample = pointer.parentElement;
    const toggle = document.querySelector('.ambientPreference input');
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false,
      index = 0,
      timeline,
      current;

    // Re-locate each stop because the synthetic incident list changes on scroll.
    function advance() {
      current?.classList.remove('sampleCheck');
      const bounds = sample.getBoundingClientRect();
      for (let i = 0; i < stops.length; i++) {
        const target = sample.querySelector(stops[index]);
        index = (index + 1) % stops.length;
        if (!target) continue;
        const rect = target.getBoundingClientRect();
        const y = rect.top + rect.height * 0.6;
        if (y < 78 || y > innerHeight - 32) continue;
        const x = rect.left + rect.width * 0.72 - bounds.left;
        current = target;
        timeline = gsap
          .timeline({ onComplete: advance })
          .to(pointer, {
            x,
            y: y - bounds.top,
            opacity: 1,
            duration: 0.82,
            ease: 'power2.inOut',
          })
          .call(() => target.classList.add('sampleCheck'))
          .to(pointer, { scale: 0.8, duration: 0.13, repeat: 1, yoyo: true })
          .to(
            pointer.firstElementChild,
            {
              opacity: 0,
              scale: 3.2,
              startAt: { opacity: 1, scale: 0.4 },
              duration: 0.55,
            },
            '<',
          )
          .to(pointer, { duration: 0.8 });
        return;
      }
      timeline = gsap.delayedCall(0.5, advance);
      pointer.style.opacity = 0;
    }
    function sync() {
      timeline?.kill();
      current?.classList.remove('sampleCheck');
      pointer.style.opacity = 0;
      if (
        visible &&
        !document.hidden &&
        !reduced() &&
        !toggle?.checked &&
        !sample.matches(':focus-within')
      )
        advance();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(sample);
    sample.addEventListener('focusin', sync);
    sample.addEventListener('focusout', sync);
    media.addEventListener('change', sync);
    toggle?.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      timeline?.kill();
      current?.classList.remove('sampleCheck');
      sample.removeEventListener('focusin', sync);
      sample.removeEventListener('focusout', sync);
      media.removeEventListener('change', sync);
      toggle?.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return (
    <span className="samplePointer" aria-hidden="true" ref={ref}>
      <span />
      <svg width="25" height="32" viewBox="0 0 25 32">
        <path
          d="M2 2v23l6-6 5 11 5-2-5-11h9Z"
          fill="#101010"
          stroke="white"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
