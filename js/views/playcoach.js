// Play the Coach: a whole game against the knight at a rating you choose. It talks about the moves, stops you before a
// mistake and, when that is switched on, marks the mistakes and blunders of both sides. Moves: js/coachbot.js, labels and
// texts: js/review/.
import { h, esc, loadJSON, sleep, uciToMove } from '../util.js';
import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { getEngine } from '../engine.js';
import { store, touchToday } from '../store.js';
import * as fx from '../fx.js';
import { playMate, clearMate } from '../mate.js';
import { talkingKnight } from '../talker.js';
import { play } from '../analyze.js';
import { KINDS, BAD, VAL, classify, terminal, packLines, openingBook } from '../review/core.js';
import { facts, trouble, kindOf } from '../review/coach.js';
import { openReview } from '../review/saved.js';
import { canSpeak, voiceOn, openVoice } from '../voice.js';
import { MIN, MAX, STEP, PRESETS, clampRating, coachMove } from '../coachbot.js';

const badge = kind => h('span', { class: `rv-k k-${kind}`, role: 'img', 'aria-label': KINDS[kind].name }, KINDS[kind].mark);
const talker = o => talkingKnight({ badge, ...o });
const a_ = kind => `${kind === 'inaccuracy' ? 'an' : 'a'} ${KINDS[kind].name.toLowerCase()}`;
/** The review's texts talk about "your opponent"; here that is the one talking. */
const asMe = t => t.replace(/your opponent has/gi, 'I have').replace(/your opponent’s/gi, 'my').replace(/for your opponent/g, 'for me').replace(/your opponent/gi, 'I');

const setting = (k, dflt) => store.get('coach.' + k, dflt);
const rating = () => clampRating(setting('rating', PRESETS[1].rating));
const check = (key, dflt, label, onChange) => {
  const box = h('input', { type: 'checkbox' });
  box.checked = setting(key, dflt);
  box.addEventListener('change', () => { store.set('coach.' + key, box.checked); onChange?.(); });
  return h('label', { class: 'chk' }, box, label);
};
const MARKS = 'Mark mistakes and blunders';

/* ------------------------------------------------------------------ start page */
function start(main) {
  const knight = talker({ size: 110 });
  const value = h('output', { class: 'pc-value', for: 'pcRating' }), presets = h('div', { class: 'pc-presets' }), sides = h('div', { class: 'choice' });
  const slider = h('input', { type: 'range', id: 'pcRating', min: MIN, max: MAX, step: STEP, 'aria-label': 'Rating of the coach' });
  function draw() {
    const r = rating();
    slider.value = r; value.textContent = r;
    for (const b of presets.children) b.setAttribute('aria-pressed', String(Number(b.dataset.r) === r));
    for (const b of sides.children) b.setAttribute('aria-pressed', String(b.dataset.s === setting('side', 'w')));
  }
  const setRating = r => { store.set('coach.rating', clampRating(r)); draw(); };
  slider.addEventListener('input', () => { value.textContent = slider.value; for (const b of presets.children) b.setAttribute('aria-pressed', String(b.dataset.r === slider.value)); });
  slider.addEventListener('change', () => setRating(slider.value));
  presets.append(...PRESETS.map(p => h('button', { type: 'button', 'data-r': p.rating, onclick: () => setRating(p.rating) }, h('b', null, p.name), h('span', { class: 'pc-r' }, String(p.rating)), h('span', { class: 'small muted' }, p.text))));
  const king = c => h('img', { src: `img/pieces/${c}K.svg`, alt: '' });
  sides.append(...[['w', 'White', king('w')], ['r', 'Random', null], ['b', 'Black', king('b')]].map(([s, label, img]) => h('button', { type: 'button', 'data-s': s, onclick: () => { store.set('coach.side', s); draw(); } }, img, label)));
  main.append(h('div', { class: 'wrap pc-start' }, h('h1', null, 'Play the Coach'), h('div', { class: 'rv-hello' }, knight.el),
    h('div', { class: 'card' },
      h('h2', null, 'How strong should I play?'), presets,
      h('div', { class: 'pc-rate' }, h('label', { class: 'label', for: 'pcRating' }, 'Or choose a rating'), value), slider,
      h('h2', null, 'Your pieces'), sides,
      h('h2', null, 'Help'), h('div', { class: 'pc-help' }, check('stop', true, 'Stop me when I am about to go wrong'), check('marks', false, MARKS + ', the coach’s too')),
      h('button', { type: 'button', class: 'btn pc-go', onclick: () => { location.hash = '#/coach/play/' + Date.now(); } }, 'Play'))));
  draw();
  knight.say({ text: 'Let’s play a game. I will tell you what my moves do and help you when you get stuck.', face: 'happy' });
  return () => knight.hush();
}

