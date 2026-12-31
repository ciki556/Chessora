// Lichess public API (open to browsers): a player's ratings and games. No password or token is needed.
export async function player(username) {
  let r;
  try { r = await fetch('https://lichess.org/api/user/' + encodeURIComponent(username.trim()), { headers: { Accept: 'application/json' } }); } catch { throw new Error('Could not reach Lichess. Check your connection.'); }
  if (r.status === 404) throw new Error('Lichess has no player with that username.');
  if (r.status === 429) throw new Error('Lichess is limiting requests. Wait a minute and try again.');
  if (!r.ok) throw new Error(`Lichess answered ${r.status}.`);
  const p = await r.json();
  if (p.disabled) throw new Error('That Lichess account is closed.');
  const perf = k => (p.perfs?.[k]?.games ? { rating: p.perfs[k].rating, prov: !!p.perfs[k].prov, games: p.perfs[k].games } : null);
  return {
    username: p.username, title: p.title || null, name: p.profile?.realName || null, country: p.profile?.flag || null,
    joined: p.createdAt || null, url: p.url || `https://lichess.org/@/${p.username}`, games: p.count?.all ?? null, win: p.count?.win ?? 0, loss: p.count?.loss ?? 0, draw: p.count?.draw ?? 0,
    ratings: { rapid: perf('rapid'), blitz: perf('blitz'), bullet: perf('bullet'), classical: perf('classical'), puzzle: perf('puzzle') },
  };
}

/* ------------------------------------------------------------------ games */
const LOST = { mate: 'checkmated', resign: 'resigned', outoftime: 'timeout', timeout: 'abandoned' };
const DRAWN = { stalemate: 'stalemate', outoftime: 'timevsinsufficient', insufficientMaterialClaim: 'insufficient' };
const CLASS = { ultraBullet: 'bullet', correspondence: 'daily' };
const QUERY = 'pgnInJson=true&clocks=true&evals=false&opening=true';

/** A Lichess game in the shape of chess.com's API, which the rest of the site reads. null: aborted or without moves. */
export function toGame(j) {
  if (!j.pgn || !j.moves) return null;
  const drawn = !j.winner;
  const side = c => {
    const p = j.players[c];
    return { username: p.user?.name || (p.aiLevel ? `Stockfish level ${p.aiLevel}` : p.name || 'Anonymous'), rating: p.rating ?? null,
      result: drawn ? DRAWN[j.status] || 'draw' : j.winner === c ? 'win' : LOST[j.status] || 'lost' };
  };
  const acc = c => j.players[c].analysis?.accuracy;
  return {
    site: 'lichess', url: 'https://lichess.org/' + j.id, pgn: j.pgn, rules: j.variant === 'standard' ? 'chess' : j.variant, rated: j.rated,
    time_class: CLASS[j.speed] || j.speed, time_control: j.clock ? `${j.clock.initial}+${j.clock.increment}` : j.daysPerTurn ? `1/${j.daysPerTurn * 86400}` : '',
    end_time: Math.round((j.lastMoveAt || j.createdAt) / 1000), white: side('white'), black: side('black'), opening: j.opening?.name || null,
    ...(acc('white') != null && acc('black') != null ? { accuracies: { white: acc('white'), black: acc('black') } } : {}),
  };
}

async function ask(url, accept, signal) {
  let r;
  try { r = await fetch('https://lichess.org' + url, { headers: { Accept: accept }, signal }); } catch (e) { if (signal?.aborted) throw e; throw new Error('Could not reach Lichess. Check your connection.'); }
  if (r.status === 404) throw new Error('Lichess has no player or game with that name.');
  if (r.status === 429) throw new Error('Lichess is limiting requests. Wait a minute and try again.');
  if (!r.ok) throw new Error(`Lichess answered ${r.status}.`);
  return r;
}

/**
 * The newest standard games, newest first, up to `max`; same rules as recentGames in chesscom.js. Lichess sends about
 * 25 games a second, so they are read as they arrive and the download ends as soon as there are enough. limit: how many to look through.
 */
export function recentGames(username, opts) { const p = last.then(() => readGames(username, opts)); last = p.catch(() => {}); return p; }
let last = Promise.resolve();   // Lichess refuses a second download of games while one is running, so they wait for each other
async function readGames(username, { max = 20, want = () => true, stop = () => false, since = null, speeds = 'ultraBullet,bullet,blitz,rapid,classical,correspondence', limit = 300, onGame } = {}) {
  const ctl = new AbortController(), out = [];
  const r = await ask(`/api/games/user/${encodeURIComponent(username.trim())}?max=${limit}&perfType=${speeds}&${QUERY}${since ? '&since=' + since : ''}`, 'application/x-ndjson', ctl.signal);
  const reader = r.body.getReader(), dec = new TextDecoder();
  let rest = '';
  const take = line => {                                                             // true: enough
    const g = line.trim() && toGame(JSON.parse(line));
    if (!g) return false;
    if (stop(g)) return true;
    if (g.rules === 'chess' && want(g)) { out.push(g); onGame?.(out.length); }
    return out.length >= max;
  };
  for (;;) {
    const { done, value } = await reader.read();
    const lines = (rest + (done ? dec.decode() : dec.decode(value, { stream: true }))).split('\n');
    rest = done ? '' : lines.pop();
    if (lines.some(take)) { ctl.abort(); return out; }
    if (done) return out;
  }
}

/** One game by its id, or null when it is not a standard game. */
export async function gameById(id) {
  const g = toGame(await (await ask(`/game/export/${encodeURIComponent(id)}?${QUERY}`, 'application/json')).json());
  return g?.rules === 'chess' ? g : null;
}

/** Rating by day: { Rapid: [[day number since 1970, rating], …], … } for the last `days` days. */
export async function ratingHistory(username, days = 365) {
  const from = Math.floor(Date.now() / 864e5) - days, out = {};
  for (const { name: raw, points } of await (await ask(`/api/user/${encodeURIComponent(username.trim())}/rating-history`, 'application/json')).json()) {
    const name = raw[0].toUpperCase() + raw.slice(1);   // sent as 'rapid' or 'Rapid'
    if (!['Bullet', 'Blitz', 'Rapid', 'Classical'].includes(name)) continue;
    const l = points.map(([y, m, d, r]) => [Math.floor(Date.UTC(y, m, d) / 864e5), r]).filter(p => p[0] >= from);
    if (l.length) out[name] = l;
  }
  return out;
}
