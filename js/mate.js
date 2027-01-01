// Checkmate: six scenes played over the board (the last three are 3D films, in js/mate3d/), and the beaten king that stays behind (face, tear, purple #).
// The real board already shows the final position underneath, so a scene can be skipped (tap or key) or cut off at any time.
import { Chess } from '../vendor/chess.js';
import { h, FILES, pieceImg } from './util.js';
import { Board } from './board.js';
import { store } from './store.js';
import { cine, hush } from './cine.js';
import { anim, emit, chips, rays, mid, buzz, css, calm, wave, ringAt, onPiece, pieceEl, sqMid, moved, SPRING } from './fx.js';

export const MATES = [['spot', 'Spotlight'], ['manga', 'Manga'], ['net', 'No way out'], ['crow', 'Crows'], ['hole', 'Black hole'], ['midnight', 'Midnight']];
const FILMS = ['crow', 'hole', 'midnight'];
const PURPLE = '#8440d6', INK = '#111';
const HASH = '<svg viewBox="0 0 24 24"><path d="M9.6 4.5L7.6 19.5M16.4 4.5L14.4 19.5M4.8 9.3H19.8M4.2 14.7H19.2"/></svg>';
const TEAR = '<svg viewBox="0 0 30 40"><path d="M15 2C20 12 27 18 27 26A12 12 0 0 1 3 26C3 18 10 12 15 2Z" fill="#58b8f0" stroke="#1d5f8f" stroke-width="3"/><path d="M9 26a6 6 0 0 0 5 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
// drawn on the body of the Staunty king; the classic king has no room for a face
const FACES = {
  sad: '<path d="M33 41L43 37M67 41L57 37"/><path d="M34 48Q39 52 44 48M56 48Q61 52 66 48"/><path d="M42 63Q46 57 50 60T58 62"/>',
  shock: '<path d="M33 38Q38 34 43 37M67 38Q62 34 57 37"/><circle cx="39" cy="46" r="4.6"/><circle cx="61" cy="46" r="4.6"/><ellipse cx="50" cy="60" rx="4.4" ry="5.6"/>',
};
const staunty = () => pieceImg('w', 'k').includes('staunty');
const face = (kind, color) => (staunty() ? `<svg class="mt-face" viewBox="0 0 100 100" stroke="${color === 'w' ? '#33302c' : '#f4efe6'}">${FACES[kind]}</svg>` : '');

