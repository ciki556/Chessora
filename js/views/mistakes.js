// My Mistakes: your own blunders as puzzles (spaced repetition), the patterns behind them, and the opening
// positions where you keep playing the same bad move. Sources: the site's own analyzer (js/finder.js), which works for any
// linked chess.com or Lichess account, mistakes saved from a Game Review, and data/coach.json (tools/import_coach.py), used only when the player it was made from is linked.
import { stander } from '../mascot.js';
import { caseScene } from '../scenes.js';
import { h, loadJSON, plural } from '../util.js';
import { Chess } from '../../vendor/chess.js';
import { picCard } from '../pictures.js';
import { store, touchToday, dayKey } from '../store.js';
import { solveBoard } from '../widgets.js';
import { Board } from '../board.js';
import { getEngine, lineScore } from '../engine.js';
import { found, start, stop, job, PER_DAY, leftToday, myPuzzles, latestPuzzles } from '../finder.js';
import { linkedUser, COACH_USER, myStats, ensureStats } from '../me.js';
import { playerKey, siteNames } from '../accounts.js';

const STEPS = [1, 3, 7, 21, 60];   // days until a position comes back, after each first-try solve
const NEW_PER_DAY = 8;

// What each motif means and where it is taught in the book. Labels describe what happened on the board.
export const MOTIFS = {
  punished: ['Missed the opponent\'s reply', 'Your move allowed a strong answer you did not see.', 'how-lines-work', 'How a line works'],
  ignored_threat: ['Ignored a threat', 'The opponent\'s last move attacked something, and your move did not deal with it.', 'safety-check', 'The safety check'],
  moved_into: ['Moved onto an attacked square', 'The piece you moved could be taken where it landed.', 'counting', 'Counting: is the capture safe?'],
  removed_guard: ['Took away a defender', 'The piece you moved was the only guard of something else.', 'safety-check', 'The safety check'],
  left_hanging: ['Left a piece undefended', 'After your move one of your pieces had no defender and could be taken.', 'safety-check', 'The safety check'],
  missed_capture: ['Missed free material', 'The opponent had left something you could take.', 'counting', 'Counting: is the capture safe?'],
  missed_tactic: ['Missed a winning check or capture', 'A check or capture won material, and you played a quiet move instead.', 'tactical-motifs', 'The tactical motifs'],
  allowed_mate: ['Allowed a mate', 'After your move the opponent had a forced checkmate.', 'safety-check', 'The safety check'],
  missed_mate: ['Missed a mate', 'You had a forced checkmate and played something else.', 'calculation', 'Calculating a line'],
  king_attack: ['Opened up your own king', 'Your move weakened the pawns or lines around your king.', 'defence', 'Facing an aggressive opponent'],
  trade: ['Avoided a good trade', 'You were ahead and kept pieces on.', 'when-to-trade', 'When to trade'],
  pawn_attack: ['Missed a pawn attack on a piece', 'A pawn move would have chased an enemy piece.', 'piece-activity', 'Reading what a piece is worth right now'],
  castle: ['Left the king in the centre', 'Castling was the better move.', 'opening-principles', 'What the first ten moves are for'],
  queen_early: ['Brought the queen out early', '', 'opening-principles', 'What the first ten moves are for'],
  development: ['Development', 'A piece was still at home.', 'opening-principles', 'What the first ten moves are for'],
  king_active: ['Passive king in the endgame', '', 'endgames-first', 'Why the endgame comes first'],
  passed_pawn: ['Passed pawn', '', 'pawn-endings', 'Pawn endings with more pawns'],
  positional: ['Positional mistake', 'No single tactic: the move was simply much worse than Stockfish\'s choice.', 'piece-activity', 'Reading what a piece is worth right now'],
};
export const motif = k => MOTIFS[k] || MOTIFS.positional;
export const winPct = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const today = () => dayKey();
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dayKey(x); };
const card = id => store.get('my.cards', {})[id];
export const isDue = id => { const c = card(id); return c && c.due <= today(); };
const sideOf = fen => fen.split(' ')[1];

/** Puzzles from the latest check that have not been tried yet. */
const untried = () => latestPuzzles().filter(p => !card(p.id));

