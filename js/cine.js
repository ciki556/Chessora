// The sound of the checkmate scenes (js/mate.js). It does not follow the sound set from Settings: each scene has its own world.
//   spot   a theatre: a lamp switches on, low strings, an orchestra hit, brass and choir
//   manga  taiko drums, wooden clappers, a drawn blade, a gong and a plucked string
//   net    a dungeon: organ, iron locks that climb a half step each, a church bell
import { output, sound } from './sound.js';

const hz = m => 440 * 2 ** ((m - 69) / 12);
let noiseBuf = null, crush = null;
const noise = ctx => {
  if (noiseBuf?.sampleRate === ctx.sampleRate) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
};

/** A hall with a long dark echo, and a little drive so the low hits are heard on a phone as well. */
function hall(ctx, to) {
  const out = ctx.createGain(), dry = ctx.createWaveShaper(), wet = ctx.createGain(), room = ctx.createConvolver(), dark = ctx.createBiquadFilter();
  crush ||= Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.7) / Math.tanh(1.7));
  dry.curve = crush;
  const n = Math.floor(ctx.sampleRate * 2.6), buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; }
  room.buffer = buf; dark.type = 'lowpass'; dark.frequency.value = 3200; wet.gain.value = .15;
  dry.connect(out); wet.connect(dark); dark.connect(room); room.connect(out); out.connect(to);
  return { out, dry, wet };
}

