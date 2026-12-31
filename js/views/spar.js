// Sparring: play a game against a Stockfish-based bot that steers into a chosen opening.
import { openReview } from '../review/saved.js';
import { Chess } from '../../vendor/chess.js';
import { h, esc, loadJSON, sleep, uciToMove, fmtClock, toast } from '../util.js';
import { store, touchToday } from '../store.js';
import * as fx from '../fx.js';
import { playMate } from '../mate.js';
import { Board } from '../board.js';
import { picCard } from '../pictures.js';
import { botMove, BOT_LEVELS, getEngine, lineScore, fmtScore } from '../engine.js';
import { loadBook, citeChip } from './book.js';
import { live } from '../me.js';
import { meetShort, meBlock } from '../meblocks.js';
import { MEET } from '../patterns.js';
import { myPuzzles } from '../finder.js';
import { motif, winPct } from './mistakes.js';

const key = fen => fen.split(' ').slice(0, 4).join(' ');

/* ------------------------------------------------------------------ your weak spots */
/** The kinds of mistake that cost most: [{ key, list, cost }], by winning chances lost in all. */
function weakSpots(list) {
  const by = {};
  for (const p of list) { const s = (by[p.motif || 'positional'] ||= { key: p.motif || 'positional', list: [], cost: 0 }); s.list.push(p); s.cost += (p.winBefore ?? 50) - (p.winAfter ?? 30); }
  return Object.values(by).sort((a, b) => b.cost - a.cost);
}
const weakLog = () => store.get('spar.weak', {});    // { [puzzle id]: { t, ok } }
/** The next position: one not played yet, then one where the mistake happened again, then the one played longest ago. */
function nextWeak(list) {
  const log = weakLog(), rank = p => { const r = log[p.id]; return !r ? 0 : r.ok ? 2 : 1; };
  const best = Math.min(...list.map(rank)), l = list.filter(p => rank(p) === best);
  return best === 0 ? l[Math.floor(Math.random() * Math.min(12, l.length))] : l.sort((a, b) => log[a.id].t - log[b.id].t)[0];
}
function weakCard(list) {
  const card = h('section', { class: 'card spar-weak' }, h('h2', null, 'Your weak spots'));
  if (!list.length) {
    card.append(h('p', { class: 'muted' }, 'Play on from positions where you went wrong in your own games. They come from My Mistakes, or from a Game Review when you save your mistakes there.'),
      h('a', { class: 'btn sec', href: '#/mistakes' }, 'Find my mistakes'));
    return card;
  }
  const log = weakLog(), done = list.filter(p => log[p.id]), ok = done.filter(p => log[p.id].ok).length;
  card.append(h('p', { class: 'muted' }, 'You start one move before a mistake from your own games and play on against the bot. Afterwards you see whether you avoided it this time.'),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/spar/weak/all' }, 'Play a position'), weakSpots(list).slice(0, 3).map(s => h('a', { class: 'btn sec', href: '#/spar/weak/' + s.key }, `${motif(s.key)[0]} (${s.list.length})`))),
    done.length ? h('p', { class: 'small muted', style: { margin: '10px 0 0' } }, `So far you avoided the mistake in ${ok} of ${done.length} position${done.length === 1 ? '' : 's'}.`) : '');
  return card;
}

