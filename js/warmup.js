// The daily warm-up: what it is made of and how far it has come today. The page is js/views/warmup.js.
import { store, dayKey } from './store.js';

export const PARTS = [
  { id: 'safety', n: 3, name: 'Blunder check', one: 'blunder check', many: 'blunder checks', icon: 'safety' },
  { id: 'puzzle', n: 3, name: 'Puzzle', one: 'puzzle', many: 'puzzles', icon: 'puzzles' },
  { id: 'calc', n: 1, name: 'Calculation puzzle', one: 'calculation', many: 'calculations', icon: 'calc' },
  { id: 'hops', n: 1, name: 'Knight hops', one: 'knight hops', many: 'knight hops', icon: 'vision' },
];
export const TOTAL = PARTS.reduce((s, p) => s + p.n, 0);

/** Today's warm-up: { day, at: exercises done, res: [1 or 0 each; for the knight hops the number right] } */
export function warmState() {
  const s = store.get('warm', null);
  return s?.day === dayKey() ? s : { day: dayKey(), at: 0, res: [] };
}
/** An exercise is decided. */
export function warmDone(result) {
  const s = warmState();
  if (s.at < TOTAL) store.set('warm', { day: s.day, at: s.at + 1, res: [...s.res, result] });
}
/** Which exercise number `at` is: { part, k } (k-th of its part, from 0), or null after the last one. */
export function stepAt(at) {
  for (const part of PARTS) { if (at < part.n) return { part, k: at }; at -= part.n; }
  return null;
}
/** How many exercises of one part are behind you. */
export function inWarmup(id, at) {
  const i = PARTS.findIndex(p => p.id === id), before = PARTS.slice(0, i).reduce((s, p) => s + p.n, 0);
  return Math.max(0, Math.min(PARTS[i].n, at - before));
}
