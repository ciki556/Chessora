// Shared pieces of the Calculation Trainer: data loading, move scoring, the "frozen board" on which moves
// are entered without the pieces moving, and the result panel.
import { Chess } from '../../vendor/chess.js';
import { h, loadJSON } from '../util.js';
import { Board } from '../board.js';
import { getEngine, lineScore } from '../engine.js';

let DATA = null;
export async function calcData() {
  if (!DATA) {
    const [c, p] = await Promise.all([loadJSON('data/calc.json'), loadJSON('data/puzzles.json')]);
    DATA = { ...c, puzzles: p };
  }
  return DATA;
}

/* ---------------------------------------------------------------- evaluations */
export const MATE = 10000;
export const winPct = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp)))) - 1);
export const fmtCp = cp => Math.abs(cp) >= MATE - 500 ? (cp > 0 ? '#' : '−#') + Math.max(1, Math.round((MATE - Math.abs(cp)) / 10))
  : (cp > 0 ? '+' : cp < 0 ? '−' : '') + (Math.abs(cp) / 100).toFixed(1);
/** Engine verdicts in five words, for the side the cp belongs to. */
export const JUDGE = [['win', 'Winning', 300], ['better', 'Better', 100], ['equal', 'About equal', -100], ['worse', 'Worse', -300], ['lose', 'Losing', -Infinity]];
export const judgeOf = cp => JUDGE.find(j => cp >= j[2])[0];

/** Two moves are equally good if they keep the winning chance within `tol` points, or both clearly win. */
export function equallyGood(bestCp, cp, tol = 6) {
  return winPct(bestCp) - winPct(cp) <= tol || (bestCp >= 400 && cp >= 300) || (bestCp >= MATE - 500 && cp >= 600);
}

/**
 * Scores of every legal move in a position: {uci: cp} for the side to move.
 * Uses the precomputed table when there is one, otherwise asks Stockfish in the browser.
 */
export async function scoreMoves(fen, table) {
  if (table) return Object.fromEntries(Object.entries(table).map(([u, v]) => [u, Array.isArray(v) ? v[0] : v]));
  const n = new Chess(fen).moves().length;
  const r = await getEngine().search(fen, { depth: 10, multipv: Math.min(n, 40) });
  return Object.fromEntries(r.lines.map(l => [l.pv[0], clampScore(lineScore(l))]));
}
const clampScore = s => s >= 90000 ? MATE - (100000 - s) / 10 : s <= -90000 ? -MATE + (-100000 - s) / 10 : s;

/** Score one move; if it is missing from the table, search it with the engine. */
export async function scoreOne(fen, uci, scores) {
  if (scores[uci] != null) return scores[uci];
  const r = await getEngine().search(fen, { depth: 10, searchmoves: [uci] });
  return clampScore(lineScore(r.lines[0]));
}
export const bestOf = scores => Object.keys(scores).reduce((a, b) => (scores[a] >= scores[b] ? a : b));

export function sanOf(fen, uci) {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return uci; }
}
export function fenAfter(fen, ucis) {
  const c = new Chess(fen);
  for (const u of ucis) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return c.fen();
}
export function sanLine(fen, ucis, startNo = true) {
  const c = new Chess(fen);
  let s = '';
  ucis.forEach((u, i) => {
    const white = c.turn() === 'w';
    const no = c.moveNumber();
    const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    s += (white ? `${no}.` : (i === 0 && startNo ? `${no}...` : '')) + m.san + ' ';
  });
  return s.trim();
}
/** What kind of move: check, capture, or a quiet move — the order in which threats are looked for. */
export function moveKind(fen, uci) {
  const c = new Chess(fen);
  const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (c.isCheckmate()) return 'mate';
  if (m.san.includes('+')) return 'check';
  if (m.captured) return 'capture';
  return 'quiet';
}

/* ---------------------------------------------------------------- the frozen board */
/**
 * A board that never moves. Moves are entered on it (pick a piece, then a square) and applied to a hidden
 * game that holds the position in your head. Arrows show what you have entered so far.
 */
export class FrozenBoard {
  constructor(parent, fen, { orientation, coords = true } = {}) {
    this.fen = fen;
    this.board = new Board(parent, { fen, orientation: orientation || (fen.split(' ')[1] === 'w' ? 'white' : 'black'), coords });
    this.mind = new Chess(fen);
    this.entered = [];
  }
  /** Wait for one move by the side to move in the mental position. Resolves with the uci. */
  ask(onMove) {
    this.board.enableMoves(this.mind, {
      color: this.mind.turn(), blind: true, onMove: m => {
        this.board.disableMoves();
        const uci = m.from + m.to + (m.promotion || '');
        this.mind.undo();
        onMove(uci, m.san);
      },
    });
  }
  /** Accept a move into the mental position (the picture does not change). */
  push(uci) {
    this.mind.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    this.entered.push(uci);
  }
  stop() { this.board.disableMoves(); }
  show(fen) { this.board.setPosition(fen); }
}

