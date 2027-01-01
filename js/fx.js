// Animations with their sounds (js/sound.js): buttons, board, puzzle solved, streak, progress. Styles are in css/fx.css.
// "host" is where a full-screen moment is shown: the whole page, unless a page gives a smaller box.
// With "reduce motion" on, everything jumps to its end state and only the sounds stay.
import { Chess } from '../vendor/chess.js';
import { h, sleep } from './util.js';
import { Board } from './board.js';
import { flame, MILESTONES } from './streak.js';
import { mascot } from './mascot.js';
import { play } from './sound.js';
export { play };

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let forced = false;
const setMotion = () => { root.dataset.motion = reduce.matches && !forced ? 'calm' : 'full'; };
setMotion();
reduce.addEventListener('change', setMotion);
export const calm = () => root.dataset.motion === 'calm';
export function forceMotion(on) { forced = on; setMotion(); }

export const css = v => getComputedStyle(root).getPropertyValue(v).trim();
export const SPRING = 'cubic-bezier(.2, 1.5, .4, 1)', OUT = 'cubic-bezier(.2, .8, .3, 1)';
const wait = ms => sleep(calm() ? Math.min(ms, 60) : ms);
/** element.animate that never throws and is instant when motion is reduced. Resolves when it ends. */
export function anim(el, frames, opts) {
  const a = el.animate(frames, calm() ? { ...opts, duration: 1, delay: 0, iterations: 1 } : opts);
  return a.finished.catch(() => {});
}
export const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
const rnd = (a, b) => a + Math.random() * (b - a);
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not allowed */ } };

/* ------------------------------------------------------------------ particles: one canvas per host, gone when empty */
const layers = new WeakMap();
export function emit(host, list) {
  if (calm()) return;
  let L = layers.get(host);
  if (!L) {
    const cv = h('canvas', { class: 'fx-layer' + (host === document.body ? ' page' : ''), 'aria-hidden': 'true' });
    host.append(cv);
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    L = { cv, g: cv.getContext('2d'), dpr, ps: [], last: performance.now() };
    layers.set(host, L);
    const frame = now => {
      const dt = Math.min(.04, (now - L.last) / 1000), g = L.g;
      L.last = now;
      g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      L.ps = L.ps.filter(p => { p.age += dt; return p.age < p.life; });
      for (const p of L.ps) if (p.age >= 0) draw(g, p, dt);
      if (L.ps.length) requestAnimationFrame(frame);
      else { cv.remove(); layers.delete(host); }
    };
    requestAnimationFrame(frame);
  }
  const r = L.cv.getBoundingClientRect();
  for (const p of list) L.ps.push({ age: 0, life: 1, vx: 0, vy: 0, g: 0, drag: 1, size: 6, rot: 0, vr: 0, ...p, x: p.x - r.left, y: p.y - r.top });
}
function draw(g, p, dt) {
  const k = p.age / p.life, slow = Math.exp(-p.drag * dt);
  p.vx *= slow; p.vy = p.vy * slow + p.g * dt;
  p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  g.save(); g.translate(p.x, p.y); g.fillStyle = g.strokeStyle = p.color;
  if (p.kind === 'square') {        // a chip that tumbles
    g.globalAlpha = Math.min(1, (1 - k) * 3); g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 1.7));
    g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
  } else if (p.kind === 'line') {
    g.globalAlpha = 1 - k; g.lineWidth = p.size; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * .05, -p.vy * .05); g.stroke();
  } else if (p.kind === 'smoke') {
    g.globalAlpha = .3 * (1 - k); g.beginPath(); g.arc(0, 0, p.size * (1 + k * 2.2), 0, 7); g.fill();
  } else {                          // ember
    g.globalAlpha = Math.min(1, (1 - k) * 2); g.beginPath(); g.arc(Math.sin(p.age * 6 + p.rot) * 3, 0, p.size * (1 - k * .8), 0, 7); g.fill();
  }
  g.restore();
}
export const chips = (x, y, n, { speed = 260, colors, up = 0, size = [5, 10], life = [.5, .9], g = 700 }) => Array.from({ length: n }, () => {
  const a = Math.random() * Math.PI * 2, s = rnd(.3, 1) * speed;
  return { kind: 'square', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, drag: 1.4, size: rnd(...size), rot: rnd(0, 6), vr: rnd(-9, 9), life: rnd(...life), color: colors[Math.floor(Math.random() * colors.length)] };
});
export const rays = (x, y, n, { speed = 420, color, r = 0, size = 3 }) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return { kind: 'line', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, drag: 5, size, life: .5, color };
});
export const embers = (x, y, n, { spread = 30, up = 150, late = .5 } = {}) => Array.from({ length: n }, () => ({
  kind: 'ember', x: x + rnd(-spread, spread), y: y + rnd(-10, 14), vx: rnd(-25, 25), vy: -rnd(.4, 1) * up, g: -40, drag: .8, size: rnd(1.8, 4.6), rot: rnd(0, 6), life: rnd(.7, 1.5), age: -rnd(0, late), color: Math.random() < .4 ? css('--fire-in') : css('--fire') }));
