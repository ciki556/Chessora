// Module B: Tactical calculation. Find the best move, the opponent's strongest reply and your continuation,
// all on a board that does not move. Every legal move at each step of the main line was scored by
// Stockfish in advance, so an equally good alternative is accepted; if you leave the main line with a
// good move, the engine in your browser scores the rest.
import { h } from '../util.js';
import { store } from '../store.js';
import { calcData, FrozenBoard, sanOf, sanLine, scoreMoves, equallyGood, bestOf, fmtCp, moveKind,
  stage, stepper, scoreBadge, ratingLine, miniBoard, conceptFor, fenAfter , add } from './core.js';
import { record, rating, choose, markSeen, CATS } from './rating.js';

export const THEMES = [
  ['all', 'Mixed'], ['fork', 'Forks'], ['pin', 'Pins'], ['skewer', 'Skewers'], ['discoveredAttack', 'Discovered attacks'],
  ['doubleCheck', 'Double check'], ['deflection', 'Deflection'], ['capturingDefender', 'Removing the defender'],
  ['intermezzo', 'Zwischenzug'], ['backRankMate', 'Back rank'], ['mate', 'Mating attacks'], ['sacrifice', 'Sacrifices'],
  ['defensiveMove', 'Defence'],
];
const tname = t => (THEMES.find(x => x[0] === t) || [t, t])[1];

/** Tactical exercises the player keeps failing, to focus on after a bad run. */
export function weakThemes() {
  const s = store.get('calc.tact.themes', {});
  return Object.entries(s).filter(([, v]) => v.n >= 3).map(([k, v]) => [k, v.ok / v.n, v.n]).sort((a, b) => a[1] - b[1]);
}

