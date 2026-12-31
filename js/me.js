// The linked chess.com player and the facts computed from their games (chesscom.gameStats), shared by every page.
// Nothing here belongs to a particular player: without a linked account there are no personal numbers on the site.
import { h } from './util.js';
import { store } from './store.js';
import { gameStats, STATS_V } from './chesscom.js';

export const COACH_USER = 'ciki_3';             // the account data/coach.json was made from
const STALE = 3 * 24 * 3600 * 1000, RETRY = 10 * 60 * 1000;

export function linkedUser() { return (store.get('linked', null)?.chesscom || store.get('localProf', null)?.chesscom_username || '').toLowerCase() || null; }

/** The saved facts of the linked player, or null. */
export function myStats() {
  const s = store.get('mystats', null), u = linkedUser();
  return u && s && s.user === u && s.v === STATS_V ? s : null;
}
const tell = () => window.dispatchEvent(new Event('chessora-stats'));

export function keepStats(st) { const { trend, ...rest } = st; store.set('mystats', { ...rest, at: Date.now() });
  if (trend?.length && !store.get('rating.rapid', null)) store.set('rating.rapid', trend.at(-1)[1]);
  tell(); }

let busy = null, failed = 0;
export const loadingStats = () => busy === linkedUser() && !!busy;
/** Read the linked player's games in the background when the facts are missing or a few days old. */
export async function ensureStats() {
  const u = linkedUser(), s = myStats();
  if (!u || busy || (s && Date.now() - s.at < STALE) || Date.now() - failed < RETRY) return;
  busy = u;
  try { const st = await gameStats(u); if (linkedUser() === u) keepStats(st); } catch { failed = Date.now(); }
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
    const c = [!st && !linkedUser() ? none?.() : !st && none && loadingStats() ? h('p', { class: 'small muted' }, 'Reading your games from chess.com…') : null, st || always ? fn(st) : null].flat().filter(x => x != null && x !== false);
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

export const linkPrompt = text => h('span', null, h('a', { href: '#/profile' }, 'Link your chess.com account'), ' ' + text);
