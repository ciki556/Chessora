// The knight's voice: the speech built into the phone or computer. Which voices exist depends on the device and browser.
import { h, modal } from './util.js';
import { store } from './store.js';

export const canSpeak = 'speechSynthesis' in window;
export const voiceOn = () => canSpeak && store.get('review.voice', false);
const RATES = [[0.85, 'Slow'], [1.05, 'Normal'], [1.25, 'Fast']];
const ACCENTS = { US: 'American', GB: 'British', AU: 'Australian', IE: 'Irish', IN: 'Indian', ZA: 'South African', CA: 'Canadian', NZ: 'New Zealand', NG: 'Nigerian', KE: 'Kenyan', SG: 'Singaporean', PH: 'Filipino', HK: 'Hong Kong', TZ: 'Tanzanian', SCOTLAND: 'Scottish' };
// Apple's joke voices, and its older robotic ones
const ODD = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|fred|bruce|agnes|princess|vicki|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const GOOD = /premium|enhanced|natural|neural|siri|google|online/i;

const region = v => (v.lang.replace('_', '-').split('-').slice(1).find(x => ACCENTS[x.toUpperCase()]) || '').toUpperCase();
// The default for now: a British man. Browsers do not say who is speaking, so go by name: Google's, then Apple's, Microsoft's and Android's.
const MALE = /\bmale\b|\b(daniel|arthur|oliver|jamie|ryan|thomas|george|alfie|elliot|ethan|noah)\b|en-gb-x-(rjs|gbb|gbd)/i;
const ukMale = v => region(v) === 'GB' && !ODD.test(v.name) && MALE.test(v.name + ' ' + v.voiceURI);
const score = v => (ODD.test(v.name) ? -10 : 0) + (ukMale(v) ? 20 : 0) + (GOOD.test(v.name + ' ' + v.voiceURI) ? 5 : 0) + ({ US: 1, GB: 1 }[region(v)] || 0) + (v.default ? 0.5 : 0);
const label = v => v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s+Online/, '').replace(/\s*-\s*English.*$/, '').replace(/\s*\(English[^)]*\)+/, '').trim() || v.name;

/** English voices of this device, best first. */
export function voices() {
  if (!canSpeak) return [];
  const seen = new Set();
  return speechSynthesis.getVoices().filter(v => /^en\b/i.test(v.lang.replace('_', '-')) && !seen.has(v.voiceURI + v.lang) && seen.add(v.voiceURI + v.lang)).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}
// a voice picked on another device may not exist here: then the best one here is used
const current = list => list.find(v => v.voiceURI === store.get('review.voiceId', null)) || list[0] || null;

export function hush() { if (canSpeak) speechSynthesis.cancel(); }
export function speak(words, { voice = null, onStart, onEnd } = {}) {
  hush();
  const u = new SpeechSynthesisUtterance(words), v = voice || current(voices());
  if (v) u.voice = v;
  u.lang = v ? v.lang.replace('_', '-') : 'en-US';
  u.rate = store.get('review.voiceRate', 1.05);
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}

const SAMPLE = 'Knight takes f7 is a mistake. Queen takes g2 is a strong answer.';
/** Voice on or off, which one, and how fast. Returns { el, off }. */
export function voicePanel({ onChange } = {}) {
  const el = h('div', { class: 'voice' });
  const opt = (on, text, fn) => h('button', { type: 'button', 'aria-pressed': String(on), onclick: fn }, text);
  let odd = false;
  function draw() {
    const top = el.querySelector('.voice-list')?.scrollTop || 0;
    if (!canSpeak) { el.replaceChildren(h('p', { class: 'muted' }, 'This browser cannot read text aloud.')); return; }
    const all = voices(), cur = current(all), good = all.filter(v => !ODD.test(v.name)), list = odd || !good.length ? all : good, rate = store.get('review.voiceRate', 1.05);
    const row = v => h('button', { type: 'button', class: 'voice-row', 'aria-pressed': String(v === cur), onclick: () => { store.set('review.voiceId', v.voiceURI); draw(); speak(SAMPLE); onChange?.(); } },
      h('span', { class: 'voice-play', 'aria-hidden': 'true' }, '▶'), h('b', null, label(v)), h('span', { class: 'small muted' }, ACCENTS[region(v)] || v.lang));
    el.replaceChildren(
      h('div', { class: 'choice' }, opt(voiceOn(), 'On', () => { store.set('review.voice', true); draw(); speak(SAMPLE); onChange?.(); }), opt(!voiceOn(), 'Off', () => { store.set('review.voice', false); hush(); draw(); onChange?.(); })),
      h('div', { class: 'label' }, 'Speed'),
      h('div', { class: 'choice' }, RATES.map(([r, t]) => opt(r === rate, t, () => { store.set('review.voiceRate', r); draw(); speak(SAMPLE); onChange?.(); }))),
      h('div', { class: 'label' }, 'Voice'),
      all.length ? h('div', { class: 'voice-list' }, list.map(row)) : h('p', { class: 'muted' }, 'This device has not listed any English voices yet.'),
      good.length && good.length < all.length ? h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { odd = !odd; draw(); } }, odd ? 'Hide the robotic voices' : `Show ${all.length - good.length} robotic voices`) : '',
      h('p', { class: 'small muted' }, 'Tap a voice to hear it. These come from your device, so another phone or computer may have different ones.'));
    const l = el.querySelector('.voice-list'); if (l) l.scrollTop = top;
  }
  draw();
  // browsers load the list late, and some never say when it is there
  const timers = [300, 1000, 2500].map(ms => setTimeout(() => { if (canSpeak && voices().length !== shown) { shown = voices().length; draw(); } }, ms));
  let shown = voices().length;
  if (canSpeak) speechSynthesis.addEventListener?.('voiceschanged', draw);
  return { el, off() { timers.forEach(clearTimeout); if (canSpeak) speechSynthesis.removeEventListener?.('voiceschanged', draw); hush(); } };
}
export function openVoice(onChange) {
  const p = voicePanel({ onChange });
  const m = modal(h('div', null, h('div', { class: 'row', style: { marginBottom: '12px' } }, h('h2', { style: { margin: 0 } }, 'The knight’s voice'), h('span', { class: 'spacer' }), h('button', { type: 'button', class: 'btn sm', onclick: () => m.close() }, 'Done')), p.el), { onClose: p.off });
  return m;
}
if (canSpeak) speechSynthesis.getVoices();   // starts loading the list
