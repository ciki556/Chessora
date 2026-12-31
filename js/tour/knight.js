// The knight as an actor: the mascot in nested boxes, one per kind of movement, so they can be combined freely.
import { h } from '../util.js';
import { mascot } from '../mascot.js';
import { ease, mix } from './clock.js';

export function knight(size, clk) {
  const m = mascot({ size, face: 'happy' });
  const spin = h('div', { class: 'tk-spin' }, m.el), squash = h('div', { class: 'tk-squash' }, spin), el = h('div', { class: 'tk' }, squash);
  // x, y: the feet. dir: 1 looks left, as drawn; -1 looks right.
  const k = { el, m, size, x: 0, y: 0, rot: 0, sx: 1, sy: 1, dir: 1, face: n => m.face(n), talk: ms => m.talk(ms), draw, jump };
  function draw() {
    el.style.transform = `translate(${k.x - k.size / 2}px, ${k.y - k.size * 1.185}px)`;
    squash.style.transform = `scale(${k.sx}, ${k.sy})`;
    spin.style.transform = `scaleX(${k.dir}) rotate(${k.rot}deg)`;
  }
  /** Jump to x, y in an arc. */
  async function jump(x, y, ms = 620) {
    const x0 = k.x, y0 = k.y, high = 90 + Math.hypot(x - x0, y - y0) * .22;
    if (Math.abs(x - x0) > 8) k.dir = x < x0 ? 1 : -1;
    await clk.tween(130, t => { k.sy = mix(1, .74, t); k.sx = mix(1, 1.2, t); }, ease.out);
    await clk.tween(ms, (e, p) => {
      k.x = mix(x0, x, p); k.y = mix(y0, y, p) - 4 * high * p * (1 - p);
      k.sy = 1 + .16 * Math.abs(1 - 2 * p); k.sx = 1 / k.sy;
    });
    await clk.tween(110, t => { k.sy = mix(1.1, .72, t); k.sx = mix(.92, 1.22, t); }, ease.out);
    await clk.tween(260, t => { k.sy = mix(.72, 1, t); k.sx = mix(1.22, 1, t); }, ease.back);
  }
  return k;
}
