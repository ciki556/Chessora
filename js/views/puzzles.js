// Puzzles from the Lichess puzzle database (CC0), grouped by what they train.
import { stander } from '../mascot.js';
import { h, loadJSON, pick, plural } from '../util.js';
import { store, touchToday, dayKey } from '../store.js';
import * as fx from '../fx.js';
import { solveBoard } from '../widgets.js';
import { PICTURES, picture } from '../pictures.js';
import { flame } from '../streak.js';
import { puzzleScene, modePic } from '../scenes.js';
import { myRating } from '../me.js';
import * as redo from '../redo.js';
import { run, MODES, bestOf } from './puzzlerun.js';

/** Where to start: near the player's own rating when it is known (puzzle ratings run about 200 higher than chess.com's). */
function startRating() { const r = myRating(); return r ? Math.max(500, Math.min(2300, r.value + (r.site === 'chess.com' ? 200 : 0))) : 1000; }

export function puzzleRating() { return Math.round(store.get('pz.rating', null) ?? startRating()); }

export function choose(list, target, seen) {
  const fresh = list.filter(p => seen[p[0]] === undefined);
  const pool = (fresh.length >= 8 ? fresh : list).slice().sort((a, b) => Math.abs(a[3] - target) - Math.abs(b[3] - target));
  return pick(pool.slice(0, 10));
}

export function record(p, catId, firstTry) {
  const r = store.get('pz.rating', null) ?? startRating();
  const n = store.get('pz.n', 0);
  const exp = 1 / (1 + 10 ** ((p[3] - r) / 400));
  const k = n < 30 ? 40 : 24;
  const nr = r + k * ((firstTry ? 1 : 0) - exp);
  store.set('pz.rating', nr);
  store.set('pz.n', n + 1);
  store.set('pz.days.' + dayKey(), Math.round(nr));   // for the graph on the Progress page
  store.set('pz.seen.' + p[0], firstTry ? 1 : 0);
  if (!firstTry) redo.miss(p[0], catId);
  store.update('pz.cat.' + catId, c => ({ n: (c?.n || 0) + 1, ok: (c?.ok || 0) + (firstTry ? 1 : 0) }), null);
  touchToday('puzzle');
  return Math.round(nr - r);
}

function menu(main, data) {
  const wrap = h('div', { class: 'wrap' });
  const n = store.get('pz.n', 0);
  let blind = store.get('pz.blind', false);
  const box = h('div');
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'How to solve' });
  function draw() {
    seg.replaceChildren(...[[false, 'Normal'], [true, 'Blind']].map(([v, label]) => h('button', { type: 'button', class: v === blind ? 'on' : '', 'aria-pressed': String(v === blind), onclick: () => { blind = v; store.set('pz.blind', v); draw(); } }, label)));
    box.replaceChildren(blind ? h('p', { class: 'muted small' }, 'The board stays frozen after the first move, so you follow the line in your head.') : '');
    for (const g of data.groups) {
      const cats = g.cats.filter(c => data.cats[c] && data.puzzles[c]);
      if (!cats.length) continue;
      box.append(h('h2', null, g.title), h('div', { class: 'pz-grid' }, cats.map(cid => {
        const c = data.cats[cid], st = store.get('pz.cat.' + cid);
        return h('a', { class: 'pz-tile', href: `#/puzzles/${cid}${blind ? '/blind' : ''}`, title: c.desc }, h('div', { class: 'p' }, picture(PICTURES[cid], '')),
          h('b', null, c.name), h('span', null, st ? `${st.ok} of ${st.n} first try` : `${data.puzzles[cid].length} puzzles`));
      })));
    }
  }
  draw();
  const back = redo.due().length, wait = redo.waiting();
  const mode = (id, title, text, sub) => h('a', { class: 'card pz-mode', href: '#/puzzles/' + id }, modePic(id), h('b', null, title), h('span', null, text), sub ? h('small', null, sub) : null);
  const modes = h('div', { class: 'pz-modes' },
    mode('redo', 'To redo', back ? `${plural(back, 'puzzle')} you missed ${back === 1 ? 'is' : 'are'} due` : wait ? 'Nothing due today' : 'Puzzles you miss come back here', wait ? `${wait} waiting in all` : 'After 1, 3 and 7 days'),
    Object.entries(MODES).map(([id, m]) => mode(id, m.title, m.text, bestOf(id) ? `Best ${bestOf(id)}` : 'Not played yet')));
  wrap.append(puzzleScene(n, n ? `Rating ${puzzleRating()} · ${n} solved` : `Rating ${puzzleRating()}`),
    h('p', { class: 'small muted scene-p' }, n && n % 12 === 0 ? 'The picture is complete! Your next puzzle starts a new one.' : `Every puzzle adds a piece: ${plural(12 - n % 12, 'more puzzle')} to finish the picture.`), modes, h('h2', null, 'By theme'), seg, box,
    h('p', { class: 'small dim', style: { marginTop: '24px' } }, 'Puzzle ratings are not on the same scale as chess.com ratings.'));
  main.append(wrap);
}