/* ------------------------------------------------------------------ the game */
async function game(main) {
  const eco = openingBook(await loadJSON('data/eco.json'));
  const elo = rating(), side = setting('side', 'w'), you = side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : side, me = you === 'w' ? 'b' : 'w';
  const chess = new Chess();
  let plies = [];                    // { m, p, job }: the move, its label once known, and the work on that label
  let state = 'coach';               // whose turn: 'you' | 'coach'; 'stopped': the coach asks about your move; 'over'
  let gen = 0, dead = false;         // gen: goes up when what is being worked out no longer matters
  let hints = 0, retrying = false, opening = null, last = null, sheet = null;
  document.body.classList.add('focus');

  /* --- page --- */
  const knight = talker({ size: 84 });
  const barTop = h('div', { class: 'player-bar' }), barBot = h('div', { class: 'player-bar' }), holder = h('div', { class: 'rv-board' });
  const board = new Board(holder, { orientation: you === 'w' ? 'white' : 'black', fen: chess.fen(), wrap: false });
  board.scene = true;                // checkmate has its own animation
  const stamp = h('div', { class: 'rv-stamp' });
  board.root.append(stamp);
  const moves = h('div', { class: 'rv-moves pc-moves' }), nav = h('div', { class: 'rv-nav' });
  const voice = h('button', { type: 'button', class: 'rv-b text', onclick: () => { knight.hush(); sheet = openVoice(drawVoice); } });
  const drawVoice = () => { voice.textContent = voiceOn() ? 'Voice on' : 'Voice off'; };
  drawVoice();
  voice.hidden = !canSpeak;
  main.append(h('div', { class: 'rv-page' },
    h('div', { class: 'rv-top' }, h('a', { class: 'tr-back', href: '#/coach' }, '← Coach'), h('span', { class: 'rv-title' }, `Coach (${elo})`), voice,
      h('button', { type: 'button', class: 'rv-b text', title: 'Turn the board', 'aria-label': 'Turn the board', onclick: () => { board.flip(); drawBars(); drawMark(); } }, '⇅')),
    h('div', { class: 'rv-main' }, h('div', { class: 'rv-left pc-left' }, barTop, holder, barBot),
      h('div', { class: 'rv-panel' }, knight.el, h('div', { class: 'pc-opt' }, check('marks', false, MARKS, () => { drawMoves(); drawMark(); })), moves, nav))));

  const act = (label, fn, sec = true) => h('button', { type: 'button', class: 'btn sm' + (sec ? ' sec' : ''), onclick: fn }, label);
  function say(what, buttons = []) { last = [what, buttons]; knight.say(what); knight.actions.replaceChildren(...buttons); }
  const marks = () => setting('marks', false);
  const shown = x => (marks() && x?.p && BAD.includes(x.p.kind) ? x.p.kind : null);

  function drawBars() {
    const diff = [...chess.fen().split(' ')[0]].reduce((s, ch) => s + (VAL[ch.toLowerCase()] || 0) * (ch === ch.toUpperCase() ? 1 : -1), 0);
    const fill = (el, c) => { const d = c === 'w' ? diff : -diff; el.replaceChildren(h('img', { src: `img/pieces/${c}K.svg`, width: 20, alt: '' }), h('span', { class: 'rv-n' }, c === you ? 'You' : `Coach (${elo})`), d > 0 ? h('span', { class: 'dim' }, '+' + d) : ''); };
    const bottom = board.orientation === 'white' ? 'w' : 'b';
    fill(barBot, bottom); fill(barTop, bottom === 'w' ? 'b' : 'w');
  }
  function drawMoves() {
    moves.replaceChildren(...plies.flatMap((x, i) => {
      const k = shown(x), el = h('span', { class: 'mv' }, k ? badge(k) : h('span', { class: 'rv-k' }), x.m.san);
      return i % 2 ? [el] : [h('span', { class: 'num' }, i / 2 + 1 + '.'), el];
    }));
    moves.scrollTop = 1e6;
  }
  /** The mark on the board belongs to the last move. */
  function drawMark() {
    const x = plies.at(-1), k = shown(x);
    stamp.replaceChildren(k ? badge(k) : '');
    holder.dataset.kind = k || '';
    if (!k) return;
    const [cx, cy] = board.xy(x.m.to);
    stamp.style.left = cx * 12.5 + 12.5 + '%'; stamp.style.top = cy * 12.5 + '%';
    stamp.classList.toggle('edge', cx === 7); stamp.classList.toggle('top', cy === 0);
  }
  function drawNav() {
    const b = (label, fn, off, cls = '') => h('button', { type: 'button', class: 'rv-b ' + cls, disabled: off || null, onclick: fn }, label);
    nav.replaceChildren(...(state === 'over'
      ? [b('New game', () => { location.hash = '#/coach/play/' + Date.now(); }, false, 'main'), plies.length > 1 ? b('Review', review) : ''].filter(Boolean)
      : [b('Hint', hint, state !== 'you'), b('Take back', takeBack, !(state === 'stopped' || (state === 'you' && plies.some(x => x.m.color === you)))), b('Resign', askResign, state !== 'you')]));
  }
  function draw() { drawBars(); drawMoves(); drawMark(); drawNav(); board.setMoveColor(state === 'you' ? you : 'none'); }

  /* --- looking at positions --- */
  const seen = new Map();
  function look(fen, deep = false) {
    const key = fen + deep;
    if (!seen.has(key)) seen.set(key, Promise.resolve(terminal(fen) || getEngine().search(fen, deep ? { depth: 17, movetime: 1300, multipv: 2 } : { depth: 12, movetime: 600, multipv: 2 }).then(r => packLines(r.lines))));
    return seen.get(key);
  }
  /** Add a move to the game and start working out its label. */
  function add(m) {
    const x = { m, p: null }, prev = plies.at(-1), i = plies.length;
    plies.push(x);
    x.job = (async () => {
      await prev?.job;
      const label = async deep => { const b = await look(m.before, deep), a = await look(m.after, deep); return { b, a, ...classify({ m, b, a, prev: prev?.m, prevLost: prev?.p?.lost || 0, inBook: eco.book(m.before) && eco.book(m.after) }) }; };
      let p = await label(false);
      if ([...BAD, 'brilliant', 'great'].includes(p.kind)) p = await label(true);      // no serious word on a quick guess
      x.p = { m, i, phase: (m.after.split(' ')[0].match(/[nbrq]/gi) || []).length > 6 ? 'middlegame' : 'endgame', ...p };
    })();
    x.job.catch(() => {});
    return x;
  }

  /* --- your move --- */
  async function answerYou(m) {
    const my = ++gen, x = add(m);
    state = 'coach'; hints = 0;
    board.setArrows([]); board.clearMarks();
    draw();
    if (chess.isCheckmate()) { finish(); return; }
    knight.k.face('think'); knight.actions.replaceChildren();
    if (setting('stop', true) || marks()) {
      await x.job;
      if (dead || my !== gen) return;
      drawMoves(); drawMark();
      if (setting('stop', true) && BAD.includes(x.p.kind)) return stop(x);
    }
    coachTurn(x);
  }
  /** Your move loses something: ask before going on. What was better stays hidden until you want to know. */
  function stop(x) {
    state = 'stopped'; draw();
    const p = x.p, k = shown(x), missed = /^missed/.test(kindOf(p) || '');
    fx.play('wrong');
    const text = missed ? 'There was something much better. Look at every check and every capture before you choose.' : asMe(trouble(p, you)) || 'There is a better move here.';
    say({ title: k ? `${x.m.san} is ${a_(k)}` : `Are you sure about ${x.m.san}?`, text, kind: k, face: 'worried' },
      [act('Try again', takeBack, false), act('Show me', () => showBetter(x)), act('Play on', () => coachTurn(x))]);
  }
  function showBetter(x) {
    const p = x.p, best = play(x.m.before, p.b.pv, 1)[0], reply = p.a.pv[0], why = best && facts(best, null, p.phase === 'endgame')[0];
    board.setArrows([best && { from: best.from, to: best.to, color: 'green' }, reply && { from: reply.slice(0, 2), to: reply.slice(2, 4), color: 'red' }].filter(Boolean));
    say({ title: best ? `Better was ${best.san}` : 'A better move', text: [why, reply && `The red arrow is my answer to ${x.m.san}.`].filter(Boolean).join(' '), face: 'calm' },
      [act('Try again', takeBack, false), act('Play on', () => coachTurn(x))]);
  }

  /* --- the coach's move --- */
  async function answer(yours) {
    const my = ++gen;
    state = 'coach';
    board.setArrows([]); board.clearMarks();
    draw(); knight.actions.replaceChildren(); knight.k.face('think');
    if (chess.isGameOver()) return finish();
    const [uci] = await Promise.all([coachMove(getEngine(), chess.fen(), elo, { inBook: eco.book }), sleep(700)]);
    if (dead || my !== gen) return;
    const m = chess.move(uciToMove(uci)), x = add(m);
    board.setPosition(chess.fen(), { lastMove: [m.from, m.to] });
    if (chess.isGameOver()) { draw(); return finish(); }
    state = 'you'; draw();
    const words = [];
    const p = yours?.p, again = retrying;
    retrying = false;
    if (p?.kind === 'brilliant' || p?.kind === 'great') words.push(`<b>${p.m.san}</b> was ${p.kind === 'great' ? 'a great move' : 'brilliant'}!`);
    else if (again && p && p.lost < KINDS.inaccuracy.max) words.push('That was better.');
    else if (shown(yours) && !setting('stop', true)) words.push(`<b>${p.m.san}</b> was ${a_(p.kind)}.`);
    const happy = words.length > 0 && !shown(yours);
    words.push(facts(m, yours?.m)[0] || (chess.history().length < 3 ? '' : 'Your turn. What do you want to do here?'));
    const name = eco.book(m.after) && eco.name(m.after);
    if (name && name !== opening) { opening = name; words.push(`This is the ${esc(name.replace(/^\S+ /, ''))}.`); }
    const text = words.filter(Boolean).join(' ');
    // with marks on, wait a moment for the label, so the knight does not start talking twice
    if (marks()) await Promise.race([x.job, sleep(900)]);
    if (dead || my !== gen) return;
    const tell = () => {
      const k = shown(x);
      drawMoves(); drawMark();
      if (!k) return false;
      say({ title: `My move ${m.san} is ${a_(k)}`, text: 'I slipped. Can you find the best answer?', kind: k, face: 'worried' }, [act('Show me', () => showSlip(x))]);
      return true;
    };
    if (tell()) return;
    say({ title: `I play ${m.san}`, text, face: happy ? 'happy' : 'calm' });
    await x.job;
    if (!dead && my === gen && state === 'you' && !hints) tell();
  }
  function showSlip(x) {
    if (state !== 'you') return;
    const r = play(x.m.after, x.p.a.pv, 1)[0];
    if (r) board.setArrows([{ from: r.from, to: r.to, color: 'green' }]);
    say({ title: r ? `${r.san} is the best answer` : 'My slip', text: asMe(trouble(x.p, you)), face: 'calm' });
  }

  /* --- buttons --- */
  async function hint() {
    if (state !== 'you') return;
    const my = gen, n = ++hints, b = await look(chess.fen()), best = play(chess.fen(), b.pv, 1)[0];
    if (dead || my !== gen || state !== 'you' || !best) return;
    if (n === 1) { board.mark(best.from, 'hint'); say({ title: 'A hint', text: `Look at your ${{ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[best.piece]} on ${best.from}. Press Hint again to see the move.`, face: 'think' }); return; }
    board.setArrows([{ from: best.from, to: best.to, color: 'green' }]);
    say({ title: `I would play ${best.san}`, text: facts(best, plies.at(-1)?.m)[0] || 'It improves your position.', face: 'calm' });
  }
  function takeBack() {
    if (state !== 'stopped' && (state !== 'you' || !plies.some(x => x.m.color === you))) return;
    gen++;
    retrying = state === 'stopped';
    do { chess.undo(); plies.pop(); } while (chess.turn() !== you);
    state = 'you'; hints = 0;
    const lm = plies.at(-1)?.m;
    board.setArrows([]); board.clearMarks();
    board.sync(lm ? [lm.from, lm.to] : null);
    draw(); look(chess.fen()).catch(() => {});
    say({ title: 'Your move again', text: 'Before you move, ask what I can check, capture or attack next.', face: 'think' });
  }
  function askResign() {
    if (state !== 'you') return;
    const was = last;
    say({ title: 'Do you want to resign?', text: '', face: 'think' }, [act('Resign', () => { if (state === 'you') over('l', 'You resigned. Have a look at where it went wrong.'); }, false), act('Keep playing', () => (was ? say(...was) : say({ text: 'Your move.' })))]);
  }

  /* --- the end --- */
  function finish() {
    if (chess.isCheckmate()) {
      const won = chess.turn() !== you;
      return over(won ? 'w' : 'l', won ? 'You beat me. Well played!' : 'I got your king this time. Take a look at the game, then try again.', () => playMate(board, chess.history({ verbose: true }).at(-1), { won }));
    }
    over('d', chess.isStalemate() ? 'Stalemate: there is no legal move left, so it is a draw.' : chess.isThreefoldRepetition() ? 'The same position came up three times, so it is a draw.' : chess.isInsufficientMaterial() ? 'Nobody has enough pieces left to give mate, so it is a draw.' : 'Fifty moves without a capture or a pawn move, so it is a draw.');
  }
  let result = '*';
  async function over(res, text, scene) {
    const my = ++gen;
    state = 'over';
    result = res === 'd' ? '1/2-1/2' : (res === 'w') === (you === 'w') ? '1-0' : '0-1';
    board.setArrows([]); draw(); board.disableMoves();
    if (scene) await scene(); else fx.play(res === 'w' ? 'solved' : 'solvedLate', { delay: 250 });
    if (dead || my !== gen) return;
    if (plies.some(x => x.m.color === you)) touchToday('coach');
    say({ title: res === 'w' ? 'You won!' : res === 'l' ? 'You lost' : 'Draw', text, face: res === 'w' ? 'happy' : 'calm' });
  }
  function review() {
    const c = new Chess(), d = new Date();
    const head = { Event: 'Play the Coach', Date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, White: you === 'w' ? 'You' : 'Coach', Black: you === 'b' ? 'You' : 'Coach', Result: result, [me === 'w' ? 'WhiteElo' : 'BlackElo']: String(elo) };
    for (const [k, v] of Object.entries(head)) c.setHeader(k, v);
    for (const x of plies) c.move(x.m.san);
    openReview({ pgn: c.pgn(), me: you, result });
  }

  const fail = e => { if (dead) return; console.error(e); say({ title: 'Something went wrong', text: 'The chess engine did not answer. Reload the page to try again.', face: 'worried' }); };
  const guard = fn => (...a) => fn(...a).catch(fail), yourMove = guard(answerYou), coachTurn = guard(answer);
  board.enableMoves(chess, { color: 'none', onMove: m => { yourMove(m); } });
  if (you === 'w') { state = 'you'; draw(); look(chess.fen()).catch(fail); say({ title: 'Your move', text: 'You have the white pieces, so you start.', face: 'happy' }); }
  else { say({ title: 'I start', text: 'You have the black pieces.', face: 'happy' }); coachTurn(null); }

  return () => { dead = true; sheet?.close(); knight.hush(); clearMate(board); document.body.classList.remove('focus'); };
}

export const render = (main, args) => (args[0] === 'play' ? game(main) : start(main));
