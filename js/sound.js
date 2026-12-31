// Every sound in the app, made on the spot with Web Audio: no audio files to download.
// SCORES says what each sound plays; PACKS says what it is played on. Nothing sounds before the first tap (browser rule).
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };

const midi = n => 440 * 2 ** ((n - 69) / 12);
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];   // C major pentatonic: any run of it sounds right

/** Voices: k = knock (wood), n = note, w = rush of air, s = scratch. Times and lengths in seconds. */
const SCORES = {
  // buttons
  tap: v => v.k(520, 0, .3),
  tapSoft: v => v.k(760, 0, .16),
  on: v => { v.n(72, 0, .12, .22); v.n(79, .06, .2, .26); },
  off: v => { v.n(79, 0, .12, .2); v.n(72, .06, .18, .2); },
  open: v => { v.w(300, 1400, 0, .16, .12); v.k(600, .02, .12); },
  close: v => { v.w(1400, 300, 0, .14, .1); v.k(420, .05, .14); },
  done: v => { v.n(76, 0, .14, .24); v.n(83, .08, .3, .26); },
  // board
  pick: v => v.k(980, 0, .14),
  move: v => { v.k(250, 0, .6); v.k(690, .004, .16); },
  capture: v => { v.k(680, 0, .42); v.k(190, .035, .75); v.s(2600, .03, .05, .12); },
  castle: v => { v.k(250, 0, .5); v.k(210, .11, .6); },
  check: v => { v.k(250, 0, .5); v.n(81, .03, .12, .22); v.n(82, .12, .26, .24); },
  promote: v => { v.k(250, 0, .5); [72, 76, 79, 84, 88].forEach((m, i) => v.n(m, .05 + i * .055, .4, .2)); },
  topple: v => { v.k(210, 0, .5); v.k(150, .2, .65); v.k(170, .29, .3); v.k(190, .35, .14); },
  // answers
  right: v => { v.n(76, 0, .14, .28); v.n(81, .075, .32, .3); },
  wrong: v => { v.k(140, 0, .5); v.n(55, .01, .16, .3); v.n(51, .11, .32, .3); },
  solved: v => { [72, 76, 79].forEach((m, i) => v.n(m, i * .07, .3, .26)); v.n(84, .22, .9, .32); v.n(76, .22, .8, .16); v.n(67, .22, .8, .16); },
  solvedLate: v => { v.n(67, 0, .22, .26); v.n(72, .1, .5, .28); },
  ring: (v, { i = 0 }) => v.n(SCALE[Math.min(i, SCALE.length - 1)], 0, .24, .2),
  hop: v => { v.w(400, 1800, 0, .18, .12); v.k(300, .3, .5); },
  // streak
  match: v => { v.s(3400, 0, .2, .3); v.w(500, 2600, .15, .3, .3); },
  ignite: v => { v.w(160, 900, 0, .55, .5); v.k(110, 0, .5); [69, 73, 76].forEach((m, i) => v.n(m, .05 + i * .05, .8, .2)); v.n(81, .22, 1, .26); },
  milestone: v => { v.w(120, 1400, 0, .8, .5); v.k(100, 0, .7);
    [[67, 0, .14], [72, .13, .14], [76, .26, .14], [79, .39, .5], [76, .62, .14], [79, .75, 1.3]].forEach(([m, t, d]) => v.n(m, t, d, .3));
    [60, 67, 72, 84].forEach(m => v.n(m, .75, 1.4, .17)); },
  out: v => { v.w(1100, 140, 0, .5, .3); v.n(64, .06, .3, .2); v.n(60, .22, .5, .2); },
  // checkmate
  focus: v => { v.w(1800, 220, 0, .6, .22); v.n(36, .05, .9, .3); },
  charge: v => { v.w(200, 1500, 0, .34, .2); [60, 63, 66].forEach((m, i) => v.n(m, i * .09, .1, .1)); },
  strike: v => { v.w(700, 5200, 0, .24, .55); v.s(4200, .05, .13, .14); },
  slam: v => { v.k(70, 0, 1); v.k(120, .004, .8); v.s(900, 0, .16, .3); v.n(33, 0, .7, .4); v.w(900, 90, .02, .4, .35); },
  beat: v => { v.k(64, 0, .8); v.k(56, .15, .6); },
  panel: v => { v.w(500, 3200, 0, .16, .4); v.k(330, .15, .4); },
  lock: (v, { i = 0 }) => { v.k(320, 0, .5); v.n(76 - [0, 2, 3, 5, 7, 8, 11, 12][Math.min(i, 7)], 0, .16, .2); },
  tear: v => { v.n(91, 0, .1, .16); v.n(86, .09, .22, .18); },
  hash: v => { v.k(170, 0, .8); v.k(560, .004, .3); },
  mateWon: v => { [60, 64, 67, 72].forEach((m, i) => v.n(m, i * .06, .3, .24)); [67, 76, 79, 84].forEach(m => v.n(m, .3, 1.3, .2)); },
  mateLost: v => { [67, 63, 60].forEach((m, i) => v.n(m, i * .17, .4, .24)); [48, 55, 60, 63].forEach(m => v.n(m, .55, 1.4, .17)); },
  // progress
  count: v => v.k(1300, 0, .07),
  tick: v => v.k(900, 0, .3),
  timeUp: v => { v.n(72, 0, .16, .3); v.n(67, .15, .16, .3); v.n(60, .3, .5, .32); },
  step: v => { v.n(74, 0, .2, .24); v.n(79, .07, .28, .22); },
  session: v => { [67, 71, 74, 79].forEach((m, i) => v.n(m, i * .09, .3, .26)); [67, 74, 79, 83].forEach(m => v.n(m, .42, 1.2, .2)); },
  page: v => { v.s(1500, 0, .13, .16); v.n(79, .11, .4, .24); },
};
export const SOUNDS = Object.keys(SCORES);
export const PACKS = [['wood', 'Wood'], ['glass', 'Glass'], ['arcade', 'Arcade']];

