// Small square pictures for menu cards: part of a board that shows what a set trains, drawn as one SVG.
// These are bare teaching diagrams, not puzzles. tools/check_pictures.mjs verifies them with chess.js.
import { h, pieceImg } from './util.js';
import { parsePlacement } from './board.js';

const NS = 'http://www.w3.org/2000/svg';
const COLORS = { g: '#4f9d4a', r: '#d8402f', o: '#ef9a1a' };
const XY = s => [s.charCodeAt(0) - 97, 8 - Number(s[1])];

/**
 * fen; at: bottom-left square of the part shown, n: its size in squares;
 * arrows: ['g:e2e4', 'r:d8h4', 'g1:e2e4'] (colour, optional number); hot: squares marked red;
 * ghost: { square: 'wN' } pieces drawn faintly (only imagined); dots: squares marked with a dot;
 * rows: height in squares when the part shown is wider than it is high;
 * icon: 'clock', 'book' or 'lens' drawn over the board. Leave out at and n for the whole board.
 */
export const PICTURES = {
  hanging: { fen: '6k1/5ppp/8/4n3/8/3P4/5PPP/4R1K1 w - - 0 1', at: 'c1', n: 5, arrows: ['g:e1e5'], hot: ['e5'] },
  trapped: { fen: '6k1/5ppp/8/8/8/1P6/b1PP4/2K5 w - - 0 1', at: 'a1', n: 4, arrows: ['g:c1b2'], hot: ['a2'] },
  defensive: { fen: '6k1/2b2ppp/8/4q3/8/8/5PPP/5RK1 w - - 0 1', at: 'd1', n: 5, arrows: ['r:e5h2', 'g:g2g3'], hot: ['h2'] },
  mate1: { fen: '6k1/8/5K1Q/8/8/8/8/8 w - - 0 1', at: 'e5', n: 4, arrows: ['g:h6g7'], hot: ['g8'] },
  mate2: { fen: '4k3/8/R7/1R6/8/8/8/6K1 w - - 0 1', at: 'a4', n: 5, arrows: ['g1:b5b7', 'g2:a6a8'], hot: ['e8'] },
  mate3: { fen: '8/8/7k/3R4/2R5/8/8/K7 w - - 0 1', at: 'c3', n: 6, arrows: ['g1:c4c6', 'g2:d5d7', 'g3:c6c8'], hot: ['h6'] },
  backrank: { fen: '6k1/5ppp/8/8/4R3/8/8/6K1 w - - 0 1', at: 'd4', n: 5, arrows: ['g:e4e8'], hot: ['g8'] },
  smothered: { fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', at: 'e5', n: 4, arrows: ['g:g5f7'], hot: ['h8'] },
  fork: { fen: 'r3k3/ppN5/8/8/8/8/8/6K1 b - - 0 1', at: 'a4', n: 5, arrows: ['r:c7a8', 'r:c7e8'], hot: ['a8', 'e8'] },
  pin: { fen: '4k3/ppp5/2n5/1B6/8/8/8/6K1 b - - 0 1', at: 'a4', n: 5, arrows: ['r:b5e8'], hot: ['c6'] },
  skewer: { fen: '8/8/R1k1q3/8/8/8/8/6K1 b - - 0 1', at: 'a4', n: 5, arrows: ['r:a6e6'], hot: ['c6', 'e6'] },
  discovered: { fen: '3r2k1/8/8/R1N1q3/8/8/8/6K1 w - - 0 1', at: 'a4', n: 5, arrows: ['r:a5e5', 'g:c5b7'], hot: ['e5'] },
  doublecheck: { fen: '4k3/2N5/8/8/4R3/8/8/6K1 b - - 0 1', at: 'c4', n: 5, arrows: ['r:c7e8', 'r:e4e8'], hot: ['e8'] },
  removedefender: { fen: '6k1/8/2n5/1B6/3b4/5N2/8/7K w - - 0 1', at: 'b3', n: 5, arrows: ['g1:b5c6', 'g2:f3d4'], hot: ['c6'] },
  deflection: { fen: '3q2k1/5ppp/8/6Q1/4R3/8/8/7K b - - 0 1', at: 'd4', n: 5, arrows: ['o1:d8g5', 'g2:e4e8'], hot: ['d8'] },
  intermezzo: { fen: '6k1/5pp1/2N5/8/3b4/4R3/8/7K w - - 0 1', at: 'c3', n: 6, arrows: ['g1:e3e8', 'g2:c6d4'], hot: ['d4'] },
  f2f7: { fen: 'rnbqkb1r/pppp1ppp/8/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 1', at: 'c4', n: 5, arrows: ['r:c4f7', 'r:g5f7'], hot: ['f7'] },
  exposedking: { fen: '5rk1/5p2/8/7Q/4B3/8/8/6K1 w - - 0 1', at: 'd4', n: 5, arrows: ['r:h5h7', 'r:e4h7'], hot: ['g8'] },
  sacrifice: { fen: '5rk1/5ppp/8/8/4B3/8/8/6K1 w - - 0 1', at: 'd4', n: 5, arrows: ['g:e4h7'], hot: ['h7'] },
  pawnend: { fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', at: 'c4', n: 5 },
  rookend: { fen: '1k6/8/4r3/1PK5/3R4/8/8/8 w - - 0 1', at: 'a4', n: 5 },
  queenend: { fen: '1k6/4q3/8/1P6/K1Q5/8/8/8 w - - 0 1', at: 'a4', n: 5 },
  bishopend: { fen: '8/2kb4/8/1PK5/2B5/8/8/8 w - - 0 1', at: 'a4', n: 5 },
  knightend: { fen: '8/2k1n3/8/1PK5/3N4/8/8/8 w - - 0 1', at: 'a4', n: 5 },
  promotion: { fen: '8/1P4k1/2K5/8/8/8/8/8 w - - 0 1', at: 'a5', n: 4, arrows: ['g:b7b8'], hot: [] },
  zugzwang: { fen: '8/8/8/4pK2/3kP3/8/8/8 b - - 0 1', at: 'c2', n: 5, arrows: ['r:d4c3', 'r:d4d3', 'r:d4c4'], hot: ['e5'] },
  long: { fen: '8/8/8/1P6/5k2/8/8/6K1 w - - 0 1', at: 'a3', n: 6, arrows: ['g1:b5b6', 'g2:b6b7', 'g3:b7b8'], hot: [] },
  verylong: { fen: '8/8/8/7k/1R6/R7/8/6K1 w - - 0 1', at: 'a1', n: 8, arrows: ['g1:a3a5', 'g2:b4b6', 'g3:a5a7', 'g4:b6b8'], hot: ['h5'] },
  quiet: { fen: '7k/3R4/8/5K2/8/8/8/8 w - - 0 1', at: 'd4', n: 5, arrows: ['g1:f5g6', 'o2:d7d8'], hot: [] },
  // Calculation Gym
  gym_blind: { fen: '6k1/8/8/8/8/8/1P1P4/1N4K1 w - - 0 1', at: 'a1', n: 5, arrows: ['g1:b1c3', 'g2:c3d5'], ghost: { c3: 'wN', d5: 'wN' } },
  gym_tactical: { fen: 'r3k3/pp6/8/3N4/8/8/8/6K1 w - - 0 1', at: 'a4', n: 5, arrows: ['g1:d5c7', 'r2:e8d8', 'g3:c7a8'], hot: ['a8'] },
  gym_response: { fen: '6k1/8/8/4r3/3p4/8/5PPP/3R2K1 w - - 0 1', at: 'd1', n: 5, arrows: ['o1:d1d4', 'r2:e5e1'], hot: ['g1'] },
  gym_efficiency: { fen: '6k1/5ppp/8/4n3/2B5/5N2/8/6K1 w - - 0 1', at: 'c3', n: 6, arrows: ['oA:c4f7', 'oB:f3g5', 'gC:f3e5'], hot: ['e5'] },
  gym_speed: { fen: '6k1/5ppp/8/8/4R3/8/8/6K1 w - - 0 1', at: 'd4', n: 5, arrows: ['g:e4e8'], hot: ['g8'], icon: 'clock' },
  // Home: today's session
  day_vision: { fen: '7k/8/8/8/3N4/8/8/K7 w - - 0 1', at: 'b2', n: 5, dots: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] },
  day_safety: { fen: '6k1/8/6p1/7p/8/8/5PPP/3Q2K1 w - - 0 1', at: 'd1', n: 5, arrows: ['o?:d1g4', 'r:h5g4'], hot: ['g4'] },
  day_book: { fen: '7k/8/8/8/8/8/8/K7 w - - 0 1', at: 'b3', n: 5, icon: 'book' },
  day_review: { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', icon: 'lens' },
};

function el(name, attrs, text) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

export function picture({ fen, at = 'a1', n = 8, rows = n, flip = false, arrows = [], hot = [], ghost = {}, dots = [], icon = '' }, label = '') {
  const [ox, oy] = [XY(at)[0], XY(at)[1] - rows + 1];
  const pos = s => { const [x, y] = XY(s); return flip ? [n - 1 - (x - ox), rows - 1 - (y - oy)] : [x - ox, y - oy]; };
  const svg = el('svg', { viewBox: `0 0 ${n} ${rows}`, class: 'pic', role: 'img', 'aria-label': label });
  const inside = ([x, y]) => x >= 0 && y >= 0 && x < n && y < rows;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const s = 'abcdefgh'[f] + (8 - r), p = pos(s);
    if (inside(p)) svg.append(el('rect', { x: p[0], y: p[1], width: 1.01, height: 1.01, class: (r + f) % 2 ? 'd' : 'l' }));
  }
  for (const s of hot) { const [x, y] = pos(s); svg.append(el('rect', { x, y, width: 1, height: 1, fill: COLORS.r, opacity: .5 })); }
  for (const [s, p] of parsePlacement(fen)) {
    const [x, y] = pos(s);
    if (inside([x, y])) svg.append(el('image', { href: pieceImg(p.color, p.type), x: x + .03, y: y + .03, width: .94, height: .94 }));
  }
  for (const [s, p] of Object.entries(ghost)) { const [x, y] = pos(s); svg.append(el('image', { href: pieceImg(p[0], p[1].toLowerCase()), x: x + .03, y: y + .03, width: .94, height: .94, opacity: .45 })); }
  const list = arrows.map(a => { const [c, m] = a.split(':'); return { col: COLORS[c[0]], num: c[1], from: m.slice(0, 2), to: m.slice(2, 4) }; });
  const badges = [];
  for (const a of list) {
    const [x1, y1] = pos(a.from), [x2, y2] = pos(a.to), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const off = list.some(b => b.from === a.to && b.to === a.from) ? .17 : 0;   // there and back: two parallel arrows
    const X = (t, w = 0) => x1 + .5 + ux * t - uy * (w + off), Y = (t, w = 0) => y1 + .5 + uy * t + ux * (w + off);
    const w = .012 * n + .03, end = d - .12, neck = end - .34;
    svg.append(el('polygon', { points: [[.3, w], [neck, w], [neck, w * 2.4], [end, 0], [neck, -w * 2.4], [neck, -w], [.3, -w]].map(([t, v]) => `${X(t, v)},${Y(t, v)}`).join(' '), fill: a.col, opacity: .88 }));
    if (a.num) badges.push([X(d * .5), Y(d * .5), a]);
  }
  for (const [x, y, a] of badges) {
    const r = .05 * n;
    svg.append(el('circle', { cx: x, cy: y, r, fill: '#fff', stroke: a.col, 'stroke-width': r * .22 }),
      el('text', { x, y: y + r * .5, 'text-anchor': 'middle', 'font-size': r * 1.4, 'font-weight': 800, fill: '#222' }, a.num));
  }
  for (const d of dots) { const [x, y] = pos(d); svg.append(el('circle', { cx: x + .5, cy: y + .5, r: .2, fill: COLORS.g, opacity: .9 })); }
  if (icon) {
    const g = el('g', { transform: `translate(${(n - rows) / 2} 0) scale(${rows / 5})` }), ink = '#2a2620', c = 3.65;   // drawn for a 5-square board
    const add = (name, a) => g.append(el(name, a));
    if (icon === 'clock') {
      add('rect', { x: c - .16, y: c - 1.32, width: .32, height: .3, rx: .06, fill: ink });
      add('circle', { cx: c, cy: c, r: 1.02, fill: '#fffdf7', stroke: ink, 'stroke-width': .15 });
      add('path', { d: `M${c} ${c}V${c - .94}A.94 .94 0 0 1 ${c + .94} ${c}Z`, fill: COLORS.o, opacity: .75 });
      add('path', { d: `M${c} ${c - .72}V${c}H${c + .5}`, fill: 'none', stroke: ink, 'stroke-width': .13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    } else if (icon === 'book') {
      const page = 'M2.5 1.45C2 1.05 1.3 .95 .6 1.05V3.75C1.3 3.65 2 3.75 2.5 4.15Z';
      add('path', { d: 'M.4 1.3H4.6V4.1C3.7 3.95 3 4.05 2.5 4.45C2 4.05 1.3 3.95 .4 4.1Z', style: 'fill:var(--accent)', stroke: ink, 'stroke-width': .1, 'stroke-linejoin': 'round' });
      for (const t of ['', 'translate(5 0) scale(-1 1)']) add('path', { d: page, transform: t, fill: '#fffdf7', stroke: ink, 'stroke-width': .09, 'stroke-linejoin': 'round' });
      for (const y of [1.65, 2.1, 2.55, 3]) add('path', { d: `M.95 ${y}Q1.6 ${y - .06} 2.15 ${y + .2}`, fill: 'none', stroke: '#a79c88', 'stroke-width': .1, 'stroke-linecap': 'round' });
      add('image', { href: pieceImg('w', 'n'), x: 2.75, y: 1.45, width: 1.4, height: 1.4 });
      add('path', { d: 'M2.85 3.2Q3.4 2.94 4.05 3', fill: 'none', stroke: '#a79c88', 'stroke-width': .1, 'stroke-linecap': 'round' });
    } else if (icon === 'lens') {
      add('path', { d: 'M3.45 3.45L4.45 4.45', stroke: ink, 'stroke-width': .42, 'stroke-linecap': 'round' });
      add('circle', { cx: 2.65, cy: 2.65, r: 1.05, fill: 'rgba(255,255,255,.22)', stroke: ink, 'stroke-width': .2 });
    }
    svg.append(g);
  }
  return svg;
}

/** Card with a square picture on the left; title, text and buttons on the right. */
export function picCard({ pic, title, desc, meta, buttons, href }) {
  return h(href ? 'a' : 'div', { class: 'pic-card' + (href ? ' link' : ''), ...(href ? { href } : {}) },
    h('div', { class: 'pic-box' }, pic ? picture(pic, title) : null),
    h('div', { class: 'pic-body' }, h('h3', null, title), desc ? h('p', { class: 'muted' }, desc) : null,
      h('div', { class: 'pic-foot' }, meta ? h('div', { class: 'small dim' }, meta) : null, buttons ? h('div', { class: 'pic-btns' }, buttons) : null)));
}
