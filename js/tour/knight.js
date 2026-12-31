// The knight as an actor: the mascot in nested boxes, one per kind of movement, so they can be combined freely.
import { h } from '../util.js';
import { mascot } from '../mascot.js';
import { ease, mix } from './clock.js';

export function knight(size, clk) {
  const m = mascot({ size, face: 'happy' });
  const spin = h('div', { class: 'tk-spin' }, m.el), squash = h('div', { class: 'tk-squash' }, spin), el = h('div', { class: 'tk' }, squash);
  const eyes = m.el.querySelector('.eyes');
  // x, y: the feet. dir: 1 looks left, as drawn; -1 looks right. wob: how squashed he is right now, on a spring.
  const k = { el, m, size, x: 0, y: 0, rot: 0, sx: 1, sy: 1, dir: 1, lean: 0, wob: 0, wobS: 0, idle: 0, look: null, fx: null, face: n => m.face(n), talk: ms => m.talk(ms), draw, jump, hop, turn, land };

  function draw(dt, now) {
    for (let n = 0; n < 2; n++) { k.wobS += (-k.wob * 420 - k.wobS * 13) * dt / 2; k.wob += k.wobS * dt / 2; }
    const breath = k.idle * Math.sin(now * 2.6) * .018, sy = k.sy * (1 + k.wob + breath);
    el.style.transform = `translate(${k.x - k.size / 2}px, ${k.y - k.size * 1.185}px)`;
    squash.style.transform = `rotate(${k.lean + k.idle * Math.sin(now * 1.3) * 1.4}deg) scale(${k.sx * (1 - k.wob * .8 - breath)}, ${sy})`;
    spin.style.transform = `scaleX(${k.dir}) rotate(${k.rot}deg)`;
    if (k.look) {   // his eye follows the pointer a little
      const dx = k.look.x - k.x, dy = k.look.y - (k.y - k.size * .8), d = Math.hypot(dx, dy) || 1, r = Math.min(1, d / 200) * 2.4;
      eyes.style.transform = `translate(${dx / d * r * k.dir}px, ${dy / d * r}px)`;
    }
  }
  function land(power = 1) {
    k.sx = k.sy = 1; k.rot = 0; k.lean = 0; k.idle = 1;
    k.wob = -.16 * power; k.wobS = -2.6 * power;
    k.fx?.dust(k.x, k.y, power); k.fx?.ring(k.x, k.y, 150 * power);
  }
  /** Look the other way: a quick turn on the spot. */
  async function turn(dir, ms = 170) {
    if (dir === Math.sign(k.dir)) { k.dir = dir; return; }
    const from = k.dir;
    await clk.tween(ms, t => { k.dir = mix(from, dir, t); }, ease.io);
  }
  /** Jump to x, y: crouch, fly in an arc, land. flips: whole somersaults on the way. */
  async function jump(x, y, { ms = 640, flips = 0, power = 1, high } = {}) {
    const x0 = k.x, y0 = k.y, far = Math.hypot(x - x0, y - y0), way = x < x0 ? 1 : -1;
    high ??= Math.min(110 + far * .2, Math.max(70, Math.min(y0, y) - k.size * 1.2));
    k.idle = 0;
    if (Math.abs(x - x0) > 8) await turn(way, 110);
    await clk.tween(170, t => { k.sy = mix(1, .68, t); k.sx = mix(1, 1.24, t); k.lean = way * 9 * t; }, ease.out);
    k.fx?.dust(x0, y0, .6);
    let next = 0;
    await clk.tween(ms, (e, p) => {
      const q = p + .09 * Math.sin(p * Math.PI * 2) / Math.PI;   // a little longer at the top
      k.x = mix(x0, x, q); k.y = mix(y0, y, q) - 4 * high * q * (1 - q);
      if (k.fx) k.fx.ground = mix(y0, y, q);
      const fast = Math.abs(1 - 2 * p);
      k.sy = 1 + .26 * fast ** 2; k.sx = 1 / k.sy;
      k.lean = mix(way * 9, 0, Math.min(1, p * 3)) - way * 14 * Math.sin(p * Math.PI * 2) * (flips ? 0 : 1);
      k.rot = -360 * flips * ease.io(Math.min(1, Math.max(0, (p - .12) / .76)));
      if (p >= next) { k.fx?.ghost(); next += .055; }
    });
    land(power);
  }
  /** A small hop on the spot. */
  async function hop(high = 34, ms = 300) {
    const y0 = k.y;
    await clk.tween(80, t => { k.sy = mix(1, .84, t); k.sx = mix(1, 1.12, t); }, ease.out);
    await clk.tween(ms, (e, p) => { k.y = y0 - 4 * high * p * (1 - p); k.sy = 1 + .1 * Math.abs(1 - 2 * p); k.sx = 1 / k.sy; });
    land(.45);
  }
  return k;
}
