import { useRef, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Layers,
  UserRound,
  Check,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import { reduced } from './atlas/Scene';

const nodeDetails = {
  Client: ['Incoming request', 'Follow the synthetic checkout request into the service graph.'],
  Gateway: ['Request routing', 'Trace which upstream service receives the checkout request.'],
  Payments: ['Incident detected', 'Payments API reports a connection acquisition timeout and HTTP 502.'],
  Database: ['Database evidence', 'Compare connection usage and historical incidents before recommending a change.'],
};
function Pod({ x, y, label, alert = false, onInspect, children }) {
  return (
    <g className="focusNode" role="button" tabIndex={0} aria-label={'Inspect ' + label} onMouseEnter={() => onInspect(label)} onFocus={() => onInspect(label)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspect(label); } }} transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse
        cy="56"
        rx="105"
        ry="40"
        fill={alert ? 'url(#alarmShade)' : 'url(#shade)'}
        opacity=".34"
      />
      <path
        d="M-69 0L68 0V30Q68 39 55 43L29 55Q21 58 11 56L-57 42Q-69 40-69 30Z"
        fill={alert ? 'url(#errorWall)' : 'url(#wall)'}
        stroke="white"
        strokeWidth="1.4"
      />
      <path
        className={alert ? 'alarm' : ''}
        d="M-62 -9L-25 -24Q-19-27-9-25L58-12Q77-8 64 1L28 19Q19 23 9 21L-60 8Q-78 3-62-9Z"
        fill={alert ? '#ffe2da' : 'url(#porcelain)'}
        stroke="white"
        strokeWidth="2.6"
      />
      {children}
      <text
        x="-24"
        y="32"
        transform="skewY(11)"
        fontSize="13.5"
        fontWeight="720"
        textAnchor="middle"
        fill={alert ? '#752d24' : '#202a36'}
      >
        {label}
      </text>
    </g>
  );
}
export default function Infrastructure() {
  const holder = useRef();
  const [focus, inspect] = useState('Payments');
  useEffect(() => {
    const el = holder.current;
    let visible = false;
    function syncPlayback() {
      el.classList.toggle('inSight', visible && !document.hidden);
    }
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    document.addEventListener('visibilitychange', syncPlayback);
    view.observe(el);
    let frame;
    function move(e) {
      if (
        !el.classList.contains('inSight') ||
        reduced() ||
        e.pointerType === 'touch'
      )
        return;
      const x = e.clientX / innerWidth - 0.5,
        y = e.clientY / innerHeight - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--dx', x * 32 + 'px');
        el.style.setProperty('--dy', y * 25 + 'px');
      });
    }
    window.addEventListener('pointermove', move);
    return () => {
      view.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return (
    <div ref={holder} className="machine">
      <svg
        viewBox="0 0 820 584"
        role="img"
        aria-label="Illustrative payment failure. A request travels through the gateway to the payments API. A historical record points to a pool capacity check."
      >
        <defs>
          {Object.entries({
            wall: ['#96a3b1', '#e8e9e6', '#c3cbd1', '#5b6a7c'],
            porcelain: ['#526171', '#303b49', '#202a36'],
            errorWall: ['#f9907b', '#fff6f3', '#ffdcd6', '#ed856d'],
            metal: ['#101923', '#46586b', '#283646', '#111923'],
            edge: ['#ffcca7', '#e46d35', '#ff9d6f', '#c55322'],
            ground: ['#d1d6da', '#fffdf9', '#a4b2bd'],
            panel: ['#18212b', '#263443', '#202a36'],
          }).map(([id, colors]) => (
            <linearGradient
              id={id}
              key={id}
              x2="100%"
              y2={id === 'ground' || id === 'porcelain' ? '100%' : '0%'}
            >
              {colors.map((c, i) => (
                <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
              ))}
            </linearGradient>
          ))}
          {['shade', 'alarmShade'].map((id) => (
            <radialGradient key={id} id={id}>
              <stop
                offset="0"
                stopColor={id === 'shade' ? '#152231' : '#f4674a'}
              />
              <stop
                offset="1"
                stopColor={id === 'shade' ? '#152231' : '#f4674a'}
                stopOpacity="0"
              />
            </radialGradient>
          ))}
          <path
            id="slab"
            d="M64 342L335 205Q359 193 389 200L765 282Q808 293 777 312L522 449Q496 464 465 456L72 379Q29 368 64 342Z"
          />
          <path
            id="pipe"
            d="M101 240Q151 206 202 221L297 239L477 266L665 308"
          />
        </defs>
        <g className="farLayer">
          {[285, 232, 179].map((r) => (
            <circle
              key={r}
              cx="421"
              cy="306"
              r={r}
              stroke="#8595a6"
              strokeDasharray={r === 232 ? '2 6' : undefined}
              strokeWidth="1"
              fill="#6c839a"
              fillOpacity=".055"
              strokeOpacity=".35"
            />
          ))}
          <g className="hoverA" transform="translate(130 99) skewY(-13)">
            <rect
              width="128"
              height="83"
              rx="14"
              fill="url(#edge)"
              opacity=".35"
              stroke="#faffff"
              strokeWidth="3"
            />
            <path
              d="M14 58Q32 20 45 40T77 32T114 12"
              stroke="white"
              strokeWidth="4"
              fill="none"
            />
          </g>
          <g className="hoverB" transform="translate(685 158) skewY(-18)">
            <rect width="103" height="71" rx="12" fill="#536a81" opacity=".3" />
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x="13"
                y={13 + 12 * i}
                width={70 - (i % 2) * 23}
                height="5"
                fill="white"
                rx="2"
              />
            ))}
          </g>
        </g>
        <g className="middleLayer">
          <ellipse
            cx="412"
            cy="431"
            rx="408"
            ry="150"
            fill="url(#shade)"
            opacity=".36"
          />
          {[62, 47, 39, 28, 19, 0].map((y, i) => (
            <use
              key={y}
              href="#slab"
              y={y}
              stroke={i === 2 ? '#fda273' : '#fff'}
              strokeWidth={i === 2 ? 6 : 1}
              fill={
                [
                  'url(#wall)',
                  'url(#metal)',
                  'url(#edge)',
                  'url(#metal)',
                  'url(#wall)',
                  'url(#ground)',
                ][i]
              }
            />
          ))}
          <path
            d="M194 278L604 366M340 426L605 287M130 316L531 405"
            stroke="#9ca7b1"
            fill="none"
          />
          <use href="#pipe" stroke="#e46d35" strokeWidth="10" fill="none" />
          <use
            href="#pipe"
            stroke="white"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="7 27"
            className="flowPipe"
          />
          <g className="focusNode" role="button" tabIndex={0} aria-label="Inspect Client" onMouseEnter={() => inspect('Client')} onFocus={() => inspect('Client')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspect('Client'); } }} transform="translate(38 203) skewY(-12)">
            <rect
              x="-8"
              y="-6"
              width="106"
              height="101"
              rx="16"
              fill="url(#wall)"
            />
            <rect
              width="106"
              height="100"
              rx="16"
              stroke="white"
              strokeWidth="2"
              fill="url(#porcelain)"
            />
            <UserRound x="34" y="14" width="39" height="39" stroke="#ff975d" />
            <text
              x="53"
              y="78"
              textAnchor="middle"
              fontWeight="700"
              fill="#fffdf9"
            >
              Client
            </text>
          </g>
          <Pod x={276} y={206} label="Gateway" onInspect={inspect}>
            <Layers
              x="-22"
              y="-24"
              width="44"
              height="44"
              stroke="#ff975d"
              transform="scale(1 .66)"
            />
          </Pod>
          <Pod x={470} y={235} label="Payments" alert onInspect={inspect}>
            <AlertTriangle
              x="-19"
              y="-20"
              width="38"
              height="38"
              stroke="#dd4327"
              transform="scale(1 .78)"
            />
          </Pod>
          <Pod x={673} y={289} label="Database" onInspect={inspect}>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={'translate(0 ' + (-24 - i * 20) + ')'}>
                <path d="M-39 0V19A39 14 0 0 0 39 19V0Z" fill="url(#metal)" />
                <ellipse
                  rx="39"
                  ry="14"
                  fill={i === 2 ? '#aab7c4' : '#35485e'}
                  stroke="#e9f1f7"
                  strokeWidth="2"
                />
              </g>
            ))}
          </Pod>
          <path
            d="M470 211V129"
            stroke="#e75b41"
            strokeWidth="5"
            strokeDasharray="6 8"
            className="alarmWire"
          />
          <path
            d="M451 287Q451 335 396 325T334 375"
            fill="none"
            stroke="#e46d35"
            strokeWidth="8"
          />
          <path
            d="M451 287Q451 335 396 325T334 375"
            fill="none"
            stroke="white"
            strokeWidth="4"
            strokeDasharray="7 27"
            className="flowPipe"
          />
        </g>
        <g className="nearLayer">
          <g transform="translate(401 38) skewY(9)">
            <g className="hoverB focusNode">
              <ellipse
                cx="122"
                cy="47"
                rx="191"
                ry="90"
                fill="url(#alarmShade)"
                opacity=".42"
              />
              <rect
                width="244"
                height="91"
                rx="16"
                fill="#fff4f1"
                stroke="#f77c65"
                strokeWidth="2"
              />
              <AlertTriangle
                x="15"
                y="15"
                width="30"
                height="30"
                stroke="#cf4025"
              />
              <text fill="#53221d" x="57" y="28" fontWeight="700">
                Payments API
              </text>
              <text x="57" y="51" fill="#53221d" fontSize="15">
                Pool acquisition timeout
              </text>
              <text x="57" y="74" fill="#ad3321" fontSize="15">
                HTTP 502 · P1
              </text>
            </g>
          </g>
          <g transform="translate(148 308) rotate(6)">
            <g className="hoverA focusNode">
              <ellipse
                cx="206"
                cy="144"
                rx="274"
                ry="127"
                fill="url(#shade)"
                opacity=".49"
              />
              <rect
                width="400"
                height="204"
                rx="18"
                fill="#303b49"
                stroke="#536375"
                strokeWidth="2"
              />
              <path
                d="M18 0H140V204H18Q0 204 0 186V18Q0 0 18 0"
                fill="url(#panel)"
              />
              <Activity stroke="#ff945d" x="16" y="13" />
              <text x="48" y="30" fontWeight="700" fill="white">
                OpsMind
              </text>
              {['Observe', 'Recall', 'Reflect', 'Reason', 'Learn'].map(
                (v, i) => (
                  <g transform={'translate(0 ' + (61 + 30 * i) + ')'} key={v}>
                    <Check
                      x="18"
                      y="-14"
                      width="16"
                      height="16"
                      stroke="#c6d0dc"
                    />
                    <text x="46" fill="white" fontSize="14">
                      {v}
                    </text>
                  </g>
                ),
              )}
              <rect
                x="156"
                y="16"
                rx="11"
                width="225"
                height="64"
                fill="#fff"
                opacity=".9"
              />
              <ShieldCheck
                stroke="#344960"
                x="167"
                y="33"
                width="28"
                height="28"
              />
              <text
                x="205"
                y="42"
                fill="#202a36"
                fontWeight="700"
                fontSize="15"
              >
                Historical match
              </text>
              <text x="205" y="62" fill="#435369" fontSize="14">
                INC-001 · Demo
              </text>
              <path
                d="M166 99H270M289 99H364M166 110H249M289 110H340"
                stroke="#91a1b1"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <rect
                x="156"
                y="127"
                rx="11"
                className="recoverySignal"
                width="225"
                height="62"
                fill="#d8efdf"
              />
              <Check x="166" y="144" stroke="#006c46" width="28" height="28" />
              <text
                x="205"
                y="151"
                fill="#074838"
                fontWeight="700"
                fontSize="15"
              >
                Recorded fix
              </text>
              <text x="205" y="173" fill="#134f3d" fontSize="14">
                Pool size 20 → 50
              </text>
            </g>
          </g>
        </g>
      </svg>
      <aside className="nodeInspector" aria-label="Infrastructure component details" aria-live="polite">
        <small>EXPLORE THE SYSTEM · DEMO</small>
        <strong>{nodeDetails[focus][0]}</strong>
        <p>{nodeDetails[focus][1]}</p>
        <div className="nodeInspectorSteps" role="group" aria-label="Inspect a service">
          {Object.keys(nodeDetails).map((name) => (
            <button key={name} type="button" aria-pressed={focus === name} onClick={() => inspect(name)}>{name}</button>
          ))}
        </div>
      </aside>
    </div>
  );
}
