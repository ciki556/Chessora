// Module A: Blind calculation. Read a line in notation while the board stays still, then set up the
// position at the end of it. Each piece may be moved only once in the set-up, straight to where it ends,
// so the line cannot be replayed on the board: it has to be seen in your head.
import { Chess } from '../../vendor/chess.js';
import { h, FILES } from '../util.js';
import { store } from '../store.js';
import { Board } from '../board.js';
import { calcData, fenAfter, sanLine, stage, stepper, scoreBadge, ratingLine, miniBoard , add } from './core.js';
import { record, rating, choose, markSeen, CATS } from './rating.js';

export const LEVELS = [
  { n: 1, plies: 2 }, { n: 2, plies: 4 }, { n: 3, plies: 6 }, { n: 4, plies: 8 }, { n: 5, plies: 10 }, { n: 6, plies: 12 },
];
export const diffOf = plies => 500 + 120 * plies;
const PIECE = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

function placement(fen) {
  const m = new Map();
  for (const row of new Chess(fen).board()) for (const p of row) if (p) m.set(p.square, p.color + p.type);
  return m;
}
function toFen(map) {
  let s = '';
  for (let r = 8; r >= 1; r--) {
    let e = 0;
    for (const f of FILES) {
      const p = map.get(f + r);
      if (!p) { e++; continue; }
      if (e) { s += e; e = 0; }
      s += p[0] === 'w' ? p[1].toUpperCase() : p[1];
    }
    if (e) s += e;
    if (r > 1) s += '/';
  }
  return s;
}

export function level() { return store.get('calc.blind.level', 1); }
function adapt(score) {
  const st = store.get('calc.blind.run', { good: 0, bad: 0 });
  if (score >= 0.999) { st.good++; st.bad = 0; } else if (score < 0.6) { st.bad++; st.good = 0; } else { st.good = 0; st.bad = 0; }
  let lv = level(), msg = null;
  if (st.good >= 3 && lv < LEVELS.length) { lv++; st.good = 0; msg = `Three perfect in a row: up to level ${lv} (${LEVELS[lv - 1].plies} half-moves).`; }
  if (st.bad >= 2 && lv > 1) { lv--; st.bad = 0; msg = `Two misses in a row: back to level ${lv} (${LEVELS[lv - 1].plies} half-moves) to make it solid.`; }
  store.set('calc.blind.level', lv);
  store.set('calc.blind.run', st);
  return msg;
}

/**
 * One exercise. opts: { level, onDone(result) } — onDone is used by the daily session; without it a
 * "Next" button starts another exercise.
 */
