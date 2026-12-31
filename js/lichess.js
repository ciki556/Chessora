// Lichess public API (open to browsers): one player's ratings. No password or token is needed.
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

const RESULTS = { mate: 'checkmated', resign: 'resigned', outoftime: 'timeout' };
/** A Lichess game in the shape of a chess.com one, so everything that reads games works with both. */
export function asGame(g) {
  const side = c => {
    const p = g.players?.[c] || {};
    return { username: p.user?.name || (p.aiLevel ? `Stockfish level ${p.aiLevel}` : 'Anonymous'), rating: p.rating ?? '?',
      result: g.winner === c ? 'win' : g.winner ? RESULTS[g.status] || 'lose' : 'draw' };
  };
  return { url: 'https://lichess.org/' + g.id, pgn: g.pgn, rules: g.variant === 'standard' ? 'chess' : g.variant, white: side('white'), black: side('black'),
    end_time: Math.round((g.lastMoveAt || g.createdAt) / 1000), time_class: g.speed, time_control: g.clock ? `${g.clock.initial}+${g.clock.increment}` : '-' };
}

/** The newest finished standard games, newest first. */
export async function recentGames(username, { max = 40 } = {}) {
  const q = new URLSearchParams({ max, perfType: 'rapid,blitz,classical,correspondence', pgnInJson: 'true', clocks: 'true', finished: 'true' });
  let r;
  try { r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(username.trim())}?${q}`, { headers: { Accept: 'application/x-ndjson' } }); } catch { throw new Error('Could not reach Lichess. Check your connection.'); }
  if (r.status === 404) throw new Error('Lichess has no player with that username.');
  if (r.status === 429) throw new Error('Lichess is limiting requests. Wait a minute and try again.');
  if (!r.ok) throw new Error(`Lichess answered ${r.status}.`);
  return (await r.text()).split('\n').filter(l => l.trim()).map(l => asGame(JSON.parse(l))).filter(g => g.rules === 'chess' && g.pgn);
}
