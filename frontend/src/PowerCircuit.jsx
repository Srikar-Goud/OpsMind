// Each junction grows from an already connected neighbour. Overscan the edges
// so even the farthest corner is behind the copper field at the handoff.
function grow(x, y, width, height) {
  const pitch = Math.max(46, Math.sqrt((width * height) / 245));
  const cols = Math.ceil(width / pitch);
  const rows = Math.ceil(height / pitch);
  const origin = { x, y, distance: 0, weight: 1 };
  const points = [];
  const grid = [];
  for (let j = 0; j <= rows; j++) {
    grid[j] = [];
    for (let i = 0; i <= cols; i++) {
      const jitter = () => (Math.random() - 0.5) * pitch * 0.48;
      const px = (i * width) / cols + jitter();
      const py = (j * height) / rows + jitter();
      const point = {
        i,
        j,
        x: px,
        y: py,
        distance: Math.hypot(px - x, py - y),
        weight: 1,
      };
      grid[j][i] = point;
      points.push(point);
    }
  }
  points.sort((a, b) => a.distance - b.distance);
  const far = points.at(-1).distance;
  for (const point of points) {
    let parent = origin;
    let best = Infinity;
    if (point.distance > pitch * 1.25) {
      for (let j = point.j - 1; j <= point.j + 1; j++) {
        for (let i = point.i - 1; i <= point.i + 1; i++) {
          const near = grid[j]?.[i];
          if (!near || near.distance >= point.distance) continue;
          const length = Math.hypot(point.x - near.x, point.y - near.y);
          const cost = near.distance + length * (0.85 + Math.random() * 0.38);
          if (cost < best) {
            best = cost;
            parent = near;
          }
        }
      }
    }
    point.parent = parent;
  }
  for (const point of points) {
    point.distance /= far;
  }
  // Count downstream branches to taper each wire from trunk to tip.
  for (let i = points.length - 1; i >= 0; i--) {
    const point = points[i];
    point.parent.weight += point.weight;
  }
  return { points, pitch, far };
}

const unit = (n) => Math.min(1, Math.max(0, n));
function ease(t) {
  t = unit(t);
  return t * t * (3 - 2 * t);
}

// Single canvas, no layout reads or React renders during the pulse.
export function powerCircuit(canvas, contact, light, switchTheme, finish) {
  const ctx = canvas.getContext('2d');
  const rect = contact.getBoundingClientRect();
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!ctx || !w || !h) {
    switchTheme();
    finish();
    return;
  }
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  const scale = Math.min(devicePixelRatio, 1.6, Math.sqrt(1650000 / (w * h)));
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  ctx.scale(canvas.width / w, canvas.height / h);
  ctx.lineCap = 'round';
  const { points, pitch, far } = grow(x, y, w, h);
  const glow = document.createElement('canvas');
  glow.width = glow.height = 96;
  const lamp = glow.getContext('2d');
  const halo = lamp.createRadialGradient(48, 48, 0, 48, 48, 48);
  halo.addColorStop(0, '#fff6d3');
  halo.addColorStop(0.09, '#ffb052');
  halo.addColorStop(0.38, '#ff650952');
  halo.addColorStop(1, '#ef541000');
  lamp.fillStyle = halo;
  lamp.fillRect(0, 0, 96, 96);
  const cover = ctx.createRadialGradient(x, y, 0, x, y, Math.hypot(w, h));
  cover.addColorStop(0, light ? '#49200e' : '#ffe0bf');
  cover.addColorStop(0.57, light ? '#1a1210' : '#fff9f2');
  cover.addColorStop(1, light ? '#100d0b' : '#ffefe3');

  function line(a, b, width, color) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function draw(progress) {
    ctx.clearRect(0, 0, w, h);
    const front = progress * 1.34;
    // Merge the saturated interior into one fill. Only the advancing edge
    // needs the more expensive overlapping strokes.
    ctx.fillStyle = cover;
    if (progress === 1) {
      ctx.fillRect(0, 0, w, h);
    } else {
      const interior = Math.max(0, front - 0.29);
      ctx.beginPath();
      ctx.arc(x, y, interior * far, 0, 2 * Math.PI);
      ctx.fill();
      for (const node of points) {
        if (node.distance < interior) continue;
        if (node.distance > front) break;
        const fill = ease((front - node.distance - 0.04) / 0.26);
        if (fill) line(node.parent, node, pitch * 2.5 * fill, cover);
      }
    }
    for (const node of points) {
      const a = node.parent;
      if (front <= a.distance) continue;
      const t = unit((front - a.distance) / (node.distance - a.distance));
      const end = { x: a.x + (node.x - a.x) * t, y: a.y + (node.y - a.y) * t };
      const width = 0.65 + 0.24 * Math.sqrt(node.weight);
      const energy = 1 - ease((front - node.distance) / 0.21);
      ctx.globalAlpha = 0.28 + 0.72 * energy;
      line(a, end, width * 3, light ? '#ff6a1633' : '#c9511524');
      line(a, end, width, light ? '#ff954b' : '#b5470d');
      if (node.weight > 4)
        line(a, end, width * 0.33, light ? '#ffe7b0' : '#ff9a4b');
      ctx.globalAlpha = 1;
      if (energy) {
        const size = (22 + width * 9) * energy;
        ctx.drawImage(glow, end.x - size / 2, end.y - size / 2, size, size);
      }
      if (node.weight === 1 || energy) {
        ctx.fillStyle = light ? '#ffe6b3' : '#973508';
        ctx.beginPath();
        ctx.arc(end.x, end.y, 1 + energy * 1.4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.drawImage(glow, x - 48, y - 48, 96, 96);
  }
  let frame, start, covered;
  function tick(now) {
    start ??= now;
    const progress = unit((now - start) / 800);
    draw(progress);
    if (progress === 1) {
      covered = now;
      frame = requestAnimationFrame(reveal);
    } else frame = requestAnimationFrame(tick);
  }
  let switched = false;
  function commit() {
    if (switched) return;
    switched = true;
    switchTheme();
  }
  function reveal(now) {
    commit();
    const t = unit((now - covered) / 410);
    canvas.style.opacity = 1 - ease(t);
    if (t === 1) finish();
    else frame = requestAnimationFrame(reveal);
  }
  function complete() {
    cancelAnimationFrame(frame);
    commit();
    finish();
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', complete);
  document.addEventListener('visibilitychange', complete);
  window.addEventListener('resize', complete);
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', complete);
    document.removeEventListener('visibilitychange', complete);
    window.removeEventListener('resize', complete);
  };
}
