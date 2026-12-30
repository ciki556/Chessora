// Finds a player's own blunders in a game and turns them into puzzles, in the shape of data/coach.json.
// Two passes: a quick look at every position, then a deeper one only around moves that seem to lose a lot.
import { Chess } from '../vendor/chess.js';
import { clocks } from './chesscom.js';

export const QUICK = 9, DEEP = 14;      // search depths
const SUSPECT = 6;                      // quick drop (points of winning chance) that earns a deeper look
const DROP = 20, ALIVE = 25;            // a puzzle: 20+ points lost from a position that was not already lost
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// First moves of the openings in the Openings part ('*' = any move); same patterns as content/c80_lines.py.
const OPENINGS = {
  ruy: ['e4 e5 Nf3 Nc6 Bb5'], italian: ['e4 e5 Nf3 Nc6 Bc4'], scotch: ['e4 e5 Nf3 Nc6 d4'], vienna: ['e4 e5 Nc3'], 'kings-gambit': ['e4 e5 f4'],
  'queens-gambit': ['d4 d5 c4'], london: ['d4 * Bf4', 'd4 * Nf3 * Bf4'], 'caro-kann': ['e4 c6'], scandinavian: ['e4 d5'],
  'four-knights': ['e4 e5 Nf3 Nc6 Nc3', 'e4 e5 Nc3 Nc6 Nf3', 'e4 e5 Nc3 Nf6 Nf3'], 'early-queen': ['e4 e5 Qh5', 'e4 e5 Qf3', 'e4 e5 Bc4 * Qh5', 'e4 e5 Bc4 * Qf3'], reti: ['Nf3'], pirc: ['e4 d6', 'e4 g6'], 'kings-indian': ['d4 Nf6 c4 g6', 'd4 Nf6 Nf3 g6', 'd4 Nf6 Bf4 g6', 'd4 g6'],
};
export function openingOf(sans) {
  let best = null;
  for (const [id, pats] of Object.entries(OPENINGS)) for (const p of pats) {
    const t = p.split(' ');
    if (sans.length >= t.length && t.every((x, i) => x === '*' || x === sans[i]) && (!best || t.length > best[0])) best = [t.length, id];
  }
  return best ? best[1] : null;
}

/** Winning chance in per cent for the side to move, from an engine line. */
export const winOf = l => (l.mate != null ? (l.mate > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * l.cp)) - 1));

function play(fen, ucis, max) {
  const c = new Chess(fen), out = [];
  for (const u of ucis.slice(0, max)) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); } catch { break; } }
  return out;
}
const sans = (fen, ucis, max) => play(fen, ucis, max).map(m => m.san).join(' ');
/** Material the side to move wins over the first moves of a line, ending on a quiet moment. */
function gain(moves) {
  let g = 0;
  moves.forEach((m, i) => { const s = i % 2 ? -1 : 1; if (m.captured) g += s * VAL[m.captured]; if (m.promotion) g += s * (VAL[m.promotion] - 1); });
  return g;
}

/** What kind of mistake it was: a key of MOTIFS in views/mistakes.js. */
export function motifOf({ fen, playedUci, before, after }) {
  const me = fen.split(' ')[1], foe = me === 'w' ? 'b' : 'w';
  const c0 = new Chess(fen), c1 = new Chess(fen);
  const mv = c1.move({ from: playedUci.slice(0, 2), to: playedUci.slice(2, 4), promotion: playedUci[4] });
  const best = play(fen, before.pv, 6), reply = play(c1.fen(), after.pv, 6);
  if (before.mate > 0) return 'missed_mate';
  if (after.mate > 0) return 'allowed_mate';
  const b = best[0], r = reply[0];
  const lost = gain(reply.slice(0, 5)) - (mv.captured ? VAL[mv.captured] : 0), won = gain(best.slice(0, 5));
  if (r?.captured && lost >= 1) {
    if (r.to === mv.to) return VAL[mv.piece] > (mv.captured ? VAL[mv.captured] : 0) ? 'moved_into' : 'punished';
    const hitBefore = c0.attackers(r.to, foe).length > 0;
    const guardBefore = c0.attackers(r.to, me), guardAfter = c1.attackers(r.to, me);
    if (guardBefore.includes(mv.from) && !guardAfter.includes(mv.to)) return 'removed_guard';
    if (hitBefore) return 'ignored_threat';
    if (!guardAfter.length) return 'left_hanging';
    return 'punished';
  }
  if (won >= 2 && b) {
    if (b.captured && !c0.attackers(b.to, foe).length) return 'missed_capture';
    if (b.captured || b.san.includes('+')) return 'missed_tactic';
  }
  if (lost >= 2) return 'punished';
  if (b && b.san.startsWith('O-O')) return 'castle';
  if (r && (r.captured || r.san.includes('+'))) return 'punished';
  return 'positional';
}

