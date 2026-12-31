// Module C: Opponent response. A move is proposed — often one that was really played, in your games or in
// a Lichess game — and you name the opponent's strongest answer. Not every legal reply: the dangerous ones,
// in order: checks, captures, threats. Every reply was scored by Stockfish in advance.
import { h } from '../util.js';
import { store } from '../store.js';
import { linkedUser, COACH_USER } from '../me.js';
import { calcData, FrozenBoard, sanOf, equallyGood, bestOf, fmtCp, moveKind, fenAfter,
  stage, stepper, scoreBadge, ratingLine, miniBoard, conceptFor, winPct , add } from './core.js';
import { record, rating, choose, markSeen, CATS } from './rating.js';
import { moveIds } from '../ids.js';

export const KINDS = { mate: 'Checkmate', check: 'A check', capture: 'A capture', quiet: 'A quiet move (a threat)' };

export async function run(main, opts = {}) {
  const data = await calcData();
  moveIds('calc.seen.resp', new Set(data.resp.map(x => x.id)), 'g:');
  const ex = opts.ex || choose(data.resp, rating('opp'), e => e.r, 'calc.seen.resp');
  markSeen('calc.seen.resp', ex.id);
  window.__calcEx = ex;   // read by the browser tests
  const side = ex.fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const other = side === 'White' ? 'Black' : 'White';
  const candSan = sanOf(ex.fen, ex.cand);
  const fenC = fenAfter(ex.fen, [ex.cand]);
  const scores = Object.fromEntries(Object.entries(ex.replies).map(([u, v]) => [u, v[0]]));
  const best = bestOf(scores), bestCp = scores[best];

  const ui = stage(main, { title: 'Opponent response', level: `difficulty ${ex.r}`, back: opts.back || '#/calc', extra: opts.extra });
  const steps = stepper(['Their reply', 'Review']);
  ui.panel.append(steps.el);
  const fb = new FrozenBoard(ui.boardBox, ex.fen);
  fb.push(ex.cand);
  fb.board.setArrows([{ from: ex.cand.slice(0, 2), to: ex.cand.slice(2, 4), color: 'blue' }]);
  const box = h('div', { class: 'calc-box' });
  ui.panel.append(box);
  if (ex.src === 'yours' && linkedUser() === COACH_USER) add(box, h('div', { class: 'pill o', style: { marginBottom: '8px' } }, 'From your games — you played this'));
  steps.set(0);
  add(box, 
    h('p', { class: 'calc-q' }, `${side} is thinking of playing ${candSan} (the arrow). What is ${other}'s strongest response?`),
    h('p', { class: 'small muted' }, 'The board shows the position before the move. Enter the reply on it. Look at checks first, then captures, then threats — and the safe, quiet move only when nothing forcing works.'),
  );
  const t0 = Date.now();
  const ans = await new Promise(res => fb.ask((uci, san) => res({ uci, san })));
  const ms = Date.now() - t0;
  const cp = scores[ans.uci] ?? -99999;
  const ok = ans.uci === best || equallyGood(bestCp, cp, 8);
  const close = !ok && winPct(bestCp) - winPct(cp) <= 20;
  const score = ok ? 1 : close ? 0.4 : 0;
  const kind = moveKind(fenC, best);
  const yourKind = moveKind(fenC, ans.uci);
  const r = record('opp', ex.r, score, { m: 'resp', ms, kind });
  store.update('calc.resp.kinds', s => { s = s || {}; s[kind] = s[kind] || { n: 0, ok: 0 }; s[kind].n++; if (ok) s[kind].ok++; return s; }, {});

  // ---- review
  steps.set(1);
  box.textContent = '';
  const verdict = -bestCp;   // for the side that played the candidate
  const others = Object.entries(scores).filter(([u]) => u !== best && equallyGood(bestCp, scores[u], 8)).map(([u]) => sanOf(fenC, u));
  const pv = ex.replies[best].slice(1, 4);
  fb.board.setArrows([{ from: ex.cand.slice(0, 2), to: ex.cand.slice(2, 4), color: 'blue' }, { from: best.slice(0, 2), to: best.slice(2, 4), color: 'red' },
    ...(ok || ans.uci === best ? [] : [{ from: ans.uci.slice(0, 2), to: ans.uci.slice(2, 4), color: 'yellow' }])]);
  let lesson;
  if (ok) lesson = 'You found it.';
  else if (kind !== yourKind && (kind === 'check' || kind === 'mate')) lesson = 'The strongest reply was a check — and checks come first on the list.';
  else if (kind !== yourKind && kind === 'capture') lesson = 'The strongest reply was a capture. After the checks, look at every capture.';
  else if (kind === 'quiet') lesson = 'The strongest reply was a quiet move with a threat — the hardest kind to see. Ask what each enemy piece attacks after the move.';
  else lesson = 'Right kind of move, wrong one. Compare what each of them wins.';
  add(box, scoreBadge(score),
    h('dl', { class: 'calc-dl' },
      h('dt', null, 'Strongest reply'), h('dd', null, `${sanOf(fenC, best)} — ${KINDS[kind].toLowerCase()}${others.length ? ` (${others.slice(0, 3).join(', ')} also work)` : ''}`),
      h('dt', null, 'Your answer'), h('dd', null, `${ans.san} ${ok ? '✓' : '✗'} — ${KINDS[yourKind].toLowerCase()}`),
      h('dt', null, `So ${candSan} is`), h('dd', null, `${fmtCp(verdict)} for ${side} — ${verdict <= -150 ? 'a mistake' : verdict < 50 ? 'about equal at best' : 'playable'}`),
      pv.length ? h('dt', null, 'Engine line') : null, pv.length ? h('dd', { class: 'calc-line small inline' }, [best, ...pv].map((u, i) => sanOf(fenAfter(fenC, [best, ...pv].slice(0, i)), u)).join(' ')) : null),
    h('p', null, lesson),
    h('div', { class: 'calc-compare' }, miniBoard(fenAfter(fenC, [best]), fb.board.orientation, { label: `After ${candSan} ${sanOf(fenC, best)}` })),
    h('p', { class: 'small calc-concept' }, conceptFor(ex.theme)),
    ratingLine(r, CATS.opp.name));
  const next = h('button', { class: 'btn' }, opts.onDone ? 'Continue' : 'Next position');
  add(box, next);
  await new Promise(rr => next.addEventListener('click', rr, { once: true }));
  if (opts.onDone) return opts.onDone({ score, ms });
  main.textContent = '';
  return run(main, opts);
}
