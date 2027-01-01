import { useEffect, useRef } from 'react';
import { reduced } from './atlas/Scene';

// Match the width of the original glyph so the scramble stays inside its slot.
function glyphs(char) {
  if (/[ilItfj]/.test(char)) return 'iljI';
  if (/[MWmw]/.test(char)) return 'MWNX';
  if (/[A-Z]/.test(char)) return 'QG0X';
  return 'aeknu2v5ozx39';
}

export default function DecodeHeading({
  as: Tag = 'h2',
  children,
  emphasis,
  ready = true,
  ...props
}) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ready || reduced()) return;
    const node = ref.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const toggle = document.querySelector('.ambientPreference input');
    const letters = [...node.querySelectorAll('.decodeLetter')];
    const alphabets = letters.map((letter) => glyphs(letter.textContent));
    let tick;
    function stop() {
      clearInterval(tick);
      letters.forEach((letter) => letter.removeAttribute('data-code'));
    }
    function play() {
      if (media.matches || toggle?.checked || document.hidden) return;
      let frame = 0;
      function update() {
        if (frame >= 11 || document.hidden) return stop();
        letters.forEach((letter, i) => {
          const start = Math.floor((7 * i) / letters.length);
          if (frame < start) return;
          if (frame >= start + 4) letter.removeAttribute('data-code');
          else {
            const alphabet = alphabets[i];
            letter.dataset.code =
              alphabet[
                (frame + i * 3 + children.charCodeAt(i)) % alphabet.length
              ];
          }
        });
        frame++;
      }
      update();
      tick = setInterval(update, 56);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.45) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.45, rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(node);
    media.addEventListener('change', stop);
    toggle?.addEventListener('change', stop);
    return () => {
      observer.disconnect();
      stop();
      media.removeEventListener('change', stop);
      toggle?.removeEventListener('change', stop);
    };
  }, [ready, children]);
  const letters = (text) =>
    Array.from(text, (char, i) =>
      /[a-z]/i.test(char) ? (
        <span className="decodeLetter" key={i}>
          {char}
        </span>
      ) : (
        char
      ),
    );
  const [before, after] = emphasis ? children.split(emphasis) : [children];
  return (
    <Tag ref={ref} aria-label={children} {...props}>
      <span aria-hidden="true">
        {letters(before)}
        {emphasis && <em>{letters(emphasis)}</em>}
        {after && letters(after)}
      </span>
    </Tag>
  );
}
