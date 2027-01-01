// Settings: the rating goal, light / dark mode, background or theme, dark colorway, accent colour, board colours and piece set.
import { h, setPieceSet } from '../util.js';
import { store } from '../store.js';
import { ACCENTS, BACKGROUNDS, DARKS, THEMES, accent, dark, look, setAccent, setDark, setLook, theme, setTheme } from '../look.js';
import { picture, PICTURES } from '../pictures.js';
import { voicePanel } from '../voice.js';
import { playTour } from '../tour/index.js';
import { MATES } from '../mate.js';
import { cine, hush, setMateVolume } from '../cine.js';
import { sound, play, PACKS } from '../sound.js';
import { goal, lockedUntil, setGoal, goalSlider } from '../goal.js';
import { myRating } from '../me.js';
import { anim } from '../fx.js';

/** The rating the user wants. It can be changed once in seven days, so there is a button to save it: dragging alone changes nothing. */
function goalCard() {
  const el = h('section', { class: 'card' });
  const day = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  function draw(saved = false) {
    const now = goal(), until = lockedUntil(), mine = myRating()?.value;
    const start = now || Math.min(2500, Math.max(500, mine ? Math.ceil(mine / 100) * 100 + 200 : 1400));
    const s = goalSlider(start, { label: 'The rating you want', onstep(v, grew) {
      save.disabled = v === now; play(grew ? 'move' : 'count');
      if (grew) anim(s.pic, [{ transform: 'translateY(-14px) scale(1.1)' }, { transform: 'scale(1.1, .88)', offset: .65 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    } });
    const save = h('button', { type: 'button', class: 'btn sm', 'data-sound': 'none', disabled: !!now, onclick: () => { if (setGoal(s.value())) play('done'); draw(true); } }, now ? 'Save the new goal' : 'Set my goal');
    const note = h('p', { class: 'small muted', role: 'status', tabindex: '-1' }, until ? `${saved ? 'Saved. ' : ''}You can change it again on ${day(until)}.` : 'The rating you want to reach. You can change it once every 7 days.');
    el.replaceChildren(h('h2', null, 'Rating goal'), note, h('div', { class: 'set-goal' }, s.pic, s.num), ...(until ? [] : [s.input, save]));
    if (saved) note.focus();
  }
  draw();
  return { el, redraw: () => draw() };   // changed on another device
}

/** How loud the checkmate scenes are. Letting go plays the end of one. */
function mateVolume() {
  const pct = v => Math.round(v * 100) + '%', num = h('b', { class: 'set-vol-n', 'aria-hidden': 'true' }, pct(sound.mateVolume));
  const input = h('input', { type: 'range', id: 'mateVol', min: 0, max: 1, step: .05, value: sound.mateVolume, 'aria-valuetext': pct(sound.mateVolume),
    oninput: () => { const v = Number(input.value); setMateVolume(v); num.textContent = pct(v); input.setAttribute('aria-valuetext', pct(v)); },
    onchange: () => { const style = store.get('mateFx', 'mix'); hush(); cine(MATES.some(([id]) => id === style) ? style : 'spot', 'won'); } });
  return h('div', { class: 'set-vol' }, h('label', { for: 'mateVol' }, 'Animation volume'), input, num);
}

export function render(main) {
  const list = h('div', { class: 'set-list' }), prev = h('div', { class: 'card set-prev' });
  main.append(h('div', { class: 'wrap' }, h('h1', null, 'Settings'), h('div', { class: 'set-grid' }, list, prev)));

  const voice = voicePanel(), target = goalCard();
  const choice = (options, current, pick) => h('div', { class: 'choice' }, options.map(([v, label, mark]) =>
    h('button', { type: 'button', 'aria-pressed': String(v === current), onclick: () => pick(v) }, mark || null, label)));
  const squares = (a, b) => h('span', { class: 'sqs', style: { '--a': a, '--b': b } });
  const knight = dir => h('img', { src: `img/pieces/${dir}wN.svg`, alt: '' });

  const lookCard = (title, note, options) => h('section', { class: 'card' }, h('h2', null, title), h('p', { class: 'small muted' }, note),
    h('div', { class: 'looks' }, options.map(([id, name]) => h('button', { type: 'button', class: 'lk', 'data-pick': id, 'aria-pressed': String((id === 'off' ? '' : id) === look()), onclick: () => setLook(id === 'off' ? '' : id) },
      id.length > 3 ? h('img', { src: `img/looks/thumb/${id}.webp`, alt: '', loading: 'lazy', width: 320, height: 200 }) : h('span', { class: 'none', 'aria-hidden': 'true' }), h('span', { class: 'nm' }, name)))));

  function draw() {
    const whole = look().startsWith('th-');   // a whole theme has its own accent and board
    const board = store.get('boardTheme', 'brown'), pieces = store.get('pieceSet', 'staunty');
    const at = document.activeElement?.dataset || {}, focused = at.dark ? `.dk[data-dark="${at.dark}"]` : at.pick != null ? `.lk[data-pick="${at.pick}"]` : '';
    list.replaceChildren(...[target.el,
      h('section', { class: 'card' }, h('h2', null, 'Mode'), choice([['light', '☀ Light'], ['dark', '☾ Dark']], theme(), setTheme)),
      lookCard('Background', 'Only the page changes; the bars stay black.', [['', 'None'], ...BACKGROUNDS]),
      lookCard('Themes', 'Everything changes: page, bars, buttons and board.', [['off', 'None'], ...THEMES]),
      h('section', { class: 'card' }, h('h2', null, 'Dark mode colors'), h('div', { class: 'darks' }, DARKS.map(([id, name]) =>
        h('button', { type: 'button', class: 'dk', 'data-dark': id, 'aria-pressed': String(theme() === 'dark' && !look() && id === dark()), onclick: () => setDark(id) },
          h('span', { class: 'mini', 'aria-hidden': 'true' }, h('i'), h('span', null, h('u'), h('u'), h('b'))), h('span', { class: 'nm' }, name))))),
      whole ? null : h('section', { class: 'card' }, h('h2', null, 'Accent color'), h('div', { class: 'swatches' }, [...(theme() === 'dark' ? [['own', 'Matching']] : []), ...ACCENTS].map(([id, name]) =>
        h('button', { type: 'button', class: 'swatch', 'data-accent': id, 'aria-pressed': String(id === accent()), onclick: () => setAccent(id) }, h('i'), name)))),
      whole ? null : h('section', { class: 'card' }, h('h2', null, 'Board'), choice([['brown', 'Brown', squares('#edd6b0', '#b88762')], ['green', 'Green', squares('#ebecd0', '#739552')]], board, v => { store.set('boardTheme', v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'Pieces'), choice([['staunty', 'Staunty', knight('staunty/')], ['classic', 'Classic', knight('')]], pieces, v => { store.set('pieceSet', v); setPieceSet(v); draw(); })),
      h('section', { class: 'card' }, h('h2', null, 'Checkmate'), h('p', { class: 'small muted' }, 'What you see when a game against a bot ends in mate.'),
        h('div', { class: 'set-mate' }, choice([['mix', 'Take turns'], ...MATES, ['off', 'Off']], store.get('mateFx', 'mix'), v => { store.set('mateFx', v); draw(); })),
        sound.muted || store.get('mateFx', 'mix') === 'off' ? null : mateVolume()),
      h('section', { class: 'card' }, h('h2', null, 'Sounds'), choice([[true, 'On'], [false, 'Off']], !sound.muted, v => { sound.muted = !v; if (v) play('right'); draw(); }),
        sound.muted ? null : [h('p', { class: 'small muted', style: { margin: '14px 0 8px' } }, 'Sound set. Checkmates against bots keep their own sounds.'), choice(PACKS, sound.pack, v => { sound.pack = v; play('solved', { delay: 120 }); draw(); })]),
      h('section', { class: 'card' }, h('h2', null, 'The knight’s voice'), h('p', { class: 'small muted' }, 'Reads the comments aloud in Game Review and when you play the coach.'), voice.el),
      h('section', { class: 'card' }, h('h2', null, 'Tour'), h('p', { class: 'small muted' }, 'The knight shows you around the site once more.'), h('button', { type: 'button', class: 'btn sec sm', onclick: () => playTour() }, 'Take the tour'))].filter(Boolean));
    if (focused) list.querySelector(focused)?.focus({ preventScroll: true });   // the buttons were redrawn
    prev.replaceChildren(picture(PICTURES.fork, 'Preview'), h('div', { class: 'bar', style: { marginTop: '12px' } }, h('i', { style: { width: '60%' } })),
      h('div', { class: 'row' }, h('b', null, 'Preview'), h('span', { class: 'btn sm' }, 'Button')));
  }
  window.addEventListener('chessora-look', draw);
  window.addEventListener('chessora-news', target.redraw);
  draw();
  return () => { window.removeEventListener('chessora-look', draw); window.removeEventListener('chessora-news', target.redraw); voice.off(); };
}