const smoke = (x, y, n) => Array.from({ length: n }, (_, i) => ({ kind: 'smoke', x: x + rnd(-5, 5), y, vx: rnd(-12, 12), vy: -rnd(40, 80), drag: .5, size: rnd(5, 9), life: rnd(.9, 1.4), age: -i * .07, color: css('--dim') }));
const boardColors = () => [css('--sq-light'), css('--sq-dark'), css('--gold'), css('--accent')];

/* ------------------------------------------------------------------ buttons */
export const PRESSES = [['push', 'Push'], ['spring', 'Spring'], ['ink', 'Ink']];
// .btn and the choices, then links and cards that work like buttons
const PRESSABLE = '.btn, .choice button, .seg button, .tabs button, .swatch, .dk, .op-go, .op-pick, .fx-switch, .home-next, .home-row, .pz-mode, .toc-item, .tl-hit, .tl-read, .live-link, .drill-link';     // not the menus: moving around the site is silent
const LOUD = '.btn:not(.sec):not(.ghost), .op-go, .home-next, .live-link';
/** Give every button in the app its press and its sound. data-sound="none" (or a sound's name) on a button overrides the sound. */
export function initButtons(style = 'push') {
  setPress(style);
  const snd = b => b.dataset.sound || (b.matches(LOUD) ? 'tap' : 'tapSoft');
  let early = null;   // sounded on the way down already
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.(PRESSABLE);
    if (!b || b.disabled || e.button) return;
    // a mouse press sounds at once; a finger may be starting a scroll, so that waits for the click
    if (e.pointerType === 'mouse') { early = b; if (snd(b) !== 'none') play(snd(b)); }
    if (root.dataset.press === 'ink' && !calm()) ink(b, e);
    if (root.dataset.press === 'spring') addEventListener('pointerup', () => anim(b, [{ transform: 'scale(.92)' }, { transform: 'scale(1.05)', offset: .4 }, { transform: 'scale(.985)', offset: .7 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }), { once: true });
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest?.(PRESSABLE);
    if (b && b !== early && snd(b) !== 'none') play(snd(b));
    early = null;
  }, true);
}
/** In every .seg and .tabs the chosen part slides to the new choice. */
export function initSegs() {
  document.addEventListener('click', e => {
    const seg = e.target.closest?.('button')?.closest('.seg, .tabs');
    if (!seg || calm()) return;
    slideSeg(seg);                                              // where it was
    setTimeout(() => { if (seg.isConnected) slideSeg(seg); });  // where it goes
  }, true);
}
export const setPress = s => { root.dataset.press = s; };
function ink(b, e) {
  const r = b.getBoundingClientRect(), d = 2 * Math.hypot(r.width, r.height);
  const box = h('span', { class: 'fx-ink', 'aria-hidden': 'true' }), dot = h('i', { style: { width: d + 'px', height: d + 'px', left: e.clientX - r.left - d / 2 + 'px', top: e.clientY - r.top - d / 2 + 'px' } });
  box.append(dot); b.classList.add('fx-host'); b.append(box);
  anim(dot, [{ transform: 'scale(0)', opacity: .38 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, easing: 'ease-out', fill: 'forwards' }).then(() => box.remove());
}
/** Button that waits for something: working(b) turns it into a spinner; then .done('Saved') or .fail(). */
export function working(b) {
  const was = [...b.childNodes], w = b.offsetWidth;
  b.style.width = w + 'px'; b.classList.add('fx-busy'); b.setAttribute('aria-busy', 'true');
  b.replaceChildren(h('i', { class: 'fx-spin' }));
  const back = () => { b.replaceChildren(...was); b.style.width = ''; b.classList.remove('fx-busy', 'fx-ok'); b.removeAttribute('aria-busy'); };
  return {
    async done(label = 'Done', stay = 1500) {
      b.classList.add('fx-ok');
      b.replaceChildren(h('span', { class: 'fx-tick', html: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>' }), label);
      b.style.width = ''; play('done');
      anim(b, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 320, easing: SPRING });
      if (stay) { await sleep(stay); back(); }
    },
    fail() { back(); shake(b); play('wrong'); },
  };
}
export const shake = el => anim(el, [0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' });
export const popIn = el => anim(el, [{ transform: 'scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SPRING });
/** The chosen part of a .seg slides to the next choice instead of jumping. Call after each redraw or click. */
export function slideSeg(seg) {
  const on = seg.querySelector('.on');
  if (!on) return;
  let t = seg.querySelector('.fx-thumb');
  if (!t) { t = h('i', { class: 'fx-thumb', 'aria-hidden': 'true' }); seg.classList.add('fx-slide'); }
  if (!t.isConnected) seg.prepend(t);
  Object.assign(t.style, { left: on.offsetLeft + 'px', top: on.offsetTop + 'px', width: on.offsetWidth + 'px', height: on.offsetHeight + 'px' });
}

/* ------------------------------------------------------------------ board */
export const pieceEl = (board, sq) => board.pieces.get(sq)?.el;
export const onPiece = (el, frames, opts) => { const at = el.style.transform; return anim(el, frames.map(({ t, ...f }) => ({ ...f, transform: `${at} ${t}` })), opts); };
export const sqMid = (board, sq) => mid(board.sqEls.get(sq));

/** Every board in the app: a piece rises when it is picked up, and each move has its sound and its landing. */
Board.picked = (board, sq) => {
  const el = pieceEl(board, sq);
  play('pick');
  onPiece(el, [{ t: 'scale(1)' }, { t: 'translateY(-7%) scale(1.13)' }, { t: 'translateY(-3%) scale(1.06)' }], { duration: 200, easing: 'ease-out' });
};
const lastAt = new WeakMap();
/** m: { from, to, color, captured, castle, promotion, fen } from the board. A board with .scene = true has its own checkmate (js/mate.js); with .plainMate = true a mate looks and sounds like any check. */
export function moved(board, m) {
  let { mate = false, check = false } = m;
  if (!mate) try { const c = new Chess(m.fen); mate = c.isCheckmate(); check = !mate && c.inCheck(); } catch { /* only part of a position */ }
  if (mate && board.plainMate) { mate = false; check = true; }
  if (mate && board.scene && m.fen) return;
  const now = performance.now(), quick = now - (lastAt.get(board) || 0) < 320, el = pieceEl(board, m.to);   // stepping fast: sounds only
  lastAt.set(board, now);
  play(m.promotion ? 'promote' : m.captured ? 'capture' : m.castle ? 'castle' : check ? 'check' : 'move', { delay: quick ? 0 : 90 });
  if (check && (m.captured || m.promotion)) play('check', { delay: 200 });
  if (quick && !mate) return;
  if (m.promotion && el) {
    const [x, y, w] = sqMid(board, m.to);
    emit(document.body, [...rays(x, y, 14, { color: css('--gold'), r: w * .3, speed: w * 7 }), ...embers(x, y, 12, { spread: w * .4 })]);
    onPiece(el, [{ t: 'scale(.2)' }, { t: 'scale(1.3)', offset: .55 }, { t: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
  } else if (el) onPiece(el, [{ t: 'scale(1.12)' }, { t: 'scale(.95)', offset: .6 }, { t: 'scale(1)' }], { duration: 260, delay: 130, easing: 'ease-out' });
  if (check || mate) {
    const foe = m.color === 'w' ? 'b' : 'w', [ks, k] = [...board.pieces].find(([, p]) => p.type === 'k' && p.color === foe) || [];
    if (k) setTimeout(() => {
      if (board.pieces.get(ks) !== k) return;     // the board has moved on
      if (mate) topple(board, ks, k.el); else { ringAt(board, ks, 'bad'); onPiece(k.el, [0, -6, 5, -3, 0].map(d => ({ t: `rotate(${d}deg)` })), { duration: 340 }); }
    }, calm() ? 0 : 190);
  }
}
Board.moved = moved;
/** The mated king tips over and stays down until the position changes. */
function topple(board, sq, el) {
  const side = board.xy(sq)[0] > 3 ? -1 : 1, d = [0, 14, 84, 74, 82];
  play('topple', { delay: 60 });
  el.style.transformOrigin = '50% 82%';
  const at = el.style.transform;
  const a = el.animate(d.map((r, i) => ({ transform: `${at} translate(${-r * side * .3}%, ${-r * .14}%) rotate(${r * side}deg)`, offset: [0, .25, .66, .82, 1][i] })), { duration: calm() ? 1 : 620, delay: calm() ? 0 : 80, easing: 'ease-in', fill: 'forwards' });
  // the board moves pieces by changing style.transform: when it does, let go
  new MutationObserver((_, o) => { if (el.style.transform !== at) { a.cancel(); el.style.transformOrigin = ''; o.disconnect(); } }).observe(el, { attributes: true, attributeFilter: ['style'] });
}
export function ringAt(board, sq, cls) {
  const [x, y] = board.xy(sq), el = h('div', { class: 'fx-ring ' + cls, style: { left: x * 12.5 + '%', top: y * 12.5 + '%' } });
  board.root.append(el);
  anim(el, [{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.75)', opacity: 0 }], { duration: 520, easing: OUT }).then(() => el.remove());
}
/** A tick or cross stamped on the corner of a square. */
export function stamp(board, sq, ok) {
  board.root.querySelectorAll('.fx-stamp').forEach(e => e.remove());
  if (!sq) return;
  const [x, y] = board.xy(sq), el = h('div', { class: 'fx-stamp ' + (ok ? 'ok' : 'no'), html: `<svg viewBox="0 0 24 24"><path pathLength="1" d="${ok ? 'M6 12.6l4 4L18 8.2' : 'M7.5 7.5l9 9M16.5 7.5l-9 9'}"/></svg>`,
    style: { left: `clamp(0px, ${(x + 1) * 12.5 - 3.2}%, calc(100% - 5.6%))`, top: `max(0px, ${y * 12.5 - 2.4}%)` } });
  board.root.append(el);
  anim(el, [{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'none' }], { duration: 340, easing: SPRING });
}
/** ok: the sound of a right answer; note: the n-th right answer in a row, a note higher each time. */
export function right(board, sq, { note } = {}) { if (note != null) play('ring', { i: Math.min(note, 13), delay: 120 }); else play('right', { delay: 140 }); board.mark(sq, 'good'); ringAt(board, sq, 'good'); stamp(board, sq, true); }
export function wrong(board, sq) {
  play('wrong', { delay: 60 }); buzz([18, 40, 18]);
  board.mark(sq, 'bad'); stamp(board, sq, false);
  const el = pieceEl(board, sq);
  if (el) onPiece(el, [0, -9, 8, -5, 3, 0].map(x => ({ t: `translateX(${x}%)` })), { duration: 360, delay: 120 });
}

/* ------------------------------------------------------------------ one moment at a time */
let busy = Promise.resolve();
/** Something is being celebrated until p is done; what comes after it (the streak, the rating) waits with settled(). */
export const hold = p => { busy = Promise.allSettled([busy, p]); return p; };
export async function settled() { let b; do { b = busy; await b; } while (b !== busy); }

/* ------------------------------------------------------------------ puzzle solved */
/** The squares light up in rings from one square, each ring a note higher. Resolves when the last ring starts. */
export async function wave(board, sq, { color = '', step = 62, ring = (i, delay) => play('ring', { i: i + 2, delay }) } = {}) {
  const [cx, cy] = board.xy(sq), grid = h('div', { class: 'fx-grid', 'aria-hidden': 'true', style: { '--glow': color } });
  let far = 0;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const d = Math.max(Math.abs(i - cx), Math.abs(j - cy)), c = h('i');
    far = Math.max(far, d); grid.append(c);
    anim(c, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: .95, transform: 'scale(1)', offset: .3 }, { opacity: 0, transform: 'scale(1)' }], { duration: 560, delay: d * step, easing: 'ease-out', fill: 'both' });
  }
  board.root.append(grid);
  for (let d = 0; d <= far; d++) ring(d, d * step);
  for (const [s, p] of board.pieces) {
    const [i, j] = board.xy(s), d = Math.max(Math.abs(i - cx), Math.abs(j - cy));
    if (p.type !== 'k') onPiece(p.el, [{ t: 'translateY(0)' }, { t: 'translateY(-16%)' }, { t: 'translateY(0)' }], { duration: 300, delay: d * step + 30, easing: 'ease-out' });
  }
  setTimeout(() => grid.remove(), far * step + 640);
  await wait(far * step + 120);
}
export const FINALES = [['wave', 'Wave'], ['knight', 'Knight'], ['chips', 'Chips']];
/** first = solved without a mistake. Otherwise the board only nods: the big moment is kept for a clean solve. */
export async function solved(board, sq, { style = 'wave', first = true, host = document.body } = {}) {
  if (!first) { play('solvedLate'); ringAt(board, sq, 'good'); await wait(500); return; }
  buzz(24);
  if (calm()) { play('solved'); return; }
  const [x, y, w] = sqMid(board, sq);
  if (style === 'wave') {
    await wave(board, sq);
    if (!board.root.isConnected) return;     // on to the next puzzle already
    play('solved');
    await wait(520);
  } else if (style === 'knight') {
    const m = mascot({ size: Math.round(w * 2.5), face: 'happy' }), bub = h('b', { class: 'fx-bubble' }, 'Solved!');
    const box = h('div', { class: 'fx-knight', 'aria-hidden': 'true' }, m.el, bub);
    board.root.append(box);
    play('hop'); play('solved', { delay: 380 });
    anim(bub, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 320, delay: 430, easing: SPRING, fill: 'backwards' });
    setTimeout(() => { const [mx, my, mw] = mid(m.el); emit(host, chips(mx, my + mw * .4, 34, { speed: w * 7, up: w * 5, size: [w * .1, w * .22], colors: boardColors(), life: [.8, 1.3] })); }, 370);
    await anim(m.el, [{ transform: 'translateY(115%) rotate(12deg)' }, { transform: 'translateY(-22%) rotate(-7deg)', offset: .5 }, { transform: 'translateY(4%) scale(1.05, .93)', offset: .78 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
    m.talk(700);
    await wait(1250);
    await anim(box, [{ transform: 'none' }, { transform: 'translateY(115%)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    box.remove();
  } else {
    play('solved');
    ringAt(board, sq, 'good');
    emit(host, [...rays(x, y, 16, { color: css('--gold'), speed: w * 9, r: w * .4 }), ...chips(x, y, 90, { speed: w * 11, up: w * 6, size: [w * .1, w * .26], colors: boardColors(), life: [1, 1.9], g: 620 })]);
    anim(board.root, [{ transform: 'none' }, { transform: 'scale(1.015)' }, { transform: 'none' }], { duration: 260 });
    await wait(1100);
  }
}

/* ------------------------------------------------------------------ streak */
export const STREAKS = [['match', 'Match'], ['week', 'Week'], ['note', 'Note']];
/** Grey flame with a burning one inside it. light() fills it from the bottom up. */
function hearth(size) {
  const on = flame(true, 'fx-on'), el = h('div', { class: 'fx-hearth', style: { '--hs': size + 'px' } }, flame(false), on);
  on.style.clipPath = 'inset(100% 0 0 0)';
  return { el, async light(ms = 520) {
    anim(el, [{ transform: 'scale(.92)' }, { transform: 'scale(1.18)', offset: .55 }, { transform: 'none' }], { duration: ms + 260, easing: 'ease-out' });
    await anim(on, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
    on.style.clipPath = 'none'; on.classList.add('burn');
  } };
}
/** A number whose digits roll to the next value. */
export function roll(from) {
  const el = h('span', { class: 'fx-roll' }), show = n => [...String(n)].map(c => h('span', null, h('i', null, c)));
  el.append(...show(from));
  el.setAttribute('aria-label', from);
  return { el, async to(n) {
    const a = String(el.getAttribute('aria-label')), b = String(n).padStart(a.length, ' ');
    el.setAttribute('aria-label', n);
    if (b.length > a.length) { el.replaceChildren(...show(n)); return anim(el, [{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 380, easing: SPRING }); }
    await Promise.all([...el.children].map((cell, i) => {
      if (a[i] === b[i]) return null;
      const old = cell.firstChild, nw = h('i', { class: 'fx-new' }, b[i]);
      cell.append(nw);
      anim(old, [{ transform: 'none' }, { transform: 'translateY(-105%)' }], { duration: 420, easing: OUT, fill: 'forwards' });
      return anim(nw, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 420, easing: OUT }).then(() => { old.remove(); nw.className = ''; });
    }));
  } };
}
const days = n => (n === 1 ? 'day streak' : 'days in a row');
/** Monday to Sunday; done = seven true/false, today = 0..6. Today stays grey until it is lit. */
function weekLine(done, today) {
  const cells = [...'MTWTFSS'].map((l, i) => { const f = i === today ? hearth(30) : { el: flame(done[i]) }; return { f, el: h('div', { class: 'wd' + (i === today ? ' today' : i > today ? ' later' : '') }, f.el, h('small', null, l)) }; });
  return { cells, el: h('div', { class: 'week fx-week', 'aria-hidden': 'true' }, cells.map(c => c.el)) };
}
/** A page that covers the host until the visitor taps it away. */
function sheet(host, cls, label) {
  host.querySelector(':scope > .fx-sheet')?.remove();
  const back = document.activeElement, box = h('div', { class: 'fx-box' }), go = h('button', { type: 'button', class: 'btn big fx-go', 'data-sound': 'close' }, 'Continue');
  const el = h('div', { class: `fx-sheet ${cls}${host === document.body ? ' page' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, box, go);
  let end; const closed = new Promise(r => { end = r; });
  const close = async () => { if (el.dataset.gone) return; el.dataset.gone = 1; await anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); el.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); end(); };
  go.addEventListener('click', close);
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { play('close'); close(); } if (e.key === 'Tab') { e.preventDefault(); go.focus(); } });
  host.append(el); go.focus({ preventScroll: true });
  anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  return { el, box, go, closed, live: () => el.isConnected && !el.dataset.gone };
}
const showGo = s => { s.go.classList.add('fx-in'); };

/** First exercise of the day: the flame is lit. to = the new count. Resolves when it is gone again. */
export async function streakLight({ to, done = [], today = (new Date().getDay() + 6) % 7, style = 'match', host = document.body }) {
  if (MILESTONES.includes(to) && style !== 'note') return milestone(to, { host });
  const num = roll(to - 1), text = 'Today is done. Come back tomorrow.', week = weekLine(done, today), label = `${to} ${days(to)}. ${text}`;
  if (style === 'note') {
    host.querySelector(':scope > .fx-note')?.remove();
    const goal = MILESTONES.includes(to), f = hearth(44), el = h('div', { class: 'fx-note' + (host === document.body ? ' page' : ''), role: 'status', 'aria-label': label }, f.el, h('div', null, h('b', null, num.el, ` ${days(to)}`), h('span', null, goal ? `${to} days in a row. Well done.` : 'Today is done.')));
    host.append(el);
    await anim(el, [{ transform: 'translate(-50%, -140%)' }, { transform: 'translate(-50%, 0)' }], { duration: 420, easing: SPRING });
    play(goal ? 'milestone' : 'ignite'); f.light(420); num.to(to);
    const [x, y] = mid(f.el); emit(host, embers(x, y, goal ? 44 : 18, { spread: 14, up: 110 }));
    await sleep(2600);
    await anim(el, [{ opacity: 1, transform: 'translate(-50%, 0)' }, { opacity: 0, transform: 'translate(-50%, -140%)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    el.remove();
    return;
  }
  const s = sheet(host, style, label), words = h('p', { class: 'fx-under' }, text), f = hearth(style === 'match' ? 168 : 64);
  const count = h('div', { class: 'fx-count' }, num.el, h('span', null, days(to)));
  if (style === 'week') {
    s.box.append(h('div', { class: 'fx-line' }, f.el, count), week.el, words);
    anim(s.box, [{ transform: 'translateY(60px)' }, { transform: 'none' }], { duration: 380, easing: OUT });
    await wait(420);
    let n = 0;
    for (let i = 0; i < today; i++) {
      if (!s.live()) return s.closed;
      if (!done[i]) { n = 0; continue; }
      play('ring', { i: n++ });
      anim(week.cells[i].f.el, [{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.25)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      await wait(120);
    }
    await wait(140);
    if (!s.live()) return s.closed;
    play('ignite'); buzz(30);
    const [x, y] = mid(week.cells[today].f.el), [bx, by] = mid(f.el);
    week.cells[today].f.light(360); emit(host, [...rays(x, y, 12, { color: css('--fire'), r: 16, speed: 240 }), ...embers(x, y, 22, { spread: 14 })]);
    await wait(260);
    f.light(480); num.to(to); emit(host, embers(bx, by, 30, { spread: 24 }));
    await wait(500);
  } else {
    const stick = h('div', { class: 'fx-stick', 'aria-hidden': 'true', html: '<svg viewBox="0 0 40 150"><rect x="17" y="34" width="6" height="114" rx="2.5" fill="#d9b27c"/><rect x="17" y="34" width="6" height="26" fill="#a87b4c"/><ellipse cx="20" cy="31" rx="6.5" ry="9" fill="#b03a24"/></svg>' }, flame(true, 'tip'));
    s.box.append(h('div', { class: 'fx-stage' }, f.el, stick), count, week.el, words);
    await wait(260);
    if (!s.live()) return s.closed;
    // drawn across, it catches; then it goes to the flame
    const tip = stick.querySelector('.tip'), P = (x, y, r) => `translate(${x}px, ${y}px) rotate(${r}deg)`;
    setTimeout(() => { if (s.live()) play('match'); }, calm() ? 0 : 200);
    anim(tip, [{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: .4 }, { transform: 'scale(1.5)', offset: .55 }, { transform: 'scale(1)' }], { duration: 760, fill: 'both' });
    await anim(stick, [{ transform: P(150, 90, 30), opacity: 0 }, { transform: P(104, 66, 24), opacity: 1, offset: .25, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { transform: P(34, 6, -24), opacity: 1, offset: .52 }, { transform: P(46, 34, -20), opacity: 1 }], { duration: 820, easing: 'ease-out', fill: 'forwards' });
    if (!s.live()) return s.closed;
    play('ignite'); buzz(35);
    const [x, y] = mid(f.el);
    f.light(560); num.to(to); week.cells[today].f.light(420);
    emit(host, [...rays(x, y + 20, 18, { color: css('--fire-in'), r: 78, speed: 330, size: 3.5 }), ...embers(x, y + 40, 60, { spread: 56, up: 260, late: .9 })]);
    anim(stick, [{ transform: P(46, 34, -20), opacity: 1 }, { transform: P(120, 190, 40), opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    await wait(700);
  }
  anim(words, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, fill: 'forwards' });
  words.style.opacity = 1;
  showGo(s);
  return s.closed;
}

/** 3, 7, 14, 30 … days: one small flame for each day, and they all run together into a big one. */
export async function milestone(n, { host = document.body } = {}) {
  const s = sheet(host, 'mile', `${n} days in a row. Well done.`), f = hearth(190), k = Math.min(n, 60);
  const big = h('div', { class: 'fx-mile-n' }, String(n)), small = h('div', { class: 'fx-under' }, 'days in a row. Well done.');
  const stage = h('div', { class: 'fx-stage tall' }, f.el);
  f.el.style.visibility = 'hidden'; big.style.visibility = small.style.visibility = 'hidden';
  s.box.append(stage, big, small);
  if (!calm()) {
    const R = Math.min(150, stage.clientWidth / 2 - 14);
    const dots = Array.from({ length: k }, (_, i) => {
      const a = i * 2.39996, r = R * Math.sqrt((i + .6) / k), el = flame(true, 'fx-dot');
      el.style.setProperty('--ds', Math.max(20, Math.min(40, 150 / Math.sqrt(k))) + 'px');
      stage.append(el);
      return { el, at: `translate(-50%, -50%) translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)` };
    });
    const gap = Math.min(150, 1300 / k);
    dots.forEach((d, i) => {
      anim(d.el, [{ transform: d.at + ' scale(0)' }, { transform: d.at + ' scale(1)' }], { duration: 240, delay: i * gap, easing: SPRING, fill: 'both' });
      if (i % Math.ceil(k / 14) === 0) play('ring', { i: Math.floor(i / Math.ceil(k / 14)), delay: i * gap });
    });
    await wait(k * gap + 340);
    if (!s.live()) return s.closed;
    await Promise.all(dots.map((d, i) => anim(d.el, [{ transform: d.at + ' scale(1)' }, { transform: 'translate(-50%, -50%) scale(.3)' }], { duration: 300, delay: (i % 6) * 14, easing: 'cubic-bezier(.6, 0, .9, .4)', fill: 'forwards' }).then(() => d.el.remove())));
    if (!s.live()) return s.closed;
  }
  play('milestone'); buzz([30, 50, 60]);
  f.el.style.visibility = big.style.visibility = small.style.visibility = '';
  f.light(calm() ? 1 : 320);
  const [x, y] = mid(f.el);
  emit(host, [...rays(x, y + 14, 26, { color: css('--fire-in'), r: 80, speed: 520, size: 4 }), ...embers(x, y + 40, 110, { spread: 90, up: 330, late: 1.6 }), ...chips(x, y, 40, { speed: 520, up: 260, colors: [css('--gold'), css('--fire'), css('--fire-in')], life: [1, 1.7], size: [6, 13] })]);
  anim(big, [{ transform: 'scale(.3)' }, { transform: 'none' }], { duration: 520, easing: SPRING });
  await wait(900);
  if (s.live()) showGo(s);
  return s.closed;
}
/** The day ended without an exercise: a flame() element goes grey with a wisp of smoke. */
export async function streakOut(el, { host = document.body } = {}) {
  play('out');
  const [x, y, w] = mid(el);
  await anim(el, [{ transform: 'none' }, { transform: 'scale(.9, 1.06) skewX(6deg)', offset: .3 }, { transform: 'scale(.7) skewX(-5deg)' }], { duration: 380, easing: 'ease-in' });
  el.classList.replace('on', 'off');
  emit(host, smoke(x, y - w * .2, 9));
  await anim(el, [{ transform: 'scale(.7)' }, { transform: 'none' }], { duration: 300, easing: OUT });
}

/* ------------------------------------------------------------------ progress */
/** Numbers that run up or down, with small ticks. */
export function countUp(el, from, to, { ms = 700, sound: snd = true } = {}) {
  if (calm()) { el.textContent = to; return Promise.resolve(); }
  return new Promise(res => {
    const t0 = performance.now(); let last = from, ticked = 0;
    const f = now => {
      const k = Math.min(1, (now - t0) / ms), v = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
      if (v !== last) { last = v; el.textContent = v; if (snd && now - ticked > 45) { ticked = now; play('count'); } }
      if (k < 1) requestAnimationFrame(f); else { el.textContent = to; res(); }
    };
    requestAnimationFrame(f);
  });
}
/** The change of a rating floats up beside it: +8 in green, -6 in red. */
export function floatBy(el, d) {
  const tag = h('span', { class: 'fx-float ' + (d >= 0 ? 'up' : 'down'), 'aria-hidden': 'true' }, `${d >= 0 ? '+' : '−'}${Math.abs(d)}`);
  el.classList.add('fx-host'); el.append(tag);
  anim(tag, [{ transform: 'translateY(8px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: 'none', opacity: 1, offset: .7 }, { transform: `translateY(${d >= 0 ? -14 : 14}px)`, opacity: 0 }], { duration: 1500, easing: 'ease-out', fill: 'forwards' }).then(() => tag.remove());
}
/** Solved in a row: el holds a flame and the count; it jumps higher the longer the run. */
export function combo(el, n, { host = document.body } = {}) {
  const f = el.querySelector('.flame');
  if (n > 1) play('ring', { i: Math.min(n - 1, 13), delay: 40 });
  if (!f) return;
  anim(f, [{ transform: 'none' }, { transform: `translateY(-4px) scale(${Math.min(1.9, 1.25 + n * .07)})`, offset: .4 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  const [x, y] = mid(f); emit(host, embers(x, y, Math.min(26, 2 + n * 3), { spread: 8, up: 70 + n * 8, late: .1 }));
}
/** Fill a .bar to pct; at 100 it flashes once. */
export async function fillBar(bar, pct) {
  const i = bar.firstElementChild;
  bar.classList.add('fx-bar'); i.style.width = pct + '%';
  play(pct >= 100 ? 'session' : 'step');
  if (pct >= 100) { await wait(420); const s = h('b', { class: 'fx-shine' }); i.append(s); await anim(s, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(420%)' }], { duration: 700, easing: 'ease-in-out' }); s.remove(); }
}
/** A .bar that grew since the last visit fills up from where it was. key: which bar it is. True when it grew. */
export function growBar(bar, key) {
  const i = bar.firstElementChild, to = parseFloat(i.style.width) || 0, k = 'p1300.bars';
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(k)) || {}; } catch { /* nothing kept */ }
  const from = seen[key];
  try { localStorage.setItem(k, JSON.stringify({ ...seen, [key]: to })); } catch { /* private mode */ }
  if (from === undefined || from >= to || calm()) return false;
  i.style.width = from + '%'; bar.classList.add('fx-bar');
  setTimeout(() => { i.style.width = to + '%'; play('step'); }, 350);
  return true;
}
/** Quick right / wrong on a card, for the timed drills. n = right answers in a row. */
export function flash(el, ok, n = 0) {
  if (ok) play('ring', { i: Math.min(n, 13) }); else play('wrong');
  el.classList.remove('fx-yes', 'fx-nope'); void el.offsetWidth;
  el.classList.add(ok ? 'fx-yes' : 'fx-nope');
  if (!ok) shake(el);
}
/** Call once a second for the last five seconds. */
export function lastSeconds(el, left) {
  if (left <= 0) { play('timeUp'); shake(el); return; }
  play('tick');
  anim(el, [{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
