// 05 Selected work, Gallery mode: the DOM layer over the 3D hall (src/gallery-scene.js).
// The hall is a tall section with a sticky full-screen canvas; scroll progress walks the camera
// from frame to frame and the caption for the frame you stand in front of fades in beside it.
// three.js loads only when the section is a viewport away. No WebGL or reduced motion: the
// section falls back to the stacked Stage panels (data-gallery="off").
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { work as w, waLink } from './content.js';
import { esc, tbc, icon, reducedQuery, liteGpu } from './ui.js';

gsap.registerPlugin(ScrollTrigger);

const credit = (p) => `${esc(p.credit)}${p.role ? ` · ${tbc(p.role)}` : ''}`;
const pad = (n) => String(n).padStart(2, '0');

/** The frames on the walls: every project, then the empty frame at the end of the hall. */
export const galleryItems = () => [...w.projects, { ...w.next, id: 'next', next: true }];

export function galleryMarkup() {
  const items = galleryItems();
  const total = w.projects.length;
  const caps = [
    `<article class="cap cap--intro is-on" data-stop="0">
      <p class="label">${esc(w.gallery.kicker)} · ${total} ${total === 1 ? 'project' : 'projects'}</p>
      <p class="cap__name">${esc(w.gallery.title)}</p>
      <p class="cap__blurb">${esc(w.gallery.hint)}</p>
    </article>`,
    ...items.map((p, i) => p.next ? `
    <article class="cap cap--next" data-stop="${i + 1}" aria-labelledby="g-next">
      <p class="label">${esc(p.kind)}</p>
      <h3 id="g-next" class="cap__name">${esc(p.name)}</h3>
      <p class="cap__blurb">${esc(p.blurb)}</p>
      <div class="cap__acts">
        <a class="btn btn--primary" href="${waLink(p.message)}" target="_blank" rel="noopener" data-node="Chat">${icon.whatsapp}<span>${esc(p.cta)}</span></a>
      </div>
    </article>` : `
    <article class="cap" data-stop="${i + 1}" aria-labelledby="g-${p.id}">
      <p class="label"><span class="cap__n">${pad(i + 1)} / ${pad(total)}</span> ${esc(p.kind)}, year ${tbc(p.year)}</p>
      <h3 id="g-${p.id}" class="cap__name">${esc(p.name)}</h3>
      <p class="cap__credit label">${credit(p)}</p>
      <p class="cap__blurb">${esc(p.blurb)}</p>
      <div class="cap__acts">
        <a class="btn btn--light" href="${waLink(`Hi Golu, I’d like to hear about ${p.name}.`)}" target="_blank" rel="noopener" data-node="Ask">${icon.whatsapp}<span>${esc(w.ask)}</span></a>
        <button class="btn btn--ghost cap__look" type="button" aria-pressed="false" data-i="${i}" data-node="Look">${esc(w.gallery.look)}</button>
      </div>
    </article>`),
  ];
  return `
    <div class="gallery" style="--stops:${items.length + 1}">
      <div class="gallery__pin">
        <canvas class="gallery__canvas" aria-hidden="true"></canvas>
        <div class="gallery__shade" aria-hidden="true"></div>
        <div class="gallery__caps">${caps.join('')}</div>
        <div class="gallery__rail" aria-hidden="true"><i></i></div>
        <p class="gallery__esc label" aria-hidden="true">${esc(w.gallery.back)}</p>
      </div>
    </div>`;
}

export function mountGallery(el) {
  const root = el.querySelector('.gallery');
  const pin = root.querySelector('.gallery__pin');
  const canvas = root.querySelector('.gallery__canvas');
  const caps = [...root.querySelectorAll('.cap')];
  const looks = [...root.querySelectorAll('.cap__look')];
  const railFill = root.querySelector('.gallery__rail i');
  const items = galleryItems();
  let scene = null, loading = null, raf = 0, visible = false, shown = -1, progress = 0;

  const off = (why) => { el.dataset.gallery = 'off'; el.dataset.galleryWhy = why; ScrollTrigger.refresh(); };
  const supportsGL = () => {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  };

  const setCap = (k, settle) => {
    if (k !== shown) {
      caps.forEach((c, j) => {
        const on = Number(c.dataset.stop) === k;
        c.classList.toggle('is-on', on);
        c.inert = !on;
      });
      shown = k;
    }
    pin.style.setProperty('--settle', settle.toFixed(3));
  };
  const setFocus = (i) => {
    scene?.focus(i);
    root.classList.toggle('is-close', i >= 0);
    looks.forEach((b) => {
      const on = Number(b.dataset.i) === i;
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? w.gallery.back : w.gallery.look;
    });
  };

  const loop = () => {
    raf = 0;
    if (!scene || !visible || document.hidden) return;
    scene.render();
    const { index, settle } = scene.where();
    setCap(index, settle);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && scene && visible) raf = requestAnimationFrame(loop); };

  const st = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      progress = self.progress;
      scene?.setProgress(progress);
      railFill.style.transform = `scaleY(${progress.toFixed(4)})`;
      if (scene && scene.focused() < 0 && root.classList.contains('is-close')) setFocus(-1);
    },
  });

  const load = () => {
    if (loading) return loading;
    if (!supportsGL()) { off('webgl'); return null; }
    loading = import('./gallery-scene.js')
      .then(({ createGallery }) => createGallery(canvas, items, { lite: liteGpu() }))
      .then((s) => {
        scene = s;
        el.dataset.gallery = 'on';
        scene.setProgress(st.progress);
        scene.jump();
        kick();
      })
      .catch((e) => { console.warn('[gallery]', e); off('error'); });
    return loading;
  };

  // Load a viewport early; render only while on screen.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && el.dataset.mode === 'gallery' && !reducedQuery.matches) load();
  }, { rootMargin: '100% 0px' }).observe(root);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(pin);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { scene?.resize(); kick(); }).observe(canvas);

  const sync = () => {
    if (reducedQuery.matches) off('reduced');
    else if (el.dataset.galleryWhy === 'reduced') { delete el.dataset.galleryWhy; el.dataset.gallery = scene ? 'on' : 'wait'; load(); ScrollTrigger.refresh(); }
  };
  reducedQuery.addEventListener('change', sync);
  el.dataset.gallery = 'wait';
  sync();

  // Pointer: look around, ripple the water, and step up to a frame on click.
  let downAt = null;
  canvas.addEventListener('pointermove', (e) => {
    if (!scene) return;
    const r = canvas.getBoundingClientRect();
    const hit = scene.pointer(e.clientX - r.left, e.clientY - r.top);
    canvas.style.cursor = hit >= 0 && !items[hit].next ? 'zoom-in' : '';
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => scene?.leave());
  canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!scene || !downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 6) return; // a drag is a look, not a click
    const r = canvas.getBoundingClientRect();
    const i = scene.pick(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0 && items[i].next) return;
    if (i >= 0 && scene.focused() !== i) {
      // Walk to the frame first if it is not the one in front of you.
      const at = scene.where().index - 1;
      if (at !== i) {
        const top = root.offsetTop + (root.offsetHeight - innerHeight) * ((i + 1) / (items.length));
        scrollTo({ top, behavior: 'smooth' });
        return;
      }
      setFocus(i);
    } else setFocus(-1);
  });
  looks.forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.i);
    setFocus(scene?.focused() === i ? -1 : i);
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && scene?.focused() >= 0) setFocus(-1); });

  return { load };
}
