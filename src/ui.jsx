import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { X } from 'lucide-react';
gsap.registerPlugin(useGSAP);
export const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Logo() {
  return (
    <a className="brand" href="#" aria-label="OpsMind home">
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
      >
        {[0, 60, 120].map((a) => (
          <ellipse
            key={a}
            cx="20"
            cy="20"
            rx="18"
            ry="8.5"
            transform={'rotate(' + a + ' 20 20)'}
          />
        ))}
      </svg>
      OpsMind
    </a>
  );
}
export function Button({ href, children, className = '', ...props }) {
  const Tag = href ? 'a' : 'button';
  return (
    <Tag
      href={href}
      className={'btn primary ' + className}
      onPointerMove={(e) => {
        if (reduced() || e.pointerType !== 'mouse') return;
        let r = e.currentTarget.getBoundingClientRect();
        gsap.to(e.currentTarget, {
          x: (e.clientX - r.x - r.width / 2) * 0.065,
          y: (e.clientY - r.y - r.height / 2) * 0.1,
          duration: 0.24,
          overwrite: true,
        });
      }}
      onPointerLeave={(e) =>
        gsap.to(e.currentTarget, {
          x: 0,
          y: 0,
          duration: 0.22,
          overwrite: true,
        })
      }
      {...props}
    >
      {children}
    </Tag>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="pad stack">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export const date = (d) =>
  new Date(d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