function record(id, firstTry) {
  store.update('my.cards', cards => {
    const c = cards[id] || { step: -1, ok: 0, fail: 0, first: today() };
    if (firstTry) { c.step = Math.min(c.step + 1, STEPS.length - 1); c.ok++; } else { c.step = -1; c.fail++; }
    c.last = today();
    c.due = addDays(today(), firstTry ? STEPS[c.step] : 1);
    return { ...cards, [id]: c };
  }, {});
  touchToday('puzzle');
}

function newToday() {
  return Object.values(store.get('my.cards', {})).filter(c => c.first === today()).length;
}

/** The positions to work on now: due reviews first, then new ones (newest games first, up to NEW_PER_DAY a day). */
function queue(list, { extra = false } = {}) {
  const due = list.filter(p => isDue(p.id));
  const fresh = list.filter(p => !card(p.id)).slice().reverse();
  const room = extra ? fresh.length : Math.max(0, NEW_PER_DAY - newToday());
  return [...due, ...fresh.slice(0, room)];
}

function gameLine(g) {
  const res = { W: 'you won', L: 'you lost', D: 'you drew' }[g.res];
  return h('span', null, [`${g.color === 'w' ? 'White' : 'Black'} vs ${g.opp}${g.oppRating ? ` (${g.oppRating})` : ''}`, g.tc, g.date, res].filter(Boolean).join(' · '),
    g.url ? [' · ', h('a', { href: g.url, target: '_blank', rel: 'noopener' }, 'open the game')] : null);
}

export function explainHtml(p, data = null) {
  const [title, what, ch, chTitle] = motif(p.motif);
  const op = p.opening && data?.openNames[p.opening];
  return `<div class="label" style="margin-top:10px">What happened in your game</div>
    <p style="margin:4px 0">You played <b>${p.played}</b>${p.winBefore != null ? ` — your winning chance went from ${Math.round(p.winBefore)}% to ${Math.round(p.winAfter)}%` : ''}${p.spent != null ? `, after ${Math.round(p.spent)} s on the clock` : ''}.
    ${p.punish ? `The opponent's best answer was <b>${p.punish}</b>.` : ''}</p>
    <p style="margin:4px 0">Stockfish's line: <b>${p.line || p.best}</b></p>
    ${p.motif ? `<p style="margin:4px 0"><span class="pill r">${title}</span> ${what} Read: <a href="#/book/${ch}">${chTitle}</a>.</p>` : ''}
    ${op ? `<p style="margin:4px 0" class="small">Opening: <a href="#/book/op-${p.opening}">${op}</a></p>` : ''}`;
}

/** For solveBoard: another move is right too when Stockfish finds it about as good as the best one. */
export const acceptMove = p => async (uci, fenAfter, san) => {
  // the opponent is to move in fenAfter: their score, turned round, is yours
  if (uci === p.playedUci) return null;
  const r = await getEngine().search(fenAfter, { depth: 12 });
  const mine = winPct(-Math.max(-10000, Math.min(10000, lineScore(r.lines[0]))));
  const target = p.winBefore ?? 50;
  return mine >= target - 6 && mine >= 40
    ? `<b>${san}</b> works too: Stockfish rates it close to ${p.best} (about ${Math.round(mine)}% for you). The engine's first choice was <b>${p.best}</b>.`
    : null;
};

/* ------------------------------------------------------------------ training session */
function session(main, data, list, title, filtered, max = 20) {
  const wrap = h('div', { class: 'wrap' });
  const head = h('div', { class: 'row solve-head' });
  const stage = h('div', { class: 'card solve-card' });
  wrap.append(head, stage);
  main.append(wrap);
  let items = queue(list, { extra: filtered });
  if (!items.length) items = queue(list, { extra: true });
  if (!items.length) items = list.slice().sort((a, b) => (card(a.id).due < card(b.id).due ? -1 : 1));
  items = items.slice(0, max);
  let i = 0, ok = 0, widget = null;
  const drawHead = () => {
    head.textContent = '';
    head.append(h('a', { class: 'btn ghost sm', href: '#/mistakes', 'aria-label': 'My Mistakes' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'My Mistakes')), h('h2', { style: { margin: 0 } }, title),
      h('span', { class: 'spacer' }), h('span', { class: 'pill' }, `${Math.min(i + 1, items.length)} / ${items.length}`), h('span', { class: 'pill g' }, `${ok} first try`));
  };
  const next = () => {
    widget?.destroy();
    stage.textContent = '';
    if (i >= items.length) {
      drawHead();
      stage.append(h('h2', { style: { marginTop: 0 } }, 'Done for now'),
        h('p', null, `${ok} of ${items.length} solved on the first try. Missed positions come back tomorrow; solved ones after ${STEPS[0]}, ${STEPS[1]}, ${STEPS[2]}, ${STEPS[3]} and ${STEPS[4]} days.`),
        h('a', { class: 'btn', href: '#/mistakes' }, 'Back to My Mistakes'));
      return;
    }
    drawHead();
    const p = items[i];
    const side = sideOf(p.fen) === 'w' ? 'White' : 'Black';
    const c = card(p.id);
    const meta = h('div', { class: 'small muted solve-meta' },
      c ? h('span', { class: 'pill o' }, `review · ${c.ok} solved, ${c.fail} missed`) : h('span', { class: 'pill' }, 'new'), ' ', gameLine(p.game));
    stage.append(meta);
    widget = solveBoard(stage, {
      fen: p.fen, moves: [p.bestUci],
      prompt: `Move ${p.moveNo}, ${side} to move. In the game you played ${p.repeated ? `${p.played} here ${p.count} times` : 'a move that lost a lot'}. Find a better one.`,
      explain: explainHtml(p, data),
      accept: acceptMove(p),
    }, {
      onResult: r => { if (r.firstTry) ok++; record(p.id, r.firstTry); drawHead(); },
      onNext: () => { i++; next(); },
    });
  };
  next();
  return () => widget?.destroy();
}