function session(main, data, catId, blind) {
  const cat = data.cats[catId];
  const list = data.puzzles[catId];
  const wrap = h('div', { class: 'wrap' });
  const head = h('div', { class: 'row solve-head' });
  const stage = h('div', { class: 'card solve-card' });
  wrap.append(head, stage);
  main.append(wrap);
  let widget = null, streakN = 0, solved = 0, tried = 0;
  const row = h('span', { class: 'in-row' }), num = h('b'), rate = h('span', { class: 'pill wide' }, 'rating ', num);

  /** d: how much the rating just changed; it counts there once the board has finished celebrating. */
  function drawHead(d) {
    head.textContent = '';
    row.replaceChildren(...(streakN ? [flame(true), `${streakN} in a row`] : tried ? [`${solved} of ${tried}`] : []));
    num.textContent = puzzleRating() - (d || 0);
    head.append(h('a', { class: 'btn ghost sm', href: '#/puzzles', 'aria-label': 'All themes' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'All themes')),
      h('h2', { style: { margin: 0 } }, cat.name + (blind ? ', blind' : '')),
      h('div', { class: 'spacer' }),
      row, rate);
    if (!d) { if (streakN) fx.settled().then(() => fx.combo(row, streakN)); return; }
    const to = puzzleRating(), n = streakN;
    fx.settled().then(() => { if (!rate.isConnected || puzzleRating() !== to) { num.textContent = puzzleRating(); return; } fx.floatBy(rate, d); fx.countUp(num, to - d, to); if (n) fx.combo(row, n); });
  }
  function next() {
    widget?.destroy();
    stage.textContent = '';
    const p = choose(list, puzzleRating(), store.get('pz.seen', {}));
    const meta = h('div', { class: 'small muted', style: { marginTop: '10px' } });
    widget = solveBoard(stage, { fen: p[1], moves: p[2].split(' '), lead: true, blind, hint: cat.desc }, {
      onResult: r => {
        tried++;
        if (r.firstTry) { solved++; streakN++; } else streakN = 0;
        const d = record(p, catId, r.firstTry);
        drawHead(d);
        meta.textContent = '';
        meta.append(`Your rating ${puzzleRating()} (${d >= 0 ? '+' : ''}${d}). Puzzle rating ${p[3]}. Themes: ${p[4].replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase()}`);
      },
      onNext: next,
    });
    stage.append(meta);
  }
  drawHead();
  next();
  return () => widget?.destroy();
}

/** The puzzles that were missed earlier and are due again. They do not change the puzzle rating. */
function redoSession(main, data) {
  const byId = new Map(Object.values(data.puzzles).flat().map(p => [p[0], p]));
  const list = redo.due().filter(x => byId.has(x.id)).slice(0, 20);
  const wrap = h('div', { class: 'wrap' }), head = h('div', { class: 'row solve-head' }), stage = h('div', { class: 'card solve-card' });
  wrap.append(head, stage);
  main.append(wrap);
  let widget = null, i = 0, ok = 0;
  const drawHead = () => head.replaceChildren(h('a', { class: 'btn ghost sm', href: '#/puzzles', 'aria-label': 'All puzzles' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'All puzzles')),
    h('h2', { style: { margin: 0 } }, 'To redo'), h('span', { class: 'spacer' }), ...(list.length ? [h('span', { class: 'pill' }, `${Math.min(i + 1, list.length)} / ${list.length}`), h('span', { class: 'pill g' }, `${ok} first try`)] : []));
  function next() {
    widget?.destroy(); widget = null;
    stage.textContent = '';
    drawHead();
    if (i >= list.length) {
      const more = redo.due().length;
      stage.append(h('div', { class: 'kn-empty' }, h('div', null, h('h2', { style: { marginTop: 0 } }, list.length ? 'Done for now' : 'Nothing to redo today'),
        h('p', { class: 'muted' }, list.length ? `${ok} of ${list.length} solved on the first try. Missed ones are back tomorrow.` : redo.waiting() ? `${plural(redo.waiting(), 'puzzle')} will come back on later days.` : 'When you miss a puzzle, it comes back here after 1, 3 and 7 days.'),
        h('a', { class: 'btn', href: more ? '#/puzzles/redo/' + Date.now() : '#/puzzles' }, more ? `${plural(more, 'more puzzle')} due` : 'Back to the puzzles')),
        stander({ size: 100, face: list.length ? 'happy' : 'sleep' }).el));
      return;
    }
    const { id, cat } = list[i], p = byId.get(id), meta = h('div', { class: 'small muted', style: { marginTop: '10px' } });
    widget = solveBoard(stage, { fen: p[1], moves: p[2].split(' '), lead: true, hint: data.cats[cat]?.desc }, {
      onResult: r => {
        const d = redo.answer(id, r.firstTry);
        if (r.firstTry) ok++;
        touchToday('puzzle');
        drawHead();
        meta.textContent = r.firstTry ? (d ? `Solved. It comes back in ${plural(d, 'day')}.` : 'Solved for good. It will not come back.') : 'It is back tomorrow.';
      },
      onNext: () => { i++; next(); },
    });
    stage.append(meta);
  }
  next();
  return () => widget?.destroy();
}

export async function render(main, args) {
  const data = await loadJSON('data/puzzles.json');
  if (args[0] === 'redo') return redoSession(main, data);
  if (MODES[args[0]]) return run(main, data, args[0], puzzleRating());
  if (args[0] && data.puzzles[args[0]]) return session(main, data, args[0], args[1] === 'blind');
  menu(main, data);
  return null;
}
