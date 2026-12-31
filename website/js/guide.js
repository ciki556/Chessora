// The knight who shows visitors around: the app's own mascot (../../js/tour/), at home on the page.
// Two ways, and the visitor picks by what they do:
//  - scrolling: he hops after them to whatever part they reach, in any order, says one line and waits. The page is never
//    darkened, moved or zoomed.
//  - clicking "Show me around" or "Next": he leads. The page scrolls to the next part they have not seen, everything else goes
//    dark and the part comes a little closer. The first scroll of their own ends that and he follows again.
import { h } from '../../js/util.js';
import { clock, ease, mix, CUT } from '../../js/tour/clock.js';
import { knight } from '../../js/tour/knight.js';
import { effects } from './guidefx.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const NAP = 45;   // seconds
const small = () => innerWidth < 721;
const sideOf = s => (small() && s.sideSmall) || s.side;
const box = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const on = (el, at, dy = 0) => { const b = box(el); return { x: b.x + b.w * at, y: b.y + dy }; };   // standing on top of something

// at: where his feet go. side: where his words go. lit: what is lit up when he leads. again: said on a second visit.
const STOPS = [
  { id: 'hero', side: 'left', lit: '.slot', face: 'happy', text: 'Hi, I am your knight! Scroll and I will come along. Or let me lead.',
    again: 'Back at the start. Once more?',
    at() { const s = box($('#slot')), tall = Math.min(s.h, (s.w * (small() ? .72 : .94)) * 147.6 / 71.5), mm = tall / 147.6, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      return small() ? { x: cx + mm * 20, y: cy - tall / 2 + 4 } : { x: cx - mm * 60, y: cy + tall / 2 + mm * 7 }; } },
  { id: 'lost', side: 'left', lit: '#lostForm', face: 'think', text: 'Everyone has a game that still hurts. Give me your username and I will find the move.',
    at: () => on($('#lostForm'), small() ? .84 : .86) },
  { id: 'try', side: 'right', lit: '.board-holder', face: 'wow', text: 'White mates in two. I know how, but I am not telling.',
    again: 'Another one? I will wait right here.', at: () => on($('.board-holder'), small() ? .15 : .88) },
  { id: 'mistakes', side: 'left', sideSmall: 'right', lit: '.duo', face: 'worried', text: 'This is a blunder coming back as a puzzle. Miss it and you meet it again tomorrow.',
    at: () => on($('.duo .front'), small() ? .2 : .5, small() ? 26 : 14) },
  { id: 'returns', side: 'left', lit: '.returns', face: 'happy', text: 'Right first time? Then I wait a little longer before I ask again.', walk: () => [...document.querySelectorAll('#returns li')],
    at: () => { const b = box([...document.querySelectorAll('#returns li')].at(-1)); return { x: b.x + b.w / 2 - (small() ? 10 : 0), y: b.y - 13 }; } },
  { id: 'daily', side: 'left', lit: '#tasks', face: 'happy', text: 'Five small jobs. Do one and today counts for your streak.', hops: true, at: () => on($('#tasks'), small() ? .84 : .9) },
  { id: 'coach', side: 'left', lit: '.coach .phone', face: 'happy', text: 'This is me at work. I explain, you answer on the board.', at: () => on($('.coach .phone'), small() ? .78 : .6, 3) },
  { id: 'inside', side: 'right', lit: '#trio', face: 'happy', text: 'Openings, endgames and a whole book. I know my way around all of it.',
    at: () => on($('#trio .phone'), small() ? .22 : .5) },
  { id: 'get', side: 'right', big: true, lit: '.end .in > div:last-child', face: 'happy', text: 'That is everything. Your move!', at: () => { const b = box($('#perch')); return { x: b.x + b.w * (small() ? .3 : .32), y: b.y + b.h - 6 }; } },
];

