// Everything that is due for repetition today: own mistakes, opening lines and missed puzzles.
import { store } from './store.js';
import { myPuzzles } from './finder.js';
import { isDue as mistakeDue } from './views/mistakes.js';
import * as openings from './openings.js';
import * as redo from './redo.js';

const say = (n, one, many) => (n === 1 ? one : many);

/** [{ n, what, go, href }], only kinds with something due. */
export async function dueToday() {
  const cards = Object.keys(store.get('my.cards', {})).length > 0, lines = Object.keys(store.get('op', {})).length > 0;
  const [mine, book] = await Promise.all([cards ? myPuzzles() : [], lines ? openings.loadOpenings() : null]);
  let nOp = 0;
  if (book) for (const l of Object.values(book.lines)) for (const s of openings.drillSides(l)) if (openings.progress(l.id, s) && openings.isDue(l.id, s)) nOp++;
  const nMine = mine.filter(p => mistakeDue(p.id)).length, nRedo = redo.due().length;
  return [
    { n: nMine, what: say(nMine, 'mistake from your games', 'mistakes from your games'), go: 'Solve', href: '#/mistakes/train/due' },
    { n: nOp, what: say(nOp, 'opening line', 'opening lines'), go: 'Repeat', href: '#/train/review' },
    { n: nRedo, what: say(nRedo, 'puzzle you missed', 'puzzles you missed'), go: 'Redo', href: '#/puzzles/redo' },
  ].filter(d => d.n);
}
