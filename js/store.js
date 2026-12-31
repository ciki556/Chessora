// Progress and settings live in the browser's localStorage; js/sync.js copies them to the account while logged in.
// The storage keys keep the site's first name (project1300 / p1300): renaming them would lose everyone's saved progress.
const KEY = 'project1300.v1';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
let state = read();
const listeners = new Set();

function write() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep going in memory */ }
  listeners.forEach(fn => fn(state));
}

// changed in another tab: take that over, or the next write here would undo it
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = read(); listeners.forEach(fn => fn(state)); } });

export const store = {
  get(path, dflt) {
    let cur = state;
    for (const k of path.split('.')) { if (cur == null) return dflt; cur = cur[k]; }
    return cur === undefined ? dflt : cur;
  },
  set(path, value) {
    const keys = path.split('.');
    let cur = state;
    for (const k of keys.slice(0, -1)) { if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {}; cur = cur[k]; }
    cur[keys.at(-1)] = value;
    write();
  },
  update(path, fn, dflt) { this.set(path, fn(this.get(path, dflt))); },
  push(path, item, max = 500) { this.update(path, a => [...(a || []), item].slice(-max), []); },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  exportJSON() { return JSON.stringify(state, null, 2); },
  importJSON(text) { state = JSON.parse(text); write(); },
  reset() { state = {}; write(); },
};

/** The user's own calendar day, YYYY-MM-DD (not UTC: training after midnight belongs to the new day). */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// One entry per day something was finished: the streak (js/streak.js) and the ticks on the home page.
export function touchToday(kind) {
  const day = dayKey(), first = !store.get('days', {})[day];
  store.update(`days.${day}.${kind}`, n => (n || 0) + 1, 0);
  if (first) window.dispatchEvent(new Event('chessora-streak'));
}
export function streak() {
  const days = store.get('days', {});
  let n = 0;
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
