// Footer: two hands in pixels, almost touching. The source is Michelangelo's "Creation of Adam"
// (public domain): public/footer/hands.png is a 1680×320 line drawing cut from it (R = light,
// G = which hand, B = line, A = mask; see scripts/footer-hands-mask.py). The mask is sampled into a
// grid: line cells (each hand's outline and the edges between the fingers) are solid bright squares,
// so every finger reads; the rest of the hand is a sparse, dim Bayer-dithered fill that gives it body. Left = you (mist), right = the agent (mint). As the footer scrolls in, the pixels gather from a loose, blurred scatter and
// the hands slide together; the Node lights in the gap. The pointer pushes pixels aside, and pixels
// under the sign-off text dim so it stays readable. Canvas 2D, DPR ≤ 2, paused off screen, static
// end state under reduced motion.
import { reducedQuery, fineQuery, clamp } from './ui.js';

const SRC = '/footer/hands.png';
const IMG_W = 1680, IMG_H = 320, GAP_X = 1156, GAP_Y = 168; // fingertip gap in the mask
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const easeOut = (x) => 1 - (1 - x) ** 3;

export function mountHands(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hands__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const node = host.querySelector('.hands__node');
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const C = {
    mist: css.getPropertyValue('--mist').trim() || '#e9eef0',
    mist2: css.getPropertyValue('--mist-2').trim() || '#8fa0a6',
    mint: css.getPropertyValue('--signal').trim() || '#74d8b2',
    mint2: '#3d8f74', // mint at low light, on night
  };
  const img = new Image();
  img.decoding = 'async';
  img.src = SRC;

  let W = 0, H = 0, dpr = 1, dots = [], slide = 0, knock = [], axis = { x: 1, y: 0 };
  let p = reducedQuery.matches ? 1 : 0, shown = p, visible = false, raf = 0;
  const ptr = { x: -1e4, y: -1e4, on: false };

  const layout = () => {
    const r = host.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    if (!W || !H || !img.complete || !img.naturalWidth) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    const narrow = W < 700;
    const cell = narrow ? 3 : 4;
    // Desktop: the crop runs across the stage, gap right of centre as in the fresco, arms running off
    // both edges. Phones: the pair is turned on a diagonal (you lower left, the agent upper right) and
    // zoomed so the hands themselves, not the forearms, fill the narrow screen.
    const angle = narrow ? -0.56 : 0; // about 32 degrees
    const drawW = narrow ? W * 2.8 : W * 1.32;
    const drawH = drawW * (IMG_H / IMG_W);
    const gx = narrow ? W * 0.5 : W * 0.64;
    const gy = narrow ? H * 0.66 : (H - drawH) * 0.55 + (GAP_Y / IMG_H) * drawH;
    if (node) node.style.transform = `translate(${gx}px, ${gy}px)`;
    axis = { x: Math.cos(angle), y: Math.sin(angle) };

    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const m = document.createElement('canvas');
    m.width = cols; m.height = rows;
    const mc = m.getContext('2d', { willReadFrequently: true });
    mc.imageSmoothingEnabled = true;
    mc.imageSmoothingQuality = 'high'; // average the fine lines into the cell instead of skipping them
    mc.translate(gx / cell, gy / cell);
    mc.rotate(angle);
    mc.drawImage(img, (-GAP_X / IMG_W) * drawW / cell, (-GAP_Y / IMG_H) * drawH / cell, drawW / cell, drawH / cell);
    const data = mc.getImageData(0, 0, cols, rows).data;

    // Pixels under the sign-off text dim, so the text overlaps the drawing and stays readable.
    knock = [...host.parentElement.querySelectorAll('[data-knock]')].map((k) => {
      const b = k.getBoundingClientRect();
      return { x0: b.left - r.left, y0: b.top - r.top, x1: b.right - r.left, y1: b.bottom - r.top };
    });

    slide = W * (narrow ? 0.3 : 0.12);
    dots = [];
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const a = data[i + 3] / 255;
        if (a < 0.35) continue;
        const light = data[i] / 255;
        const line = data[i + 2] / 255 >= (narrow ? 0.22 : 0.3);
        const tone = line ? 1 : clamp(0.08 + light * 0.42) * a + (rnd() - 0.5) * 0.04;
        if (!line && tone < BAYER[(y % 4) * 4 + (x % 4)]) continue;
        const px = x * cell + cell / 2, py = y * cell + cell / 2;
        const right = data[i + 1] > 127;
        // distance outside the nearest text box: pixels inside it dim, and the dimming fades out over
        // 48px so there is no hard rectangle
        const out = Math.min(...knock.map((k) => Math.hypot(Math.max(k.x0 - px, 0, px - k.x1), Math.max(k.y0 - py, 0, py - k.y1))), 1e4);
        const dim = 0.14 + 0.86 * clamp(out / 48);
        dots.push({
          x: px, y: py, size: cell * (line ? 0.92 : 0.6),
          color: right ? (line ? C.mint : C.mint2) : (line ? C.mist : C.mist2),
          alpha: dim * (line ? 1 : 0.55),
          right,
          sx: (right ? 1 : -1) * (30 + rnd() * 180), sy: (rnd() - 0.5) * 140,
          delay: rnd() * 0.35, ox: 0, oy: 0,
        });
      }
    }
    paint();
  };

  const paint = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const t = shown;
    const reach = 1 - easeOut(clamp((t - 0.3) / 0.7));
    for (const d of dots) {
      const k = easeOut(clamp((t - d.delay) / 0.6));
      const inv = 1 - k;
      if (ptr.on) {
        const dx = d.x - ptr.x, dy = d.y - ptr.y, dist = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - dist / 100) ** 2;
        const tx = dist ? (dx / dist) * 22 * f : 0, ty = dist ? (dy / dist) * 22 * f : 0;
        d.ox += (tx - d.ox) * 0.2; d.oy += (ty - d.oy) * 0.2;
      } else { d.ox *= 0.86; d.oy *= 0.86; }
      const s = (d.right ? slide : -slide) * reach; // the hands slide apart along their own axis
      const x = d.x + d.sx * inv + s * axis.x + d.ox;
      const y = d.y + d.sy * inv + s * axis.y + d.oy;
      // scattered pixels are bigger and fainter (the blur); they sharpen as they land
      const size = d.size * (1 + inv * 1.6);
      ctx.globalAlpha = d.alpha * clamp(0.12 + k * 0.88);
      ctx.fillStyle = d.color;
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

  // Progress: from the stage entering the viewport to its middle reaching 55% of the screen.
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
  img.addEventListener('load', () => { layout(); onScroll(); });
  document.fonts?.ready.then(layout); // the knockout boxes depend on the text's final size
  if (img.complete) layout();
  onScroll();
}
