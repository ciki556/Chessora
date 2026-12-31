// Settings: light / dark mode, dark colorway, accent colour, board colours and piece set.
import { h, setPieceSet } from '../util.js';
import { store } from '../store.js';
import { ACCENTS, DARKS, accent, dark, setAccent, setDark, theme, setTheme } from '../look.js';
import { picture, PICTURES } from '../pictures.js';
import { voicePanel } from '../voice.js';
import { playTour } from '../tour/index.js';
import { MATES } from '../mate.js';
import { sound, play, PACKS } from '../sound.js';

export function render(main) {
  const list = h('div', { class: 'set-list' }), prev = h('div', { class: 'card set-prev' });
  main.append(h('div', { class: 'wrap' }, h('h1', null, 'Settings'), h('div', { class: 'set-grid' }, list, prev)));

  const voice = voicePanel();
  const choice = (options, current, pick) => h('div', { class: 'choice' }, options.map(([v, label, mark]) =>
    h('button', { type: 'button', 'aria-pressed': String(v === current), onclick: () => pick(v) }, mark || null, label)));
  const squares = (a, b) => h('span', { class: 'sqs', style: { '--a': a, '--b': b } });
  const knight = dir => h('img', { src: `img/pieces/${dir}wN.svg`, alt: '' });

  function draw() {
    const board = store.get('boardTheme', 'brown'), pieces = store.get('pieceSet', 'staunty');
    const focused = document.activeElement?.dataset?.dark;
    list.replaceChildren(
      h('section', { class: 'card' }, h('h2', null, 'Mode'), choice([['light', '☀ Light'], ['dark', '☾ Dark']], theme(), setTheme)),
      h('section', { class: 'card' }, h('h2', null, 'Dark mode colors'), h('div', { class: 'darks' }, DARKS.map(([id, name]) =>
        h('button', { type: 'button', class: 'dk', 'data-dark': id, 'aria-pressed': String(theme() === 'dark' && id === dark()), onclick: () => setDark(id) },
          h('span', { class: 'mini', 'aria-hidden': 'true' }, h('i'), h('span', null, h('u'), h('u'), h('b'))), h('span', { class: 'nm' }, name))))),
      h('section', { class: 'card' }, h('h2', null, 'Accent color'), h('div', { class: 'swatches' }, [...(theme() === 'dark' ? [['own', 'Matching']] : []), ...ACCENTS].map(([id, name]) =>
        h('button', { type: 'button', class: 'swatch', 'data-accent': id, 'aria-pressed': String(id === accent()), onclick: () => setAccent(id) }, h('i'), name)))),
      h('section', { class: 'card' }, h('h2', null, 'Board'), choice([['brown', 'Brown', squares('#edd6b0', '#b88762')], ['green', 'Green', squares('#ebecd0', '#739552')]], board, v => { store.set('boardTheme', v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'Pieces'), choice([['staunty', 'Staunty', knight('staunty/')], ['classic', 'Classic', knight('')]], pieces, v => { store.set('pieceSet', v); setPieceSet(v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'Checkmate'), h('p', { class: 'small muted' }, 'What you see when a game against a bot ends in mate, and in Game Review.'),
        h('div', { class: 'set-mate' }, choice([['mix', 'Take turns'], ...MATES, ['off', 'Off']], store.get('mateFx', 'mix'), v => { store.set('mateFx', v); draw(); }))),
      h('section', { class: 'card' }, h('h2', null, 'Sounds'), choice([[true, 'On'], [false, 'Off']], !sound.muted, v => { sound.muted = !v; if (v) play('right'); draw(); }),
        sound.muted ? null : [h('p', { class: 'small muted', style: { margin: '14px 0 8px' } }, 'Sound set. Checkmates against bots keep their own sounds.'), choice(PACKS, sound.pack, v => { sound.pack = v; play('solved', { delay: 120 }); draw(); })]),
      h('section', { class: 'card' }, h('h2', null, 'The knight’s voice'), h('p', { class: 'small muted' }, 'Reads the comments aloud in Game Review and when you play the coach.'), voice.el),
      h('section', { class: 'card' }, h('h2', null, 'Tour'), h('p', { class: 'small muted' }, 'The knight shows you around the site once more.'), h('button', { type: 'button', class: 'btn sec sm', onclick: () => playTour() }, 'Take the tour')));
    if (focused) list.querySelector(`.dk[data-dark="${focused}"]`)?.focus();   // the buttons were redrawn
    prev.replaceChildren(picture(PICTURES.fork, 'Preview'), h('div', { class: 'bar', style: { marginTop: '12px' } }, h('i', { style: { width: '60%' } })),
      h('div', { class: 'row' }, h('b', null, 'Preview'), h('span', { class: 'btn sm' }, 'Button')));
  }
  window.addEventListener('chessora-look', draw);
  draw();
  return () => { window.removeEventListener('chessora-look', draw); voice.off(); };
}
