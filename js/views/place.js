// "Where should I start?": a few questions the first time the Book is opened. They suggest a chapter; nothing is locked.
import { h } from '../util.js';
import { store, dayKey } from '../store.js';
import { picture } from '../pictures.js';

// Each question tests one chapter. The first chapter whose question is missed is where to start.
// a: the answers, the right one first (they are shuffled); hard questions are left out for people who are new to the game.
const Q = [
  { ch: 'special-moves', fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', arrows: ['g:e1g1'], q: 'The king moves two squares and the rook jumps to his other side. What is this?', a: ['Castling', 'An illegal move', 'Promotion'] },
  { ch: 'check-mate-draw', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', q: 'Black is to move and has no legal move. How does the game end?', a: ['A draw by stalemate', 'White wins by checkmate', 'Black passes and play goes on'] },
  { ch: 'reading-moves', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', q: 'What does the move Nxe5 mean?', a: ['A knight captures on e5', 'A pawn moves to e5', 'The king captures on e5'] },
  { ch: 'first-captures', fen: '6k1/5ppp/4p3/3p4/n7/8/5PPP/3Q2K1 w - - 0 1', arrows: ['o:d1d5', 'o:d1a4'], q: 'White to move. What should the queen take?', a: ['The knight on a4', 'The pawn on d5', 'Either, it makes no difference'] },
  { ch: 'counting', fen: '6k1/5pp1/2n2n1p/4p3/8/3B1N2/5PPP/4R1K1 w - - 0 1', arrows: ['o:f3e5'], q: 'White attacks e5 with a knight and a rook. Black protects it with one knight. White takes with the knight, Black takes back, the rook takes. What has White won?', a: ['A pawn: knight for knight, and the pawn extra', 'Nothing', 'A whole knight'], hard: 1 },
  { ch: 'tactical-motifs', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: ['r:c7e8', 'r:c7a8'], q: 'One knight attacks the king and the rook at the same time. What is this called?', a: ['A fork', 'A pin', 'A skewer'], hard: 1 },
  { ch: 'king-and-pawn', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', q: 'The white king stands in front of his pawn on the sixth rank. White to move. What is the result with best play?', a: ['White wins', 'A draw', 'It depends on who moves first'], hard: 1 },
  { ch: 'opening-principles', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', q: 'Which second move fits the usual opening advice best?', a: ['2.Nf3, developing a knight with an attack on e5', '2.h3, to keep pieces off g4', '2.Qh5, to attack at once'], hard: 1 },
];
const LEVELS = [
  ['new', 'I have never played, or I am still learning the rules'],
  ['rules', 'I know the rules but I have played little'],
  ['plays', 'I play online or at a club'],
];

const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

/** Tick off the chapters before the starting point. 'known' instead of a date: a new result can take these ticks back, never the reader's own. */
export function tickKnown(book) {
  const place = store.get('book.place', null);
  if (!place?.start || place.ticked) return;
  const flat = book.parts.flatMap(p => p.chapters), read = { ...store.get('book.read', {}) };
  for (const id in read) if (read[id] === 'known') delete read[id];
  for (const c of flat.slice(0, Math.max(0, flat.findIndex(c => c.id === place.start)))) read[c.id] ||= 'known';
  store.set('book.read', read);
  store.set('book.place', { ...place, ticked: true });
}

/** Show the questions in `main`; done() is called when the reader leaves them. */
export function placement(main, book, done) {
  const flat = book.parts.flatMap(p => p.chapters);
  const at = id => flat.findIndex(c => c.id === id), chapter = id => flat[at(id)];
  const wrap = h('div', { class: 'narrow place' });
  main.append(wrap);
  let list = [], i = -1;
  const missed = [];
  const save = place => { store.set('book.place', { ...place, at: dayKey() }); };
  const skip = () => { save({ start: null }); done(); };

  function first() {
    wrap.replaceChildren(h('h1', null, 'Where should you start?'),
      h('p', { class: 'muted' }, 'A few short questions, about two minutes. You get a chapter to start from. Every chapter stays open, so you can read the earlier ones whenever you like.'),
      h('h2', null, 'How well do you know chess?'),
      h('div', { class: 'place-a' }, LEVELS.map(([id, text]) => h('button', { onclick: () => begin(id) }, text))),
      h('button', { class: 'btn ghost', onclick: skip }, 'Skip and show me all chapters'));
  }
  function begin(level) {
    if (level === 'new') { missed.push('board-and-pieces'); return result(); }
    list = Q.filter(q => level === 'plays' || !q.hard);
    next();
  }
  function next() {
    i++;
    if (i >= list.length) return result();
    const q = list[i];
    const pick = right => { if (!right) missed.push(q.ch); next(); };
    wrap.replaceChildren(h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Questions', 'aria-valuemin': 0, 'aria-valuemax': list.length, 'aria-valuenow': i }, h('i', { style: { width: (100 * i / list.length) + '%' } })),
      h('p', { class: 'small muted' }, `Question ${i + 1} of ${list.length}`),
      h('div', { class: 'place-q' }, picture({ fen: q.fen, arrows: q.arrows }, 'Chess position for this question'), h('div', null,
        h('h2', null, q.q),
        h('div', { class: 'place-a' }, shuffle(q.a.map((t, k) => [t, k === 0])).map(([t, right]) => h('button', { onclick: () => pick(right) }, t)), h('button', { class: 'dunno', onclick: () => pick(false) }, 'I am not sure')))));
    wrap.parentElement.scrollIntoView();
  }
  function result() {
    const gaps = missed.sort((a, b) => at(a) - at(b));
    // nothing missed: past the beginner part, at the first chapter most readers of this level need
    const start = gaps[0] || (list.length === Q.length ? 'why-games-are-lost' : 'first-game');
    save({ start, gaps });
    tickKnown(book);
    const c = chapter(start), more = gaps.slice(1);
    wrap.replaceChildren(h('h1', null, 'Start here'),
      h('a', { class: 'card place-start', href: '#/book/' + start }, h('b', null, c.title), h('span', { class: 'muted' }, c.summary), h('span', { class: 'btn' }, 'Read this chapter')),
      more.length ? h('div', null, h('h2', null, 'Look at these too'), h('ul', null, more.map(id => h('li', null, h('a', { href: '#/book/' + id }, chapter(id).title))))) : null,
      h('p', { class: 'muted' }, at(start) ? 'The chapters before it are ticked off for you. They stay open, so you can still read them. When a term comes up that an earlier chapter explains, you can tap it to go back there.' : 'You start at the very beginning. When a term comes up again later, you can tap it to go back to its explanation.'),
      h('button', { class: 'btn sec', onclick: done }, 'Show all chapters'));
    wrap.parentElement.scrollIntoView();
  }
  first();
}
