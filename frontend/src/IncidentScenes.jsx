import PaymentStory from './PaymentStory';
import { Link } from 'react-router-dom';
import './incident-scenes.css';

function Responder({ x }) {
  return (
    <g transform={'translate(' + x + ' 46)'}>
      <circle cx="0" cy="0" r="11" fill="#ff995c" stroke="none" />
      <path d="M0 16 V47 L-14 74 M0 47 L15 74 M0 19 L-14 33 L-8 42" />
      <path className="reaching" d="M0 19 L16 30 L28 21" />
    </g>
  );
}

function Query() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={'translate(0 ' + i * 21 + ')'}>
          <path d="M38 29 H196" opacity=".22" strokeWidth="12" />
          <path d="M39 29 H62 M75 29 H115" strokeWidth="4" />
          <path
            d="M145 29 H180"
            stroke={i === 4 ? '#ff995c' : '#888278'}
            strokeWidth="4"
          />
        </g>
      ))}
      <g className="searchRows" stroke="#ff995c">
        <circle r="19" cx="161" cy="29" fill="#35261cce" />
        <path d="M174 43 L194 62" strokeWidth="7" />
      </g>
      <circle cx="261" cy="73" r="30" />
      <path d="M255 34H267 M261 34V42" />
      <path d="M261 73V51" className="secondHand" stroke="#ff995c" />
    </>
  );
}
function SignIn() {
  return (
    <>
      <Responder x={42} />
      <g className="loginKey" stroke="#ffb268">
        <circle cx="95" cy="73" r="11" />
        <path d="M106 73H132V80M123 73V78" />
      </g>
      <path d="M102 96 H204" strokeDasharray="3 7" opacity=".4" />
      <g className="locked">
        <path d="M235 60V44 A20 20 0 0 1 275 44V60" />
        <rect
          x="220"
          y="60"
          width="70"
          height="56"
          rx="9"
          fill="#48211e"
          stroke="#ff8e75"
        />
        <path d="M246 79L264 97M246 97L264 79" stroke="#ff8e75" />
      </g>
    </>
  );
}
function Dependency() {
  return (
    <>
      <rect x="20" y="48" width="58" height="50" rx="8" />
      <path d="M34 61 H64 M34 73 H56 M34 85H46" />
      <path
        d="M78 73H148 M175 73H211V35H258 M211 73V111H258"
        strokeDasharray="4 6"
        opacity=".55"
      />
      {[35, 111].map((y) => (
        <g key={y} transform={'translate(258 ' + y + ')'}>
          <rect x="0" y="-19" width="46" height="38" rx="6" stroke="#a59586" />
          <path d="M12 -6H34M12 6H26" stroke="#a59586" />
        </g>
      ))}
      <circle
        cx="84"
        cy="73"
        r="6"
        fill="#ffc18d"
        stroke="none"
        className="packet"
      />
      <path
        d="M149 61L173 85M149 85L173 61"
        stroke="#ff835c"
        className="noReply"
      />
    </>
  );
}
function Database() {
  return (
    <>
      <g transform="translate(229 72)">
        <path d="M-53 -36V36 A53 15 0 0 0 53 36V-36" fill="#2b2929" />
        <ellipse cy="-36" rx="53" ry="15" />
        {[-12, 12, 36].map((y, i) => (
          <g key={y}>
            <path d={'M-53 ' + y + ' a53 15 0 0 0 106 0'} />
            <circle
              cx="36"
              cy={y - 1}
              r="4"
              stroke="none"
              fill="#ff9966"
              className="dbLight"
              style={{ animationDelay: i * 0.4 + 's' }}
            />
          </g>
        ))}
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={'translate(0 ' + i * 24 + ')'}>
          <rect x="26" y="29" width="42" height="16" rx="4" stroke="#cfc4b8" />
          <path
            d="M76 37H158"
            strokeDasharray="5 6"
            className="dbLine"
            stroke="#ffa360"
          />
        </g>
      ))}
    </>
  );
}

const examples = [
  [
    'payments-api',
    'Payments',
    'All 20 connections are busy. The next payment waits until the gateway times out.',
    PaymentStory,
  ],
  [
    'orders-api',
    'Orders',
    'Checkout slows while the database works through a slow query.',
    Query,
  ],
  [
    'auth-service',
    'Sign-in',
    'The authentication service times out connecting to Redis. Users cannot sign in.',
    SignIn,
  ],
  [
    'catalog-api',
    'Catalog',
    'The catalog sends a request upstream. The inventory service does not respond in time.',
    Dependency,
  ],
  [
    'payments-db',
    'Database',
    'The payments role reaches its connection limit. PostgreSQL refuses new clients.',
    Database,
  ],
];

export default function IncidentScenes({ data, step, select }) {
  const [service, , caption, Scene] = examples[step];
  const incident = data.incident.find(
    (i) => i.service === service && i.status !== 'resolved',
  );
  if (!incident) return null;
  return (
    <section className="incidentScenes" aria-label="Active incident examples">
      <div className="sceneChoices">
        {examples.map(([name, label], i) => (
          <button
            key={name}
            aria-pressed={step === i}
            onClick={() => select(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="sceneStage" key={service}>
        <svg
          aria-hidden="true"
          viewBox={step === 0 ? '0 0 380 205' : '0 0 320 146'}
          stroke="#f6eee3"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Scene />
        </svg>
        <div>
          <div>
            <small>
              {incident.id} · {service}
            </small>
            <h3>{incident.description}</h3>
          </div>
          <div>
            <p>{caption}</p>
            {step === 0 && (
              <p className="storyNote">
                A friend suggests OpsMind. On their phone, the responder checks
                the saved fix, confirms capacity and restores checkout.
              </p>
            )}
          </div>
          <Link to={'/demo/incidents/' + incident.id}>Open incident</Link>
        </div>
      </div>
    </section>
  );
}
