import './tokens.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { brand, nav, menu, waLink, bookLink } from './content.js';
import { esc, icon, reducedQuery, clamp, magnetic, idle } from './ui.js';
import { runLoader } from './loader.js';
import { renderHero } from './hero.js';
import { mountNode } from './cursor.js';
import { renderServices } from './services.js';
import { renderScenes } from './scenes.js';
import { renderWork } from './work.js';
import { renderProcess, renderAbout, renderContact, renderFooter } from './late.js';
import { renderThing } from './thing.js';
import { renderBrands, renderExperience } from './record.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);

function renderHeader() {
  // No logo for now (owner, 2026-11-29): the name is the wordmark and the way back to the top.
  $('[data-hdr]').innerHTML = `
    <div class="hdr__pill">
      <a class="hdr__id" href="#main" aria-label="${esc(brand.fullName)}, back to top" data-node="Top">
        <span class="hdr__name">${esc(brand.fullName)}</span>
      </a>
      <ul class="hdr__links" role="list">
        ${nav.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}
      </ul>
      <div class="hdr__end">
        <a class="btn btn--primary hdr__cta" href="${waLink()}" target="_blank" rel="noopener" data-node="Chat">${icon.whatsapp}<span>${esc(brand.ctaLabel)}</span></a>
        <button class="hdr__menu" type="button" aria-controls="menu" aria-expanded="false" aria-label="Open menu"><i></i><i></i></button>
      </div>
    </div>`;
  $('#menu').innerHTML = `
    <p class="label">Menu</p>
    <ul role="list">${menu.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}</ul>
    <a class="btn btn--primary menu__book" href="${bookLink()}" target="_blank" rel="noopener">${icon.calendar}<span>Book a call</span></a>`;
  magnetic($('.hdr__cta'), gsap, { strength: 0.2, reach: 20 });
}

function wireMenu(lenis) {
  const btn = $('.hdr__menu');
  const sheet = $('#menu');
  const behind = [$('main'), $('[data-bar]')];
  const set = (open, { restoreFocus = true } = {}) => {
    if (sheet.hidden === !open) return;
    sheet.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.documentElement.classList.toggle('menu-open', open);
    behind.forEach((el) => { el.inert = open; });
    open ? lenis()?.stop() : lenis()?.start();
    if (open) {
      $('a', sheet)?.focus();
      if (!reducedQuery.matches) gsap.from(sheet.querySelectorAll('li'), { y: 30, autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: 'power3.out' });
    } else if (restoreFocus) btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => set(sheet.hidden));
  sheet.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    set(false);
    setTimeout(() => btn.focus({ preventScroll: true }));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  matchMedia('(min-width: 1100px)').addEventListener('change', (e) => { if (e.matches) set(false, { restoreFocus: false }); });
}

function renderBar() {
  const bar = $('[data-bar]');
  bar.innerHTML = `
    <label class="bar__field">
      <span class="bar__icon">${icon.whatsapp}</span>
      <input name="msg" type="text" autocomplete="off" enterkeyhint="send" placeholder="${esc(brand.barPlaceholder)}" aria-label="${esc(brand.barLabel)}" />
      <button class="bar__send" type="submit" aria-label="Send on WhatsApp">${icon.send}</button>
    </label>`;
  bar.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = bar.msg.value.trim() || brand.defaultMessage;
    window.open(waLink(text), '_blank', 'noopener');
    bar.reset();
  });
}

// Day → night → day. Runs of consecutive night sections fade the fixed night layer in as they
// arrive and out as they leave (opacity only). The header takes the theme of what is under it.
function themeEngine() {
  // The footer joins the day/night runs, so the page fades into night as it arrives.
  const secs = [...document.querySelectorAll('main > section, body > footer.foot')];
  const nightfall = $('.nightfall');
  const hdr = $('[data-hdr]');
  const setOpacity = gsap.quickSetter(nightfall, 'opacity');
  let runs = [];

  // Hide on the way down, back on the way up (owner asked for a header that does not stay stuck).
  // It is always shown near the top, while the menu is open, and while focus is inside it.
  // Only a class flips here; the slide itself is a CSS transform.
  const links = [...hdr.querySelectorAll('.hdr__links a')];
  const targets = links.map((a) => document.querySelector(a.getAttribute('href')));
  let lastY = scrollY, travel = 0, active = null;
  const headroom = (y) => {
    const dy = y - lastY;
    lastY = y;
    if (dy && Math.sign(dy) !== Math.sign(travel)) travel = 0;
    travel += dy;
    const pinned = y < innerHeight * 0.5 || document.documentElement.classList.contains('menu-open') || hdr.contains(document.activeElement);
    if (pinned || travel < -12) hdr.classList.remove('is-hidden');
    else if (travel > 28) hdr.classList.add('is-hidden');
    let cur = null;
    targets.forEach((t, i) => { if (t && y + innerHeight * 0.4 >= t.offsetTop) cur = links[i]; });
    if (cur !== active) {
      active?.removeAttribute('aria-current');
      cur?.setAttribute('aria-current', 'true');
      active = cur;
    }
  };
  hdr.addEventListener('focusin', () => hdr.classList.remove('is-hidden'));
  const measure = () => {
    runs = [];
    let cur = null;
    for (const s of secs) {
      const top = s.offsetTop, bottom = top + s.offsetHeight;
      if (s.dataset.theme === 'night') {
        if (cur) cur.bottom = bottom; else runs.push(cur = { top, bottom });
      } else cur = null;
    }
  };
  const update = () => {
    const y = scrollY, vh = innerHeight;
    let o = 0;
    for (const r of runs) {
      const enter = clamp((y + vh * 0.55 - r.top) / (vh * 0.5));
      const leave = clamp((y + vh * 0.75 - r.bottom) / (vh * 0.5));
      o = Math.max(o, enter * (1 - leave));
    }
    setOpacity(o);
    const probe = y + (parseFloat(getComputedStyle(hdr).height) || 64) / 2;
    const under = secs.find((s) => probe >= s.offsetTop && probe < s.offsetTop + s.offsetHeight) || secs[0];
    const theme = under.dataset.theme;
    if (hdr.dataset.theme !== theme) hdr.dataset.theme = theme;
    hdr.classList.toggle('is-solid', y > 40 && under !== secs[0]);
    document.documentElement.dataset.theme = theme;
    headroom(y);
  };
  ScrollTrigger.addEventListener('refresh', () => { measure(); update(); });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update });
  measure();
  update();
}

function smoothScroll() {
  let lenis = null;
  const tick = (t) => lenis?.raf(t * 1000);
  const sync = () => {
    if (reducedQuery.matches) {
      lenis?.destroy();
      lenis = null;
    } else if (!lenis) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, anchors: { offset: 0 } });
      lenis.on('scroll', ScrollTrigger.update);
    }
  };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  sync();
  reducedQuery.addEventListener('change', sync);
  return () => lenis;
}

renderHeader();
renderBar();
const hero = renderHero();
const services = renderServices();
const scenes = renderScenes();
renderThing();
renderBrands();
renderWork();
renderProcess();
renderExperience();
renderAbout();
renderContact();
renderFooter();
const lenis = smoothScroll();
wireMenu(lenis);
themeEngine();
mountNode();
runLoader(hero.film, () => hero.reveal()).then(() => {
  // Warm the 3D scenes one after another while the visitor is still on the hero, so neither builds
  // (and stalls a frame) mid-scroll, and the services figure is already there when 02 arrives.
  idle(() => services.warm().then(() => idle(() => scenes.warm(), 1500)), 1000);
});
addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
