// Chess news: our own short articles (data/news.json) and the tournaments being played right now (Lichess broadcasts, read live).
import { h, loadJSON } from './util.js';

const API = 'https://lichess.org/api/broadcast', KEEP = 10 * 60 * 1000;
const get = async url => {
  const r = await fetch(url, { headers: { Accept: 'application/json', 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error(`Lichess answered ${r.status}`);
  return r.json();
};

/** The articles, newest first. */
export const articles = async () => (await loadJSON('data/news.json')).articles.slice().sort((a, b) => b.date.localeCompare(a.date));
export const newsDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(Date.now() - new Date(d) < 300 * 864e5 ? {} : { year: 'numeric' }) });

/** "54th Rilton Cup | Rilton Cup" -> "54th Rilton Cup"; "Cracovia | Group A" -> "Cracovia, Group A" */
export function eventName(name) {
  const [a, ...rest] = name.split('|').map(x => x.trim());
  return [a, ...rest.filter(x => x && !a.toLowerCase().includes(x.toLowerCase()))].join(', ');
}
/** The round in English: Lichess may answer in the language of the browser. */
export const roundName = name => { const m = /^[^\d|]*(\d+)[^\d|]*$/.exec(name); return m ? `Round ${m[1]}` : name; };
/** "Sowinski, Pawel" -> "Pawel Sowinski" */
export const playerName = name => String(name || '?').split(', ').reverse().join(' ');

let live = null;
/** Tournaments with a round going on, the biggest first: [{ id, name, place, round }]. */
export async function liveEvents(n = 4) {
  if (!live || Date.now() - live.at > KEEP) {
    const d = await get(API + '/top');
    live = { at: Date.now(), list: (d.active || []).filter(b => b.round?.ongoing && /[a-z]{3}/i.test(b.tour.name))
      .sort((a, b) => (b.tour.tier || 0) - (a.tour.tier || 0))
      .map(b => ({ id: b.round.id, name: eventName(b.tour.name), place: b.tour.info?.location || '', round: roundName(b.round.name) })) };
  }
  return live.list.slice(0, n);
}
/** One round with its boards. */
export async function eventRound(id) {
  const d = await get(`${API}/-/-/${encodeURIComponent(id)}`), i = d.tour.info || {};
  return { name: eventName(d.tour.name), place: i.location || '', round: roundName(d.round.name), on: !!d.round.ongoing, format: i.format || '', time: i.tc || '', url: d.round.url,
    games: (d.games || []).map(g => ({ players: (g.players || []).slice(0, 2), status: g.status === '*' ? '' : g.status || '' })) };
}

export const photo = (p, cls = '') => h('img', { class: 'nw-ph ' + cls, src: p.src, alt: p.alt, loading: 'lazy', decoding: 'async', style: { objectPosition: p.pos || '50% 30%' } });
/** The strip of news on the home page. */
export const newsCards = list => h('div', { class: 'nw-strip' }, list.map(a => h('a', { class: 'nw-card', href: '#/news/' + a.id }, photo(a.photo), h('b', null, a.title), h('span', null, newsDate(a.date)))));
