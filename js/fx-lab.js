// fx-lab.html: a page to try the animations and sounds on. It uses the app's own board, styles, js/fx.js and js/sound.js.
import { Chess } from '../vendor/chess.js';
import { h, uciToMove, sleep } from './util.js';
import { Board } from './board.js';
import { flame } from './streak.js';
import { picture, PICTURES } from './pictures.js';
import { play, sound, SOUNDS, PACKS } from './sound.js';
import * as fx from './fx.js';
import { cine, CINE_SOUNDS } from './cine.js';
import { MATES, mateScene, clearMate } from './mate.js';

const $ = id => document.getElementById(id);
const btn = (label, onclick, cls = 'sec', more = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...more }, label);
const SILENT = { 'data-sound': 'none' };
const pick = (() => { try { return JSON.parse(localStorage.getItem('chessora.lab')) || {}; } catch { return {}; } })();
const valid = (list, v) => (list.some(x => x[0] === v) ? v : list[0][0]);
Object.assign(pick, { press: valid(fx.PRESSES, pick.press), finale: valid(fx.FINALES, pick.finale), streak: valid(fx.STREAKS, pick.streak || 'note') });
fx.initButtons(pick.press);

/* ------------------------------------------------------------------ the phone */
const PUZZLES = [   // from data/puzzles.json: [fen, moves, theme]
  ['8/1p3qbk/p1pr2rp/4p2N/2P1P3/6R1/PPP3PP/5R1K w - - 0 27', 'f1f7 d6d1 f7f1 d1f1', 'Back-rank mate'],
  ['6k1/5ppp/R3b3/1P2P3/8/1p3P2/2p2KPP/2Rr4 b - - 0 28', 'd1c1 a6a8 e6c8 a8c8', 'Mate in 2'],
  ['rnb2rk1/ppp2Bpp/1b1p4/4P3/Q2P4/2P5/PP1q2PP/5RK1 b - - 0 15', 'f8f7 a4e8 f7f8 e8f8', 'Mate in 2'],
];
const phone = $('phone'), today = (new Date().getDay() + 6) % 7;
const FROM = 11, week = Array.from({ length: 7 }, (_, i) => i < today);
const S = { n: 0, row: 0, lit: false, rating: 1024, run: 0, busy: false };   // run: goes up whenever the scene is replaced
const chip = h('span', { class: 'st' });
const drawChip = () => chip.replaceChildren(flame(S.lit), String(S.lit ? FROM + 1 : FROM));
const home = h('div', { class: 'scr' }), solve = h('div', { class: 'scr', hidden: true });
phone.append(h('div', { class: 'ph-top' }, h('img', { src: 'img/logo.png', alt: '' }), h('b', null, 'Chessora'), chip), home, solve);
let board = null, chess, moves, ply, missed, solver, over, ui;

