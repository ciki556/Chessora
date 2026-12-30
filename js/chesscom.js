// chess.com public API (api.chess.com, open to browsers) and "what your games say" for any player.
import { Chess } from '../vendor/chess.js';
import { OPENINGS, MEET, inOpening, meets } from './patterns.js';

const API = 'https://api.chess.com/pub/player/';
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

async function get(url) {
  const r = await fetch(url);
  if (r.status === 404) throw new Error('chess.com has no player with that username.');
  if (r.status === 429) throw new Error('chess.com is limiting requests. Wait a minute and try again.');
  if (!r.ok) throw new Error(`chess.com answered ${r.status}.`);
  return r.json();
}

export async function player(username) {
  const u = encodeURIComponent(username.trim().toLowerCase());
  const [p, s] = await Promise.all([get(API + u), get(API + u + '/stats').catch(() => ({}))]);
  const r = k => s[k]?.last?.rating ?? null;
  const best = k => s[k]?.best?.rating ?? null;
  return {
    username: p.username || username, name: p.name || null, avatar: p.avatar || null, title: p.title || null,
    country: p.country ? p.country.split('/').pop() : null, joined: p.joined || null, url: p.url || `https://www.chess.com/member/${u}`,
    location: p.location || '',
    ratings: { rapid: r('chess_rapid'), blitz: r('chess_blitz'), bullet: r('chess_bullet'), daily: r('chess_daily') },
    best: { rapid: best('chess_rapid'), blitz: best('chess_blitz'), bullet: best('chess_bullet') },
    puzzles: s.tactics?.highest?.rating ?? null,
  };
}

/** Clocks from the PGN movetext, one per half-move ([%clk h:mm:ss.s]), in seconds. */
export function clocks(pgn) {
  const out = [];
  for (const m of pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)) out.push(+m[1] * 3600 + +m[2] * 60 + +m[3]);
  return out;
}

/**
 * The newest standard games, newest first, up to `max`. want(game) says which ones to keep, stop(game) ends the
 * search (games are in time order). One request at a time, as chess.com asks.
 */
export async function recentGames(username, { max = 20, want = () => true, stop = () => false } = {}) {
  const { archives = [] } = await get(API + encodeURIComponent(username.trim().toLowerCase()) + '/games/archives');
  const out = [];
  for (const url of archives.slice().reverse()) {
    const { games = [] } = await get(url);
    for (const g of games.sort((a, b) => b.end_time - a.end_time)) {
      if (stop(g)) return out;
      if (g.rules !== 'chess' || !g.pgn || !want(g)) continue;
      out.push(g);
      if (out.length >= max) return out;
    }
  }
  return out;
}

/** One game, from the point of view of `user`, as one row of facts. */
function readGame(g, user) {
  const white = g.white.username.toLowerCase() === user;
  const my = white ? g.white : g.black, opp = white ? g.black : g.white;
  const c = new Chess();
  try { c.loadPgn(g.pgn); } catch { return null; }
  const hist = c.history({ verbose: true });
  const clk = clocks(g.pgn);
  const me = white ? 'w' : 'b', foe = white ? 'b' : 'w';
  const mat = { w: 39, b: 39 };
  let pieces = 14, lead = 0, myclk = null, endgame = false;
  hist.forEach((m, i) => {
    const them = m.color === 'w' ? 'b' : 'w';
    if (m.captured) { mat[them] -= VAL[m.captured]; if (m.captured !== 'p') pieces--; }
    if (m.promotion) { mat[m.color] += VAL[m.promotion] - 1; pieces++; }
    if (m.color !== me) lead = Math.max(lead, mat[me] - mat[foe]);
    else if (clk[i] != null) myclk = clk[i];
    if (pieces <= 4) endgame = true;
  });
  const res = my.result === 'win' ? 'win' : opp.result === 'win' ? 'loss' : 'draw';
  const tc = String(g.time_control);
  return {
    tc: g.time_class, base: tc.includes('/') ? null : parseInt(tc, 10), white, res, how: res !== 'win' ? my.result : opp.result,
    lead, endgame, plies: hist.length, clk: myclk, final: mat[me] - mat[foe], end: g.end_time, rating: my.rating, sans: hist.slice(0, 12).map(m => m.san),
  };
}

const rec = rs => ({ n: rs.length, w: rs.filter(r => r.res === 'win').length, l: rs.filter(r => r.res === 'loss').length });

