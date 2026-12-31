import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { reduced } from './atlas/Scene';

function Friend({ color }) {
  return (
    <>
      <path d="M0 16V52L-14 83M0 52L15 83" />
      <g className="face">
        <circle r="16" stroke="none" fill={color} />
        <path
          className="eyes"
          stroke="#211810"
          strokeWidth="2.4"
          d="M-5 -4v2M5 -4v2"
        />
        <path
          className="smile"
          stroke="#211810"
          strokeWidth="2.4"
          d="M-6 4Q0 11 6 4"
        />
      </g>
      <path className="hand" d="M0 23L17 35L30 30" />
      <path className="free" d="M0 23L-16 33L-12 45" />
    </>
  );
}

export default function PaymentStory() {
  const root = useRef();
  useLayoutEffect(() => {
    const el = root.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const toggle = document.querySelector('.ambientPreference input');
    let context, playing = false;
    function sync() {
      context?.revert();
      if (!playing || reduced() || toggle?.checked || document.hidden) return;
      context = gsap.context(() => {
        const timeline = gsap.timeline({
          repeat: -1,
          defaults: { duration: 0.56, ease: 'sine.inOut' },
        });
        function pose(selector, d, time) {
          timeline.to(selector, { attr: { d } }, time);
        }
        function say(selector, time, duration) {
          timeline
            .fromTo(
              selector,
              { opacity: 0, scale: 0.87, transformOrigin: '50% 100%' },
              { opacity: 1, scale: 1, ease: 'power2.out' },
              time,
            )
            .to(
              selector,
              { opacity: 0, scale: 0.93, duration: 0.25 },
              time + duration,
            );
        }
        // Keep both feet on the floor as the friends lean into the high-five.
        timeline.to(
          '.pair',
          {
            scaleY: 1.036,
            transformOrigin: '50% 100%',
            repeat: 1,
            yoyo: true,
            duration: 0.75,
          },
          0,
        );
        for (const time of [1.8, 4.4, 7.9, 11.2, 14.7]) {
          timeline.to(
            '.eyes',
            {
              scaleY: 0.1,
              transformOrigin: '50% 50%',
              duration: 0.095,
              repeat: 1,
              yoyo: true,
              stagger: 0.3,
            },
            time,
          );
        }
        timeline
          .to(
            '.pal .face',
            { rotation: 12, transformOrigin: '50% 90%', duration: 0.65 },
            3.25,
          )
          .to('.pal .face', { rotation: 0 }, 5.6)
          .to('.owner .face', { rotation: 9, transformOrigin: '50% 90%' }, 7.1)
          .to('.owner .face', { rotation: 0 }, 11.95);
        pose('.hand', 'M0 23L22 16L39 -3', 0.32);
        say('.spark', 0.72, 0.6);
        pose('.hand', 'M0 23L17 35L30 30', 1.4);
        timeline
          .to('.failure', { opacity: 1, duration: 0.16 }, 2.45)
          .to('.monitor', { x: 2, repeat: 3, yoyo: true, duration: 0.13 }, 2.45)
          .to(
            '.owner',
            {
              x: -6,
              rotation: -7,
              transformOrigin: '50% 100%',
              duration: 0.44,
            },
            2.55,
          );
        pose('.owner .smile', 'M-6 8Q0 1 6 8', 2.5);
        pose('.owner .free', 'M0 23L-23 19L-13 1', 2.65);
        say('.panic', 2.65, 2.35);
        pose('.pal .free', 'M0 23L-17 10L-25 -4', 4.9);
        say('.hint', 5, 3.5);
        timeline.to('.owner', { x: 0, rotation: 0 }, 6.35);
        pose('.owner .free', 'M0 23L-16 33L-12 45', 6.4);
        pose('.owner .hand', 'M0 23L19 37L28 49', 6.6);
        timeline
          .to('.phone', { opacity: 1, duration: 0.14 }, 7)
          .to(
            '.phone',
            { y: -43, x: 1, rotation: -9, transformOrigin: '50% 50%' },
            7.15,
          );
        pose('.owner .hand', 'M0 23L16 26L29 6', 7.15);
        pose('.owner .free', 'M0 23L7 13L25 4', 7.8);
        timeline.to(
          '.owner .free',
          {
            attr: { d: 'M0 23L9 14L29 4' },
            repeat: 7,
            yoyo: true,
            duration: 0.22,
          },
          8.25,
        );
        say('.check', 8.65, 3.2);
        timeline
          .to('.failure', { opacity: 0, duration: 0.24 }, 11.85)
          .to('.phone', { y: 0, opacity: 0 }, 12.1);
        pose('.owner .smile', 'M-6 4Q0 11 6 4', 12);
        pose('.owner .hand', 'M0 23L17 35L30 30', 12.1);
        pose('.owner .free', 'M0 23L-16 33L-12 45', 12.1);
        pose('.pal .free', 'M0 23L-16 33L-12 45', 12.1);
        timeline.to(
          '.pair',
          {
            scaleY: 0.955,
            transformOrigin: '50% 100%',
            yoyo: true,
            repeat: 1,
            duration: 0.82,
          },
          12.45,
        );
        say('.relief', 12.55, 3.3);
      }, el);
    }
    // The heads enter the viewport before the scene reaches its sticky position.
    const observer = new IntersectionObserver(([entry]) => {
      playing = entry.isIntersecting;
      sync();
    });
    observer.observe(el.querySelector('.owner .face circle'));
    media.addEventListener('change', sync);
    toggle?.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      context?.revert();
      media.removeEventListener('change', sync);
      toggle?.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return (
    <g ref={root}>
      <path d="M20 187H367" opacity=".26" strokeWidth="2" />
      <g className="monitor">
        <path d="M300 150V185M270 185H330" />
        <rect
          x="235"
          y="63"
          width="130"
          height="90"
          rx="9"
          fill="#16242b"
          stroke="#85939b"
          strokeWidth="2"
        />
        <path d="M235 84H365" stroke="#85939b" strokeWidth="1" />
        <circle cx="247" cy="74" r="3" fill="#ff9857" stroke="none" />
        <g stroke="none" textAnchor="middle" fontSize="14" fontWeight="600">
          <text x="303" y="79" fill="#fff">
            Checkout
          </text>
          <text x="300" y="111" fill="#94ebbd">
            Online
          </text>
          <path d="M290 128l7 7 14-16" stroke="#94ebbd" />
          <g className="failure" opacity="0">
            <rect
              x="239"
              y="86"
              width="122"
              height="62"
              rx="6"
              fill="#472021"
            />
            <text x="300" y="114" fill="#ff9963" fontSize="23">
              502
            </text>
            <text x="300" y="135" fill="#fff">
              Pool full
            </text>
          </g>
        </g>
      </g>
      <g className="pair">
        <g transform="translate(80 102)">
          <g className="owner">
            <Friend color="#ff9857" />
          </g>
        </g>
        <g transform="translate(158 102) scale(-1 1)">
          <g className="pal">
            <Friend color="#95d8ce" />
          </g>
        </g>
      </g>
      <path
        className="spark"
        opacity="0"
        d="M119 88V74M129 92l9-9M108 92l-9-9"
        stroke="#ff955c"
      />
      <g className="phone" opacity="0">
        <rect
          x="101"
          y="133"
          width="16"
          height="26"
          rx="3"
          fill="#21323b"
          stroke="#93c4cd"
          strokeWidth="2"
        />
        <path d="M105 142h8m-8 5h5" stroke="#ff9857" strokeWidth="2" />
      </g>
      {[
        ['panic', 'Oh no! Checkout!', 80],
        ['hint', 'Try OpsMind!', 158],
        ['check', 'Capacity checked', 80],
        ['relief', 'Phew! We’re back.', 80],
      ].map(([id, label, x]) => (
        <g
          key={id}
          className={id}
          opacity="0"
          stroke="none"
          fill={id === 'hint' ? '#95d8ce' : '#ffab75'}
        >
          <rect x="4" y="13" width="208" height="43" rx="21" />
          <circle cx={x} cy="64" r="5" />
          <circle cx={x - 5} cy="75" r="3" />
          <text
            x="108"
            y="41"
            fontSize="19"
            fontWeight="650"
            textAnchor="middle"
            fill="#231911"
          >
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}
