// The front page of the lessons: a winding trail of board squares. The wooden pawn stands on the next thing to do.
import { h } from '../util.js';
import { store } from '../store.js';
import { loadLessons, trail, openStop, pawnWas, pawnIs } from '../trail.js';
import { anim, calm, emit, rays, embers, css, play, hold, SPRING } from '../fx.js';
import { scroller } from '../tour/layout.js';

const GLYPH = {
  lesson: 'M12 6.8C10 5.1 7 4.7 3.6 5V18.2C7 17.9 10 18.3 12 20C14 18.3 17 17.9 20.4 18.2V5C17 4.7 14 5.1 12 6.8ZM12 6.8V20',
  opening: 'M12 3.6L14.6 9.2L20.6 9.9L16.1 14L17.4 20L12 16.9L6.6 20L7.9 14L3.4 9.9L9.4 9.2Z',
  puzzles: 'M4.5 8H9.1A2.35 2.35 0 1 1 13.3 8H17V12.1A2.35 2.35 0 1 1 17 16.3V20H4.5V15.9A2.1 2.1 0 1 0 4.5 12.1Z',
  play: 'M12 2.8V6.6M10.2 4.6H13.8M12 8.4C10.4 5.8 4.8 6.4 4.8 10.6C4.8 13 6.6 14.8 7.4 16.4H16.6C17.4 14.8 19.2 13 19.2 10.6C19.2 6.4 13.6 5.8 12 8.4ZM7.4 19.8H16.6',
  spar: 'M7 20H17.5C17.5 13 18.5 6.5 11.5 4.8L11 3L9 5L5 11.2L6.8 13.4L11 11.6C11 14.6 7.4 15.4 7 20Z',
  review: 'M10.4 4.4A6 6 0 1 0 10.4 16.4A6 6 0 1 0 10.4 4.4ZM14.8 14.8L20 20',
  vision: 'M2.8 12C5.4 7.6 8.5 5.8 12 5.8S18.6 7.6 21.2 12C18.6 16.4 15.5 18.2 12 18.2S5.4 16.4 2.8 12ZM12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9Z',
  done: 'M4.6 12.8L9.8 18L19.6 6.8',
};
const glyphOf = n => (n.done ? 'done' : n.kind === 'go' ? n.stop.kind : n.kind === 'lesson' && n.part.id === 'openings' ? 'opening' : n.kind);

const PAWN = `<svg class="tl-pawn" viewBox="0 0 80 112" aria-hidden="true"><defs>
  <linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#a06a2c"/><stop offset=".22" stop-color="#d9a75c"/><stop offset=".42" stop-color="#f3d79b"/><stop offset=".7" stop-color="#c98f45"/><stop offset="1" stop-color="#7d4e1e"/></linearGradient>
  <radialGradient id="wh" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fbe6b6"/><stop offset=".45" stop-color="#dba95e"/><stop offset="1" stop-color="#85531f"/></radialGradient></defs>
  <ellipse class="sh" cx="40" cy="98" rx="39" ry="11" fill="#000" opacity=".3"/>
  <path fill="url(#wd)" d="M4 90C4 82 9 79 13 76C24 69 31 58 32 42H48C49 58 56 69 67 76C71 79 76 82 76 90V95C76 101 60 106 40 106S4 101 4 95Z"/>
  <path fill="none" stroke="#7d4e1e" stroke-opacity=".5" stroke-width="1.4" d="M5 91C12 98 26 100 40 100S68 98 75 91M12 77C20 83 30 84.500 40 84.500S60 83 68 77"/>
  <path fill="none" stroke="#8a5a26" stroke-opacity=".28" stroke-width="1" d="M36 46C35 62 28 74 19 82M41 46C41 64 39 74 36 83M45 47C47 62 53 73 61 80"/>
  <ellipse cx="40" cy="39" rx="19" ry="5.600" fill="url(#wd)"/><ellipse cx="40" cy="37" rx="17" ry="4" fill="#efcf90" opacity=".55"/>
  <circle cx="40" cy="19" r="18" fill="url(#wh)"/><path fill="none" stroke="#8a5a26" stroke-opacity=".25" stroke-width="1" d="M26 12C34 18 46 17 54 9M23 20C33 27 48 26 57 18M27 30C35 34 46 33 53 29"/></svg>`;
