// Calculation Trainer: a gym for calculating — visualisation, accuracy, the opponent's replies, efficiency
// and speed, each with its own rating, plus a 25-minute daily session and a progress dashboard.
// Modules live in js/calc/; ratings and history in js/calc/rating.js (localStorage, like the rest of the site).
import { h } from '../util.js';
import { store, streak } from '../store.js';
import { CATS, rating, played, overall, history, ratingOn, daysAgo, START } from '../calc/rating.js';

const MODULES = {
  blind: { name: 'Blind calculation', cat: 'vis', icon: 'wB', blurb: 'Read a line, keep the board still, then set up the position at the end of it.', load: () => import('../calc/blind.js') },
  tactical: { name: 'Tactical calculation', cat: 'acc', icon: 'wN', blurb: 'Your move, their strongest reply, your next move — all before anything moves.', load: () => import('../calc/tact.js') },
  response: { name: 'Opponent response', cat: 'opp', icon: 'bN', blurb: 'A move is on the table. What is the most dangerous answer to it?', load: () => import('../calc/resp.js') },
  efficiency: { name: 'Calculation efficiency', cat: 'eff', icon: 'wQ', blurb: 'Up to three candidates, the reply to each, a verdict — and knowing when to stop.', load: () => import('../calc/eff.js') },
  speed: { name: 'Calculation speed', cat: 'speed', icon: 'wK', blurb: 'Timed sets: 10, 30 or 90 seconds a position. Accuracy is scored apart from speed.', load: () => import('../calc/speed.js') },
};

// The daily session: 5 + 5 + 10 + 5 minutes.
const SESSION = [
  { key: 'speed', min: 5, title: 'Tactical pattern recognition', opts: { mode: 'rapid' } },
  { key: 'blind', min: 5, title: 'Blind calculation', opts: {} },
  { key: 'tactical', min: 10, title: 'Deep calculation', opts: {} },
  { key: 'efficiency', min: 5, title: 'Calculation efficiency', opts: {} },
];

export async function render(main, args) {
  const [sub, a1] = args;
  if (sub === 'stats') return dashboard(main);
  if (sub === 'session') return session(main);
  if (MODULES[sub]) {
    const mod = await MODULES[sub].load();
    const opts = {};
    if (sub === 'speed' && a1) opts.mode = a1;
    if (sub === 'tactical' && a1) store.set('calc.tact.theme', a1);
    if (sub === 'blind' && a1) store.set('calc.blind.level', Number(a1));
    mod.run(main, opts);
    return;
  }
  return hub(main);
}

