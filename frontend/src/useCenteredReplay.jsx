import { useState, useRef, useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// The extra scroll distance belongs to the track, so the browser keeps
// control of scrolling, keyboard navigation and reverse travel.
export default function useCenteredReplay(last, fallback = 0) {
  const ref = useRef(null);
  const [step, select] = useState(fallback);
  const [active, activate] = useState(false);
  useLayoutEffect(() => {
    if (!last || document.documentElement.classList.contains('reduce')) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const track = ref.current,
        frame = track.firstElementChild;
      function position() {
        const bar = parseFloat(
          getComputedStyle(track).getPropertyValue('--bar'),
        );
        const stats = frame.querySelector('.stats');
        const box = frame.getBoundingClientRect();
        const middle =
          stats && box.height > innerHeight - bar
            ? stats.getBoundingClientRect().top -
              box.top +
              stats.offsetHeight / 2
            : box.height / 2;
        const top = Math.max(bar, (innerHeight + bar) / 2 - middle);
        track.style.setProperty('--hold-top', top + 'px');
        return 'top ' + top + 'px';
      }
      function sync({ progress, isActive }) {
        activate(isActive);
        if (!track.matches(':focus-within'))
          select(Math.min(last, Math.floor(progress * (last + 1))));
      }
      const trigger = ScrollTrigger.create({
        trigger: track,
        start: position,
        end: () => '+=' + (track.offsetHeight - frame.offsetHeight),
        onUpdate: sync,
        onRefresh: sync,
      });
      sync(trigger);
      return () => {
        trigger.kill();
        activate(false);
        select(fallback);
        track.style.removeProperty('--hold-top');
      };
    });
    return () => media.revert();
  }, [last, fallback]);
  return [ref, step, select, active];
}
