// Ids of the puzzles in data/coach.json and data/calc.json. Those files are public, so the chess.com game number in an
// id ("123456789:7") is replaced by a short hash. tools/anon.py has the same function: keep them in step.
import { store } from './store.js';

const OLD = /^\d+:\d+$/;
export function pid(id) {
  if (!OLD.test(id)) return id;
  return 'c' + [5381, 52711].map(a => {
    for (let i = 0; i < id.length; i++) a = (Math.imul(a, 33) ^ id.charCodeAt(i)) >>> 0;
    return a.toString(36).padStart(7, '0');
  }).join('');
}

/** Move what was saved under old ids to the new ones, for the ids in `known`. Safe to run again: another device may bring old ids back. */
export function moveIds(path, known, prefix = '') {
  const saved = store.get(path, null);
  if (!saved) return;
  const out = {};
  let moved = false;
  for (const [k, v] of Object.entries(saved)) {
    const to = k.startsWith(prefix) ? prefix + pid(k.slice(prefix.length)) : k;
    if (to !== k && known.has(to)) { moved = true; if (!(to in saved)) out[to] = v; } else out[k] = v;
  }
  if (moved) store.set(path, out);
}
