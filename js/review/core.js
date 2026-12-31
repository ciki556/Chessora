// Game review: evaluates every position of a game, then labels each move and works out the accuracy.
// No page code here. The engine's raw answers are what gets saved; labels and texts are derived again on every load.
import { Chess } from '../../vendor/chess.js';
import { winOf } from '../analyze.js';
import { clocks } from '../chesscom.js';

export const DEPTH = 14, MOVETIME = 900;   // per position; most take a fraction of the time limit
export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Labels, best first. The limits are points of winning chance lost by the move.
export const KINDS = {
  brilliant: { name: 'Brilliant', mark: '!!' },
  great: { name: 'Great', mark: '!' },
  best: { name: 'Best', mark: '★' },
  excellent: { name: 'Excellent', mark: '✓✓', max: 2 },
  good: { name: 'Good', mark: '✓', max: 5 },
  book: { name: 'Book', mark: '≡' },
  forced: { name: 'Forced', mark: '→' },
  inaccuracy: { name: 'Inaccuracy', mark: '?!', max: 10 },
  mistake: { name: 'Mistake', mark: '?', max: 20 },
  miss: { name: 'Miss', mark: '✕' },
  blunder: { name: 'Blunder', mark: '??' },
};
export const BAD = ['mistake', 'miss', 'blunder'];
export const KEY = ['brilliant', 'great', ...BAD];   // the moments worth stopping at

/** A short key for a position (placement, turn, castling rights), for the opening list. */
export function posKey(fen) {
  const s = fen.split(' ').slice(0, 3).join(' ');
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0; }
  return (a >>> 0).toString(36) + ((b >>> 0) % 1296).toString(36);
}
/** data/eco.json -> { book(fen), name(fen) } */
export function openingBook(eco) {
  const book = new Set(eco.book.split(' '));
  return { book: fen => { const k = posKey(fen); return book.has(k) || k in eco.named; }, name: fen => eco.names[eco.named[posKey(fen)]] || null };
}

/* ------------------------------------------------------------------ evaluations */
// One evaluation, for the side to move: { cp, mate, pv: [uci], cp2, mate2 } (2 = the second-best move, when there is one).
export function packLines(lines) {
  const [l, m] = lines;
  return { cp: l?.cp ?? null, mate: l?.mate ?? null, pv: (l?.pv || []).slice(0, 8), ...(m ? { cp2: m.cp, mate2: m.mate } : {}) };
}
/** The result of a finished position, or null when there is still something to search. */
export function terminal(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: null, mate: 0, pv: [] };
  if (c.isStalemate() || c.isInsufficientMaterial()) return { cp: 0, mate: null, pv: [] };
  return null;
}
export const win = e => winOf(e);                                     // for the side to move; mate 0 = has been mated = 0
const win2 = e => (e.cp2 == null && e.mate2 == null ? null : winOf({ cp: e.cp2, mate: e.mate2 }));
/** Winning chance for White. */
export const whiteWin = (e, turn) => (turn === 'w' ? win(e) : 100 - win(e));
export function evalText(e, turn) {
  if (e.mate === 0) return '#';
  const s = turn === 'w' ? 1 : -1;
  if (e.mate != null) return (e.mate * s > 0 ? '+' : '−') + 'M' + Math.abs(e.mate);
  const v = (e.cp * s) / 100;
  return (v >= 0.05 ? '+' : v <= -0.05 ? '−' : '') + Math.abs(v).toFixed(1);
}