const clear = () => { S.run++; S.busy = false; phone.querySelectorAll('.fx-sheet, .fx-note').forEach(e => e.remove()); };
function goHome() {
  clear(); drawChip(); solve.hidden = true; home.hidden = false;
  home.replaceChildren(h('div', { class: 'rate' }, h('b', null, S.rating), h('span', null, 'of 1300')), h('div', { class: 'bar' }, h('i', { style: { width: (S.rating - 800) / 5 + '%' } })),
    h('div', { class: 'week' }, [...'MTWTFSS'].map((l, i) => h('div', { class: 'wd' + (i === today ? ' today' : i > today ? ' later' : '') }, flame(i === today ? S.lit : week[i]), h('small', null, l)))),
    h('div', { class: 'next' }, picture(PICTURES.backrank, ''), h('div', null, h('h3', null, 'Puzzles'), h('p', null, 'Mate in two moves'), btn('Start', () => goPuzzle(), ''))));
}
async function goPuzzle() {
  clear(); drawChip(); home.hidden = true; solve.hidden = false;
  const run = S.run, [fen, line, theme] = PUZZLES[S.n++ % PUZZLES.length];
  chess = new Chess(fen); moves = line.split(' '); ply = 0; missed = false; over = false;
  solver = chess.turn() === 'w' ? 'b' : 'w';
  const rate = h('b', null, S.rating);
  ui = { row: h('span', { class: 'in-row' }, S.row ? [flame(true), `${S.row} in a row`] : ''), msg: h('div', { class: 'msg', role: 'status' }), rate, my: h('span', { class: 'my' }, 'Rating ', rate), next: btn('Skip', () => goPuzzle(), 'sec') };
  const spot = h('div');
  solve.replaceChildren(h('div', { class: 'pz-h' }, btn('←', goHome, 'ghost', { 'aria-label': 'Home' }), h('h3', null, theme), ui.row), spot, ui.msg, ui.my, h('div', { class: 'acts' }, btn('Solution', () => show(), 'sec'), ui.next));
  board = new Board(spot, { fen, orientation: solver === 'w' ? 'white' : 'black' });
  say('Watch the move', '');
  await sleep(700);
  if (run !== S.run) return;
  reply();
  say('Your move', `${solver === 'w' ? 'White' : 'Black'} mates in two.`);
  listen();
}
const say = (a, b) => ui.msg.replaceChildren(h('b', null, a), h('span', null, b));
const listen = () => board.enableMoves(chess, { color: solver, onMove: tried });
function reply() {
  const m = chess.move(uciToMove(moves[ply++]));
  board.clearMarks(); fx.stamp(board, null); board.setPosition(chess.fen(), { lastMove: [m.from, m.to] });
}
async function tried(m) {
  const run = S.run, ok = m.from + m.to === moves[ply] || chess.isCheckmate();
  board.disableMoves();
  if (!ok) {
    missed = true; S.row = 0; ui.row.replaceChildren();
    fx.wrong(board, m.to); say('Not that one', 'Look at every check first.');
    await sleep(800);
    if (run !== S.run) return;
    chess.undo(); board.clearMarks(); fx.stamp(board, null); board.setPosition(chess.fen()); listen();
    return;
  }
  ply++;
  if (ply >= moves.length || chess.isCheckmate()) return finish(m.to, run);
  fx.right(board, m.to); say('Right', 'Keep going.');
  await sleep(750);
  if (run !== S.run) return;
  reply(); listen();
}
async function finish(sq, run) {
  over = true; S.busy = true;
  board.mark(sq, 'good'); fx.stamp(board, sq, true);
  await sleep(720);                       // the king falls first
  if (run !== S.run) return;
  say('Solved', missed ? 'You missed it at first, so run it again.' : 'Mate, first try.'); fx.popIn(ui.msg);
  await fx.solved(board, sq, { style: pick.finale, first: !missed, host: phone });
  if (run !== S.run) return;
  const d = missed ? -6 : 8, was = S.rating; S.rating += d;
  fx.floatBy(ui.my, d); fx.countUp(ui.rate, was, S.rating);
  if (!missed) { S.row++; ui.row.replaceChildren(flame(true), `${S.row} in a row`); fx.combo(ui.row, S.row, { host: phone }); }
  ui.next.textContent = 'Next puzzle'; ui.next.classList.remove('sec');
  if (!S.lit) {
    await sleep(1000);
    if (run !== S.run) return;
    S.lit = true; drawChip();   // behind the full-screen moment, so it is right when that closes
    await streakOn(phone);
  }
  S.busy = false;
}
const streakOn = host => fx.streakLight({ to: FROM + 1, done: week, today, style: pick.streak, host });
async function show() { if (over || S.busy) return; missed = true; S.row = 0; await self(S.run, 500); }
/** Plays the right moves by itself. */
async function self(run, gap) {
  while (run === S.run && !over) {
    if (board?.moveOpts) { const u = moves[ply]; board.select(u.slice(0, 2)); play('pick'); await sleep(gap); if (run !== S.run || !board.moveOpts) continue; board.commit(u.slice(0, 2), u.slice(2, 4)); }
    await sleep(120);
  }
}
$('again').onclick = () => { S.lit = false; S.row = 0; S.n = 0; S.rating = 1024; goHome(); };
$('auto').onclick = async () => {
  S.lit = false; goHome();
  toPhone();
  const run = S.run;
  await sleep(700);
  if (run !== S.run) return;
  goPuzzle(); self(S.run, 650);
};
/** Shows only the finale: the last position of the first puzzle. */
async function finaleOnly() {
  goPuzzle(); clear(); over = true;
  const c = new Chess(PUZZLES[0][0]);
  S.n = 0; solve.querySelector('h3').textContent = PUZZLES[0][2];
  for (const u of PUZZLES[0][1].split(' ')) c.move(uciToMove(u));
  board.setOrientation('black'); board.setPosition(c.fen(), { animate: false, lastMove: ['d1', 'f1'] }); board.mark('f1', 'good');
  say('Solved', 'Mate, first try.'); ui.next.textContent = 'Next puzzle'; ui.next.classList.remove('sec');
  await sleep(150);
  fx.solved(board, 'f1', { style: pick.finale, host: phone });
}

