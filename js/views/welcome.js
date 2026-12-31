// #/welcome — what people without an account see first. One board stays on the screen the whole way down: it starts as a
// puzzle to solve, then its pieces move on to show each part of the site, with the knight from the logo talking along.
import { h } from '../util.js';
import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { mascot } from '../mascot.js';
import { flame } from '../streak.js';
import { configured, loggedIn } from '../auth.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// from data/puzzles.json (Lichess puzzle database, CC0): the position after the first move, and the solution
const PUZZLES = [
  { fen: '3r3k/ppp2Qpp/2n4N/8/3P2PK/3q4/PP5P/8 w - - 5 35', last: ['g8', 'd8'], moves: ['f7g8', 'd8g8', 'h6f7'], say: 'Your move! White gives checkmate in two.', hint: 'Give up the queen. The knight does the rest.', done: 'Checkmate, by a knight! I like you already.' },
  { fen: '2r3k1/2R1Qpp1/4p2p/8/p7/5P1P/6PK/8 w - - 4 33', from: '1q3rk1/2R1Qpp1/4p2p/8/p7/5P1P/6PK/8 b - - 3 32', first: 'f8c8', moves: ['e7f7', 'g8h8', 'f7g7'], say: 'White again, and mate in two again.', hint: 'Start with a check on f7.', done: 'Checkmate! Thousands more are waiting inside.' },
];

const FEATURES = [
  { id: 'review', title: 'See where the game was lost', text: ['Pick one of your chess.com or Lichess games. Every move gets checked, and the knight explains the ones that cost you, in plain words.', 'The mistakes that mattered become puzzles, so you meet them again until you get them right.'] },
  { id: 'openings', title: 'Know your first moves', text: ['14 openings and 87 lines, with the reason behind every move.', 'Play them from memory. A line you forget comes back sooner, one you know comes back later.'] },
  { id: 'endgames', title: 'Win the games you are winning', text: ['Practise 26 key endgames against a defender that never slips.', 'Every move is checked. Let the win go, and you see the move that kept it.'] },
  { id: 'vision', title: 'See the board in your head', text: ['Name squares, follow the knight, solve puzzles without moving a piece.', 'It gets easier to look two moves ahead when the board stays clear in your mind.'] },
];
const MORE = [
  ['wB', 'Lessons', 'From how the pieces move to when to trade them, one short step at a time.'],
  ['bN', 'Sparring', 'A bot in six strengths that plays the openings you want to practise.'],
  ['wQ', 'Guess the Move', 'Sit in the winner’s chair in 14 famous games.'],
  ['bP', 'Blunder Check', 'Is this move safe? Train the habit of looking before you move.'],
  ['wN', 'Puzzle runs', 'Three or five minutes, harder with every puzzle you solve.'],
];

const STOP = Symbol('stop');