function lobby(main, data, book, mine) {
  const wrap = h('div', { class: 'wrap' });
  wrap.append(h('div', { class: 'hero' }, h('h1', null, 'Sparring'),
    h('p', { class: 'muted', style: { margin: 0, maxWidth: '720px' } }, 'Pick what the opponent plays and practise meeting it. The bot follows the opening, then plays on with Stockfish at the level you choose. Turn on the blunder alarm to be stopped whenever a move drops material — the same check you should be running yourself.')));
  const level = h('select', null, BOT_LEVELS.map(l => h('option', { value: l.id }, l.name)));
  level.value = store.get('spar.level', 2);
  level.addEventListener('change', () => store.set('spar.level', Number(level.value)));
  const clock = h('select', null, h('option', { value: '0' }, 'No clock'), h('option', { value: '600' }, '10 minutes each'), h('option', { value: '900' }, '15 minutes each'));
  clock.value = store.get('spar.clock', '600');
  clock.addEventListener('change', () => store.set('spar.clock', clock.value));
  const alarm = h('input', { type: 'checkbox' });
  alarm.checked = store.get('spar.alarm', true);
  alarm.addEventListener('change', () => store.set('spar.alarm', alarm.checked));
  wrap.append(h('div', { class: 'card row', style: { marginBottom: '18px' } },
    h('div', null, h('div', { class: 'label' }, 'Opponent'), level),
    h('div', null, h('div', { class: 'label' }, 'Clock'), clock),
    h('label', { class: 'chk' }, alarm, 'Blunder alarm (asks "are you sure?" when a move loses material)')));
  wrap.append(weakCard(mine));
  for (const g of data.groups) {
    wrap.append(h('h2', null, g.title), g.blurb ? h('p', { class: 'muted', style: { marginTop: '-6px' } }, g.blurb) : '');
    const grid = h('div', { class: 'pic-grid' });
    for (const o of g.items) {
      const rec = store.get('spar.rec.' + o.id);
      const g0 = new Chess(); (o.line || []).forEach(m => g0.move(m));
      const last = g0.history({ verbose: true }).at(-1);
      grid.append(picCard({ href: '#/spar/' + o.id, title: o.name, desc: o.moves || 'Starting position',
        pic: { fen: g0.fen(), flip: o.you === 'b', arrows: last ? ['g:' + last.from + last.to] : [] },
        buttons: [h('span', { class: 'pill ' + (o.you === 'w' ? '' : 'b') }, 'You are ' + (o.you === 'w' ? 'White' : 'Black')),
          MEET[o.id] ? live(st => meetShort(st, o.id) || null, { tag: 'span', cls: 'pill o' }) : null,
          rec ? h('span', { class: 'pill g' }, `+${rec.w} =${rec.d} −${rec.l}`) : null] }));
    }
    wrap.append(grid);
  }
  main.append(wrap);
}

