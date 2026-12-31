// What is drawn around the knight: dust, sparks, confetti, afterimages and his shadow; and, only when he leads, the dark
// chessboard with a lit-up opening. The canvas lies on the page, a little taller than the screen, and is moved along when it is
// drawn: phones scroll without waiting for scripts, and a canvas fixed to the screen would slide away from him.
const M = 140;   // how much taller than the screen, above and below
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;

export function effects(k) {
  const el = document.createElement('canvas'), c = el.getContext('2d'), css = getComputedStyle(document.documentElement);
  el.className = 'guide-fx'; el.setAttribute('aria-hidden', 'true');
  const accent = css.getPropertyValue('--accent').trim(), glow = '#f0a878', FEST = [accent, '#fffdf8', '#e7b84a', '#6fb3dc', '#8fce98'];
  const bits = [], rings = [], ghosts = [], hole = { x: 0, y: 0, w: 0, h: 0, open: 0, el: null };
  const board = { t: 9, dir: 0, x: 0, y: 0 };
  let W = 0, H = 0, top = 0, drawn = '';
  const none = () => {}, fx = { el, size, dust, sparks, confetti, ring, ghost, draw, dark, light, tile: none, wave: none, shadow: 0, ground: 0 };

  function size() {
    const w = document.documentElement.clientWidth, q = Math.min(2, devicePixelRatio || 1);
    if (w === W && Math.abs(innerHeight - H) < M - 20) return;   // only the address bar: the spare height covers it
    W = w; H = innerHeight; el.width = W * q; el.height = (H + 2 * M) * q; el.style.height = H + 2 * M + 'px'; c.setTransform(q, 0, 0, q, 0, 0); drawn = '';
  }
  function dust(x, y, power = 1) { for (let i = 0; i < 14 * power; i++) { const s = i % 2 ? 1 : -1; bits.push({ kind: 'puff', x: x + s * rnd(5, k.size * .35), y: y - rnd(0, 5), vx: s * rnd(40, 190) * power, vy: -rnd(10, 80) * power, g: 60, drag: 3.2, r: rnd(4, 10), life: rnd(.4, .8), t: 0 }); } }
  function sparks(x, y, n = 14, power = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(80, 340) * power; bits.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 320, drag: 1.6, r: rnd(1.6, 3.2), color: i % 2 ? accent : '#e7b84a', life: rnd(.35, .8), t: 0 }); } }
  function confetti(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(220, 820); bits.push({ kind: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 1.5, r: rnd(4, 8), a: rnd(0, TAU), va: rnd(-9, 9), color: FEST[i % FEST.length], life: rnd(1.5, 2.8), t: 0 }); } }
  function ring(x, y, r) { rings.push({ x, y, r: r * .7, t: 0 }); }
  function ghost() { ghosts.push({ x: k.x, y: k.y, rot: k.rot, dir: k.dir, sx: k.sx, sy: k.sy, t: 0 }); }
  /** The board of darkness comes or goes, square by square from x, y on the screen. */
  function dark(yes, x, y) { if ((board.dir > 0) !== yes) Object.assign(board, { dir: yes ? 1 : -1, t: 0, x, y }); }
  function light(target) { if (target) { hole.el = target; hole.open = 0; } else hole.el = null; }

  const shape = new Path2D([...k.m.el.querySelectorAll('.fill > path, .hd > path:first-child')].map(p => p.getAttribute('d')).join(''));
  function drawDark(dt, now) {
    if (!board.dir) return;
    board.t += dt;
    const cell = W < 600 ? 48 : 64, far = Math.hypot(W, H);
    if (board.dir < 0 && board.t > far / 2600 + .25) { board.dir = 0; return; }
    const up = top - scrollY;   // the canvas starts above the screen
    for (let i = 0; i * cell < W; i++) for (let j = Math.floor(up / cell); j * cell < up + H + 2 * M; j++) {
      const cx = (i + .5) * cell, cy = (j + .5) * cell, p = Math.min(1, Math.max(0, (board.t - Math.hypot(cx - board.x, cy - board.y) / 2600) / .24)), s = board.dir > 0 ? 1 - (1 - p) ** 3 : 1 - p * p;
      if (s <= 0) continue;
      c.globalAlpha = .74; c.fillStyle = (i + j) & 1 ? '#17130f' : '#2a2119';
      const z = cell * s; c.fillRect(cx - z / 2, cy - z / 2, z + .3, z + .3);
    }
    c.globalAlpha = 1;
    if (!hole.el) return;
    hole.open = Math.min(1, hole.open + dt / .45);
    const r = hole.el.getBoundingClientRect(), e = 1 - (1 - hole.open) ** 3, m = 14, w = (r.width + 2 * m) * (.6 + .4 * e), q = (r.height + 2 * m) * (.6 + .4 * e), x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - q / 2;
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = e; c.beginPath(); c.roundRect(x, y, w, q, 24); c.fill();
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = glow; c.lineWidth = 3; c.globalAlpha = e * (.75 + .25 * Math.sin(now * 3)); c.stroke(); c.globalAlpha = 1;
  }
  function draw(dt, now) {
    const busy = board.dir || bits.length || rings.length || ghosts.length, still = [fx.shadow, fx.ground, k.x, k.y, k.size].map(v => v.toFixed(1)).join();
    const want = Math.max(0, Math.min(document.body.offsetHeight - H - 2 * M, scrollY - M));
    if (!busy && still === drawn && Math.abs(want - top) < M - 20) return;   // nothing moves: scrolling takes the picture along
    drawn = busy ? '' : still;
    if (want !== top) { top = want; el.style.transform = `translateY(${top}px)`; }
    c.clearRect(0, 0, W, H + 2 * M);
    c.save(); c.translate(0, scrollY - top); drawDark(dt, now); c.restore();
    c.save(); c.translate(0, -top);
    if (fx.shadow > 0) { const s = Math.max(.25, 1 - Math.max(0, fx.ground - k.y) / 420); c.fillStyle = `rgb(50 26 8 / ${.38 * s})`; c.beginPath(); c.ellipse(k.x + k.size * .06, fx.ground + 1, k.size * .5 * s, k.size * .075 * s, 0, 0, TAU); c.fill(); }
    for (const g of rings) { g.t += dt / .55; if (g.t >= 1) continue; const e = 1 - (1 - g.t) ** 3; c.globalAlpha = .6 * (1 - g.t); c.strokeStyle = accent; c.lineWidth = 4 * (1 - g.t) + .5; c.beginPath(); c.ellipse(g.x, g.y, g.r * e, g.r * e * .26, 0, 0, TAU); c.stroke(); }
    while (rings[0]?.t >= 1) rings.shift();
    for (const g of ghosts) {
      g.t += dt / .3; if (g.t >= 1) continue;
      const s = k.size / 114;
      c.save(); c.translate(g.x, g.y); c.scale(g.sx, g.sy); c.translate(0, -k.size * .53); c.scale(g.dir, 1); c.rotate(g.rot * Math.PI / 180); c.scale(s, s); c.translate(-57, -75);
      c.globalAlpha = .24 * (1 - g.t); c.fillStyle = accent; c.fill(shape); c.restore();
    }
    while (ghosts[0]?.t >= 1) ghosts.shift();
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i], d = Math.exp(-b.drag * dt); b.t += dt;
      if (b.t >= b.life) { bits.splice(i, 1); continue; }
      const p = b.t / b.life; b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.kind === 'puff') { c.globalAlpha = .55 * (1 - p); c.fillStyle = '#d9c3a3'; c.beginPath(); c.arc(b.x, b.y, b.r * (.6 + p), 0, TAU); c.fill(); }
      else if (b.kind === 'spark') { c.globalAlpha = 1 - p * p; c.strokeStyle = b.color; c.lineWidth = b.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .035, b.y - b.vy * .035); c.stroke(); }
      else { b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 3); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillStyle = b.color; c.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); c.restore(); }
    }
    c.restore(); c.globalAlpha = 1;
  }
  size();
  return fx;
}
