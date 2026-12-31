// Small charts drawn as SVG in the site's own colours: a line over time and bars by month. Both can be read with the
// mouse, a finger or the arrow keys, and each has the same numbers as a table below it.
import { h } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, ...kids) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v); e.append(...kids.filter(k => k != null)); return e; }

/** Round tick values from lo to hi, about n of them. */
function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n || 1, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step / 1e6; v += step) out.push(+v.toFixed(6));
  return out;
}

/**
 * points: [{ x: number, y, name: text for the tooltip and the table }]
 * kind: 'line' | 'bar'; fmt(y): number in words; xTicks: [{ x, text }]; label: what the picture shows, for screen readers
 */
export function chart({ points, kind = 'line', fmt = String, xTicks, label, cols }) {
  const H = 230, box = h('div', { class: 'chart' }), tip = h('div', { class: 'chart-tip', hidden: true });
  const pic = h('div', { class: 'chart-pic', tabindex: 0, role: 'img', 'aria-label': label });
  const table = h('details', { class: 'chart-table small' }, h('summary', null, 'Show as a table'), h('div', { class: 'chart-scroll' }, h('table', { class: 't' }, h('tr', null, cols.map(c => h('th', null, c))), points.slice().reverse().map(p => h('tr', null, h('td', null, p.name), h('td', null, fmt(p.y)))))));
  pic.append(tip);
  box.append(pic, table);
  let sel = -1, place = () => {};
  function draw(W) {
    pic.querySelector('svg')?.remove();
    const ys = points.map(p => p.y), top = Math.max(...ys), low = kind === 'bar' ? 0 : Math.min(...ys), pad = kind === 'bar' ? 0 : Math.max(10, (top - low) * 0.12);
    const y0 = low - pad, y1 = top + (kind === 'bar' ? top * 0.12 || 1 : pad), L = 40, R = 14, T = 10, B = 26;
    const x0 = points[0].x, x1 = points.at(-1).x, bw = (W - L - R) / points.length;
    const X = (p, i) => (kind === 'bar' ? L + bw * (i + 0.5) : x1 === x0 ? (L + W - R) / 2 : L + ((p.x - x0) / (x1 - x0)) * (W - L - R)), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    const svg = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
    for (const v of ticks(y0, y1)) svg.append(s('line', { class: 'grid', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), s('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, fmt(v)));
    let last = -99;
    for (const t of xTicks) {
      const i = points.findIndex(p => p.x >= t.x), x = kind === 'bar' ? X(points[i], i) : X(t);
      if (x - last < 52 || x > W - R - (kind === 'bar' ? 0 : 10)) continue;
      last = x;
      svg.append(s('text', { x, y: H - 6, 'text-anchor': 'middle' }, t.text));
    }
    const rule = s('line', { class: 'rule', y1: T, y2: H - B, visibility: 'hidden' }), dot = s('circle', { class: 'dot', r: 5, visibility: 'hidden' });
    let bars = [];
    if (kind === 'line') {
      svg.append(s('path', { class: 'area', d: points.map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('') + `L${X(points.at(-1)).toFixed(1)} ${H - B}L${X(points[0]).toFixed(1)} ${H - B}Z` }), rule, s('path', { class: 'line', d: points.map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('') }), s('circle', { class: 'dot', r: 4, cx: X(points.at(-1)), cy: Y(points.at(-1).y) }), dot);
    } else {
      const w = Math.min(34, bw - 4), base = Y(0);
      bars = points.map((p, i) => { const x = X(p, i) - w / 2, y = Y(p.y), r = Math.min(4, base - y); return s('path', { class: 'col', d: `M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${base}Z` }); });
      svg.append(...bars);
    }
    pic.prepend(svg);
    place = i => {
      sel = i;
      const on = i >= 0;
      tip.hidden = !on;
      for (const e of [rule, dot]) e.setAttribute('visibility', on ? 'visible' : 'hidden');
      bars.forEach((b, k) => b.classList.toggle('dim', on && k !== i));
      if (!on) return;
      const p = points[i], x = X(p, i), y = Y(p.y);
      rule.setAttribute('x1', x); rule.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      tip.replaceChildren(h('b', null, fmt(p.y)), h('span', null, p.name + (p.more ? ` · ${p.more}` : '')));
      tip.style.left = Math.max(4, Math.min(W - tip.offsetWidth - 4, x - tip.offsetWidth / 2)) + 'px';
      tip.style.top = Math.max(0, y - tip.offsetHeight - 12) + 'px';
    };
    pic.onpointermove = pic.onpointerdown = e => {
      const x = e.clientX - pic.getBoundingClientRect().left;
      let best = 0;
      points.forEach((p, i) => { if (Math.abs(X(p, i) - x) < Math.abs(X(points[best], best) - x)) best = i; });
      place(best);
    };
  }
  pic.addEventListener('pointerleave', () => place(-1));
  pic.addEventListener('blur', () => place(-1));
  pic.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    place(Math.max(0, Math.min(points.length - 1, sel < 0 ? points.length - 1 : sel + d)));
  });
  let width = 0;
  new ResizeObserver(([e]) => { const w = Math.floor(e.contentRect.width); if (w && w !== width) { width = w; draw(w); } }).observe(pic);
  return box;
}
