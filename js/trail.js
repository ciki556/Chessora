// The trail: every lesson in the order of the book, with puzzles, endgames and games in between, and how far the pupil has come.
// Lessons share their ticks with the chapters (book.read), so reading a chapter counts as well.
import { loadJSON } from './util.js';
import { store, dayKey, touchToday } from './store.js';

export const loadLessons = () => loadJSON('data/lessons.json');

// how often something was finished on the site, all days together: tells whether a stop on another page has been done
const times = kind => Object.values(store.get('days', {})).reduce((n, d) => n + (d?.[kind] || 0), 0);

/** Called when a stop that lives on another page is opened. */
export const openStop = node => store.set('trail.open.' + node.id, times(node.stop.kind));

/** { nodes, at }: at is the index of the next thing to do, or -1 when everything is done. */
export function trail(book, data) {
  const read = store.get('book.read', {}), did = store.get('trail.done', {}), opened = store.get('trail.open', {});
  const nodes = [];
  for (const part of book.parts) for (const ch of part.chapters) {
    nodes.push({ id: ch.id, kind: 'lesson', part, ch, title: ch.title, sub: part.id === 'openings' ? 'Opening' : 'Lesson', href: '#/learn/' + ch.id, done: !!read[ch.id] });
    const stop = data.stops[ch.id];
    if (!stop) continue;
    const id = 'after-' + ch.id;
    if (stop.k === 'go' && !did[id] && opened[id] !== undefined && times(stop.kind) > opened[id]) { did[id] = dayKey(); store.set('trail.done.' + id, did[id]); }
    nodes.push({ id, kind: stop.k, part, ch, stop, title: stop.title, sub: stop.sub, href: stop.k === 'go' ? stop.href : '#/learn/' + id, done: !!did[id] });
  }
  // a stop is skipped once a later lesson is done
  const last = nodes.findLastIndex(n => n.kind === 'lesson' && n.done);
  nodes.forEach((n, i) => { n.passed = !n.done && n.kind !== 'lesson' && i < last; });
  const from = Math.max(0, nodes.findIndex(n => n.id === store.get('book.place', null)?.start));   // chosen by the starting questions
  let at = nodes.findIndex((n, i) => i >= from && !n.done && !n.passed);
  if (at < 0) at = nodes.findIndex(n => !n.done && !n.passed);
  return { nodes, at };
}

/** A chapter was read to its end instead of done live. */
export function markRead(id) {
  const was = store.get('book.read.' + id);
  if (was && was !== 'known') return;
  store.set('book.read.' + id, dayKey());
  touchToday('book');
}
const PAWN = 'p1300.pawn';
/** Where the pawn stood when the trail was last looked at (a node's id), and where it stands now. */
export const pawnWas = () => { try { return localStorage.getItem(PAWN); } catch { return null; } };
export const pawnIs = id => { try { localStorage.setItem(PAWN, id); } catch { /* private mode */ } };

/** A lesson or stop is finished. right of n: answered at the first try. */
export function finish(node, right, n) {
  if (node.kind === 'lesson') {
    if (!store.get('book.read.' + node.id) || store.get('book.read.' + node.id) === 'known') store.set('book.read.' + node.id, dayKey());
    store.set('learn.' + node.id, { right: Math.max(right, store.get('learn.' + node.id, null)?.right || 0), n, at: dayKey() });
    touchToday('book');
  } else store.set('trail.done.' + node.id, dayKey());
}
