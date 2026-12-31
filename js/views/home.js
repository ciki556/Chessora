// Home: where you stand, the streak, the next thing to do today and what is left after it.
import { h, loadJSON } from '../util.js';
import { store, dayKey } from '../store.js';
import { loadBook } from './book.js';
import { puzzleRating } from './puzzles.js';
import { PICTURES, picture } from '../pictures.js';
import { live, myRating } from '../me.js';
import { playerKey } from '../accounts.js';
import { dueToday } from '../due.js';
import { growBar } from '../fx.js';
import { flame, streakInfo, streakLine, weekRow } from '../streak.js';

// the wide part of each picture shown on the "next" card
const WIDE = {
  day_vision: { at: 'a2', n: 8, rows: 5 }, day_safety: { at: 'a1', n: 8, rows: 5 }, mate2: { at: 'a5', n: 8, rows: 4 },
  pawnend: { at: 'a5', n: 8, rows: 4 }, day_book: { at: 'a3', n: 8, rows: 5 }, day_review: { at: 'a3', n: 8, rows: 4 },
};

/** The rating and how far the next hundred is; drawn again when the games of a linked account have been read. */
function ratingBox() {
  const r = myRating();
  if (!r) return h('p', { style: { margin: 0 } }, h('a', { href: '#/profile' }, playerKey() ? 'Open your profile' : 'Link chess.com or Lichess'), ' to follow your rating here.');
  const goal = 100 * (Math.floor(r.value / 100) + 1);
  return [h('div', { class: 'home-rate' }, h('b', null, r.value), h('span', null, `${r.label}, ${goal - r.value} to ${goal}`)),
    h('div', { class: 'bar' }, h('i', { style: { width: r.value - goal + 100 + '%' } }))];
}

export async function render(main) {
  const [book, eg] = await Promise.all([loadBook(), loadJSON('data/endgames.json').catch(() => null)]);
  const wrap = h('div', { class: 'wrap home' });
  main.append(wrap);
  const today = store.get('days', {})[dayKey()] || {};
  const chapters = book.parts.flatMap(p => p.chapters);
  const read = store.get('book.read', {});
  const from = Math.max(0, chapters.findIndex(c => c.id === store.get('book.place', null)?.start));   // chosen by the starting questions
  const nextCh = chapters.slice(from).find(c => !read[c.id]) || chapters.find(c => !read[c.id]) || chapters[0];
  const egAll = eg ? eg.groups.flatMap(g => g.items) : [];
  const egDone = egAll.filter(i => store.get('eg.' + i.id, 0) === 2).length;

  const tasks = [
    { done: today.vision, title: 'Warm up', desc: 'Two board-vision sprints.', href: '#/vision', time: '2 min', pic: 'day_vision' },
    { done: today.safety, title: 'Blunder check', desc: 'Ten rounds of "Safe or blunder?" and loose pieces.', href: '#/safety', time: '5 min', pic: 'day_safety' },
    { done: today.puzzle, title: 'Calculate', desc: 'Solve the full line before you move.', href: '#/puzzles', time: '10 min', pic: 'mate2' },
    { done: today.endgame, title: 'Endgame', desc: `One or two positions against perfect defence. ${egDone} of ${egAll.length} mastered.`, href: '#/endgames', time: '10 min', pic: 'pawnend' },
    { done: today.book, title: 'Lesson', desc: `${nextCh.title}, live with the knight.`, href: '#/learn/' + nextCh.id, time: '10 min', pic: 'day_book' },
    { done: today.review, title: 'Play and review', desc: 'Play a game of 10 minutes or more, then log the mistakes that decided it.', href: '#/games', time: '1 game', pic: 'day_review' },
  ];
  const left = tasks.filter(t => !t.done), done = tasks.filter(t => t.done), next = left[0];
  document.getElementById('topTitle').textContent = left.length ? `${left.length} of ${tasks.length} left today` : 'All done today';

  const s = streakInfo();
  const row = t => h('a', { class: 'home-row' + (t.done ? ' done' : ''), href: t.href }, h('div', { class: 'th' }, picture(PICTURES[t.pic], '')),
    h('b', null, t.title), h('span', null, t.done ? '✓ Done' : t.time));
  const dueBox = h('div');
  dueToday().then(list => {
    if (!list.length) return;
    dueBox.append(h('section', { class: 'card home-due' }, h('h2', null, 'Due today'), h('ul', null, list.map(d => h('li', null, h('a', { href: d.href }, h('b', null, d.n), h('span', null, d.what), h('span', { class: 'go' }, d.go)))))));
  }).catch(e => console.warn('due today', e));
  wrap.append(h('h1', { class: 'sr' }, 'Home'),
    h('div', { class: 'home-top' },
      h('section', null,
        live(ratingBox, { always: true })),
      h('a', { class: 'home-streak', href: '#/streak', 'aria-label': `${s.now} day streak. ${streakLine(s)}` },
        h('div', { class: 'hs-n' }, flame(s.today, 'lg'), h('div', null, h('b', null, `${s.now} day streak`), h('span', null, streakLine(s)))), weekRow())),
    dueBox,
    h('div', { class: 'home-main' },
      next ? h('a', { class: 'home-next', href: next.href }, picture({ ...PICTURES[next.pic], ...WIDE[next.pic] }, ''),
        h('div', { class: 'b' }, h('h2', null, next.title), h('p', { class: 'muted' }, `${next.desc} ${next.time}`), h('span', { class: 'btn' }, 'Start')))
        : h('div', { class: 'home-next all' }, flame(true, 'xl'), h('h2', null, 'Done for today'), h('p', { class: 'muted' }, 'Short and regular beats long and rare. See you tomorrow.')),
      h('div', { class: 'home-later' },
        left.length > 1 ? h('h3', null, 'Later today') : null, left.slice(1).map(row),
        done.length ? h('h3', null, 'Done today') : null, done.map(row))));

  /* what your games say: on the Profile page, for the linked account */
  wrap.append(h('a', { class: 'card home-prof', href: '#/profile' }, h('div', null, h('b', null, 'What your own games say'),
    live(st => { const f = st?.facts; return f && f.losses >= 5 ? `${f.lossesUnder25} of your ${f.losses} rapid losses were over inside 25 moves, and you lost ${f.blownLeads} from a piece ahead.`
      : playerKey() ? 'Your ratings, how much clock you leave unused and which won games slipped away.' : 'Link your chess.com and Lichess accounts to see your ratings, how much clock you leave unused and which won games slipped away.'; }, { always: true, cls: 'small muted' })), h('span', { class: 'btn sec sm' }, 'Profile')));

  /* progress */
  const prog = (label, a, b, href) => h('a', { href }, h('b', null, a, b != null ? h('small', null, ' / ' + b) : null), h('span', null, label),
    b != null ? h('div', { class: 'bar' }, h('i', { style: { width: (100 * a / Math.max(1, b)) + '%' } })) : null);
  wrap.append(h('div', { class: 'row home-ph' }, h('h2', null, 'Progress'), h('a', { href: '#/progress' }, 'Graphs and calendar')), h('div', { class: 'home-prog' },
    prog('Lessons done', chapters.filter(c => read[c.id]).length, chapters.length, '#/book'),
    prog('Endgames mastered', egDone, egAll.length, '#/endgames'),
    prog('Puzzle rating', puzzleRating(), null, '#/puzzles'),
    prog('Mistakes logged', store.get('log', []).length, null, '#/games')));
  wrap.querySelectorAll('.home-prog .bar').forEach((b, i) => growBar(b, 'home' + i));
  return null;
}
