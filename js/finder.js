// Runs the game analyzer in the background on the linked chess.com account and keeps what it finds.
// Stored per username under 'found': { [user]: { done: [game ids], puzzles: [...], ms, n } }.
import { store, dayKey } from './store.js';
import { recentGames } from './chesscom.js';
import { Engine, engineBusy } from './engine.js';
import { analyzeGame } from './analyze.js';
import { sleep, loadJSON } from './util.js';
import { linkedUser, COACH_USER } from './me.js';
import { pid, moveIds } from './ids.js';

export const PER_DAY = 10;                          // games a day, counted on the player's own calendar
const KEEP = 400;                                   // newest puzzles kept, so the browser's storage never fills up
const TYPES = ['rapid', 'blitz', 'daily'];          // bullet mistakes say little about how you think
const gid = g => g.url.split('/').pop();

export const found = user => (user && store.get('found', {})[user]) || { done: [], puzzles: [], ms: 0, n: 0 };
function save(user, fn) { store.update('found', all => ({ ...(all || {}), [user]: fn(found(user)) }), {}); }

/** How many games can still be checked today. */
export function leftToday() { const d = store.get('gamesDay', null); return d?.day === dayKey() ? Math.max(0, PER_DAY - d.n) : PER_DAY; }

/** The puzzles made on the last day games were checked (today's, right after a run): those games are the last ones in 'done'. */
export function latestPuzzles(user) {
  const n = store.get('gamesDay', null)?.n, f = found(user);
  if (!n) return [];
  const ids = new Set(f.done.slice(-n));
  return f.puzzles.filter(p => ids.has(gid(p.game)));
}

export const job = { state: 'idle', user: null, i: 0, total: 0, part: 0, added: 0, error: null };
const tell = () => window.dispatchEvent(new Event('chessora-finder'));
let stopped = false, engine = null;
export function stop() { stopped = true; if (job.state === 'running') { job.state = 'stopping'; tell(); } }

/** Look through games not seen yet, newest first, as many as today's allowance has left. skip(game): already covered elsewhere. */
export async function start(user, { skip = () => false } = {}) {
  const max = leftToday();
  if (!max || job.state === 'running' || job.state === 'stopping') return;
  stopped = false;
  Object.assign(job, { state: 'running', user, i: 0, total: 0, part: 0, added: 0, error: null });
  tell();
  try {
    const seen = new Set(found(user).done);
    const games = await recentGames(user, { max, want: g => TYPES.includes(g.time_class) && !seen.has(gid(g)) && !skip(g) });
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
          list = await analyzeGame(g, user, search, { onPly: (k, n) => { const p = k / n; if (p - job.part > 0.1 || p < job.part) { job.part = p; tell(); } } });
        } catch (e) { if (stopped) break; console.warn('game skipped', g.url, e); }
        const ms = performance.now() - t0;
        job.i++; job.part = 0; job.added += list.length;
        store.set('gamesDay', { day: dayKey(), n: PER_DAY - leftToday() + 1 });
        save(user, f => ({ done: [...f.done, gid(g)].slice(-3000), ms: f.ms + ms, n: f.n + 1,
          puzzles: [...f.puzzles.filter(p => !list.some(q => q.id === p.id)), ...list.map(p => ({ ...p, t: g.end_time }))].sort((a, b) => a.t - b.t).slice(-KEEP) }));
        tell();
      }
    }
  } catch (e) { if (!stopped) job.error = e.message; }
  engine?.quit(); engine = null;
  job.state = job.error ? 'error' : stopped ? 'stopped' : 'done';
  tell();
}

/** Every puzzle made from the linked player's games: data/coach.json holds the first ones for the account it was made from. */
export async function myPuzzles() {
  const user = linkedUser();
  if (!user) return [];
  const base = user === COACH_USER ? (await loadJSON('data/coach.json')).puzzles : [], ids = new Set(base.map(p => p.id));
  if (base.length) moveIds('my.cards', ids);
  return [...base, ...found(user).puzzles.filter(p => !ids.has(pid(p.id)))];
}
