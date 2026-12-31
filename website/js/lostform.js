// The username form of "Find the move that lost you the game" (demo.js), on its own so the front page stays light.
import { h } from '../../js/util.js';
import { store } from '../../js/store.js';
import { SITES, cleanName } from './lostmove.js';

/** Username, site and button. go(site, user) opens the search. */
export function lostForm(go, { site = store.get('lost.site', 'chesscom'), user = '' } = {}) {
  const input = h('input', { class: 'auth-in', value: user, autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
  const err = h('div', { class: 'auth-err', role: 'alert' });
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Where do you play?' });
  const draw = () => {
    seg.replaceChildren(...Object.entries(SITES).map(([id, s]) => h('button', { type: 'button', class: id === site ? 'on' : '', 'aria-pressed': String(id === site),
      onclick: () => { site = id; err.textContent = ''; draw(); input.focus(); } }, s.name)));
    input.placeholder = `Your ${SITES[site].name} username`;
    input.setAttribute('aria-label', input.placeholder);
  };
  draw();
  return h('form', { class: 'lost-form', novalidate: true, onsubmit: e => {
    e.preventDefault();
    const u = cleanName(site, input.value);
    if (!u) { err.textContent = input.value.trim() ? `That does not look like a ${SITES[site].name} username.` : 'Type your username first.'; input.focus(); return; }
    store.set('lost.site', site);
    go(site, u);
  } }, seg, h('div', { class: 'lost-in' }, input, h('button', { class: 'btn', type: 'submit' }, 'Find my mistake')), err,
  h('p', { class: 'small muted' }, 'No sign-up for this one. Stockfish runs on your device.'));
}
