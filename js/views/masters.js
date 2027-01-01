// Guess the move: play the winner's side of a famous game. The moves and notes are from Wikipedia (data/masters.json).
import { h, loadJSON, moveToUci } from '../util.js';
import { store, touchToday } from '../store.js';
import { Chess } from '../../vendor/chess.js';
import * as fx from '../fx.js';
import { Board } from '../board.js';
import { openReview } from '../review/saved.js';
import { guessScene } from '../scenes.js';
import { picture } from '../pictures.js';

const LEVELS = { 1: 'Short and direct', 2: 'Full attacks', 3: 'Longer battles' };
const sideName = s => (s === 'w' ? 'White' : 'Black');
const no = i => `${(i >> 1) + 1}${i % 2 ? '...' : '.'}`;
const best = id => store.get('masters.' + id, null);     // { p: share of the points in percent, t }

/** The board just before the first key moment, seen from the reader's side. */
function keyPic(g) {
  const c = new Chess();
  for (const [san] of g.moves.slice(0, g.key[0] ?? g.start)) c.move(san);
  return h('span', { class: 'ms-pic', 'aria-hidden': 'true' }, picture({ fen: c.fen(), flip: g.you === 'b' }, ''));
}

function list(main, data) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  const n = data.games.length, done = data.games.filter(g => best(g.id)).length;
  wrap.append(guessScene(n, done, done ? `${done} of ${n} games played` : `${n} famous games`),
    h('p', { class: 'muted scene-p' }, 'Take the winner’s side and find the moves yourself. After every guess you see what was played and why. Each game you finish lights a lamp on the stage.'));
  for (const [lv, title] of Object.entries(LEVELS)) {
    wrap.append(h('h2', null, title), h('div', { class: 'grid g2' }, data.games.filter(g => g.level === +lv).map(g => {
      const b = best(g.id);
      return h('a', { class: 'card ms-card', href: '#/masters/' + g.id }, keyPic(g), h('div', { class: 'ms-t' }, h('b', null, g.name), h('span', null, `${g.white} – ${g.black}, ${g.where}`), h('p', null, g.blurb),
        h('small', null, `You play ${sideName(g.you)}. ${Math.ceil(g.moves.length / 2)} moves.`, b ? h('span', { class: 'pill g' }, `Best ${b.p}%`) : null)));
    })));
  }
  wrap.append(h('p', { class: 'small muted' }, 'Moves and notes: Wikipedia, ', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/', target: '_blank', rel: 'noopener' }, 'CC BY-SA 4.0'), '. Each game links to its article.'));
}

function play(main, g) {
  const chess = new Chess(), wrap = h('div', { class: 'wrap' }), side = h('div', { class: 'board-side ms' }), panel = h('div', { class: 'panel' });
  main.append(wrap);
  wrap.append(h('div', { class: 'row solve-head' }, h('a', { class: 'btn ghost sm', href: '#/masters', 'aria-label': 'All games' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'All games')), h('h2', { style: { margin: 0 } }, g.name)), side);
  const board = new Board(side, { orientation: g.you === 'w' ? 'white' : 'black', fen: chess.fen() });
  const score = h('div', { class: 'ms-score' }), fb = h('div', { class: 'feedback info', 'aria-live': 'polite' }), notes = h('div', { class: 'ms-notes' }), controls = h('div', { class: 'controls' });
  side.append(panel);
  panel.append(score, fb, notes, controls);
  let timer = 0, dead = false, i = 0, asks, mode, log;
  const total = () => log.reduce((s, x) => s + x.pts, 0);
  const drawScore = () => score.replaceChildren(log.length ? h('b', null, `${total()} of ${2 * log.length} `) : '', h('span', null, `${log.length ? 'points · ' : ''}guess ${Math.min(log.length + 1, asks.length)} of ${asks.length}`));
  const say = (cls, ...kids) => { fb.className = 'feedback ' + cls; fb.replaceChildren(...kids); };
  /** The note Wikipedia has on move k, if any. */
  const note = k => { const [san, mark, text] = g.moves[k]; return text ? h('p', null, h('b', null, `${no(k)}${san}${mark || ''} `), text) : null; };
  const step = k => { const m = chess.move(g.moves[k][0]); board.setPosition(chess.fen(), { lastMove: [m.from, m.to] }); return m; };
  const after = (ms, fn) => { timer = setTimeout(() => { if (!dead) fn(); }, ms); };

  /** Play on until the next guess, with the notes on the way. */
  function forward() {
    if (i >= g.moves.length) return finish();
    if (asks.includes(i)) return ask();
    const n = note(i);
    step(i++);
    if (n) notes.append(n);
    after(log.length ? 700 : 260, forward);
  }
  function ask() {
    drawScore();
    if (!log.length) say('info', h('b', null, `You are ${sideName(g.you)}.`), ' Find the next move.');
    board.enableMoves(chess, { color: g.you, onMove: guess });
  }
  function guess(mv) {
    board.disableMoves();
    chess.undo();
    const uci = moveToUci(mv), san = g.moves[i][0], alt = g.alt[i]?.[uci] || 0, same = mv.san === san, pts = same ? 2 : alt;
    log.push({ i, san: mv.san, pts, same });
    if (pts) fx.right(board, mv.to); else fx.wrong(board, mv.to);
    const seen = [mv.to, pts];
    notes.replaceChildren();
    if (same) say('ok', h('b', null, san), ` is what was played. ${pts} points.`);
    else if (alt === 2) say('ok', h('b', null, mv.san), ' is even stronger than the move played, according to Stockfish. 2 points. The game went ', h('b', null, san), '.');
    else if (alt) say('ok', h('b', null, mv.san), ' is about as good. 1 point. The game went ', h('b', null, san), '.');
    else say('warn', h('b', null, mv.san), ' is not as good. The game went ', h('b', null, san), '.');
    board.setPosition(chess.fen(), { animate: false });
    drawScore();
    after(same ? 0 : 650, () => { const n = note(i); step(i++); if (n) notes.append(n); after(900, forward); });
  }
  function finish() {
    const p = Math.round((100 * total()) / Math.max(1, 2 * log.length)), old = best(g.id);
    if (!old || p > old.p) store.set('masters.' + g.id, { p, t: Date.now() });
    fx.play('session', { delay: 200 }); fx.hold(new Promise(r => setTimeout(r, 1300)));
    touchToday('masters');
    const same = log.filter(x => x.same).length;
    score.replaceChildren(h('b', null, `${total()} of ${2 * log.length}`), h('span', null, ` points, ${p}%`));
    say('ok', h('b', { class: 'big' }, `You found ${same} of ${log.length} moves`), h('p', null, old ? `Your best in this game: ${Math.max(p, old.p)}%.` : 'Play it again another day and see how many you remember.'));
    notes.append(h('h3', null, 'Your guesses'), h('ol', { class: 'ms-log' }, log.map(x => h('li', { class: x.pts ? '' : 'no' }, h('button', { type: 'button', onclick: () => show(x.i) }, h('span', null, no(x.i) + g.moves[x.i][0]), h('span', null, x.same ? 'found' : `you: ${x.san}`), h('span', null, `${x.pts}`))))));
    controls.replaceChildren(h('button', { class: 'btn', onclick: intro }, 'Play again'), h('button', { class: 'btn sec', onclick: () => { const c = new Chess(); c.setHeader('White', g.white); c.setHeader('Black', g.black); for (const m of g.moves) c.move(m[0]); openReview({ pgn: c.pgn(), me: null, result: g.you === 'w' ? '1-0' : '0-1' }); } }, 'Review the game'), h('a', { class: 'btn sec', href: '#/masters' }, 'Other games'));
  }
  /** After the game: the position after move k. */
  function show(k) {
    const c = new Chess();
    let m;
    for (let j = 0; j <= k; j++) m = c.move(g.moves[j][0]);
    board.setPosition(c.fen(), { lastMove: [m.from, m.to] });
    const n = note(k);
    say('info', n || h('b', null, no(k) + g.moves[k][0]));
  }
  function begin(m) {
    mode = m; log = []; i = 0;
    asks = mode === 'key' ? g.key : g.moves.map((_, k) => k).filter(k => k >= g.start && (k % 2 === 0) === (g.you === 'w'));
    chess.reset(); board.setPosition(chess.fen(), { lastMove: null });
    notes.replaceChildren(); controls.replaceChildren();
    drawScore();
    say('info', g.opening ? `The opening is played for you: ${g.opening}.` : 'The opening is played for you.');
    forward();
  }
  function intro() {
    clearTimeout(timer);
    chess.reset(); board.disableMoves(); board.setPosition(chess.fen(), { lastMove: null });
    const n = g.moves.map((_, k) => k).filter(k => k >= g.start && (k % 2 === 0) === (g.you === 'w')).length;
    score.replaceChildren(h('b', null, `${g.white} – ${g.black}`), h('span', null, ` ${g.where}`));
    say('info', `You play ${sideName(g.you)}, the winner. The same move as in the game gives 2 points, one that Stockfish finds about as good gives 1.`);
    notes.replaceChildren(h('p', { class: 'small muted' }, 'Moves and notes from the Wikipedia article ', h('a', { href: g.src.url, target: '_blank', rel: 'noopener' }, g.src.title), ' (CC BY-SA 4.0), notes shortened.'));
    controls.replaceChildren(h('button', { class: 'btn', onclick: () => begin('all') }, `Whole game, ${n} guesses`), g.key.length > 2 && g.key.length < n ? h('button', { class: 'btn sec', onclick: () => begin('key') }, `Key moments, ${g.key.length} guesses`) : '');
  }
  intro();
  return () => { dead = true; clearTimeout(timer); };
}

export async function render(main, args) {
  const data = await loadJSON('data/masters.json'), g = data.games.find(x => x.id === args[0]);
  if (g) return play(main, g);
  list(main, data);
  return null;
}
