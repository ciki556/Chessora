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
