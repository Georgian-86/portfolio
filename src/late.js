// 06 How I work (the Wire draws with scroll), 07 About + "How this site is built", 08 Contact
// (giant letters that lean toward the Node).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { brand, nav, process as pr, about as ab, contact as ct, footer as ft, waLink, bookLink } from './content.js';
import { accent } from './thing.js';
import { mountHands } from './hands.js';
import { esc, tbc, icon, easeOut, reducedQuery, fineQuery, magnetic } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const narrow = matchMedia('(max-width: 767px)');

// Scrubbed rise-in for a block of children.
function rise(trigger, targets) {
  if (reducedQuery.matches) return;
  gsap.fromTo(targets, { autoAlpha: 0, y: 48 }, {
    autoAlpha: 1, y: 0, ease: easeOut, stagger: 0.08,
    scrollTrigger: { trigger, start: 'top 85%', end: 'top 35%', scrub: 0.8 },
  });
}

export function renderProcess() {
  const el = document.querySelector('[data-sec="06"]');
  const total = String(pr.steps.length).padStart(2, '0');
  // Each card carries a day face and a night face; the active card cross-fades to night (opacity only).
  const face = (s, cls, hidden) => `
    <div class="card__face ${cls}"${hidden ? ' aria-hidden="true"' : ''}>
      <div class="card__top"><span class="card__n">${s.n}</span><span class="chip card__chip">${esc(s.chip)}</span></div>
      <div class="card__bottom">
        <h3 class="card__title">${esc(s.title)}</h3>
        <p class="card__text">${esc(s.text)}</p>
      </div>
    </div>`;
  el.innerHTML = `
    <div class="process__pin">
      <div class="wrap process__inner">
        <div class="process__head">
          <div class="process__side">
            <p class="label process__kicker">${esc(pr.kicker)}</p>
            <p class="process__lead">${esc(pr.lead)}</p>
          </div>
          <div class="process__main">
            <h2 id="process-h2" class="h2">${accent(pr.h2)}</h2>
            <p class="process__count" aria-hidden="true">${esc(pr.stepLabel)} <span class="process__cur"><span>01</span></span> / ${total}</p>
          </div>
        </div>
        <ol class="steps" role="list">
          <span class="steps__wire" aria-hidden="true"><i></i></span>
          ${pr.steps.map((s) => `
            <li class="step">
              <span class="step__node" aria-hidden="true"></span>
              <div class="card">${face(s, 'card__day', false)}${face(s, 'card__night', true)}</div>
            </li>`).join('')}
        </ol>
      </div>
    </div>`;
  rise(el, el.querySelectorAll('.process__head > * > *'));
  const wire = el.querySelector('.steps__wire i');
  const steps = [...el.querySelectorAll('.step')];
  const cur = el.querySelector('.process__cur');
  const pin = matchMedia('(min-width: 1024px) and (min-height: 640px)');
  let active = -1;
  const setActive = (i) => {
    if (i === active) return;
    const down = i > active;
    active = i;
    steps.forEach((s, k) => { s.classList.toggle('is-on', k <= i); s.classList.toggle('is-active', k === i); });
    const old = [...cur.children];
    const next = document.createElement('span');
    next.textContent = String(i + 1).padStart(2, '0');
    cur.appendChild(next);
    if (reducedQuery.matches) { old.forEach((o) => o.remove()); return; }
    gsap.fromTo(next, { yPercent: down ? 100 : -100 }, { yPercent: 0, duration: 0.5, ease: easeOut });
    old.forEach((o) => { gsap.killTweensOf(o); gsap.to(o, { yPercent: down ? -100 : 100, duration: 0.5, ease: easeOut, onComplete: () => o.remove() }); });
  };
  let tws = [];
  const build = () => {
    tws.forEach((t) => { t.scrollTrigger?.kill(); t.kill?.(); });
    tws = [];
    gsap.set(wire, { clearProps: 'transform' });
    if (reducedQuery.matches) { setActive(steps.length - 1); gsap.set(wire, { scaleX: 1, scaleY: 1 }); return; }
    const o = { p: 0 };
    const onUpdate = () => {
      gsap.set(wire, { [pin.matches ? 'scaleX' : 'scaleY']: o.p });
      setActive(Math.min(steps.length - 1, Math.floor(o.p * steps.length * 0.999 + (pin.matches ? 0 : 0.5))));
    };
    if (pin.matches) {
      // Pinned: a fixed stretch of scroll per step; the wire draws across and the cards take turns.
      tws.push(gsap.to(o, {
        p: 1, ease: 'none', onUpdate,
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * 0.6 * steps.length}`, pin: el.querySelector('.process__pin'), scrub: 0.6, anticipatePin: 1 },
      }));
    } else {
      tws.push(gsap.to(o, {
        p: 1, ease: 'none', onUpdate,
        scrollTrigger: { trigger: el.querySelector('.steps'), start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
      }));
    }
    onUpdate();
  };
  build();
  pin.addEventListener('change', () => { build(); ScrollTrigger.refresh(); });
  reducedQuery.addEventListener('change', build);
}

export function renderAbout() {
  const el = document.querySelector('[data-sec="07"]');
  el.innerHTML = `
    <div class="wrap about__grid">
      <div class="about__text">
        ${ab.kicker ? `<p class="label">${esc(ab.kicker)}</p>` : ''}
        <h2 id="about-h2" class="h2">${esc(ab.h2)}</h2>
        <p class="lead">${esc(ab.body)}</p>
        <ul class="about__links" role="list">
          ${ab.links.map(([label, key]) => `<li>${brand[key] === 'TBC'
            ? `<span class="chip">${esc(label)} ${tbc('TBC')}</span>`
            : `<a class="btn btn--ghost" href="${esc(brand[key])}" target="_blank" rel="noopener">${esc(label)}</a>`}</li>`).join('')}
        </ul>
      </div>
      <aside class="readout" aria-labelledby="built-h3">
        <div class="readout__top"><span class="status__dot" aria-hidden="true"></span><h3 id="built-h3" class="label">${esc(ab.built.title)}</h3></div>
        <dl>${ab.built.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </aside>
    </div>`;
  rise(el, el.querySelectorAll('.about__text > *, .readout'));
}

export function renderContact() {
  const el = document.querySelector('[data-sec="08"]');
  const words = ct.h2.split(' ');
  el.innerHTML = `
    <div class="wrap">
      ${ct.kicker ? `<p class="label">${esc(ct.kicker)}</p>` : ''}
      <h2 id="contact-h2" class="contact__big" aria-label="${esc(ct.h2)}">${words.map((wd, i) => `<span style="display:inline-block;white-space:nowrap" aria-hidden="true">${[...wd].map((c) => `<span class="contact__char">${esc(c)}</span>`).join('')}</span>${i < words.length - 1 ? ' ' : ''}`).join('')}</h2>
    </div>
    <div class="wrap contact__row">
      <p class="lead">${esc(ct.body)}</p>
      <div class="contact__ctas">
        <a class="btn btn--primary" href="${waLink()}" target="_blank" rel="noopener" data-node="Chat">${icon.whatsapp}<span>${esc(brand.ctaLabel)}</span></a>
        <a class="btn btn--ink" href="${bookLink()}" target="_blank" rel="noopener" data-node="Book">${icon.calendar}<span>${esc(ct.book)}</span></a>
        ${brand.email === 'TBC'
          ? `<span class="chip" style="align-self:center">${esc(ct.email)} ${tbc('TBC')}</span>`
          : `<a class="btn btn--ghost" href="mailto:${esc(brand.email)}">${esc(ct.email)}</a>`}
      </div>
    </div>
`;

  const chars = [...el.querySelectorAll('.contact__char')];
  if (!reducedQuery.matches) {
    gsap.fromTo(chars, { yPercent: 100, autoAlpha: 0 }, {
      yPercent: 0, autoAlpha: 1, ease: easeOut, stagger: 0.02,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 20%', scrub: 0.8 },
    });
  }
  // Letters lean toward the Node (small rotation + lift), and settle when it leaves.
  const lean = chars.map((c) => ({ c, r: gsap.quickTo(c, 'rotation', { duration: 0.6, ease: 'power3' }), y: gsap.quickTo(c, 'y', { duration: 0.6, ease: 'power3' }) }));
  el.addEventListener('pointermove', (e) => {
    if (!fineQuery.matches || reducedQuery.matches) return;
    for (const l of lean) {
      const r = l.c.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const f = Math.max(0, 1 - Math.hypot(dx, dy) / 320);
      l.r(Math.max(-14, Math.min(14, dx * 0.05)) * f);
      l.y(-f * 22);
    }
  }, { passive: true });
  el.addEventListener('pointerleave', () => lean.forEach((l) => { l.r(0); l.y(0); }));
  el.querySelectorAll('.contact__ctas .btn').forEach((b) => magnetic(b, gsap));
}

// Footer: the page signs off on paper. Two pixel hands from the Creation of Adam (you and the agent)
// almost touch and the Node lights between the fingertips; the sign-off line sits over the drawing.
// Below: three quiet columns and the name at a normal size, with the G·K mark.
export function renderFooter() {
  const el = document.querySelector('[data-foot]');
  const out = ([label, key]) => (brand[key] === 'TBC'
    ? `<li><span class="foot__tbc">${esc(label)} ${tbc('TBC')}</span></li>`
    : `<li><a href="${esc(brand[key])}" target="_blank" rel="noopener">${esc(label)}<span aria-hidden="true"> ↗</span></a></li>`);
  el.innerHTML = `
    <div class="wrap">
      <div class="foot__stage">
        <div class="hands" aria-hidden="true"><span class="hands__node"></span></div>
        <div class="foot__sign">
          <p class="foot__h" data-knock>${accent(ft.h2)}</p>
          <p class="foot__sub" data-knock>${esc(ft.sub)}</p>
        </div>
      </div>
      <div class="foot__grid">
        <div class="foot__cta">
          <p class="foot__k">${esc(ft.talkTitle)}</p>
          <p class="foot__lead">${esc(ft.ctaLead)}</p>
          <div class="foot__btns">
            <a class="btn btn--primary" href="${waLink()}" target="_blank" rel="noopener" data-node="Chat">${icon.whatsapp}<span>${esc(brand.ctaLabel)}</span></a>
            <a class="btn btn--ghost" href="${bookLink()}" target="_blank" rel="noopener" data-node="Book">${icon.calendar}<span>${esc(ct.book)}</span></a>
          </div>
          <p class="foot__status"><span class="status__dot" aria-hidden="true"></span><span>${esc(ft.status)}</span> ${tbc(brand.replyTime)}</p>
          <p class="foot__mailrow"><span class="foot__k">${esc(ct.email)}</span> ${brand.email === 'TBC' ? tbc('TBC') : `<a href="mailto:${esc(brand.email)}">${esc(brand.email)}</a>`}</p>
        </div>
        <nav class="foot__col" aria-label="Footer">
          <p class="foot__k">${esc(ft.menuTitle)}</p>
          <ul role="list">${nav.map((l, i) => `<li><a href="${l.href}"><span class="foot__i" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(l.label)}</a></li>`).join('')}</ul>
        </nav>
        <div class="foot__col">
          <p class="foot__k">${esc(ft.followTitle)}</p>
          <ul role="list">${ft.follow.map(out).join('')}</ul>
        </div>
      </div>
      <div class="foot__id">
        <a class="foot__name" href="#main" data-node="Top">${icon.mark}<span>${esc(brand.fullName)}</span></a>
        <p class="foot__role">${esc(brand.role)}</p>
      </div>
      <div class="foot__row">
        <span class="label">${esc(ft.copy)}</span>
        <span class="label foot__note">${esc(ft.note)}</span>
        <a class="label foot__top" href="#main" data-node="Top">${esc(ft.top)} <span aria-hidden="true">↑</span></a>
      </div>
    </div>`;
  mountHands(el.querySelector('.hands'));
  if (reducedQuery.matches) return;
  rise(el, el.querySelectorAll('.foot__cta, .foot__col, .foot__id'));
  el.querySelectorAll('.foot__btns .btn').forEach((b) => magnetic(b, gsap));
}
