// The knight with its speech bubble, used by Game Review and the live lessons. It reads aloud when the voice is on.
import { h } from './util.js';
import { mascot } from './mascot.js';
import { voiceOn, speak, hush } from './voice.js';
import { sayable } from './review/coach.js';

/** { el, k, actions, say({ title, text, face, kind, ev }), hush() }. badge(kind) draws the mark in front of the title. */
export function talkingKnight({ size = 84, badge = null } = {}) {
  const k = mascot({ size }), head = h('div', { class: 'rv-say-h' }), body = h('div', { class: 'rv-say-t', 'aria-live': 'polite' }), actions = h('div', { class: 'rv-say-a' });
  const el = h('div', { class: 'rv-talk' }, h('div', { class: 'rv-bubble' }, head, body, actions), k.el);
  return {
    el, actions, k,
    hush() { hush(); k.talk(0); },
    say({ title = '', text = '', face = 'calm', kind = null, ev = '' }) {
      head.replaceChildren(...[kind && badge?.(kind), title && h('b', null, title), ev && h('span', { class: 'rv-ev' }, ev)].filter(Boolean));
      head.hidden = !title && !ev;
      body.innerHTML = text; body.scrollTop = 0;
      k.face(face);
      hush();
      const words = sayable(title ? `${title}. ${text}` : text);
      if (!voiceOn()) { k.talk(Math.min(2600, 300 + words.length * 22)); return; }
      speak(words, { onStart: () => k.talk(Infinity), onEnd: () => k.talk(0) });
    },
  };
}