/** The instruments. at and d in seconds, g = loudness, m = midi note(s). */
function players(ctx, { dry, wet }, t0) {
  const env = (t, g, a, d, echo = 1) => {
    const e = ctx.createGain();
    e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    e.connect(dry);
    if (echo) { const s = ctx.createGain(); s.gain.value = echo; e.connect(s); s.connect(wet); }
    return e;
  };
  /** Rises, stays, and lets go: for held chords. */
  const hold = (t, g, a, d, r, echo = 1) => { const e = env(t, .0001, .001, .01, echo); e.gain.cancelScheduledValues(t); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setValueAtTime(g, t + Math.max(a, d)); e.gain.linearRampToValueAtTime(0, t + Math.max(a, d) + r); return e; };
  const osc = (type, f, t, d, to, cents = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(to); o.start(t); o.stop(t + d); return o; };
  const air = (t, d, to) => { const s = ctx.createBufferSource(); s.buffer = noise(ctx); s.loop = true; s.connect(to); s.start(t, Math.random()); s.stop(t + d); };
  const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const list = m => [m].flat();
  const p = {
    boom(at, g, f = 48, d = 1.3) {
      const t = t0 + at, o = osc('sine', f * 4, t, d + .1, env(t, g, .002, d, .6));
      o.frequency.exponentialRampToValueAtTime(f, t + .09);
      osc('triangle', f * 2, t, d * .5, env(t, g * .35, .002, d * .4, .3)).frequency.exponentialRampToValueAtTime(f * 1.4, t + .2);
      air(t, .3, filt('lowpass', 420, .7, env(t, g * .8, .001, .22, .8)));
    },
    taiko(at, g, f = 82) {
      const t = t0 + at;
      osc('sine', f * 1.9, t, .6, env(t, g, .001, .42, .9)).frequency.exponentialRampToValueAtTime(f, t + .06);
      osc('triangle', f * 3.1, t, .2, env(t, g * .28, .001, .12, .4)).frequency.exponentialRampToValueAtTime(f * 2, t + .1);
      air(t, .08, filt('bandpass', 900, .8, env(t, g * .5, .001, .05, .8)));
    },
    clap(at, g) { for (const f of [1150, 1840, 2630]) osc('sine', f, t0 + at, .12, env(t0 + at, g * .4, .001, .07, 1.6)); air(t0 + at, .03, filt('bandpass', 2400, 2, env(t0 + at, g * .7, .001, .02, 1.6))); },
    /** Air that builds up and is cut off, before a blow. */
    swell(at, d, g, from = 200, to = 3600) {
      const t = t0 + at, e = hold(t, g, d, d, .03, .8), b = filt('bandpass', from, .9, e);
      b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + d); air(t, d + .05, b);
    },
    whoosh(at, d, g, from, top, to) {
      const t = t0 + at, pan = ctx.createStereoPanner(), e = ctx.createGain(), b = filt('bandpass', from, .8, e);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + d * .55); e.gain.linearRampToValueAtTime(0, t + d);
      pan.pan.setValueAtTime(-.8, t); pan.pan.linearRampToValueAtTime(.8, t + d); e.connect(pan); pan.connect(dry); pan.connect(wet);
      b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(top, t + d * .55); b.frequency.exponentialRampToValueAtTime(to, t + d); air(t, d + .05, b);
    },
    crash(at, g, d = 1.4) { air(t0 + at, d, filt('highpass', 3800, .5, env(t0 + at, g, .002, d, .8))); },
    brass(at, d, m, g, r = .5) {
      const t = t0 + at, b = filt('lowpass', 300, .8, hold(t, g, .035, d, r));
      b.frequency.setValueAtTime(280, t); b.frequency.exponentialRampToValueAtTime(2600, t + .09); b.frequency.exponentialRampToValueAtTime(700, t + d + r);
      for (const n of list(m)) for (const c of [-8, 7]) osc('sawtooth', hz(n), t, d + r + .05, b, c);
    },
    /** Bows that tremble. up: half steps they climb. */
    strings(at, d, m, g, { up = 0, a = d * .6, r = .12, rate = 12 } = {}) {
      const t = t0 + at, trem = ctx.createGain(), depth = ctx.createGain(); trem.gain.value = .65; depth.gain.value = .35; trem.connect(hold(t, g, a, d, r)); depth.connect(trem.gain);
      osc('sine', rate, t, d + r, depth);
      const b = filt('lowpass', 2300, .6, trem);
      for (const n of list(m)) for (const c of [-9, 9]) { const o = osc('sawtooth', hz(n), t, d + r + .05, b, c); if (up) o.frequency.exponentialRampToValueAtTime(hz(n + up), t + d); }
    },
    choir(at, d, m, g, r = .9) {
      const t = t0 + at, e = hold(t, g, .16, d, r, 1.6), vib = ctx.createGain(); vib.gain.value = 9; osc('sine', 5.2, t, d + r, vib);
      const mouth = [[680, 6, 1], [1120, 8, .6], [2650, 9, .22]].map(([f, q, k]) => { const v = ctx.createGain(); v.gain.value = k * 2.4; v.connect(e); return filt('bandpass', f, q, v); });
      for (const n of list(m)) for (const c of [-11, 10]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; vib.connect(o.detune); mouth.forEach(b => o.connect(b)); o.start(t); o.stop(t + d + r + .05); }
    },
    organ(at, d, m, g, { a = .06, r = .5 } = {}) { const t = t0 + at, e = hold(t, g, a, d, r, 1.3); for (const n of list(m)) for (const [k, v] of [[.5, .5], [1, 1], [2, .55], [3, .22], [4, .28], [6, .1]]) { const q = ctx.createGain(); q.gain.value = v; q.connect(e); osc('sine', hz(n) * k, t, d + r + .05, q); } },
    /** A blade that is drawn. */
    blade(at, g, d = .9) {
      const t = t0 + at;
      [2140, 3370, 4710, 6230, 8150].forEach((f, i) => osc('sine', f * .94, t, d + .1, env(t + i * .008, g * .3 / (1 + i * .35), .03, d * (1 - i * .12), 1.6)).frequency.exponentialRampToValueAtTime(f, t + .13));
      const b = filt('bandpass', 2600, 3, env(t, g * .8, .06, .14, .8)); b.frequency.exponentialRampToValueAtTime(9000, t + .18); air(t, .26, b);
    },
    clank(at, g, f = 210) {
      const t = t0 + at;
      [1, 1.51, 2.37, 3.12, 4.83, 6.9].forEach((k, i) => osc(i < 2 ? 'triangle' : 'sine', f * k, t, .7, env(t, g * .42 / (1 + i * .3), .001, .4 - i * .045, 1.4)));
      air(t, .06, filt('bandpass', 1700, 1, env(t, g * .8, .001, .035, 1)));
      osc('sine', f * .55, t, .2, env(t, g * .7, .001, .13, .5)).frequency.exponentialRampToValueAtTime(f * .3, t + .12);
    },
    bell(at, g, m, d = 3) { const t = t0 + at, f = hz(m); for (const [k, v, l] of [[.5, .5, 1], [1, .8, .8], [1.19, .55, .65], [1.5, .3, .5], [2, .6, .5], [2.74, .25, .3], [4.07, .16, .18], [5.4, .1, .1]]) osc('sine', f * k, t, d * l + .1, env(t, g * v, .002, d * l, 1.1)); },
    gong(at, g, d = 2.4) { const t = t0 + at; for (const [f, v] of [[92, 1], [131, .6], [187, .6], [246, .45], [359, .35], [521, .25], [793, .14]]) osc('sine', f * .97, t, d + .1, env(t, g * v * .7, f > 200 ? .09 : .004, d * (1 - f / 1600), 1)).frequency.linearRampToValueAtTime(f, t + .25); air(t, 1, filt('bandpass', 2400, .7, env(t, g * .16, .12, .7, 1))); },
    pluck(at, g, m, d = .3) {
      const t = t0 + at, b = filt('lowpass', 4200, 3, env(t, g, .001, d, .9)); b.frequency.setValueAtTime(4200, t); b.frequency.exponentialRampToValueAtTime(500, t + d * .8);
      osc('sawtooth', hz(m) * 1.03, t, d + .05, b).frequency.exponentialRampToValueAtTime(hz(m), t + .03); osc('square', hz(m), t, d + .05, b, 5);
      air(t, .02, filt('bandpass', 1900, 1.5, env(t, g * .6, .001, .015, .6)));
    },
    box(at, g, m, d = .8) { for (const [k, v] of [[1, 1], [3.01, .22], [5.2, .07]]) osc('sine', hz(m) * k, t0 + at, d / k + .1, env(t0 + at, g * v, .002, d / Math.sqrt(k), 1.8)); },
    slide(at, g, from, to, d) { osc('sine', from, t0 + at, d + .05, env(t0 + at, g, .008, d, 1)).frequency.exponentialRampToValueAtTime(to, t0 + at + d * .7); },
    zap(at, d, g, m) { const t = t0 + at, b = filt('lowpass', 400, 5, hold(t, g, d * .9, d, .04, .8)); b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(6500, t + d); for (const n of list(m)) for (const c of [-14, 14]) osc('sawtooth', hz(n), t, d + .1, b, c).frequency.exponentialRampToValueAtTime(hz(n + 12), t + d); },
  };
  return p;
}

