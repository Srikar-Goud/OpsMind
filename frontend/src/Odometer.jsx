import { useEffect, useRef, useState } from 'react';
import './odometer.css';

// The original value stays in the document for copying and assistive technology.
// Keep each wheel keyed by its place, even when a new leading digit appears.
export default function Odometer({ value }) {
  const root = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setReady(true);
    });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  const text = String(value);
  return (
    <span className="odometer" ref={root} data-ready={ready}>
      {text}
      <span className="rollingValue" aria-hidden="true">
        {Array.from(text, (char, i) => {
          const place = text.length - i - 1;
          if (!/\d/.test(char)) return <span key={place} data-char={char} />;
          return (
            <span
              className="digitWindow"
              key={place}
              style={{
                '--digit': Number(char),
                '--delay': Math.min(5, i) * 38 + 'ms',
              }}
            >
              <span className="digitWheel" />
            </span>
          );
        })}
      </span>
    </span>
  );
}
