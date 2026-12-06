// 04b Brands I've worked with: wordmark tiles that rise in with scroll and tilt toward the Node.
// Transform and opacity only; reduced motion shows the end state.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { brands as br, waLink } from './content.js';
import { esc, icon, easeOut, reducedQuery, fineQuery } from './ui.js';

gsap.registerPlugin(ScrollTrigger);

export function renderBrands() {
  const el = document.querySelector('[data-sec="04b"]');
  const n = br.next;
  el.innerHTML = `
    <div class="wrap">
      <div class="sec-head brands__head">
        <h2 id="brands-h2" class="h2">${esc(br.h2)}</h2>
        <p class="lead">${esc(br.lead)}</p>
      </div>
      <ul class="brands__grid" role="list">
        ${br.items.map((b, i) => `
          <li class="brand" data-node="${esc(b.rel)}">
            <span class="brand__n label" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <p class="brand__mark">${esc(b.name)}</p>
            <p class="brand__meta"><span class="label">${esc(b.rel)}</span><span class="label">${esc(b.what)}</span></p>
          </li>`).join('')}
        <li class="brand brand--next">
          <a href="${waLink(n.message)}" target="_blank" rel="noopener" data-node="Chat">
            <span class="brand__n label" aria-hidden="true">${String(br.items.length + 1).padStart(2, '0')}</span>
            <p class="brand__mark">${esc(n.name)}<span class="brand__q" aria-hidden="true">?</span></p>
            <p class="brand__meta"><span class="label">${esc(n.rel)}</span><span class="label brand__go">${icon.whatsapp}${esc(n.what)}</span></p>
          </a>
        </li>
      </ul>
      ${br.items.some((b) => b.logo === 'TBC') ? `<p class="brands__note"><span class="chip">${esc(br.logos)}</span></p>` : ''}
    </div>`;

  const tiles = [...el.querySelectorAll('.brand')];
  if (!reducedQuery.matches) {
    gsap.fromTo(el.querySelectorAll('.brands__head > *'), { autoAlpha: 0, y: 48 }, {
      autoAlpha: 1, y: 0, ease: easeOut, stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 35%', scrub: 0.8 },
    });
    gsap.fromTo(tiles, { autoAlpha: 0, yPercent: 30, rotation: (i) => (i % 2 ? 2.5 : -2.5) }, {
      autoAlpha: 1, yPercent: 0, rotation: 0, ease: easeOut, stagger: 0.12,
      scrollTrigger: { trigger: el.querySelector('.brands__grid'), start: 'top 90%', end: 'top 40%', scrub: 0.8 },
    });
  }
  // Tilt toward the pointer (fine pointers only). The inner mark moves, so the scrubbed rise on the
  // tile itself is never fought.
  tiles.forEach((t) => {
    const mark = t.querySelector('.brand__mark');
    const rx = gsap.quickTo(mark, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(mark, 'rotationY', { duration: 0.6, ease: 'power3' });
    const z = gsap.quickTo(mark, 'z', { duration: 0.6, ease: 'power3' });
    t.addEventListener('pointermove', (e) => {
      if (!fineQuery.matches || reducedQuery.matches) return;
      const r = t.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 18); rx(-py * 14); z(30);
    }, { passive: true });
    t.addEventListener('pointerleave', () => { rx(0); ry(0); z(0); });
  });
}
