// The linked player (chess.com, Lichess or both) and the facts computed from their games (chesscom.gameStats), shared by every page.
// Nothing here belongs to a particular player: without a linked account there are no personal numbers on the site.
import { h, loadJSON } from './util.js';
import { store, dayKey } from './store.js';
import { gameStats, STATS_V } from './chesscom.js';
import { accounts, playerKey, gid } from './accounts.js';

export const COACH_USER = 'ciki_3';             // the account data/coach.json was made from
const STALE = 3 * 24 * 3600 * 1000, RETRY = 10 * 60 * 1000;

/** The linked chess.com username, or null. For "is anything linked" use playerKey() of accounts.js. */
export function linkedUser() { return (store.get('linked', null)?.chesscom || store.get('localProf', null)?.chesscom_username || '').toLowerCase() || null; }

/** The saved facts of the linked player, or null. */
export function myStats() {
  const s = store.get('mystats', null), u = playerKey();
  return u && s && s.user === u && s.v === STATS_V ? s : null;
}
const tell = () => window.dispatchEvent(new Event('chessora-stats'));

export function keepStats(st) { store.set('mystats', { ...st, at: Date.now() }); tell(); }

/** Read the games of the linked accounts again. Also counts, once, the games checked for mistakes before that was kept by month. */
export async function readStats({ onProgress } = {}) {
  const all = store.get('found', {}), seen = {}, coached = [];
  for (const a of accounts()) { const f = all[a.key]; if (f?.done.length && !f.months) seen[a.key] = { ids: new Set(f.done), months: {} }; }
  const st = await gameStats(accounts(), { onProgress, onGame: (a, g) => {
    if (a.key === COACH_USER && g.rules === 'chess') coached.push(g);
    const s = seen[a.key];
    if (s?.ids.has(gid(g))) (s.months[monthOf(g.end_time)] ||= { g: 0, x: 0 }).g++;
  } });
  for (const [key, { months }] of Object.entries(seen)) {
    const f = store.get('found', {})[key];
    if (!f || f.months) continue;
    // only the newest 400 puzzles are kept: months that lost some would look too good
    if (f.puzzles.length >= 400) for (const m in months) if (m <= monthOf(f.puzzles[0].t)) delete months[m];
    for (const p of f.puzzles) if (months[monthOf(p.t)]) months[monthOf(p.t)].x++;
    store.set('found', { ...store.get('found', {}), [key]: { ...f, months } });
  }
  if (coached.length) {   // the games behind data/coach.json, by month
    const c = await loadJSON('data/coach.json'), months = {};
    for (const g of coached.filter(g => dayKey(new Date(g.end_time * 1000)) <= c.asOf).sort((a, b) => b.end_time - a.end_time).slice(0, c.games)) (months[monthOf(g.end_time)] ||= { g: 0, x: 0 }).g++;
    for (const p of c.puzzles) { const m = months[p.game.date.slice(0, 7)]; if (m) m.x++; }
    st.coachMonths = months;
  }
  return st;
}
export const monthOf = t => { const d = new Date(t * 1000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

/** The rating to show first: { value, label, site }, or null. Rapid before the others, chess.com before Lichess. */
export function myRating() {
  if (!playerKey()) return null;
  const now = store.get('rating.rapid', null), first = accounts()[0];
  if (now) return { value: now, label: 'rapid', site: first.name };
  const r = myStats()?.ratings || {};
  for (const k of ['Rapid', 'Blitz', 'Classical', 'Bullet']) for (const a of accounts()) if (r[a.name]?.[k]?.length) return { value: r[a.name][k].at(-1)[1], label: k.toLowerCase(), site: a.name };
  return null;
}

let busy = null, failed = 0;
export const loadingStats = () => busy === playerKey() && !!busy;
/** Read the linked player's games in the background when the facts are missing or a few days old. */
export async function ensureStats() {
  const u = playerKey(), s = myStats();
  if (!u || busy || (s && Date.now() - s.at < STALE) || Date.now() - failed < RETRY) return;
  busy = u;
  try { const st = await readStats(); if (playerKey() === u) keepStats(st); } catch { failed = Date.now(); }
  busy = null;
  tell();
}

/**
 * An element that shows fn(stats) and redraws when the facts arrive. fn returns nodes or null (hidden).
 * none: what to show without a linked account, if anything. always: call fn(null) too while there are no facts.
 */
export function live(fn, { tag = 'div', cls, none, always } = {}) {
  const el = h(tag, cls ? { class: cls } : null);
  let was = false;
  const draw = () => {
    const st = myStats();
    const c = [!st && !playerKey() ? none?.() : !st && none && loadingStats() ? h('p', { class: 'small muted' }, 'Reading your games…') : null, st || always ? fn(st) : null].flat().filter(x => x != null && x !== false);
    el.replaceChildren(...c);
    el.hidden = !c.length;
  };
  const on = () => { if (el.isConnected) was = true; else if (was) { window.removeEventListener('chessora-stats', on); return; } draw(); };
  window.addEventListener('chessora-stats', on);
  ensureStats();
  draw();
  requestAnimationFrame(() => { was = el.isConnected || was; });
  return el;
}

export const linkPrompt = text => h('span', null, h('a', { href: '#/profile' }, 'Link your chess.com or Lichess account'), ' ' + text);
