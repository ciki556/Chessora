// How the coach picks its moves at a chosen rating. No page code: the page and tools/calibrate_coach.mjs both use it.
// From 1350 up Stockfish limits its own strength. It cannot play weaker than 1320, so below that the coach looks only a
// little ahead and sometimes picks a worse move; how often was set by playing the ratings against each other.
import { Chess } from '../vendor/chess.js';
import { lineScore } from './engine.js';

export const MIN = 400, MAX = 2600, STEP = 50;
export const PRESETS = [
  { id: 'easy', name: 'Beginner', rating: 600, text: 'Leaves pieces hanging. Good for learning to take them.' },
  { id: 'club', name: 'Club player', rating: 1200, text: 'Knows the basics and punishes loose pieces.' },
  { id: 'hard', name: 'Expert', rating: 1900, text: 'Gives little away. You have to earn it.' },
];
export const clampRating = r => Math.max(MIN, Math.min(MAX, Math.round((Number(r) || 1200) / STEP) * STEP));

const LIMITED = 1350;       // from here Stockfish's own setting is used
/** Below LIMITED: search depth, how freely it strays from the best move (centipawns) and how often it does not look at all. */
export function weakness(rating) {
  const t = 0.35 + (1320 - rating) / 1200;             // fitted to matches: 0.35 holds Stockfish's 1320 level, +0.2 costs about 240 points
  return { depth: Math.max(1, Math.round(6 - 4 * t)), temp: 40 + 160 * t, wild: 0.02 + 0.2 * t * t };
}
const cap = s => Math.max(-1500, Math.min(1500, s));
/** One of the engine's lines, the better ones more often. */
export function pick(lines, temp, rnd = Math.random) {
  const top = cap(lineScore(lines[0])), w = lines.map(l => Math.exp((cap(lineScore(l)) - top) / temp));
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lines.length; i++) { r -= w[i]; if (r <= 0) return lines[i].pv[0]; }
  return lines[0].pv[0];
}

/** The coach's move as uci, or null when there is none. inBook(fen): the position is a known opening, which keeps the games varied. */
export async function coachMove(engine, fen, rating, { inBook = null, rnd = Math.random } = {}) {
  const chess = new Chess(fen), legal = chess.moves({ verbose: true }), no = Number(fen.split(' ')[5]);
  if (!legal.length) return null;
  if (inBook && no <= (rating < 900 ? 3 : 6)) {
    const known = new Set(legal.filter(m => inBook(m.after)).map(m => m.lan));
    if (known.size) {
      const { lines } = await engine.search(fen, { depth: 8, multipv: 8 }), top = lineScore(lines[0]);
      const good = lines.filter(l => known.has(l.pv[0]) && top - lineScore(l) <= 50);
      if (good.length) return pick(good, 30, rnd);
    }
  }
  if (rating >= LIMITED) return (await engine.search(fen, { depth: rating < 2000 ? 12 : 20, movetime: 300, elo: rating })).best;
  const w = weakness(rating);
  if (rnd() < w.wild) return legal[Math.floor(rnd() * legal.length)].lan;
  const { lines, best } = await engine.search(fen, { depth: w.depth, multipv: 12 });
  return lines.length ? pick(lines, w.temp, rnd) : best;
}
