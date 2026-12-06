// Footer: two hands drawn in pixels reach for each other. Left = you (ink), right = the agent (mint).
// The hands are built from a few soft shapes (no image asset), blurred, and sampled into a grid of
// squares whose size follows the blur, so the edges dissolve into pixels. As the footer scrolls in
// the squares gather from a scatter and the hands slide together until the fingertips almost touch;
// the Node lights in the gap. The pointer pushes pixels aside. Canvas 2D, DPR ≤ 2, paused off screen,
// static end state under reduced motion.
import { reducedQuery, fineQuery, clamp } from './ui.js';

// One left hand, pointing right, in a local box ~600×300 with the index fingertip at (TIP_X, TIP_Y).
const TIP_X = 575, TIP_Y = 136;
function hand(ctx) {
  const line = (pts, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  line([-300, 250, 40, 222, 300, 182], 74); // forearm, a little wider toward the elbow
  line([-300, 262, 20, 236, 230, 196], 88);
  ctx.beginPath(); ctx.ellipse(360, 168, 86, 64, -0.12, 0, Math.PI * 2); ctx.fill(); // palm
  line([318, 128, 360, 92, 420, 96], 36); // thumb
  line([410, 146, 490, 128, 562, 135], 30); // index finger, reaching
  // middle, ring and little fingers curled under the palm
  line([420, 170, 466, 176, 458, 206], 32);
  line([408, 196, 448, 206, 434, 232], 30);
  line([388, 218, 420, 232, 404, 250], 27);
}

export function mountHands(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hands__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const node = host.querySelector('.hands__node');
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const INK = css.getPropertyValue('--ink').trim() || '#14171c';
  const GREEN = css.getPropertyValue('--signal-ink').trim() || '#0f6b4c';
  const MINT = css.getPropertyValue('--signal').trim() || '#74d8b2';
  const INK2 = css.getPropertyValue('--ink-2').trim() || '#5c5549';

  let W = 0, H = 0, dpr = 1, cell = 7, dots = [], gap = { x: 0, y: 0 }, slide = 0;
  let p = reducedQuery.matches ? 1 : 0, shown = p, visible = false, raf = 0;
  const ptr = { x: -1e4, y: -1e4, on: false };

  const layout = () => {
    const r = host.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    if (!W || !H) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    cell = W < 600 ? 5 : W < 1100 ? 6 : 7;

    // Draw both hands into two low-res masks (one pixel per cell): a light blur for the silhouette
    // and a heavy blur for "thickness", which shades the hand. Then dither the tone with a Bayer matrix.
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    // hand scale, in cells: on phones only the hand and wrist show, the arms run off the edges
    const s = 0.88 * Math.min((W * 0.5) / (W < 700 ? 380 : TIP_X + 40), (H * 0.95) / 300) / cell;
    const gapCells = Math.max(3, Math.round((W < 600 ? 14 : 26) / cell));
    const cx = cols / 2, cy = rows * 0.5;
    const sample = (blur) => {
      const m = document.createElement('canvas');
      m.width = cols; m.height = rows;
      const mc = m.getContext('2d', { willReadFrequently: true });
      const draw = (color, mirror, dy) => {
        mc.save();
        mc.filter = `blur(${blur}px)`;
        mc.fillStyle = mc.strokeStyle = color;
        mc.translate(cx, cy + dy);
        if (mirror) mc.scale(-1, 1);
        mc.translate(-gapCells / 2, 0);
        mc.scale(s, s);
        mc.translate(-TIP_X, -TIP_Y);
        hand(mc);
        mc.restore();
      };
      draw('#f00', false, -rows * 0.04); // left hand, a touch higher
      draw('#00f', true, rows * 0.05);   // right hand, a touch lower
      return mc.getImageData(0, 0, cols, rows).data;
    };
    const edge = sample(0.7), body = sample(3.2);
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
    gap = { x: W / 2, y: H / 2 + ((rows * 0.005) * cell) };
    slide = W * 0.14;
    dots = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const a = edge[i + 3] / 255;
        if (a < 0.2) continue;
        const thick = body[i + 3] / 255;
        const tone = a * (0.32 + 0.68 * thick) + (rnd() - 0.5) * 0.12;
        if (tone < BAYER[(y % 4) * 4 + (x % 4)]) continue;
        const right = edge[i + 2] > edge[i];
        dots.push({
          x: x * cell + cell / 2, y: y * cell + cell / 2,
          size: cell * (tone > 0.75 ? 0.78 : 0.62),
          right, dark: tone > 0.62,
          // scatter start: outward and a bit vertical, so the hands "assemble" from loose pixels
          sx: (right ? 1 : -1) * (40 + rnd() * 220), sy: (rnd() - 0.5) * 180,
          delay: rnd() * 0.35,
          ox: 0, oy: 0,
        });
      }
    }
    if (node) node.style.transform = `translate(${gap.x}px, ${gap.y}px)`;
    paint();
  };

  const paint = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const t = shown;
    const reach = 1 - easeOut(clamp((t - 0.35) / 0.65));
    for (const d of dots) {
      const k = easeOut(clamp((t - d.delay) / 0.6));
      const inv = 1 - k;
      // pointer push (fine pointers): eased offset per pixel
      if (ptr.on) {
        const dx = d.x - ptr.x, dy = d.y - ptr.y, dist = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - dist / 110) ** 2;
        const tx = dist ? (dx / dist) * 26 * f : 0, ty = dist ? (dy / dist) * 26 * f : 0;
        d.ox += (tx - d.ox) * 0.18; d.oy += (ty - d.oy) * 0.18;
      } else { d.ox *= 0.88; d.oy *= 0.88; }
      const x = d.x + d.sx * inv + (d.right ? slide : -slide) * reach + d.ox;
      const y = d.y + d.sy * inv + d.oy;
      // while scattered the pixels are bigger and fainter (the "blur"); they sharpen as they land
      const size = d.size * (1 + inv * 1.4);
      ctx.globalAlpha = clamp(0.15 + k * 0.85) * (d.right ? 0.95 : 0.9);
      ctx.fillStyle = d.right ? (d.dark ? GREEN : MINT) : (d.dark ? INK : INK2);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    node?.classList.toggle('is-on', t > 0.97);
  };

  const tick = () => {
    raf = 0;
    shown += (p - shown) * 0.12;
    if (Math.abs(p - shown) < 0.001) shown = p;
    paint();
    const moving = shown !== p || ptr.on || dots.some((d) => Math.abs(d.ox) > 0.1 || Math.abs(d.oy) > 0.1);
    if (visible && moving) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && visible && !reducedQuery.matches) raf = requestAnimationFrame(tick); };

  // Progress: from the host entering the viewport to its middle reaching 60% of the screen.
  const onScroll = () => {
    if (reducedQuery.matches) return;
    const r = host.getBoundingClientRect();
    const start = innerHeight, end = innerHeight * 0.55 - r.height / 2;
    p = clamp((start - r.top) / (start - end));
    kick();
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { onScroll(); kick(); } }).observe(host);
  addEventListener('scroll', onScroll, { passive: true });
  host.addEventListener('pointermove', (e) => {
    if (!fineQuery.matches || reducedQuery.matches) return;
    const r = host.getBoundingClientRect();
    ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true;
    kick();
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.on = false; kick(); });
  reducedQuery.addEventListener('change', () => { if (reducedQuery.matches) { p = shown = 1; paint(); } else onScroll(); });
  new ResizeObserver(() => layout()).observe(host);
  layout();
  onScroll();
  if (reducedQuery.matches) { shown = 1; paint(); }
}

function easeOut(x) { return 1 - (1 - x) ** 3; }
