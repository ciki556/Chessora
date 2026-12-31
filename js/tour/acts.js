// The knight's own number at each stop. come: how he gets there, instead of the usual L. show: what he does while he talks.
// Every act is made of awaited tweens, so pressing Next cuts it short wherever it is.
import { h } from '../util.js';
import { ease, mix } from './clock.js';

const prop = (root, el) => { el.classList.add('tour-prop'); root.append(el); return el; };
/** Take away whatever an act left on the stage. */
export const dropProps = root => root.querySelectorAll('.tour-prop').forEach(e => e.remove());
const seen = r => r.width && r.top > 0 && r.bottom < innerHeight;

export const acts = {
  /** He falls from the sky like a comet; the board shakes. */
  comet: {
    async come({ k, fx, clk, p }) {
      const x0 = p.kx + (p.kx > innerWidth / 2 ? -1 : 1) * innerWidth * .42, y0 = -k.size * 1.5;
      k.x = x0; k.y = y0; k.dir = p.kx < x0 ? 1 : -1; k.face('wow');
      await clk.tween(620);
      for (let i = 0; i < 2; i++) { fx.tile(p.kx, p.ky - 4, 1.3); await clk.tween(130); }
      fx.shadow = 1; fx.ground = p.ky;
      let next = 0;
      await clk.tween(560, (e, t) => {
        k.x = mix(x0, p.kx, t); k.y = mix(y0, p.ky, e); k.rot = -720 * t; k.sy = 1 + .3 * e * (1 - t); k.sx = 1 / k.sy;
        fx.fire(k.x, k.y - k.size * .6, 5, 22, k.size * .28);
        if (t >= next) { fx.ghost(); next += .06; }
      }, ease.in);
      k.land(1.7); fx.shake = 16; fx.sparks(k.x, k.y - 8, 46, 1.6);
      fx.wave(k.x, k.y, { power: 1.3, far: 1500, speed: 1150 });
      await clk.tween(420);
      k.face('happy');
    },
    async show({ k, clk }) { await clk.tween(500); await k.hop(40, 320); },
  },

  /** He stamps his foot at what matters most, twice. */
  stamp: {
    async show({ k, fx, clk }) {
      for (let i = 0; i < 2; i++) { await clk.tween(260); await k.hop(26 + 26 * i, 250 + 60 * i); fx.shake = 4 + 3 * i; fx.wave(k.x, k.y, { power: 1, far: 620 }); }
    },
  },

  /** Down the list, one bounce per exercise. */
  rows: {
    async come({ k, fx, clk, root, el, p, lamp, dy }) {
      const rows = [...el.querySelectorAll('.home-row')].map(r => { const b = r.getBoundingClientRect(); return { left: b.left, width: b.width, top: b.top - dy, bottom: b.bottom - dy, height: b.height }; }).filter(seen);
      if (rows.length < 2) return k.travel(p.kx, p.ky);
      const at = (r, i) => [r.left + r.width * (i % 2 ? .66 : .5), r.bottom - r.height * .3];
      await k.travel(...at(rows[0], 0));
      lamp();
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (i) await k.jump(...at(r, i), { ms: 210, high: 46, crouch: 40, power: .45 });
        prop(root, h('div', { class: 'tour-tick', style: { left: r.left - 4 + 'px', top: r.top + 'px', width: r.width + 8 + 'px', height: r.height + 'px' } }));
        fx.sparks(k.x, k.y, 7, .7);
      }
      await k.jump(p.kx, p.ky, { ms: 560, flips: 1, crouch: 110 });
    },
  },

  /** He catches fire, and so do the days of the week. */
  fire: {
    async show({ k, fx, clk, el }) {
      const days = [...el.querySelectorAll('.wd')].map(d => d.getBoundingClientRect());
      const burn = clk.tween(2600, (e, t) => {
        const n = t < .8 ? 3 : 1;
        fx.fire(k.x, k.y - k.size * .55, n, 24, k.size * .36); fx.fire(k.x, k.y - k.size * .1, n, 17, k.size * .44);
        days.forEach((d, i) => { if (t * 9 > i + .4) fx.fire(d.left + d.width / 2, d.top + 15, Math.random() < .6 ? 1 : 0, 10, 4); });
      });
      burn.catch(() => {});
      fx.wave(k.x, k.y - k.size * .5, { color: '#f0641e', power: 1.2, far: 700 });
      for (let i = 0; i < 3; i++) { await k.hop(30 + i * 14, 290); fx.sparks(k.x, k.y - k.size * .7, 12); }
      await burn;
      k.face('happy');
    },
  },

  /** The other pieces come out of the menu and circle around him. */
  orbit: {
    async show({ k, fx, clk, root, el }) {
      const b = el.getBoundingClientRect(), from = { x: b.left + b.width / 2, y: Math.min(innerHeight - 40, b.top + b.height / 2) };
      const list = ['wQ', 'bR', 'wB', 'bP', 'wK', 'bB'].map(n => prop(root, h('img', { class: 'tour-orb', src: `img/pieces/staunty/${n}.svg`, alt: '' })));
      const R = k.size, z = k.size * .52, ms = 3400;
      clk.tween(700, t => { k.dir = Math.cos(t * Math.PI * 4) * (k.dir < 0 ? -1 : 1) || 1; }).catch(() => {});
      await clk.tween(ms, (e, t) => {
        const out = ease.io(Math.min(1, t * 5)), back = ease.io(Math.max(0, (t - .84) / .16)), r = R * out * (1 - back);
        list.forEach((o, i) => {
          const a = i / list.length * Math.PI * 2 + t * 11, deep = Math.sin(a), s = (.8 + .28 * deep) * (.3 + .7 * out) * (1 - back);
          const x = mix(from.x, k.x + Math.cos(a) * r, out), y = mix(from.y, k.y - k.size * .55 + deep * r * .3, out);
          o.style.transform = `translate(${x - z / 2}px, ${y - z / 2}px) scale(${s})`;
          o.style.width = z + 'px'; o.style.zIndex = deep > 0 ? 3 : 1;
        });
      });
      list.forEach(o => o.remove());
      fx.sparks(k.x, k.y - k.size * .55, 26); fx.wave(k.x, k.y, { power: .9 });
      await k.hop(40, 300);
    },
  },

  /** A blunder drops on his head; he butts it into a brilliant move. */
  badge: {
    async show({ k, fx, clk, root }) {
      const d = k.size * .46, x = k.x + k.size * .02, top = k.y - k.size * 1.18 - d * .62;
      const el = prop(root, h('div', { class: 'tour-badge rv-k k-blunder', style: { '--d': d + 'px' } }, '??'));
      const put = (y, sx = 1, rot = 0, s = 1) => { el.style.transform = `translate(${x - d / 2}px, ${y - d / 2}px) rotate(${rot}deg) scale(${sx * s}, ${s})`; };
      k.face('worried');
      await clk.tween(420, t => put(mix(-d, top, t)), ease.in);
      k.wobS = -2.4; fx.sparks(x, top + d / 2, 8, .6);
      await clk.tween(700, (e, t) => put(top - 5 * Math.abs(Math.sin(t * 9)) * (1 - t), 1, 16 * Math.sin(t * 22) * (1 - t)));
      k.face('think');
      k.hop(52, 380).catch(() => {});
      await clk.tween(200);
      let done = false;
      await clk.tween(620, (e, t) => {
        if (t > .5 && !done) { done = true; el.textContent = '!!'; el.classList.replace('k-blunder', 'k-brilliant'); k.face('wow'); fx.sparks(x, top - 70, 34, 1.3); fx.ring(x, top - 70, 130, { flat: 1 }); }
        put(top - 4 * 74 * t * (1 - t), Math.cos(t * Math.PI * 6), 0, 1 + .25 * t);
      });
      fx.wave(k.x, k.y, { color: '#1fb5ad', power: 1.1 });
      await clk.tween(300, t => put(top, 1, 0, mix(1.45, 1.1, t)), ease.back);
      k.face('happy');
    },
  },

  /** Promotion: he gathers strength, shoots up in a spin, gets his crown at the top and comes down like a king. */
  crown: {
    async come({ k, fx, clk, p }) {
      await k.travel(p.kx, p.ky, 1);
      k.face('think'); k.idle = 0;
      let next = 0;
      await clk.tween(620, (e, t) => {
        k.sy = mix(1, .6, e); k.sx = mix(1, 1.3, e); k.x = p.kx + Math.sin(t * 90) * 2.6 * t;
        if (t >= next) { fx.tile(p.kx, p.ky - 4, 1.4, '#e7b84a'); fx.ring(k.x, k.y, 40 + 160 * (1 - t), { life: .35 }); next += .16; }
      }, ease.out);
      k.x = p.kx; fx.dust(k.x, k.y, 1.3); fx.shake = 7;
      const up = Math.min(330, Math.max(90, p.ky - k.size * 1.75)), dir = k.dir;
      next = 0;
      await clk.tween(560, (e, t) => {
        k.y = p.ky - up * e; k.sy = 1 + .35 * (1 - e); k.sx = 1 / k.sy; k.dir = dir * Math.cos(e * Math.PI * 8);
        fx.fire(k.x, k.y - 4, 2, 16, k.size * .2);
        if (t >= next) { fx.ghost(); next += .07; }
      }, ease.out);
      k.dir = dir; k.crown(); k.face('wow');
      clk.speed = .4;   // a moment of slow motion at the top
      fx.sparks(k.x, k.y - k.size, 60, 1.7); fx.ring(k.x, k.y - k.size * .6, 420, { flat: 1, life: .5, w: 9 }); fx.wave(k.x, k.y - k.size * .6, { color: '#e7b84a', power: 1, far: 900 });
      await clk.tween(260, t => { k.lean = -8 * Math.sin(t * Math.PI); k.y = p.ky - up - 10 * Math.sin(t * Math.PI); });
      clk.speed = 1;
      await clk.tween(260, t => { k.y = mix(p.ky - up, p.ky, t); k.sy = 1 + .35 * t; k.sx = 1 / k.sy; }, ease.in);
      k.land(1.8); fx.shake = 18; k.face('happy');
      fx.wave(k.x, k.y, { color: '#e7b84a', power: 1.5, far: 1600, speed: 1100 });
      fx.confetti(k.x, k.y - k.size * .7, 130);
      await clk.tween(260);
    },
    async show({ k, fx, clk }) {
      for (let i = 0; i < 3; i++) { await k.hop(38, 300); fx.wave(k.x, k.y, { color: '#e7b84a', power: .8 }); }
      fx.confetti(k.x, k.y - k.size, 60);
      for (;;) { await clk.tween(700); fx.sparks(k.x + (Math.random() - .5) * k.size * .6, k.y - k.size * 1.25, 3, .4); }   // the crown glitters until he goes
    },
  },
};
