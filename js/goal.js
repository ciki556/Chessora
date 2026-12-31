// The rating the user wants to reach: the slider that picks it, and the rule that it changes at most once in seven days.
import { h } from './util.js';
import { store } from './store.js';

export const GOAL = { min: 500, max: 2500, step: 100 };
const DAY = 86400000, REST = 7 * DAY;
/** The figure that goes with a rating. */
export const figureFor = r => (r < 900 ? 'P' : r < 1300 ? 'B' : r < 1700 ? 'R' : r < 2100 ? 'Q' : 'K');

/** The saved goal, or null when none was set yet. */
export const goal = () => store.get('goal.rating', null);
/** What a rating climbs to: { to, left, share, own }. The saved goal (own), or the next hundred without one; share is how much of the way from 0 is done, at most 1. */
export function climb(rating) {
  const own = goal(), to = own || 100 * (Math.floor(rating / 100) + 1);
  return { to, left: Math.max(0, to - rating), share: Math.min(1, rating / to), own: !!own };
}
/** When it can be changed again, as a time; 0 when it can be changed now. A time saved by a clock that ran ahead does not count. */
export function lockedUntil(now = Date.now()) {
  const at = goal() ? store.get('goal.at', 0) : 0;
  return at <= now && at + REST > now ? at + REST : 0;
}
/** Saves the goal and starts the seven days. False when it is still too early, or nothing changed. */
export function setGoal(rating, now = Date.now()) {
  const r = Math.round(rating / GOAL.step) * GOAL.step;
  if (!(r >= GOAL.min && r <= GOAL.max) || r === goal() || lockedUntil(now)) return false;
  store.set('goal', { rating: r, at: now });
  return true;
}

/** { pic, num, input, value() }: the figure, the number and a row of squares with a knight to drag. onstep(value, newFigure) after each step. */
export function goalSlider(start, { label, onstep }) {
  const { min, max, step } = GOAL, pic = h('img', { alt: '' }), num = h('output');
  const input = h('input', { class: 'r-slide', type: 'range', min, max, step, value: start, 'aria-label': label, style: { '--n': (max - min) / step + 1 } });
  let figure = '';
  const draw = () => {
    const v = Number(input.value), f = figureFor(v), grew = f !== figure;
    num.textContent = v; input.style.setProperty('--at', (v - min) / step);
    if (grew) { figure = f; pic.src = `img/pieces/staunty/w${f}.svg`; }
    return grew;
  };
  draw();
  input.addEventListener('input', () => { const grew = draw(); onstep?.(Number(input.value), grew); });
  return { pic, num, input, value: () => Number(input.value) };
}
