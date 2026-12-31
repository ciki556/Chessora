// Timed runs and the puzzle streak: one try per puzzle, getting harder with every one solved. The puzzle rating is not touched.
import { sayer } from '../mascot.js';
import { h, plural, fmtClock } from '../util.js';
import { store, touchToday } from '../store.js';
import { solveBoard } from '../widgets.js';
import * as fx from '../fx.js';
import { flame } from '../streak.js';
import * as redo from '../redo.js';

export const MODES = {
  timed3: { title: '3 minutes', text: 'As many as you can. Three misses end it.', secs: 180, lives: 3 },
  timed5: { title: '5 minutes', text: 'The same, with more time to look.', secs: 300, lives: 3 },
  streak: { title: 'Puzzle streak', text: 'No clock. The first miss ends it.', secs: 0, lives: 1 },
};
export const bestOf = id => store.get('pz.best.' + id, 0);
const STEP = 35;                                     // rating points added per solved puzzle

/** What the knight says about a run. */
const cheer = (n, record, id) => (!n ? 'We all start at zero. Again?' : record ? (n === 1 ? 'That is a start!' : id === 'streak' ? `${n} in a row!` : `${n} solved!`) : 'So close. Once more?');

/** rating: the player's puzzle rating; a run starts well below it. */
export function run(main, data, id, rating) {
  const M = MODES[id], wrap = h('div', { class: 'wrap' }), head = h('div', { class: 'row solve-head' }), stage = h('div', { class: 'card solve-card' });
  wrap.append(head, stage);
  main.append(wrap);
  // every puzzle once, with the theme it is filed under
  const all = new Map();
  for (const [cat, l] of Object.entries(data.puzzles)) for (const p of l) if (!all.has(p[0])) all.set(p[0], { p, cat });
  const pool = [...all.values()].sort((a, b) => a.p[3] - b.p[3]);

  let widget = null, tick = 0, wait = 0, end = 0, over = true, solved = 0, lives = M.lives, used, missed, sec = 0;
  const clock = h('span', { class: 'clock on' }), hearts = h('span', { class: 'pill r' }), count = h('span', { class: 'in-row' });
  const back = h('a', { class: 'btn ghost sm', href: '#/puzzles', 'aria-label': 'All puzzles' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'All puzzles'));
  head.append(...[back, h('h2', { style: { margin: 0 } }, M.title), h('span', { class: 'spacer' }), count, M.lives > 1 && hearts, M.secs && clock].filter(Boolean));
  const draw = () => {
    count.replaceChildren(...(id === 'streak' ? [flame(solved > 0)] : []), h('b', null, `${solved} solved`));
    hearts.textContent = `${M.lives - lives} of ${M.lives} misses`;
    if (M.secs) clock.textContent = fmtClock(over ? M.secs * 1000 : end - Date.now());
  };

  function next() {
    widget?.destroy();
    stage.textContent = '';
    const target = Math.min(2800, Math.max(450, rating - (id === 'streak' ? 600 : 450)) + solved * STEP);
    const near = pool.filter(x => !used.has(x.p[0])).map(x => [Math.abs(x.p[3] - target), x]).sort((a, b) => a[0] - b[0]).slice(0, 14);
    const { p, cat } = near[Math.floor(Math.random() * near.length)][1];
    used.add(p[0]);
    widget = solveBoard(stage, { fen: p[1], moves: p[2].split(' '), lead: true, once: true, note: solved }, {
      onResult: r => {
        if (over) return;
        if (r.ok) solved++; else { lives--; missed.push(p); redo.miss(p[0], cat); }
        draw();
        if (r.ok && id === 'streak') fx.combo(count, 1);
        if (lives <= 0) { wait = setTimeout(() => finish(id === 'streak' ? 'That was the end of the streak.' : 'Three misses.'), 900); return; }
        wait = setTimeout(next, r.ok ? 350 : 900);
      },
    });
  }
  function begin() {
    over = false; solved = 0; lives = M.lives; used = new Set(); missed = [];
    end = Date.now() + M.secs * 1000;
    if (M.secs) tick = setInterval(() => { draw(); const s = Math.ceil((end - Date.now()) / 1000); if (s !== sec) { sec = s; if (s >= 0 && s <= 5) fx.lastSeconds(clock, s); } if (Date.now() >= end) finish('Time is up.'); }, 200);
    draw(); next();
  }
  function finish(why) {
    if (over) return;
    over = true;
    clearInterval(tick); clearTimeout(wait); widget?.destroy(); widget = null;
    const best = bestOf(id), record = solved > best;
    if (record) store.set('pz.best.' + id, solved);
    if (solved + missed.length) touchToday('puzzle');
    draw();
    const n = h('b', { class: 'n' }, String(solved));
    fx.play(record ? 'milestone' : 'session', { delay: 250 });
    stage.replaceChildren(h('div', { class: 'pz-end' },
      h('p', { class: 'muted' }, why), h('div', { class: 'kn-row' }, n, sayer(cheer(solved, record, id), { size: 92, face: record ? 'wow' : solved ? 'happy' : 'think' }).el), h('p', null, h('b', null, record ? 'Your best so far!' : `Your best: ${best}`)),
      missed.length ? h('p', { class: 'muted' }, `${plural(missed.length, 'missed puzzle')} will come back tomorrow, so you can take your time with ${missed.length === 1 ? 'it' : 'them'}.`) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: begin }, 'Play again'), h('a', { class: 'btn sec', href: '#/puzzles' }, 'All puzzles'))));
    if (solved) fx.countUp(n, 0, solved, { sound: false });
  }
  stage.append(h('div', { class: 'pz-end' }, h('h2', { style: { marginTop: 0 } }, M.title),
    h('p', null, M.secs ? `Solve as many puzzles as you can in ${M.secs / 60} minutes. You get one try at each, and the third miss ends the run.` : 'Solve puzzles in a row. There is no clock, so check your line before you move: one miss ends the run.'),
    h('p', { class: 'muted' }, `They start easy and get harder. Your puzzle rating stays as it is.${bestOf(id) ? ` Your best: ${bestOf(id)}.` : ''}`),
    h('button', { class: 'btn', onclick: begin }, 'Start')));
  draw();
  return () => { over = true; clearInterval(tick); clearTimeout(wait); widget?.destroy(); };
}
