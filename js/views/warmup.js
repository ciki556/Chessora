// The daily warm-up, one exercise after the other. The exercises are those of the pages they come from, so ratings
// and scores count there too. Progress is kept (js/warmup.js): leave and come back, and it goes on where you stopped.
import { h, loadJSON, pick } from '../util.js';
import { store, touchToday } from '../store.js';
import * as fx from '../fx.js';
import { stander } from '../mascot.js';
import { solveBoard } from '../widgets.js';
import { PARTS, TOTAL, warmState, warmDone, stepAt } from '../warmup.js';
import { safeOrBlunder } from './safety.js';
import { choose, record, puzzleRating } from './puzzles.js';
import { sprint } from './vision.js';
import { run as calculate } from '../calc/tact.js';

export async function render(main) {
  const [safety, pz] = await Promise.all([loadJSON('data/safety.json'), loadJSON('data/puzzles.json')]);
  const head = h('div', { class: 'row solve-head' }), bar = h('div', { class: 'calc-sbar', 'aria-hidden': 'true' }), body = h('div');
  main.append(h('div', { class: 'wrap warm' }, head, bar, body));
  let dead = false, stop = null;

  const drawHead = (at, step) => {
    head.replaceChildren(h('a', { class: 'btn ghost sm', href: '#/', 'aria-label': 'Home' }, h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: 'wide' }, 'Home')),
      h('h2', { style: { margin: 0 } }, step ? step.part.name : 'Warm-up'), h('span', { class: 'spacer' }),
      step ? h('span', { class: 'pill' }, `${at + 1} of ${TOTAL}`) : '');
    bar.replaceChildren(...Array.from({ length: TOTAL }, (_, i) => h('i', { class: i < at ? 'done' : i === at ? 'on' : '', style: { flex: 1 } })));
  };
  const card = cls => { const c = h('div', { class: 'card ' + (cls || '') }); body.append(c); return c; };

  /** The exercise is decided: it counts from now on, even if the page is left before "Next". */
  const decided = result => {
    if (dead) return;
    warmDone(result);
    if (warmState().at >= TOTAL) touchToday('warmup');
  };

  const START = {
    safety() { safeOrBlunder(card(), safety, next, ok => decided(ok ? 1 : 0)); },
    puzzle() {
      const cat = pick(Object.keys(pz.puzzles)), p = choose(pz.puzzles[cat], puzzleRating(), store.get('pz.seen', {}));
      const w = solveBoard(card('solve-card'), { fen: p[1], moves: p[2].split(' '), lead: true, next: 'Continue' }, {
        onResult: r => { record(p, cat, r.firstTry); decided(r.firstTry ? 1 : 0); }, onNext: next,
      });
      stop = () => w.destroy();
    },
    calc() {
      const box = h('div');
      body.append(box);
      calculate(box, { theme: 'all', back: '#/', onDone: r => r }).then(r => { if (!dead) { decided(r.score >= 0.75 ? 1 : 0); next(); } })
        .catch(e => { console.error(e); box.replaceChildren(h('div', { class: 'card' }, h('p', null, 'The calculation puzzle could not be loaded.'), h('button', { class: 'btn', onclick: next }, 'Try again'))); });
    },
    hops() {
      const c = card();
      c.append(h('p', { style: { marginTop: 0 } }, 'What is the smallest number of knight moves from one square to the other? As many as you can in 45 seconds.'),
        h('button', { class: 'btn big', onclick: () => { stop = sprint(c, 'knight', { board: true }, r => { decided(r.score); if (!dead) next(); }); } }, 'Start'));
    },
  };

  function next() {
    stop?.(); stop = null;
    body.textContent = '';
    window.scrollTo(0, 0);
    const { at, res } = warmState(), step = stepAt(at);
    drawHead(at, step);
    if (step) START[step.part.id](); else finished(res);
  }

  function finished(res) {
    let i = 0;
    const rows = PARTS.map(p => { const got = res.slice(i, i += p.n).reduce((a, b) => a + b, 0);
      return h('li', null, h('img', { src: `img/icons/${p.icon}.svg`, alt: '' }), h('span', null, p.n > 1 ? p.many : p.name), h('b', null, p.id === 'hops' ? `${got} right` : `${got} of ${p.n}`)); });
    fx.play('session', { delay: 150 });
    card('warm-end').append(stander({ size: 100, face: 'happy' }).el, h('h2', null, 'Warmed up'), h('ul', null, rows), h('a', { class: 'btn big', href: '#/' }, 'Go on with today'));
  }
  next();
  return () => { dead = true; stop?.(); };
}
