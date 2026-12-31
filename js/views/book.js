// The Book: table of contents and chapter reader. Chapter content is generated into data/book.json
// by tools/build_book.py from the texts in sources/ — every fact is footnoted to a source.
import { h, loadJSON, toast } from '../util.js';
import { store, touchToday, dayKey } from '../store.js';
import { Board } from '../board.js';
import { lineViewer, solveBoard } from '../widgets.js';
import { PlaySession } from '../play.js';
import { loadOpenings, lineBlock } from '../openings.js';
import { meBlock } from '../meblocks.js';
import { placement, tickKnown } from './place.js';

export async function loadBook() { return loadJSON('data/book.json'); }

export function citeChip(book, id) {
  const s = book.sources[id];
  if (!s) return h('span', { class: 'cite weak' }, id);
  return h('a', { class: 'cite' + (s.access === 'read' ? '' : ' weak'), href: '#/sources/' + id, title: `${s.author ? s.author + ', ' : ''}${s.title}${s.year ? ' (' + s.year + ')' : ''} — ${s.access === 'read' ? 'read in full' : 'cited, not read in full'}` }, s.short || id);
}

function fnRefs(b) {
  const span = h('span');
  (b.notes || []).forEach((n, i) => span.append(h('sup', { class: i ? 'fn more' : 'fn' }, h('a', { href: '#fn-' + n }, n))));
  return span;
}