/* ------------------------------------------------------------------ hub */
function mini(fen, orient, played, best) {
  const el = h('div', { class: 'mini-board' });
  const b = new Board(el, { fen, orientation: orient, coords: false });
  const arrows = [];
  if (played) arrows.push({ from: played.slice(0, 2), to: played.slice(2, 4), color: 'red' });
  if (best) arrows.push({ from: best.slice(0, 2), to: best.slice(2, 4), color: 'green' });
  b.setArrows(arrows);
  return el;
}

const mmss = ms => (ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.floor(ms / 60000)} min ${Math.round(ms % 60000 / 1000)} s`);
/** "Find mistakes in my games": progress and buttons. Returns the card and a clean-up function. */
function finderCard(data, onNew) {
  const el = h('div', { class: 'card finder' });
  const go = () => start({ skip: data.skip });
  const reader = stander({ size: 84, face: 'think', hop: false });   // he reads along; a find makes him jump
  let shown = found().puzzles.length, happy = 0, glad = 0;
  function draw() {
    if (!data.user) {
      el.replaceChildren(h('h2', null, 'Puzzles from your own games'), h('p', { class: 'muted' }, 'Link your chess.com or Lichess account. You can then turn up to ' + PER_DAY + ' of your games a day into puzzles, on this device.'),
        h('a', { class: 'btn', href: '#/profile' }, 'Link an account'));
      return;
    }
    const f = found(), mine = job.key === data.user, run = mine && (job.state === 'running' || job.state === 'stopping');
    const fresh = untried().length;
    const train = fresh ? h('a', { class: 'btn' + (run ? ' sm' : ''), href: '#/mistakes/train/new' }, `Solve ${plural(fresh, 'new puzzle')} now`) : null;
    const kids = [h('h2', null, run ? 'Looking through your games' : 'Find mistakes in your latest games')];
    if (run) {
      const left = f.n && job.total ? (f.ms / f.n) * (job.total - job.i - job.part) : 0;
      if (job.added > happy) { glad = Date.now() + 1500; reader.hop(); } happy = job.added; reader.face(Date.now() < glad ? 'wow' : 'think');
      kids.push(h('div', { class: 'kn-row' }, h('div', null, h('div', { class: 'bar' }, h('i', { style: { width: (job.total ? 100 * (job.i + job.part) / job.total : 0) + '%' } })),
        h('p', { class: 'muted' }, !job.total ? 'Reading your games…' : `${job.i} of ${job.total} games. ${plural(job.added, 'new puzzle')}.${left ? ` About ${mmss(left)} left.` : ''}`),
        h('p', { class: 'small muted' }, 'You can train or read meanwhile. Keep the site open; every finished game is saved.')), reader.el),
        h('div', { class: 'row' }, train, h('button', { class: 'btn sec sm', disabled: job.state === 'stopping', onclick: stop }, 'Pause')));
    } else {
      const msg = !mine ? '' : job.state === 'error' ? job.error : job.state === 'done' ? (job.total ? `Done. ${plural(job.added, 'new puzzle')} from ${plural(job.i, 'game')}.` : 'No new games to look at.') : job.state === 'stopped' ? `Paused. ${plural(job.added, 'new puzzle')} so far.` : '';
      kids.push(h('p', { class: 'muted' }, f.n ? `${plural(f.n, 'game')} checked from ${siteNames()}, ${plural(f.puzzles.length, 'puzzle')} found. About ${mmss(f.ms / f.n)} a game on this device.` : `Stockfish goes through the latest rapid, blitz and daily games of ${data.user} on this device and turns the blunders into puzzles. ${PER_DAY} games a day, newest first.`),
        msg ? h('p', { role: 'status', class: job.state === 'error' ? 'auth-err' : '' }, msg) : null,
        train ? h('p', null, train) : null,
        leftToday() ? h('button', { class: 'btn' + (f.n ? ' sec' : ''), onclick: go }, leftToday() < PER_DAY ? `Make puzzles from ${plural(leftToday(), 'more game')}` : `Make puzzles from ${PER_DAY} games`)
          : h('p', { style: { margin: 0 } }, `That was today's ${PER_DAY} games. You can check ${PER_DAY} more tomorrow.`));
    }
    el.replaceChildren(...kids.filter(Boolean));
  }
  const on = () => { draw(); const n = found().puzzles.length; if (n !== shown) { shown = n; onNew(); } };
  window.addEventListener('chessora-finder', on);
  draw();
  return { el, off: () => window.removeEventListener('chessora-finder', on) };
}