function game(main, data, book, o) {
  const you = o.you;
  const levelId = store.get('spar.level', 2);
  const weak = o.weak || null;                        // a position from the player's own games: { fen, playedUci, winBefore, … }
  const useAlarm = !weak && store.get('spar.alarm', true);   // the alarm would give the answer away
  const base = Number(store.get('spar.clock', '600')) * 1000;
  const chess = o.fen ? new Chess(o.fen) : new Chess();
  let avoided = null, slips = 0;                      // weak spots: the first move, and later moves that lost a lot
  let dead = false, over = false, evalBefore = null, lastStamp = Date.now();
  const time = { w: base, b: base };
  const wrap = h('div', { class: 'wrap' });
  const side = h('div', { class: 'board-side' });
  const left = h('div', { style: { flex: '1 1 380px', maxWidth: '560px' } });
  const barTop = h('div', { class: 'player-bar' }), barBot = h('div', { class: 'player-bar' });
  const clockTop = h('span', { class: 'clock' }), clockBot = h('span', { class: 'clock' });
  barTop.append(h('img', { src: `img/pieces/${you === 'w' ? 'b' : 'w'}K.svg`, width: 22, alt: '' }), 'Bot · ' + BOT_LEVELS.find(l => l.id === levelId).name.split(' — ')[0], clockTop);
  barBot.append(h('img', { src: `img/pieces/${you}K.svg`, width: 22, alt: '' }), 'You', clockBot);
  left.append(barTop);
  const board = new Board(left, { orientation: you === 'w' ? 'white' : 'black', fen: chess.fen(), wrap: false });
  board.scene = true;     // checkmate has its own animation
  left.append(barBot);
  const fb = h('div', { class: 'feedback info' });
  const movesEl = h('div', { class: 'moves' });
  const tips = h('div', { class: 'card', style: { background: 'var(--card-2)', marginTop: '12px' } });
  const panel = h('div', { class: 'panel' });
  const say = (t, c = 'info') => { fb.className = 'feedback ' + c; fb.innerHTML = t; };
  panel.append(h('div', { class: 'row' }, h('a', { class: 'btn ghost sm', href: '#/spar' }, weak ? '← Sparring' : '← Openings'), h('h2', { style: { margin: 0 } }, o.name)), fb, movesEl,
    h('div', { class: 'controls' },
      weak ? null : h('button', { class: 'btn sec sm', onclick: () => takeBack() }, '↶ Take back'),
      h('button', { class: 'btn sec sm', onclick: () => (weak ? end(null, 'You stopped here.') : resign()) }, weak ? 'Stop here' : '⚑ Resign'),
      h('button', { class: 'btn sec sm', onclick: () => { navigator.clipboard?.writeText(pgn()); toast('PGN copied'); } }, 'Copy PGN'),
      h('button', { class: 'btn sec sm', onclick: () => { location.hash = weak ? o.again() : '#/spar/' + o.id + '/' + Date.now(); } }, weak ? 'Next position' : 'New game')), tips);
  side.append(left, panel);
  wrap.append(side);
  main.append(wrap);

  if (MEET[o.id]) tips.before(meBlock('meet:' + o.id));
  if (o.tips?.length) {
    tips.append(h('div', { class: 'label', style: { marginBottom: '6px' } }, 'How to meet this'));
    const ul = h('ul', { style: { margin: 0, paddingLeft: '18px' }, class: 'small' });
    for (const t of o.tips) { const li = h('li', { html: t.html, style: { marginBottom: '6px' } }); (t.cites || []).forEach(c => li.append(citeChip(book, c))); ul.append(li); }
    tips.append(ul);
    if (o.chapter) tips.append(h('p', { class: 'small', style: { margin: '8px 0 0' } }, h('a', { href: '#/book/' + o.chapter }, 'Read the chapter →')));
  } else tips.remove();

  const pgn = () => {
    const c = o.fen ? new Chess(o.fen) : new Chess();
    c.setHeader?.('Event', 'Chessora sparring'); c.setHeader?.('White', you === 'w' ? 'You' : 'Bot'); c.setHeader?.('Black', you === 'b' ? 'You' : 'Bot');
    for (const m of chess.history()) c.move(m);
    return c.pgn();
  };
  function renderMoves() {
    movesEl.textContent = '';
    chess.history().forEach((san, i) => {
      if (i % 2 === 0) movesEl.append(h('span', { class: 'num' }, (i / 2 + 1) + '.'));
      movesEl.append(h('span', { class: 'mv' }, san), ' ');
    });
    movesEl.scrollTop = 1e6;
  }
  function drawClocks() {
    if (!base) { clockTop.textContent = clockBot.textContent = '–'; return; }
    const opp = you === 'w' ? 'b' : 'w';
    clockTop.textContent = fmtClock(time[opp]); clockBot.textContent = fmtClock(time[you]);
    clockTop.classList.toggle('on', !over && chess.turn() === opp); clockBot.classList.toggle('on', !over && chess.turn() === you);
  }
  let sec = 0;
  const tick = setInterval(() => {
    if (over || !base || chess.history().length < 2) { lastStamp = Date.now(); drawClocks(); return; }
    const now = Date.now(); time[chess.turn()] -= now - lastStamp; lastStamp = now;
    if (time[chess.turn()] <= 0) end(chess.turn() === you ? 'l' : 'w', chess.turn() === you ? 'You ran out of time.' : 'The bot ran out of time — you win.');
    const s = Math.ceil(time[you] / 1000);
    if (!over && chess.turn() === you && s !== sec) { sec = s; if (s > 0 && s <= 5) fx.lastSeconds(clockBot, s); }
    drawClocks();
  }, 200);

  /** scene: something to wait for before the result is told (the checkmate animation). */
  async function end(res, text, scene) {
    if (over) return;
    over = true;
    board.disableMoves(); drawClocks();
    if (weak) { if (scene) await scene(); report(res, text); return; }
    store.update('spar.rec.' + o.id, r => ({ w: (r?.w || 0) + (res === 'w' ? 1 : 0), d: (r?.d || 0) + (res === 'd' ? 1 : 0), l: (r?.l || 0) + (res === 'l' ? 1 : 0) }), null);
    if (scene) await scene(); else fx.play(res === 'w' ? 'solved' : 'solvedLate', { delay: 250 });
    touchToday('spar');
    say(text + ' ', res === 'w' ? 'ok' : res === 'l' ? 'no' : 'warn');
    if (chess.history().length > 1) fb.append(h('div', { style: { marginTop: '8px' } }, h('button', { class: 'btn sm', onclick: () => openReview({ pgn: pgn(), me: you, result: res === 'd' ? '1/2-1/2' : (res === 'w') === (you === 'w') ? '1-0' : '0-1' }) }, 'Review this game')));
  }
  /** Weak spots: what happened this time. res: null when the player stopped. */
  function report(res, text) {
    if (!chess.history().length) { over = false; location.hash = '#/spar'; return; }
    const verdict = avoided == null ? '' : avoided ? '<b class="big">You avoided it this time</b>' : '<b class="big">The same spot caught you again</b>';
    touchToday('spar');
    panel.querySelector('.controls').hidden = true;   // the buttons in the report replace them
    say(`${verdict}<p>${text} In your game you played <b>${weak.played}</b>; Stockfish's move was <b>${weak.best}</b>. ${slips ? `After that, ${slips} more of your moves lost a lot.` : chess.history().length > 3 ? 'After that you made no big mistakes.' : ''}</p>`, avoided === false ? 'no' : 'ok');
    fb.append(h('div', { class: 'row' }, h('a', { class: 'btn sm', href: o.again() }, 'Next position'),
      h('button', { class: 'btn sec sm', onclick: () => openReview({ pgn: pgn(), me: you, result: !res ? '*' : res === 'd' ? '1/2-1/2' : (res === 'w') === (you === 'w') ? '1-0' : '0-1' }) }, 'Review it'),
      h('a', { class: 'btn sec sm', href: '#/book/' + motif(weak.motif)[2] }, 'Read: ' + motif(weak.motif)[3])));
  }
  /** Weak spots: judge the move just played, quietly after the first one. */
  async function judge(mv) {
    const first = chess.history().length === 1, before = await evalBefore, fen = chess.fen();
    const after = chess.isCheckmate() ? null : await getEngine().search(fen, { depth: 12 });
    if (dead || over) return;
    const cap = x => Math.max(-10000, Math.min(10000, x)), wb = winPct(cap(lineScore(before.lines[0]))), wa = after ? (chess.isDraw() ? 50 : winPct(-cap(lineScore(after.lines[0])))) : 100;
    if (!first) { if (wb - wa >= 20 && wb >= 25) slips++; return; }
    avoided = mv.from + mv.to + (mv.promotion || '') !== weak.playedUci && wb - wa < 12;
    store.update('spar.weak', l => ({ ...(l || {}), [weak.id]: { t: Date.now(), ok: avoided } }), {});
    say(avoided ? `<b>${mv.san}</b> avoids the mistake. Now play the position out.` : mv.from + mv.to + (mv.promotion || '') === weak.playedUci ? `<b>${mv.san}</b> is the move you played in your game. See what the bot does with it.` : `<b>${mv.san}</b> is a different move, but it loses a lot too. See what the bot does with it.`, avoided ? 'ok' : 'warn');
  }
  function checkEnd() {
    if (chess.isCheckmate()) { end(chess.turn() === you ? 'l' : 'w', chess.turn() === you ? 'Checkmate — you lost.' : 'Checkmate — you won!', () => playMate(board, chess.history({ verbose: true }).at(-1), { won: chess.turn() !== you })); return true; }
    if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) { end('d', chess.isStalemate() ? 'Stalemate — draw.' : 'Draw.'); return true; }
    return false;
  }
  function resign() { if (!over) end('l', 'You resigned.'); }
  function takeBack() {
    if (over || chess.turn() !== you || chess.history().length < 2) return;
    chess.undo(); chess.undo();
    board.sync(null); board.setArrows([]); renderMoves();
    prepare();
    say('Move taken back.');
  }

  // Look the position over before the user moves, so the alarm can compare afterwards.
  function prepare() {
    evalBefore = useAlarm || weak ? getEngine().search(chess.fen(), { depth: weak ? 12 : 10 }) : null;
    board.setMoveColor(you);
  }

  async function botTurn() {
    if (dead || over) return;
    board.setMoveColor('none');
    const fen = chess.fen();
    const bookMove = o.book?.[key(fen)];
    const [uci] = await Promise.all([bookMove ? Promise.resolve(bookMove) : weak && chess.history().length === 1 ? getEngine().search(fen, { depth: 12 }).then(r => r.best) : botMove(fen, levelId),   // the mistake gets its real answer
       sleep(bookMove ? 500 : 350)]);
    if (dead || over || chess.fen() !== fen || !uci) return;
    let mv;
    try { mv = chess.move(uciToMove(uci)); } catch { mv = chess.move(uciToMove(await botMove(fen, levelId))); }
    board.setPosition(chess.fen(), { lastMove: [mv.from, mv.to] });
    renderMoves(); lastStamp = Date.now();
    if (checkEnd()) return;
    if (bookMove && o.notes?.[key(chess.fen())]) say(o.notes[key(chess.fen())]);
    prepare();
  }

  async function userMove(mv) {
    renderMoves(); lastStamp = Date.now();
    board.setArrows([]);
    if (weak && evalBefore) { board.setMoveColor('none'); await judge(mv); if (dead || over) return; lastStamp = Date.now(); }
    if (checkEnd()) return;
    if (useAlarm && evalBefore) {
      board.setMoveColor('none');
      const before = await evalBefore;
      const after = await getEngine().search(chess.fen(), { depth: 10 });
      if (dead) return;
      const b = lineScore(before.lines[0]), a = -lineScore(after.lines[0]);
      if (b - a >= 250 && b > -500 && before.best !== mv.from + mv.to + (mv.promotion || '')) {
        const reply = after.best ? new Chess(chess.fen()).move(uciToMove(after.best)) : null;
        const bestSan = new Chess(mv.before).move(uciToMove(before.best)).san;
        const mated = after.lines[0]?.mate != null && after.lines[0].mate > 0;
        const cost = mated ? 'allows a forced checkmate' : `drops about ${Math.round((b - a) / 100)} pawns' worth`;
        say(`<b>Blunder alarm:</b> ${mv.san} ${cost}${reply ? ` (the bot has <b>${reply.san}</b>)` : ''}. A better move was <b>${bestSan}</b>.<br>` +
          '<button class="btn sm" id="tb">Take it back and think again</button> <button class="btn sec sm" id="go">Play it anyway</button>', 'no');
        if (reply) board.setArrows([{ from: reply.from, to: reply.to, color: 'red' }]);
        store.update('spar.alarms', n => (n || 0) + 1, 0);
        fb.querySelector('#tb').onclick = () => { chess.undo(); board.sync(null); board.setArrows([]); renderMoves(); say('Run the check first: what are the opponent\'s checks, captures and threats after your move?'); prepare(); };
        fb.querySelector('#go').onclick = () => { board.setArrows([]); say('Played.'); botTurn(); };
        return;
      }
    }
    if (chess.history().length === 24 && !weak) {
      getEngine().search(chess.fen(), { depth: 12 }).then(r => { if (!dead && !over) say(`After 12 moves Stockfish rates the position ${fmtScore(r.lines[0], chess.turn())} (plus = good for White). Keep playing.`); });
    }
    botTurn();
  }

  async function intro() {
    board.enableMoves(chess, { color: 'none', onMove: userMove });
    renderMoves(); drawClocks();
    if (o.line?.length) {
      say('Setting up the opening…');
      for (const san of o.line) {
        await sleep(420);
        if (dead) return;
        const mv = chess.move(san);
        board.setPosition(chess.fen(), { lastMove: [mv.from, mv.to] });
        renderMoves();
      }
    }
    lastStamp = Date.now();
    say(o.start || 'Your move.');
    if (chess.turn() === you) prepare(); else botTurn();
  }
  intro();
  return () => { dead = true; clearInterval(tick); };
}

