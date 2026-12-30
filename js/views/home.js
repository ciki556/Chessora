// Home: where you stand, the streak, the next thing to do today and what is left after it.
import { h, loadJSON } from '../util.js';
import { store, dayKey } from '../store.js';
import { loadBook } from './book.js';
import { puzzleRating } from './puzzles.js';
import { PICTURES, picture } from '../pictures.js';
import { flame, streakInfo, streakLine, weekRow } from '../streak.js';

const START = 800, GOAL = 1300;
// the wide part of each picture shown on the "next" card
const WIDE = {
  day_vision: { at: 'a2', n: 8, rows: 5 }, day_safety: { at: 'a1', n: 8, rows: 5 }, mate2: { at: 'a5', n: 8, rows: 4 },
  pawnend: { at: 'a5', n: 8, rows: 4 }, day_book: { at: 'a3', n: 8, rows: 5 }, day_review: { at: 'a3', n: 8, rows: 4 },
};

export async function render(main) {
  const [book, profile, eg] = await Promise.all([loadBook(), loadJSON('data/profile.json').catch(() => null), loadJSON('data/endgames.json').catch(() => null)]);
  const wrap = h('div', { class: 'wrap home' });
  main.append(wrap);
  const rating = store.get('rating.rapid', profile?.rapid || START);
  const pct = Math.max(0, Math.min(100, (100 * (rating - 600)) / (GOAL - 600)));
  const today = store.get('days', {})[dayKey()] || {};
  const chapters = book.parts.flatMap(p => p.chapters);
  const read = store.get('book.read', {});
  const nextCh = chapters.find(c => !read[c.id]) || chapters[0];
  const egAll = eg ? eg.groups.flatMap(g => g.items) : [];
  const egDone = egAll.filter(i => store.get('eg.' + i.id, 0) === 2).length;

  const tasks = [
    { done: today.vision, title: 'Warm up', desc: 'Two board-vision sprints.', href: '#/vision', time: '2 min', pic: 'day_vision' },
    { done: today.safety, title: 'Blunder check', desc: 'Ten rounds of "Safe or blunder?" and loose pieces.', href: '#/safety', time: '5 min', pic: 'day_safety' },
    { done: today.puzzle, title: 'Calculate', desc: 'Solve the full line before you move.', href: '#/puzzles', time: '10 min', pic: 'mate2' },
    { done: today.endgame, title: 'Endgame', desc: `One or two positions against perfect defence. ${egDone} of ${egAll.length} mastered.`, href: '#/endgames', time: '10 min', pic: 'pawnend' },
    { done: today.book, title: 'Read', desc: nextCh ? nextCh.title : 'Read a chapter again.', href: nextCh ? '#/book/' + nextCh.id : '#/book', time: '10 min', pic: 'day_book' },
    { done: today.review, title: 'Play and review', desc: 'Play a 10-minute game, then log the mistakes that decided it.', href: '#/games', time: '1 game', pic: 'day_review' },
  ];
  const left = tasks.filter(t => !t.done), done = tasks.filter(t => t.done), next = left[0];
  document.getElementById('topTitle').textContent = left.length ? `${left.length} of ${tasks.length} left today` : 'All done today';

  const s = streakInfo();
  const row = t => h('a', { class: 'home-row' + (t.done ? ' done' : ''), href: t.href }, h('div', { class: 'th' }, picture(PICTURES[t.pic], '')),
    h('b', null, t.title), h('span', null, t.done ? '✓ Done' : t.time));
  wrap.append(h('h1', { class: 'sr' }, 'Home'),
    h('div', { class: 'home-top' },
      h('section', null,
        h('div', { class: 'home-rate' }, h('b', null, rating), h('span', null, rating >= GOAL ? 'rapid, goal reached' : `rapid, ${GOAL - rating} to go`)),
        h('div', { class: 'bar' }, h('i', { style: { width: pct + '%' } }))),
      h('a', { class: 'home-streak', href: '#/streak', 'aria-label': `${s.now} day streak. ${streakLine(s)}` },
        h('div', { class: 'hs-n' }, flame(s.today, 'lg'), h('div', null, h('b', null, `${s.now} day streak`), h('span', null, streakLine(s)))), weekRow())),
    h('div', { class: 'home-main' },
      next ? h('a', { class: 'home-next', href: next.href }, picture({ ...PICTURES[next.pic], ...WIDE[next.pic] }, ''),
        h('div', { class: 'b' }, h('h2', null, next.title), h('p', { class: 'muted' }, `${next.desc} ${next.time}`), h('span', { class: 'btn' }, 'Start')))
        : h('div', { class: 'home-next all' }, flame(true, 'xl'), h('h2', null, 'Done for today'), h('p', { class: 'muted' }, 'Short and regular beats long and rare. See you tomorrow.')),
      h('div', { class: 'home-later' },
        left.length > 1 ? h('h3', null, 'Later today') : null, left.slice(1).map(row),
        done.length ? h('h3', null, 'Done today') : null, done.map(row))));

  /* what your games say: on the Profile page, for the linked account */
  wrap.append(h('a', { class: 'card home-prof', href: '#/profile' }, h('div', null, h('b', null, 'What your own games say'),
    h('div', { class: 'small muted' }, 'Link your chess.com and Lichess accounts to see your ratings, how much clock you leave unused and which won games slipped away.')), h('span', { class: 'btn sec sm' }, 'Profile')));

  /* progress */
  const prog = (label, a, b, href) => h('a', { href }, h('b', null, a, b != null ? h('small', null, ' / ' + b) : null), h('span', null, label),
    b != null ? h('div', { class: 'bar' }, h('i', { style: { width: (100 * a / Math.max(1, b)) + '%' } })) : null);
  wrap.append(h('h2', null, 'Progress'), h('div', { class: 'home-prog' },
    prog('Chapters read', chapters.filter(c => read[c.id]).length, chapters.length, '#/book'),
    prog('Endgames mastered', egDone, egAll.length, '#/endgames'),
    prog('Puzzle rating', puzzleRating(), null, '#/puzzles'),
    prog('Mistakes logged', store.get('log', []).length, null, '#/games')));
  return null;
}
