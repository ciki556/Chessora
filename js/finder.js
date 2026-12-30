// Runs the game analyzer in the background on the linked chess.com account and keeps what it finds.
// Stored per username under 'found': { [user]: { done: [game ids], puzzles: [...], ms, n } }.
import { store } from './store.js';
import { recentGames } from './chesscom.js';
import { Engine, engineBusy } from './engine.js';
import { analyzeGame } from './analyze.js';
import { sleep } from './util.js';

export const BATCH = 20;
const KEEP = 400;                                   // newest puzzles kept, so the browser's storage never fills up
const TYPES = ['rapid', 'blitz', 'daily'];          // bullet mistakes say little about how you think
const gid = g => g.url.split('/').pop();

export function linkedUser() { return (store.get('linked', null)?.chesscom || store.get('localProf', null)?.chesscom_username || '').toLowerCase() || null; }
export const found = user => (user && store.get('found', {})[user]) || { done: [], puzzles: [], ms: 0, n: 0 };
function save(user, fn) { store.update('found', all => ({ ...(all || {}), [user]: fn(found(user)) }), {}); }

export const job = { state: 'idle', user: null, i: 0, total: 0, part: 0, added: 0, error: null };
const tell = () => window.dispatchEvent(new Event('p1300-finder'));
let stopped = false, engine = null;
export function stop() { stopped = true; if (job.state === 'running') { job.state = 'stopping'; tell(); } }

/** Look through up to BATCH games not seen yet, newest first. skip(game): already covered elsewhere. */
export async function start(user, { skip = () => false, since = 0 } = {}) {
  if (job.state === 'running' || job.state === 'stopping') return;
  stopped = false;
  Object.assign(job, { state: 'running', user, i: 0, total: 0, part: 0, added: 0, error: null });
  tell();
  try {
    const seen = new Set(found(user).done);
    const games = await recentGames(user, { max: BATCH, want: g => TYPES.includes(g.time_class) && !seen.has(gid(g)) && !skip(g), stop: g => g.end_time <= since });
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
        save(user, f => ({ done: [...f.done, gid(g)].slice(-3000), ms: f.ms + ms, n: f.n + 1, newest: Math.max(f.newest || 0, g.end_time),
          puzzles: [...f.puzzles.filter(p => !list.some(q => q.id === p.id)), ...list.map(p => ({ ...p, t: g.end_time }))].sort((a, b) => a.t - b.t).slice(-KEEP) }));
        tell();
      }
    }
  } catch (e) { if (!stopped) job.error = e.message; }
  engine?.quit(); engine = null;
  job.state = job.error ? 'error' : stopped ? 'stopped' : 'done';
  tell();
}
