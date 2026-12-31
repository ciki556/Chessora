// Puzzles that were missed come back after 1, 3 and 7 days. Solving one on the first try moves it on; after the third time it is done.
import { store, dayKey } from './store.js';

export const STEPS = [1, 3, 7];
const MAX = 300;                                     // the newest ones kept
const inDays = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return dayKey(d); };
const all = () => store.get('pz.redo', {});

/** A puzzle was missed: it is back tomorrow. */
export function miss(id, cat) {
  const l = Object.entries({ ...all(), [id]: { c: cat, s: 0, due: inDays(STEPS[0]) } });
  store.set('pz.redo', Object.fromEntries(l.slice(-MAX)));
}
/** The answer to a puzzle that came back. Returns the days until the next time, 0 when it is done. */
export function answer(id, right) {
  const { [id]: r, ...rest } = all();
  if (!r) return 0;
  const s = right ? r.s + 1 : 0;
  if (s >= STEPS.length) { store.set('pz.redo', rest); return 0; }
  store.set('pz.redo', { ...rest, [id]: { ...r, s, due: inDays(STEPS[s]) } });
  return STEPS[s];
}
/** Ids of the puzzles due today or earlier, longest waiting first. */
export const due = () => Object.entries(all()).filter(([, r]) => r.due <= dayKey()).sort((a, b) => (a[1].due < b[1].due ? -1 : 1)).map(([id, r]) => ({ id, cat: r.c }));
export const waiting = () => Object.keys(all()).length;