/* ------------------------------------------------------------------ captures and sacrifices */
/** Material the side to move wins by capturing on `sq`, both sides taking back with the cheapest piece and stopping when it suits them. */
export function see(chess, sq) {
  const caps = chess.moves({ verbose: true }).filter(m => m.to === sq && m.captured && (!m.promotion || m.promotion === 'q'));
  if (!caps.length) return 0;
  const m = caps.reduce((a, b) => ((VAL[a.piece] || 99) <= (VAL[b.piece] || 99) ? a : b));
  chess.move({ from: m.from, to: m.to, promotion: m.promotion });
  const g = VAL[m.captured] + (m.promotion ? 8 : 0) - Math.max(0, see(chess, sq));
  chess.undo();
  return g;
}
export function passTurn(fen) {   // the same position with the other side to move, or null when that is not a legal position
  const p = fen.split(' ');
  p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
  try { if (new Chess(fen).inCheck()) return null; return new Chess(p.join(' ')); } catch { return null; }
}
/** Pieces (not pawns) of the side NOT to move that can be won by capture: { square: gain }. */
export function hanging(chess, min = 1) {
  const out = {};
  for (const sq of new Set(chess.moves({ verbose: true }).filter(m => m.captured && m.captured !== 'p').map(m => m.to))) { const g = see(chess, sq); if (g >= min) out[sq] = g; }
  return out;
}
/** Does the move give up a piece that was not already lost? */
export function sacrifices(m) {
  const now = hanging(new Chess(m.after), 2), before = passTurn(m.before);
  if (!before) return false;                    // answering a check: too unclear to call it a sacrifice
  const old = hanging(before, 1), got = m.captured ? VAL[m.captured] : 0;
  return Object.entries(now).some(([sq, g]) => g - got >= 2 && !((sq === m.to ? m.from : sq) in old));
}

/* ------------------------------------------------------------------ labels */
/**
 * m: a verbose chess.js move; b, a: evaluations before and after it; prevLost: what the opponent's last move lost;
 * prev: that move; inBook: the position after the move is in the opening list.
 */
export function classify({ m, b, a, prev = null, prevLost = 0, inBook = false }) {
  const uci = m.from + m.to + (m.promotion || ''), wb = win(b), wa = 100 - win(a);
  const top = b.pv[0] === uci || a.mate === 0, lost = top ? 0 : Math.max(0, wb - wa);
  const kind = (() => {
    if (inBook && lost < KINDS.inaccuracy.max) return 'book';
    const legal = new Chess(m.before).moves().length;
    if (legal === 1) return 'forced';
    if (lost < KINDS.excellent.max && wa >= 50) {
      const second = win2(b);
      if (m.piece !== 'p' && (second == null || second < 97) && sacrifices(m)) return 'brilliant';
      const back = prev?.captured && prev.to === m.to;                               // taking back is not a find
      const g = m.captured ? see(new Chess(m.before), m.to) : 0, free = g >= 3 || (g && g >= VAL[m.captured]);   // nor is a capture that plainly wins material
      if (top && a.mate !== 0 && second != null && wb - second >= 15 && !back && !free && legal > 3) return 'great';
    }
    if (top) return 'best';
    if ((prevLost >= 10 || b.mate > 0) && lost >= (b.mate > 0 ? 5 : 10) && wa >= 35) return 'miss';
    for (const k of ['excellent', 'good', 'inaccuracy', 'mistake']) if (lost < KINDS[k].max) return k;
    return 'blunder';
  })();
  return { kind, lost, wb, wa, uci };
}

/* ------------------------------------------------------------------ accuracy (the method Lichess publishes) */
const accOf = lost => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * lost) - 3.1669));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
/** plies: labelled moves; wins: White's winning chance in every position. Moves in sharp phases weigh more. */
export function accuracy(plies, wins, color) {
  const size = Math.max(2, Math.min(8, Math.floor(plies.length / 10)));
  const mine = plies.map((p, i) => ({ p, i })).filter(x => x.p.m.color === color);
  if (!mine.length) return null;
  const acc = mine.map(x => accOf(x.p.lost));
  const w = mine.map(({ i }) => { const from = Math.max(0, Math.min(i + 1 - size + 1, wins.length - size)); return Math.max(0.5, Math.min(12, sd(wins.slice(from, from + size)))); });
  const weighted = acc.reduce((s, x, k) => s + x * w[k], 0) / w.reduce((x, y) => x + y, 0);
  const harmonic = acc.length / acc.reduce((s, x) => s + 1 / Math.max(x, 1), 0);
  return (weighted + harmonic) / 2;
}

/** The phase a position belongs to: piece counts, as Lichess divides games. */
function phaseOf(fen, was) {
  const men = fen.split(' ')[0], n = (men.match(/[nbrq]/gi) || []).length;
  if (was === 'endgame' || n <= 6) return 'endgame';
  const rows = men.split('/'), home = r => (r.match(/[a-z]/gi) || []).length;
  return was === 'middlegame' || n <= 10 || home(rows[0]) < 4 || home(rows[7]) < 4 ? 'middlegame' : 'opening';
}