/* ---------------------------------------------------------------- layout */
export function stage(main, { title, back = '#/calc', level, extra } = {}) {
  const wrap = h('div', { class: 'wrap calc' });
  const head = h('div', { class: 'calc-head' }, h('a', { class: 'btn ghost sm', href: back }, '←'),
    h('div', { class: 'calc-title' }, title), level ? h('span', { class: 'pill' }, level) : null, h('span', { class: 'spacer' }), extra || null);
  const body = h('div', { class: 'calc-body' });
  const boardBox = h('div', { class: 'calc-board' });
  const panel = h('div', { class: 'calc-panel' });
  body.append(boardBox, panel);
  wrap.append(head, body);
  main.append(wrap);
  return { wrap, head, body, boardBox, panel };
}

export function stepper(steps) {
  const el = h('div', { class: 'calc-steps' });
  const items = steps.map(s => h('div', { class: 'cs' }, s));
  el.append(...items);
  return { el, set(i) { items.forEach((x, j) => { x.className = 'cs' + (j < i ? ' done' : j === i ? ' on' : ''); }); } };
}

export function scoreBadge(score) {
  const pct = Math.round(score * 100);
  return h('div', { class: 'calc-score ' + (pct >= 85 ? 'good' : pct >= 50 ? 'mid' : 'bad') }, h('b', null, pct + '%'), h('small', null, pct >= 85 ? 'well calculated' : pct >= 50 ? 'partly right' : 'missed'));
}

export function ratingLine(res, catName) {
  return h('div', { class: 'small muted' }, `${catName}: ${res.after} (${res.delta >= 0 ? '+' : ''}${res.delta})`);
}

/** A small static board for the post-exercise comparison. */
export function miniBoard(fen, orientation, { marks, arrows, label } = {}) {
  const el = h('div', { class: 'calc-mini' });
  if (label) el.append(h('div', { class: 'label' }, label));
  const b = new Board(el, { fen, orientation, coords: false });
  if (marks) b.setMarks(marks);
  if (arrows) b.setArrows(arrows);
  return el;
}

export const CONCEPTS = {
  mateIn1: 'Mate in one: before anything else, look at every check.', mateIn2: 'A forced mate: checks first, and count the king\'s flight squares after each one.',
  mateIn3: 'A longer forced mate: keep checking, and make sure every reply is forced.', backRankMate: 'Back-rank mate: a king shut in by its own pawns has no escape from a check on the last row.',
  smotheredMate: 'Smothered mate: a knight mates a king boxed in by its own pieces.', fork: 'Fork: one piece attacks two targets at once; only one can be saved.',
  pin: 'Pin: a piece cannot move without exposing a more valuable piece behind it.', skewer: 'Skewer: the valuable piece in front must move, and the piece behind it falls.',
  discoveredAttack: 'Discovered attack: moving one piece unmasks an attack by another.', doubleCheck: 'Double check: two pieces give check at once, so only a king move helps.',
  deflection: 'Deflection: a defender is lured away from the square or piece it guards.', capturingDefender: 'Removing the defender: take the piece that guards the target, then take the target.',
  intermezzo: 'Zwischenzug: an in-between move, usually a check or a threat, before the expected recapture.', sacrifice: 'Sacrifice: material is given up because the forced line wins more.',
  defensiveMove: 'Defence: find the one move that meets every threat.', trappedPiece: 'Trapped piece: a piece with no safe square can be won.',
  hangingPiece: 'Hanging piece: undefended material — check whether it is really free.', attraction: 'Attraction: a piece, often the king, is lured onto a fatal square.',
  clearance: 'Clearance: a square or line is emptied for another piece.', quietMove: 'Quiet move: the winning move is not a check or capture, so it is easy to miss.',
  exposedKing: 'Exposed king: few defenders and open lines make checks deadly.', kingsideAttack: 'Kingside attack: pieces and pawns aimed at the castled king.',
  promotion: 'Promotion: the pawn\'s last step wins the game.', tactic: 'Forcing moves first: checks, captures, threats.',
  punished: 'The opponent\'s best reply: before you move, ask what the strongest answer is — not only the captures.',
  ignored_threat: 'Answer threats first: what did the last move attack?', moved_into: 'Is the square safe? Count attackers and defenders before you go there.',
  removed_guard: 'A defender is not free: before moving a piece, ask what it guards.', left_hanging: 'Loose pieces drop off: check what is undefended after your move.',
  missed_capture: 'Free material: after each opponent move, look for what was left undefended.', missed_tactic: 'Your own forcing moves: checks, captures, threats.',
  allowed_mate: 'King safety: look at the opponent\'s checks after your move.', missed_mate: 'Look at every check when the enemy king is exposed.',
  king_attack: 'Keep the pawns in front of your king while the opponent has pieces nearby.', positional: 'Compare candidate moves by the position they leave, not only by material.',
};
export const conceptFor = (theme, themes = '') => CONCEPTS[theme] || Object.entries(CONCEPTS).find(([k]) => themes.includes(k))?.[1] || CONCEPTS.tactic;

/** element.append that skips null/false (native append prints them as text). */
export const add = (el, ...kids) => el.append(...kids.flat().filter(k => k != null && k !== false));