export async function run(main, opts = {}) {
  const data = await calcData();
  const theme = opts.theme || store.get('calc.tact.theme', 'all');
  const recent = store.get('calc.hist', []).filter(x => x.m === 'tact').slice(-3);
  const struggling = recent.length === 3 && recent.every(x => x.score < 0.5);
  let pool = data.tact.filter(t => theme === 'all' || t.themes.includes(theme));
  let focus = null;
  if (struggling && theme === 'all') {
    const w = weakThemes()[0];
    if (w) { focus = w[0]; pool = data.tact.filter(t => t.themes.includes(focus)); }
  }
  if (!pool.length) pool = data.tact;
  const target = rating('acc') - (struggling ? 200 : 0);
  const ex = opts.ex || choose(pool, target, t => t.r, 'calc.seen.tact');
  markSeen('calc.seen.tact', ex.id);
  window.__calcEx = ex;   // read by the browser tests
  const side = ex.fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const other = side === 'White' ? 'Black' : 'White';

  const ui = stage(main, { title: 'Tactical calculation', level: `${side} to play · difficulty ${ex.r}`, back: opts.back || '#/calc', extra: opts.extra });
  const steps = stepper(['Your move', 'Their reply', 'Your next move', 'Review']);
  ui.panel.append(steps.el);
  const fb = new FrozenBoard(ui.boardBox, ex.fen);
  const box = h('div', { class: 'calc-box' });
  ui.panel.append(box);
  if (focus) add(box, h('p', { class: 'small calc-lv' }, `A few misses in a row: easier positions for a while, focused on ${tname(focus).toLowerCase()}.`));
  const t0 = Date.now();
  const ask = q => { add(box, h('p', { class: 'calc-q' }, q)); return new Promise(res => fb.ask((uci, san) => res({ uci, san }))); };
  const arrows = [];
  const addArrow = (u, color) => { arrows.push({ from: u.slice(0, 2), to: u.slice(2, 4), color }); fb.board.setArrows(arrows); };
  const busy = h('p', { class: 'small muted' }, 'Checking with the engine…');

  // step tables: the precomputed ones while we are on the main line, the browser engine after that
  let onMain = true;
  const table = async (i, fen) => (onMain ? scoreMoves(fen, ex.steps[i]) : scoreMoves(fen, null));

  // ---- 1. your move
  steps.set(0);
  add(box, h('p', { class: 'small muted' }, 'Calculate before you answer: the board will not move. Enter your move, then the reply you expect and your next move.'));
  const m1 = await ask(`${side} to play. What is the best move?`);
  const fen0 = ex.fen;
  add(box, busy);
  const s0 = await table(0, fen0);
  busy.remove();
  const b0 = bestOf(s0);
  const ok1 = m1.uci === ex.line[0] || equallyGood(s0[b0], s0[m1.uci] ?? -99999);
  if (m1.uci !== ex.line[0]) onMain = false;
  fb.push(m1.uci);
  addArrow(m1.uci, 'blue');
  const res = { m1, ok1, s0, b0 };
  let ok2 = null, ok3 = null, m2 = null, m3 = null, best2 = null, best3 = null, fen1 = fenAfter(fen0, [m1.uci]), fen2 = null;

  if (ok1) {
    // ---- 2. their strongest reply
    steps.set(1);
    const done = fb.mind.isGameOver();
    if (!done) {
      m2 = await ask(`Good. What is ${other}'s strongest reply to ${m1.san}?`);
      add(box, busy);
      const s1 = await table(1, fen1);
      busy.remove();
      best2 = bestOf(s1);
      ok2 = m2.uci === best2 || (onMain && m2.uci === ex.line[1]) || equallyGood(s1[best2], s1[m2.uci] ?? -99999, 8);
      res.s1 = s1;
      const reply = ok2 ? m2.uci : (onMain ? ex.line[1] : best2);
      if (reply !== ex.line[1]) onMain = false;
      if (!ok2) add(box, h('p', { class: 'small' }, `Not quite — the strongest reply is ${sanOf(fen1, reply)}. Calculate on from there.`));
      fb.push(reply);
      addArrow(reply, 'red');
      fen2 = fenAfter(fen1, [reply]);
      // ---- 3. your continuation
      if (!fb.mind.isGameOver()) {
        steps.set(2);
        m3 = await ask(`And after ${sanOf(fen1, reply)}, what do you play?`);
        add(box, busy);
        const s2 = await table(2, fen2);
        busy.remove();
        best3 = bestOf(s2);
        ok3 = m3.uci === best3 || (onMain && m3.uci === ex.line[2]) || equallyGood(s2[best3], s2[m3.uci] ?? -99999);
        res.s2 = s2;
        addArrow(m3.uci, ok3 ? 'green' : 'red');
      }
    }
  }
  const ms = Date.now() - t0;
  const score = !ok1 ? 0 : 0.5 + (ok2 === null ? 0.25 : ok2 ? 0.25 : 0) + (ok3 === null ? 0.25 : ok3 ? 0.25 : 0);
  const r = record('acc', ex.r, score, { m: 'tact', ms, theme: ex.theme });
  if (ok2 !== null) record('opp', ex.r, ok2 ? 1 : 0, { m: 'tact', ms });
  store.update('calc.tact.themes', s => {
    s = s || {};
    for (const t of THEMES.slice(1)) if (ex.themes.includes(t[0])) { s[t[0]] = s[t[0]] || { n: 0, ok: 0 }; s[t[0]].n++; if (score >= 0.75) s[t[0]].ok++; }
    return s;
  }, {});

  // ---- review
  steps.set(3);
  box.textContent = '';
  const full = sanLine(ex.fen, ex.full);
  const items = [];
  items.push(['Best move', `${sanOf(fen0, ex.line[0])}${b0 !== ex.line[0] && equallyGood(s0[b0], s0[ex.line[0]]) ? ` (or ${sanOf(fen0, b0)})` : ''}`]);
  items.push(['Your move', `${m1.san} ${ok1 ? '✓' : '✗'}  ${fmtCp(s0[m1.uci] ?? 0)}`]);
  if (!ok1) {
    // why it fails: the opponent's best answer to the player's move
    add(box, busy);
    const sR = await scoreMoves(fen1, null);
    busy.remove();
    const refute = bestOf(sR);
    items.push(['Their best answer', sanOf(fen1, refute)]);
    items.push(['Where it went wrong', moveKind(fen0, m1.uci) === 'quiet' ? 'The first move: a forcing move (check, capture or threat) was needed here.' : 'The first move: it is forcing, but it does not work — look at the reply above.']);
    fb.board.setArrows([{ from: ex.line[0].slice(0, 2), to: ex.line[0].slice(2, 4), color: 'green' }, { from: m1.uci.slice(0, 2), to: m1.uci.slice(2, 4), color: 'red' }]);
  } else {
    if (m2) items.push(['Opponent\'s strongest reply', `${sanOf(fen1, best2)}${ok2 ? ' — you saw it ✓' : ` — you expected ${m2.san} ✗`}`]);
    if (m3) items.push(['Your continuation', `${m3.san} ${ok3 ? '✓' : `✗ — ${sanOf(fen2, best3)} was the move`}`]);
    if (ok2 === false) items.push(['Where it went wrong', 'The reply: you calculated a weaker answer for the opponent. Check every forcing reply before you trust a line.']);
    else if (ok3 === false) items.push(['Where it went wrong', 'The follow-up: the idea was right, the second move was not. Keep calculating until the forcing moves run out.']);
  }
  items.push(['Main line', full]);
  add(box, scoreBadge(score), h('dl', { class: 'calc-dl' }, ...items.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)])),
    h('div', { class: 'calc-compare' },
      miniBoard(fenAfter(ex.fen, ex.full.slice(0, Math.min(ex.full.length, 3))), fb.board.orientation, { label: 'After the main line' })),
    h('p', { class: 'small calc-concept' }, h('b', null, tname(ex.theme) + ': '), conceptFor(ex.theme, ex.themes)),
    h('p', { class: 'small muted' }, `${Math.round(ms / 1000)} s · themes: ${ex.themes.split(' ').filter(t => !/^(short|long|veryLong|middlegame|endgame|opening|oneMove|crushing|advantage|mate$)/.test(t)).join(', ')}`),
    ratingLine(r, CATS.acc.name));
  const next = h('button', { class: 'btn' }, opts.onDone ? 'Continue' : 'Next position');
  add(box, next);
  await new Promise(rr => next.addEventListener('click', rr, { once: true }));
  if (opts.onDone) return opts.onDone({ score, ms });
  main.textContent = '';
  return run(main, opts);
}