/** On a small screen the phone is below the choices. */
const toPhone = () => { if (innerWidth <= 760) phone.scrollIntoView({ block: 'center' }); };

/* ------------------------------------------------------------------ picks */
const names = (list, v) => list.find(x => x[0] === v)[1];
function summary() {
  const t = `Button press: ${names(fx.PRESSES, pick.press)}. Puzzle solved: ${names(fx.FINALES, pick.finale)}. Streak: ${names(fx.STREAKS, pick.streak)}. Sound set: ${names(PACKS, sound.pack)}.`;
  $('sum').textContent = t;
  try { localStorage.setItem('chessora.lab', JSON.stringify(pick)); } catch { /* private mode */ }
  return t;
}
function segment(el, list, get, set) {
  const draw = () => { [...el.querySelectorAll('button')].forEach((b, i) => { const on = list[i][0] === get(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); fx.slideSeg(el); };
  el.append(...list.map(([v, label]) => h('button', { type: 'button', onclick: () => { set(v); draw(); summary(); } }, label)));
  draw();
  addEventListener('resize', draw); document.fonts?.ready.then(draw);
}
segment($('pPress'), fx.PRESSES, () => pick.press, v => { pick.press = v; fx.setPress(v); });
segment($('pFinale'), fx.FINALES, () => pick.finale, v => { pick.finale = v; toPhone(); finaleOnly(); });
segment($('pStreak'), fx.STREAKS, () => pick.streak, v => { pick.streak = v; toPhone(); goHome(); streakOn(phone).then(() => { S.lit = true; if (!home.hidden) goHome(); else drawChip(); }); S.lit = false; drawChip(); });
segment($('pPack'), PACKS, () => sound.pack, v => { sound.pack = v; play('solved', { delay: 120 }); });
const mute = $('mute'), drawMute = () => mute.setAttribute('aria-checked', String(!sound.muted));
mute.onclick = () => { if (!sound.muted) play('off'); setTimeout(() => { sound.muted = !sound.muted; drawMute(); if (!sound.muted) play('on'); }, sound.muted ? 0 : 160); };
drawMute();
$('vol').value = sound.volume;
$('vol').oninput = e => { sound.volume = Number(e.target.value); }; $('vol').onchange = () => play('right');
$('force').onclick = () => fx.forceMotion(true);
$('copy').onclick = async e => {
  const b = e.currentTarget, w = fx.working(b);
  try { await navigator.clipboard.writeText(summary()); w.done('Copied'); }
  catch { w.fail(); getSelection().selectAllChildren($('sum')); }
};

/* ------------------------------------------------------------------ the rest of the mocks */
const demo = (title, ...kids) => h('section', null, h('h3', null, title), kids);
const row = (...kids) => h('div', { class: 'row' }, kids);
{ // buttons
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'How to solve' });
  let blind = false;
  segment(seg, [[false, 'Normal'], [true, 'Blind']], () => blind, v => { blind = v; });
  const sw = h('button', { type: 'button', class: 'fx-switch', role: 'switch', 'aria-checked': 'false', 'aria-label': 'Example switch', ...SILENT, onclick: () => { const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', String(on)); play(on ? 'on' : 'off'); } });
  const wait = (label, ok) => { const b = btn(label, async () => { const w = fx.working(b); await sleep(1100); if (ok) w.done('Saved'); else w.fail(); }, ''); return b; };
  $('dButtons').append(
    demo('Main and second button', row(btn('Start', null, ''), btn('Skip', null, 'sec'))),
    demo('Small and plain', row(btn('Next', null, 'sm'), btn('Again', null, 'sec sm'), btn('All themes', null, 'ghost'))),
    demo('Waiting, then saved', row(wait('Save', true))),
    demo('Waiting, then refused', row(wait('Log in', false))),
    demo('Two choices', seg),
    demo('Switch', row(sw)));
}
{ // board: [name, position, move]
  const L = [
    ['Move', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'f1c4'],
    ['Capture', 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3', 'e5d4'],
    ['Castle', 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1'],
    ['Check', 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3', 'f1b5'],
    ['Promote', '8/4P1k1/8/8/8/6K1/8/8 w - - 0 1', 'e7e8q'],
    ['Checkmate', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'],
    ['Right answer', '4k3/ppp3pp/2n5/8/8/8/PPP2PPP/4KB2 w - - 0 1', 'f1b5', 'right'],
    ['Wrong answer', '4k3/ppp3pp/2n5/8/8/8/PPP2PPP/4KB2 w - - 0 1', 'f1a6', 'wrong'],
  ];
  const b = new Board($('dBoard'), { fen: L[0][1] });
  const free = (c) => b.enableMoves(c, { onMove() {} });
  free(new Chess(L[0][1]));
  let run = 0;
  $('dMoves').append(...L.map(([name, fen, u, kind]) => btn(name, async () => {
    const my = ++run, c = new Chess(fen);
    b.disableMoves(); b.chess = null; fx.stamp(b, null); b.clearMarks(); b.setPosition(fen, { animate: false, lastMove: null });
    await sleep(420);
    if (my !== run) return;
    const m = c.move(uciToMove(u));
    b.setPosition(c.fen(), { lastMove: [m.from, m.to] });
    if (kind === 'right') fx.right(b, m.to); else if (kind === 'wrong') fx.wrong(b, m.to);
    free(c);
  }, 'sec', SILENT)), ...fx.FINALES.map(([id, name]) => btn(`Solved: ${name.toLowerCase()}`, async () => {
    const my = ++run, c = new Chess('3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1');
    b.disableMoves(); fx.stamp(b, null); b.clearMarks(); b.setPosition(c.fen(), { animate: false, lastMove: ['d1', 'd8'] }); b.mark('d8', 'good');
    await sleep(120); if (my === run) fx.solved(b, 'd8', { style: id });
  }, '', SILENT)));
}
{ // checkmate: [name, position, move, what the app says, won]
  const L = [
    ['Queen takes', 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7', 'Checkmate — you won!', true],
    ['Smothered by a knight', '6rk/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1', 'h6f7', 'Checkmate — you won!', true],
    ['Rook on the back rank', '6k1/5ppp/8/8/8/1P6/P4PPP/3R2K1 w - - 0 1', 'd1d8', 'Checkmate — you won!', true],
    ['The bot mates you', 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8h4', 'Checkmate — you lost.', false],
  ];
  let at = 0, run = 0;
  const b = new Board($('mBoard'), { fen: L[0][1] }), say = $('mSay');
  const posBtns = L.map(([name], i) => h('button', { type: 'button', onclick: () => { at = i; draw(); reset(); } }, name));
  const draw = () => posBtns.forEach((x, i) => x.setAttribute('aria-pressed', String(i === at)));
  const reset = () => { run++; clearMate(b); say.textContent = ''; b.setPosition(L[at][1], { animate: false, lastMove: null }); };
  $('mPos').append(...posBtns); draw();
  $('mStyles').append(...MATES.map(([id, name]) => btn(name, async () => {
    reset();
    const my = run, m = new Chess(L[at][1]).move(uciToMove(L[at][2]));
    if (innerWidth <= 760) $('mBoard').scrollIntoView({ block: 'center' });
    await sleep(300);
    if (my !== run) return;
    await mateScene(b, m, { style: id, won: L[at][4] });
    if (my === run) say.textContent = L[at][3];
  }, '', SILENT)));
}
{ // progress
  let rating = 1024, n = 0, step = 0, good = 0, left = 5, timer = null, q = 0;
  const num = h('b', null, rating), box = h('span', { class: 'num' }, num);
  const rate = d => btn(d > 0 ? 'Win +8' : 'Lose −6', () => { const was = rating; rating += d; fx.countUp(num, was, rating); fx.floatBy(box, d); }, 'sec sm', SILENT);
  const runs = h('span', { class: 'runs' }, flame(true), h('span', null, '1 in a row'));
  const bar = h('div', { class: 'bar' }, h('i', { style: { width: 0 } }));
  const SQ = [['e4', 0], ['d4', 1], ['h1', 0], ['a1', 1], ['f3', 0], ['c6', 0], ['g7', 1]], quiz = h('div', { class: 'quiz' }, 'e4');
  const answer = dark => { const ok = SQ[q][1] === dark; good = ok ? good + 1 : 0; fx.flash(quiz, ok, good); if (ok) { q = (q + 1) % SQ.length; quiz.textContent = SQ[q][0]; } };
  const clock = h('span', { class: 'num', style: { display: 'inline-block' } }, '0:05');
  const fl = flame(true, 'xl');
  $('dProg').append(
    demo('Rating changes', row(box), row(rate(8), rate(-6))),
    demo('Solved in a row', row(runs), row(btn('Solve one more', () => { n++; runs.lastChild.textContent = `${n + 1} in a row`; fx.combo(runs, n + 1); }, 'sec sm', SILENT), btn('Reset', () => { n = 0; runs.lastChild.textContent = '1 in a row'; }, 'ghost'))),
    demo('Daily session', row(h('div', { style: { flex: '1' } }, bar)), row(btn('Finish a part', () => { step = step >= 4 ? 1 : step + 1; fx.fillBar(bar, step * 25); }, 'sec sm', SILENT))),
    demo('Board Vision, against the clock', quiz, row(btn('Light', () => answer(0), 'sec sm', SILENT), btn('Dark', () => answer(1), 'sec sm', SILENT))),
    demo('Last five seconds', row(clock), row(btn('Run the clock', () => { clearInterval(timer); left = 6; const t = () => { left--; clock.textContent = `0:0${left}`; clock.style.color = 'var(--red)'; fx.lastSeconds(clock, left); if (left <= 0) { clearInterval(timer); clock.style.color = ''; } }; t(); timer = setInterval(t, 1000); }, 'sec sm', SILENT))),
    demo('A streak goes out', row(fl), row(btn('Miss a day', () => { fl.classList.replace('off', 'on'); fx.streakOut(fl); }, 'sec sm', SILENT))));
}
$('dMile').append(...[3, 7, 30, 100].map(n => btn(`${n} days`, () => fx.milestone(n), '', SILENT)), ...fx.STREAKS.map(([id, name]) => btn(`Day 12: ${name.toLowerCase()}`, () => fx.streakLight({ to: 12, done: week, today, style: id }), 'sec', SILENT)));
const LABEL = { tap: 'Button', tapSoft: 'Second button', on: 'Switch on', off: 'Switch off', open: 'Open', close: 'Close', done: 'Saved', pick: 'Pick up', move: 'Move', capture: 'Capture', castle: 'Castle', check: 'Check', promote: 'Promote', topple: 'King falls', right: 'Right', wrong: 'Wrong', solved: 'Solved', solvedLate: 'Solved, not first try', ring: 'Rising note', hop: 'Knight jumps', match: 'Match', ignite: 'Flame lights', milestone: 'Streak goal', out: 'Flame goes out', count: 'Counting', tick: 'Clock', timeUp: 'Time is up', step: 'Part done', session: 'Session done', page: 'Lesson ticked off', hopDown: 'Pawn hops', arrive: 'Pawn arrives' };
let up = 0;
$('dSounds').append(...SOUNDS.map(s => btn(LABEL[s], () => play(s, { i: s === 'ring' ? up++ % 14 : 0 }), 'sec sm', SILENT)));
const MLABEL = { focus: 'Start', charge: 'Draws back', strike: 'Flies', slam: 'Blow', beat: 'Heartbeat', ring: 'Squares light up', tear: 'Tear', hash: 'The #', won: 'You won', lost: 'You lost', panel: 'Panel', lock: 'Way out shut', beam: 'Check beam', verdict: 'The bell', topple: 'King falls', caw: 'Crow', burst: 'Falls into crows', swarm: 'The flock', form: 'Behind him', slide: 'Slides apart', fall: 'Crows fly up', open: 'The hole opens', pull: 'It pulls', lift: 'Torn off', swallow: 'Swallowed', tick: 'Tick', swing: 'The blade swings', freeze: 'Time stops', bell: 'Twelve', sand: 'Sand' };
for (const [id, name] of MATES) $('dMate').append(h('h3', null, name), h('div', { class: 'keys' }, CINE_SOUNDS.filter(x => x[0] === id).map(([, n]) => btn(MLABEL[n], () => cine(id, n, { i: id === 'midnight' ? up++ % 3 : up++ % 8 }), 'sec sm', SILENT))));
goHome(); summary();
