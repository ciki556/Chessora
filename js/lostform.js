// The username form of "Find the move that lost you the game" (js/views/lost.js), on its own so the home page stays light.
import { h } from './util.js';
import { store } from './store.js';
import { SITES, cleanName } from './lostmove.js';

/** Username, site and button. Used here and on the home page for visitors. */
export function lostForm({ site = store.get('lost.site', 'chesscom'), user = '' } = {}) {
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
    const to = `#/lost/${site}/${u}`;
    if (location.hash === to) window.dispatchEvent(new Event('hashchange')); else location.hash = to;
  } }, seg, h('div', { class: 'lost-in' }, input, h('button', { class: 'btn', type: 'submit' }, 'Find my mistake')), err,
  h('p', { class: 'small muted' }, 'Free, no account and no password. Stockfish runs on your device.'));
}