const PARTIALS = {   // [multiple of the note, loudness, share of the length]
  wood: [[1, 1, 1], [3.93, .28, .22], [9.2, .07, .08]],       // a marimba bar
  glass: [[1, .75, 1.7], [2.76, .3, .9], [5.4, .12, .4]],     // a small bell
  arcade: [[1, .62, .9]],
};

let noiseBuf = null;
const noise = ctx => {
  if (noiseBuf?.sampleRate === ctx.sampleRate) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
};

/** The instruments of one pack on one audio context, starting at time t0. dry and wet are where they are plugged in. */
function voices(ctx, dry, wet, pack, t0) {
  const env = (t, peak, d, attack = .003) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, attack + .01));
    g.connect(dry);
    return g;
  };
  const osc = (type, f, t, d, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + d + .05); return o; };
  const air = (t, d, to) => { const s = ctx.createBufferSource(); s.buffer = noise(ctx); s.loop = true; s.connect(to); s.start(t, Math.random() * .5); s.stop(t + d + .05); };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  return {
    n(m, at, d, g) {
      const t = t0 + at, f = midi(pack === 'glass' ? m + 12 : m);
      for (const [mul, amp, len] of PARTIALS[pack]) {
        const e = env(t, g * amp, (d + .12) * len, pack === 'arcade' ? .002 : .004);
        e.connect(wet);
        osc(pack === 'arcade' ? 'square' : 'sine', f * mul, t, (d + .12) * len, e);
      }
    },
    k(f, at, g) {
      const t = t0 + at;
      if (pack === 'arcade') { osc('square', f * 1.5, t, .05, env(t, g * .5, .05, .001)).frequency.exponentialRampToValueAtTime(f * .7, t + .05); return; }
      const glass = pack === 'glass', d = glass ? .09 : .075;
      osc('sine', f * (glass ? 2.2 : 1.25), t, d, env(t, g * (glass ? .45 : .8), d, .001)).frequency.exponentialRampToValueAtTime(f * (glass ? 2 : .85), t + d);
      air(t, .03, filter('bandpass', f * (glass ? 6 : 3.2), 1.4, env(t, g * (glass ? .35 : .9), .028, .001)));
    },
    w(from, to, at, d, g) {
      const t = t0 + at, b = filter('bandpass', from, 1, env(t, g, d, d * .35));
      b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + d);
      air(t, d, b);
    },
    s(f, at, d, g) { const t = t0 + at; air(t, d, filter('highpass', f, .7, env(t, g, d, .01))); },
  };
}

/** Loudness, a safety limiter and a small room behind the notes. */
function desk(ctx, volume) {
  const master = ctx.createGain(), lim = ctx.createDynamicsCompressor(), wet = ctx.createGain(), room = ctx.createConvolver();
  master.gain.value = volume;
  lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12;
  const n = Math.floor(ctx.sampleRate * .9), buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  room.buffer = buf; wet.gain.value = .16;
  wet.connect(room); room.connect(master); master.connect(lim); lim.connect(ctx.destination);
  return { master, wet };
}

let ctx = null, out = null;
let pack = PACKS.some(p => p[0] === load('p1300.soundPack')) ? load('p1300.soundPack') : 'wood';
let muted = load('p1300.sound', 'on') === 'off';
let volume = Math.min(1, Math.max(0, Number(load('p1300.volume', '.7')) || 0));

function wake() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = desk(ctx, volume); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return true;
}
const unlock = () => { if (!muted) wake(); };
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, unlock, { capture: true, passive: true });

/** Play a sound by name. delay in ms. Does nothing when muted, or before the visitor has touched the page. */
export function play(name, { delay = 0, ...opt } = {}) {
  if (muted || !SCORES[name] || (navigator.userActivation && !navigator.userActivation.hasBeenActive) || !wake()) return;
  SCORES[name](voices(ctx, out.master, out.wet, pack, ctx.currentTime + .005 + delay / 1000), opt);
}
export const sound = {
  get pack() { return pack; },
  set pack(p) { pack = p; save('p1300.soundPack', p); },
  get muted() { return muted; },
  set muted(m) { muted = m; save('p1300.sound', m ? 'off' : 'on'); if (m) ctx?.suspend(); else wake(); },
  get volume() { return volume; },
  set volume(v) { volume = v; save('p1300.volume', String(v)); if (out) out.master.gain.value = v; },
};

/** The same sound as samples, without playing it: to check that every sound is audible and none clips. It starts at 0.4 s, when the limiter has settled. */
export async function renderSound(name, p = 'wood', seconds = 3) {
  const off = new OfflineAudioContext(2, 44100 * seconds, 44100), d = desk(off, .7);
  SCORES[name](voices(off, d.master, d.wet, p, .4), {});
  return off.startRendering();
}
