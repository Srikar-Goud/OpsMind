import DecodeHeading from './DecodeHeading';
import { useRef, useState } from 'react';
import { X } from 'lucide-react';

const frames = [
  [
    'Request trace',
    'Copper-lit fiber optics',
    'The payments gateway returned HTTP 502 after the API timed out waiting for a database connection.',
    '#workflow',
  ],
  [
    'Connection pool',
    'A grid of amber glass switches',
    'The log showed 20 active connections out of 20. A responder checked for leaks and slow transactions before changing capacity.',
    '#workspace',
  ],
  [
    'Incident memory',
    'Layers of edge-lit smoked glass',
    'A restart had failed in the earlier case. The responder verified database capacity before raising the pool limit to 50.',
    '#memory',
  ],
];

export function Closeup({ index }) {
  return (
    <span
      className={'closeup shot' + index}
      role="img"
      aria-label={frames[index][1]}
    />
  );
}

export default function LightGallery() {
  const modal = useRef(null);
  const [index, set] = useState(0);
  const [title, , description, href] = frames[index];
  const next = (direction) =>
    set((current) => (current + direction + frames.length) % frames.length);
  function open(i) {
    set(i);
    modal.current.showModal();
  }
  return (
    <section
      className="lightGallery"
      aria-labelledby="galleryTitle"
      id="gallery"
    >
      <div className="photoStrip">
        {frames.map(([name], i) => (
          <button
            key={name}
            aria-label={'Open ' + name}
            onClick={() => open(i)}
          >
            <Closeup index={i} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <h2 id="galleryTitle">
        <DecodeHeading as="button" onClick={() => open(0)}>
          View gallery
        </DecodeHeading>
      </h2>
      <dialog
        className="lightRoom"
        ref={modal}
        aria-labelledby="frameTitle"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') next(-1);
          if (e.key === 'ArrowRight') next(1);
        }}
      >
        <button
          className="closeLight"
          aria-label="Close gallery"
          onClick={() => modal.current.close()}
        >
          <X />
        </button>
        <div className="lightImage" key={title}>
          <Closeup index={index} />
        </div>
        <div className="lightCopy">
          <div aria-live="polite">
            <small>Payments incident · Synthetic example</small>
            <h3 id="frameTitle">{title}</h3>
            <p>{description}</p>
            <a href={href} onClick={() => modal.current.close()}>
              Explore evidence
            </a>
          </div>
          <div className="selector">
            <button aria-label="Previous image" onClick={() => next(-1)}>
              Previous
            </button>
            <button aria-label="Next image" onClick={() => next(1)}>
              Next
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
