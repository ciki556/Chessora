// News: the list, an article and a tournament that is being played. Everything opens inside the app; the source is named at the bottom.
import { h } from '../util.js';
import { articles, liveEvents, eventRound, newsDate, photo, playerName } from '../news.js';

const EVERY = 60000, FIRST = 10;
const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const back = () => h('a', { class: 'nw-back', href: '#/news' }, h('span', { 'aria-hidden': 'true' }, '‹'), 'News');
const source = (...kids) => h('footer', { class: 'nw-src' }, h('b', null, 'Source'), kids);

export async function render(main, [id, arg]) {
  const wrap = h('div', { class: 'wrap nw' + (id ? ' nw-read' : '') });
  main.append(wrap);
  if (id === 'live') return event(wrap, arg);
  const all = await articles();
  const a = id && all.find(x => x.id === id);
  if (a) { article(wrap, a); return null; }
  return list(wrap, all);
}

function list(wrap, [top, ...rest]) {
  const liveAt = h('section', { class: 'nw-live', hidden: true });
  wrap.append(h('h1', null, 'News'), h('div', { class: 'nw-cols' },
    top ? h('a', { class: 'nw-top', href: '#/news/' + top.id }, photo(top.photo), h('b', null, top.title), h('span', null, newsDate(top.date))) : null,
    liveAt,
    rest.length ? h('section', { class: 'nw-latest' }, h('h2', null, 'Latest'), rest.map(a => h('a', { class: 'nw-row', href: '#/news/' + a.id }, h('div', null, h('b', null, a.title), h('span', null, newsDate(a.date))), photo(a.photo)))) : null));
  liveEvents().then(ev => {
    if (!ev.length) return;
    liveAt.append(h('h2', null, 'Live now'), h('div', { class: 'nw-evs' }, ev.map(e => h('a', { class: 'nw-ev', href: '#/news/live/' + e.id }, h('i', { 'aria-hidden': 'true' }), h('div', null, h('b', null, e.name), h('span', null, e.place)), h('span', null, e.round)))));
    liveAt.hidden = false;
  }).catch(err => console.warn('live events', err));   // without them the articles are still there
  return null;
}

function article(wrap, a) {
  const p = a.photo;
  wrap.append(back(), h('article', null, h('figure', null, photo(p, 'big'), h('figcaption', null, p.caption)),
    h('h1', null, a.title), h('p', { class: 'nw-by' }, [newsDate(a.date), a.place].filter(Boolean).join(', ')),
    a.body.map(t => t.startsWith('# ') ? h('h2', null, t.slice(2)) : h('p', null, t)),
    a.table ? [h('h2', null, a.table.title), h('table', { class: 'nw-table' }, h('thead', null, h('tr', null, a.table.head.map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, a.table.rows.map(r => h('tr', null, r.map(x => h('td', null, x))))))] : null,
    source(h('p', null, 'Facts and results: ', out(a.source.url, a.source.name), '. Written by Chessora.'),
      h('p', null, 'Photo: ', out(p.page, p.by), ', ', out(p.licenceUrl, p.licence), ', via Wikimedia Commons. Cropped.'))));
}

function event(wrap, id) {
  const box = h('div', { 'aria-live': 'off' }, h('p', { class: 'muted' }, 'Loading the boards…'));
  let all = false, timer = null, gone = false, last = null;
  wrap.append(back(), box);
  const side = p => h('div', null, h('small', null, p?.title || ''), ' ', playerName(p?.name), ' ', h('small', null, p?.rating || ''));
  const draw = e => {
    last = e;
    const fact = (k, v) => v ? h('div', null, h('dt', null, k), h('dd', null, v)) : null;
    const shown = all ? e.games : e.games.slice(0, FIRST);
    box.replaceChildren(h('h1', null, e.name), h('p', { class: 'nw-by' }, e.place),
      h('dl', { class: 'nw-facts' }, fact(e.on ? 'Now' : 'Round', e.round), fact('Format', e.format), fact('Time', e.time)),
      h('h2', null, 'Boards'),
      e.games.length ? h('ol', { class: 'nw-boards' }, shown.map(g => h('li', null, h('div', null, side(g.players[0]), side(g.players[1])), g.status ? h('b', null, g.status) : h('span', null, e.on ? 'Playing' : '')))) : h('p', { class: 'muted' }, 'No boards yet.'),
      shown.length < e.games.length ? h('button', { class: 'btn sec', type: 'button', onclick: () => { all = true; draw(last); } }, `Show all ${e.games.length} boards`) : '',
      source(h('p', null, 'Event data: ', out(e.url, 'Lichess broadcasts'), '.')));
  };
  const load = async () => {
    try { const e = await eventRound(id); if (!gone) draw(e); } catch (err) {
      console.warn('event', err);
      if (!gone && !last) box.replaceChildren(h('p', null, 'This tournament could not be loaded. Check your connection and try again.'), h('button', { class: 'btn', type: 'button', onclick: load }, 'Try again'));
    }
  };
  load();
  timer = setInterval(() => { if (!document.hidden && last?.on) load(); }, EVERY);
  return () => { gone = true; clearInterval(timer); };
}