function renderBlock(b, book, chapter, cleanups) {
  switch (b.t) {
    case 'p': return h('p', { class: 'bp', html: b.html });
    case 'pq': return h('blockquote', { class: 'bq', html: b.html });
    case 'ul': return h('ul', { class: 'bl' }, b.items.map(i => h('li', { html: i })));
    case 'fig': {
      const f = h('figure', { class: 'bfig' });
      const holder = h('div', { class: 'bfig-board' });
      const bd = new Board(holder, { fen: b.fen, orientation: b.orient || 'white' });
      if (b.arrows) bd.setArrows(b.arrows);
      if (b.marks) bd.setMarks(b.marks);
      f.append(holder, h('figcaption', null, h('b', null, `Diagram ${b.fig}. `), h('span', { html: b.cap || '' })));
      return f;
    }
    case 'h': return h(b.level === 3 ? 'h3' : 'h2', null, b.text);
    case 'me': return meBlock(b.key);
    case 'html': return h('div', { html: b.html });
    case 'note': return h('div', { class: 'note', html: b.html });
    case 'quote': {
      const s = book.sources[b.src] || {};
      const q = h('blockquote', { class: 'src' + (s.kind === 'wikipedia' ? ' wp' : '') });
      q.append(h('div', { html: b.html }));
      const by = h('div', { class: 'by' }, '— ');
      by.append(h('a', { href: '#/sources/' + b.src }, `${s.author ? s.author + ', ' : ''}${s.title || b.src}${s.year ? ' (' + s.year + ')' : ''}`));
      if (b.loc) by.append(', ' + b.loc);
      by.append(' · ' + (s.license || ''));
      if (b.converted) by.append(' · moves converted to modern notation, wording unchanged');
      q.append(by);
      return q;
    }
    case 'points': {
      const wrap = h('div');
      if (b.title) wrap.append(h('h3', null, b.title));
      const ul = h('ul', { class: 'points' });
      for (const it of b.items) {
        const li = h('li', { html: it.html });
        (it.cites || []).forEach(c => li.append(citeChip(book, c)));
        ul.append(li);
      }
      wrap.append(ul);
      return wrap;
    }
    case 'table': {
      const t = h('table', { class: 't' });
      if (b.head) t.append(h('tr', null, b.head.map(x => h('th', { html: x }))));
      for (const r of b.rows) t.append(h('tr', null, r.map(x => h('td', { html: String(x) }))));
      const wrap = h('div', null, t);
      if (b.cap || chapter.prose) { const c = h('div', { class: 'small muted', html: b.cap || '' }); if (chapter.prose) c.append(fnRefs(b)); else (b.cites || []).forEach(x => c.append(citeChip(book, x))); wrap.append(c); }
      return wrap;
    }
    case 'drill':
      return h('a', { class: 'drill-link', href: b.href }, h('img', { src: `img/pieces/${b.icon || 'wN'}.svg`, alt: '' }),
        h('div', null, b.label, h('small', null, b.sub || '')), h('div', { class: 'spacer' }), '▶');
    case 'checklist': {
      const ul = h('ul', { class: 'checklist' });
      b.items.forEach((it, i) => {
        const key = `check.${chapter.id}.${b.id}.${i}`;
        const cb = h('input', { type: 'checkbox' });
        cb.checked = !!store.get(key);
        cb.addEventListener('change', () => store.set(key, cb.checked));
        ul.append(h('li', null, cb, h('div', { html: it })));
      });
      const wrap = h('div', null, ul);
      if (b.resettable) wrap.append(h('button', { class: 'btn ghost sm', onclick: () => { b.items.forEach((_, i) => store.set(`check.${chapter.id}.${b.id}.${i}`, false)); ul.querySelectorAll('input').forEach(x => { x.checked = false; }); } }, 'Clear ticks'));
      return wrap;
    }
    case 'oline': {
      const box = h('div', { class: 'board-block', id: 'line-' + b.line });
      const head = h('div', null, h('div', { class: 'label' }, (b.fig ? `Diagram ${b.fig} · ` : '') + (b.label || '')), h('h4', null, b.title || ''));
      if (b.cap) head.append(h('div', { class: 'cap', html: b.cap }));
      box.append(head);
      const holder = h('div', null, h('div', { class: 'muted small' }, 'Loading the line…'));
      box.append(holder);
      loadOpenings().then(data => {
        holder.textContent = '';
        const w = lineBlock(holder, data.lines[b.line], data);
        cleanups.push(w.destroy);
      }).catch(err => { holder.textContent = 'Could not load the opening data: ' + err.message; });
      return box;
    }
    case 'diagram': case 'line': case 'solve': case 'play': {
      const box = h('div', { class: 'board-block' });
      if (b.fig) box.append(h('div', { class: 'fig-n' }, `Diagram ${b.fig}`));
      const refsInTitle = chapter.prose && b.title && !b.cap;
      if (b.title) box.append(h('h4', null, b.title, refsInTitle ? fnRefs(b) : null));
      const cap = h('div', { class: 'cap' });
      if (b.cap) cap.append(h('span', { html: b.cap }));
      if (chapter.prose) { if (!refsInTitle) cap.append(fnRefs(b)); }
      else (b.cites || (b.src ? [b.src] : [])).forEach(c => cap.append(citeChip(book, c)));
      if (cap.childNodes.length) box.append(cap);
      if (b.t === 'diagram') {
        const side = h('div', { class: 'board-side' });
        const bd = new Board(side, { fen: b.fen, orientation: b.orient || 'white' });
        if (b.arrows) bd.setArrows(b.arrows);
        if (b.marks) bd.setMarks(b.marks);
        if (b.text) side.append(h('div', { class: 'panel', html: b.text }));
        box.append(side);
      } else if (b.t === 'line') lineViewer(box, b);
      else if (b.t === 'solve') {
        const key = `book.solved.${chapter.id}.${b.id}`;
        const w = solveBoard(box, b, { onResult: r => { if (r.ok) store.set(key, r.firstTry ? 2 : Math.max(1, store.get(key, 0))); } });
        cleanups.push(w.destroy);
      } else {
        const holder = h('div');
        const side = h('div', { class: 'board-side' });
        new Board(side, { fen: b.fen || '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', orientation: b.side === 'b' ? 'black' : 'white' });
        const key = `book.played.${chapter.id}.${b.id}`;
        const status = h('div', { class: 'small muted', style: { marginTop: '8px' } }, store.get(key) === 2 ? '✓ Done cleanly before.' : store.get(key) === 1 ? 'Done before, with help — go for a clean run.' : '');
        side.append(h('div', { class: 'panel' },
          h('p', { html: b.task || (b.goal === 'draw' ? 'Defend this position and hold the draw against the engine.' : 'Play this position out against the engine and win it.') }),
          h('button', { class: 'btn', onclick: () => {
            holder.textContent = '';
            const sess = new PlaySession(holder, b, { onDone: r => { store.set(key, r.clean ? 2 : Math.max(1, store.get(key, 0))); touchToday('endgame'); } });
            cleanups.push(() => sess.destroy());
          } }, 'Play it out ▶'), status));
        holder.append(side);
        box.append(holder);
      }
      return box;
    }
    default: return h('div', { class: 'muted small' }, `[unknown block ${b.t}]`);
  }
}

