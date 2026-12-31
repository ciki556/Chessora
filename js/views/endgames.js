// Endgame Trainer: theoretical positions to play out against perfect defence.
import { h, loadJSON } from '../util.js';
import { store, touchToday } from '../store.js';
import { PlaySession } from '../play.js';
import { loadBook, citeChip } from './book.js';
import { endgameScene, thumb } from '../scenes.js';

// a new position every time: what it looks like on its picture
const SAMPLE = { KQK: '8/8/3k4/8/3K1Q2/8/8/8 w - - 0 1', KRK: '8/8/3k4/7R/3K4/8/8/8 w - - 0 1', KRRK: '8/4k3/2R5/6R1/8/4K3/8/8 w - - 0 1' };
const GOAL = { draw: ['b', 'hold'], mate: ['g', 'mate'], win: ['g', 'win'] };
const pic = it => thumb(it.fen || SAMPLE[it.gen], '', it.side === 'b');

export async function render(main, args) {
  const [data, book] = await Promise.all([loadJSON('data/endgames.json'), loadBook()]);
  const all = data.groups.flatMap(g => g.items);
  let session = null;
  const wrap = h('div', { class: 'wrap eg' });
  const done = () => all.filter(it => store.get('eg.' + it.id, 0) === 2).length;
  const head = h('div'), list = h('div', { class: 'eg-list' }), stage = h('div');
  // a phone shows one thing at a time: all positions, or the board of the one that was picked
  const phone = window.matchMedia('(max-width: 900px)').matches, picked = all.find(it => it.id === args[0]);
  const first = picked || all.find(it => store.get('eg.' + it.id, 0) !== 2) || all[0];
  if (!phone) wrap.append(head, h('div', { class: 'eg-cols' }, list, stage));
  else if (picked) wrap.append(h('a', { class: 'eg-back', href: '#/endgames' }, '← All positions'), stage);
  else wrap.append(head, list);
  main.append(wrap);

  function drawHead() {
    head.replaceChildren(endgameScene(`${done()} of ${all.length} mastered`),
      h('div', { class: 'bar eg-bar' }, h('i', { style: { width: (100 * done() / all.length) + '%' } })),
      h('p', { class: 'muted scene-p' }, 'Play a position out against perfect defence. A clean run, with no slips and no hints, masters it.'),
      phone ? h('a', { class: 'eg-next', href: '#/endgames/' + first.id }, h('div', { class: 'p' }, pic(first)),
        h('div', null, h('small', null, 'Up next'), h('b', null, first.title), h('span', { class: 'btn sm' }, 'Play it'))) : '');
  }
  function drawList(activeId) {
    list.replaceChildren(...data.groups.map(g => h('section', null,
      h('h2', null, g.title, h('small', null, `${g.items.filter(it => store.get('eg.' + it.id, 0) === 2).length}/${g.items.length}`)),
      h('div', { class: 'eg-grid' }, g.items.map(it => {
        const st = store.get('eg.' + it.id, 0), [col, word] = GOAL[it.goal];
        return h('a', { class: 'eg-it' + (it.id === activeId ? ' on' : ''), href: '#/endgames/' + it.id, ...(it.id === activeId ? { 'aria-current': 'true' } : {}) },
          h('div', { class: 'p' }, pic(it)),
          h('b', null, it.title), h('span', { class: 'pill ' + col }, word), st ? h('span', { class: 'st' + (st === 2 ? ' done' : ''), role: 'img', 'aria-label': st === 2 ? 'mastered' : 'tried' }, st === 2 ? '✓' : '~') : null);
      })))));
  }
  function open(it) {
    session?.destroy();
    stage.textContent = '';
    const card = h('div', { class: 'card' });
    const cap = h('div', { class: 'cap muted small', style: { marginBottom: '12px' } });
    if (it.about) cap.append(h('span', { html: it.about + ' ' }));
    (it.cites || []).forEach(c => cap.append(citeChip(book, c)));
    if (it.chapter) cap.append(' · ', h('a', { href: '#/book/' + it.chapter }, 'Read the chapter'));
    card.append(h('h2', { style: { marginTop: 0 } }, it.title), cap);
    stage.append(card);
    session = new PlaySession(card, it, {
      onDone: r => {
        store.set('eg.' + it.id, r.clean ? 2 : Math.max(1, store.get('eg.' + it.id, 0)));
        touchToday('endgame');
        drawHead(); drawList(it.id);
        const i = all.indexOf(it);
        if (all[i + 1] && !card.querySelector('.nextbtn')) card.append(h('div', { class: 'controls' }, h('a', { class: 'btn nextbtn', href: '#/endgames/' + all[i + 1].id }, 'Next position ▶')));
      },
    });
    drawList(it.id);
  }
  drawHead();
  if (phone && !picked) drawList(); else open(first);
  return () => session?.destroy();
}