/* ------------------------------------------------------------------ a whole game */
/** Read a PGN: { plies: [move], fens, headers, clocks }. Throws when it is not a chess game. */
export function readPgn(pgn) {
  const c = new Chess();
  c.loadPgn(pgn);
  const moves = c.history({ verbose: true });
  return { moves, fens: moves.length ? [moves[0].before, ...moves.map(m => m.after)] : [c.fen()], headers: c.getHeaders(), clk: clocks(pgn) };
}

/** Evaluate all positions. search(fen) -> engine lines; onEval(evs) after each; stop() ends it early (returns null). */
export async function evaluate(fens, search, { onEval, stop = () => false, evs = [] } = {}) {
  for (let i = evs.length; i < fens.length; i++) {
    const e = terminal(fens[i]) || packLines(await search(fens[i]));
    if (stop()) return null;
    evs.push(e);
    onEval?.(evs);
  }
  return evs;
}

export const DEEP = 20, DEEPTIME = 2000, DEEPMAX = 14;
/** Positions around the moves that got a serious label and were only looked at quickly, the biggest swings first. */
export function unsure(G, evs, book) {
  const out = new Set(), { plies } = derive(G, evs, book);
  for (const p of plies.filter(p => p.lost >= 4 || KEY.includes(p.kind)).sort((x, y) => y.lost - x.lost)) for (const i of [p.i, p.i + 1]) if (!evs[i].deep && evs[i].pv.length) out.add(i);
  return [...out];
}
/**
 * A second, deeper look at the moves that matter, so a label does not hang on a quick guess. Changes `evs`.
 * search(fen) -> engine lines. Returns false when stopped.
 */
export async function deepen(G, evs, book, search, { onStep, stop = () => false } = {}) {
  let n = 0;
  for (let round = 0; round < 2; round++) {                             // a deeper score can put the move next to it in doubt
    const todo = unsure(G, evs, book).slice(0, DEEPMAX - n);
    for (const i of todo) {
      const e = packLines(await search(G.fens[i]));
      if (stop()) return false;
      if (e.pv.length) evs[i] = { ...e, deep: 1 };
      onStep?.(++n, i);
    }
  }
  return true;
}

/** Seconds spent on each move and left after it, or null: daily games and games without clock times. */
export function thinking({ moves, clk, headers }) {
  const tc = headers.TimeControl || '';
  if (tc.includes('/') || clk.length < moves.length) return moves.map(() => null);
  const inc = Number(tc.split('+')[1] || 0);
  return moves.map((m, i) => (i < 2 ? null : { spent: Math.max(0, clk[i - 2] - clk[i] + inc), left: clk[i] }));
}

/** Labels, accuracy and phases from the evaluations. */
export function derive({ moves, fens, clk = [], headers = {} }, evs, book) {
  const time = thinking({ moves, clk, headers });
  const wins = fens.map((f, i) => whiteWin(evs[i], f.split(' ')[1]));
  const plies = [];
  let opening = null, phase = 'opening', inBook = true;
  moves.forEach((m, i) => {
    inBook = inBook && book.book(m.after);
    if (inBook) opening = book.name(m.after) || opening;
    phase = phaseOf(m.before, phase);
    const p = plies[i - 1];
    plies.push({ m, i, phase, time: time[i], b: evs[i], a: evs[i + 1], ...classify({ m, b: evs[i], a: evs[i + 1], prev: p?.m, prevLost: p?.lost || 0, inBook }) });
  });
  const side = c => {
    const mine = plies.filter(p => p.m.color === c), count = {};
    for (const p of mine) count[p.kind] = (count[p.kind] || 0) + 1;
    const ph = {};
    for (const k of ['opening', 'middlegame', 'endgame']) { const l = mine.filter(p => p.phase === k); ph[k] = l.length >= 2 ? mean(l.map(p => accOf(p.lost))) : null; }
    return { acc: accuracy(plies, wins, c), count, phases: ph };
  };
  return { plies, wins, opening, w: side('w'), b: side('b'), keys: plies.filter(p => KEY.includes(p.kind)).map(p => p.i) };
}
