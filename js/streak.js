// Day streak: the flame icon, the week row and the numbers behind them. A day counts once any exercise is finished.
import { h } from './util.js';
import { store, streak, dayKey } from './store.js';

const OUT = 'M12.7 1.6C13.3 5.2 11.5 7 9.6 9.1C7.7 11.2 5.4 13.1 5.4 16.1C5.4 19.9 8.3 22.6 12 22.6S18.6 19.9 18.6 16C18.6 12.7 16.8 10.4 15.9 8.6C15.5 10 14.9 10.8 14 11.3C14.6 7.8 14 4.2 12.7 1.6Z';
const IN = 'M12.3 13C12.4 14.9 9.6 15.9 9.6 18.4C9.6 20 10.7 21.2 12.1 21.2S14.7 20 14.7 18.4C14.7 16.2 13 15.3 12.3 13Z';
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];

/** Fire icon. on = burning, off = grey (that day is not done). */
export const flame = (on = true, cls = '') => h('span', { class: `flame ${on ? 'on' : 'off'} ${cls}`, 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24"><path class="o" d="${OUT}"/><path class="i" d="${IN}"/></svg>` });

const noon = (d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
export const addDays = (d, n) => { const x = noon(d); x.setDate(x.getDate() + n); return x; };
export const doneOn = d => !!store.get('days', {})[dayKey(d)];

export function streakInfo() {
  const keys = Object.keys(store.get('days', {})).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    const d = noon(k + 'T12:00:00');
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run); prev = d;
  }
  const now = streak(), today = doneOn(new Date());
  return { now, today, best, total: keys.length, next: MILESTONES.find(m => m > now) || null };
}
export const days = n => `${n} day${n === 1 ? '' : 's'}`;
export function streakLine({ now, today }) {
  if (today) return now === 1 ? 'Day one done. Come back tomorrow.' : 'Today is done. Come back tomorrow.';
  return now ? 'Finish one exercise today to keep it.' : 'Finish one exercise to start a streak.';
}

/** Monday to Sunday of this week, one flame a day. */
export function weekRow() {
  const t = noon(), mon = addDays(t, -((t.getDay() + 6) % 7));
  return h('div', { class: 'week' }, [...'MTWTFSS'].map((l, i) => {
    const d = addDays(mon, i), on = doneOn(d), isToday = dayKey(d) === dayKey(t);
    return h('div', { class: 'wd' + (isToday ? ' today' : '') + (d > t ? ' later' : ''), role: 'img', 'aria-label': `${d.toLocaleDateString('en-GB', { weekday: 'long' })}: ${on ? 'trained' : d > t ? 'to come' : 'not trained'}` }, flame(on), h('small', { 'aria-hidden': 'true' }, l));
  }));
}

/** Shown once a day, when the first exercise lights the flame. */
export function celebrate() {
  const { now } = streakInfo();
  document.querySelector('.streak-pop')?.remove();
  const el = h('div', { class: 'streak-pop', role: 'status' }, flame(true), h('div', null, h('b', null, `${now} day streak`),
    h('span', null, MILESTONES.includes(now) ? `${now} days in a row. Well done.` : 'Today is done.')));
  document.body.append(el);
  setTimeout(() => el.remove(), 3200);
}