const CINE = {
  spot: {
    focus: p => { p.clank(0, .34, 330); p.boom(.02, .55, 41, 1.5); p.strings(.05, .8, [38, 45], .16, { a: .5, r: .5, rate: 9 }); },
    charge: p => { p.swell(0, .3, .5); p.strings(0, .3, [57, 58, 63], .13, { up: 5, rate: 15 }); },
    strike: p => p.whoosh(0, .3, .95, 260, 2400, 300),
    slam: p => { p.boom(0, 1, 44, 1.5); p.brass(0, .22, [38, 50, 57, 62, 65], .26, .5); p.taiko(.004, .7, 70); p.crash(0, .16); },
    beat: p => { p.boom(0, .75, 42, .22); p.boom(.2, .55, 38, .26); },
    ring: (p, { i }) => { p.box(0, .2, [62, 65, 69, 74, 77, 81, 86, 89][i % 8], 1); if (i % 2 === 0) p.taiko(0, .16 + i * .05, 62 + i * 5); },
    tear: p => { p.box(0, .24, 86, 1); p.box(.2, .2, 85, 1.4); },
    hash: p => { p.taiko(0, .95, 64); p.brass(0, .12, [38, 45, 50], .2, .3); },
    won: p => { p.boom(0, .8, 37, 1.8); p.brass(0, 1.05, [50, 57, 62, 66, 69], .2, 1); p.choir(.05, 1.2, [62, 66, 69, 74], .13, 1.1); p.crash(0, .12, 2); [74, 78, 81, 86].forEach((m, i) => p.box(.12 + i * .09, .13, m, 1.2)); },
    lost: p => { p.brass(0, .3, [50, 57, 65], .17, .2); p.brass(.38, .3, [48, 55, 64], .17, .2); p.boom(.76, .9, 34, 2); p.brass(.76, .9, [46, 53, 58, 62], .2, 1.1); p.choir(.8, 1, [58, 62, 65], .13, 1.2); },
  },
  manga: {
    panel: p => { p.whoosh(0, .17, .5, 900, 4200, 1500); p.clap(.15, .8); p.taiko(.155, .6, 96); },
    strike: p => { p.blade(0, .7); p.whoosh(.03, .22, .8, 900, 6500, 1400); },
    slam: p => { p.boom(0, 1, 52, .9); p.taiko(0, 1, 88); p.taiko(.09, .6, 66); p.blade(.01, .5, 1.3); p.clap(0, .7); },
    beat: p => { p.taiko(0, .75, 60); p.taiko(.14, .6, 60); p.taiko(.38, .8, 60); p.taiko(.52, .6, 60); },
    tear: p => { p.slide(0, .3, 1500, 2900, .12); p.slide(.2, .34, 2300, 620, .16); },
    hash: p => { p.taiko(0, 1, 74); p.clap(0, .9); p.gong(.01, .34, 1.6); },
    won: p => { [0, .08, .16, .24].forEach((t, i) => p.taiko(t, .4 + i * .14, 78 + i * 6)); [69, 72, 74, 76, 81].forEach((m, i) => p.pluck(.1 + i * .085, .26, m, .22)); p.gong(.56, .75); p.taiko(.56, .9, 70); p.pluck(.56, .3, 69, .9); p.pluck(.56, .24, 76, .9); },
    lost: p => { [76, 72, 71, 65].forEach((m, i) => p.pluck(i * .19, .28, m, .32)); p.gong(.82, .7, 2.2); p.taiko(.82, .9, 52); p.pluck(.82, .3, 52, 1.1); p.pluck(.82, .24, 53, 1.1); },
  },
  net: {
    charge: p => p.organ(0, .24, [36, 42], .13, { a: .2, r: .1 }),
    strike: p => p.whoosh(0, .3, .8, 160, 1100, 140),
    slam: p => { p.boom(0, .8, 40, 1); p.clank(0, .55, 120); },
    focus: p => { p.organ(0, 1.9, [29, 36, 41], .13, { a: .6, r: .9 }); p.bell(.15, .22, 65, 2.6); p.choir(.1, 1.6, [53, 56], .06, .8); },
    lock: (p, { i }) => { p.clank(0, .62, 190 + i * 14); p.clank(.045, .3, 420 + i * 25); p.organ(0, .13, [53 + i, 59 + i], .085, { a: .01, r: .16 }); },
    beat: p => { p.boom(0, .85, 38, .24); p.boom(.19, .65, 35, .3); p.strings(0, .38, [77, 78], .06, { rate: 16 }); },
    beam: p => { p.zap(0, .17, .2, [41, 48, 54]); p.swell(0, .17, .5, 500, 7000); },
    verdict: p => { p.bell(0, .62, 53, 3.4); p.boom(0, 1, 36, 1.8); p.organ(0, .3, [41, 48, 53, 56, 59], .13, { a: .005, r: .5 }); p.crash(0, .12); },
    topple: p => { p.boom(.3, .7, 46, .3); p.clank(.31, .2, 150); p.boom(.46, .4, 52, .2); p.boom(.56, .22, 58, .15); },
    ring: (p, { i }) => p.bell(0, .11, [77, 72, 68, 65, 60, 56, 53, 48][i % 8], 1.3),
    tear: p => { p.box(0, .22, 80, 1.4); p.box(.24, .18, 77, 1.8); },
    hash: p => { p.clank(0, .8, 105); p.boom(0, .7, 44, .5); },
    won: p => { p.organ(0, 1.2, [41, 53, 57, 60, 65, 69], .1, { r: 1.1 }); p.choir(.05, 1.2, [65, 69, 72], .12, 1.1); p.bell(0, .3, 65, 3); p.bell(.42, .24, 72, 2.6); },
    lost: p => { p.organ(0, 1.4, [29, 41, 48, 53, 56], .12, { r: 1.2 }); p.bell(0, .5, 41, 3.4); p.bell(.75, .4, 41, 3); p.choir(.1, 1.2, [53, 56, 60], .1, 1.2); },
  },
};
export const CINE_SOUNDS = Object.entries(CINE).flatMap(([s, l]) => Object.keys(l).map(n => [s, n]));

