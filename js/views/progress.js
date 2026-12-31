// Progress: ratings over time, days trained, serious mistakes per game and the puzzle rating.
import { h, plural } from '../util.js';
import { store, dayKey } from '../store.js';
import { live, loadingStats, myRating } from '../me.js';
import { playerKey } from '../accounts.js';
import { found } from '../finder.js';
import { addDays, streakInfo } from '../streak.js';
import { chart } from '../chart.js';
import { progressScene } from '../scenes.js';

const DAY = 864e5, WEEKS = 16;
const KINDS = { warmup: 'warm-up', puzzle: 'puzzle', book: 'chapter', endgame: 'endgame', opening: 'opening line', vision: 'vision drill', safety: 'blunder check', review: 'review', spar: 'sparring game', coach: 'game against the coach', mistake: 'own mistake', calc: 'calculation drill', masters: 'classic game' };
const at = (t, o) => new Date(t).toLocaleDateString('en-GB', o);
const LONG = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };

/** The first day of every month between two day numbers (days since 1970). */
function months(from, to) {
  const out = [], d = new Date(from * DAY);
  for (let y = d.getUTCFullYear(), m = d.getUTCMonth() + 1; Date.UTC(y, m) / DAY <= to; m++) out.push({ x: Date.UTC(y, m) / DAY, text: at(Date.UTC(y, m), { month: 'short', timeZone: 'UTC' }) });
  return out.length ? out : [{ x: from, text: at(from * DAY, { day: 'numeric', month: 'short', timeZone: 'UTC' }) }];
}
const overTime = (list, label) => chart({ label, cols: ['Day', 'Rating'], xTicks: months(list[0][0], list.at(-1)[0]), points: list.map(([d, r]) => ({ x: d, y: r, name: at(d * DAY, LONG) })) });

function ratings(st) {
  const all = Object.entries(st.ratings || {}).flatMap(([site, r]) => Object.entries(r).map(([type, list]) => ({ id: site + ' ' + type, site, type, list }))).filter(s => s.list.length > 1);
  if (!all.length) return h('p', { class: 'muted' }, 'No rated games in the last year yet. The graph starts after a few games.');
  const sites = new Set(all.map(s => s.site)).size, box = h('div'), seg = h('div', { class: 'seg' });
  const most = all.slice().sort((a, b) => b.list.length - a.list.length)[0];
  const draw = id => {
    const s = all.find(x => x.id === id) || most, first = s.list[0][1], last = s.list.at(-1)[1], high = Math.max(...s.list.map(p => p[1])), d = last - first;
    for (const b of seg.children) { b.classList.toggle('on', b.dataset.id === s.id); b.setAttribute('aria-pressed', String(b.dataset.id === s.id)); }
    box.replaceChildren(h('div', { class: 'pg-now' }, h('b', null, last), h('span', null, `${d > 0 ? `up ${d}` : d < 0 ? `down ${-d}` : 'the same'} since ${at(s.list[0][0] * DAY, LONG)}, highest ${high}`)),
      overTime(s.list, `${s.id} rating, from ${first} to ${last}`));
  };
  for (const s of all) seg.append(h('button', { type: 'button', 'data-id': s.id, onclick: () => { store.set('pg.rating', s.id); draw(s.id); } }, sites > 1 ? s.id : s.type));
  draw(store.get('pg.rating', null));
  return h('div', null, all.length > 1 ? seg : null, box);
}