export async function run(main, opts = {}) {
  const data = await calcData();
  const lv = opts.level || level();
  const plies = LEVELS[lv - 1].plies;
  const ex = choose(data.blind.filter(b => b.line.length >= plies), 0, () => 0, 'calc.seen.blind');
  markSeen('calc.seen.blind', ex.id);
  window.__calcEx = ex;   // read by the browser tests
  const line = ex.line.slice(0, plies);
  const finalFen = fenAfter(ex.fen, line);
  const orient = ex.fen.split(' ')[1] === 'w' ? 'white' : 'black';

  const ui = stage(main, { title: 'Blind calculation', level: `Level ${lv} · ${plies} half-moves`, back: opts.back || '#/calc', extra: opts.extra });
  const steps = stepper(['See the line', 'Set up the end', 'Compare']);
  ui.panel.append(steps.el);
  const board = new Board(ui.boardBox, { fen: ex.fen, orientation: orient });
  const box = h('div', { class: 'calc-box' });
  ui.panel.append(box);
  const t0 = Date.now();

  // ---- phase 1: read the line, board frozen
  steps.set(0);
  const san = sanLine(ex.fen, line);
  add(box, 
    h('p', { class: 'calc-q' }, 'Play this line in your head. The board will not move.'),
    h('div', { class: 'calc-line' }, san),
    h('p', { class: 'small muted' }, 'Follow each piece to its square. Captures take pieces off; a piece that moves twice is where its second move leaves it. When you can see the final position, set it up.'),
  );
  const go = h('button', { class: 'btn' }, 'I can see it — set up the position');
  add(box, go);
  await new Promise(r => go.addEventListener('click', r, { once: true }));
  const readMs = Date.now() - t0;

  // ---- phase 2: set up the final position, line hidden
  steps.set(1);
  box.textContent = '';
  const start = placement(ex.fen);
  let pos = new Map(start);
  let moved = new Set();     // origin squares of pieces already placed
  let origin = new Map([...start.keys()].map(s => [s, s]));   // current square -> origin square
  let sel = null;
  const taken = h('div', { class: 'calc-taken' });
  const status = h('div', { class: 'small muted' });
  const redraw = () => {
    board.setPosition(toFen(pos), { animate: false });
    const marks = {};
    for (const [sq, o] of origin) if (moved.has(o) && pos.has(sq)) marks[sq] = 'last';
    if (sel) marks[sel] = 'sel';
    board.setMarks(marks);
    status.textContent = sel ? `Now click the square where the ${PIECE[pos.get(sel)[1]]} ends up, or take it off the board.`
      : 'Click a piece, then the square where it stands at the end. Each piece moves once, straight to its final square.';
    offBtn.disabled = !sel;
  };
  const offBtn = h('button', { class: 'btn sec sm' }, 'Taken off');
  offBtn.addEventListener('click', () => {
    if (!sel) return;
    const p = pos.get(sel);
    pos.delete(sel); moved.add(origin.get(sel)); origin.delete(sel);
    taken.append(h('img', { src: `img/pieces/${p[0]}${p[1].toUpperCase()}.svg`, alt: p }));
    sel = null; redraw();
  });
  const resetBtn = h('button', { class: 'btn ghost sm' }, 'Start again');
  resetBtn.addEventListener('click', () => {
    pos = new Map(start); moved = new Set(); origin = new Map([...start.keys()].map(s => [s, s])); sel = null; taken.textContent = ''; redraw();
  });
  board.onSquareClick = sq => {
    if (sel === sq) { sel = null; redraw(); return; }
    if (!sel) {
      if (!pos.has(sq)) return;
      if (moved.has(origin.get(sq))) { status.textContent = 'That piece has already been placed. Use “Start again” to change it.'; return; }
      sel = sq; redraw(); return;
    }
    let p = pos.get(sel);
    if (p[1] === 'p' && (sq[1] === '8' || sq[1] === '1')) p = p[0] + 'q';
    if (pos.has(sq)) {
      const t = pos.get(sq);
      taken.append(h('img', { src: `img/pieces/${t[0]}${t[1].toUpperCase()}.svg`, alt: t }));
      moved.add(origin.get(sq));
    }
    const o = origin.get(sel);
    pos.delete(sel); origin.delete(sel);
    pos.set(sq, p); origin.set(sq, o); moved.add(o);
    sel = null; redraw();
  };
  const submit = h('button', { class: 'btn' }, 'This is the final position');
  add(box, h('p', { class: 'calc-q' }, 'Set up the position after the line.'), status,
    h('div', { class: 'calc-row' }, offBtn, resetBtn), h('div', { class: 'label', style: { marginTop: '10px' } }, 'Off the board'), taken, submit);
  redraw();
  await new Promise(r => submit.addEventListener('click', r, { once: true }));
  board.onSquareClick = null;
  const ms = Date.now() - t0;

  // ---- phase 3: compare
  steps.set(2);
  const actual = placement(finalFen);
  const squares = new Set([...start.keys(), ...actual.keys(), ...pos.keys()]);
  const relevant = [...squares].filter(s => start.get(s) !== actual.get(s) || start.get(s) !== pos.get(s));
  const wrong = relevant.filter(s => actual.get(s) !== pos.get(s));
  const score = relevant.length ? (relevant.length - wrong.length) / relevant.length : 1;
  const perfect = wrong.length === 0;
  // the first half-move whose result the player got wrong
  let firstWrong = null;
  if (!perfect) {
    const c = new Chess(ex.fen);
    for (let i = 0; i < line.length; i++) {
      const m = c.move({ from: line[i].slice(0, 2), to: line[i].slice(2, 4), promotion: line[i][4] });
      if (wrong.includes(m.to) || wrong.includes(m.from)) { firstWrong = { i, san: m.san, to: m.to, piece: PIECE[m.piece] }; break; }
    }
  }
  const best = store.get('calc.blind.maxDepth', 0);
  if (perfect && plies > best) store.set('calc.blind.maxDepth', plies);
  const res = record('vis', diffOf(plies), score, { m: 'blind', plies, ms, readMs, perfect });
  const lvMsg = opts.level ? null : adapt(score);

  const wrongMarks = Object.fromEntries(wrong.map(s => [s, 'bad']));
  const okMarks = Object.fromEntries(relevant.filter(s => !wrong.includes(s)).map(s => [s, 'good']));
  board.setPosition(finalFen, { animate: true });
  board.setMarks({ ...okMarks, ...wrongMarks });
  box.textContent = '';
  add(box, 
    scoreBadge(score),
    h('p', null, perfect ? `Every piece in the right place after ${plies} half-moves.`
      : `${wrong.length} square${wrong.length > 1 ? 's' : ''} wrong (red on the board, which now shows the real position).`),
    firstWrong ? h('p', { class: 'small' }, h('b', null, 'Where the picture slipped: '), `half-move ${firstWrong.i + 1}, ${firstWrong.san} — the ${firstWrong.piece} on ${firstWrong.to}.`) : null,
    h('div', { class: 'calc-compare' },
      miniBoard(toFen(pos), orient, { label: 'Your picture', marks: wrongMarks }),
      miniBoard(finalFen, orient, { label: 'The real position', marks: okMarks })),
    h('div', { class: 'calc-line small' }, san),
    h('p', { class: 'small muted' }, perfect ? 'Next time, try to see it faster: you took ' + Math.round(readMs / 1000) + ' s to read the line.'
      : 'Pieces that move twice and pieces that capture and are captured are where the picture usually goes wrong. Replay the line once, stop at the half-move above, and look again.'),
    ratingLine(res, CATS.vis.name),
    lvMsg ? h('p', { class: 'small calc-lv' }, lvMsg) : null,
  );
  const next = h('button', { class: 'btn' }, opts.onDone ? 'Continue' : 'Next position');
  add(box, next);
  next.focus();
  await new Promise(r => next.addEventListener('click', r, { once: true }));
  const out = { score, plies, ms };
  if (opts.onDone) return opts.onDone(out);
  main.textContent = '';
  return run(main, opts);
}

export const stats = () => ({ level: level(), maxDepth: store.get('calc.blind.maxDepth', 0), rating: rating('vis') });
