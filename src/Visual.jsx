import React, {
  lazy,
  Suspense,
  useRef,
  useEffect,
  useState,
  Component,
} from 'react';
import { nodes, edges, path, random } from './topology';
import { reduced } from './ui';
let supported;
function canRender() {
  if (supported === undefined) {
    const context = document.createElement('canvas').getContext('webgl2');
    supported = !!context;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return supported;
}
const Space = lazy(() => import('./Space'));
// Draw the fine dust once. The foreground stars morph independently in 3D.
function Dust({ step }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      g = el.getContext('2d'),
      r = random(),
      tau = Math.PI * 2;
    el.width = el.height = Math.min(
      1500,
      Math.max(1, Math.ceil(el.clientWidth * Math.min(devicePixelRatio, 1.5))),
    );
    g.scale(el.width / 1000, el.height / 1000);
    g.translate(500, 500);
    g.globalCompositeOperation = 'lighter';
    function star(x, y, s, color, alpha) {
      g.globalAlpha = alpha;
      g.fillStyle = color;
      g.fillRect(x, y, s, s);
    }
    function glow(x, y, s, color) {
      const f = g.createRadialGradient(x, y, 0, x, y, s);
      f.addColorStop(0, color);
      f.addColorStop(1, 'transparent');
      g.fillStyle = f;
      g.globalAlpha = 1;
      g.fillRect(x - s, y - s, 2 * s, 2 * s);
    }
    glow(0, 0, 465, '#41279d55');
    for (let i = 0; i < 2900; i++)
      star(
        r() * 1000 - 500,
        r() * 1000 - 500,
        r() * 2,
        r() > 0.84 ? '#ff4c51' : '#b3bcde',
        r() ** 3 * 0.76,
      );
    g.rotate(-0.46);
    for (let i = 0; i < 155; i++) {
      let rad = 136 + r() ** 1.8 * 335,
        shift = r() * tau;
      g.beginPath();
      for (let j = 0; j <= 220; j++) {
        const a = (j / 220) * tau,
          d =
            rad *
            (1 +
              0.08 * Math.sin(3 * a + rad / 57) +
              0.04 * Math.cos(5 * a + shift));
        const x = Math.cos(a) * d,
          y = Math.sin(a) * d * 0.75 + Math.cos(a * 2 + rad / 92) * 42;
        if (!j) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.globalAlpha = 0.02 + 0.11 * r() ** 3;
      g.strokeStyle = rad > 300 ? '#7855eb' : '#b396ff';
      g.lineWidth = 0.9;
      g.stroke();
    }
    for (let i = 0; i < 31000; i++) {
      const a = r() * tau,
        d = 135 + Math.pow(r(), 1.5) * 305,
        rad =
          d *
            (1 +
              0.08 * Math.sin(3 * a + d / 57) +
              0.04 * Math.cos(5 * a + d / 54)) +
          (r() - 0.5) * r() * 125;
      const x = Math.cos(a) * rad,
        y = Math.sin(a) * rad * 0.75 + Math.cos(a * 2 + d / 92) * 42,
        hot = r() < 0.025;
      star(
        x,
        y,
        0.5 + 2.4 * r() ** 5,
        hot ? '#ff493e' : r() < 0.25 ? '#dddfff' : '#8863ff',
        r() ** 2 * (1 - d / 670),
      );
      if (i % 241 === 0) {
        glow(x, y, 14, hot ? '#ff2100bd' : '#734cffbc');
        glow(x, y, 4, '#d7c6ff');
      }
    }
  }, []);
  return (
    <>
      <canvas ref={ref} className={'dust s' + step} />
      <svg className="stars" viewBox="0 0 100 100">
        <polyline
          points={path.slice(0, [1, 4, 5, 7, 7][step]).join(' ')}
          fill="none"
          stroke={step === 4 ? '#67eaba' : '#b69bff'}
          strokeWidth=".16"
        />
        {path.map(([x, y], i) => (
          <g
            key={i}
            transform={'translate(' + x + ' ' + y + ')'}
            fill={i ? '#d2c1ff' : step === 4 ? '#63edb3' : '#ff493e'}
            opacity={i && step === 0 ? 0.35 : 1}
          >
            <circle r={i ? 0.4 : 0.9} />
            <circle
              r={i ? 1.6 : 4}
              fill="none"
              stroke="currentColor"
              strokeWidth=".1"
            />
            {!i && (
              <circle
                r="8"
                fill="none"
                stroke="currentColor"
                strokeDasharray="1 1"
                strokeWidth=".1"
              />
            )}
          </g>
        ))}
      </svg>
    </>
  );
}
class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Map({ incident, time }) {
  const resolved = incident.status === 'resolved';
  return (
    <svg viewBox="0 0 100 50" className="map">
      {edges.map(([a, b], i) => {
        const [, x, y] = nodes[a],
          [, xx, yy] = nodes[b],
          t = (time / 3 + i / 5) % 1,
          f = b === 2 && !resolved ? 1 - Math.abs(t * 2 - 1) : t;
        return (
          <g key={i}>
            <line
              x1={x}
              y1={y / 2}
              x2={xx}
              y2={yy / 2}
              stroke="#625988"
              strokeDasharray="1 1"
              strokeWidth=".32"
            />
            <circle
              cx={x + (xx - x) * f}
              cy={(y + (yy - y) * f) / 2}
              r=".65"
              fill="#d4ceff"
            />
          </g>
        );
      })}
      {nodes.map(([name, x, y], i) => (
        <g key={name} transform={'translate(' + x + ' ' + y / 2 + ')'}>
          <circle
            r="4.2"
            fill="#13152c"
            stroke={i === 2 ? (resolved ? '#62e9ad' : '#ff555c') : '#9284f6'}
            strokeWidth=".4"
          />
          <text y="8" textAnchor="middle" fill="#e2e4fa" fontSize="2.45">
            {i === 2 ? incident.service.slice(0, 16) : name}
          </text>
        </g>
      ))}
    </svg>
  );
}
export default function Visual({ mode, step = 0, ...props }) {
  const ref = useRef(),
    [visible, set] = useState(false);
  useEffect(() => {
    if (reduced() || !window.WebGL2RenderingContext || !canRender()) return;
    const observer = new IntersectionObserver(([entry]) =>
      set(entry.isIntersecting),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={'visual ' + mode + ' phase' + step}>
      {mode === 'signal' ? (
        <Dust step={step} />
      ) : mode === 'orb' ? (
        <div className="orbBase" />
      ) : (
        <Map {...props} />
      )}
      {visible && (
        <Boundary>
          <Suspense fallback={null}>
            <Space mode={mode} step={step} {...props} />
          </Suspense>
        </Boundary>
      )}
    </div>
  );
}