function trainTab(box, data) {
  if (!data.puzzles.length) {
    if (!data.user) return;
    box.append(h('p', { class: 'muted' }, 'Your puzzles appear here as soon as the first ones are found.')); return; }
  const all = data.puzzles;
  const q = queue(all);
  const nDue = all.filter(p => isDue(p.id)).length;
  const seen = all.filter(p => card(p.id)).length;
  box.append(h('div', { class: 'card' },
    h('h2', { style: { marginTop: 0 } }, 'Your blunders, as puzzles'),
    h('p', { class: 'muted' }, `Every position from your games where one move dropped your winning chance by 20 points or more (from a position that was not already lost): ${all.length} position${all.length === 1 ? '' : 's'}. You get the position before your move; find a better one. Only the first try counts. A miss comes back tomorrow; a solve comes back after ${STEPS.join(', ')} days. ${NEW_PER_DAY} new positions a day.`),
    h('div', { class: 'row' },
      h('a', { class: 'btn' + (q.length ? '' : ' sec'), href: '#/mistakes/train' }, q.length ? `Train ${q.length} now (${nDue} due, ${q.length - nDue} new)` : 'Nothing due — train more anyway'),
      h('span', { class: 'small muted' }, `${seen} of ${all.length} seen so far`))));
  // by motif
  const byMotif = {};
  for (const p of all) (byMotif[p.motif] ||= []).push(p);
  const grid = h('div', { class: 'pic-grid' });
  for (const [k, list] of Object.entries(byMotif).sort((a, b) => b[1].length - a[1].length)) {
    const [title, what, ch, chTitle] = motif(k);
    const done = list.filter(p => card(p.id)).length;
    // the picture is one of your own positions with the move you played in red (the better move is not shown)
    const ex = list[0];
    grid.append(picCard({ pic: { fen: ex.fen, flip: sideOf(ex.fen) === 'b', arrows: ['r:' + ex.playedUci.slice(0, 4)] }, title, desc: what,
      meta: `${done}/${list.length} trained`,
      buttons: [h('a', { class: 'btn sm', href: `#/mistakes/train/motif/${k}` }, 'Train'),
        h('a', { class: 'btn sec sm', href: `#/book/${ch}` }, 'Read')] }));
  }
  box.append(h('h2', null, 'By type of mistake'), grid);
  // by opening
  const byOp = {};
  for (const p of all) if (p.opening && p.moveNo <= 20) (byOp[p.opening] ||= []).push(p);
  const og = h('div', { class: 'pic-grid' });
  for (const [k, list] of Object.entries(byOp).sort((a, b) => b[1].length - a[1].length)) {
    const op = data.openings[k];
    og.append(picCard({ pic: op && { fen: op.fen, flip: op.flip }, title: data.openNames[k], desc: `${plural(list.length, 'blunder')} in the first 20 moves`,
      buttons: [h('a', { class: 'btn sm', href: `#/mistakes/train/op/${k}` }, 'Train'),
        h('a', { class: 'btn sec sm', href: `#/book/op-${k}`, title: 'Study the opening' }, 'Study')] }));
  }
  box.append(h('h2', null, 'By opening'), h('p', { class: 'muted', style: { marginTop: '-6px' } }, 'Blunders in the first 20 moves of games that started with one of the openings in this book.'), og);
}

