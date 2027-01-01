// Openings: a search field and a card with a picture for every opening, most popular first. White or Black starts the next line; the card opens to pick a line by hand.
import { h, uciToMove, pieceImg } from '../util.js';
import { picture } from '../pictures.js';
import { loadOpenings, drillSides, sideLines, progress, learned, isDue, openingLearnt, reviewQueue, shortName, sideName } from '../openings.js';
import { videoButton } from '../videos.js';

const open = new Set();   // the cards that are folded out, kept while you train a line and come back
let query = '';           // what was searched for, kept in the same way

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
    toggle, h('div', { class: 'op-sides' }, sideButton(op, data, 'w'), sideButton(op, data, 'b'), videoButton(op.chapter || op.id, op.name, 'op-video')), lines);
  function draw() {
    const on = open.has(op.id);
    el.classList.toggle('open', on); lines.hidden = !on;
    toggle.setAttribute('aria-expanded', on);
    toggle.querySelector('.op-more span').textContent = on ? 'Hide lines' : `${op.lines.length} lines`;
    if (on && !lines.childElementCount) lines.append(...op.lines.map(id => lineRow(data.lines[id])), op.chapter ? h('a', { class: 'op-read', href: '#/book/' + op.chapter }, 'Read the chapter') : '');
  }
  draw();
  return el;
}

/* ------------------------------------------------------------------ search */
/** Other names people look for. */
const ALSO = {
  ruy: 'spanish', petrov: 'russian petroff', scandinavian: 'centre counter', 'early-queen': 'wayward queen parham danvers', reti: 'zukertort', vienna: 'viennese',
  'two-knights': 'prussian', polish: 'sokolsky orangutan', dunst: 'dunst', 'hungarian-opening': 'benko hungarian', 'kings-head': 'gedult', 'jobava-london': 'rapport',
  'queens-pawn-colle': 'koltanowski', 'pseudo-trompowsky': 'pseudo trompowsky', benko: 'volga', larsen: 'nimzowitsch larsen', halloween: 'leipzig', grob: 'spike',
  'sicilian-sveshnikov': 'pelikan', 'sicilian-taimanov': 'paulsen', 'sicilian-kan': 'paulsen', qgd: 'qgd', 'queens-gambit-accepted': 'qga', 'kings-indian': 'kid', 'kings-indian-attack': 'kia',
};
/** Small letters, no accents, British spelling, and only letters and digits. */
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/defense/g, 'defence').replace(/center/g, 'centre').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = s => s.replace(/\d+\s*(\.+|…)/g, ' ').replace(/[+#x]/g, '').trim();
const SAN = /^(O-O(-O)?|0-0(-0)?|[KQRBN]?[a-h]?[1-8]?[a-h][1-8](=[QRBN])?)$/i;

/** How well each opening fits: 0 by its name, 1 by the name of a line in it (or the moves of a line), nothing when it does not. */
function finder(ops, data) {
  const index = ops.map(op => ({ op, name: ' ' + plain(`${op.name} ${ALSO[op.id] || ''}`), moves: bare(op.movesText).split(/\s+/).join(' ').toLowerCase() + ' ',
    lines: op.lines.map(id => ({ name: ' ' + plain(data.lines[id].name), moves: data.lines[id].main.map(p => bare(p.san)).join(' ').toLowerCase() + ' ' })) }));
  return text => {
    const moves = bare(text).split(/\s+/).filter(Boolean);
    if (moves.length && moves.every(m => SAN.test(m))) {
      const want = moves.join(' ').toLowerCase().replace(/0/g, 'o') + ' ';
      return index.map(x => [x.op, x.moves.startsWith(want) ? 0 : x.lines.some(l => l.moves.startsWith(want)) ? 1 : null]).filter(x => x[1] !== null);
    }
    const words = plain(text).split(' ').filter(Boolean), has = s => words.every(w => s.includes(' ' + w));
    return index.map(x => [x.op, has(x.name) ? 0 : x.lines.some(l => has(x.name + l.name)) ? 1 : null]).filter(x => x[1] !== null);
  };
}

export async function render(main) {
  const data = await loadOpenings(), all = Object.values(data.openings), due = reviewQueue(data).length;
  const find = finder(all, data), cards = new Map(all.map(op => [op.id, card(op, data)]));
  const list = h('div', { class: 'op-list' }), status = h('p', { class: 'muted op-found', role: 'status' });
  const input = h('input', { type: 'search', placeholder: 'Search by name or moves', 'aria-label': 'Search openings by name or moves', value: query, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', oninput: () => show() });
  function show() {
    query = input.value;
    const found = query.trim() ? find(query).sort((a, b) => a[1] - b[1]).map(x => x[0]) : all;
    list.replaceChildren(...found.map(op => cards.get(op.id)));
    status.textContent = !query.trim() ? '' : found.length ? `${found.length} opening${found.length === 1 ? '' : 's'}` : 'No opening found. Try another name, or moves such as e4 c5.';
    status.hidden = !status.textContent;
  }
  show();
  main.append(h('div', { class: 'wrap op-page' },
    h('div', { class: 'op-head' }, h('h1', null, 'Openings'), h('p', { class: 'muted' }, 'Pick a colour. The knight shows you the moves, then you play them.')),
    due ? h('a', { class: 'btn', href: '#/train/review' }, `Review ${due} line${due === 1 ? '' : 's'}`) : null,
    h('div', { class: 'op-search' }, input), status, list));
  return null;
}