/* ------------------------------------------------------------------ the beaten king */
const beaten = new WeakMap(), scenes = new WeakMap();
const signature = b => [...b.pieces].map(([s, p]) => s + p.color + p.type).sort().join();
/** Gives the king its face, tear and #. They go away by themselves when the position changes. pop: with movement and sound. */
export function defeat(board, sq, { fallen = false, pop = true } = {}) {
  beaten.get(board)?.();
  const el = pieceEl(board, sq), color = board.pieces.get(sq)?.color;
  if (!el) return;
  const img = el.style.backgroundImage, side = board.xy(sq)[0] > 3 ? -1 : 1;
  const body = h('div', { class: 'mt-king' + (fallen ? ' fallen' : ''), style: { backgroundImage: img, '--fall': 82 * side + 'deg', '--lie': -24 * side + '%' }, html: face('sad', color) });
  const tear = h('div', { class: 'mt-tear' + (calm() ? '' : ' run') + (staunty() ? '' : ' low'), html: TEAR }), hash = h('div', { class: 'mt-hash', html: HASH });
  el.style.backgroundImage = 'none';
  el.append(body, ...(fallen ? [] : [tear]), hash);
  if (fallen) body.append(tear);
  if (pop) {
    if (fallen) anim(body, [0, 14, 90, 76, 82].map((r, i) => ({ transform: `translate(${-r * side * .3}%, ${-r * .146}%) rotate(${r * side}deg)`, offset: [0, .25, .66, .82, 1][i] })), { duration: 600, easing: 'ease-in' });
    else anim(body, [{ transform: 'none' }, { transform: 'scale(1.1, .82)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    anim(hash, [{ transform: 'scale(3.4) rotate(40deg)', opacity: 0 }, { transform: 'scale(.86)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 380, easing: 'ease-in', fill: 'backwards' });
  }
  const was = signature(board);
  const undo = () => { seen.disconnect(); beaten.delete(board); body.remove(); tear.remove(); hash.remove(); el.style.backgroundImage = img; };
  const seen = new MutationObserver(() => { if (signature(board) !== was) undo(); });
  seen.observe(board.piecesEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  beaten.set(board, undo);
}
/** Stop a running scene and take the beaten king away. */
export function clearMate(board) { const stop = scenes.get(board); scenes.delete(board); stop?.(); beaten.get(board)?.(); }

/* ------------------------------------------------------------------ playing a scene */
let turn = Math.floor(Math.random() * MATES.length);
/** The app's way in: the scene chosen in Settings, or each of them in turn. m is the mating chess.js move; won: true, false or undefined (nobody's game). */
export function playMate(board, m, { won, style = store.get('mateFx', 'mix') } = {}) {
  if (style === 'off') { clearMate(board); moved(board, { ...m, mate: true }); return Promise.resolve(); }   // only the king falls
  return mateScene(board, m, { won, style: MATES.some(([id]) => id === style) ? style : MATES[turn++ % MATES.length][0] });
}
let films = null;
const loadFilms = () => (films ||= import('./mate3d/film.js').catch(e => { films = null; throw e; }));
/** A page where a game may end in mate calls this: the 3D code is fetched while the game goes on. */
export function readyMate() {
  const style = store.get('mateFx', 'mix');
  if (!calm() && (style === 'mix' || FILMS.includes(style))) setTimeout(() => loadFilms().catch(() => {}), 2500);
}
const STOP = Symbol('stop');
export async function mateScene(board, m, { style = 'spot', won } = {}) {
  clearMate(board);
  const end = new Chess(m.after), loser = end.turn(), ks = [...board.pieces].find(([, p]) => p.type === 'k' && p.color === loser)?.[0];
  if (!ks) return;
  const chord = won === false ? 'lost' : 'won', fallen = style === 'net';
  if (calm()) { cine(style, 'slam'); cine(style, chord, { delay: 350 }); defeat(board, ks, { fallen }); return; }
  board.setPosition(m.after, { animate: false, lastMove: [m.from, m.to] });
  const ov = h('div', { class: 'mt mt-' + style, 'aria-hidden': 'true' });
  board.root.append(ov);
  let live = true, stop;
  const stopped = new Promise(r => { stop = () => { live = false; r(); }; });
  const skip = e => { if (e.type === 'keydown' && !['Escape', 'Enter', ' '].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); stop(); };
  ov.addEventListener('pointerdown', skip); document.addEventListener('keydown', skip, true);
  scenes.set(board, stop);
  const x = {
    m, ks, loser, end, ov, board, chord, W: ov.clientWidth,
    /** Every step of a scene is awaited through this, so a skipped scene goes no further. */
    async go(p) { await (typeof p === 'number' ? new Promise(r => setTimeout(r, p)) : p); if (!live || !ov.isConnected) throw STOP; },
    get live() { return live && ov.isConnected; },
    play: (n, o) => { if (live) cine(style, n, o); },
    ring: (i, delay) => { if (live) cine(style, 'ring', { i, delay }); },
  };
  let done = false;
  const scene = () => (FILMS.includes(style) ? film(x, style).then(ok => { if (!ok) { ov.className = 'mt mt-' + (style = 'spot'); return SCENES.spot(x); } }) : SCENES[style](x));
  await Promise.race([stopped, new Promise(r => setTimeout(r, FILMS.includes(style) ? 20000 : 12000)), scene().then(() => { done = true; }, e => { if (e !== STOP) console.error(e); })]);
  const gone = scenes.get(board) !== stop || !board.root.isConnected;      // another position is on its way, or the page was left
  live = false; if (!done) hush();
  document.removeEventListener('keydown', skip, true);
  if (scenes.get(board) === stop) scenes.delete(board);
  if (!gone && pieceEl(board, ks)) defeat(board, ks, { fallen, pop: false });
  if (done) await anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
  ov.remove();
}

/* ------------------------------------------------------------------ tools for the scenes */
/** A second board with the position before the mate, on a camera that can move and zoom. */
function camera(x, into = x.ov) {
  const cam = h('div', { class: 'mt-cam' });
  into.append(cam);
  const b = new Board(cam, { fen: x.m.before, orientation: x.board.orientation, coords: x.board.coords, wrap: false }), W = x.W, C = W / 2;
  const c = {
    b, cam, now: null,
    at(sq, z = 1, rot = 0, free = false) {
      const [i, j] = sq ? b.xy(sq) : [3.5, 3.5], k = v => { const p = (v + .5) * W / 8; return free ? p : Math.max(C / z, Math.min(W - C / z, p)); };
      return `translate(${C}px, ${C}px) scale(${z}) rotate(${rot}deg) translate(${-k(i)}px, ${-k(j)}px)`;
    },
    to(sq, z, ms, { rot, free, easing = 'cubic-bezier(.5, 0, .2, 1)' } = {}) {
      const next = c.at(sq, z, rot, free), from = c.now || c.at();
      c.now = next;
      return anim(cam, [{ transform: from }, { transform: next }], { duration: ms, easing, fill: 'forwards' });
    },
  };
  return c;
}
let filters = 0;
/** The mating piece draws back, then flies with motion blur (as strong as it is fast, along its path) and afterimages. Resolves on landing. */
async function strike(x, { b }, { ms = 230, wind = 300, pull = .22, onGo } = {}) {
  const { m, ov } = x, el = pieceEl(b, m.from), W = x.W / 8, [x0, y0] = b.xy(m.from), [x1, y1] = b.xy(m.to), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 180 / Math.PI;
  const id = 'mt-blur' + ++filters, img = el.style.backgroundImage;
  const svg = h('div', { style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' }, html: `<svg width="0" height="0"><filter id="${id}" x="-150%" y="-30%" width="400%" height="160%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>` });
  const pic = h('div', { style: { backgroundImage: img, transform: `rotate(${-a}deg)` } }), rot = h('div', { style: { transform: `rotate(${a}deg)` } }, pic), mover = h('div', { class: 'mt-mover' }, rot);
  ov.append(svg); b.piecesEl.append(mover); el.style.visibility = 'hidden';
  const put = k => { mover.style.transform = `translate(${(x0 + dx * k) * W}px, ${(y0 + dy * k) * W}px)`; };
  put(0);
  const blur = svg.querySelector('feGaussianBlur'), back = -pull / len;
  if (wind) {
    x.play('charge');
    await x.go(new Promise(res => { const t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / wind)); put(back * (1 - (1 - k) ** 2)); rot.style.translate = `${Math.sin(t / 9) * k * W * .025}px 0`; if (k < 1 && ov.isConnected) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }));
  }
  rot.style.translate = ''; rot.style.filter = `url(#${id})`;
  x.play('strike'); onGo?.();
  let last = back, ghost = back, hit = false;
  const target = m.captured && (/e/.test(m.flags) ? m.to[0] + m.from[1] : m.to);
  await x.go(new Promise(res => {
    const t0 = performance.now(), f = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / ms)), pos = back * (wind ? 1 : 0) + (1 - back * (wind ? 1 : 0)) * k ** 2.2;
      put(pos);
      blur.setAttribute('stdDeviation', `${Math.min(W * .55, (pos - last) * len * W * .42).toFixed(1)} 0`);
      last = pos;
      if ((pos - ghost) * len > .42) {
        ghost = pos;
        const g = h('div', { class: 'mt-ghost', style: { backgroundImage: img, transform: mover.style.transform } });
        b.piecesEl.append(g);
        anim(g, [{ opacity: .5 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).then(() => g.remove());
      }
      if (!hit && target && k > .9) { hit = true; const t = pieceEl(b, target); if (t) t.style.visibility = 'hidden'; }
      if (k < 1 && ov.isConnected) requestAnimationFrame(f); else res();
    };
    requestAnimationFrame(f);
  }));
  b.setPosition(m.after, { animate: false, lastMove: [m.from, m.to] });
  mover.remove(); svg.remove();
  const p = pieceEl(b, m.to); p.style.visibility = '';
  onPiece(p, [{ t: 'scale(1.25, .8)' }, { t: 'scale(.94, 1.08)', offset: .5 }, { t: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}
const shakeIt = (el, px) => el.animate([0, -1, .8, -.6, .4, -.2, 0].map((k, i) => ({ translate: `${k * px}px ${(i % 2 ? .7 : -.7) * k * px}px` })), { duration: 380, easing: 'ease-out' });
const flash = (ov, o = .85) => { const f = h('div', { class: 'mt-flash' }); ov.append(f); anim(f, [{ opacity: o }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).then(() => f.remove()); };
function burst(x, b, { color = css('--gold'), n = 1 } = {}) {
  const [px, py, w] = sqMid(b, x.m.to), bits = x.m.color === 'w' ? ['#3b3834', '#6a645b', '#57514a'] : ['#fffaf0', '#e8ddc9', '#cfc0a6'];
  emit(x.ov, [...rays(px, py, 18, { color, r: w * .45, speed: w * 9, size: Math.max(2.5, w * .05) }), ...chips(px, py, (x.m.captured ? 34 : 14) * n, { speed: w * 6, up: w * 2, size: [w * .06, w * .18], colors: x.m.captured ? bits : [css('--sq-light'), css('--sq-dark'), color], life: [.6, 1.1] })]);
}
/** The squares around the king and who shuts them: { sq, own: his own piece stands there, all: the enemies that guard it, the checking piece first }. */
function exits({ m, ks, end, loser }) {
  const open = new Chess(m.after); open.remove(ks);   // without the king, so nothing hides behind it
  const f = FILES.indexOf(ks[0]), r = Number(ks[1]), checkers = end.attackers(ks, m.color), out = [];
  for (const [i, j] of [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]) {
    const sq = f + i >= 0 && f + i < 8 && r + j >= 1 && r + j <= 8 ? FILES[f + i] + (r + j) : null;
    if (!sq) continue;
    const own = end.get(sq)?.color === loser;
    out.push({ sq, own, all: own ? [] : open.attackers(sq, m.color).sort((p, q) => checkers.includes(q) - checkers.includes(p)) });
  }
  return { out, checkers };
}
const trembleKing = (b, ks, ms) => { const el = pieceEl(b, ks), n = Math.round(ms / 45); return onPiece(el, Array.from({ length: n + 1 }, (_, i) => ({ t: `translateX(${i === n ? 0 : i % 2 ? 2.5 : -2.5}%)` })), { duration: ms }); };

/* ------------------------------------------------------------------ the 3D films */
/** Who plays: the mating piece, and as few others as it takes to give the check and shut every way out. Nobody else is shown. */
function cast(x) {
  const { m, ks, end, board } = x, { out, checkers } = exits(x), team = new Set([m.to, ...checkers]);
  for (const e of out) if (e.all.length && !e.all.some(s => team.has(s))) team.add(e.all[0]);
  const others = [...team].filter(s => s !== m.to).map(s => [s, end.get(s).type]);
  return { type: m.promotion || m.piece, color: m.color, king: ks, from: m.from, to: m.to, others, allies: others.map(o => o[1]), side: (board.xy(m.from)[0] - board.xy(ks)[0] || board.xy(m.to)[0] - board.xy(ks)[0]) < 0 ? -1 : 1 };
}
/** Plays a film of js/mate3d/. false: this device or connection cannot show it. */
async function film(x, name) {
  const { ov, board, ks } = x, cv = h('canvas', { class: 'mt-3d' });
  let f = null;
  try {
    const built = loadFilms().then(mod => { if (!x.live) throw STOP; ov.append(cv); return mod.makeFilm(cv, name, x.W, cast(x)); }).then(made => { if (x.live && f !== false) f = made; else made.dispose(); });
    built.catch(() => {});
    const late = new Promise((_, no) => setTimeout(no, 7000, new Error('the film takes too long')));
    await x.go(Promise.all([Promise.race([built, late]), anim(ov, [{ background: 'transparent' }, { background: '#050308' }], { duration: 320, fill: 'forwards' })]));
  } catch (e) {
    if (e === STOP) throw e;
    console.warn('3D checkmate:', e); f = false; cv.remove();
    return false;
  }
  try {
    let t = 0, next = 0, last = performance.now();
    cv.style.opacity = 1;
    await x.go(new Promise(res => {
      const frame = now => {
        if (!x.live) return res();
        const ms = now - last; last = now; t += Math.min(.1, Math.max(0, ms) / 1000);
        for (; next < f.cues.length && f.cues[next][0] <= t; next++) { const [, n, o = {}] = f.cues[next]; x.play(n === 'chord' ? x.chord : n, o); if (o.buzz) buzz(o.buzz); }
        f.show(Math.min(t, f.dur)); f.pace(ms);
        if (t < f.dur) requestAnimationFrame(frame); else res();
      };
      requestAnimationFrame(frame);
    }));
    // back to the real board, where the king gets his face
    x.play('hash', { delay: 380 }); x.play('tear', { delay: 200 });
    anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
    defeat(board, ks);
    await x.go(1000);
  } finally { f.dispose(); }
  return true;
}

/* ------------------------------------------------------------------ the three scenes drawn on the board */
const SCENES = {
  /** 1. The light finds the piece, it strikes, the light finds the king. The squares light up and the king gives in. */
  async spot(x) {
    const c = camera(x), { b } = c, { m, ks, W } = x, dark = h('div', { class: 'mt-dark' });
    c.cam.append(dark);
    let lit = null;
    const light = (sq, ms, k = 1, easing = 'cubic-bezier(.5, 0, .2, 1)') => { const [i, j] = b.xy(sq), t = `translate(${(i - 3.5) * W / 8}px, ${(j - 3.5) * W / 8}px) scale(${k})`, from = lit || `translate(${(i - 3.5) * W / 8}px, ${(j - 3.5) * W / 8}px) scale(3)`; lit = t; return anim(dark, [{ transform: from }, { transform: t }], { duration: ms, easing, fill: 'forwards' }); };
    x.play('focus');
    anim(dark, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, fill: 'forwards' });
    light(m.from, 640);
    await x.go(c.to(m.from, 2, 680));
    await strike(x, c, { onGo() { const e = 'cubic-bezier(.6, 0, .6, 1)'; c.to(m.to, 2.15, 260, { easing: e }); light(m.to, 250, 1.1, e); } });
    x.play('slam'); buzz([20, 30, 50]); flash(x.ov); shakeIt(x.board.root, W * .022); burst(x, b);
    await x.go(420);
    light(ks, 380, .95);
    await x.go(c.to(ks, 2.2, 400));
    x.play('beat'); trembleKing(b, ks, 420);
    await x.go(440);
    anim(dark, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, fill: 'forwards' });
    await x.go(c.to(null, 1, 380));
    await x.go(wave(b, m.to, { step: 55, ring: x.ring }));
    x.play('hash', { delay: 640 }); x.play('tear', { delay: 420 }); x.play(x.chord, { delay: 700 });
    c.to(ks, 1.9, 420);
    await x.go(260);
    defeat(b, ks);
    await x.go(1450);
    await x.go(c.to(null, 1, 380));
  },

  /** 2. A manga page over the board: the attacker, the king's shock, the blow between them, the king beaten. */
  async manga(x) {
    const { m, ks, W, ov, loser } = x, kind = m.promotion || m.piece;
    const edge = p => h('div', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="edge"><polygon points="${p}"/></svg>` }).firstChild;
    const R = (a, z) => a + Math.random() * (z - a);
    // streaks of wind: long thin wedges, drawn twice side by side so they can run on without a seam
    const wind = (n, y0, y1, thick, cls = '') => { const one = Array.from({ length: n }, () => [R(0, 70), R(y0, y1), R(18, 60), R(.15, thick)]); return h('div', { html: `<svg class="mt-wind ${cls}" viewBox="0 0 200 100" preserveAspectRatio="none">${[-100, 0, 100].map(o => one.map(([a, y, l, t]) => `<path d="M${a + o} ${y}l${l} ${-t}v${2 * t}z"/>`).join('')).join('')}</svg>` }).firstChild; };
    const focus = (cx, cy, r) => h('div', { html: `<svg class="mt-focus" viewBox="0 0 100 100" style="transform-origin:${cx}% ${cy}%">${Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * 6.283 + R(-.03, .03), q = R(.012, .034), n = r * R(.9, 1.35), P = (l, k) => `${(cx + Math.cos(k) * l).toFixed(1)} ${(cy + Math.sin(k) * l).toFixed(1)}`; return `<path d="M${P(n, a)}L${P(110, a - q)}L${P(110, a + q)}Z"/>`; }).join('')}</svg>` }).firstChild;
    const big = (color, type, inner = '') => { const pic = h('div', { style: { backgroundImage: `url(${pieceImg(color, type)})` }, html: inner }); return { pic, el: h('div', { class: 'mt-big' }, pic) }; };
    const slide = (el, from, ms, d = 0) => anim(el, [{ transform: from }, { transform: 'none' }], { duration: ms, delay: d, easing: 'cubic-bezier(.15, .9, .3, 1)', fill: 'both' });

    const hero = big(m.color, m.piece), king = big(loser, 'k', face('shock', loser)), paper = h('div', { class: 'mt-paper' });
    const p1 = h('div', { class: 'mt-panel mt-p1' }, h('div', { class: 'mt-tone' }), wind(26, 2, 38, .5), hero.el, wind(7, 4, 36, .35, 'white'), edge('1.5,1.5 98.5,1.5 98.5,31 1.5,39'));
    const cry = h('b', { class: 'mt-cry', style: { left: '20%', top: '73%' } }, '!!');
    const p3 = h('div', { class: 'mt-panel mt-p3' }, h('div', { class: 'mt-tone' }), focus(69, 82, 27), king.el, cry, edge('1.5,61 98.5,68.5 98.5,98.5 1.5,98.5'));
    const p2 = h('div', { class: 'mt-panel mt-p2', style: { visibility: 'hidden' } });
    ov.append(paper);
    anim(paper, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });

    // the attacker comes in on the side and gathers speed
    ov.append(p1); x.play('panel'); slide(p1, 'translateX(-105%)', 260);
    anim(hero.el, [{ transform: 'translateX(-90%) skewX(-14deg)' }, { transform: 'translateX(4%) skewX(-5deg)', offset: .45 }, { transform: 'translateX(12%) skewX(-3deg)' }], { duration: 1100, delay: 80, easing: 'ease-out', fill: 'both' });
    const [lx, ly] = [ov.getBoundingClientRect().left, ov.getBoundingClientRect().top];
    const gust = (y0, y1, n, color, v = 2.6) => emit(ov, Array.from({ length: n }, () => ({ kind: 'line', x: lx - W * .2, y: ly + W * R(y0, y1), vx: W * R(v * .6, v * 1.3), vy: W * R(-.06, .06), drag: 0, size: R(1, W * .008), life: R(.4, .8), age: -R(0, .55), color })));
    gust(.03, .33, 26, INK);
    await x.go(720);
    // the king sees it coming
    ov.append(p3); x.play('panel'); slide(p3, 'translateX(105%)', 260);
    anim(cry, [{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(0) rotate(-20deg)', offset: .4 }, { transform: 'scale(1.25) rotate(8deg)', offset: .75 }, { transform: 'rotate(4deg)' }], { duration: 520, fill: 'both' });
    x.play('beat', { delay: 280 });
    king.pic.animate([{ translate: '-1% 0' }, { translate: '1% 0' }], { duration: 70, iterations: 14, direction: 'alternate' });
    await x.go(760);
    // it is gone from its panel, and the blow lands in the middle one
    ov.append(p2);
    const c = camera(x, p2), z = 2.1;
    p2.append(wind(16, 33, 66, .3, 'white'), edge('1.5,41.5 98.5,33.5 98.5,66 1.5,58.5'));
    c.cam.style.transform = c.now = c.at(m.from, z, -7, true);
    anim(hero.el, [{ transform: 'translateX(12%) skewX(-3deg)', filter: 'blur(0)' }, { transform: 'translateX(2%) skewX(3deg)', filter: 'blur(0)', offset: .35 }, { transform: 'translateX(230%) skewX(-26deg)', filter: 'blur(5px)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
    x.play('strike', { delay: 120 }); gust(.03, .33, 22, INK, 5);
    const swish = h('b', { class: 'mt-swish' }, 'SWISH');
    p1.append(swish);
    anim(swish, [{ transform: 'translateX(-90%) skewX(-30deg)', opacity: 0 }, { transform: 'translateX(-90%) skewX(-30deg)', opacity: 0, offset: .4 }, { transform: 'translateX(6%) skewX(-16deg)', opacity: 1, offset: .75 }, { transform: 'rotate(-4deg)', opacity: 1 }], { duration: 560, easing: 'ease-out', fill: 'both' });
    await x.go(300);
    p2.style.visibility = ''; x.play('panel');
    slide(p2, 'translateX(-105%)', 200);
    await x.go(160);
    await strike(x, c, { wind: 0, ms: 260, onGo() { c.to(m.to, z * 1.15, 280, { rot: -7, free: true, easing: 'cubic-bezier(.6, 0, .7, 1)' }); gust(.4, .6, 26, '#fff', 5); } });
    x.play('slam'); buzz([20, 30, 60]); shakeIt(x.board.root, W * .03);
    ov.animate([{ filter: 'invert(1)' }, { filter: 'invert(1)', offset: .99 }, { filter: 'none' }], { duration: 90 });
    burst(x, c.b, { color: '#fff' });
    // the king is hit
    cry.remove();
    king.pic.innerHTML = face('sad', loser);
    king.pic.append(h('div', { class: 'mt-tear run' + (staunty() ? '' : ' low'), html: TEAR }));
    anim(king.el, [{ transform: 'none' }, { transform: 'translate(9%, 3%) rotate(13deg)', offset: .3 }, { transform: 'translate(3%, 4%) rotate(7deg)' }], { duration: 460, easing: 'ease-out', fill: 'forwards' });
    x.play('tear', { delay: 330 });
    await x.go(420);
    const hash = h('div', { class: 'mt-hashbig', html: HASH });
    p3.append(hash);
    x.play('hash', { delay: 170 }); x.play(x.chord, { delay: 260 });
    anim(hash, [{ transform: 'scale(4) rotate(50deg)', opacity: 0 }, { transform: 'scale(.88) rotate(-12deg)', opacity: 1, offset: .75 }, { transform: 'rotate(-8deg)', opacity: 1 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    await x.go(1500);
    // the page flies apart; the board is behind it, with the king as it stays
    defeat(x.board, ks, { pop: false });
    x.play('panel');
    const off = (el, to) => anim(el, [{ transform: 'none' }, { transform: to }], { duration: 300, easing: 'cubic-bezier(.6, 0, .9, .5)', fill: 'forwards' });
    off(p1, 'translate(-104%, -12%)'); off(p3, 'translate(104%, 12%)'); anim(paper, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    await x.go(anim(p2, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scaleY(.02)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' }));
  },

  /** 3. Night falls over the board and every way out is shut in front of the king, by the piece that really guards it. Then the check itself. */
  async net(x) {
    const c = camera(x), { b } = c, { m, ks, W } = x;
    await strike(x, c, { ms: 240, wind: 260 });
    x.play('slam'); shakeIt(x.board.root, W * .012); burst(x, b);
    await x.go(320);
    const night = h('div', { class: 'mt-night' }), lines = h('div', { html: '<svg class="mt-lines" viewBox="0 0 8 8"></svg>' }).firstChild;
    b.root.append(night, lines);
    x.play('focus');
    anim(night, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, fill: 'forwards' });
    c.to(ks, 1.3, 620);
    const { out, checkers } = exits(x);
    const beam = (from, to, { color, w, ms }) => {
      const [x0, y0] = b.xy(from), [x1, y1] = b.xy(to), l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      for (const [k, v] of Object.entries({ x1: x0 + .5, y1: y0 + .5, x2: x1 + .5, y2: y1 + .5, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 2' })) l.setAttribute(k, v);
      lines.append(l);
      return anim(l, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, easing: 'ease-out', fill: 'both' });
    };
    await x.go(420);
    let n = 0;
    for (const e of out) {
      const by = e.all.find(s => !checkers.includes(s)) ?? e.all[0];   // rather not the checking piece: it has its own moment
      if (by) { beam(by, e.sq, { color: '#b58cff', w: .07, ms: 110 }); onPiece(pieceEl(b, by), [{ t: 'scale(1)' }, { t: 'scale(1.16)' }, { t: 'scale(1)' }], { duration: 220 }); await x.go(90); }
      const [i, j] = b.xy(e.sq), t = h('div', { class: 'mt-tile' + (e.own ? ' own' : ''), style: { left: i * 12.5 + '%', top: j * 12.5 + '%' }, html: e.own ? '' : '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>' });
      b.root.append(t);
      anim(t, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-in' });
      x.play('lock', { i: n++ });
      const [dx, dy] = [i - b.xy(ks)[0], j - b.xy(ks)[1]];
      onPiece(pieceEl(b, ks), [{ t: 'translate(0, 0)' }, { t: `translate(${dx * 16}%, ${dy * 16}%)` }, { t: 'translate(0, 0)' }], { duration: 190, easing: 'ease-out' });   // it looks for a way out
      await x.go(105);
    }
    x.play('beat'); trembleKing(b, ks, 380);
    await x.go(400);
    x.play('beam');
    await x.go(Promise.all(checkers.map(s => beam(s, ks, { color: '#ffd76a', w: .2, ms: 170 }))));
    x.play('verdict'); buzz([30, 30, 70]); flash(x.ov, .7); shakeIt(x.board.root, W * .026);
    const [kx, ky, kw] = sqMid(b, ks);
    emit(x.ov, [...rays(kx, ky, 22, { color: '#c9a6ff', r: kw * .4, speed: kw * 10, size: 4 }), ...chips(kx, ky, 40, { speed: kw * 6, up: kw * 2.5, size: [kw * .07, kw * .2], colors: [PURPLE, '#b58cff', '#ffd76a'], life: [.7, 1.3] })]);
    ringAt(b, ks, 'bad');
    defeat(b, ks, { fallen: true });
    x.play('topple', { delay: 60 }); x.play('hash', { delay: 640 }); x.play(x.chord, { delay: 700 }); x.play('tear', { delay: 900 });
    await x.go(500);
    for (const e of [lines, night, ...b.root.querySelectorAll('.mt-tile')]) anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, fill: 'forwards' });
    wave(b, ks, { color: '#a874ff', step: 45, ring: x.ring });
    await x.go(1300);
    await x.go(c.to(null, 1, 380));
  },
};