export function startGuide() {
  const layer = h('div', { class: 'guide' }), text = h('p', { 'aria-live': 'polite' });
  const lead = h('button', { class: 'g-btn', type: 'button', onclick: () => next() }), stop = h('button', { class: 'g-btn plain', type: 'button', onclick: () => follow() }, 'I will scroll');
  const bye = h('button', { class: 'g-x', type: 'button', 'aria-label': 'Send the knight away', title: 'Send the knight away', onclick: () => leave() }, '×');
  const bubble = h('div', { class: 'g-bubble', role: 'region', 'aria-label': 'The knight' }, bye, text, h('div', { class: 'g-row' }, lead, stop));
  const back = $('#callKnight');
  const told = new Set();
  let cur = null, visits = 0, scrolled = scrollY, moving = 0, wide = innerWidth, leading = false, resting = false, gone = false, seenAt = null, since = 0, side = 'left', auto = false, lit = null, stirred = 0, asleep = false;

  const clk = clock((dt, now) => {
    if (resting) { const p = spot(cur); k.x = p.x; k.y = p.y; fx.ground = p.y; }
    k.draw(dt, now); fx.draw(dt, now); putBubble(); watch(now);
  });
  const size = s => (s?.big ? (small() ? 150 : 250) : small() ? 78 : 108);
  /** Where he stands at a stop: never partly past the edge of the screen. */
  const spot = s => { const p = s.at(), m = size(s) * .46 + 2; return { x: Math.max(m, Math.min(document.documentElement.clientWidth - m, p.x)), y: p.y }; };
  const k = knight(size(), clk), fx = k.fx = effects(k);
  const poke = h('button', { class: 'g-poke', type: 'button', tabindex: -1, 'aria-hidden': 'true', onclick: tickle });
  k.el.append(poke);
  layer.append(k.el, bubble);
  document.body.append(fx.el, layer);

  function setSize(s) { k.size = s; k.m.el.style.setProperty('--ms', s + 'px'); }
  function putBubble() {
    const gap = k.size * .5 + 14, W = document.documentElement.clientWidth, perch = $('#perch').getBoundingClientRect(),
      room = side === 'left' ? k.x - gap - 12 : (cur?.big && !small() ? perch.right + 14 : W - 12) - k.x - gap;
    bubble.style.width = Math.max(168, Math.min(310, room)) + 'px';
    const w = bubble.offsetWidth, tall = bubble.offsetHeight;
    bubble.style.transform = `translate(${Math.round(side === 'left' ? k.x - gap - w : k.x + gap)}px, ${Math.round(cur?.big ? k.y - k.size * .3 - tall * .9 : k.y - tall - 10)}px)`;
    bubble.dataset.side = side;
  }
  function say(words, face, ms = words.length * 16) {
    stirred = 0; asleep = false;
    let n = 0;
    text.replaceChildren(h('span', { class: 'sr' }, words), h('span', { 'aria-hidden': 'true' }, words.split(' ').flatMap(w => [h('span', { class: 'w' }, [...w].map(c => h('i', { style: { '--n': n++ } }, c))), ' '])));
    k.face(face); k.talk(calm ? 0 : ms);
    const left = STOPS.some(s => !told.has(s.id));
    lead.textContent = !leading ? 'Show me around' : 'Next'; lead.hidden = !left; stop.hidden = !leading; stop.textContent = left ? 'I will scroll' : 'Done';
    bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
    if (leading) (left ? lead : stop).focus({ preventScroll: true });
  }
  const hush = () => { bubble.classList.remove('in'); k.talk(0); };

  /** Which part of the page is the visitor looking at? The one whose place for him is nearest to just above the middle. */
  function here() {
    const vh = innerHeight, off = s => Math.abs(s.at().y - scrollY - vh * .42);
    if (scrollY + vh > document.documentElement.scrollHeight - 80) return STOPS.at(-1);
    const best = STOPS.reduce((a, s) => (off(s) < off(a) ? s : a)), y = best.at().y - scrollY;
    return y > 80 && y < vh * .86 && (best === cur || !cur || off(best) < off(cur) - 40) ? best : null;
  }
  /** Nobody has scrolled or touched anything for a while: he nods off. The next sign of life wakes him. */
  for (const ev of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(ev, () => { stirred = 0; if (asleep) { asleep = false; k.face('wow'); if (!calm) react(); } }, { passive: true });
  setInterval(() => { if (!document.hidden && resting && !leading && !asleep && ++stirred >= NAP) { asleep = true; hush(); k.face('sleep'); } }, 1000);
  function watch(now) {
    if (Math.abs(scrollY - scrolled) > 9) moving = now;   // a swipe is still running: he waits until it slows down
    scrolled = scrollY;
    if (leading || gone || !cur) return;
    const s = here();
    if (s !== seenAt) { seenAt = s; since = now; }
    if (s && s !== cur && now - since > .14 && now - moving > .1) visit(s);   // not for parts that only fly past
  }

  async function visit(s) {
    clk.cut(); hush(); resting = false; visits++;
    const from = cur, again = told.has(s.id);
    cur = s; seenAt = s;
    const p = spot(s), top = scrollY, big = size(s), small0 = k.size;
    try {
      if (calm) { setSize(big); k.sx = k.sy = 1; k.rot = 0; } else {
        const y = Math.min(top + innerHeight + k.size * 1.3, Math.max(top - 20, k.y)), r0 = ((k.rot % 360) + 540) % 360 - 180, { sx, sy, lean } = k;
        if (from && y === k.y && Math.abs(r0) + Math.abs(lean) + Math.abs(sy - 1) * 90 > 4) await clk.tween(130, t => { k.rot = mix(r0, 0, t); k.lean = mix(lean, 0, t); k.sx = mix(sx, 1, t); k.sy = mix(sy, 1, t); }, ease.out);   // stopped in mid-air: straighten up first
        k.sx = k.sy = 1; k.rot = 0; k.lean = 0;
        if (from) k.y = y;   // he was left behind: come in over the edge
        else { k.x = p.x - 220; k.y = top - 40; }
        fx.shadow = 1; fx.ground = k.y; k.face('happy');
        if (big !== small0) clk.tween(760, t => setSize(mix(small0, big, t)), ease.io).catch(() => {});
        const way = !again && s.walk?.();   // stop by stop, each jump longer than the last
        if (way) await walk(way);
        else await k.jump(p.x, p.y, { ms: Math.min(860, 520 + Math.hypot(p.x - k.x, p.y - k.y) * .35), flips: 1, crouch: from ? 110 : 0 });
        await k.turn(sideOf(s) === 'left' ? 1 : -1);
      }
      side = sideOf(s); k.dir = side === 'left' ? 1 : -1; k.idle = 1; resting = true; k.fx.shadow = 1;
      told.add(s.id); say(again && s.again || s.text, s.face);   // told only once he has said it: he may be on his way past
      if (calm) return;
      if (s.hops && !again && !leading) await jobs(s);
      if (s.big) { k.crown(); if (!again) { k.face('wow'); fx.confetti(k.x, k.y - k.size, 90); resting = false; await k.hop(46, 380); resting = true; } }
    } catch (e) { if (e !== CUT) throw e; }
  }
  /** Along the days until a puzzle comes back: the longer the wait, the longer the jump. */
  async function walk(dots) {
    const last = dots.length - 1;
    for (let i = 0; i <= last; i++) {
      const b = box(dots[i]), x = i === last ? spot(cur).x : b.x + b.w / 2, far = Math.abs(x - k.x);
      await k.jump(x, b.y - 13, { ms: i ? 260 + far * .55 : 620, high: i ? 34 + far * .16 : undefined, flips: i === last || !i ? 1 : 0, crouch: 60, power: .5 });
      fx.sparks(k.x, k.y, 7, .6);
    }
  }
  /** Over the five exercises, one hop each, and back. */
  async function jobs(s) {
    const tiles = [...document.querySelectorAll('#tasks li')], home = k.x;
    if (small()) return;
    await clk.tween(900);
    resting = false;
    hush();
    for (const li of [tiles[4], tiles[3], tiles[2], tiles[1], tiles[0]]) { const b = box(li); await k.jump(b.x + b.w / 2, b.y, { ms: 250, high: 52, crouch: 40, power: .45 }); fx.sparks(k.x, k.y, 7, .6); }
    await clk.tween(120);
    await k.jump(home, s.at().y, { ms: 760, high: 190, flips: 2, crouch: 120 });
    await k.turn(1); resting = true; say(s.text, 'happy');
  }

  /* ---- he leads: only after a click ---- */
  async function next() {
    const at = STOPS.indexOf(cur), s = [...STOPS.slice(at + 1), ...STOPS.slice(0, at)].find(x => x !== cur && !told.has(x.id));
    if (!s) return follow();
    leading = true; document.body.classList.add('led'); unlight();
    const p = s.at(), t = $(s.lit), b = box(t), H = innerHeight, head = 76, top = Math.min(p.y - Math.max(size(s) * 1.25, small() ? 225 : 180), b.y - 20) - head, end = b.y + b.h + 24;
    const y1 = Math.max(0, Math.min(document.documentElement.scrollHeight - H, end - top > H ? top : top - (H - (end - top)) / 2)), y0 = scrollY;
    fx.dark(true, k.x, k.y - scrollY);
    const go = visit(s);
    auto = true;
    if (calm) scrollTo({ top: y1, behavior: 'instant' });
    else await clk.tween(760, e => scrollTo({ top: mix(y0, y1, e), behavior: 'instant' }), ease.io).catch(() => {});
    auto = false;
    if (!leading || cur !== s) return;
    lit = t; t.classList.add('g-lit'); fx.light(t);
    await go;
  }
  function unlight() { lit?.classList.remove('g-lit'); lit = null; fx.light(null); }
  function follow() {
    if (!leading) return;
    leading = false; document.body.classList.remove('led'); unlight(); fx.dark(false, k.x, k.y - scrollY);
    if (auto) { clk.cut(); auto = false; seenAt = null; const s = cur; cur = STOPS[0] === s ? STOPS[1] : STOPS[0]; visit(s); return; }
    stop.hidden = true; lead.textContent = 'Show me around';
  }
  for (const ev of ['wheel', 'touchmove']) addEventListener(ev, () => follow(), { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' || (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && !e.target.closest?.('#board, input'))) follow(); });
  document.querySelector('.top').addEventListener('click', () => follow());

  /* ---- he notices what happens on the page ---- */
  let giggling = false;
  async function react(words, face, party) {
    if (gone || !resting || giggling) return;
    if (words) say(words, face);
    if (calm) return;
    const mine = visits; giggling = true; resting = false;
    if (party) { fx.confetti(k.x, k.y - k.size * .7, party); }
    try { await k.hop(party ? 70 : 24, party ? 420 : 240); if (party) await k.hop(40, 300); } catch (e) { if (e !== CUT) throw e; } finally { giggling = false; if (!gone && mine === visits) resting = true; }   // not when he has left for another stop meanwhile
  }
  addEventListener('chessora-puzzle', e => { if (cur?.id === 'try') ({ wrong: () => react('Not that one. Look for a check.', 'worried'), half: () => react('Yes! One more move.', 'happy'), mate: () => react('Checkmate! Now do that every day.', 'wow', 46) })[e.detail]?.(); });
  addEventListener('chessora-screen', () => { if (cur?.id === 'hero' && small()) react(); });   // the phone he stands on hops
  $('#lostForm').addEventListener('focusin', () => { if (cur?.id === 'lost' && !told.has('typing')) { told.add('typing'); react('Good. I only look, I do not laugh.', 'happy'); } });
  function tickle() { if (!bubble.classList.contains('in')) say(cur.again || cur.text, 'wow'); else k.face('wow'); fx.sparks(k.x, k.y - k.size * .7, 14); react(); }

  function leave() {
    follow(); gone = true; resting = false; clk.cut(); hush(); back.hidden = false; fx.shadow = 0;
    try { sessionStorage.setItem('chessora.knight', 'away'); } catch { /* private mode */ }
    const y0 = k.y, end = () => { layer.hidden = true; };
    if (calm) return end();
    clk.tween(420, t => { k.y = mix(y0, scrollY - 60, t); k.sy = 1 + .3 * t; k.sx = 1 / k.sy; }, ease.in).then(end, end);
  }
  back.addEventListener('click', () => { gone = false; layer.hidden = false; back.hidden = true; try { sessionStorage.removeItem('chessora.knight'); } catch { /* private mode */ } cur = null; k.sx = k.sy = 1; visit(here() || STOPS.at(-1)); });
  addEventListener('resize', () => { fx.size(); if (innerWidth !== wide) { wide = innerWidth; if (cur) setSize(size(cur)); } });   // a phone's address bar coming or going is no reason to touch him

  let away = false;
  try { away = sessionStorage.getItem('chessora.knight') === 'away'; } catch { /* private mode */ }
  k.x = innerWidth / 2; k.y = scrollY - 200;
  if (away) { gone = true; layer.hidden = true; back.hidden = false; return; }
  setTimeout(() => { if (!gone) visit(here() || STOPS[0]); }, calm ? 0 : 1100);
}
