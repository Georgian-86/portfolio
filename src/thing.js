// 04a "This is my thing": every service on its own. The Wire snakes from one service to the next,
// alternating sides, and the Node walks it with the scroll. A segment turns solid (opacity) as the
// Node crosses it and each service lights as the Node arrives. Transform and opacity only.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { thing as t } from './content.js';
import { esc, easeOut, reducedQuery, clamp } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const narrow = matchMedia('(max-width: 767px)');
const NS = 'http://www.w3.org/2000/svg';
export const accent = (s) => esc(s).replace(/\{(.+?)\}/g, '<span class="serif accent">$1</span>');

export function renderThing() {
  const el = document.querySelector('[data-sec="04a"]');
  const total = String(t.items.length).padStart(2, '0');
  el.innerHTML = `
    <div class="wrap thing__head">
      <div class="sec-head">
        <h2 id="thing-h2" class="h2 thing__h2">${accent(t.h2)}</h2>
      </div>
      <p class="lead">${esc(t.lead)}</p>
    </div>
    <div class="thing__track wrap">
      <svg class="thing__svg" aria-hidden="true"><g class="thing__base"></g><g class="thing__lit"></g></svg>
      <span class="thing__node" aria-hidden="true"><i></i></span>
      <ol class="thing__list" role="list">
        ${t.items.map((it, i) => `
          <li class="thing__item ${i % 2 ? 'is-right' : 'is-left'}">
            <div class="thing__card">
              <p class="label thing__k"><span class="thing__n">${String(i + 1).padStart(2, '0')} / ${total}</span> ${esc(it.group)}</p>
              <h3 class="thing__title">${esc(it.title)}</h3>
              <p class="thing__text">${esc(it.text)}</p>
            </div>
          </li>`).join('')}
      </ol>
    </div>`;

  const track = el.querySelector('.thing__track');
  const svg = el.querySelector('.thing__svg');
  const base = el.querySelector('.thing__base');
  const lit = el.querySelector('.thing__lit');
  const node = el.querySelector('.thing__node');
  const items = [...el.querySelectorAll('.thing__item')];
  const titles = items.map((li) => li.querySelector('.thing__title'));

  if (!reducedQuery.matches) {
    gsap.fromTo(el.querySelectorAll('.thing__head > *'), { autoAlpha: 0, y: 48 }, {
      autoAlpha: 1, y: 0, ease: easeOut, stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 35%', scrub: 0.8 },
    });
  }

  // Geometry: one anchor per title (on the side facing the middle), joined by S-curves.
  let segs = [], stops = [], length = 0;
  const layout = () => {
    const W = track.clientWidth, H = track.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    const tr = track.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const pts = titles.map((h, i) => {
      const r = h.getBoundingClientRect();
      const y = r.top - tr.top + r.height * 0.55;
      if (narrow.matches) return { x: pad * 0.5 + (i % 2 ? 10 : 0), y };
      return { x: i % 2 ? r.left - tr.left - 36 : r.right - tr.left + 36, y };
    });
    const first = narrow.matches ? { x: pts[0].x, y: 0 } : { x: W / 2, y: 0 };
    const all = [first, ...pts];
    base.replaceChildren();
    lit.replaceChildren();
    segs = [];
    stops = [0];
    length = 0;
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1], b = all[i], dy = b.y - a.y;
      const d = `M${a.x},${a.y} C${a.x},${a.y + dy * 0.65} ${b.x},${b.y - dy * 0.65} ${b.x},${b.y}`;
      const mk = (g, cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); g.appendChild(p); return p; };
      mk(base, 'thing__wire');
      const on = mk(lit, 'thing__wire thing__wire--on');
      const len = on.getTotalLength();
      segs.push({ el: on, start: length, len });
      length += len;
      stops.push(length);
    }
  };

  const setProgress = (p) => {
    const L = p * length;
    let idx = 0;
    segs.forEach((s, i) => {
      const f = clamp((L - s.start) / s.len);
      s.el.style.opacity = f;
      if (L >= s.start) idx = i;
    });
    const s = segs[idx];
    if (s) {
      const pt = s.el.getPointAtLength(clamp((L - s.start) / s.len) * s.len);
      gsap.set(node, { x: pt.x, y: pt.y });
    }
    items.forEach((li, i) => li.classList.toggle('is-on', L >= stops[i + 1] - 2));
  };

  let st = null;
  const build = () => {
    layout();
    st?.kill();
    if (reducedQuery.matches) { setProgress(1); return; }
    st = ScrollTrigger.create({
      trigger: track, start: 'top 55%', end: 'bottom 60%',
      onUpdate: (self) => setProgress(self.progress),
      onRefresh: (self) => setProgress(self.progress),
    });
    setProgress(st.progress);
  };
  build();
  ScrollTrigger.addEventListener('refreshInit', layout);
  reducedQuery.addEventListener('change', build);
  narrow.addEventListener('change', () => ScrollTrigger.refresh());
}