// on phones the body scrolls, on a computer the window
const scroller = () => (document.body.scrollHeight > document.body.clientHeight + 1 && getComputedStyle(document.body).overflowY !== 'visible' ? document.body : document.scrollingElement);
let back = null;   // where a tapped term was read: { hash, y, title }

/** Tapping a term goes to its explanation; a bar at the bottom leads back to the same place. */
function backBar(main) {
  const b = back;
  main.append(h('a', { class: 'btn back-bar', href: b.hash, onclick: () => { back = { ...b, returning: true }; } }, '← Back to ' + b.title));
}

function toc(main, book) {
  const wrap = h('div', { class: 'narrow' });
  const read = store.get('book.read', {});
  const total = book.parts.reduce((n, p) => n + p.chapters.length, 0);
  const done = Object.keys(read).filter(id => book.parts.some(p => p.chapters.some(c => c.id === id))).length;
  wrap.append(h('div', { class: 'hero' },
    h('h1', null, 'The Book'),
    h('p', { class: 'muted', style: { marginBottom: '12px' } }, 'Short chapters with diagrams, from the first moves to the endgame. Read them in order or jump to what you need.'),
    h('div', { class: 'bar' }, h('i', { style: { width: (100 * done / Math.max(1, total)) + '%' } })),
    h('div', { class: 'small muted', style: { marginTop: '6px' } }, `${done} of ${total} chapters read`)));
  const place = store.get('book.place', null), start = book.parts.flatMap(p => p.chapters).find(c => c.id === place?.start);
  if (start && !read[start.id]) wrap.append(h('a', { class: 'card place-start', href: '#/book/' + start.id }, h('span', { class: 'label' }, 'Your starting point'), h('b', null, start.title), h('span', { class: 'muted' }, start.summary)));
  wrap.append(h('button', { class: 'btn ghost sm', onclick: () => { main.textContent = ''; placement(main, book, () => { main.textContent = ''; toc(main, book); }); } }, place?.start ? 'Answer the starting questions again' : 'Find out where to start'));
  let n = 0;
  for (const part of book.parts) {
    wrap.append(h('div', { class: 'toc-part' }, h('h2', null, part.title), h('span', { class: 'muted small' }, part.blurb || '')));
    for (const ch of part.chapters) {
      n++;
      wrap.append(h('a', { class: 'toc-item' + (read[ch.id] ? ' done' : ''), href: '#/book/' + ch.id },
        h('div', { class: 'n' }, read[ch.id] ? '✓' : n),
        h('div', null, h('div', { class: 't' }, ch.title), h('div', { class: 's' }, ch.summary || '')),
        h('div', { class: 'spacer' }), h('span', { class: 'dim small' }, ch.minutes ? ch.minutes + ' min' : '')));
    }
  }
  main.append(wrap);
}

