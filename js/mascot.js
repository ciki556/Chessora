// The knight from the logo, redrawn as a vector so it can blink, change its face and talk. It speaks in the game review.
import { h } from './util.js';

const BODY = 'M21.8 114.5C30 91.5 46 80 69 69.5C78.5 65 79.5 55.5 75.5 47.3C74.3 59 64 67.4 52 67.4C49 67.4 47 67 44.5 67C36.5 67 31.5 70.3 28 74.7C25.7 77.8 23.4 78.7 20.8 78.7C13.5 78.7 8.4 73 8.4 66.6C8.4 63.6 9.4 61.6 11.2 59.6L37 29.7C39.3 27 42 24.8 45.2 23L42.4 11.6C47.8 13 52.3 16.4 55.6 20.6V6C61 8 65.4 12 68.3 16.6C89.5 23.5 104.3 45 104.3 70C104.3 84 100.6 92.5 96.8 99.5C94 104.6 92.8 109 94.5 114.5Z';
const BASE = 'M10.3 130.3C10.6 124.4 14.6 119.8 20.6 119.8H95C101 119.8 105.3 124.4 105.8 130.3Z';
const FACES = {
  // the logo's own eye
  calm: '<path class="ey" d="M34.4 49C35.6 45.8 36.8 42 39.4 40.4C42.2 39.2 45.4 38 48.5 36.6C47.4 39.2 46.5 42 44.7 43.7C42.2 45.9 38 47.2 34.4 49Z"/>',
  happy: '<path class="ln" d="M35.5 46.5Q39.5 37 48 41.5"/><path class="ln thin" d="M37 34.5Q42 30.5 47.5 32.5"/>',
  wow: '<circle class="ey" cx="41.5" cy="43" r="6.4"/><circle class="gl" cx="39.6" cy="40.8" r="2.1"/><path class="ln thin" d="M36.5 32Q42 27 49 29.5"/>',
  worried: '<circle class="ey" cx="41.5" cy="44" r="5.2"/><circle class="gl" cx="40" cy="42.2" r="1.7"/><path class="ln thin" d="M34.5 38.5Q40 36.5 45.5 31.5"/>',
  sleep: '<path class="ln" d="M35 43Q41 49.5 48.5 42"/><text class="zz" x="-3" y="34">z</text><text class="zz big" x="-15" y="14">Z</text>',
  // confused: the eye is a turning spiral
  dizzy: '<circle class="gl" cx="41.5" cy="43" r="12"/><circle class="ln thin" cx="41.5" cy="43" r="12"/><path class="ln thin spin" d="M42.1 43.0L42.3 43.4L42.1 44.0L41.5 44.5L40.6 44.5L39.7 44.0L39.1 43.0L39.2 41.7L40.0 40.4L41.5 39.7L43.3 39.9L44.8 41.1L45.6 43.0L45.3 45.2L43.9 47.1L41.5 48.0L38.8 47.6L36.6 45.8L35.6 43.0L36.1 39.9L38.3 37.4L41.5 36.2L45.0 36.9L47.9 39.3L49.2 43.0L48.4 47.0L45.6 50.2L41.5 51.6L37.1 50.7L33.6 47.6L32.1 43.0L33.1 38.1"/><path class="ln thin" d="M31 27Q40 21 51 27"/>',
  think: '<path class="ey" d="M34.8 43.5Q41 38.5 48.5 40Q47.5 48 41 48.4Q36.5 48.2 34.8 43.5Z"/><circle class="gl" cx="39.4" cy="42.8" r="1.6"/><path class="ln thin" d="M35.5 36Q42 32 48.5 35.5"/>',
};
const DROP = '<path class="drop" d="M60 30C63.5 35 65 37.6 65 40A5 5 0 0 1 55 40C55 37.6 56.5 35 60 30Z"/>';

/**
 * { el, face(name), talk(ms) }. Faces: calm, happy, wow, worried, think, dizzy, sleep.
 * The body is drawn twice: once as a wide outline, so the pale knight stands out on a pale page too.
 */
export function mascot({ size = 72, face = 'calm' } = {}) {
  const el = h('div', { class: 'mascot', style: { '--ms': size + 'px' }, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 114 136"><g class="rim"><path d="${BODY}"/><path d="${BASE}"/></g><g class="fill"><path d="${BASE}"/><g class="hd"><path d="${BODY}"/><circle class="ey" cx="15" cy="65" r="1.5"/>
    <g class="eyes"></g><path class="ln thin lip" d="M10.8 71.3Q16.5 73.6 22 70.4"/><ellipse class="mouth" cx="16.2" cy="72.6" rx="5.2" ry="3.4"/></g></g></svg>`;
  const eyes = el.querySelector('.eyes');
  let timer = null;
  const me = {
    el,
    face(name) { eyes.innerHTML = `<g class="lid">${FACES[name] || FACES.calm}</g>` + (name === 'worried' ? DROP : ''); el.dataset.face = name; },
    talk(ms) { clearTimeout(timer); el.classList.toggle('talk', ms > 0); if (ms > 0 && ms < Infinity) timer = setTimeout(() => el.classList.remove('talk'), ms); },
  };
  me.face(face);
  return me;
}

/** The knight standing about on a page: he hops when he appears and when he is touched. flip: he looks to the right. */
export function stander({ size = 84, face = 'happy', flip = false, hop = true } = {}) {
  const m = mascot({ size, face });
  let timer = null;
  m.el.classList.add('kn'); m.el.classList.toggle('flip', flip);
  m.hop = () => { m.el.classList.remove('kn-hop'); void m.el.offsetWidth; m.el.classList.add('kn-hop'); };
  m.el.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const was = m.el.dataset.face;
    if (!timer) { m.face('wow'); timer = setTimeout(() => { timer = null; if (m.el.dataset.face === 'wow') m.face(was); }, 1300); }
    m.hop();
  });
  if (hop && face !== 'sleep') m.hop();
  return m;
}
/** A stander with one short line in a bubble beside him. { el, k, say(text, face) } */
export function sayer(text, opts = {}) {
  const k = stander(opts), b = h('div', { class: 'kn-b', role: 'status' }, text), el = h('div', { class: 'kn-say' }, b, k.el);
  const say = (t, face) => { b.textContent = t; if (face) k.face(face); k.talk(300 + t.length * 45); k.hop(); };
  k.talk(300 + text.length * 45);
  return { el, k, say };
}
