// Everything drawn behind the knight: the darkness, which is a chessboard, the spotlight cut out of it, his shadow, afterimages, dust, sparks and confetti.
import { h } from '../util.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2, EDGE = 20;   // EDGE: drawn past the screen, so nothing shows when it shakes
const DARK = .82;

export function effects(k) {
  const el = h('canvas', { class: 'tour-fx' }), c = el.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue('--accent').trim(), glow = css.getPropertyValue('--accent-hi').trim();
  const FEST = [accent, '#f6efe5', '#e7b84a', '#6fb3dc', '#8fce98'];
  const PIECES = ['Q', 'R', 'B', 'N', 'P'].map(p => Object.assign(new Image(), { src: `img/pieces/staunty/w${p}.svg` }));
  let W = 0, H = 0, cell = 64;
  const waves = [], tiles = new Map();
  const bits = [], rings = [], ghosts = [];
  // each edge of the spotlight hangs on its own spring, so it stretches towards where it is going
  const edge = () => ({ v: 0, s: 0, to: 0 });
  const hole = { l: edge(), t: edge(), r: edge(), b: edge(), open: false, from: null, t0: 0 };
  const fx = { el, hole, light, dust, ring, sparks, confetti, ghost, draw, size, wave, tile, fire, board: { from: { x: 0, y: 0 }, t: 0, dir: 0 }, dim: 0, shadow: 0, ground: 0, shake: 0 };

  function size() {
    const q = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    el.width = (W + 2 * EDGE) * q; el.height = (H + 2 * EDGE) * q;
    c.setTransform(q, 0, 0, q, EDGE * q, EDGE * q);
    cell = W < 600 ? 48 : 64;
  }
  /** A wave of light over the squares of the board, starting at x, y. */
  function wave(x, y, { power = 1, color = glow, speed = 900, far = 700 } = {}) { waves.push({ x, y, power, color, speed, far, t: 0 }); }
  /** Light up the square under x, y for a moment. */
  function tile(x, y, power = 1, color = accent) {
    const i = Math.floor(x / cell), j = Math.floor(y / cell);
    tiles.set(i + ',' + j, { i, j, power, color, t: 0 });
  }
  function fire(x, y, n = 2, r = 13, wide = 10) {
    for (let i = 0; i < n; i++) bits.push({ kind: 'fire', x: x + rnd(-wide, wide), y: y + rnd(-4, 4), vx: rnd(-24, 24), vy: -rnd(50, 170), g: -120, drag: 1.4, r: rnd(.55, 1) * r, life: rnd(.35, .75), t: 0 });
  }
  /** Light up box {x, y, w, h}; null closes the light where it is. from: where the squares start to flip away. */
  function light(b, from) {
    if (!b) { const x = (hole.l.v + hole.r.v) / 2, y = (hole.t.v + hole.b.v) / 2; hole.open = false; hole.l.to = hole.r.to = x; hole.t.to = hole.b.to = y; return; }
    if (from) { const m = Math.min(26, b.w * .12, b.h * .12); hole.l.v = b.x + m; hole.r.v = b.x + b.w - m; hole.t.v = b.y + m; hole.b.v = b.y + b.h - m; for (const e of [hole.l, hole.r, hole.t, hole.b]) e.s = 0; hole.from = from; hole.t0 = 0; }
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
    for (let i = 0; i < n / 6; i++) { const a = rnd(-Math.PI * .85, -Math.PI * .15), v = rnd(420, 980); bits.push({ kind: 'piece', img: PIECES[i % 5], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 760, drag: 1.1, r: rnd(13, 21), a: rnd(-.5, .5), va: rnd(-5, 5), life: rnd(1.8, 3), t: 0 }); }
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
    if (hole.from) {   // the board's squares flip away one after another, nearest first
      hole.t0 += dt;
      let left = false;
      c.save(); box(0); c.clip();
      for (let i = Math.floor(x / cell); i * cell < x + w; i++) for (let j = Math.floor(y / cell); j * cell < y + q; j++) {
        const cx = (i + .5) * cell, cy = (j + .5) * cell, p = (hole.t0 - Math.hypot(cx - hole.from.x, cy - hole.from.y) / 1500) / .24;
        if (p >= 1) continue;
        left = true;
        const s = p <= 0 ? 1 : 1 - p * p, a = Math.max(0, p) * 1.2;
        c.save(); c.translate(cx, cy); c.rotate(a); c.scale(s, s);
        c.fillStyle = p > 0 ? glow : (i + j) & 1 ? '#17130f' : '#211b15'; c.globalAlpha = p > 0 ? .9 : DARK;
        c.fillRect(-cell / 2 - .4, -cell / 2 - .4, cell + .8, cell + .8); c.restore();
      }
      c.restore(); c.globalAlpha = 1;
      if (!left) hole.from = null;
    }
    c.save();
    c.strokeStyle = accent; c.lineWidth = 3; box(1.5);
    c.shadowColor = glow; c.shadowBlur = 16 + 18 * pulse; c.stroke(); c.stroke();
    c.restore();
    // two sparks running along the edge
    const len = 2 * (w + q) - 1.7 * r, dash = Math.min(90, len / 5);
    c.save(); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = '#fff3d6'; c.shadowColor = '#ffd27a'; c.shadowBlur = 14;
    c.setLineDash([dash, len / 2 - dash]); c.lineDashOffset = -now * 340; box(1.5); c.stroke(); c.restore();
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
      else if (b.kind === 'fire') {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = .75 * (1 - p); c.fillStyle = p < .25 ? '#ffd97a' : p < .6 ? '#f58a2a' : '#c93c12';
        c.beginPath(); c.arc(b.x, b.y, b.r * (1 - p * .75), 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
      } else if (b.kind === 'piece') {
        b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 4); c.translate(b.x, b.y); c.rotate(b.a);
        if (b.img.complete && b.img.naturalWidth) c.drawImage(b.img, -b.r, -b.r, b.r * 2, b.r * 2); c.restore();
      } else { b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 3); c.translate(b.x + Math.sin(b.a) * 6, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillStyle = b.color; c.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); c.restore(); }
    }
    c.globalAlpha = 1;
  }
  /** The darkness. While it arrives or leaves its squares pop in or out one by one; every wave runs over it. */
  function drawBoard(dt) {
    const b = fx.board;
    if (b.dir) b.t += dt;
    const i0 = Math.floor(-EDGE / cell), j0 = i0, i1 = Math.ceil((W + EDGE) / cell), j1 = Math.ceil((H + EDGE) / cell);
    for (const w of waves) w.t += dt;
    let moving = false;
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
      const cx = (i + .5) * cell, cy = (j + .5) * cell, dark = (i + j) & 1;
      let s = 1;
      if (b.dir) {
        const p = Math.min(1, Math.max(0, (b.t - Math.hypot(cx - b.from.x, cy - b.from.y) / 2100) / .26));
        if (p < 1) moving = true;
        s = b.dir > 0 ? 1 - (1 - p) ** 3 : 1 - p * p;
      } else if (!fx.dim) s = 0;
      if (s <= 0) continue;
      const z = (cell + .6) * s, gone = (1 - s) * .8;
      c.fillStyle = dark ? '#17130f' : '#211b15'; c.globalAlpha = DARK;
      if (gone) { c.save(); c.translate(cx, cy); c.rotate(gone); c.fillRect(-z / 2, -z / 2, z, z); c.restore(); } else c.fillRect(i * cell, j * cell, cell, cell);
      for (const w of waves) {
        const d = Math.hypot(cx - w.x, cy - w.y), e = 1 - Math.abs(d - w.t * w.speed) / 105;
        if (e <= 0 || d > w.far) continue;
        const a = e * w.power * (1 - d / w.far), m = cell * (.5 - .12 * e);
        c.globalAlpha = Math.min(.8, a * (dark ? .62 : .34)); c.fillStyle = w.color;
        c.beginPath(); c.roundRect(cx - m, cy - m - 7 * a, 2 * m, 2 * m, 7); c.fill();
      }
    }
    if (b.dir && !moving) { fx.dim = b.dir > 0 ? 1 : 0; b.dir = 0; b.t = 0; }
    for (let i = waves.length - 1; i >= 0; i--) if (waves[i].t * waves[i].speed > waves[i].far + 110) waves.splice(i, 1);
    for (const [id, t] of tiles) {
      t.t += dt / .85;
      if (t.t >= 1) { tiles.delete(id); continue; }
      const m = 3 + 7 * t.t, a = (1 - t.t) ** 1.4 * t.power;
      c.fillStyle = t.color; c.globalAlpha = .75 * a; c.beginPath(); c.roundRect(t.i * cell + m, t.j * cell + m, cell - 2 * m, cell - 2 * m, 8); c.fill();
      c.strokeStyle = '#ffe2b8'; c.lineWidth = 2; c.globalAlpha = .9 * a; c.stroke();
    }
    c.globalAlpha = 1;
  }
  function draw(dt, now) {
    c.clearRect(-EDGE, -EDGE, W + 2 * EDGE, H + 2 * EDGE);
    fx.shake *= Math.exp(-7 * dt);
    drawBoard(dt);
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
  size();
  return fx;
}