/* ------------------------------------------------------------------ hub */
async function hub(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  const cr = overall();
  const n = Object.keys(CATS).reduce((s, k) => s + played(k), 0);
  const today = store.get(`calc.sessions.${daysAgo(0)}`);
  wrap.append(h('div', { class: 'hero calc-hero' },
    h('div', null,
      h('div', { class: 'label' }, 'Calculation Trainer'),
      h('h1', null, 'The calculation gym'),
      h('p', null, 'Calculate faster, see further and stop when you have seen enough. Every position is a real one — from Lichess games and from your own — and every move you try is checked by Stockfish, so any equally good answer counts.'),
      h('div', { class: 'calc-row' },
        h('a', { class: 'btn', href: '#/calc/session' }, today ? 'Daily session ✓ — again?' : 'Start today\'s session (25 min)'),
        h('a', { class: 'btn sec', href: '#/calc/stats' }, 'Progress'))),
    h('div', { class: 'calc-cr' }, h('small', null, 'Calculation Rating'), h('b', null, n ? cr : '—'), h('small', null, n ? `${n} exercises` : 'not rated yet'))));

  const catRow = h('div', { class: 'calc-cats' });
  for (const [k, c] of Object.entries(CATS)) {
    const r = rating(k), p = played(k);
    catRow.append(h('div', { class: 'calc-cat' }, h('small', null, c.short), h('b', null, p ? r : '—'),
      h('div', { class: 'calc-meter' }, h('i', { style: { width: p ? Math.max(4, Math.min(100, (r - 400) / 16)) + '%' : '0' } })),
      h('small', { class: 'muted' }, `${Math.round(c.w * 100)}% of CR`)));
  }
  wrap.append(catRow);

  const grid = h('div', { class: 'calc-modules' });
  const [blind, tact] = await Promise.all([import('../calc/blind.js'), import('../calc/tact.js')]);
  const speedMod = await import('../calc/speed.js');
  for (const [k, m] of Object.entries(MODULES)) {
    const card = h('a', { class: 'calc-mod', href: `#/calc/${k}` },
      h('img', { src: `img/pieces/${m.icon}.svg`, alt: '' }),
      h('div', null, h('b', null, m.name), h('p', { class: 'small muted' }, m.blurb),
        h('span', { class: 'small' }, played(m.cat) ? `${CATS[m.cat].short} ${rating(m.cat)}` : 'Not started')));
    grid.append(card);
    // module options
    if (k === 'blind') {
      const row = h('div', { class: 'calc-opts' }, h('small', { class: 'muted' }, 'Level: '));
      blind.LEVELS.forEach(l => row.append(h('a', { class: 'pill' + (l.n === blind.level() ? ' g' : ''), href: `#/calc/blind/${l.n}` }, `${l.n} · ${l.plies}`)));
      row.append(h('small', { class: 'muted' }, ` half-moves · deepest seen: ${blind.stats().maxDepth || '—'}`));
      card.after(row); grid.append(row);
    }
    if (k === 'tactical') {
      const row = h('div', { class: 'calc-opts' }, h('small', { class: 'muted' }, 'Theme: '));
      const cur = store.get('calc.tact.theme', 'all');
      tact.THEMES.forEach(([t, name]) => row.append(h('a', { class: 'pill' + (t === cur ? ' g' : ''), href: `#/calc/tactical/${t}` }, name)));
      grid.append(row);
    }
    if (k === 'speed') {
      const row = h('div', { class: 'calc-opts' }, h('small', { class: 'muted' }, 'Mode: '));
      Object.entries(speedMod.MODES).forEach(([id, md]) => row.append(h('a', { class: 'pill', href: `#/calc/speed/${id}` }, `${md.name} · ${md.secs}s`)));
      grid.append(row);
    }
  }
  wrap.append(h('h2', null, 'Train one skill'), grid);
  wrap.append(h('div', { class: 'card small muted', style: { marginTop: '18px' } },
    h('b', null, 'How the rating works. '),
    'Each skill has its own rating, which moves like a chess rating: beating an exercise above your level gains a lot, an easy one almost nothing, so solving easy positions over and over cannot inflate it. The Calculation Rating is the weighted mean: accuracy 35%, visualisation 25%, opponent response 20%, efficiency 10%, speed 10%. Exercises get harder as the rating rises, and easier — and more focused on what you keep missing — after a bad run. Speed never raises the difficulty by itself.'));
}

