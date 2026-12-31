// "Find the move that lost you the game": a player's latest losses on chess.com or Lichess, and the move that decided one.
// Works for anyone with a username: no account is needed. The page is website/demo.html.
import * as chesscom from '../../js/chesscom.js';
import * as lichess from '../../js/lichess.js';

export const SITES = {
  chesscom: { name: 'chess.com', ok: /^[A-Za-z0-9_-]{3,25}$/, url: /^(https?:\/\/)?(www\.)?chess\.com\/(member|stats)\//i },
  lichess: { name: 'Lichess', ok: /^[A-Za-z0-9_-]{2,30}$/, url: /^(https?:\/\/)?(www\.)?lichess\.org\/@\//i },
};
const TYPES = ['rapid', 'blitz', 'daily', 'classical'];   // bullet mistakes say little about how you think
const YEAR = 365 * 24 * 3600, MIN_PLIES = 12;                               // shorter games were abandoned, not lost by a move

/** A username from what was typed: a pasted profile address or an @ is fine. Null when it cannot be one. */
export function cleanName(site, text) {
  const u = text.trim().replace(SITES[site].url, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return SITES[site].ok.test(u) ? u : null;
}

export const sideOf = (g, user) => (g.white.username.toLowerCase() === user.toLowerCase() ? 'w' : 'b');
const plies = pgn => { const n = [...pgn.replace(/^\[.*\]\s*$/gm, '').replace(/\{[^}]*\}/g, '').matchAll(/(\d+)\.(?!\.)/g)].at(-1); return n ? 2 * Number(n[1]) : 0; };
export const isLoss = (g, user) => (sideOf(g, user) === 'w' ? g.black : g.white).result === 'win' && TYPES.includes(g.time_class) && plies(g.pgn) >= MIN_PLIES;

/** The latest losses, newest first. */
export async function losses(site, user, max = 8) {
  if (site === 'lichess') return lichess.recentGames(user, { max, limit: 40, speeds: 'rapid,blitz,classical,correspondence', want: g => isLoss(g, user) });
  const old = Date.now() / 1000 - YEAR;
  let games;
  try { games = await chesscom.recentGames(user, { max, want: g => isLoss(g, user), stop: g => g.end_time < old }); } catch (e) {
    // a blocked request, or a web page where the games should be
    throw e instanceof TypeError || e instanceof SyntaxError ? new Error('Could not read the games from chess.com. Wait a minute and try again.') : e;
  }
  return games;
}

/**
 * The one mistake (from analyzeGame) that lost the game: the last time the player still had a fair chance and
 * threw it away. Without such a moment, the mistake that cost the most. Null when there was no big mistake.
 */
export function decisive(mistakes) {
  return mistakes.filter(p => p.winBefore >= 40 && p.winAfter <= 35).at(-1)
    || mistakes.reduce((a, p) => (!a || p.winBefore - p.winAfter > a.winBefore - a.winAfter ? p : a), null);
}