function openingTab(box, data) {
  box.append(h('div', { class: 'card' },
    h('h2', { style: { marginTop: 0 } }, 'Opening mistakes you repeat'),
    h('p', { class: 'muted' }, `Positions in the first 14 moves that you reached more than once and where you played the same weak move each time. Red arrow: your move. Green arrow: Stockfish's move.`),
    h('a', { class: 'btn', href: '#/mistakes/train/repeated' }, `Practise all ${data.repeated.length}`)));
  const grid = h('div', { class: 'rep-grid' });
  for (const r of data.repeated) {
    const op = r.opening && data.openNames[r.opening];
    grid.append(h('div', { class: 'card rep' },
      mini(r.fen, sideOf(r.fen) === 'w' ? 'white' : 'black', r.playedUci, r.bestUci),
      h('div', null,
        h('div', { style: { fontWeight: 800 } }, `Move ${r.moveNo}: you played ${r.played} ${r.count}×`),
        h('div', { class: 'small muted' }, `${r.reached ? `Reached ${plural(r.reached, 'time')}. ` : ''}Stockfish: ${r.best} (${r.line}). Average loss ${r.drop} points.`),
        op ? h('div', { class: 'small' }, h('a', { href: `#/book/op-${r.opening}` }, op)) : null,
        h('div', { class: 'small dim' }, r.games.map(g => `${g.opp} ${g.date}`).join(' · ')))));
  }
  box.append(grid);
}

function patternsTab(box, data) {
  const f = data.focus;
  if (f) {
    const [title, what, ch, chTitle] = motif(f.key);
    box.append(h('div', { class: 'card focus-card' },
      h('div', { class: 'label' }, 'Your one focus for the next 10 games'),
      h('h2', { style: { margin: '4px 0' } }, title),
      h('p', null, `${what} In your last ${f.games} games this happened ${f.count} times — ${f.per10} per 10 games. Target for the next 10: ${f.target} or fewer.`),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: `#/mistakes/train/motif/${f.key}` }, 'Train these positions'),
        h('a', { class: 'btn sec', href: `#/book/${ch}` }, 'Read: ' + chTitle))));
  }
  if (data.trend) trendTable(box, data);
  if (data.habits) habitCards(box, data.habits);
}

function trendTable(box, data) {
  const t = data.trend;
  const max = Math.max(1, ...t.rows.flatMap(r => r.counts));
  const total0 = data.games - t.sizes.reduce((a, b) => a + b, 0);
  const tbl = h('table', { class: 'trend' });
  let from = total0;
  tbl.append(h('tr', null, h('th', null, ''), ...t.sizes.map(s => { const lab = `${from + 1}–${from + s}`; from += s; return h('th', null, lab); })));
  for (const r of t.rows) {
    tbl.append(h('tr', null, h('td', { class: 'nm' }, motif(r.key)[0]),
      ...r.counts.map(c => h('td', { style: { background: `rgba(202, 52, 49, ${(0.12 + 0.75 * c / max).toFixed(2)})` } }, c || ''))));
  }
  box.append(h('div', { class: 'card' }, h('h2', { style: { marginTop: 0 } }, 'Mistake types over time'),
    h('p', { class: 'muted small' }, `Mistakes and blunders per type, in blocks of 10 games (game numbers, oldest left, last block = your newest games up to ${data.asOf}). Fewer is better.`),
    h('div', { style: { overflowX: 'auto' } }, tbl)));
}

