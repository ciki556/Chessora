// Saves progress to the account by itself and brings in what other devices saved, while logged in.
// Every change is in this browser at once (js/store.js); a few seconds later it goes to the account.
import { store } from './store.js';
import { client, currentUser } from './auth.js';
import { merge, same } from './merge.js';

const MARK = 'p1300.sync';     // { user, at }: the copy in the account this browser last saved or loaded
const BASE = 'p1300.base';     // that copy itself, to tell what changed here from what changed elsewhere
const OTHER = 'p1300.other';   // progress of another account used in this browser before
const WAIT = 8000, RETRY = 60000;

export const sync = { state: 'idle', at: null, error: null };   // idle | saving | saved | error
const tell = (state, error = null) => { Object.assign(sync, { state, error }); if (state === 'saved') sync.at = Date.now(); window.dispatchEvent(new Event('chessora-sync')); };
const readLS = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
/** This browser's progress, without the account cache. */
const mine = () => { const d = JSON.parse(store.exportJSON()); delete d.acct; return d; };
const adopt = data => store.importJSON(JSON.stringify({ ...data, acct: store.get('acct', {}) }));
function mark(user, at, data) {
  // an old base with a new mark would look like changes made here, so it goes first
  localStorage.removeItem(BASE);
  try { localStorage.setItem(BASE, JSON.stringify(data)); } catch { /* storage full: works without it, less precisely */ }
  try { localStorage.setItem(MARK, JSON.stringify({ user, at })); } catch { /* the next sync merges again */ }
}

/** The progress here belongs to another account: put it aside and start from what this account has. */
function switchUser(from, to) {
  const back = readLS(OTHER);
  localStorage.setItem(OTHER, JSON.stringify({ mark: from, base: readLS(BASE), data: mine() }));
  localStorage.removeItem(BASE); localStorage.removeItem(MARK);
  if (back?.mark?.user === to) { adopt(back.data); if (back.base) mark(to, back.mark.at, back.base); else localStorage.setItem(MARK, JSON.stringify(back.mark)); } else adopt({});
}

async function run() {
  const u = await currentUser();
  if (!u) return false;
  const c = await client(), table = () => c.from('progress');
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  tell('saving');
  for (let tries = 0; tries < 4; tries++) {
    const row = ok(await table().select('updated_at').eq('user_id', u.id).maybeSingle());
    let seen = readLS(MARK), news = false;
    if (seen && seen.user !== u.id) { switchUser(seen, u.id); seen = readLS(MARK); news = true; }
    if (seen && !Object.keys(mine()).length) seen = null;   // the browser dropped its copy: that is not a deletion
    if (row && !(seen && Date.parse(seen.at) === Date.parse(row.updated_at))) {
      // saved on another device since: combine both
      const r = ok(await table().select('data, updated_at').eq('user_id', u.id).single());
      const here = mine(), base = Object.keys(here).length ? readLS(BASE) : null;
      const both = merge(base, here, r.data, seen ? 'local' : 'remote');
      if (!same(both, here)) { adopt(both); news = true; }
      mark(u.id, r.updated_at, r.data);
      seen = { at: r.updated_at };
    }
    if (news) window.dispatchEvent(new Event('chessora-news'));
    const data = mine();
    if (row && same(data, readLS(BASE))) { tell('saved'); return true; }
    const next = { user_id: u.id, data, updated_at: new Date().toISOString() };
    // only written when the account still holds the copy just compared with; otherwise look again
    const w = row ? await table().update(next).eq('user_id', u.id).eq('updated_at', row.updated_at).select('updated_at')
      : await table().insert(next).select('updated_at');
    if (!row && w.error?.code === '23505') continue;
    const done = ok(w)[0];
    if (!done) continue;
    mark(u.id, done.updated_at, data);
    tell('saved');
    return true;
  }
  throw new Error('Another device is saving right now. Trying again soon.');
}

let busy = null, again = false, timer = null;
/** Bring this browser and the account in step now. Resolves to true when they are. */
export function syncNow() {
  clearTimeout(timer); timer = null;
  if (busy) { again = true; return busy; }
  busy = run().catch(e => {
    console.warn('progress not saved to the account', e);
    tell('error', /fetch|network|load failed/i.test(e.message || '') ? 'No connection. Your progress is safe in this browser and is saved to your account when you are back online.' : e.message || String(e));
    later(RETRY);
    return false;
  }).finally(() => { busy = null; if (again) { again = false; later(WAIT); } });
  return busy;
}
function later(ms) { if (!timer) timer = setTimeout(syncNow, ms); }

let on = false;
export function startSync() {
  if (on) return;
  on = true;
  const inn = () => !!store.get('acct.user', null);
  store.onChange(() => { if (inn()) later(WAIT); });
  window.addEventListener('chessora-account', () => { if (inn()) syncNow(); });
  window.addEventListener('online', () => { if (inn()) syncNow(); });
  // leaving the app: save what is still waiting. Coming back: see what other devices did.
  document.addEventListener('visibilitychange', () => { if (inn() && (document.visibilityState === 'visible' || timer)) syncNow(); });
  if (inn()) syncNow();
}
