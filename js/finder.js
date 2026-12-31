// Runs the game analyzer in the background on the linked accounts and keeps what it finds.
// Stored per account under 'found': { [key]: { done: [game ids], puzzles: [...], ms, n, months: { 'YYYY-MM': { g: games, x: puzzles } } } }.
import { store, dayKey } from './store.js';
import { accounts, playerKey, linkedGames, gid } from './accounts.js';
import { Engine, engineBusy } from './engine.js';
import { analyzeGame } from './analyze.js';
import { sleep, loadJSON } from './util.js';
import { linkedUser, COACH_USER, monthOf } from './me.js';

export const PER_DAY = 10;                          // games a day, counted on the player's own calendar
const KEEP = 400;                                   // newest puzzles kept, so the browser's storage never fills up
const TYPES = ['rapid', 'blitz', 'classical', 'daily'];          // bullet mistakes say little about how you think

const foundIn = key => store.get('found', {})[key] || { done: [], puzzles: [], ms: 0, n: 0, months: {} };
/** What was found in the games of all linked accounts together. */
export function found() {
  const l = accounts().map(a => foundIn(a.key)), months = {};
  for (const f of l) for (const [m, v] of Object.entries(f.months || {})) { const s = (months[m] ||= { g: 0, x: 0 }); s.g += v.g; s.x += v.x; }
  return { done: l.flatMap(f => f.done), puzzles: l.flatMap(f => f.puzzles).sort((a, b) => a.t - b.t), ms: l.reduce((s, f) => s + f.ms, 0), n: l.reduce((s, f) => s + f.n, 0), months };
}
function save(key, fn) { store.update('found', all => ({ ...(all || {}), [key]: fn(foundIn(key)) }), {}); }

/** How many games can still be checked today. */
export function leftToday() { const d = store.get('gamesDay', null); return d?.day === dayKey() ? Math.max(0, PER_DAY - d.n) : PER_DAY; }

/** The puzzles made on the last day games were checked (today's, right after a run): those games are the last ones in 'done'. */
export function latestPuzzles() {
  const d = store.get('gamesDay', null), f = found();
  if (!d?.n) return [];
  const ids = new Set(d.ids || f.done.slice(-d.n));   // days saved before 'ids' existed had one account
  return f.puzzles.filter(p => ids.has(gid(p.game)));
}

export const job = { state: 'idle', key: null, i: 0, total: 0, part: 0, added: 0, error: null };
const tell = () => window.dispatchEvent(new Event('chessora-finder'));
let stopped = false, engine = null;
export function stop() { stopped = true; if (job.state === 'running') { job.state = 'stopping'; tell(); } }

/** Look through games not seen yet, newest first, as many as today's allowance has left. skip(game): already covered elsewhere. */
export async function start({ skip = () => false } = {}) {
  const max = leftToday(), key = playerKey();
  if (!max || !key || job.state === 'running' || job.state === 'stopping') return;
  stopped = false;
  Object.assign(job, { state: 'running', key, i: 0, total: 0, part: 0, added: 0, error: null });
  tell();
  try {
    const seen = new Set(found().done);
    const games = await linkedGames({ max, want: g => TYPES.includes(g.time_class) && !seen.has(gid(g)) && !skip(g) });
    job.total = games.length;
    tell();
    if (games.length) {
      engine = new Engine();
      await engine.ready;
      const search = async (fen, depth) => {
        while (engineBusy() && !stopped) await sleep(150);   // the page itself needs Stockfish first
        if (stopped) throw new Error('stopped');
        return (await engine.search(fen, { depth })).lines[0];
      };
      for (const g of games) {
        const t0 = performance.now();
        let list = [];
        try {
          list = await analyzeGame(g, g.acct.user, search, { onPly: (k, n) => { const p = k / n; if (p - job.part > 0.1 || p < job.part) { job.part = p; tell(); } } });
        } catch (e) { if (stopped) break; console.warn('game skipped', g.url, e); }
        const ms = performance.now() - t0;
        job.i++; job.part = 0; job.added += list.length;
        const was = store.get('gamesDay', null), ids = was?.day === dayKey() ? was.ids || found().done.slice(-was.n) : [];
        store.set('gamesDay', { day: dayKey(), n: PER_DAY - leftToday() + 1, ids: [...ids, gid(g)] });
        const m = monthOf(g.end_time);
        // months stay unset while older games still have to be counted (me.js readStats)
        save(g.acct.key, f => ({ ...(f.months || !f.n ? { months: { ...f.months, [m]: { g: (f.months?.[m]?.g || 0) + 1, x: (f.months?.[m]?.x || 0) + list.length } } } : {}), done: [...f.done, gid(g)].slice(-3000), ms: f.ms + ms, n: f.n + 1,
          puzzles: [...f.puzzles.filter(p => !list.some(q => q.id === p.id)), ...list.map(p => ({ ...p, t: g.end_time }))].sort((a, b) => a.t - b.t).slice(-KEEP) }));
        tell();
      }
    }
  } catch (e) { if (!stopped) job.error = e.message; }
  engine?.quit(); engine = null;
  job.state = job.error ? 'error' : stopped ? 'stopped' : 'done';
  tell();
}

/** Every puzzle made from the reader's games: by the finder, by a Game Review ('my.saved'), and for one account the first ones in data/coach.json. */
export async function myPuzzles() {
  const base = linkedUser() === COACH_USER ? (await loadJSON('data/coach.json')).puzzles : [], out = [], ids = new Set();
  for (const p of [...base, ...found().puzzles, ...store.get('my.saved', [])]) if (!ids.has(p.id)) { ids.add(p.id); out.push(p); }
  return out;
}
