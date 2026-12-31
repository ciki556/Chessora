// The conveyor belt behind the knight on the welcome screen: small boards that show what the app does, playing by themselves.
import { h } from '../js/util.js';
import { Chess } from '../vendor/chess.js';
import { Board } from '../js/board.js';

// A move is 'e2e4'; an object changes what is drawn on the board after the move before it.
const SHOW = [
  { name: 'Puzzles', fen: '3r3k/ppp2Qpp/2n4N/8/3P2PK/3q4/PP5P/8 w - - 5 35', play: ['f7g8', 'd8g8', 'h6f7', { marks: { f7: 'good' } }] },
  { name: 'Game review', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', side: 'black', play: ['g8f6', { badge: 'f6' }, { arrows: [{ from: 'h5', to: 'f7', color: 'red' }] }, { back: true, arrows: [{ from: 'g7', to: 'g6', color: 'green' }], marks: { g6: 'good' } }] },
  { name: 'Openings', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', play: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', { arrows: [{ from: 'c4', to: 'f7', color: 'orange' }] }] },
  { name: 'Endgames', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', play: ['c1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', { arrows: [{ from: 'b7', to: 'b8', color: 'green' }] }] },
  { name: 'Streak', days: 7 },
];
const HOLD = 2;   // beats to look at the end before it starts again

function boardCard(s) {
  const box = h('div', { class: 'c-pic' }), b = new Board(box, { wrap: false, coords: false, fen: s.fen, orientation: s.side || 'white' });
  const badge = h('span', { class: 'i-badge', hidden: true }, '??'); b.root.append(badge);
  const draw = (fen, d = {}, last = null, animate = true) => {
    b.setPosition(fen, { animate }); b.setLastMove(last);   // apart, so that these boards make no sound
    b.setMarks(d.marks); b.setArrows(d.arrows);
    badge.hidden = !d.badge;
    if (d.badge) { const [x, y] = b.xy(d.badge); badge.style.left = (x + 1) * 12.5 + '%'; badge.style.top = y * 12.5 + '%'; }
  };
  // every beat worked out once, by the rules
  const g = new Chess(s.fen), beats = [[s.fen]]; let last = null, d = {};
  for (const p of s.play) {
    if (typeof p === 'string') { last = [p.slice(0, 2), p.slice(2, 4)]; g.move({ from: last[0], to: last[1] }); d = {}; } else if (p.back) { last = null; d = p; } else d = { ...d, ...p };
    beats.push([p.back ? s.fen : g.fen(), d, last]);
  }
  return { box, length: beats.length, show: (i, animate) => draw(...[...beats[i], ...Array(3 - beats[i].length)].slice(0, 3), animate) };
}
function streakCard(s) {
  const n = h('b', null, '0'), days = Array.from({ length: s.days }, () => h('i'));
  const box = h('div', { class: 'c-pic c-streak' }, h('img', { src: 'img/icons/streak.svg', alt: '' }), n, h('div', null, days));
  return { box, length: s.days + 1, show: i => { n.textContent = i; days.forEach((x, k) => x.classList.toggle('on', k < i)); } };
}

/** { el, stop() }. With `still` nothing moves and every picture shows its end. */
export function belt(still) {
  const cards = [];
  // the row is there twice, so that the belt can run on without a seam
  const el = h('div', { class: 'w-belt' }, h('ul', null, (still ? [0] : [0, 1]).flatMap(() => SHOW.map((s, k) => {
    const c = s.fen ? boardCard(s) : streakCard(s); cards.push({ c, k });
    return h('li', null, h('b', null, s.name), c.box);
  }))));
  let beat = 0;
  const step = first => cards.forEach(({ c, k }) => {
    const i = still ? c.length - 1 : (beat + k * 2) % (c.length + HOLD);
    if (i < c.length) c.show(i, !first && i > 0);
  });
  step(true);
  const timer = still ? 0 : setInterval(() => { if (!document.hidden) { beat++; step(); } }, 1000);
  return { el, stop: () => clearInterval(timer) };
}
