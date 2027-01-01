// Openings: a card with a picture for every opening. White or Black starts the next line; the card opens to pick a line by hand.
import { h, uciToMove, pieceImg } from '../util.js';
import { live, linkPrompt } from '../me.js';
import { picture } from '../pictures.js';
import { loadOpenings, drillSides, sideLines, progress, learned, isDue, openingLearnt, reviewQueue, shortName, sideName } from '../openings.js';
import { videoButton } from '../videos.js';

const MANY = 5;   // games from which an opening counts as one you meet often
const open = new Set();   // the cards that are folded out, kept while you train a line and come back

/** The position that gives the opening its name, with an arrow for the move that reaches it. */
function shot(op, data) {
  const n = op.movesText.split(/\s+/).filter(t => !/^\d+\.+$/.test(t)).length;
  const want = op.movesText.replace(/\d+\.\s*/g, '').trim();
  const line = op.lines.map(id => data.lines[id]).find(l => l.main.slice(0, n).map(p => p.san).join(' ') === want);
  const p = (line || data.lines[op.lines[0]]).main[n - 1], u = uciToMove(p.uci);
  return picture({ fen: p.fen, flip: op.side === 'b', arrows: [`g:${u.from}${u.to}`] }, `${op.name}: ${op.movesText}`);
}

const knightIcon = s => h('img', { src: pieceImg(s, 'n'), alt: '' });

function sideButton(op, data, s) {
  const ids = sideLines(op, data, s), done = ids.filter(id => learned(id, s)).length;
  const next = ids.find(id => !learned(id, s)) || ids[0];
  return h('a', { class: 'op-go ' + s, href: `#/train/${next}/${s}`, 'aria-label': `${op.name} as ${sideName(s)}, ${done} of ${ids.length} lines learnt` },
    knightIcon(s), h('span', null, sideName(s)), h('small', null, `${done}/${ids.length}`));
}

function lineRow(l) {
  const [name, moves] = shortName(l);
  return h('div', { class: 'op-line' }, h('div', { class: 'nm' }, name, l.trap ? h('span', { class: 'pill r' }, 'trap') : null, moves ? h('small', null, moves) : null),
    ...['w', 'b'].map(s => {
      if (!drillSides(l).includes(s)) return h('span', { class: 'op-pick none' });
      const known = learned(l.id, s), due = known && isDue(l.id, s), state = due ? 'due for review' : known ? 'learnt' : progress(l.id, s) ? 'started' : 'new';
      return h('a', { class: `op-pick ${s}`, href: `#/train/${l.id}/${s}`, title: `${sideName(s)}: ${state}`, 'aria-label': `${name} as ${sideName(s)}, ${state}` },
        knightIcon(s), sideName(s), known ? h('i', { class: due ? 'due' : '' }, due ? '↻' : '✓') : null);
    }));
}

function card(op, data) {
  const lines = h('div', { class: 'op-lines', id: 'lines-' + op.id });
  const toggle = h('button', { type: 'button', class: 'op-fold', 'aria-controls': 'lines-' + op.id, onclick: () => { if (open.has(op.id)) open.delete(op.id); else open.add(op.id); draw(); } },
    h('h2', null, op.name), h('span', { class: 'op-moves' }, op.movesText), h('span', { class: 'op-more' }, h('span', null), h('i', { 'aria-hidden': 'true' })));
  const el = h('div', { class: 'op-card' }, h('div', { class: 'op-pic', onclick: () => toggle.click() }, shot(op, data), openingLearnt(op, data) ? h('b', { title: 'Opening learnt' }, '✓') : null),
    toggle, h('div', { class: 'op-sides' }, sideButton(op, data, 'w'), sideButton(op, data, 'b'), videoButton(op.chapter, op.name, 'op-video')), lines);
  function draw() {
    const on = open.has(op.id);
    el.classList.toggle('open', on); lines.hidden = !on;
    toggle.setAttribute('aria-expanded', on);
    toggle.querySelector('.op-more span').textContent = on ? 'Hide lines' : `${op.lines.length} lines`;
    if (on && !lines.childElementCount) lines.append(...op.lines.map(id => lineRow(data.lines[id])), h('a', { class: 'op-read', href: '#/book/' + op.chapter }, 'Read the chapter'));
  }
  draw();
  return el;
}

export async function render(main) {
  const data = await loadOpenings(), all = Object.values(data.openings);
  const due = reviewQueue(data).length, done = all.filter(op => openingLearnt(op, data)).length;
  main.append(h('div', { class: 'wrap op-page' },
    h('div', { class: 'op-head' }, h('div', null, h('h1', null, 'Openings'), h('p', { class: 'muted' }, 'Pick a colour. The knight shows you the moves, then you play them.')),
      h('div', { class: 'op-count' }, h('b', null, done, h('small', null, ` / ${all.length}`)), h('span', null, 'openings learnt'))),
    due ? h('a', { class: 'btn', href: '#/train/review' }, `Review ${due} line${due === 1 ? '' : 's'}`) : null,
    // the openings the linked player meets most come first; the record in them is hidden until it returns as a paid feature
    live(st => {
      const rec = st?.opening.op || {}, often = all.filter(o => rec[o.id]?.n >= MANY).sort((a, b) => rec[b.id].n - rec[a.id].n);
      const list = ops => h('div', { class: 'op-list' }, ops.map(op => card(op, data)));
      if (!often.length) return list(all);
      return [h('h2', { class: 'op-sec' }, 'From your games'), list(often), h('h2', { class: 'op-sec' }, 'More openings'), list(all.filter(o => !often.includes(o)))];
    }, { always: true, none: () => h('p', { class: 'me-box' }, linkPrompt('to put the openings you meet most at the top.')) })));
  return null;
}