function calendar() {
  const days = store.get('days', {}), now = new Date(), monday = addDays(now, -((now.getDay() + 6) % 7) - 7 * (WEEKS - 1));
  const total = d => Object.values(days[dayKey(d)] || {}).reduce((s, n) => s + (typeof n === 'number' ? n : 1), 0);
  const grid = h('div', { class: 'tdays', role: 'img' }), note = h('p', { class: 'small muted tdays-note', 'aria-live': 'polite' }, 'Tap a day to see what you did.');
  let trained = 0, lastMonth = -1;
  const head = h('div', { class: 'tdays-m', 'aria-hidden': 'true' });
  for (let w = 0; w < WEEKS; w++) {
    const first = addDays(monday, w * 7), m = first.getMonth();
    head.append(h('span', null, m !== lastMonth ? at(first, { month: 'short' }) : ''));
    lastMonth = m;
    for (let k = 0; k < 7; k++) {
      const d = addDays(first, k), n = total(d), future = dayKey(d) > dayKey(now);
      if (n) trained++;
      const what = Object.entries(days[dayKey(d)] || {}).map(([k2, c]) => plural(typeof c === 'number' ? c : 1, KINDS[k2] || k2)).join(', '), text = `${at(d, { weekday: 'short', day: 'numeric', month: 'short' })}: ${what || 'nothing'}`;
      grid.append(h('i', { class: future ? 'off' : 'l' + (n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : n < 30 ? 3 : 4), title: future ? null : text, onclick: future ? null : () => { note.textContent = text; } }));
    }
  }
  const s = streakInfo();
  grid.setAttribute('aria-label', `Trained on ${trained} days in the last ${WEEKS} weeks`);
  return h('div', null, h('div', { class: 'pg-now' }, h('b', null, trained), h('span', null, `days trained in ${WEEKS} weeks. Streak ${plural(s.now, 'day')}, best ${s.best}.`)),
    h('div', { class: 'tdays-wrap' }, h('div', { class: 'tdays-d', 'aria-hidden': 'true' }, ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map(x => h('span', null, x))), h('div', null, head, grid)), note);
}

function mistakes(st) {
  const by = {};
  for (const src of [found().months, st?.coachMonths || {}]) for (const [m, v] of Object.entries(src)) { const o = (by[m] ||= { g: 0, x: 0 }); o.g += v.g; o.x += v.x; }
  const list = Object.entries(by).filter(([, v]) => v.g >= 3).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-12);
  if (list.length < 2) return h('div', null, h('p', { class: 'muted' }, 'This graph needs three checked games in each of two months. Games are checked on the My Mistakes page, up to ten a day.'), h('a', { class: 'btn sec sm', href: '#/mistakes' }, 'Check my games'));
  const name = m => at(m + '-15', { month: 'long', year: 'numeric' }), last = list.at(-1);
  return h('div', null, h('div', { class: 'pg-now' }, h('b', null, (last[1].x / last[1].g).toFixed(1)), h('span', null, `serious mistakes per game in ${name(last[0])}. Lower is better.`)),
    chart({ kind: 'bar', label: 'Serious mistakes per game by month', cols: ['Month', 'Mistakes per game'], fmt: v => (+v.toFixed(1)).toString(),
      xTicks: list.map(([m], i) => ({ x: i, text: at(m + '-15', { month: 'short' }) })), points: list.map(([m, v], i) => ({ x: i, y: v.x / v.g, name: name(m), more: plural(v.g, 'game') })) }),
    h('p', { class: 'small muted' }, 'A serious mistake is a move that cost at least 20 points of winning chances. Only games that were checked count.'));
}

function puzzles() {
  const list = Object.entries(store.get('pz.days', {})).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, r]) => [Date.parse(d) / DAY, r]);
  if (list.length < 2) return h('div', null, h('p', { class: 'muted' }, 'The graph starts after two days with puzzles.'), h('a', { class: 'btn sec sm', href: '#/puzzles' }, 'Solve puzzles'));
  return h('div', null, h('div', { class: 'pg-now' }, h('b', null, list.at(-1)[1]), h('span', null, 'puzzle rating')), overTime(list, `Puzzle rating, from ${list[0][1]} to ${list.at(-1)[1]}`));
}

export async function render(main) {
  const card = (title, icon, body) => h('section', { class: 'card pg-card' }, h('h2', null, h('img', { src: `img/icons/${icon}.svg`, alt: '' }), title), body);
  const wrap = h('div', { class: 'wrap pg' });
  main.append(wrap);
  const onStats = fn => live(st => fn(st), { always: true });
  wrap.append(live(() => progressScene(myRating()?.value ?? null), { always: true }),
    card('Rating', 'progress', onStats(st => (st ? ratings(st) : playerKey() ? h('p', { class: 'muted' }, loadingStats() ? 'Reading your games…' : 'Your games could not be read just now. Open this page again in a few minutes.') : h('div', null, h('p', { class: 'muted' }, 'Link your chess.com or Lichess account to see your rating over the last year.'), h('a', { class: 'btn', href: '#/profile' }, 'Link an account'))))),
    card('Training days', 'training', calendar()),
    card('Serious mistakes per game', 'mistakes', onStats(mistakes)),
    card('Puzzles', 'puzzles', puzzles()));
  return null;
}
