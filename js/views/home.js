// Home: where you stand, the streak, the next thing to do today and what is left after it.
import { h, loadJSON } from '../util.js';
import { store, dayKey } from '../store.js';
import { loadBook } from './book.js';
import { puzzleRating } from './puzzles.js';
import { PICTURES, picture } from '../pictures.js';
import { live, myRating } from '../me.js';
import { climb } from '../goal.js';
import { playerKey } from '../accounts.js';
import { dueToday } from '../due.js';
import { PARTS, TOTAL, warmState, inWarmup } from '../warmup.js';
import { growBar } from '../fx.js';
import { stander } from '../mascot.js';
import { articles, newsCards } from '../news.js';
import { flame, streakInfo, streakLine, weekRow } from '../streak.js';

// the wide part of each picture shown on the "next" card
const WIDE = {
  mate2: { at: 'a5', n: 8, rows: 4 },
  pawnend: { at: 'a5', n: 8, rows: 4 }, day_book: { at: 'a3', n: 8, rows: 5 }, day_review: { at: 'a3', n: 8, rows: 4 },
};

/** The rating and how far it is, on a line that starts at 0, to the goal from Settings (without one: to the next hundred); drawn again when the games of a linked account have been read. */
function ratingBox() {
  const r = myRating();
  if (!r) return h('p', { style: { margin: 0 } }, h('a', { href: '#/profile' }, playerKey() ? 'Open your profile' : 'Link chess.com or Lichess'), ' to follow your rating here.');
  const { to, left, share, own } = climb(r.value);
  return [h('div', { class: 'home-rate' }, h('b', null, r.value), h('span', null, left ? `${r.label}, ${left} to ${own ? 'your goal of ' : ''}${to}` : `${r.label}, your goal of ${to} is reached`)),
    h('div', { class: 'bar' }, h('i', { style: { width: 100 * share + '%' } }))];
}

/** What the warm-up is made of, in place of a picture: one tile per part, ticked once it is done. */
const warmStrip = at => {
  let end = 0;
  return h('div', { class: 'warm-strip' }, PARTS.map(p => { end += p.n; return h('div', { class: at >= end ? 'done' : '' },
    h('img', { src: `img/icons/${p.icon}.svg`, alt: '' }), h('b', null, at >= end ? '✓' : p.n), h('span', null, p.n > 1 ? p.many : p.one)); }));
};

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

  // the warm-up has its own puzzles: those do not tick off the longer set below it
  const at = warmState().at;
  const tasks = [
    { done: today.warmup, title: 'Warm up', desc: at ? `${at} of ${TOTAL} done, on to the next one.` : 'Eight short exercises to get going.', href: '#/warmup', time: '7 min', go: at ? 'Continue' : 'Start', warm: true },
    { done: (today.puzzle || 0) > inWarmup('puzzle', at), title: 'Calculate', desc: 'Solve the full line before you move.', href: '#/puzzles', time: '10 min', pic: 'mate2' },
    { done: today.endgame, title: 'Endgame', desc: `One or two positions against perfect defence. ${egDone} of ${egAll.length} mastered.`, href: '#/endgames', time: '10 min', pic: 'pawnend' },
    { done: today.book, title: 'Lesson', desc: `${nextCh.title}, live with the knight.`, href: '#/learn/' + nextCh.id, time: '10 min', pic: 'day_book' },
    { done: today.review, title: 'Play and review', desc: 'Play a game of 10 minutes or more, then log the mistakes that decided it.', href: '#/games', time: '1 game', pic: 'day_review' },
  ];
  const left = tasks.filter(t => !t.done), done = tasks.filter(t => t.done), next = left[0];
  document.getElementById('topTitle').textContent = left.length ? `${left.length} of ${tasks.length} left today` : 'All done today';

  const s = streakInfo();
  const row = t => h('a', { class: 'home-row' + (t.done ? ' done' : ''), href: t.href }, h('div', { class: 'th' }, t.warm ? h('img', { src: 'img/icons/training.svg', alt: '' }) : picture(PICTURES[t.pic], '')),
    h('b', null, t.title), h('span', null, t.done ? '✓ Done' : t.time));
  // what is due for repetition: slim rows in the side list, put in once counted (a comment node, so the list's first heading stays :first-child)
  const dueAt = document.createComment('due');
  dueToday().then(list => {
    if (list.length) dueAt.replaceWith(h('h3', null, 'Due today'), ...list.map(d => h('a', { class: 'home-row due', href: d.href }, h('i', null, d.n), h('b', null, d.what), h('span', null, d.go))));
  }).catch(e => console.warn('due today', e));
  wrap.append(h('h1', { class: 'sr' }, 'Home'),
    h('div', { class: 'home-top' },
      h('section', null,
        live(ratingBox, { always: true })),
      h('a', { class: 'home-streak', href: '#/streak', 'aria-label': `${s.now} day streak. ${streakLine(s)}` },
        h('div', { class: 'hs-n' }, flame(s.today, 'lg'), h('div', null, h('b', null, `${s.now} day streak`), h('span', null, streakLine(s).split(/(?<=\.) /).map((t, i) => i ? h('span', { class: 'wide' }, ' ' + t) : t)))), weekRow())),
    h('div', { class: 'home-main' },
      next ? h('a', { class: 'home-next ' + (next.warm ? 'warm-card' : 'pic-card'), href: next.href }, next.warm ? warmStrip(at) : [h('div', { class: 'pic-sq' }, picture(PICTURES[next.pic], '')), picture({ ...PICTURES[next.pic], ...WIDE[next.pic] }, '')],   // the square one on a phone
        h('div', { class: 'b' }, h('h2', null, next.title), h('p', { class: 'muted' }, `${next.desc}${next.warm && at ? '' : ' ' + next.time}`), h('span', { class: 'btn' }, next.go || 'Start'), stander({ size: next.warm ? 60 : 82 }).el))
        : h('div', { class: 'home-next all' }, stander({ size: 116, face: 'sleep' }).el, h('h2', null, 'Done for today'), h('p', { class: 'muted' }, 'Short and regular beats long and rare. See you tomorrow.')),
      h('div', { class: 'home-later' },
        left.length > 1 ? h('h3', null, 'Later today') : null, left.slice(1).map(row),
        dueAt,
        done.length ? h('h3', null, 'Done today') : null, done.map(row))));

  /* news: put in once loaded; the page does not wait for it */
  const newsAt = h('section', { class: 'home-news', hidden: true });
  wrap.append(newsAt);
  articles().then(list => {
    if (!list.length) return;
    newsAt.append(h('div', { class: 'row home-ph' }, h('h2', null, 'News'), h('a', { href: '#/news' }, 'More')), newsCards(list.slice(0, 4)));
    newsAt.hidden = false;
  }).catch(e => console.warn('news', e));

  /* the linked accounts, on the Profile page */
  wrap.append(h('a', { class: 'card home-prof', href: '#/profile' }, h('div', null, h('b', null, playerKey() ? 'Your chess accounts' : 'Bring your own games'),
    h('div', { class: 'small muted' }, playerKey() ? 'Your ratings on the accounts you linked.' : 'Link chess.com or Lichess to see your ratings and turn your own mistakes into puzzles.')), h('span', { class: 'btn sec sm' }, 'Profile')));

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