/** What the reader plays and meets in the opening, counted over rapid and blitz games. */
function openingFacts(rows) {
  const W = rows.filter(r => r.white), B = rows.filter(r => !r.white);
  const first = rs => { const o = {}; for (const r of rs) if (r.sans[0]) (o[r.sans[0]] ||= []).push(r); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rec(v)])); };
  const op = {}, meet = {};
  for (const id of Object.keys(OPENINGS)) {
    const hit = rows.filter(r => inOpening(r.sans, id));
    if (hit.length) op[id] = { n: hit.length, w: rec(hit.filter(r => r.white)), b: rec(hit.filter(r => !r.white)) };
  }
  for (const id of Object.keys(MEET)) {
    const hit = rows.map(r => [r, meets(r.sans, r.white, id)]).filter(x => x[1]);
    if (!hit.length) continue;
    const next = {};
    for (const [r, k] of hit) if (r.sans[k]) (next[r.sans[k]] ||= []).push(r);
    meet[id] = { ...rec(hit.map(x => x[0])), next: Object.entries(next).map(([m, v]) => [m, rec(v)]).sort((a, b) => b[1].n - a[1].n).slice(0, 4) };
  }
  const d4 = B.filter(r => r.sans[0] === 'd4'), mine = (r, plies) => r.sans.slice(0, plies).filter((_, i) => i % 2);
  return { white: rec(W), black: rec(B), firstW: first(W), firstB: first(B), op, meet,
    d4: { ...rec(d4), nc6: d4.filter(r => mine(r, 6).includes('Nc6')).length, c5: d4.filter(r => mine(r, 10).includes('c5')).length } };
}

/** Results by speed, after a win or a loss, and at the start of a session, over the last 60 rapid and blitz games. */
function habitFacts(rows) {
  const rs = rows.slice().sort((a, b) => a.end - b.end).slice(-60), won = r => r.res === 'win', pair = l => [l.filter(won).length, l.length];
  const H = { games: rs.length, tempo: { rapid: pair(rs.filter(r => r.tc === 'rapid')), blitz: pair(rs.filter(r => r.tc === 'blitz')) }, tilt: { afterLoss: 0, lostAfterLoss: 0, afterWin: 0, lostAfterWin: 0 } };
  const start = [], later = [];
  rs.forEach((r, i) => {
    const p = rs[i - 1];
    if (!p || r.end - p.end > 3600) { start.push(r); return; }        // more than an hour since the last game ended: a new session
    later.push(r);
    if (p.res === 'loss') { H.tilt.afterLoss++; if (r.res === 'loss') H.tilt.lostAfterLoss++; }
    if (p.res === 'win') { H.tilt.afterWin++; if (r.res === 'loss') H.tilt.lostAfterWin++; }
  });
  H.first = { first: pair(start), later: pair(later) };
  const L = rs.filter(r => r.res === 'loss');
  H.resign = { resigned: L.filter(r => r.how === 'resigned').length, losses: L.length, early: null };
  return H;
}

export const STATS_V = 2;   // raise when gameStats returns something new, so saved copies are recomputed

/**
 * Fetch the last `months` monthly archives (chess.com lists only months with games) and compute the facts. onProgress(done, total) while loading.
 */
export async function gameStats(username, { months = 12, onProgress } = {}) {
  const user = username.trim().toLowerCase();
  const { archives = [] } = await get(API + encodeURIComponent(user) + '/games/archives');
  const urls = archives.slice(-months);
  const games = [];
  for (let i = 0; i < urls.length; i++) {
    onProgress?.(i, urls.length);
    games.push(...((await get(urls[i])).games || []));
  }
  onProgress?.(urls.length, urls.length);
  const rows = [];
  for (const g of games) {
    if (g.rules !== 'chess' || !g.pgn || !['rapid', 'blitz'].includes(g.time_class)) continue;
    const r = readGame(g, user);
    if (r) rows.push(r);
    if (rows.length % 50 === 0) await new Promise(res => setTimeout(res));   // keep the page responsive
  }
  const rapid = rows.filter(r => r.tc === 'rapid');
  const L = rapid.filter(r => r.res === 'loss'), D = rapid.filter(r => r.res === 'draw');
  const quick = L.filter(r => ['checkmated', 'resigned'].includes(r.how) && r.clk != null && r.base);
  const share = quick.map(r => r.clk / r.base).sort((a, b) => a - b);
  const from = urls.length ? urls[0].split('/').slice(-2).join('-') : null;
  return {
    v: STATS_V, user, opening: openingFacts(rows), habits: habitFacts(rows), asOf: new Date().toISOString().slice(0, 10), months: urls.length, from,
    counts: { all: rows.length, blitz: rows.length - rapid.length, rapid: rapid.length, w: rapid.filter(r => r.res === 'win').length, l: L.length, d: D.length },
    facts: {
      clockMedianLeft: share.length ? Math.round(100 * share[Math.floor(share.length / 2)]) : null,
      lossesWithHalfClock: share.filter(s => s > 0.5).length, lossesTimed: share.length,
      lossesUnder25: L.filter(r => r.plies < 50).length, losses: L.length,
      blownLeads: L.filter(r => r.lead >= 3).length,
      stalemates: D.filter(r => r.how === 'stalemate').length, insufficient: D.filter(r => r.how === 'insufficient').length,
      drawsWhileAhead: D.filter(r => r.final >= 5).length, draws: D.length,
      mated: L.filter(r => r.how === 'checkmated').length, resigned: L.filter(r => r.how === 'resigned').length,
      flagged: L.filter(r => r.how === 'timeout').length,
      endgames: rapid.filter(r => r.endgame).length,
    },
    trend: rapid.slice().sort((a, b) => a.end - b.end).map(r => [r.end, r.rating]),
  };
}
