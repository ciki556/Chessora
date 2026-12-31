// Game Review: the knight from the logo goes through a finished game with you. Start page, report, move-by-move
// comments, "try again" on mistakes, and free analysis on the board. Logic: js/review/core.js, texts: js/review/coach.js.
import { h, loadJSON, toast, plural } from '../util.js';
import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { getEngine } from '../engine.js';
import { store, touchToday } from '../store.js';
import { playMate, clearMate } from '../mate.js';
import { mascot } from '../mascot.js';
import { accounts, linkedGames, gamesOf, gid, sideOf } from '../accounts.js';
import { gameById } from '../lichess.js';
import { play, sans } from '../analyze.js';
import { openingOf } from '../patterns.js';
import { DEEP, DEEPTIME, DEEPMAX, unsure, deepen, DEPTH, MOVETIME, KINDS, KEY, BAD, VAL, readPgn, evaluate, derive, classify, terminal, packLines, evalText, whiteWin, openingBook } from '../review/core.js';
import { comment, retryComment, summary, turningPoints, lesson, sayable, kindOf } from '../review/coach.js';
import { saved, savedGame, saveGame, openReview } from '../review/saved.js';
import { MOTIFS } from './mistakes.js';
import { canSpeak, voiceOn, speak, hush, openVoice } from '../voice.js';

const flipTurn = c => (c === 'w' ? 'b' : 'w');
const turnOf = fen => fen.split(' ')[1];
const badge = (kind, cls = '') => h('span', { class: `rv-k k-${kind} ${cls}`, 'aria-hidden': 'true' }, KINDS[kind].mark);
const pct = x => (x == null ? '–' : x.toFixed(1));

/** The knight with its speech bubble: { el, say({ title, text, face, kind, ev }), actions }. */
function talker({ size = 84 } = {}) {
  const k = mascot({ size }), head = h('div', { class: 'rv-say-h' }), body = h('div', { class: 'rv-say-t', 'aria-live': 'polite' }), actions = h('div', { class: 'rv-say-a' });
  const el = h('div', { class: 'rv-talk' }, h('div', { class: 'rv-bubble' }, head, body, actions), k.el);
  return {
    el, actions, k,
    hush() { hush(); k.talk(0); },
    say({ title = '', text = '', face = 'calm', kind = null, ev = '' }) {
      head.replaceChildren(...[kind && badge(kind), title && h('b', null, title), ev && h('span', { class: 'rv-ev' }, ev)].filter(Boolean));
      head.hidden = !title && !ev;
      body.innerHTML = text; body.scrollTop = 0;
      k.face(face);
      hush();
      const words = sayable(`${title}. ${text}`);
      if (!voiceOn()) { k.talk(Math.min(2600, 300 + words.length * 22)); return; }
      speak(words, { onStart: () => k.talk(Infinity), onEnd: () => k.talk(0) });
    },
  };
}