let room = null, level = null;
/** The slider in Settings to a gain: squared, because the ear (and the limiter behind it) hardly notices the upper half of a straight one. */
const gainOf = v => v * v;
/** How loud the scenes are, 0 to 1, apart from the other sounds. Heard at once, also in a scene that is playing. */
export function setMateVolume(v) { sound.mateVolume = v; if (level) level.gain.value = gainOf(v); }
/** One sound of a scene. delay in ms. */
export function cine(scene, name, { delay = 0, i = 0 } = {}) {
  const o = CINE[scene]?.[name] && output();
  if (!o) return;
  if (!level) { level = o.ctx.createGain(); level.gain.value = gainOf(sound.mateVolume); level.connect(o.to); }
  if (!room) room = hall(o.ctx, level);
  CINE[scene][name](players(o.ctx, room, o.ctx.currentTime + .005 + delay / 1000), { i });
}
/** A scene was skipped: what still sounds, or is planned, fades at once. */
export function hush() {
  if (!room) return;
  const r = room, { gain, context } = r.out; room = null;
  gain.setValueAtTime(1, context.currentTime); gain.linearRampToValueAtTime(0, context.currentTime + .22);
  setTimeout(() => r.out.disconnect(), 400);
}
/** As samples, without playing it (see renderSound in js/sound.js). */
export async function renderCine(scene, name, desk, seconds = 4) {
  const ctx = new OfflineAudioContext(2, 44100 * seconds, 44100);
  CINE[scene][name](players(ctx, hall(ctx, desk(ctx, .7).master), .4), { i: 3 });
  return ctx.startRendering();
}