export async function render(main, args) {
  const [data, book] = await Promise.all([loadJSON('data/openings.json'), loadBook()]);
  if (args[0] === 'line' && args[1]) {
    const od = await loadJSON('data/opening_lines.json');
    const l = od.lines[args[1]];
    if (l) {
      const op = od.openings[l.opening];
      const o = { id: `line/${l.id}/${args[2] || op.side}`, name: `${op.name}: ${l.name}`, you: args[2] === 'b' ? 'b' : args[2] === 'w' ? 'w' : op.side,
        line: l.main.map(p => p.san), chapter: op.chapter, tips: [],
        start: 'The line is finished — now play the position out. The bot takes over from here.' };
      return game(main, data, book, o);
    }
  }
  const mine = await myPuzzles();
  if (args[0] === 'weak' && mine.length) {
    const kind = args[1] || 'all', l = kind === 'all' ? mine : mine.filter(p => (p.motif || 'positional') === kind), p = nextWeak(l.length ? l : mine);
    const g = p.game;
    return game(main, data, book, { id: 'weak', weak: p, fen: p.fen, you: p.fen.split(' ')[1], tips: [], name: 'Your weak spots', again: () => `#/spar/weak/${kind}/${Date.now()}`,
      start: `Move ${p.moveNo} of your game against ${esc(g.opp)}${g.date ? `, ${g.date}` : ''}. You went wrong here. Find a better move and play on.` });
  }
  const o = data.groups.flatMap(g => g.items).find(x => x.id === args[0]);
  if (o) return game(main, data, book, o);
  lobby(main, data, book, mine);
  return null;
}
