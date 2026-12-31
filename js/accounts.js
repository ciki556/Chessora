// The linked chess accounts (chess.com, Lichess or both) and their games together, newest first.
import { store } from './store.js';
import * as chesscom from './chesscom.js';
import * as lichess from './lichess.js';

/** [{ site, name, user, key }]. key names the account in saved data: a chess.com account is its bare username, as it was before Lichess games. */
export function accounts() {
  const l = store.get('linked', null), p = store.get('localProf', null), out = [];
  const cc = (l?.chesscom || p?.chesscom_username || '').toLowerCase(), li = (l?.lichess || p?.lichess_username || '').toLowerCase();
  if (cc) out.push({ site: 'chesscom', name: 'chess.com', user: cc, key: cc });
  if (li) out.push({ site: 'lichess', name: 'Lichess', user: li, key: 'lichess:' + li });
  return out;
}
/** One name for the linked accounts together, or null. */
export const playerKey = () => accounts().map(a => a.key).join('+') || null;
/** "chess.com", "Lichess" or "chess.com and Lichess" */
export const siteNames = (list = accounts()) => list.map(a => a.name).join(' and ');

export const gid = g => g.url.split('/').pop();
/** The side the account's owner had. */
export const sideOf = (g, user) => (g.white.username.toLowerCase() === user.toLowerCase() ? 'w' : 'b');

const siteOf = { chesscom, lichess };
export const gamesOf = (acct, opts) => siteOf[acct.site].recentGames(acct.user, opts);
/** Newest games of all linked accounts, each with g.acct. One site failing does not hide the other; both failing throws. */
export async function linkedGames(opts = {}) {
  const list = accounts();
  const got = await Promise.allSettled(list.map(async a => (await gamesOf(a, { ...opts, want: g => (opts.want ? opts.want(Object.assign(g, { acct: a })) : true) })).map(g => Object.assign(g, { acct: a }))));
  if (list.length && got.every(r => r.status === 'rejected')) throw got[0].reason;
  return got.flatMap(r => r.value || []).sort((a, b) => b.end_time - a.end_time).slice(0, opts.max ?? 20);
}
