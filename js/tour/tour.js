// The tour after signing up: the page goes dark, the knight jumps from one lit-up part to the next and says what it is for.
import { h } from '../util.js';
import { clock, ease, mix, CUT } from './clock.js';
import { knight } from './knight.js';
import { effects } from './fx.js';
import { holeFor, place, scrollFor, scroller } from './layout.js';
import { steps as makeSteps } from './steps.js';

const visible = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
const target = step => step.on?.map(visible).find(Boolean) || null;

function loadCSS() {
  const href = new URL('../../css/tour.css', import.meta.url).href;
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((ok, no) => document.head.append(h('link', { rel: 'stylesheet', href, onload: ok, onerror: () => no(new Error('Could not load the tour.')) })));
}

/** Home, drawn. */
async function home() {
  if (location.hash.replace(/^#\/?/, '')) location.hash = '#/';
  for (let i = 0; i < 100 && !visible('.home-next'); i++) await new Promise(r => setTimeout(r, 100));
  if (!visible('.home-next')) throw new Error('Home did not open.');
}

export async function tour({ name = '', onEnd } = {}) {
  await Promise.all([home(), loadCSS()]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = makeSteps(name).filter(s => !s.on || target(s));
  const app = document.getElementById('app'), back = document.activeElement;
  let i = -1, lit = false, open = true;

  const title = h('h2', { id: 'tourT' }), text = h('p', { id: 'tourP' }), dots = h('div', { class: 'tour-dots', 'aria-hidden': 'true' }, steps.map(() => h('i')));
  const next = h('button', { class: 'btn sm', type: 'button', onclick: () => go(i + 1) }), prev = h('button', { class: 'btn sec sm', type: 'button', onclick: () => go(i - 1) }, 'Back');
  const alt = h('a', { class: 'btn sec sm', onclick: () => end() });
  const skip = h('button', { class: 'tour-skip', type: 'button', onclick: () => end() }, 'Skip');
  const bubble = h('div', { class: 'tour-bubble', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tourT', 'aria-describedby': 'tourP' }, skip, title, text, h('div', { class: 'tour-row' }, dots, prev, alt, next));
  const clk = clock((dt, now) => { track(); k.draw(dt, now); fx.draw(dt, now); });
  const k = knight(innerWidth < 600 ? 84 : 116, clk);
  const fx = k.fx = effects(k);
  const poke = h('button', { class: 'tk-poke', type: 'button', tabindex: -1, 'aria-hidden': 'true', onclick: tickle });
  k.el.append(poke);
  const root = h('div', { class: 'tour' }, fx.el, k.el, bubble);

  /** The spotlight stays on its target while the page scrolls or redraws. */
  function track() {
    const el = lit && target(steps[i]);
    if (el) fx.light(holeFor(el.getBoundingClientRect(), innerWidth, innerHeight));
  }
  const shift = (el, dy) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy }; };
  function spot(step, dy = 0) {
    const el = target(step);
    return place(el ? holeFor(shift(el, dy), innerWidth, innerHeight) : null,
      { vw: innerWidth, vh: innerHeight, ms: k.size, bw: bubble.offsetWidth, bh: bubble.offsetHeight });
  }
  const putBubble = p => { bubble.style.left = p.bx + 'px'; bubble.style.top = p.by + 'px'; bubble.dataset.side = p.side; };
  function write(step) {
    title.textContent = step.title;
    let n = 0;
    text.replaceChildren(h('span', { class: 'sr' }, step.text), h('span', { 'aria-hidden': 'true' }, step.text.split(' ').map(w => [h('span', { class: 'w' }, [...w].map(c => h('i', { style: { '--n': n++ } }, c))), ' '])));
    next.textContent = step.next || 'Next';
    prev.hidden = i === 0 || i === steps.length - 1;
    alt.hidden = !step.alt;
    if (step.alt) { alt.textContent = step.alt[0]; alt.href = step.alt[1]; }
    skip.hidden = i === steps.length - 1;
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j <= i));
    return n * 16;
  }

  async function go(n) {
    if (!open || n < 0) return;
    if (n >= steps.length) { const el = visible(steps[i].end); end(); el?.click(); return; }
    clk.cut();
    lit = false;
    i = n;
    const step = steps[i];
    bubble.classList.remove('in');
    k.talk(0); k.face('happy');
    fx.light(null);
    const ms = write(step);
    next.focus({ preventScroll: true });
    const el = target(step), dy = el ? scrollFor(el, Math.max(bubble.offsetHeight, k.size * 1.19), innerHeight) : 0;
    const p = spot(step, dy), page = scroller(), y0 = page.scrollTop;
    try {
      if (calm) { page.scrollTop = y0 + dy; k.x = p.kx; k.y = p.ky; k.sx = k.sy = 1; k.rot = 0; lit = !!el; } else {
        if (dy) clk.tween(620, t => { page.scrollTop = mix(y0, y0 + dy, t); }, ease.io).catch(() => {});
        await k.jump(p.kx, p.ky, { flips: step.flips || 0, ms: step.flips ? 780 : 640 });
        if (el) { const r = holeFor(shift(el, 0), innerWidth, innerHeight); fx.light(r, { x: Math.max(r.x, Math.min(r.x + r.w, k.x)), y: Math.max(r.y, Math.min(r.y + r.h, k.y)) }); lit = true; }
        await k.turn(p.side === 'left' ? -1 : 1);
      }
      k.dir = p.side === 'left' ? -1 : 1;
      k.face(step.face);
      putBubble(p);
      bubble.classList.add('in');
      if (calm) return;
      k.talk(ms);
      if (step.fest) { fx.confetti(k.x, k.y - k.size, 110); fx.ring(k.x, k.y - k.size * .6, 420, { flat: 1, life: .9 }); }
      for (let j = 0; j < (step.hops || 0); j++) await k.hop(step.fest ? 60 : 34);
    } catch (e) { if (e !== CUT) throw e; }
  }

  function end() {
    if (!open) return;
    open = false;
    clk.cut();
    app.inert = false;
    window.removeEventListener('resize', fit); window.removeEventListener('hashchange', end); document.removeEventListener('keydown', key, true);
    onEnd?.();
    root.classList.add('out');
    setTimeout(() => { clk.stop(); root.remove(); }, calm ? 0 : 350);
    back?.focus?.({ preventScroll: true });
  }
  function fit() {
    clk.cut();
    k.size = innerWidth < 600 ? 84 : 116; k.m.el.style.setProperty('--ms', k.size + 'px');
    const p = spot(steps[i]);
    fx.size(); fx.ground = p.ky; lit = !!steps[i].on; if (!lit) fx.light(null);
    Object.assign(k, { x: p.kx, y: p.ky, sx: 1, sy: 1, rot: 0, lean: 0, dir: p.side === 'left' ? -1 : 1 });
    putBubble(p); bubble.classList.add('in');
  }
  /** Poke him: he giggles and jumps. */
  let giggling = false;
  async function tickle() {
    if (giggling || calm || !bubble.classList.contains('in')) return;
    giggling = true;
    k.face('wow'); fx.sparks(k.x, k.y - k.size * .7, 16);
    try { await k.hop(56, 380); k.face(steps[i].face); } catch (e) { if (e !== CUT) throw e; } finally { giggling = false; }
  }
  function key(e) {
    if (e.key === 'Escape') end();
    else if (e.key === 'ArrowRight') go(Math.min(i + 1, steps.length - 1));
    else if (e.key === 'ArrowLeft') go(i - 1);
    else if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
  }
  for (const ev of ['wheel', 'touchmove']) root.addEventListener(ev, e => e.preventDefault(), { passive: false });
  root.addEventListener('pointermove', e => { k.look = { x: e.clientX, y: e.clientY }; });
  // a tap on the lit-up part goes on
  fx.el.addEventListener('click', e => { const o = fx.hole; if (lit && e.clientX > o.l.v && e.clientX < o.r.v && e.clientY > o.t.v && e.clientY < o.b.v) go(i + 1); });
  window.addEventListener('resize', fit); window.addEventListener('hashchange', end); document.addEventListener('keydown', key, true);

  app.inert = true;
  document.body.append(root);
  k.x = innerWidth / 2; k.y = -40; fx.shadow = 1;
  if (calm) fx.dim = 1; else clk.tween(450, t => { fx.dim = t; }).catch(() => { fx.dim = 1; });
  go(0);
}