/**
 * game: a chess.com game object; user: lower-case username;
 * search(fen, depth) -> { mate, cp, pv } for the side to move.
 */
export async function analyzeGame(game, user, search, { quick = QUICK, deep = DEEP, suspect = SUSPECT, onPly } = {}) {
  const c = new Chess();
  c.loadPgn(game.pgn);
  const hist = c.history({ verbose: true });
  const white = game.white.username.toLowerCase() === user, me = white ? 'w' : 'b';
  const my = white ? game.white : game.black, opp = white ? game.black : game.white;
  const clk = clocks(game.pgn), inc = Number(String(game.time_control).split('+')[1] || 0);
  const fens = hist.map(m => m.before).concat(hist.length ? hist.at(-1).after : []);
  const memo = new Map();
  const look = async (i, depth) => {
    const key = i + ':' + depth;
    if (!memo.has(key)) {
      const pos = new Chess(fens[i]);
      memo.set(key, pos.isCheckmate() ? { mate: -0.5, cp: null, pv: [] } : pos.isStalemate() || pos.isInsufficientMaterial() ? { mate: null, cp: 0, pv: [] } : await search(fens[i], depth));
    }
    return memo.get(key);
  };
  const puzzles = [];
  let nth = -1;
  for (let i = 0; i < hist.length; i++) {
    if (hist[i].color !== me) continue;
    nth++;
    await onPly?.(i, hist.length);
    const m = hist[i], uci = m.from + m.to + (m.promotion || '');
    let b = await look(i, quick), a = await look(i + 1, quick);
    if (winOf(b) - (100 - winOf(a)) < suspect || winOf(b) < ALIVE - 10) continue;
    b = await look(i, deep); a = await look(i + 1, deep);
    const wb = winOf(b), wa = 100 - winOf(a);
    if (wb - wa < DROP || wb < ALIVE || !b.pv[0] || b.pv[0] === uci) continue;
    const spent = clk[i] == null ? null : i >= 2 ? clk[i - 2] - clk[i] + inc : null;
    puzzles.push({
      id: game.url.split('/').pop() + ':' + nth, fen: m.before, moveNo: Number(m.before.split(' ')[5]),
      best: sans(m.before, b.pv, 1), bestUci: b.pv[0], played: m.san, playedUci: uci, line: sans(m.before, b.pv, 6), punish: sans(m.after, a.pv, 4),
      winBefore: +wb.toFixed(1), winAfter: +wa.toFixed(1), spent: spent == null ? null : Math.max(0, +spent.toFixed(1)),
      motif: motifOf({ fen: m.before, playedUci: uci, before: b, after: a }), opening: openingOf(hist.slice(0, 10).map(x => x.san)),
      game: { url: game.url, opp: opp.username, oppRating: opp.rating, color: me, date: new Date(game.end_time * 1000).toLocaleDateString('sv'), tc: game.time_class,
        res: my.result === 'win' ? 'W' : opp.result === 'win' ? 'L' : 'D' },
    });
  }
  return puzzles;
}