/* ------------------------------------------------------------------ start page */
function start(main) {
  const wrap = h('div', { class: 'wrap rv-start' });
  main.append(wrap);
  const linked = accounts(), myNames = [...linked.map(a => a.user), (store.get('user', '') || '').toLowerCase()].filter(Boolean);
  const knight = talker({ size: 120 });
  wrap.append(h('h1', null, 'Game Review'), h('div', { class: 'rv-hello' }, knight.el));
  knight.say({ text: 'Pick a game and I will go through it with you: every move gets a label, a reason, and a better idea when there was one.', face: 'happy' });

  const names = rec => { try { const c = new Chess(); c.loadPgn(rec.pgn); const x = c.getHeaders(); return `${x.White || 'White'} – ${x.Black || 'Black'}`; } catch { return 'Game'; } };
  const done = saved().filter(r => r.acc);
  const list = h('div', { class: 'list' }, h('div', { class: 'it rv-wait' }, 'Reading your games…'));
  const text = h('textarea', { rows: 5, placeholder: 'Paste a PGN or a FEN', 'aria-label': 'PGN or FEN', spellcheck: 'false' });
  const side = h('select', { 'aria-label': 'Which side did you play?' }, [['', 'Find my name'], ['w', 'I was White'], ['b', 'I was Black'], ['-', 'Someone else’s game']].map(([v, l]) => h('option', { value: v }, l)));
  const err = h('div', { class: 'auth-err', role: 'alert' });
  const open = () => {
    const t = text.value.trim();
    err.textContent = '';
    if (!t) { err.textContent = 'Paste a game first.'; return; }
    if (/^([pnbrqkPNBRQK1-8]+\/){7}[pnbrqkPNBRQK1-8]+\s+[wb]\b/.test(t)) {
      const p = t.split(/\s+/), fen = [p[0], p[1], p[2] || '-', p[3] || '-', p[4] || 0, p[5] || 1].join(' ');
      try { new Chess(fen); } catch { err.textContent = 'That FEN is not a legal position.'; return; }
      location.hash = '#/review/board/' + encodeURIComponent(fen.replace(/\//g, '|'));
      return;
    }
    let g;
    try { g = readPgn(t); } catch { err.textContent = 'I could not read that game. Copy the whole PGN, starting from the first line.'; return; }
    if (!g.moves.length) { err.textContent = 'There are no moves in that PGN.'; return; }
    const is = c => myNames.includes((g.headers[c] || '').toLowerCase());
    openReview({ pgn: t, me: side.value === '-' ? null : side.value || (is('White') ? 'w' : is('Black') ? 'b' : null) });
  };
  wrap.append(h('div', { class: 'rv-cols' },
    h('section', null, h('h2', null, linked.length ? 'Your latest games' : 'Your games'), list),
    h('section', null, h('h2', null, 'Any other game'), h('div', { class: 'card' }, text, h('div', { class: 'row', style: { marginTop: '10px' } }, side, h('button', { class: 'btn sm', onclick: open }, 'Review')), err),
      h('a', { class: 'card rv-blank', href: '#/review/board' }, h('b', null, 'Analysis board'), h('span', { class: 'small muted' }, 'Play any moves and I will comment on them.')),
      done.length ? [h('h2', null, 'Reviewed'), h('div', { class: 'list' }, done.map(r => h('a', { class: 'it', href: '#/review/' + r.id }, h('span', { class: 'rv-n' }, names(r)), h('span', { class: 'small muted' }, `${Math.round(r.acc.w)}% – ${Math.round(r.acc.b)}%`))))] : null)));

  if (!linked.length) { list.replaceChildren(h('div', { class: 'it rv-wait' }, h('span', null, h('a', { href: '#/profile' }, 'Link your chess.com or Lichess account'), ' to see your games here, or paste one.'))); return () => knight.hush(); }
  linkedGames({ max: 15, limit: 60 }).then(games => {
    if (!games.length) { list.replaceChildren(h('div', { class: 'it rv-wait' }, 'No games found.')); return; }
    list.replaceChildren(...games.map(g => {
      const white = sideOf(g, g.acct.user) === 'w', my = white ? g.white : g.black, opp = white ? g.black : g.white;
      const res = my.result === 'win' ? ['g', 'Won'] : opp.result === 'win' ? ['r', 'Lost'] : ['o', 'Draw'], old = savedGame(g.url.split('/').pop());
      return h('button', { class: 'it', type: 'button', onclick: () => openReview({ pgn: g.pgn, url: g.url, me: white ? 'w' : 'b' }) },
        h('img', { src: `img/pieces/${white ? 'w' : 'b'}K.svg`, alt: white ? 'White' : 'Black', width: 22 }), h('span', { class: `pill ${res[0]}` }, res[1]),
        h('span', { class: 'rv-n' }, `${opp.username} (${opp.rating ?? '?'})`), h('span', { class: 'small muted' }, old?.acc ? `${Math.round(old.acc[white ? 'w' : 'b'])}%` : `${g.time_class}, ${new Date(g.end_time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`));
    }));
  }).catch(e => list.replaceChildren(h('div', { class: 'it rv-wait' }, /chess\.com|Lichess/.test(e.message) ? e.message : 'Could not reach the chess sites. You can still paste a game.')));
  return () => knight.hush();
}

/* ------------------------------------------------------------------ evaluation graph */
function graph(r, G, onPick) {
  const n = r.wins.length, x = i => (100 * i) / Math.max(1, n - 1), box = h('div', { class: 'rv-graph', role: 'img', 'aria-label': 'White’s winning chance after every move. The same numbers are in the move list.' });
  box.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 100${r.wins.map((w, i) => `L${x(i).toFixed(2)} ${(100 - w).toFixed(1)}`).join('')}L100 100Z"/><line x1="0" x2="100" y1="50" y2="50" vector-effect="non-scaling-stroke"/></svg>`;
  const cur = h('i', { class: 'rv-cur' }), tip = h('div', { class: 'rv-tip', hidden: true });
  box.append(...r.keys.map(i => h('span', { class: `rv-dot k-${r.plies[i].kind}`, style: { left: x(i + 1) + '%', top: 100 - r.wins[i + 1] + '%' } })), cur, tip);
  const at = e => { const b = box.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width) * (n - 1)))); };
  box.addEventListener('pointermove', e => {
    const i = at(e), p = r.plies[i - 1];
    tip.hidden = false;
    tip.style.left = Math.max(16, Math.min(84, x(i))) + '%';
    tip.replaceChildren(h('b', null, evalText(p ? p.a : r.plies[0].b, turnOf(G.fens[i]))), p ? ` ${moveNo(p.m)} ${p.m.san}` : ' Start');
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
  box.addEventListener('click', e => onPick(at(e)));
  return { el: box, move(i) { cur.style.left = x(i) + '%'; } };
}
const moveNo = m => m.before.split(' ')[5] + (m.color === 'w' ? '.' : '…');

/* ------------------------------------------------------------------ the review itself */
async function findGame(id) {
  const list = accounts(), cc = list.find(a => a.site === 'chesscom');
  let g = null, seen = 0;
  if (/^\d+$/.test(id)) { if (cc) [g] = await gamesOf(cc, { max: 1, want: x => gid(x) === id, stop: () => ++seen > 300 }); }
  else if (/^[A-Za-z0-9]{8}$/.test(id)) g = await gameById(id);
  const mine = g && list.find(a => [g.white, g.black].some(p => p.username.toLowerCase() === a.user));
  return g ? { id, pgn: g.pgn, url: g.url, me: mine ? sideOf(g, mine.user) : null, result: null, evs: null, acc: null, at: Date.now() } : null;
}

async function game(main, id, fen) {
  const free = id === 'board';                     // the analysis board: no game, only a position
  const eco = openingBook(await loadJSON('data/eco.json'));
  let rec = free ? null : savedGame(id) || await findGame(id).catch(() => null);
  if (!free && !rec) {
    main.append(h('div', { class: 'wrap' }, h('div', { class: 'card' }, h('h2', { style: { marginTop: 0 } }, 'I do not have that game'), h('p', { class: 'muted' }, 'Reviews are kept in the browser where they were made.'), h('a', { class: 'btn sm', href: '#/review' }, 'Choose a game'))));
    return null;
  }
  const G = free ? { moves: [], fens: [fen || new Chess().fen()], headers: {}, clk: [] } : readPgn(rec.pgn);
  const me = rec?.me || null, last = G.fens.length - 1;
  const result = rec?.result || G.headers.Result || '*';
  let r = null, evs = [], dead = false;
  let ply = 0;                                      // the position on the board: 0 = before the first move
  let va = null;                                    // moves that were not played: { base, moves: [{ m, p }], i, kind: 'own' | 'best' }
  let retry = null;                                 // index of the move the reader is trying to improve
  let mode = free ? 'moves' : 'load';
  document.body.classList.add('focus');

  /* --- page --- */
  const knight = talker({ size: 84 });
  const barTop = h('div', { class: 'player-bar' }), barBot = h('div', { class: 'player-bar' });
  const evalBar = h('div', { class: 'tr-eval' }, h('i'), h('span'));
  const holder = h('div', { class: 'rv-board' });
  const board = new Board(holder, { orientation: me === 'b' ? 'black' : 'white', fen: G.fens[0], wrap: false });
  const stamp = h('div', { class: 'rv-stamp' });
  board.root.append(stamp);
  const body = h('div', { class: 'rv-body' }), linesBox = h('div', { class: 'rv-lines', hidden: true });
  const btn = (label, title, fn, cls = '') => h('button', { type: 'button', class: 'rv-b ' + cls, title, 'aria-label': title, onclick: fn }, label);
  const linesBtn = btn('Engine', 'Show the engine’s best lines', () => { store.set('review.lines', !store.get('review.lines', false)); live(); });
  const nav = h('div', { class: 'rv-nav' }, btn('⏮', 'First position', () => go(0)), btn('◀', 'Back one move', back), btn('▶', 'Forward one move', forward, 'main'), btn('⏭', 'Last position', () => go(last)), linesBtn);
  let sheet = null;
  const voice = btn('', 'Voice', () => { knight.hush(); sheet = openVoice(drawVoice); }, 'text');
  const drawVoice = () => { voice.textContent = voiceOn() ? 'Voice on' : 'Voice off'; voice.title = 'Choose the voice that reads the comments'; voice.setAttribute('aria-label', voice.textContent + '. Choose a voice'); };
  drawVoice();
  if (!canSpeak) voice.hidden = true;
  const H = G.headers, title = free ? 'Analysis board' : `${H.White || 'White'} – ${H.Black || 'Black'}${result !== '*' ? `, ${result.replace('1/2-1/2', '½–½').replace('-', '–')}` : ''}`;
  main.append(h('div', { class: 'rv-page' },
    h('div', { class: 'rv-top' }, h('a', { class: 'tr-back', href: '#/review' }, '← Games'), h('span', { class: 'rv-title' }, title), voice, btn('⇅', 'Turn the board', () => { board.flip(); drawBars(); placeStamp(); drawEval(); }, 'text')),
    h('div', { class: 'rv-main' }, h('div', { class: 'rv-left' }, barTop, h('div', { class: 'rv-boardrow' }, evalBar, holder), barBot), h('div', { class: 'rv-panel' }, knight.el, linesBox, body, nav))));

  /* --- where we are --- */
  const vm = () => (va && va.i > 0 ? va.moves[va.i - 1] : null);       // the variation move on the board
  const fenNow = () => vm()?.m.after || G.fens[va ? va.base : ply];
  const moveNow = () => vm()?.m || (va ? G.moves[va.base - 1] : G.moves[ply - 1]) || null;
  const evNow = () => (vm() ? vm().p?.a : evs[va ? va.base : ply]) || null;

  function drawBars() {
    const f = fenNow().split(' ')[0], diff = [...f].reduce((s, ch) => s + (VAL[ch.toLowerCase()] || 0) * (ch === ch.toUpperCase() ? 1 : -1), 0);
    const at = va ? va.base : ply;
    const fill = (el, c) => {
      const name = free ? (c === 'w' ? 'White' : 'Black') : H[c === 'w' ? 'White' : 'Black'] || (c === 'w' ? 'White' : 'Black'), elo = H[c === 'w' ? 'WhiteElo' : 'BlackElo'], d = c === 'w' ? diff : -diff;
      let k = at - 1; while (k >= 0 && G.moves[k].color !== c) k--;
      const t = G.clk[k];
      el.replaceChildren(h('img', { src: `img/pieces/${c}K.svg`, width: 20, alt: '' }), h('span', { class: 'rv-n' }, name + (elo && elo !== '?' ? ` (${elo})` : '')), d > 0 ? h('span', { class: 'dim' }, '+' + d) : '',
        t != null ? h('span', { class: 'clock' }, `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`) : '');
    };
    const bottom = board.orientation === 'white' ? 'w' : 'b';
    fill(barBot, bottom); fill(barTop, flipTurn(bottom));
  }
  function drawEval() {
    const e = evNow(), t = turnOf(fenNow());
    evalBar.classList.toggle('flip', board.orientation === 'black');
    if (!e) return;                                                     // keep the last value while the engine thinks
    evalBar.querySelector('i').style.height = whiteWin(e, t) + '%';
    evalBar.querySelector('span').textContent = evalText(e, t).replace(/^[+−]/, '');
    evalBar.title = `Stockfish: ${evalText(e, t)} (+ is good for White)`;
  }
  let stampAt = null;
  function placeStamp() { if (stampAt) { const [x, y] = board.xy(stampAt); stamp.style.left = x * 12.5 + 12.5 + '%'; stamp.style.top = y * 12.5 + '%'; stamp.classList.toggle('edge', x === 7); stamp.classList.toggle('top', y === 0); } }
  function mark(kind, sq) {
    stampAt = kind ? sq : null;
    stamp.replaceChildren(kind ? badge(kind) : '');
    holder.dataset.kind = kind || '';
    placeStamp();
  }

  let mated = null;                                  // the checkmate on the board, so it plays once on arrival
  /** Put the current position on the board and let the knight comment on it. */
  function show({ quiet = false } = {}) {
    const m = moveNow(), f = fenNow();
    board.setArrows([]); board.clearMarks();
    const chess = new Chess(f), mate = mode === 'moves' && m?.san.endsWith('#') ? f : null;
    if (mated !== mate) clearMate(board);
    board.chess = chess;
    board.setPosition(f, { lastMove: m ? [m.from, m.to] : null });
    if (mode === 'moves') board.enableMoves(chess, { color: 'both', onMove: userMove }); else board.disableMoves();
    const p = vm() ? vm().p : va ? null : r?.plies[ply - 1];
    mark(retry != null && !vm() ? null : p?.kind, m?.to);
    drawArrows(p);
    drawBars(); drawEval(); markList();
    if (mate && mated !== mate) playMate(board, m, { won: me ? m.color === me : undefined });
    mated = mate;
    if (!quiet) talk();
    live();
  }

  /** After a bad move: red is the answer that punishes it, green the move that was better. */
  function drawArrows(p) {
    if (mode !== 'moves' || !p || retry != null || (va && va.kind !== 'own') || !(BAD.includes(p.kind) || p.kind === 'inaccuracy')) return;
    const to = (u, color) => u && { from: u.slice(0, 2), to: u.slice(2, 4), color };
    board.setArrows([to(p.b.pv[0], 'green'), p.kind !== 'inaccuracy' && to(p.a.pv[0], 'red')].filter(Boolean));
  }

  function talk() {
    if (mode === 'report') return report();
    if (mode !== 'moves') return;
    const act = (label, fn, sec = true) => h('button', { type: 'button', class: 'btn sm' + (sec ? ' sec' : ''), onclick: fn }, label);
    const nextKey = r?.keys.find(i => i >= (retry ?? (va ? va.base : ply)) + (retry != null ? 1 : 0)), toKey = () => act([h('span', { class: 'wide' }, 'Next key moment'), h('span', { class: 'slim' }, 'Next key')], () => go(nextKey + 1), false);
    const evOf = p => evalText(p.a, turnOf(p.m.after));
    const A = [];
    const v = vm();
    if (v && !v.p) knight.say({ title: v.m.san, text: 'Let me think…', face: 'think' });
    else if (v) {
      const c = retry != null && va.i === 1 && va.kind === 'own' ? retryComment(v.p, me) : comment(v.p, { me, prev: va.i > 1 ? va.moves[va.i - 2].m : G.moves[va.base - 1] });
      knight.say({ ...c, kind: v.p.kind, ev: evOf(v.p) });
      if (retry != null && va.kind === 'own' && !c.ok) A.push(act('Try again', () => tryAgain(retry), false), act('Show best', () => showBest(retry)));
      else if (retry != null && nextKey != null) A.push(toKey());
      if (!free && !(retry != null && !c.ok)) A.push(act('Back to the game', () => go(retry != null ? retry + 1 : va.base)));
    } else if (retry != null) {
      const x = r.plies[retry];
      knight.say({ title: `Find something better than ${x.m.san}`, text: `${x.m.color === 'w' ? 'White' : 'Black'} to move. Play your idea on the board.`, face: 'think' });
      A.push(act('Hint', () => board.mark(x.b.pv[0].slice(0, 2), 'hint')), act('Show best', () => showBest(retry)));
    } else if (free) knight.say({ text: va ? 'Back at the start position. Play a move.' : 'Play any move, for either side, and I will tell you what I think.', face: 'calm' });
    else if (!ply) { knight.say({ text: 'Here we go. Step through the game with the arrows, or jump to the key moments.', face: 'happy' }); if (nextKey != null) A.push(toKey()); }
    else {
      const x = r.plies[ply - 1], was = G.fens.slice(0, ply).map(f => eco.name(f)).filter(Boolean).at(-1), now = x.kind === 'book' ? eco.name(x.m.after) : null;
      knight.say({ ...comment(x, { me, prev: G.moves[ply - 2], opening: now !== was ? now : null }), kind: x.kind, ev: evOf(x) });
      if ((BAD.includes(x.kind) || x.kind === 'inaccuracy') && x.b.pv[0]) { A.push(act('Retry', () => tryAgain(ply - 1)), act('Best', () => showBest(ply - 1))); if (x.a.pv.length > 1) A.push(act('Why?', () => showWhy(ply))); }
      if (nextKey != null) A.push(toKey()); else if (ply === last) A.push(act('Back to the report', () => { mode = 'report'; drawBody(); show(); }));
    }
    knight.actions.replaceChildren(...A);
  }

  /* --- moving around --- */
  /** Bring the board back when the reader has scrolled past it (the body scrolls here, not the window). */
  function toBoard() { if (holder.getBoundingClientRect().top < 0) main.querySelector('.rv-top').scrollIntoView(); }
  function go(n) { va = null; retry = null; ply = Math.max(0, Math.min(last, n)); if (mode === 'report') { mode = 'moves'; drawBody(); } show(); }
  function back() { if (va) { if (va.i > 0) { va.i--; if (!va.i && !free && retry == null) va = null; show(); } return; } go(retry ?? ply - 1); }
  function forward() { if (va) { if (va.i < va.moves.length) { va.i++; judge(); show(); } return; } if (ply < last) go(ply + 1); }
  function tryAgain(i) { retry = i; va = null; ply = i; show(); }
  function showBest(i) {
    ply = i;
    va = { base: i, i: 1, kind: 'best', moves: play(G.fens[i], r.plies[i].b.pv, 6).map(m => ({ m, p: null })) };
    retry = null; judge(); show();
  }
  /** Play out what happens after the move on the board. */
  function showWhy(i) {
    ply = i;
    va = { base: i, i: 1, kind: 'why', moves: play(G.fens[i], evs[i].pv, 6).map(m => ({ m, p: null })) };
    retry = null; judge(); show();
  }
  function userMove(m) {
    if (!va && retry == null && m.lan === G.moves[ply]?.lan) { go(ply + 1); return; }   // the move that was played anyway
    if (va && va.i < va.moves.length && va.moves[va.i].m.lan === m.lan) { forward(); return; }
    if (!va) va = { base: ply, i: 0, moves: [], kind: 'own' };
    va.moves = [...va.moves.slice(0, va.i), { m, p: null }];
    va.i++;
    judge(); show();
  }
  const search = f => getEngine().search(f, { depth: DEPTH, movetime: MOVETIME, multipv: 2 }).then(x => x.lines);
  const ask = async f => terminal(f) || packLines(await search(f));
  /** Label the variation up to the move on the board, then comment on it. */
  async function judge() {
    const line = va, upto = va.i;
    if (living) getEngine().stop();
    for (let k = 0; k < upto; k++) {
      const x = line.moves[k];
      if (x.p) continue;
      const before = k ? line.moves[k - 1].p.a : (evs[line.base] ||= await ask(G.fens[line.base])), a = await ask(x.m.after);
      if (dead || va !== line || line.moves[k] !== x) return;
      const prev = k ? line.moves[k - 1] : { m: G.moves[line.base - 1], p: r?.plies[line.base - 1] };
      x.p ||= { m: x.m, i: line.base + k, phase: x.m.after.replace(/ .*/, '').match(/[nbrq]/gi)?.length > 6 ? 'middlegame' : 'endgame', b: before, a, ...classify({ m: x.m, b: before, a, prev: prev.m, prevLost: prev.p?.lost || 0, inBook: eco.book(x.m.before) && eco.book(x.m.after) }) };
    }
    if (dead || va !== line || line.i !== upto) return;
    mark(line.moves[upto - 1].p.kind, line.moves[upto - 1].m.to);
    drawArrows(line.moves[upto - 1].p);
    drawEval(); markList(); talk();
  }

  /* --- engine lines --- */
  let liveNo = 0, living = false, liveWait = Promise.resolve();
  async function live() {
    const my = ++liveNo, on = store.get('review.lines', false) && mode === 'moves', f = fenNow();
    linesBox.hidden = !on;
    linesBtn.classList.toggle('on', on); linesBtn.setAttribute('aria-pressed', String(on));
    if (living) getEngine().stop();
    if (!on) return;
    if (new Chess(f).isGameOver()) { linesBox.replaceChildren(h('div', { class: 'rv-line dim' }, 'The game is over here.')); return; }
    linesBox.classList.add('old');
    await Promise.all([liveWait, new Promise(res => setTimeout(res, 180))]);
    if (dead || my !== liveNo) return;
    let drawn = 0;
    const draw = (lines, end) => {
      if (dead || my !== liveNo || (!end && performance.now() - drawn < 200)) return;
      drawn = performance.now();
      linesBox.classList.remove('old');
      linesBox.replaceChildren(...lines.map(l => {
        const ms = play(f, l.pv, 8);
        return h('button', { type: 'button', class: 'rv-line', title: 'Play this move', onclick: () => { if (fenNow() === f && ms[0]) userMove(ms[0]); } }, h('b', null, evalText(l, turnOf(f))), ' ', ms.map((m, i) => (i === 0 || m.color === 'w' ? moveNo(m) + ' ' : '') + m.san).join(' '));
      }), h('div', { class: 'rv-depth' }, `Stockfish, depth ${lines[0]?.depth || 0}`));
    };
    living = true;
    liveWait = getEngine().search(f, { depth: 20, movetime: 5000, multipv: 3, onInfo: l => draw(l) }).then(x => { if (x.lines.length) draw(x.lines, true); }, () => {}).finally(() => { living = false; });
  }

  /* --- panel --- */
  let gr = null, cells = [];
  const phaseNames = [['opening', 'Opening'], ['middlegame', 'Middlegame'], ['endgame', 'Endgame']];
  function report() {
    const s = summary(r, { me, result }), motif = me && MOTIFS[lesson(r, me)?.motif];
    knight.say(s);
    knight.actions.replaceChildren(h('button', { type: 'button', class: 'btn', onclick: () => { touchToday('review'); if (rec.url) store.update('reviewed', x => ({ ...(x || {}), [rec.url]: 1 }), {}); go(0); } }, 'Start review'),
      motif ? h('a', { class: 'btn sec', href: '#/book/' + motif[2], title: `Most of what you lost here: ${motif[0].toLowerCase()}` }, `Read: ${motif[3]}`) : '');
  }
  /** The reader's serious mistakes in this game as puzzles, in the shape the finder makes (js/analyze.js). */
  function myPuzzles() {
    const my = me === 'w' ? 'White' : 'Black', opp = me === 'w' ? 'Black' : 'White', day = (H.UTCDate || H.Date || '').replace(/\./g, '-');
    return r.plies.filter(p => p.m.color === me && BAD.includes(p.kind) && p.b.pv[0] && p.b.pv[0] !== p.uci).map(p => ({
      id: `${rec.id}:${G.moves.slice(0, p.i).filter(m => m.color === me).length}`, fen: p.m.before, moveNo: Number(p.m.before.split(' ')[5]),
      best: sans(p.m.before, p.b.pv, 1), bestUci: p.b.pv[0], played: p.m.san, playedUci: p.uci, line: sans(p.m.before, p.b.pv, 6), punish: sans(p.m.after, p.a.pv, 4),
      winBefore: +p.wb.toFixed(1), winAfter: +p.wa.toFixed(1), spent: p.time ? +p.time.spent.toFixed(1) : null, motif: kindOf(p) || 'positional', opening: openingOf(G.moves.slice(0, 10).map(m => m.san)),
      t: Math.floor(Date.now() / 1000),
      game: { url: rec.url, opp: H[opp] || 'your opponent', oppRating: Number(H[opp + 'Elo']) || null, color: me, date: /^\d{4}-\d\d-\d\d$/.test(day) ? day : new Date(rec.at).toLocaleDateString('sv'), tc: null,
        res: result === '1/2-1/2' ? 'D' : result === '*' ? null : (result === '1-0') === (my === 'White') ? 'W' : 'L' },
    }));
  }
  function trainThese() {
    const list = myPuzzles(), box = h('div', { class: 'row', style: { marginTop: '10px' } });
    if (!list.length) return h('a', { href: '#/mistakes' }, 'Train on your own mistakes');
    const go = '#/mistakes/train/game/' + rec.id;
    const has = () => { const ids = new Set(store.get('my.saved', []).map(p => p.id)); return list.every(p => ids.has(p.id)); };
    const draw = () => box.replaceChildren(...(has() ? [h('a', { class: 'btn sm', href: go }, 'Train them now'), h('span', { class: 'small muted' }, 'Saved in My Mistakes.')]
      : [h('button', { type: 'button', class: 'btn sm', onclick: () => {
        const ids = new Set(list.map(p => p.id));
        store.update('my.saved', a => [...(a || []).filter(p => !ids.has(p.id)), ...list].slice(-300), []);
        touchToday('review'); draw(); box.querySelector('a').focus();
      } }, list.length === 1 ? 'Save this mistake as a puzzle' : `Save these ${list.length} mistakes as puzzles`)]));
    draw();
    return box;
  }
  function drawBody() {
    body.replaceChildren(); cells = []; gr = null;
    nav.hidden = mode === 'load';
    if (mode === 'load') return;
    if (r) { gr = graph(r, G, go); body.append(gr.el); }
    if (mode === 'report') {
      const cols = me === 'b' ? ['b', 'w'] : ['w', 'b'], nm = c => (me ? (c === me ? 'You' : 'Opponent') : H[c === 'w' ? 'White' : 'Black'] || (c === 'w' ? 'White' : 'Black'));
      const row = (label, f, cls = '') => h('tr', { class: cls }, h('th', { scope: 'row' }, label), cols.map(c => h('td', null, f(c))));
      const turns = turningPoints(r, me), L = me && lesson(r, me);
      if (turns.length) body.append(h('section', { class: 'rv-card' }, h('h3', null, 'Turning points'), turns.map(t => h('button', { type: 'button', class: 'rv-turn', onclick: () => { go(t.i + 1); toBoard(); } },
        badge(t.kind), h('b', null, `${moveNo(t.m)} ${t.m.san}`), h('span', { class: 'muted rv-n' }, me ? (t.m.color === me ? 'You' : 'Opponent') : t.m.color === 'w' ? 'White' : 'Black'), h('span', { class: 'rv-swing' }, `${t.from}% → ${t.to}%`))),
        h('p', { class: 'small dim' }, me ? 'Your winning chance before and after the move.' : 'Winning chance of the player who moved.')));
      if (L && MOTIFS[L.motif]) body.append(h('section', { class: 'rv-card' }, h('h3', null, 'Work on this'),
        h('p', null, h('b', null, MOTIFS[L.motif][0]), `${L.of === 1 ? ', in your one serious mistake' : `, in ${L.n} of your ${L.of} serious mistakes`}. ${MOTIFS[L.motif][1]}`),
        L.fast ? h('p', null, `${L.of === 1 ? 'You played it' : `You played ${L.fast} of the ${L.of}`} in ${L.fastSecs} seconds or less with plenty of time left. Slow down when something can be taken.`) : null,
        trainThese()));
      body.append(h('table', { class: 'rv-table' }, h('thead', null, h('tr', null, h('td'), cols.map(c => h('th', { scope: 'col' }, h('span', { class: 'rv-n' }, nm(c)))))),
        h('tbody', null, row('Accuracy', c => h('span', { class: 'rv-acc' }, pct(r[c].acc)), 'big'),
          Object.keys(KINDS).filter(k => k !== 'forced').map(k => row([badge(k), KINDS[k].name], c => r[c].count[k] || 0, (r.w.count[k] || r.b.count[k]) ? '' : 'none')),
          phaseNames.filter(([k]) => r.w.phases[k] != null || r.b.phases[k] != null).map(([k, l], i) => row(l, c => (r[c].phases[k] == null ? '–' : Math.round(r[c].phases[k]) + '%'), i ? '' : 'sep')))),
        h('p', { class: 'small dim' }, 'Accuracy uses the formula Lichess publishes, so it differs a little from the number chess.com shows.'));
      return;
    }
    body.append(h('div', { class: 'rv-moves' }));
    drawMoves();
  }
  function drawMoves() {
    const box = body.querySelector('.rv-moves');
    if (!box) return;
    box.replaceChildren(); cells = [];
    G.moves.forEach((m, i) => {
      if (m.color === 'w' || !i) { box.append(h('span', { class: 'num' }, m.before.split(' ')[5] + '.')); if (m.color === 'b') box.append(h('span')); }
      const k = r?.plies[i].kind, show = k && (KEY.includes(k) || k === 'inaccuracy' || k === 'best');
      const b = h('button', { type: 'button', class: 'mv', onclick: () => { go(i + 1); toBoard(); }, 'aria-label': `${m.san}${k ? ', ' + KINDS[k].name.toLowerCase() : ''}` }, show ? badge(k) : h('span', { class: 'rv-k' }), m.san);
      box.append(b); cells.push(b);
    });
  }
  /** Highlight the current move, and list the moves of a variation under the game move they start from. */
  function markList() {
    gr?.move(va ? va.base : ply);
    const box = body.querySelector('.rv-moves');
    if (!box) return;
    box.querySelector('.rv-va')?.remove();
    const at = va ? va.base : ply;
    cells.forEach((c, i) => c.classList.toggle('on', !va && i === at - 1));
    let el = cells[at - 1];
    if (va?.moves.length) {
      el = h('div', { class: 'rv-va' }, h('span', { class: 'dim' }, va.kind === 'best' ? 'Best: ' : va.kind === 'why' ? 'What follows: ' : free ? '' : 'Your line: '), va.moves.map((x, k) => [
        !k || x.m.color === 'w' ? h('span', { class: 'dim' }, moveNo(x.m) + ' ') : null,
        h('button', { type: 'button', class: 'mv' + (k === va.i - 1 ? ' on' : ''), onclick: () => { va.i = k + 1; judge(); show(); } }, x.m.san, x.p && KEY.concat('inaccuracy').includes(x.p.kind) ? badge(x.p.kind) : null), ' ']));
      const after = cells[at] || cells[at - 1];                       // under the row of the move it replaces
      if (!after) box.append(el); else { let row = after; while (row.nextSibling && !row.nextSibling.classList?.contains('num')) row = row.nextSibling; row.after(el); }
    }
    if (el) { const y = el.offsetTop; if (y < box.scrollTop + 20 || y > box.scrollTop + box.clientHeight - 50) box.scrollTop = y - box.clientHeight / 2; } else box.scrollTop = 0;
  }

  const onKey = e => {
    if (mode === 'load' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const f = { ArrowRight: forward, ArrowLeft: back, Home: () => go(0), End: () => go(last), ArrowUp: () => go(0), ArrowDown: () => go(last) }[e.key];
    if (f) { e.preventDefault(); f(); }
  };
  document.addEventListener('keydown', onKey);

  /* --- run --- */
  async function run() {
    if (free) { drawBody(); show(); evs[0] = await ask(G.fens[0]); if (!dead) drawEval(); return; }
    if (rec.evs?.length === G.fens.length) evs = rec.evs;
    else {
      drawBody(); show({ quiet: true });
      const bar = h('div', { class: 'bar' }, h('i', { style: { width: '0%' } })), note = h('p', { class: 'small muted' }, 'Stockfish runs on your device. A normal game takes well under a minute on a computer, a little longer on a phone.');
      knight.say({ title: 'Let me look at this game…', text: `${plural(Math.ceil(G.moves.length / 2), 'move')} to go through.`, face: 'think' });
      knight.k.talk(0);
      body.append(bar, note);
      const got = await evaluate(G.fens, search, { stop: () => dead, onEval: l => {
        evs = l; ply = l.length - 1;
        bar.firstChild.style.width = (100 * l.length) / G.fens.length + '%';
        board.setPosition(G.fens[ply], { lastMove: ply ? [G.moves[ply - 1].from, G.moves[ply - 1].to] : null });
        drawBars(); drawEval();
      } });
      if (!got) return;
      evs = got;
    }
    if (unsure(G, evs, eco).length && !rec.deep) {
      if (!body.querySelector('.bar')) { drawBody(); show({ quiet: true }); body.append(h('div', { class: 'bar' }, h('i', { style: { width: '0%' } }))); }
      knight.say({ title: 'Now a closer look…', text: 'I am checking the moments that mattered again, more deeply.', face: 'think' });
      knight.k.talk(0);
      const bar = body.querySelector('.bar i'), total = Math.min(DEEPMAX, unsure(G, evs, eco).length);
      bar.style.width = '0%';
      const deepSearch = f => getEngine().search(f, { depth: DEEP, movetime: DEEPTIME, multipv: 2 }).then(x => x.lines);
      if (!await deepen(G, evs, eco, deepSearch, { stop: () => dead, onStep: (n, i) => {
        bar.style.width = Math.min(100, (100 * n) / total) + '%';
        ply = i; board.setPosition(G.fens[i], { lastMove: i ? [G.moves[i - 1].from, G.moves[i - 1].to] : null }); drawBars(); drawEval();
      } })) return;
    }
    r = derive(G, evs, eco);
    rec = { ...rec, evs, deep: 1, acc: { w: r.w.acc ?? 0, b: r.b.acc ?? 0 } };
    saveGame(rec);
    mode = 'report'; ply = last;
    drawBody(); show();
  }
  run().catch(e => { if (dead) return; console.error(e); knight.say({ title: 'Something went wrong', text: 'The chess engine did not answer. Reload the page to try again.', face: 'worried' }); toast(String(e.message || e)); });

  return () => { dead = true; sheet?.close(); knight.hush(); if (living) getEngine().stop(); document.removeEventListener('keydown', onKey); document.body.classList.remove('focus'); };
}

export async function render(main, args) {
  if (!args[0]) return start(main);
  let fen = null;
  if (args[0] === 'board' && args[1]) { fen = args[1].replace(/\|/g, '/'); try { new Chess(fen); } catch { fen = null; } }
  return game(main, args[0], fen);
}
