// Module D: Calculation efficiency. Choose up to three candidate moves, find the strongest reply to each,
// judge the result, and decide when you have seen enough. Scored on the move you finally choose, whether
// the best move was among your candidates, whether you found the critical replies, how well you judged
// the positions, and whether you stopped at the right time (neither too early nor long after the answer
// was clear). Every legal move in each position was scored by Stockfish in advance (data/calc.json).
import { h } from '../util.js';
import { store } from '../store.js';
import { linkedUser, COACH_USER } from '../me.js';
import { calcData, FrozenBoard, sanOf, sanLine, fenAfter, scoreOne, equallyGood, bestOf, judgeOf, JUDGE, fmtCp, moveKind,
  stage, stepper, scoreBadge, ratingLine, miniBoard, conceptFor , add } from './core.js';
import { record, rating, choose, markSeen, CATS } from './rating.js';
import { moveIds } from '../ids.js';

const MAXC = 3;
const JIDX = Object.fromEntries(JUDGE.map((j, i) => [j[0], i]));

function waitClick(el) { return new Promise(r => el.addEventListener('click', r, { once: true })); }
function choice(box, question, options) {
  return new Promise(resolve => {
    const row = h('div', { class: 'calc-choices' });
    for (const [val, label, cls] of options) {
      const b = h('button', { class: 'btn ' + (cls || 'sec') }, label);
      b.addEventListener('click', () => { row.remove(); q.remove(); resolve(val); });
      row.append(b);
    }
    const q = h('p', { class: 'calc-q' }, question);
    add(box, q, row);
  });
}

