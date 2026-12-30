// Home: where you stand, what your own games say, and what to do today.
import { h, loadJSON } from '../util.js';
import { store, streak } from '../store.js';
import { loadBook } from './book.js';
import { puzzleRating } from './puzzles.js';
import { PICTURES, picCard } from '../pictures.js';

const START = 800, GOAL = 1300;

function fact(big, label, text, href, link) {
  return h('div', { class: 'card' }, h('div', { class: 'stat' }, big), h('div', { class: 'label', style: { margin: '6px 0' } }, label),
    h('div', { class: 'small muted' }, text), href ? h('div', { class: 'small', style: { marginTop: '8px' } }, h('a', { href }, link + ' →')) : null);
}

export async function render(main) {
  const [book, profile, eg] = await Promise.all([loadBook(), loadJSON('data/profile.json').catch(() => null), loadJSON('data/endgames.json').catch(() => null)]);
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  const rating = store.get('rating.rapid', profile?.rapid || START);
  const pct = Math.max(0, Math.min(100, (100 * (rating - 600)) / (GOAL - 600)));
  const today = store.get('days.' + new Date().toISOString().slice(0, 10), {});
  const chapters = book.parts.flatMap(p => p.chapters);
  const read = store.get('book.read', {});
  const nextCh = chapters.find(c => !read[c.id]) || chapters[0];
  const egAll = eg ? eg.groups.flatMap(g => g.items) : [];
  const egDone = egAll.filter(i => store.get('eg.' + i.id, 0) === 2).length;

  wrap.append(h('div', { class: 'hero' },
    h('div', { class: 'row' },
      h('div', null, h('h1', null, 'Road to 1300'),
        h('p', { class: 'muted', style: { margin: 0 } }, `chess.com rapid · ${profile?.user || 'you'} · ${streak()} day streak`)),
      h('div', { class: 'spacer' }),
      h('div', { class: 'center' }, h('div', { class: 'stat' }, rating), h('div', { class: 'label' }, 'rapid now')),
      h('div', { class: 'center' }, h('div', { class: 'stat', style: { color: 'var(--accent)' } }, GOAL), h('div', { class: 'label' }, 'goal'))),
    h('div', { class: 'bar', style: { height: '12px', marginTop: '16px' } }, h('i', { style: { width: pct + '%' } })),
    h('div', { class: 'row small muted', style: { marginTop: '4px' } }, '600', h('span', { class: 'spacer' }), '950', h('span', { class: 'spacer' }), '1300')));

  /* today */
  const task = (done, title, desc, href, time, pic, cta = 'Start') => picCard({ pic: PICTURES[pic], title, desc, href,
    meta: done ? h('b', { class: 'day-done' }, '✓ Done today') : time, buttons: [h('span', { class: 'btn sm' + (done ? ' sec' : '') }, done ? 'Again' : cta)] });
  wrap.append(h('h2', null, 'Today\'s session'), h('p', { class: 'muted', style: { marginTop: '-6px' } }, 'About 40 minutes. Short and regular beats long and rare.'),
    h('div', { class: 'pic-grid' },
      task(today.vision, '1 · Warm up', 'Two board-vision sprints.', '#/vision', '2 min', 'day_vision'),
      task(today.safety, '2 · Blunder check', 'Ten rounds of "Safe or blunder?" and loose pieces.', '#/safety', '5 min', 'day_safety'),
      task(today.puzzle, '3 · Calculate', 'Puzzles: solve the full line before you move. Mix in blind ones.', '#/puzzles', '10 min', 'mate2'),
      task(today.endgame, '4 · Endgame', `One or two positions against perfect defence. ${egDone}/${egAll.length} mastered.`, '#/endgames', '10 min', 'pawnend'),
      task(today.book, '5 · Read', nextCh ? `Next chapter: ${nextCh.title}` : 'Re-read a chapter.', nextCh ? '#/book/' + nextCh.id : '#/book', '10 min', 'day_book', 'Read'),
      task(today.review, '6 · Play and review', 'Play a 10-minute game, then log the mistakes that decided it.', '#/games', 'after each game', 'day_review', 'Review')));

  /* what your games say: now on the Profile page, for the linked chess.com account */
  wrap.append(h('a', { class: 'card home-prof', href: '#/profile' }, h('div', null, h('b', null, 'What your own games say'),
    h('div', { class: 'small muted' }, 'Link your chess.com account on your profile to see how much clock you leave unused, how early your losses happen and which won games slipped away.')), h('span', { class: 'btn sm' }, 'Profile →')));

  /* progress */
  wrap.append(h('h2', null, 'Progress'));
  const prog = (label, a, b, href) => h('a', { class: 'tile', href }, h('div', { class: 'label' }, label), h('div', { class: 'stat', style: { margin: '6px 0 10px' } }, a, h('small', null, b != null ? ' / ' + b : '')),
    b != null ? h('div', { class: 'bar' }, h('i', { style: { width: (100 * a / Math.max(1, b)) + '%' } })) : null);
  const log = store.get('log', []);
  wrap.append(h('div', { class: 'grid g4' },
    prog('Chapters read', chapters.filter(c => read[c.id]).length, chapters.length, '#/book'),
    prog('Endgames mastered', egDone, egAll.length, '#/endgames'),
    prog('Puzzle rating', puzzleRating(), null, '#/puzzles'),
    prog('Mistakes logged', log.length, null, '#/games')));
  return null;
}
