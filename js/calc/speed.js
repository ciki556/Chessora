// Module E: Calculation speed. Timed sets of ten positions. Accuracy is kept apart from speed, and a wrong
// or late answer scores nothing, so a fast wrong answer can never beat a slower right one:
// right = 0.6 + 0.4 × (time left / time allowed), wrong or out of time = 0.
import { h, shuffle } from '../util.js';
import { store } from '../store.js';
import { Board } from '../board.js';
import { play } from '../fx.js';
import { calcData, scoreMoves, scoreOne, equallyGood, bestOf, sanOf, stage, ratingLine, conceptFor, fenAfter , add } from './core.js';
import { record, rating, CATS } from './rating.js';

export const MODES = {
  rapid: { name: 'Rapid recognition', secs: 10, blurb: 'One-move tactics. Recognise, don\'t calculate.', shift: -250 },
  standard: { name: 'Standard calculation', secs: 30, blurb: 'Short combinations: the first move of a 2–3 move line.', shift: 0 },
  deep: { name: 'Deep calculation', secs: 90, blurb: 'Longer combinations. Calculate to the end before you move.', shift: 150 },
};
const SET = 10;

function pickSet(data, mode) {
  const target = rating('speed') + MODES[mode].shift;
  let pool;
  if (mode === 'rapid') {
    pool = Object.values(data.puzzles.puzzles).flat().filter(p => p[2].split(' ').length === 2)
      .map(p => ({ id: p[0], fen: fenAfter(p[1], [p[2].split(' ')[0]]), sol: p[2].split(' ')[1], r: p[3], themes: p[4] }));
  } else {
    pool = data.tact.filter(t => mode === 'deep' ? t.full.length >= 5 : t.full.length <= 4)
      .map(t => ({ id: t.id, fen: t.fen, sol: t.line[0], r: t.r, themes: t.themes, table: t.steps[0] }));
  }
  pool.sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target));
  return shuffle(pool.slice(0, 60)).slice(0, SET);
}