function chapterView(main, book, id, term) {
  const flat = book.parts.flatMap(p => p.chapters.map(c => ({ ...c, part: p })));
  const i = flat.findIndex(c => c.id === id);
  if (i < 0) { toc(main, book); return null; }
  const ch = flat[i];
  const cleanups = [];
  const wrap = h('div', { class: 'narrow chapter' });
  wrap.append(h('div', { class: 'crumbs' }, h('a', { href: '#/book' }, 'The Book'), ' › ' + ch.part.title));
  wrap.append(h('h1', null, ch.title));
  if (ch.summary) wrap.append(h('p', { class: 'lead' }, ch.summary));
  let target = null;
  for (const b of ch.blocks) {
    const el = renderBlock(b, book, ch, cleanups);
    if (term && b.terms?.includes(term)) target = el;
    wrap.append(el);
  }
  wrap.addEventListener('click', e => { if (e.target.closest('a.term')) back = { hash: '#/book/' + ch.id, y: scroller().scrollTop, title: ch.title }; });
  if (ch.prose) {
    wrap.classList.add('prose');
    // footnote links would change the router's hash: scroll instead
    wrap.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#fn-"], a[href^="#fr-"]');
      if (!a) return;
      e.preventDefault();
      const el = document.getElementById(a.getAttribute('href').slice(1));
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.classList.add('flash'); setTimeout(() => el?.classList.remove('flash'), 1200);
    });
    if (ch.notes?.length) {
      const ol = h('ol', { class: 'notes' });
      for (const n of ch.notes) {
        const s = book.sources[n.src] || {};
        ol.append(h('li', { id: 'fn-' + n.n, value: n.n },
          h('a', { href: '#/sources/' + n.src }, `${s.author ? s.author + ', ' : ''}${s.title || n.src}`),
          s.year ? ` (${s.year})` : '', n.loc ? `, ${n.loc}` : '', s.access !== 'cited' ? '' : s.via === 'summary' ? ' — not read; known only from search summaries' : ' — not read; reported in another source of this book', '.'));
      }
      wrap.append(h('div', { class: 'notes-box' }, h('h2', null, 'Notes'), ol));
    }
  }
  // sources used in this chapter
  const used = new Set();
  if (ch.prose) used.clear(); else
  for (const b of ch.blocks) {
    if (b.src) used.add(b.src);
    (b.cites || []).forEach(c => used.add(c));
    (b.items || []).forEach(it => (it.cites || []).forEach(c => used.add(c)));
  }
  if (!ch.prose && used.size) {
    const box = h('div', { class: 'card small', style: { marginTop: '28px' } }, h('div', { class: 'label', style: { marginBottom: '6px' } }, 'Sources for this chapter'));
    for (const sid of used) {
      const s = book.sources[sid]; if (!s) continue;
      box.append(h('div', { style: { marginBottom: '4px' } }, citeChip(book, sid), ` ${s.author ? s.author + ', ' : ''}`, h('i', null, s.title), s.year ? ` (${s.year})` : '', ' — ', h('span', { class: 'muted' }, s.access === 'read' ? 'read in full for this book' : 'cited via the sources above; not read in full')));
    }
    wrap.append(box);
  }
  const isRead = !!store.get('book.read.' + ch.id);
  const btn = h('button', { class: 'btn' + (isRead ? ' sec' : '') }, isRead ? '✓ Read — mark unread' : 'Mark chapter as read');
  btn.addEventListener('click', () => {
    const read = store.get('book.read', {});
    if (read[ch.id]) delete read[ch.id]; else { read[ch.id] = dayKey(); touchToday('book'); toast('Chapter marked as read'); }
    store.set('book.read', read);
    location.hash = flat[i + 1] && read[ch.id] ? '#/book/' + flat[i + 1].id : '#/book/' + ch.id;
    if (!read[ch.id]) { btn.textContent = 'Mark chapter as read'; btn.classList.remove('sec'); }
  });
  wrap.append(h('div', { class: 'chapter-foot' },
    flat[i - 1] ? h('a', { class: 'btn sec', href: '#/book/' + flat[i - 1].id }, '◀ Previous') : null,
    btn,
    flat[i + 1] ? h('a', { class: 'btn sec', href: '#/book/' + flat[i + 1].id }, 'Next: ' + flat[i + 1].title + ' ▶') : null));
  main.append(wrap);
  if (back?.returning && back.hash === '#/book/' + ch.id) { const y = back.y; back = null; requestAnimationFrame(() => requestAnimationFrame(() => { scroller().scrollTop = y; })); }
  else if (term && target) {
    if (back) backBar(main);
    requestAnimationFrame(() => requestAnimationFrame(() => { target.scrollIntoView({ block: 'center' }); target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 1600); }));
  } else back = null;
  return () => cleanups.forEach(fn => { try { fn(); } catch { /* ignore */ } });
}

export async function render(main, args) {
  const book = await loadBook();
  tickKnown(book);   // for a result from before chapters were ticked off
  if (args[0]) return chapterView(main, book, args[0], args[1]);
  // the first visit starts with a few questions, unless the reader has already begun
  if (!store.get('book.place', null) && !Object.keys(store.get('book.read', {})).length) placement(main, book, () => { main.textContent = ''; toc(main, book); });
  else toc(main, book);
  return null;
}
