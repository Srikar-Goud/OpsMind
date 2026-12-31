import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

// Project the rim of each glass plate from its own local coordinates.
function renderLayer(canvas, layer, progress, logo, pointer, daylight) {
  const ctx = canvas.getContext('2d');
  if (!canvas.width) return;
  const unit = canvas.width / 600;
  ctx.setTransform(unit, 0, 0, unit, 0, 0);
  ctx.clearRect(0, 0, 600, 420);
  ctx.translate(300, 200);
  const angle = 0.59 + progress * 0.76 + pointer.x * 0.115;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const pitch = 0.42 - progress * 0.21 + 0.04 * layer - pointer.y * 0.05;
  function project(x, z, y = 0) {
    const depth = x * sin + z * cos;
    const scale = 1100 / (1100 - depth);
    return [(x * cos - z * sin) * scale, (depth * pitch + y) * scale];
  }
  function rim(y, r = 177) {
    const path = new Path2D();
    for (let i = 0; i < 4; i++) {
      const x = i === 0 || i === 3 ? r - 23 : 23 - r;
      const z = i < 2 ? r - 23 : 23 - r;
      for (let j = 0; j <= 12; j++) {
        const t = ((i + j / 12) * Math.PI) / 2;
        path.lineTo(...project(x + 23 * Math.cos(t), z + 23 * Math.sin(t), y));
      }
    }
    path.closePath();
    return path;
  }
  function light(colors, tilt = 0) {
    const g = ctx.createLinearGradient(-245, tilt, 245, -tilt);
    colors.forEach(([position, color]) => g.addColorStop(position, color));
    return g;
  }
  const flame = layer === 1;
  const frost = daylight && !flame;
  const shine = frost
    ? light([
        [0, '#9ca6b0'],
        [0.15, '#fff'],
        [0.52, '#a5b4bd'],
        [0.64, '#fff'],
        [1, '#bcc4ca'],
      ])
    : light([
        [0, '#433d39'],
        [0.05, '#ffead2'],
        [0.16, '#715d53'],
        [0.33, '#231d1c'],
        [0.54, '#ff9048'],
        [0.61, '#fff6d9'],
        [0.65, '#4f342b'],
        [0.84, '#bb7956'],
        [0.955, '#ffeeca'],
        [1, '#403b3b'],
      ]);
  const edge = frost
    ? light([
        [0, '#abb8c1'],
        [0.09, '#ffffff'],
        [0.18, '#cdd5dc'],
        [0.55, '#e1e6ea'],
        [0.62, '#fff'],
        [0.7, '#afbecb'],
        [1, '#fff3e7'],
      ])
    : light(
        [
          [0, '#0c0a09'],
          [0.048, '#e7b696'],
          [0.08, '#141010'],
          [0.21, '#56443a'],
          [0.23, '#201d1d'],
          [0.56, '#100d0b'],
          [0.61, '#985634'],
          [0.64, '#231b17'],
          [0.87, '#090808'],
          [0.95, '#d7b194'],
          [1, '#171617'],
        ],
        -18,
      );
  function outline(y, r, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(rim(y, r));
  }
  if (flame) {
    ctx.shadowBlur = 38 * unit;
    ctx.shadowColor = '#ff5300';
    outline(8, 167, '#ff5000', 10);
    ctx.shadowBlur = 0;
  }
  if (frost) {
    ctx.save();
    ctx.shadowBlur = 26 * unit;
    ctx.shadowOffsetY = 9 * unit;
    ctx.shadowColor = '#36271755';
    ctx.fillStyle = '#fff';
    ctx.fill(rim(22));
    ctx.restore();
  }
  ctx.fillStyle = flame ? '#ff6615' : edge;
  for (let y = 22; y >= 0; y -= 2) ctx.fill(rim(y));
  for (const y of [22, 19, 5, 1])
    outline(y, 177, flame ? '#ffcb81' : shine, y === 22 ? 1.7 : 0.7);
  outline(14, 177, flame ? '#ff3500' : frost ? '#7f92a44a' : '#000a', 4);
  const face = rim(0);
  ctx.fillStyle = flame
    ? light(
        [
          [0, '#ff843a'],
          [0.3, '#842000'],
          [0.65, '#ff5c00'],
          [1, '#ffc472'],
        ],
        120,
      )
    : light(
        [
          [0, '#b89375'],
          [0.14, '#312b29'],
          [0.29, '#141315'],
          [0.53, '#292627'],
          [0.76, '#090909'],
          [0.96, '#694a3d'],
          [1, '#c08c71'],
        ],
        120,
      );
  if (frost)
    ctx.fillStyle = light(
      [
        [0, '#c9d2da'],
        [0.16, '#fff'],
        [0.43, '#edf2f6'],
        [0.58, '#ffffff'],
        [0.85, '#dfe5ec'],
        [1, '#ffebdc'],
      ],
      120,
    );
  ctx.fill(face);
  outline(0, 177, shine, 2);
  outline(0, 173, '#ffebd750');
  outline(0, 159, flame ? '#fff6be' : frost ? '#fff' : '#ffbc823b');
  ctx.save();
  ctx.clip(face);
  for (let i = -150; i <= 150; i += 10) {
    ctx.beginPath();
    ctx.moveTo(...project(-152, i));
    ctx.lineTo(...project(152, i));
    ctx.moveTo(...project(i, -152));
    ctx.lineTo(...project(i, 152));
    ctx.strokeStyle = flame ? '#fff3' : frost ? '#8595a126' : '#fff1';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  if (layer === 0 && logo.naturalWidth) {
    ctx.transform(cos, pitch * sin, -sin, cos * pitch, 0, 0);
    ctx.rotate(-0.41);
    ctx.beginPath();
    ctx.rect(-84, -60, 168, 120);
    ctx.clip();
    ctx.drawImage(logo, -84, -60, (415 * 120) / 85, 120);
  } else if (flame) {
    for (let i = 0; i < 20; i++) {
      const x = ((i % 5) - 2) * 50,
        z = (Math.floor(i / 5) - 1.5) * 50;
      ctx.beginPath();
      for (const [a, b] of [
        [-19, -19],
        [19, -19],
        [19, 19],
        [-19, 19],
      ])
        ctx.lineTo(...project(x + a, z + b));
      ctx.closePath();
      ctx.fillStyle = '#fff5b7';
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 7; i++) outline(0, 125 - i * 13, shine, 1.6);
  }
  // A narrow reflection travels across the clipped glass, independently of the rim.
  if (pointer.power > 0) {
    const x = pointer.x * 330 + layer * 24,
      y = pointer.y * 100;
    const sheen = ctx.createLinearGradient(x - 155, y + 72, x + 155, y - 72);
    sheen.addColorStop(0, 'transparent');
    sheen.addColorStop(0.38, '#ffbc8429');
    sheen.addColorStop(0.48, '#fff1d85e');
    sheen.addColorStop(0.54, '#ffdcaa1c');
    sheen.addColorStop(1, 'transparent');
    ctx.setTransform(unit, 0, 0, unit, 300 * unit, 200 * unit);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = pointer.power;
    ctx.fillStyle = sheen;
    ctx.fillRect(-300, -200, 600, 420);
  }
  ctx.restore();
}
export default function Instrument({ scene, onStep, light }) {
  const mount = useRef(null);
  useEffect(() => {
    const layers = Array.from(mount.current.children);
    const logo = new Image(415, 85);
    const camera = { position: 0.52 };
    const pointer = { x: 0, y: 0, power: 0 };
    let focalLength = 1100;
    let traveling = false;
    // Keep the glass texture and bevels on the canvas. Reproject its plane
    // for scroll instead of rebuilding paths, shadows and highlights per tick.
    function draw() {
      layers.forEach((canvas, i) =>
        renderLayer(canvas, i, 0, logo, pointer, light),
      );
      paint();
    }
    function paint() {
      const p = camera.position;
      layers.forEach((canvas, i) => {
        const distance = i - p * 2;
        const zoom = 1.04 / (1 + 0.084 * distance);
        const travel = (i - 1) * (20 + p * 25) + 3 - p * 6;
        const pitch = 0.42 + i * 0.04 - pointer.y * 0.05;
        const next = pitch - 0.21 * p;
        const cos = Math.cos(p * 0.76),
          sin = Math.sin(p * 0.76);
        const plane = [
          cos,
          sin * next,
          0,
          -sin / focalLength,
          -sin / pitch,
          (cos * next) / pitch,
          0,
          (1 - cos) / (pitch * focalLength),
          0,
          0,
          1,
          0,
          0,
          0,
          0,
          1,
        ];
        canvas.style.transform =
          'translateY(' +
          travel +
          '%) scale(' +
          zoom +
          ') matrix3d(' +
          plane.join(',') +
          ')';
        canvas.style.filter = traveling
          ? 'none'
          : 'blur(' + Math.max(0, Math.abs(distance) - 0.55) * 1.45 + 'px)';
      });
    }
    logo.onload = draw;
    logo.src = light ? '/brand/light.svg' : '/brand/dark.svg';
    const resize = new ResizeObserver(() => {
      focalLength = Math.max(1, (layers[0].clientWidth * 1100) / 600);
      const width = Math.min(
        1350,
        Math.round(layers[0].clientWidth * devicePixelRatio),
      );
      layers.forEach((canvas) => {
        canvas.style.transformOrigin = '50% 47.619%';
        canvas.width = width;
        canvas.height = width * 0.7;
      });
      draw();
    });
    resize.observe(mount.current);
    const media = gsap.matchMedia();
    if (!document.documentElement.classList.contains('reduce')) {
      media.add(
        '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)',
        () => {
          const page = scene.current.closest('.field');
          const glow = page.querySelector('.cursorShade');
          const studio = scene.current.querySelector('.studio');
          const title = studio.querySelector('h1');
          const follow = { duration: 0.48, ease: 'power3.out' };
          const left = gsap.quickTo(glow, 'x', follow);
          const top = gsap.quickTo(glow, 'y', follow);
          const intensity = gsap.quickTo(glow, 'opacity', follow);
          const sweep = gsap.quickTo(pointer, 'x', follow);
          const tilt = gsap.quickTo(pointer, 'y', follow);
          const power = gsap.quickTo(pointer, 'power', follow);
          const shift = gsap.quickTo(title, 'x', follow);
          let active = false,
            frame;
          function refresh() {
            if (!frame)
              frame = requestAnimationFrame(() => {
                frame = null;
                draw();
              });
          }
          for (const tween of [sweep, tilt, power])
            tween.tween.eventCallback('onUpdate', refresh);
          function reset() {
            sweep(0);
            tilt(0);
            power(0);
            shift(0);
            intensity(0);
            active = false;
          }
          function move(event) {
            if (event.pointerType === 'touch') return;
            const { clientX: x, clientY: y } = event;
            if (!active) gsap.set(glow, { x, y });
            active = true;
            left(x);
            top(y);
            const over = studio.getBoundingClientRect().bottom > y;
            intensity(over ? 1 : 0.32);
            const dx = over ? (2 * x) / innerWidth - 1 : 0;
            if (!over && !pointer.power && !pointer.x && !pointer.y) return;
            sweep(dx);
            tilt(over ? (2 * y) / innerHeight - 1 : 0);
            power(over ? 1 : 0);
            shift(-dx * 10);
          }
          page.addEventListener('pointermove', move);
          page.addEventListener('pointerleave', reset);
          window.addEventListener('blur', reset);
          return () => {
            page.removeEventListener('pointermove', move);
            page.removeEventListener('pointerleave', reset);
            window.removeEventListener('blur', reset);
            cancelAnimationFrame(frame);
            Object.assign(pointer, { x: 0, y: 0, power: 0 });
            glow.style.cssText = '';
            draw();
          };
        },
      );
      media.add(
        '(prefers-reduced-motion: no-preference) and (min-height: 640px)',
        () => {
          camera.position = 0;
          paint();
          const focus = gsap
            .delayedCall(0.14, () => {
              traveling = false;
              paint();
            })
            .pause();
          const motion = gsap.to(camera, {
            position: 1,
            ease: 'none',
            onUpdate: () => {
              traveling = true;
              focus.restart(true);
              paint();
            },
            scrollTrigger: {
              trigger: scene.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,

              onUpdate: ({ progress }) => onStep(Math.round(progress * 2)),
            },
          });
          return () => {
            focus.kill();
            motion.kill();
            traveling = false;
            camera.position = 0.52;
            paint();
          };
        },
      );
    }
    paint();
    return () => {
      logo.onload = null;
      resize.disconnect();
      media.revert();
    };
  }, [scene, onStep, light]);
  return (
    <div className="instrument" aria-hidden="true" ref={mount}>
      {[0, 1, 2].map((i) => (
        <canvas key={i} style={{ zIndex: 3 - i }} />
      ))}
    </div>
  );
}
