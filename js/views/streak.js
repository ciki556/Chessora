// #/streak: current and best streak, a month of flames, and the next milestones.
import { h } from '../util.js';
import { dayKey } from '../store.js';
import { stander } from '../mascot.js';
import { flame, streakInfo, streakLine, days, doneOn, MILESTONES } from '../streak.js';

export function render(main) {
  const s = streakInfo();
  const now = new Date();
  let y = now.getFullYear(), m = now.getMonth();
  const cal = h('section', { class: 'card st-cal' });

  function draw() {
    const first = new Date(y, m, 1, 12), n = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const last = y === now.getFullYear() && m === now.getMonth();
    const step = k => { const d = new Date(y, m + k, 1); y = d.getFullYear(); m = d.getMonth(); draw(); };
    const cells = [...'MTWTFSS'].map(l => h('small', { 'aria-hidden': 'true' }, l));
    for (let i = 0; i < lead; i++) cells.push(h('i'));
    for (let d = 1; d <= n; d++) {
      const date = new Date(y, m, d, 12), on = doneOn(date);
      cells.push(h('div', { class: 'cd' + (on ? ' on' : '') + (dayKey(date) === dayKey() ? ' today' : ''), role: 'img', 'aria-label': `${d}: ${on ? 'trained' : 'not trained'}` }, on ? flame(true) : null, h('span', null, d)));
    }
    cal.replaceChildren(h('div', { class: 'row' }, h('h2', null, first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })), h('span', { class: 'spacer' }),
      h('button', { class: 'btn sec sm', 'aria-label': 'Previous month', onclick: () => step(-1) }, '←'),
      h('button', { class: 'btn sec sm', 'aria-label': 'Next month', disabled: last, onclick: () => step(1) }, '→')),
    h('div', { class: 'cal' }, cells));
  }
  draw();

  main.append(h('div', { class: 'wrap st-page' },
    h('div', { class: 'st-top' }, stander({ size: 84, flip: true, face: s.today ? 'happy' : s.now ? 'worried' : 'think' }).el, h('div', null, h('h1', null, `${s.now} day streak`), h('p', { class: 'muted' }, streakLine(s)))),
    h('div', { class: 'st-nums' }, [['Best streak', days(s.best)], ['Days trained', s.total], ['Next goal', s.next ? days(s.next) : 'All reached']].map(([k, v]) => h('div', null, h('b', null, v), h('span', null, k)))),
    cal,
    h('h2', null, 'Goals'),
    h('div', { class: 'st-goals' }, MILESTONES.map(g => h('div', { class: s.best >= g ? 'on' : '' }, flame(s.best >= g), h('b', null, days(g)), h('span', null, s.best >= g ? 'Reached' : `${g - s.now} to go`)))),
    h('p', { class: 'small muted' }, 'A day counts when you finish at least one exercise, opening line, chapter or game review.')));
}