const tile = n => `<svg class="tl-sq" viewBox="0 0 148 104" aria-hidden="true"><path class="l" d="M2 38L74 74V102L2 66Z"/><path class="r" d="M146 38L74 74V102L146 66Z"/><path class="t" d="M74 2L146 38L74 74L2 38Z"/>
  <g transform="translate(74 38) scale(2 1.050) translate(-12 -12)"><path class="g" pathLength="1" d="${GLYPH[glyphOf(n)]}"/></g></svg>`;

const BEND = [0, -.5, 0, 1, 1.5, 1, .2, -.4];   // how far each square stands to the side

export function trailView(main, book, { ask } = {}) {
  let dead = false, watch = null;
  const bg = h('div', { class: 'tl-bg', 'aria-hidden': 'true' });
  const wrap = h('div', { class: 'tl' });
  main.append(bg, wrap);
  loadLessons().then(data => {
    if (dead) return;
    const { nodes, at } = trail(book, data);
    const lessons = nodes.filter(n => n.kind === 'lesson'), done = lessons.filter(n => n.done).length;
    document.getElementById('topTitle').textContent = `${done} of ${lessons.length} lessons`;
    const dots = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    dots.setAttribute('class', 'tl-dots'); dots.setAttribute('aria-hidden', 'true');
    const list = h('ol', { class: 'tl-list' });
    wrap.append(h('header', { class: 'tl-top' }, h('div', null, h('h1', null, 'Lessons'), h('p', null, `${done} of ${lessons.length} done`)),
      h('div', { class: 'tl-links' }, h('a', { class: 'btn sec sm', href: '#/book/all' }, 'All chapters'), h('button', { class: 'btn ghost sm', type: 'button', onclick: () => ask?.() }, 'Find my level'))), dots, list);

    // since the last visit the pupil has moved on: the pawn goes there from where it stood
    const old = nodes.findIndex(n => n.id === pawnWas()), from = at > 0 && old >= 0 && old < at && nodes[old].done && !calm() ? Math.max(old, at - 4) : -1;
    if (at >= 0) pawnIs(nodes[at].id);
    let lit = Infinity, circles = [];      // how far down the dots are lit while the pawn is on its way

    let open = at, part = null, step = 0;
    const els = nodes.map((n, i) => {
      if (n.part !== part) {
        part = n.part; step = 0;
        const own = lessons.filter(x => x.part === part);
        list.append(h('li', { class: 'tl-part' }, h('h2', null, part.title), h('p', null, part.blurb || ''), h('span', null, `${own.filter(x => x.done).length} of ${own.length}`)));
      }
      const btn = h('button', { type: 'button', class: 'tl-hit', 'aria-expanded': 'false', onclick: () => show(open === i && i !== at ? at : i) },
        h('span', { class: 'tl-pic', html: tile(n) + (i === at ? PAWN : '') }),
        h('span', { class: 'tl-txt' }, h('b', null, n.title), h('span', null, n.sub), n.done ? h('span', { class: 'sr' }, 'Done') : null));
      const acts = h('div', { class: 'tl-acts' });
      const li = h('li', { class: `tl-node ${n.done ? 'done' : i === at ? 'now' : 'later'} ${i % 2 ? 'odd' : ''}`, style: { '--b': BEND[step++ % BEND.length] } }, btn, acts);
      list.append(li);
      return { li, btn, acts, n, i };
    });
    if (at < 0) list.append(h('li', { class: 'tl-part' }, h('h2', null, 'You have reached the end'), h('p', null, 'Every lesson is done. Tap any square to do it again.')));

    function show(i) {
      open = i;
      for (const e of els) {
        const on = e.i === i;
        e.li.classList.toggle('open', on); e.btn.setAttribute('aria-expanded', String(on));
        e.acts.replaceChildren(...(!on ? [] : [
          h('a', { class: 'btn', href: e.n.href, onclick: () => { if (e.n.kind === 'go') openStop(e.n); } }, e.n.done ? 'Do it again' : e.i === at ? 'Start now' : 'Start here'),
          e.n.kind === 'lesson' ? h('a', { class: 'tl-read', href: '#/book/' + e.n.id }, 'Read instead') : '']));
      }
      draw();
    }
    // the dotted path runs from the foot of one square to the back of the next
    function draw() {
      const box = wrap.getBoundingClientRect();
      dots.setAttribute('width', box.width); dots.setAttribute('height', box.height);
      let out = '';
      for (let i = 0; i + 1 < els.length; i++) {
        if (els[i].n.part !== els[i + 1].n.part) continue;
        const a = els[i].li.querySelector('.tl-sq').getBoundingClientRect(), b = els[i + 1].li.querySelector('.tl-sq').getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top + 12, x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top - (i + 1 === at ? a.width * .42 : 4);
        if (y2 - y1 < 8) continue;
        const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 13)), bend = (x2 - x1) * .16;
        for (let k = 0; k <= n; k++) {
          const t = k / n, s = t * t * (3 - 2 * t);
          out += `<circle class="${els[i].n.done || els[i].n.passed ? 'on' : ''}" data-i="${i}" cx="${(x1 + (x2 - x1) * s + Math.sin(t * Math.PI) * bend * .3).toFixed(1)}" cy="${(y1 + (y2 - y1) * t).toFixed(1)}" r="3.600"/>`;
        }
      }
      dots.innerHTML = out;
      circles = [...dots.children].filter(c => from >= 0 && c.dataset.i >= from && c.dataset.i < at && c.classList.contains('on'));
      light();
    }
    const light = () => circles.forEach(c => c.classList.toggle('on', Number(c.getAttribute('cy')) <= lit));

    /** The pawn hops down the dots, square by square. Each square it leaves gets its tick; the one it reaches lights up. */
    async function walk() {
      const goal = els[at].li, still = goal.querySelector('.tl-pawn'), page = scroller();
      wrap.classList.add('walking'); goal.classList.add('ahead');
      for (let i = from; i < at; i++) if (els[i].n.done) els[i].li.classList.add('leaving');
      const pic = still.getBoundingClientRect(), tile = goal.querySelector('.tl-sq').getBoundingClientRect(), dx = pic.left - tile.left, dy = pic.bottom - tile.top;
      const shade = h('i', { class: 'tl-shade', style: { width: pic.width * .9 + 'px' } }), pawn = h('div', { class: 'tl-walker', style: { width: pic.width + 'px' }, html: PAWN });
      wrap.append(shade, pawn);
      const spot = i => { const b = wrap.getBoundingClientRect(), r = els[i].li.querySelector('.tl-sq').getBoundingClientRect(); return [r.left - b.left + dx + pic.width / 2, r.top - b.top + dy, r]; };
      let x, y, follow = true;
      const free = () => { follow = false; };                      // the reader scrolls: leave the page alone
      for (const e of ['wheel', 'touchmove']) addEventListener(e, free, { passive: true, once: true });
      const put = (px, py, up, sx = 1, sy = 1) => {
        pawn.style.transform = `translate(${px - pic.width / 2}px, ${py - pic.height - up}px) scale(${sx}, ${sy})`;
        shade.style.transform = `translate(${px - pic.width * .45}px, ${py - pic.width * .2}px) scale(${1 - up / 260})`;
        lit = py; light();
        if (follow) { const want = page.scrollTop + pawn.getBoundingClientRect().bottom - innerHeight * .52; page.scrollTop += (want - page.scrollTop) * .14; }
      };
      const run = (ms, f) => new Promise(res => { const t0 = performance.now(), step = t => { if (dead) return res(); const k = Math.max(0, Math.min(1, (t - t0) / ms)); f(k); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
      const squash = (ms, by) => run(ms, k => { const s = Math.sin(k * Math.PI) * by; put(x, y, 0, 1 + s, 1 - s); });
      [x, y] = spot(from); put(x, y, 0);
      page.scrollTop += pawn.getBoundingClientRect().bottom - innerHeight * .52;
      await run(520, () => {});
      let n = 0;
      for (let i = from; i < at && !dead; i++) {
        const [x0, y0] = [x, y], [x1, y1] = spot(i + 1), hops = i + 1 < at ? 2 : Math.max(2, Math.min(4, Math.round((y1 - y0) / 85)));
        for (let j = 1; j <= hops && !dead; j++) {
          const end = j === hops, t = j / hops, s = t * t * (3 - 2 * t), ax = x, ay = y, bx = x0 + (x1 - x0) * s, by = y0 + (y1 - y0) * t, high = end ? 74 : 40;
          await squash(110, .13);
          if (dead) return;
          await run(end ? 380 : 270, k => { const up = 4 * high * k * (1 - k), v = Math.abs(1 - 2 * k) * .1; put(ax + (bx - ax) * k, ay + (by - ay) * k, up, 1 - v, 1 + v); });
          [x, y] = [bx, by];
          if (dead) return;
          if (j === 1) tick(els[i].li);
          if (!(end && i + 1 === at)) play('hopDown', { i: n++ });
        }
      }
      if (dead) return;
      play('arrive');
      goal.classList.remove('ahead'); wrap.classList.remove('walking'); pawn.remove(); shade.remove(); lit = Infinity; light();
      anim(goal.querySelector('.tl-pic'), [{ transform: 'none' }, { transform: 'translateY(11px)', offset: .3 }, { transform: 'translateY(-3px)', offset: .65 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
      anim(still, [{ transform: 'scale(1.16, .8)' }, { transform: 'scale(.95, 1.07)', offset: .5 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      anim(goal.querySelector('.tl-acts'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 160, easing: SPRING, fill: 'backwards' });
      const r = still.getBoundingClientRect();
      emit(document.body, [...rays(r.left + r.width / 2, r.bottom - 8, 16, { color: css('--accent'), r: r.width * .5, speed: 300 }), ...embers(r.left + r.width / 2, r.bottom - 10, 14, { spread: r.width * .6 })]);
      for (const e of ['wheel', 'touchmove']) removeEventListener(e, free);
    }
    function tick(li) {
      if (!li.classList.contains('leaving')) return;
      li.classList.replace('leaving', 'ticked');
      play('page');
      anim(li.querySelector('.tl-sq .g'), [{ strokeDasharray: '1 2', strokeDashoffset: 1 }, { strokeDasharray: '1 2', strokeDashoffset: 0 }], { duration: 380, delay: 120, easing: 'ease-out', fill: 'backwards' });
      anim(li.querySelector('.tl-pic'), [{ transform: 'none' }, { transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }
    const back = h('button', { type: 'button', class: 'btn tl-back', hidden: true, onclick: () => { show(at); els[at].li.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 'Back to my lesson');
    wrap.append(back);
    show(at);
    watch = new ResizeObserver(draw); watch.observe(wrap);
    if (from >= 0) requestAnimationFrame(() => requestAnimationFrame(() => { if (!dead) hold(walk()); }));
    else if (at > 0) {
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!dead) els[at].li.scrollIntoView({ block: at > 1 ? 'center' : 'nearest' }); }));
    }
    if (at >= 0) { const io = new IntersectionObserver(es => { back.hidden = es.at(-1).isIntersecting; }); io.observe(els[at].li); const w = watch; watch = { disconnect() { io.disconnect(); w.disconnect(); } }; }
  }).catch(err => { wrap.append(h('p', { class: 'muted' }, 'Could not load the lessons: ' + err.message)); });
  return () => { dead = true; watch?.disconnect(); };
}