export async function render(main) {
  if (loggedIn() || !configured()) { location.replace('#/'); return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- page
  const boardBox = h('div', { class: 'wl-board' });
  const knight = mascot({ size: 84, face: 'happy' });
  const words = h('p', { 'aria-live': 'polite' }), extra = h('div', { class: 'wl-extra' });
  const signup = (cls = '') => h('a', { class: 'btn wl-go ' + cls, href: '#/signup' }, 'Create an account');
  const hero = h('section', { class: 'wl-hero' },
    h('h1', null, 'Stop giving your pieces away.'),
    h('p', null, 'Chessora finds the mistakes in your own chess games and trains you to stop making them, a few minutes a day.'),
    h('div', { class: 'wl-cta' }, signup()));
  const scenes = FEATURES.map(f => h('section', { class: 'wl-scene', 'data-scene': f.id }, h('h2', null, f.title), f.text.map(t => h('p', null, t))));
  const page = h('div', { class: 'wl' },
    h('header', { class: 'wl-top' }, h('a', { class: 'auth-brand', href: '#/welcome' }, h('img', { src: 'img/logo.png?v=3', alt: '' }), h('span', null, 'Chess', h('b', null, 'ora'))),
      h('a', { class: 'btn sec sm', href: '#/login' }, 'Log in')),
    h('div', { class: 'wl-play' }, hero,
      h('div', { class: 'wl-side' }, h('div', { class: 'wl-stage' }, boardBox, h('div', { class: 'wl-talk' }, knight.el, h('div', { class: 'wl-bubble' }, words, extra)))),
      h('div', { class: 'wl-scenes' }, scenes)),
    h('section', { class: 'wl-more' }, h('h2', null, 'Also inside'),
      h('ul', null, MORE.map(([p, t, x]) => h('li', null, h('img', { src: `img/pieces/${p}.svg`, alt: '' }), h('div', null, h('h3', null, t), h('p', null, x)))),
        h('li', null, flame(true), h('div', null, h('h3', null, 'Your streak'), h('p', null, 'One exercise a day keeps the fire burning.'))))),
    h('section', { class: 'wl-end' }, h('h2', null, 'Your move.'), h('p', null, 'Sign up, and the knight shows you around.'), signup(), h('p', { class: 'wl-alt' }, 'Been here before? ', h('a', { href: '#/login' }, 'Log in'))),
    h('footer', { class: 'wl-foot' }, 'Puzzles from the Lichess database. Not affiliated with chess.com or Lichess.'));
  main.append(page);

  // ---------------------------------------------------------------- the board and the knight
  const board = new Board(boardBox, { fen: START, wrap: false, coords: false });
  let run = 0;   // goes up when another scene takes over: the old one stops at its next step
  const badge = h('span', { class: 'wl-badge', hidden: true });
  board.root.append(badge);
  const mark = (sq, text, kind) => { const [x, y] = board.xy(sq); badge.style.left = (x + 1) * 12.5 + '%'; badge.style.top = y * 12.5 + '%'; badge.textContent = text; badge.dataset.kind = kind; badge.dataset.edge = (y === 0 ? 't' : '') + (x === 7 ? 'r' : ''); badge.hidden = false; };
  const say = (text, face = 'happy', ...more) => { words.textContent = text; extra.replaceChildren(...more); knight.face(face); if (!calm) knight.talk(Math.min(1800, text.length * 32)); };
  const clean = () => { badge.hidden = true; board.setArrows([]); board.clearMarks(); };

  /** What a scene may do; every step throws once the scene is over. */
  function player(my) {
    const live = () => { if (my !== run) throw STOP; };
    const wait = async ms => { await new Promise(r => setTimeout(r, ms)); live(); };
    return {
      wait,
      show(fen, side = 'white', last = null) { live(); clean(); board.chess = null; board.setOrientation(side); board.setPosition(fen, { lastMove: last }); },
      async move(game, san, ms = 900) { const m = game.move(san); board.setPosition(game.fen(), { lastMove: [m.from, m.to] }); await wait(ms); return m; },
    };
  }

  const SCENES = {
    async puzzle(p, my, n = 0) {
      const z = PUZZLES[n % PUZZLES.length];
      say(z.say, 'happy');
      if (z.first) { p.show(z.from); await p.wait(700); p.show(z.fen, 'white', [z.first.slice(0, 2), z.first.slice(2)]); } else { if (n === 0) await p.wait(650); p.show(z.fen, 'white', z.last); }
      const game = new Chess(z.fen);
      let at = 0, wrong = 0;
      board.enableMoves(game, { color: 'w', onMove: async m => {
        try {
          if (m.from + m.to !== z.moves[at] && !game.isCheckmate()) {
            wrong++;
            board.setMoveColor('none'); board.mark(m.to, 'bad');
            say(wrong > 1 ? z.hint : 'Not that one. Look for a check.', 'think');
            await p.wait(750);
            game.undo(); board.clearMarks(); board.sync(null); board.setMoveColor('w');
            return;
          }
          if (game.isCheckmate()) {
            board.disableMoves(); board.mark(m.to, 'good');
            say(z.done, 'wow', signup('sm'), h('button', { class: 'btn ghost sm', type: 'button', onclick: () => play('puzzle', n + 1) }, 'One more'));
            if (!calm) { knight.el.classList.remove('wl-hop'); void knight.el.offsetWidth; knight.el.classList.add('wl-hop'); }
            return;
          }
          board.setMoveColor('none');
          say('Yes! And now?', 'happy');
          await p.wait(550);
          const r = z.moves[at + 1]; at += 2;
          game.move({ from: r.slice(0, 2), to: r.slice(2, 4) });
          board.sync([r.slice(0, 2), r.slice(2, 4)]); board.setMoveColor('w');
        } catch (e) { if (e !== STOP) throw e; }
      } });
    },
    async review(p) {
      const g = new Chess();
      for (const m of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5']) g.move(m);
      p.show(g.fen(), 'black', ['d1', 'h5']);
      say('You are Black. The queen looks at your king.', 'think'); await p.wait(2200);
      await p.move(g, 'Nf6', 350); mark('f6', '??', 'bad'); say('Knight to f6 attacks the queen, but it forgets about f7.', 'worried'); await p.wait(1500);
      board.setArrows([{ from: 'h5', to: 'f7', color: 'red' }]); await p.wait(1800);
      clean(); await p.move(g, 'Qxf7#', 400); say('Checkmate in four moves. Let us take that back.', 'worried'); await p.wait(2600);
      g.undo(); g.undo(); p.show(g.fen(), 'black', ['d1', 'h5']); await p.wait(700);
      await p.move(g, 'g6', 350); mark('g6', '✓', 'good'); say('Pawn to g6 shuts the door, and the queen has to run.', 'happy'); await p.wait(4200);
    },
    async openings(p) {
      const g = new Chess();
      p.show(START); say('Let us play the Italian Game.', 'happy'); await p.wait(1300);
      for (const [a, b, text] of [['e4', 'e5', 'A pawn in the centre, and the bishop can get out.'], ['Nf3', 'Nc6', 'The knight attacks e5. Black defends it.'], ['Bc4', 'Bc5', 'The bishop aims at f7, the weakest spot near the king.'], ['O-O', 'Nf6', 'Castle. The king is safe and the rook joins in.']]) {
        say(text, 'happy'); await p.move(g, a, 1300); await p.move(g, b, 1500);
      }
      say('Now you know the plan, not just the moves.', 'wow'); await p.wait(3500);
    },
    async endgames(p) {
      const g = new Chess('4k3/8/4K3/4P3/8/8/8/8 w - - 0 1');
      p.show(g.fen()); say('One pawn more. Can you turn it into a queen?', 'think'); await p.wait(2000);
      say('The king goes first and clears the road.', 'happy');
      await p.move(g, 'Kd6'); await p.move(g, 'Kd8'); await p.move(g, 'e6'); await p.move(g, 'Ke8'); await p.move(g, 'e7', 700);
      say('Now Black has to step aside.', 'happy'); await p.move(g, 'Kf7', 1200); await p.move(g, 'Kd7', 1000); await p.move(g, 'Kg7', 800);
      await p.move(g, 'e8=Q', 300); board.mark('e8', 'good'); say('A new queen. That is a won game.', 'wow'); await p.wait(3500);
    },
    async vision(p) {
      const only = sq => { const [f, r] = [sq.charCodeAt(0) - 97, 8 - sq[1]]; return Array.from({ length: 8 }, (_, i) => (i === r ? `${f || ''}N${7 - f || ''}` : '8')).join('/'); };
      p.show(only('b1')); board.mark('g8', 'mark');
      say('How many jumps do I need from here to the orange square?', 'think'); await p.wait(3200);
      const path = ['b1', 'c3', 'd5', 'e7', 'g8'];
      for (let i = 1; i < path.length; i++) { board.mark(path[i - 1], 'hint'); board.setPosition(only(path[i])); words.textContent = ['', 'One…', 'Two…', 'Three…', 'Four!'][i]; await p.wait(750); }
      say('Four. Did you see it before I jumped?', 'wow'); await p.wait(3500);
    },
  };

  let now = null;
  async function play(id, n) {
    const my = ++run;
    now = id;
    board.disableMoves(); board.root.classList.toggle('wl-solve', id === 'puzzle');
    page.querySelectorAll('.wl-scene').forEach(s => s.classList.toggle('on', s.dataset.scene === id));
    try {
      do await SCENES[id](player(my), my, n); while (id !== 'puzzle' && !calm && my === run);
    } catch (e) { if (e !== STOP) console.error(e); }
  }

  // ---------------------------------------------------------------- the scene follows the text next to (on a phone: below) the board
  const phone = matchMedia('(max-width: 900px)');
  function look() {
    const line = innerHeight * (phone.matches ? .86 : .6);
    let id = 'puzzle';
    for (const s of scenes) if (s.getBoundingClientRect().top < line) id = s.dataset.scene;
    if (id !== now) play(id);
  }
  let frame = 0;
  const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; look(); }); };
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });   // capture: it is <body> that scrolls
  window.addEventListener('resize', onScroll);
  look();
  return () => { run++; cancelAnimationFrame(frame); document.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll); };
}