export async function run(main, opts = {}) {
  const data = await calcData();
  const mode = opts.mode || store.get('calc.speed.mode', 'standard');
  store.set('calc.speed.mode', mode);
  const M = MODES[mode];
  const set = pickSet(data, mode);
  const ui = stage(main, { title: M.name, level: `${M.secs} s a position`, back: opts.back || '#/calc', extra: opts.extra });
  const board = new Board(ui.boardBox, { fen: set[0].fen });
  const bar = h('div', { class: 'calc-timer' }, h('i'));
  ui.boardBox.prepend(bar);
  const box = h('div', { class: 'calc-box' });
  ui.panel.append(box);
  const dots = h('div', { class: 'calc-dots' }, ...set.map(() => h('span')));
  add(box, dots);
  const msg = h('div', { class: 'calc-speed-msg' });
  add(box, msg);
  const results = [];
  const r0 = rating('speed');
  const limit = opts.limitMs ? Date.now() + opts.limitMs : null;

  for (let i = 0; i < set.length; i++) {
    if (limit && Date.now() > limit) break;
    const ex = set[i];
    const side = ex.fen.split(' ')[1] === 'w' ? 'white' : 'black';
    board.setOrientation(side);
    board.setPosition(ex.fen, { animate: false });
    board.setArrows([]); board.clearMarks();
    const game = new (await import('../../vendor/chess.js')).Chess(ex.fen);
    msg.textContent = `${side === 'white' ? 'White' : 'Black'} to play — find the best move.`;
    dots.children[i].className = 'on';
    const t0 = performance.now();
    const ans = await new Promise(res => {
      const tick = () => {
        const left = 1 - (performance.now() - t0) / (M.secs * 1000);
        bar.firstChild.style.width = Math.max(0, left * 100) + '%';
        bar.className = 'calc-timer' + (left < 0.25 ? ' low' : '');
        if (left <= 0) { board.disableMoves(); res(null); return; }
        raf = requestAnimationFrame(tick);
      };
      let raf = requestAnimationFrame(tick);
      board.enableMoves(game, { color: game.turn(), onMove: m => { cancelAnimationFrame(raf); board.disableMoves(); res(m.from + m.to + (m.promotion || '')); } });
    });
    const ms = performance.now() - t0;
    let ok = false;
    if (ans) {
      if (ans === ex.sol) ok = true;
      else if (ex.table) { const s = await scoreMoves(ex.fen, ex.table); ok = equallyGood(s[bestOf(s)], s[ans] ?? -99999); }
      else { const sBest = await scoreOne(ex.fen, ex.sol, {}); const sAns = await scoreOne(ex.fen, ans, {}); ok = equallyGood(sBest, sAns); }
    }
    const score = ok ? 0.6 + 0.4 * Math.max(0, 1 - ms / (M.secs * 1000)) : 0;
    results.push({ ok, ms, ans, ex });
    record('speed', ex.r, score, { m: 'speed', mode, ms: Math.round(ms), ok });
    store.update(`calc.speed.${mode}`, s => ({ n: (s?.n || 0) + 1, ok: (s?.ok || 0) + (ok ? 1 : 0), ms: (s?.ms || 0) + (ok ? ms : 0) }), {});
    dots.children[i].className = ok ? 'ok' : 'no';
    play(ok ? 'right' : 'wrong');
    board.setPosition(fenAfter(ex.fen, [ex.sol]), { lastMove: [ex.sol.slice(0, 2), ex.sol.slice(2, 4)] });
    if (!ok && ans) board.setArrows([{ from: ans.slice(0, 2), to: ans.slice(2, 4), color: 'red' }]);
    msg.textContent = ok ? `✓ ${(ms / 1000).toFixed(1)} s` : ans ? `✗ The move was ${sanOf(ex.fen, ex.sol)}.` : `Time! The move was ${sanOf(ex.fen, ex.sol)}.`;
    msg.className = 'calc-speed-msg ' + (ok ? 'ok' : 'no');
    await new Promise(r => setTimeout(r, ok ? 700 : 1800));
    msg.className = 'calc-speed-msg';
  }

  // ---- summary: accuracy and speed apart
  const n = results.length, right = results.filter(r => r.ok);
  const acc = n ? right.length / n : 0;
  const avg = right.length ? right.reduce((s, r) => s + r.ms, 0) / right.length : 0;
  box.textContent = '';
  add(box, 
    h('div', { class: 'calc-score ' + (acc >= 0.8 ? 'good' : acc >= 0.5 ? 'mid' : 'bad') }, h('b', null, `${right.length}/${n}`), h('small', null, 'correct')),
    h('p', null, h('b', null, 'Accuracy: '), `${Math.round(acc * 100)}%`, '   ', h('b', null, 'Average time when right: '), right.length ? `${(avg / 1000).toFixed(1)} s` : '—'),
    h('p', { class: 'small muted' }, acc < 0.7 ? 'Accuracy first: below 70%, slow down. Speed only counts for right answers.' : avg / 1000 < M.secs * 0.4 ? 'Accurate and quick. Try the next mode up.' : 'Accurate. Speed comes with repetition of the same patterns.'),
    h('div', { class: 'calc-misses' }, ...results.filter(r => !r.ok).slice(0, 4).map(r => h('div', { class: 'small' }, `✗ ${sanOf(r.ex.fen, r.ex.sol)} — ${conceptFor('', r.ex.themes)}`))),
    ratingLine({ after: rating('speed'), delta: rating('speed') - r0 }, CATS.speed.name),
  );
  const next = h('button', { class: 'btn' }, opts.onDone ? 'Continue' : 'Another set');
  add(box, next);
  await new Promise(r => next.addEventListener('click', r, { once: true }));
  if (opts.onDone) return opts.onDone({ score: acc, ms: avg });
  main.textContent = '';
  return run(main, opts);
}