/* ------------------------------------------------------------------ dashboard */
function lineChart(points, { height = 180, label = 'Calculation Rating' } = {}) {
  // one series: no legend, the title names it. Points: [{x: 'YYYY-MM-DD', y}]
  const W = 640, H = height, P = { l: 40, r: 12, t: 12, b: 24 };
  const wrap = h('div', { class: 'calc-chart' });
  if (points.length < 2) { wrap.append(h('p', { class: 'small muted' }, 'The graph appears after two days of training.')); return wrap; }
  const ys = points.map(p => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi - lo < 60) { lo -= 30; hi += 30; }
  lo = Math.floor(lo / 50) * 50; hi = Math.ceil(hi / 50) * 50;
  const x = i => P.l + (i / (points.length - 1)) * (W - P.l - P.r);
  const y = v => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${label} by day, from ${points[0].y} to ${points.at(-1).y}`);
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
  for (let v = lo; v <= hi; v += Math.max(50, Math.round((hi - lo) / 4 / 50) * 50)) {
    el('line', { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), class: 'grid' });
    el('text', { x: P.l - 6, y: y(v) + 4, class: 'ax', 'text-anchor': 'end' }).textContent = v;
  }
  [0, points.length - 1].forEach(i => { el('text', { x: x(i), y: H - 6, class: 'ax', 'text-anchor': i ? 'end' : 'start' }).textContent = points[i].x.slice(5); });
  el('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(''), class: 'ln' });
  const last = points.length - 1;
  el('circle', { cx: x(last), cy: y(points[last].y), r: 4, class: 'dot' });
  // hover: crosshair + tooltip
  const cross = el('line', { y1: P.t, y2: H - P.b, class: 'cross' });
  const hov = el('circle', { r: 4, class: 'dot' });
  cross.style.display = hov.style.display = 'none';
  const tip = h('div', { class: 'calc-tip' });
  tip.style.display = 'none';
  const hit = el('rect', { x: P.l, y: 0, width: W - P.l - P.r, height: H, fill: 'transparent' });
  hit.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect();
    const fx = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(last, Math.round(((fx - P.l) / (W - P.l - P.r)) * last)));
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
    hov.setAttribute('cx', x(i)); hov.setAttribute('cy', y(points[i].y));
    cross.style.display = hov.style.display = '';
    tip.style.display = '';
    tip.textContent = `${points[i].x}: ${points[i].y}`;
    tip.style.left = (x(i) / W) * 100 + '%';
    tip.style.top = (y(points[i].y) / H) * 100 + '%';
  });
  hit.addEventListener('pointerleave', () => { cross.style.display = hov.style.display = tip.style.display = 'none'; });
  wrap.append(svg, tip);
  return wrap;
}

function change(key) {
  const now = key === 'cr' ? overall() : rating(key);
  const a7 = ratingOn(daysAgo(7), key), a30 = ratingOn(daysAgo(30), key);
  const f = (v) => v == null ? '—' : (now - v >= 0 ? '+' : '−') + Math.abs(now - v);
  return [f(a7), f(a30)];
}

function calcStreak() {
  const days = store.get('days', {});
  let n = 0; const d = new Date();
  if (!days[d.toISOString().slice(0, 10)]?.calc) d.setDate(d.getDate() - 1);
  while (days[d.toISOString().slice(0, 10)]?.calc) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

async function dashboard(main) {
  const wrap = h('div', { class: 'wrap' });
  main.append(wrap);
  const hist = history();
  const [c7, c30] = change('cr');
  const timed = hist.filter(x => x.ms && x.m !== 'speed');
  const avgT = timed.length ? timed.slice(-100).reduce((s, x) => s + x.ms, 0) / Math.min(100, timed.length) / 1000 : 0;
  const acc = hist.length ? hist.slice(-200).filter(x => x.score >= 0.75).length / Math.min(200, hist.length) : 0;
  const maxDepth = store.get('calc.blind.maxDepth', 0);
  wrap.append(h('div', { class: 'calc-head' }, h('a', { class: 'btn ghost sm', href: '#/calc' }, '←'), h('div', { class: 'calc-title' }, 'Calculation progress')));

  const tiles = [
    ['Calculation Rating', hist.length ? overall() : '—', `${c7} in 7 days · ${c30} in 30`],
    ['Accuracy', hist.length ? Math.round(acc * 100) + '%' : '—', 'exercises scored 75% or more (last 200)'],
    ['Average time', avgT ? avgT.toFixed(0) + ' s' : '—', 'per exercise, untimed modules'],
    ['Deepest line seen', maxDepth ? maxDepth + ' half-moves' : '—', 'blind calculation, every piece right'],
    ['Training streak', calcStreak() + (calcStreak() === 1 ? ' day' : ' days'), `site streak ${streak()} day${streak() === 1 ? '' : 's'}`],
  ];
  wrap.append(h('div', { class: 'calc-tiles' }, ...tiles.map(([k, v, s]) => h('div', { class: 'calc-tile' }, h('small', null, k), h('b', null, v), h('small', { class: 'muted' }, s)))));

  const days = store.get('calc.days', {});
  const pts = Object.keys(days).sort().slice(-60).map(d => ({ x: d, y: days[d].cr }));
  wrap.append(h('div', { class: 'card' }, h('div', { class: 'label' }, 'Calculation Rating by day'), lineChart(pts)));

  // skill table — also the table view of the small charts
  const rows = Object.entries(CATS).map(([k, c]) => {
    const [d7, d30] = change(k);
    const sp = Object.keys(days).sort().slice(-30).map(d => ({ x: d, y: days[d][k] }));
    return h('tr', null, h('td', null, h('b', null, c.name)), h('td', { class: 'num' }, played(k) ? rating(k) : '—'), h('td', { class: 'num' }, played(k)),
      h('td', { class: 'num' }, d7), h('td', { class: 'num' }, d30), h('td', { class: 'num' }, Math.round(c.w * 100) + '%'), h('td', { class: 'spark' }, sp.length > 1 ? lineChart(sp, { height: 50, label: c.name }) : ''));
  });
  wrap.append(h('div', { class: 'card' }, h('div', { class: 'label' }, 'Skills'),
    h('table', { class: 'calc-table wide' }, h('thead', null, h('tr', null, ...['Skill', 'Rating', 'Exercises', '7 days', '30 days', 'Weight', 'Last 30 days'].map((t, i) => h('th', { class: i && i < 6 ? 'num' : '' }, t)))), h('tbody', null, ...rows))));

  // weakness analysis
  const weak = [];
  const ranked = Object.keys(CATS).filter(k => played(k) >= 5).sort((a, b) => rating(a) - rating(b));
  if (ranked.length >= 2) weak.push(`Weakest skill: ${CATS[ranked[0]].name.toLowerCase()} (${rating(ranked[0])}), against ${CATS[ranked.at(-1)].name.toLowerCase()} at ${rating(ranked.at(-1))}. Train it first.`);
  const { weakThemes, THEMES } = await import('../calc/tact.js');
  const wt = weakThemes().filter(w => w[1] < 0.6).slice(0, 3);
  if (wt.length) weak.push('Patterns you miss most: ' + wt.map(([t, p, n]) => `${(THEMES.find(x => x[0] === t) || [t, t])[1].toLowerCase()} (${Math.round(p * 100)}% of ${n})`).join(', ') + '.');
  const kinds = store.get('calc.resp.kinds', {});
  const { KINDS } = await import('../calc/resp.js');
  const kw = Object.entries(kinds).filter(([, v]) => v.n >= 3).map(([k, v]) => [k, v.ok / v.n, v.n]).sort((a, b) => a[1] - b[1]);
  if (kw.length && kw[0][1] < 0.7) weak.push(`Opponent replies you miss most: ${KINDS[kw[0][0]].toLowerCase()} — found ${Math.round(kw[0][1] * 100)}% of ${kw[0][2]}.`);
  const fl = store.get('calc.eff.flags', { over: 0, under: 0, n: 0 });
  if (fl.n >= 4) {
    if (fl.over / fl.n >= 0.3) weak.push(`You over-calculate: in ${fl.over} of ${fl.n} efficiency exercises you went on after the answer was clear.`);
    if (fl.under / fl.n >= 0.3) weak.push(`You stop too early: in ${fl.under} of ${fl.n} efficiency exercises one more candidate would have found the best move.`);
  }
  const vis = history('vis').slice(-20);
  if (vis.length >= 5) {
    const byDepth = {};
    vis.forEach(x => { byDepth[x.plies] = byDepth[x.plies] || []; byDepth[x.plies].push(x.score); });
    const fail = Object.entries(byDepth).filter(([, s]) => s.length >= 2 && s.reduce((a, b) => a + b, 0) / s.length < 0.8).map(([d]) => Number(d)).sort((a, b) => a - b)[0];
    if (fail) weak.push(`Your picture starts to slip at ${fail} half-moves. Stay at that blind-calculation level until it is perfect three times running.`);
  }
  const sp = store.get('calc.speed', {});
  for (const [m, v] of Object.entries(sp)) if (v && typeof v === 'object' && v.n >= 10 && v.ok / v.n < 0.6) weak.push(`${m[0].toUpperCase() + m.slice(1)} speed sets: ${Math.round(v.ok / v.n * 100)}% right — slow down; accuracy before speed.`);
  wrap.append(h('div', { class: 'card' }, h('div', { class: 'label' }, 'What to work on'),
    weak.length ? h('ul', { class: 'calc-flags' }, ...weak.map(t => h('li', { class: 'warn' }, t))) : h('p', { class: 'small muted' }, 'Train a few days in every module and the weaknesses will show here.')));

  const recent = hist.slice(-12).reverse();
  if (recent.length) wrap.append(h('div', { class: 'card' }, h('div', { class: 'label' }, 'Recent exercises'),
    h('table', { class: 'calc-table wide' }, h('tbody', null, ...recent.map(x => h('tr', null, h('td', null, x.d), h('td', null, CATS[x.cat].short), h('td', null, x.m || ''),
      h('td', { class: 'num' }, Math.round(x.score * 100) + '%'), h('td', { class: 'num' }, x.diff), h('td', { class: 'num' }, x.r)))))));
}

/* ------------------------------------------------------------------ daily session */
async function session(main) {
  let alive = true;
  const total = SESSION.reduce((s, b) => s + b.min, 0);
  const log = [];
  const t0 = Date.now();
  for (let bi = 0; bi < SESSION.length && alive; bi++) {
    const b = SESSION[bi];
    const mod = await MODULES[b.key].load();
    const end = Date.now() + b.min * 60000;
    // intro card for the block
    main.textContent = '';
    const intro = h('div', { class: 'wrap' }, h('div', { class: 'card calc-block' },
      h('div', { class: 'label' }, `Daily session · part ${bi + 1} of ${SESSION.length}`),
      h('h2', null, `${b.title} — ${b.min} minutes`), h('p', { class: 'muted' }, MODULES[b.key].blurb),
      h('div', { class: 'calc-sbar' }, ...SESSION.map((s, i) => h('i', { class: i < bi ? 'done' : i === bi ? 'on' : '', style: { flex: s.min } }))),
      h('div', { class: 'calc-row' }, h('button', { class: 'btn', id: 'go' }, 'Start'), h('a', { class: 'btn ghost', href: '#/calc' }, 'Leave the session'))));
    main.append(intro);
    await new Promise(r => intro.querySelector('#go').addEventListener('click', r, { once: true }));
    const blockStart = Date.now();
    let blockEnd = Date.now() + b.min * 60000;
    const scores = [];
    while (Date.now() < blockEnd && alive) {
      main.textContent = '';
      const left = h('span', { class: 'pill' });
      const upd = () => { const s = Math.max(0, Math.round((blockEnd - Date.now()) / 1000)); left.textContent = `${b.title}: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`; };
      upd();
      const iv = setInterval(upd, 1000);
      const out = await mod.run(main, { ...b.opts, back: '#/calc', extra: left, onDone: r => r, limitMs: b.key === 'speed' ? Math.max(0, blockEnd - Date.now()) : undefined });
      clearInterval(iv);
      if (!main.isConnected || !location.hash.startsWith('#/calc/session')) { alive = false; break; }
      if (out) scores.push(out.score);
    }
    void end; void blockStart;
    log.push({ key: b.key, n: scores.length, avg: scores.length ? scores.reduce((a, c) => a + c, 0) / scores.length : 0 });
  }
  if (!alive) return;
  store.set(`calc.sessions.${daysAgo(0)}`, { min: Math.round((Date.now() - t0) / 60000), log });
  main.textContent = '';
  main.append(h('div', { class: 'wrap' }, h('div', { class: 'card calc-block' },
    h('div', { class: 'label' }, 'Daily session complete'),
    h('h2', null, `Calculation Rating ${overall()}`),
    h('table', { class: 'calc-table' }, h('tbody', null, ...log.map((l, i) => h('tr', null, h('td', null, SESSION[i].title), h('td', { class: 'num' }, `${l.n} exercise${l.n === 1 ? '' : 's'}`), h('td', { class: 'num' }, Math.round(l.avg * 100) + '%'))))),
    h('p', { class: 'small muted' }, `${total} minutes planned · ${Math.round((Date.now() - t0) / 60000)} minutes taken.`),
    h('div', { class: 'calc-row' }, h('a', { class: 'btn', href: '#/calc/stats' }, 'See progress'), h('a', { class: 'btn sec', href: '#/calc' }, 'Back to the gym')))));
}
