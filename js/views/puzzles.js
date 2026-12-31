// Puzzles from the Lichess puzzle database (CC0), grouped by what they train.
import { h, loadJSON, pick } from '../util.js';
import { store, touchToday } from '../store.js';
import { solveBoard } from '../widgets.js';
import { PICTURES, picture } from '../pictures.js';
import { flame } from '../streak.js';

const START_RATING = 1000;

export function puzzleRating() { return Math.round(store.get('pz.rating', START_RATING)); }

export function choose(list, target, seen) {
  const fresh = list.filter(p => seen[p[0]] === undefined);
  const pool = (fresh.length >= 8 ? fresh : list).slice().sort((a, b) => Math.abs(a[3] - target) - Math.abs(b[3] - target));
  return pick(pool.slice(0, 10));
}

export function record(p, catId, firstTry) {
  const r = store.get('pz.rating', START_RATING);
  const n = store.get('pz.n', 0);
  const exp = 1 / (1 + 10 ** ((p[3] - r) / 400));
  const k = n < 30 ? 40 : 24;
  const nr = r + k * ((firstTry ? 1 : 0) - exp);
  store.set('pz.rating', nr);
  store.set('pz.n', n + 1);
  store.set('pz.seen.' + p[0], firstTry ? 1 : 0);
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
  wrap.append(h('div', { class: 'pz-top' }, h('h1', null, 'Puzzles'), h('span', null, n ? `Rating ${puzzleRating()}, ${n} solved` : `Rating ${puzzleRating()}`)), seg, box,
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

  function drawHead(delta) {
    head.textContent = '';
    head.append(h('a', { class: 'btn ghost sm', href: '#/puzzles', 'aria-label': 'All themes' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'All themes')),
      h('h2', { style: { margin: 0 } }, cat.name + (blind ? ', blind' : '')),
      h('div', { class: 'spacer' }),
      h('span', { class: 'in-row' }, streakN ? flame(true) : null, streakN ? `${streakN} in a row` : tried ? `${solved} of ${tried}` : ''),
      h('span', { class: 'pill wide' }, `rating ${puzzleRating()}${delta != null ? ` (${delta >= 0 ? '+' : ''}${delta})` : ''}`));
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

export async function render(main, args) {
  const data = await loadJSON('data/puzzles.json');
  if (args[0] && data.puzzles[args[0]]) return session(main, data, args[0], args[1] === 'blind');
  menu(main, data);
  return null;
}