export async function run(main, opts = {}) {
  const data = await calcData();
  moveIds('calc.seen.eff', new Set(data.eff.map(x => x.id)), 'g:');
  const ex = opts.ex || choose(data.eff, rating('eff'), e => e.r, 'calc.seen.eff');
  markSeen('calc.seen.eff', ex.id);
  window.__calcEx = ex;   // read by the browser tests
  const scores = Object.fromEntries(Object.entries(ex.moves).map(([u, v]) => [u, v[0]]));
  const best = bestOf(scores), bestCp = scores[best];
  const side = ex.fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const other = side === 'White' ? 'Black' : 'White';

  const ui = stage(main, { title: 'Calculation efficiency', level: `${side} to play · difficulty ${ex.r}`, back: opts.back || '#/calc', extra: opts.extra });
  const steps = stepper(['Candidates', 'Calculate', 'Decide', 'Review']);
  ui.panel.append(steps.el);
  const fb = new FrozenBoard(ui.boardBox, ex.fen);
  const box = h('div', { class: 'calc-box' });
  ui.panel.append(box);
  const t0 = Date.now();
  if (ex.src === 'yours' && linkedUser() === COACH_USER) add(box, h('div', { class: 'pill o', style: { marginBottom: '8px' } }, 'From your games'));

  // ---------------- 1. candidates
  steps.set(0);
  const cands = [];
  const list = h('div', { class: 'calc-cands' });
  const done = h('button', { class: 'btn' }, 'Calculate these');
  done.disabled = true;
  const intro = h('p', { class: 'calc-q' }, `${side} to play. Which moves deserve a look? Enter up to ${MAXC} candidates on the board.`);
  const tip = h('p', { class: 'small muted' }, 'Click a piece, then its square. The pieces will not move. Start with the forcing moves — checks, captures, threats — but list only moves you would really consider.');
  add(box, intro, tip, list, done);
  const drawCands = () => {
    list.textContent = '';
    cands.forEach((c, i) => {
      const x = h('button', { class: 'chipx', title: 'Remove' }, '×');
      x.addEventListener('click', () => { cands.splice(i, 1); drawCands(); fb.board.setArrows(cands.map(arrow)); askNext(); });
      list.append(h('span', { class: 'calc-cand' }, `${i + 1}. ${c.san}`, x));
    });
    done.disabled = !cands.length;
    done.textContent = cands.length >= MAXC ? 'Calculate these' : cands.length ? `Calculate ${cands.length === 1 ? 'this one' : 'these'}` : 'Calculate these';
  };
  const arrow = (c, i) => ({ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), color: ['blue', 'green', 'yellow'][i % 3] });
  const askNext = () => {
    if (cands.length >= MAXC) { fb.stop(); return; }
    fb.ask((uci, san) => {
      if (!cands.some(c => c.uci === uci)) cands.push({ uci, san });
      fb.board.setArrows(cands.map(arrow));
      drawCands();
      askNext();
    });
  };
  askNext();
  await waitClick(done);
  fb.stop();
  const candMs = Date.now() - t0;

  // ---------------- 2. calculate each candidate
  steps.set(1);
  box.textContent = '';
  const calc = [];       // { uci, san, reply, replySan, judge }
  let stoppedEarly = false;
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    box.textContent = '';
    fb.board.setArrows([{ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), color: 'blue' }]);
    fb.mind.load(ex.fen);
    fb.mind.move({ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), promotion: c.uci[4] });
    const fenC = fb.mind.fen();
    const entry = { ...c, fenC };
    add(box, h('div', { class: 'label' }, `Candidate ${i + 1} of ${cands.length}`), h('div', { class: 'calc-line' }, c.san));
    if (fb.mind.isCheckmate()) {
      entry.mate = true;
      add(box, h('p', null, 'That is checkmate — no reply exists.'));
    } else if (fb.mind.isStalemate() || fb.mind.isDraw()) {
      entry.drawn = true;
      add(box, h('p', null, 'That ends the game in a draw — there is no reply.'));
    } else {
      add(box, h('p', { class: 'calc-q' }, `What is ${other}'s strongest reply to ${c.san}? Enter it on the board.`),
        h('p', { class: 'small muted' }, 'Look at checks first, then captures, then threats — for the opponent this time.'));
      const r = await new Promise(res => fb.ask((uci, san) => res({ uci, san })));
      entry.reply = r.uci; entry.replySan = r.san;
      fb.board.setArrows([{ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), color: 'blue' }, { from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), color: 'red' }]);
      add(box, h('div', { class: 'calc-line small' }, `${c.san} ${r.san}`));
    }
    entry.judge = await choice(box, `How does the position look for ${side} after ${c.san}${entry.replySan ? ' ' + entry.replySan : ''}?`,
      JUDGE.map(([k, label]) => [k, label]));
    calc.push(entry);
    if (i < cands.length - 1) {
      const more = await choice(box, 'Do you need to calculate the next candidate?', [['more', `Yes — check ${cands[i + 1].san}`], ['stop', 'No — I have seen enough', 'sec']]);
      if (more === 'stop') { stoppedEarly = true; break; }
    }
  }

  // ---------------- 3. decide
  steps.set(2);
  box.textContent = '';
  fb.board.setArrows(calc.map(arrow));
  const final = await choice(box, 'Which move do you play?', calc.map(c => [c.uci, c.san, 'sec']));
  const ms = Date.now() - t0;

  // ---------------- 4. score (the engine may need a moment for replies that were not the main line)
  steps.set(3);
  box.textContent = '';
  add(box, h('p', { class: 'muted' }, 'Checking your lines with the engine…'));
  for (const e of calc) {
    e.cp = scores[e.uci];
    e.good = equallyGood(bestCp, e.cp);
    e.kind = moveKind(ex.fen, e.uci);
    e.bestReply = ex.moves[e.uci].length > 1 ? ex.moves[e.uci][1] : null;
    if (e.reply) {
      const oppBest = -e.cp;
      const cp = e.reply === e.bestReply ? oppBest : await scoreOne(e.fenC, e.reply, {});
      e.replyCp = cp;
      e.replyOK = e.reply === e.bestReply || equallyGood(oppBest, cp, 8);
    } else e.replyOK = true;
    e.engineJudge = judgeOf(e.cp);
    const d = Math.abs(JIDX[e.judge] - JIDX[e.engineJudge]);
    e.judgeScore = d === 0 ? 1 : d === 1 ? 0.5 : 0;
  }
  const chosen = calc.find(e => e.uci === final);
  const finalOK = chosen.good;
  const finalNear = !finalOK && bestCp - chosen.cp <= 100;
  const bestIn = cands.some(c => equallyGood(bestCp, scores[c.uci]));
  const irrelevant = cands.filter(c => scores[c.uci] < bestCp - 300 && moveKind(ex.fen, c.uci) === 'quiet' && c.uci !== ex.tempt);
  // over-calculation: carried on after a candidate that was clearly winning and was judged so
  let overcalc = 0;
  const clearIdx = calc.findIndex(e => e.good && e.cp >= 300 && JIDX[e.judge] <= JIDX.better && e.replyOK);
  if (clearIdx >= 0) overcalc = calc.length - 1 - clearIdx;
  const undercalc = !finalOK && (cands.length === 1 || stoppedEarly);
  const tempted = ex.tempt && calc.find(e => e.uci === ex.tempt);
  const refuted = tempted && tempted.replyOK && JIDX[tempted.judge] >= JIDX.equal;
  const missedRefutation = tempted && !tempted.replyOK;

  const parts = {
    move: finalOK ? 1 : finalNear ? 0.5 : 0,
    cands: bestIn ? 1 : 0,
    replies: calc.length ? calc.reduce((s, e) => s + (e.replyOK ? 1 : 0), 0) / calc.length : 0,
    judge: calc.reduce((s, e) => s + e.judgeScore, 0) / calc.length,
    economy: Math.max(0, 1 - 0.5 * overcalc - (irrelevant.length ? 0.5 : 0) - (undercalc ? 1 : 0)),
  };
  const score = 0.40 * parts.move + 0.15 * parts.cands + 0.20 * parts.replies + 0.15 * parts.judge + 0.10 * parts.economy;
  const diff = ex.r;
  const res = record('eff', diff, score, { m: 'eff', ms, candMs, n: cands.length, overcalc, undercalc, parts });
  const withReply = calc.filter(e => e.reply);
  if (withReply.length) record('opp', diff, parts.replies, { m: 'eff', ms });
  store.update('calc.eff.flags', f => ({ over: (f?.over || 0) + (overcalc ? 1 : 0), under: (f?.under || 0) + (undercalc ? 1 : 0), n: (f?.n || 0) + 1 }), {});

  // ---------------- review
  box.textContent = '';
  const bestLine = [best, ...ex.moves[best].slice(1, 5)];
  const flags = [];
  if (!bestIn) flags.push(['bad', `The best move, ${sanOf(ex.fen, best)}, was not among your candidates.`]);
  if (missedRefutation) flags.push(['bad', `${tempted.san} looks tempting, but ${sanOf(tempted.fenC, tempted.bestReply)} refutes it — you did not find that reply.`]);
  if (refuted) flags.push(['good', `You found the answer to the tempting ${tempted.san}: ${sanOf(tempted.fenC, tempted.bestReply)}.`]);
  if (overcalc) flags.push(['warn', `You had already found a winning move and judged it correctly, then calculated ${overcalc} more. You could have stopped.`]);
  if (undercalc) flags.push(['warn', cands.length === 1 ? 'You looked at one move only, and it was not the best. A second candidate would have found it.' : 'You stopped before checking the candidate that mattered.']);
  if (irrelevant.length) flags.push(['warn', `${irrelevant.map(c => c.san).join(', ')}: a quiet move that loses ground — not worth the time it costs to calculate.`]);
  if (!overcalc && !undercalc && finalOK && !irrelevant.length) flags.push(['good', 'Efficient: you found a good move and stopped when the position was clear.']);
  if (ex.kind === 'several' && finalOK) flags.push(['good', 'Several moves were good here; yours is one of them.']);

  const rows = calc.map(e => h('tr', { class: e.uci === final ? 'chosen' : '' },
    h('td', null, h('b', null, e.san), e.uci === final ? ' ✓' : ''),
    h('td', null, e.mate ? 'mate' : e.drawn ? '—' : h('span', { class: e.replyOK ? 'ok' : 'no' }, e.replySan || ''), !e.replyOK && e.bestReply ? h('span', { class: 'muted' }, ` → ${sanOf(e.fenC, e.bestReply)}`) : null),
    h('td', null, h('span', { class: e.judgeScore === 1 ? 'ok' : e.judgeScore ? 'half' : 'no' }, JUDGE[JIDX[e.judge]][1]), e.judgeScore < 1 ? h('span', { class: 'muted' }, ` → ${JUDGE[JIDX[e.engineJudge]][1]}`) : null),
    h('td', { class: 'num' }, fmtCp(e.cp))));
  const afterYours = chosen.bestReply ? fenAfter(ex.fen, [chosen.uci, chosen.bestReply]) : fenAfter(ex.fen, [chosen.uci]);
  const afterBest = ex.moves[best].length > 1 ? fenAfter(ex.fen, [best, ex.moves[best][1]]) : fenAfter(ex.fen, [best]);
  const orient = fb.board.orientation;
  fb.board.setArrows([{ from: best.slice(0, 2), to: best.slice(2, 4), color: 'green' }, ...(final !== best ? [{ from: final.slice(0, 2), to: final.slice(2, 4), color: finalOK ? 'blue' : 'red' }] : [])]);
  add(box, 
    scoreBadge(score),
    h('p', null, h('b', null, 'Best move: '), sanOf(ex.fen, best), ` (${fmtCp(bestCp)}) — `, h('span', { class: 'calc-line small inline' }, sanLine(ex.fen, bestLine))),
    h('p', null, h('b', null, 'You played: '), chosen.san, ` (${fmtCp(chosen.cp)})`, finalOK ? ' — as good as the best.' : finalNear ? ' — close, but not the best.' : ''),
    h('table', { class: 'calc-table' }, h('thead', null, h('tr', null, h('th', null, 'Candidate'), h('th', null, 'Your reply → strongest'), h('th', null, 'Your verdict → engine'), h('th', { class: 'num' }, 'Eval'))), h('tbody', null, ...rows)),
    h('ul', { class: 'calc-flags' }, ...flags.map(([c, t]) => h('li', { class: c }, t))),
    h('div', { class: 'calc-compare' },
      miniBoard(afterYours, orient, { label: `After ${chosen.san}${chosen.bestReply ? ' ' + sanOf(chosen.fenC, chosen.bestReply) : ''}` }),
      miniBoard(afterBest, orient, { label: `After ${sanOf(ex.fen, best)}${ex.moves[best].length > 1 ? ' ' + sanOf(fenAfter(ex.fen, [best]), ex.moves[best][1]) : ''}` })),
    h('p', { class: 'small calc-concept' }, conceptFor(ex.theme)),
    h('div', { class: 'calc-parts small muted' }, `Move ${Math.round(parts.move * 100)}% · candidates ${Math.round(parts.cands * 100)}% · replies ${Math.round(parts.replies * 100)}% · judgement ${Math.round(parts.judge * 100)}% · economy ${Math.round(parts.economy * 100)}% · ${Math.round(ms / 1000)} s`),
    ratingLine(res, CATS.eff.name),
  );
  const next = h('button', { class: 'btn' }, opts.onDone ? 'Continue' : 'Next position');
  add(box, next);
  await waitClick(next);
  const out = { score, ms };
  if (opts.onDone) return opts.onDone(out);
  main.textContent = '';
  return run(main, opts);
}

export const stats = () => ({ rating: rating('eff'), flags: store.get('calc.eff.flags', { over: 0, under: 0, n: 0 }) });
