// Calculation Rating (CR): one Elo-style rating per skill, updated against the difficulty of each exercise,
// so easy exercises can hardly raise it. The overall CR is the weighted mean of the five skill ratings.
import { store, touchToday } from '../store.js';

export const CATS = {
  acc: { name: 'Calculation accuracy', short: 'Accuracy', w: 0.35, module: 'tactical' },
  vis: { name: 'Visualisation', short: 'Visualisation', w: 0.25, module: 'blind' },
  opp: { name: 'Opponent response', short: 'Opponent', w: 0.20, module: 'response' },
  eff: { name: 'Calculation efficiency', short: 'Efficiency', w: 0.10, module: 'efficiency' },
  speed: { name: 'Speed', short: 'Speed', w: 0.10, module: 'speed' },
};
export const START = 1000;
const today = () => new Date().toISOString().slice(0, 10);

export function rating(cat) { return Math.round(store.get(`calc.r.${cat}.r`, START)); }
export function played(cat) { return store.get(`calc.r.${cat}.n`, 0); }
export function overall() {
  return Math.round(Object.entries(CATS).reduce((s, [k, c]) => s + c.w * rating(k), 0));
}

/**
 * Record one finished exercise.
 * score: 0..1 (partial credit allowed). diff: the exercise's difficulty on the same scale as the rating.
 * meta: anything worth keeping for the dashboard (time, depth, flags...).
 */
export function record(cat, diff, score, meta = {}) {
  const r = store.get(`calc.r.${cat}.r`, START);
  const n = store.get(`calc.r.${cat}.n`, 0);
  const exp = 1 / (1 + 10 ** ((diff - r) / 400));
  let k = n < 15 ? 40 : n < 60 ? 28 : 20;
  // far too easy: a win teaches the rating nothing. Far too hard: a loss costs little.
  if (diff < r - 350 && score >= exp) k *= 0.2;
  if (diff > r + 400 && score < exp) k *= 0.5;
  const nr = Math.max(100, r + k * (score - exp));
  store.set(`calc.r.${cat}`, { r: nr, n: n + 1 });
  const entry = { d: today(), t: Date.now(), cat, diff: Math.round(diff), score: +score.toFixed(3), r: Math.round(nr), ...meta };
  store.push('calc.hist', entry, 3000);
  const snap = Object.fromEntries(Object.keys(CATS).map(k2 => [k2, rating(k2)]));
  snap.cr = overall();
  store.set(`calc.days.${today()}`, snap);
  touchToday('calc');
  return { before: Math.round(r), after: Math.round(nr), delta: Math.round(nr - r) };
}

export function history(cat) {
  const h = store.get('calc.hist', []);
  return cat ? h.filter(x => x.cat === cat) : h;
}

/** Rating on a given day (the last snapshot on or before it), for the 7- and 30-day changes. */
export function ratingOn(dateStr, key = 'cr') {
  const days = store.get('calc.days', {});
  const ds = Object.keys(days).filter(d => d <= dateStr).sort();
  if (!ds.length) return null;
  return days[ds.at(-1)][key];
}
export function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }

/** The exercise to give next: close to the player's rating, slightly above it, not seen recently. */
export function choose(list, target, diffOf, seenKey) {
  const seen = store.get(seenKey, {});
  const fresh = list.filter(x => !seen[x.id]);
  const pool = (fresh.length >= 10 ? fresh : list).slice()
    .sort((a, b) => Math.abs(diffOf(a) - (target + 40)) - Math.abs(diffOf(b) - (target + 40)));
  const top = pool.slice(0, 12);
  return top[Math.floor(Math.random() * top.length)];
}
export function markSeen(seenKey, id) { store.set(`${seenKey}.${id}`, Date.now()); }
