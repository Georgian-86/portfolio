// 04b Brands I've worked with: wordmark tiles that rise in with scroll and tilt toward the Node.
// 06b Experience: a vertical Wire that draws with scroll; each role's node lights as it passes.
// Transform and opacity only; reduced motion shows the end state.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { brand, brands as br, experience as ex, waLink } from './content.js';
import { esc, tbc, icon, easeOut, reducedQuery, fineQuery } from './ui.js';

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

export function renderExperience() {
  const el = document.querySelector('[data-sec="06b"]');
  const dates = (r) => `${tbc(r.from)}<span aria-hidden="true"> – </span><span class="sr-only"> to </span>${tbc(r.to)}`;
  el.innerHTML = `
    <div class="wrap">
      <div class="exp__top">
        <div class="sec-head">
          <h2 id="experience-h2" class="h2">${esc(ex.h2)}</h2>
          <p class="lead">${esc(ex.lead)}</p>
        </div>
        ${brand.cv === 'TBC'
          ? `<span class="chip">${esc(ex.cv)} ${tbc('TBC')}</span>`
          : `<a class="btn btn--ghost" href="${esc(brand.cv)}" target="_blank" rel="noopener">${esc(ex.cv)}</a>`}
      </div>
      <ol class="roles" role="list">
        <span class="roles__wire" aria-hidden="true"><i></i></span>
        ${ex.roles.map((r) => `
          <li class="role">
            <span class="role__node" aria-hidden="true"></span>
            <p class="role__when label">${dates(r)}</p>
            <div class="role__body">
              <p class="role__kind label">${esc(r.kind)}</p>
              <h3 class="role__org">${esc(r.org)}</h3>
              <p class="role__title">${r.title === 'TBC' ? `Role ${tbc('TBC')}` : esc(r.title)}</p>
              <p class="role__text">${esc(r.text)}</p>
              <ul class="role__tags" role="list">${r.tags.map((t) => `<li class="chip">${esc(t)}</li>`).join('')}</ul>
            </div>
          </li>`).join('')}
      </ol>
    </div>`;

  const wire = el.querySelector('.roles__wire i');
  const roles = [...el.querySelectorAll('.role')];
  if (reducedQuery.matches) { roles.forEach((r) => r.classList.add('is-on')); return; }
  gsap.fromTo(el.querySelectorAll('.exp__top .sec-head > *, .exp__top > .chip, .exp__top > .btn'), { autoAlpha: 0, y: 48 }, {
    autoAlpha: 1, y: 0, ease: easeOut, stagger: 0.08,
    scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 35%', scrub: 0.8 },
  });
  roles.forEach((r) => {
    gsap.fromTo(r.querySelectorAll('.role__when, .role__body'), { autoAlpha: 0, y: 40 }, {
      autoAlpha: 1, y: 0, ease: easeOut, stagger: 0.06,
      scrollTrigger: { trigger: r, start: 'top 88%', end: 'top 55%', scrub: 0.8 },
    });
  });
  const list = el.querySelector('.roles');
  ScrollTrigger.create({
    trigger: list, start: 'top 65%', end: 'bottom 65%', scrub: 0.8,
    onUpdate: (st) => {
      gsap.set(wire, { scaleY: st.progress });
      const y = list.getBoundingClientRect().top + st.progress * list.offsetHeight;
      roles.forEach((r) => r.classList.toggle('is-on', r.querySelector('.role__node').getBoundingClientRect().top <= y + 2));
    },
  });
}
