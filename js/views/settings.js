// Settings: accent colour, light / dark mode, board colours and piece set.
import { h, setPieceSet } from '../util.js';
import { store } from '../store.js';
import { ACCENTS, accent, setAccent, theme, setTheme } from '../look.js';
import { picture, PICTURES } from '../pictures.js';
import { voicePanel } from '../voice.js';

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
    list.replaceChildren(
      h('section', { class: 'card' }, h('h2', null, 'Accent color'), h('div', { class: 'swatches' }, ACCENTS.map(([id, name]) =>
        h('button', { type: 'button', class: 'swatch', 'data-accent': id, 'aria-pressed': String(id === accent()), onclick: () => setAccent(id) }, h('i'), name)))),
      h('section', { class: 'card' }, h('h2', null, 'Mode'), choice([['light', '☀ Light'], ['dark', '☾ Dark']], theme(), setTheme)),
      h('section', { class: 'card' }, h('h2', null, 'Board'), choice([['brown', 'Brown', squares('#edd6b0', '#b88762')], ['green', 'Green', squares('#ebecd0', '#739552')]], board, v => { store.set('boardTheme', v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'Pieces'), h('p', { class: 'small muted' }, 'Staunty by sadsnake1 (CC BY-NC-SA 4.0), Classic by Colin M. L. Burnett. ', h('a', { href: '#/licences' }, 'Licences and credits')), choice([['staunty', 'Staunty', knight('staunty/')], ['classic', 'Classic', knight('')]], pieces, v => { store.set('pieceSet', v); setPieceSet(v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'The knight’s voice'), h('p', { class: 'small muted' }, 'Reads the comments aloud in Game Review.'), voice.el),
      h('section', { class: 'card' }, h('h2', null, 'About Chessora'), h('p', { class: 'small muted' }, 'Not affiliated with chess.com or Lichess.'),
        h('p', { style: { margin: 0 } }, h('a', { href: '#/about' }, 'About and contact'), ' · ', h('a', { href: '#/privacy' }, 'Privacy'), ' · ', h('a', { href: '#/terms' }, 'Terms'), ' · ', h('a', { href: '#/licences' }, 'Licences'))));
    prev.replaceChildren(picture(PICTURES.fork, 'Preview'), h('div', { class: 'bar', style: { marginTop: '12px' } }, h('i', { style: { width: '60%' } })),
      h('div', { class: 'row' }, h('b', null, 'Preview'), h('span', { class: 'btn sm' }, 'Button')));
  }
  window.addEventListener('chessora-look', draw);
  draw();
  return () => { window.removeEventListener('chessora-look', draw); voice.off(); };
}
