// Everything drawn behind the knight: the darkness, the spotlight cut out of it, his shadow, afterimages, dust, sparks and confetti.
import { h } from '../util.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

export function effects(k) {
  const el = h('canvas', { class: 'tour-fx' }), c = el.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue('--accent').trim(), glow = css.getPropertyValue('--accent-hi').trim();
  const FEST = [accent, '#f6efe5', '#e7b84a', '#6fb3dc', '#8fce98'];
  let W = 0, H = 0;
  const bits = [], rings = [], ghosts = [];
  // each edge of the spotlight hangs on its own spring, so it stretches towards where it is going
  const edge = () => ({ v: 0, s: 0, to: 0 });
  const hole = { l: edge(), t: edge(), r: edge(), b: edge(), open: false, near: 1 };
  const fx = { el, hole, light, dust, ring, sparks, confetti, ghost, draw, size, dim: 0, shadow: 0, busy: () => bits.length };

  function size() {
    const q = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    el.width = W * q; el.height = H * q;
    c.setTransform(q, 0, 0, q, 0, 0);
  }
  /** Light up box {x, y, w, h}; null closes the light where it is. from: the point it opens from. */
  function light(b, from) {
    if (!b) { const x = (hole.l.v + hole.r.v) / 2, y = (hole.t.v + hole.b.v) / 2; hole.open = false; hole.l.to = hole.r.to = x; hole.t.to = hole.b.to = y; return; }
    if (from) { hole.l.v = hole.r.v = from.x; hole.t.v = hole.b.v = from.y; for (const e of [hole.l, hole.r, hole.t, hole.b]) e.s = 0; }
    hole.open = true;
    hole.l.to = b.x; hole.r.to = b.x + b.w; hole.t.to = b.y; hole.b.to = b.y + b.h;
  }
  function dust(x, y, power = 1) {
    for (let i = 0; i < 16 * power; i++) {
      const side = i % 2 ? 1 : -1;
      bits.push({ kind: 'puff', x: x + side * rnd(5, k.size * .35), y: y - rnd(0, 5), vx: side * rnd(40, 210) * power, vy: -rnd(10, 90) * power, g: 60, drag: 3.2, r: rnd(4, 11), life: rnd(.45, .85), t: 0 });
    }
  }
  function sparks(x, y, n = 14, power = 1) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(80, 340) * power; bits.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 320, drag: 1.6, r: rnd(1.4, 3), color: Math.random() < .5 ? glow : '#ffe9b8', life: rnd(.35, .8), t: 0 }); }
  }
  function confetti(x, y, n = 90) {
    for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * .93, -Math.PI * .07), v = rnd(260, 900); bits.push({ kind: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 1.5, r: rnd(4, 8), a: rnd(0, TAU), va: rnd(-9, 9), color: FEST[i % FEST.length], life: rnd(1.6, 3), t: 0 }); }
  }
  function ring(x, y, r = 170, o = {}) { rings.push({ x, y, r, t: 0, life: .6, flat: .3, w: 5, ...o }); }
  function ghost() { ghosts.push({ x: k.x, y: k.y, rot: k.rot, dir: k.dir, sx: k.sx, sy: k.sy, t: 0 }); }

  // the knight as a flat shape, for his afterimages
  const shape = new Path2D([...k.m.el.querySelectorAll('.fill > path, .hd > path:first-child')].map(p => p.getAttribute('d')).join(''));
  function drawGhosts(dt) {
    const s = k.size / 114;
    for (const g of ghosts) {
      g.t += dt / .34;
      if (g.t >= 1) continue;
      c.save();
      c.translate(g.x, g.y); c.scale(g.sx, g.sy);
      c.translate(0, -k.size * .53); c.scale(g.dir, 1); c.rotate(g.rot * Math.PI / 180);
      c.scale(s, s); c.translate(-57, -75);
      c.globalAlpha = .34 * (1 - g.t); c.fillStyle = glow; c.fill(shape);
      c.restore();
    }
    while (ghosts[0]?.t >= 1) ghosts.shift();
  }
  function drawHole(dt, now) {
    for (const e of [hole.l, hole.t, hole.r, hole.b]) {
      for (let n = 0; n < 2; n++) { e.s += ((e.to - e.v) * 190 - e.s * 17) * dt / 2; e.v += e.s * dt / 2; }
    }
    const x = hole.l.v, y = hole.t.v, w = hole.r.v - x, q = hole.b.v - y;
    if (w < 3 || q < 3) return;
    const r = Math.min(22, w / 2, q / 2), pulse = .5 + .5 * Math.sin(now * 3.2);
    const box = m => { c.beginPath(); c.roundRect(x - m, y - m, w + 2 * m, q + 2 * m, r + m); };
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; box(0); c.fill(); c.globalCompositeOperation = 'source-over';
    c.save();
    c.strokeStyle = accent; c.lineWidth = 3; box(1.5);
    c.shadowColor = glow; c.shadowBlur = 16 + 18 * pulse; c.stroke(); c.stroke();
    c.restore();
    // a ring that leaves the edge now and then
    const out = now * .55 % 1;
    c.globalAlpha = .5 * (1 - out); c.lineWidth = 2; c.strokeStyle = glow; box(3 + 16 * out); c.stroke(); c.globalAlpha = 1;
  }
  function drawBits(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt;
      if (b.t >= b.life || b.y > H + 40) { bits.splice(i, 1); continue; }
      const d = Math.exp(-b.drag * dt), p = b.t / b.life;
      b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.kind === 'puff') { c.globalAlpha = .5 * (1 - p); c.fillStyle = '#e9ddcb'; c.beginPath(); c.arc(b.x, b.y, b.r * (.6 + p * 1.1), 0, TAU); c.fill(); }
      else if (b.kind === 'spark') { c.globalAlpha = 1 - p * p; c.strokeStyle = b.color; c.lineWidth = b.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .035, b.y - b.vy * .035); c.stroke(); }
      else { b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 3); c.translate(b.x + Math.sin(b.a) * 6, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillStyle = b.color; c.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); c.restore(); }
    }
    c.globalAlpha = 1;
  }
  function draw(dt, now) {
    c.clearRect(0, 0, W, H);
    c.fillStyle = `rgb(12 10 8 / ${.76 * fx.dim})`; c.fillRect(0, 0, W, H);
    drawHole(dt, now);
    for (const g of rings) {
      g.t += dt / g.life;
      if (g.t >= 1) continue;
      const e = 1 - (1 - g.t) ** 3;
      c.globalAlpha = .8 * (1 - g.t); c.strokeStyle = glow; c.lineWidth = g.w * (1 - g.t) + .5;
      c.beginPath(); c.ellipse(g.x, g.y, g.r * e, g.r * e * g.flat, 0, 0, TAU); c.stroke();
    }
    while (rings[0]?.t >= 1) rings.shift();
    c.globalAlpha = 1;
    if (fx.shadow > 0) {   // smaller and paler the higher he is
      const up = Math.max(0, fx.ground - k.y), s = Math.max(.25, 1 - up / 420);
      c.fillStyle = `rgb(0 0 0 / ${.42 * s * fx.shadow})`; c.beginPath(); c.ellipse(k.x, fx.ground + 1, k.size * .46 * s, k.size * .075 * s, 0, 0, TAU); c.fill();
    }
    drawGhosts(dt);
    drawBits(dt);
  }
  fx.ground = 0;
  size();
  return fx;
}