/** The numbers, each with the chapter that deals with it. */
function habitCards(box, H) {
  const pc = (a, b) => b ? Math.round(100 * a / b) : 0;
  const cards = [];
  if (H.tempo.rapid[1] >= 5 && H.tempo.blitz[1] >= 5) cards.push(['Rapid or blitz', `${pc(...H.tempo.rapid)}% : ${pc(...H.tempo.blitz)}%`, `You win ${pc(...H.tempo.rapid)}% of your rapid games (${H.tempo.rapid[1]}) and ${pc(...H.tempo.blitz)}% of your blitz games (${H.tempo.blitz[1]}).`, 'time-management', pc(...H.tempo.rapid) > pc(...H.tempo.blitz) + 4]);
  if (H.tilt.afterLoss >= 8) cards.push(['After a loss', `${pc(H.tilt.lostAfterLoss, H.tilt.afterLoss)}%`, `When you start a new game straight after a loss, you lose it ${pc(H.tilt.lostAfterLoss, H.tilt.afterLoss)}% of the time (${H.tilt.lostAfterLoss} of ${H.tilt.afterLoss}). After a win: ${pc(H.tilt.lostAfterWin, H.tilt.afterWin)}%.`, 'training-plan', pc(H.tilt.lostAfterLoss, H.tilt.afterLoss) > pc(H.tilt.lostAfterWin, H.tilt.afterWin) + 5]);
  if (H.first.first[1] >= 8) cards.push(['First game of a session', `${pc(...H.first.first)}%`, `You win ${pc(...H.first.first)}% of the first games after a break (${H.first.first[1]}), and ${pc(...H.first.later)}% of the later ones.`, 'training-plan', pc(...H.first.first) < pc(...H.first.later) - 4]);
  if (H.resign.resigned) cards.push(['Resignations', `${H.resign.resigned} / ${H.resign.losses}`, `${H.resign.resigned} of your ${H.resign.losses} losses were resignations${H.resign.early == null ? '.' : `; in ${H.resign.early} of them Stockfish still gave you 30% or more after your last move.`}`, 'defence', H.resign.early >= 2]);
  if (H.speed?.bad) cards.push(['Fast moves', `${pc(H.speed.fastBad, H.speed.bad)}%`, `${H.speed.fastBad} of your ${H.speed.bad} mistakes and blunders were played in under ${H.speed.fast} seconds. Per 100 moves: ${H.speed.fastRate} mistakes when you move in under ${H.speed.fast} s, ${H.speed.slowRate} when you think ${H.speed.slow} s or longer.`, 'time-management', pc(H.speed.fastBad, H.speed.bad) >= 35 || H.speed.slowRate > H.speed.fastRate]);
  if (H.winning?.bad) cards.push(['Mistakes while winning', `${pc(H.winning.whileWinning, H.winning.bad)}%`, `${H.winning.whileWinning} of your ${H.winning.bad} mistakes and blunders came when your winning chance was over 70%.`, 'technique', pc(H.winning.whileWinning, H.winning.bad) >= 30]);
  const grid = h('div', { class: 'grid g3' });
  const titles = { 'time-management': 'Time in a 10-minute game', 'training-plan': 'A training plan', defence: 'Facing an aggressive opponent', technique: 'Converting an advantage' };
  for (const [title, value, detail, ch, bad] of cards) {
    grid.append(h('div', { class: 'card habit' + (bad ? ' bad' : '') },
      h('div', { class: 'label' }, title), h('div', { class: 'stat' }, value),
      h('p', { class: 'small', style: { margin: '6px 0' } }, detail),
      h('a', { class: 'small', href: '#/book/' + ch }, 'Read: ' + titles[ch])));
  }
  box.append(h('h2', null, 'Habits'), h('p', { class: 'muted', style: { marginTop: '-6px' } }, `From your last ${H.games} games. Red border: the number is worse than the comparison next to it.`), grid);
}

function hub(main, data, tab) {
  const wrap = h('div', { class: 'wrap' });
  let current = 'train';
  const fc = finderCard(data, () => { refresh(data).then(() => { pic.querySelector('.scene-t p').textContent = cases(); if (box.isConnected && current === 'train') { drawTabs(); show('train'); } }); });
  const cases = () => (data.puzzles.length ? `${plural(data.puzzles.length, 'case')} on file` : 'No cases on file yet'), pic = caseScene(cases());
  wrap.append(pic, h('p', { class: 'muted scene-p' }, 'The positions you got wrong in your own games. Each one links to the chapter that deals with that kind of mistake.'));
  const tabs = h('div', { class: 'tabs' });
  const box = h('div');
  // the last two tabs appear once there is something to show in them
  let T;
  const drawTabs = () => {
    T = [['train', 'Train your blunders'], data.habits || data.focus ? ['patterns', 'Patterns & habits'] : null, data.repeated.length ? ['openings', 'Opening mistakes'] : null].filter(Boolean);
    tabs.replaceChildren(...T.map(([id, label]) => h('button', { 'data-id': id, onclick: () => show(id) }, label)));
    tabs.hidden = T.length < 2;
  };
  const show = id => {
    current = id;
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    box.textContent = '';
    ({ train: trainTab, patterns: patternsTab, openings: openingTab })[id](box, data);
    store.set('my.tab', id);
  };
  drawTabs();
  wrap.append(fc.el, tabs, box);
  main.append(wrap);
  const want = T.some(t => t[0] === tab) ? tab : store.get('my.tab', 'train');
  show(T.some(t => t[0] === want) ? want : 'train');
  // habits come from the game facts, which may still be loading
  const onStats = () => { if (!data.coach) { data.habits = myStats()?.habits; drawTabs(); tabs.querySelector(`[data-id="${current}"]`)?.classList.add('on'); } };
  window.addEventListener('chessora-stats', onStats);
  if (data.user) ensureStats();
  return () => { fc.off(); window.removeEventListener('chessora-stats', onStats); };
}

/** Positions of the first 14 moves in which the same bad move was played more than once. */
function repeatedOf(list) {
  const by = {};
  for (const p of list) if (p.moveNo <= 14) (by[p.fen.split(' ').slice(0, 4).join(' ') + p.playedUci] ||= []).push(p);
  return Object.values(by).filter(l => l.length > 1).sort((a, b) => b.length - a.length).map(l => {
    const p = l.at(-1), avg = k => l.reduce((s, x) => s + x[k], 0) / l.length;
    return { ...p, id: 'r:' + p.id, count: l.length, drop: Math.round(avg('winBefore') - avg('winAfter')), color: p.game.color, games: l.map(x => x.game) };
  });
}

/** The puzzles, and for everyone but the coach's player also what is derived from them. */
async function refresh(data) {
  data.puzzles = await myPuzzles();
  if (data.coach) return;
  data.repeated = repeatedOf(data.puzzles);
  data.habits = data.user ? myStats()?.habits : null;
  const n = found().n, count = {};
  for (const p of found().puzzles) if (!['punished', 'positional'].includes(p.motif)) count[p.motif] = (count[p.motif] || 0) + 1;   // these two say too little to work on
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  data.focus = n >= 10 && top && top[1] >= 3 ? { key: top[0], games: n, count: top[1], per10: +(10 * top[1] / n).toFixed(1), target: Math.floor(6 * top[1] / n) } : null;
}

export async function render(main, args) {
  const user = playerKey(), own = linkedUser() === COACH_USER;
  const [ops, coach] = await Promise.all([loadJSON('data/opening_lines.json'), own ? loadJSON('data/coach.json') : null]);
  const data = own ? { ...coach, coach: true } : { puzzles: [], repeated: [] };
  data.user = user;
  data.skip = g => own && g.acct.site === 'chesscom' && dayKey(new Date(g.end_time * 1000)) <= coach.asOf;   // the coach already went through these
  await refresh(data);
  data.openings = Object.fromEntries(Object.values(ops.openings).map(o => {
    const g = new Chess();
    o.movesText.replace(/\d+\.+/g, ' ').trim().split(/\s+/).forEach(m => { try { g.move(m); } catch { /* not a move */ } });
    return [o.id, { fen: g.fen(), flip: o.side === 'b' }];
  }));
  data.openNames = Object.fromEntries(Object.values(ops.openings).map(o => [o.id, o.name]));
  if (args[0] === 'train') {
    let list = data.puzzles, title = 'Your blunders';
    if (args[1] === 'motif') { list = list.filter(p => p.motif === args[2]); title = motif(args[2])[0]; }
    if (args[1] === 'op') { list = list.filter(p => p.opening === args[2] && p.moveNo <= 20); title = (data.openNames[args[2]] || '') + ' — your blunders'; }
    if (args[1] === 'repeated') {
      list = data.repeated.map(r => ({ ...r, repeated: true, game: r.games.at(-1) }));
      if (args[2]) list = list.filter(r => r.opening === args[2]);
      title = 'Opening mistakes you repeat';
    }
    if (args[1] === 'due') { list = list.filter(p => isDue(p.id)); title = 'Due today'; }
    if (args[1] === 'game') { list = list.filter(p => p.id.startsWith(args[2] + ':')); title = 'From this game'; }
    if (args[1] === 'new') { list = untried(); title = 'New puzzles'; }
    if (list.length) return session(main, data, list, title, !!args[1], args[1] === 'new' ? list.length : undefined);
  }
  return hub(main, data, args[0]);
}
