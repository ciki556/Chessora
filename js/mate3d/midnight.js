// Midnight: his time is up. The king stands on the face of a great clock, a blade swings lower with every tick, and on the
// twelfth stroke time stops. Then he runs out like the sand in a glass.
import { THREE, V, clamp, lerp, ramp, line, dice, path, piece, dust, floor, sky, lamp } from './stage.js';

const T = { land: .8, swing: 1.75, beat: .85, hit: 3.45, go: 4.45, end: 6.6 };   // the blade passes at swing, swing + beat, and hits
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], RAD = 170;

function face() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = n / 2 / 1.06;
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.strokeStyle = g.fillStyle = '#fff';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * R, 0, 7); g.stroke(); };
  [[.985, 8], [.9, 3], [.62, 3], [.6, 1.5], [.3, 2], [.28, 5]].forEach(a => ring(...a));
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); const big = i % 5 === 0; g.fillRect(big ? -5 : -1.5, -.975 * R, big ? 10 : 3, (big ? .07 : .05) * R); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${R * .2}px "Times New Roman", "Noto Serif", Georgia, serif`;
  ROMAN.forEach((s, i) => { g.save(); g.rotate(i * Math.PI / 6); g.translate(0, -.76 * R); g.scale(.86, 1.08); g.fillText(s, 0, 0); g.restore(); });
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -.58 * R); g.quadraticCurveTo(.07 * R, -.44 * R, 0, -.32 * R); g.quadraticCurveTo(-.07 * R, -.44 * R, 0, -.58 * R); g.lineWidth = 3; g.stroke(); g.rotate(Math.PI / 12); g.beginPath(); g.arc(0, -.45 * R, 7, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true;
  return t;
}
function gear(r, teeth, mat, depth = 12, spokes = 5) {
  const s = new THREE.Shape(), N = teeth * 4;
  for (let i = 0; i < N; i++) { const a = ((i + (i % 4 < 2 ? .15 : -.15)) / N) * Math.PI * 2, q = i % 4 === 1 || i % 4 === 2 ? r : r * .88; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  for (let i = 0; i < spokes; i++) { const h = new THREE.Path(), a = (i / spokes) * 6.283 + .14, b = ((i + 1) / spokes) * 6.283 - .14; h.absarc(0, 0, r * .74, a, b, false); h.absarc(0, 0, r * .26, b - .12, a + .12, true); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, mat);
}
function hand(len, w, mat) {
  const s = new THREE.Shape(); s.moveTo(-w * .5, 22); s.lineTo(-w * .32, len * .52); s.quadraticCurveTo(-w * 1.7, len * .66, 0, len * .8); s.quadraticCurveTo(w * 1.7, len * .66, w * .32, len * .52); s.lineTo(w * .5, 22); s.closePath();
  const tip = new THREE.Shape(); tip.moveTo(-w * .35, len * .76); tip.lineTo(0, len); tip.lineTo(w * .35, len * .76); tip.closePath();
  const o = { depth: 1.6, bevelEnabled: true, bevelSize: .7, bevelThickness: .7, bevelSegments: 2 }, g = new THREE.Group();
  for (const q of [s, tip]) { const e = new THREE.ExtrudeGeometry(q, o); e.rotateX(-Math.PI / 2); g.add(new THREE.Mesh(e, mat)); }
  g.add(new THREE.Mesh(new THREE.TorusGeometry(21, 2.2, 10, 48).rotateX(Math.PI / 2), mat));
  return g;
}

export function midnight(st, { type, color, side, allies }) {
  const { scene, world, look } = st, loser = color === 'w' ? 'b' : 'w', rnd = dice(5);
  scene.fog = new THREE.FogExp2(0x060a1a, .0011); scene.environmentIntensity = .34;
  sky(st, `uniform float t; void main() { vec3 d = normalize(D); float h = max(d.y, 0.); vec3 c = mix(vec3(.022, .04, .115), vec3(.004, .007, .026), smoothstep(0., .7, h));
    c += vec3(.16, .11, .045) * exp(-pow(length(d - normalize(vec3(0., .2, -1.))) * 2.2, 2.)) * .8; vec3 q = d * 120., i = floor(q); float r = h31(i); c += smoothstep(.3, 0., length(fract(q) - .5)) * step(.965, r) * (.4 + .6 * sin(t + r * 800.)) * vec3(.8, .85, 1.); gl_FragColor = vec4(c, 1.); }`, { t: { value: 0 } });
  const skyU = world.children.at(-1).material.uniforms;
  const key = lamp(st, 0xffdfae, 3.1, V(side * 170, 420, 200), 260), rim = lamp(st, 0x6f92ff, 1.7, V(-side * 240, 460, -300)), rim2 = lamp(st, 0xffb35a, 1.5, V(side * 320, 90, -160)); scene.add(new THREE.AmbientLight(0x223058, .9));
  const metal = (color, roughness, envMapIntensity) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMap: st.env.texture, envMapIntensity }), gold = metal(0xd99a40, .3, .42), old = metal(0x7a5226, .42, .28), steel = metal(0xb9c6de, .2, .5);

  // the face: dark enamel with inlaid gold; the numbers light up one after the other
  const map = face(), fu = { face_: { value: map }, lit: { value: 0 }, strike_: { value: 0 } };
  const fl = floor(st, { a: 0x0a1230, b: 0x0a1230, rough: .34, mirror: .8, uniforms: fu, head: 'uniform sampler2D face_; uniform float lit, strike_;', geo: new THREE.CircleGeometry(RAD * 1.06, 96).rotateX(-Math.PI / 2),
    more: `{ float l = texture2D(face_, P.xz / ${(RAD * 2.12).toFixed(2)} * vec2(1., -1.) + .5).r, r = length(P.xz) / ${RAD.toFixed(1)}, an = atan(P.x, -P.z) / 6.2832; an = an < -.0417 ? an + 1. : an; c = mix(vec3(.006, .011, .036), vec3(.012, .022, .07), vnoise(vec3(P.xz * .05, 1.)));
      c = mix(c, vec3(.86, .56, .2), l); metal_ = mix(.1, 1., l); rough_ = mix(.36, .4, l); mir = mix(.8, .35, l);
      float on = smoothstep(an - .02, an + .05, lit * 1.07); add_ = vec3(1., .58, .18) * l * (.12 + on * .5 + strike_ * 3.); add_ += vec3(1., .7, .3) * strike_ * .5 * exp(-pow((r - (1. - strike_) * 1.4) * 7., 2.)); }` });
  fl.position.y = 0;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(RAD * 1.07, 7, 20, 140).rotateX(Math.PI / 2), gold), foot = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 21, 2.6, 64), gold); foot.position.y = 1.2; bezel.position.y = -1;
  const big = hand(112, 8, gold), small = hand(76, 10, gold); small.position.y = .8; big.position.y = 2.8; world.add(bezel, foot, big, small);
  const gears = [[250, 30, 0, 130, -460, 1, 20], [150, 20, -345, 285, -500, -1.6, 16], [120, 16, 330, 300, -520, -2, 16], [190, 24, 400, 40, -560, 1.3, 16], [170, 22, -420, -10, -540, 1.5, 16]].map(([r, n, x, y, z, v, d]) => { const g = gear(r, n, old, d, n > 20 ? 6 : 5); g.position.set(x, y, z); world.add(g); return [g, v * .5]; });
  const under = [[210, 26, 215, -55, 30, .7], [150, 20, -225, -50, -90, -1], [130, 18, -190, -62, 190, 1.1]].map(([r, n, x, y, z, v]) => { const g = gear(r, n, old, 10), w = new THREE.Group(); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); w.add(g); scene.add(w); return [g, v * .6]; });

  // the blade on its long arm
  const PY = 430, arm = new THREE.Group(), moon = new THREE.Shape(); moon.absarc(0, 0, 66, Math.PI * 1.1, Math.PI * 1.9, false); moon.quadraticCurveTo(30, -30, 0, -27); moon.quadraticCurveTo(-30, -30, Math.cos(Math.PI * 1.1) * 66, Math.sin(Math.PI * 1.1) * 66);
  const blade = new THREE.ExtrudeGeometry(moon, { depth: .6, bevelEnabled: true, bevelSize: 5, bevelThickness: 2.6, bevelOffset: -5, bevelSegments: 1, curveSegments: 64 }); blade.translate(0, 0, -.3);
  const bob = new THREE.Group(), boss = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 8, 48).rotateX(Math.PI / 2), gold), ringB = new THREE.Mesh(new THREE.TorusGeometry(21, 2.6, 12, 64), gold), rod = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 900, 16).translate(0, 450, 0), gold), neck = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 5).translate(0, -24, 0), gold);
  bob.add(new THREE.Mesh(blade, steel), boss, ringB, rod, neck); arm.add(bob); arm.position.set(0, PY, 0); world.add(arm);
  for (const o of [bezel, foot, ...big.children, ...small.children, ...bob.children]) { o.castShadow = true; o.receiveShadow = true; }

  // the players: the killer stands at twelve, the others at their hours
  const king = piece('k', loser), ATT = piece(type, color), Z = -RAD * .76; king.position.y = 2.5; king.u.edge.value.setRGB(5, 2.6, .7); world.add(king, ATT);
  if (type === 'n') ATT.rotation.y = -Math.PI / 2;
  allies.slice(0, 4).forEach((k, i) => { const p = piece(k, color), a = [-side * 2, side * 2.0, -side * 3, side * 3][i] * Math.PI / 6; p.position.set(Math.sin(a) * RAD * .76, 0, -Math.cos(a) * RAD * .76); if (k === 'n') p.rotation.y = Math.atan2(p.position.z, -p.position.x); world.add(p); });
  // the blade comes from "side" on the last swing; the crumbling starts there
  king.u.way.value.set(side * .012, .0035, 0, .33);
  const sand = { t0: T.go + .05, t1: T.go + 1.05, floor: 1, life: 2.6 };
  const grains = [dust(king, 15000, { ...sand, color: [1, .5, .13], glow: .62, size: .95, blow: V(-side * 190, 40, 20), spread: 34, drop: 105, swirl: 24 }), dust(king, 2600, { ...sand, color: [1, .6, .22], glow: 1.1, size: 1.3, blow: V(-side * 240, 90, 26), spread: 60, drop: 50, swirl: 40, add: true })]; king.add(...grains);
  // sparks where the steel meets him, held in the air while time stands still
  const mN = 320, mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mN * 3).map(() => rnd()), 3)); const mu = { t: { value: 0 }, px: { value: 800 } };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: mu, vertexShader: 'uniform float t, px; varying float a; void main() { vec3 r = position, p = vec3((r.x - .5) * 420., mod(r.y * 190. + t * (4. + r.z * 7.), 190.), (r.z - .5) * 420.); p.xz += vec2(sin(t * .7 + r.y * 40.), cos(t * .6 + r.x * 40.)) * 7.; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = (.7 + r.x * 1.1) * px * projectionMatrix[1][1] * .5 / -q.z; a = .3 + .7 * r.y; }', fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .66, .28) * a * pow(max(0., 1. - d), 2.), 1.); }' })); motes.frustumCulled = false; world.add(motes);
  const sN = 260, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sN * 3), 3)); sg.setAttribute('r', new THREE.BufferAttribute(new Float32Array(sN * 4).map(() => rnd()), 4)); const su = { s: { value: -1 }, px: { value: 800 }, side: { value: side } };
  const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: su, vertexShader: 'attribute vec4 r; uniform float s, px, side; varying float a; void main() { vec3 v = vec3(-side * (r.x * 1.1 - .25), r.y * 1.1 - .35, (r.z - .5) * 1.3) * (60. + 330. * r.w * r.w); float e = (1. - exp(-4. * max(s, 0.))) / 4.; vec3 p = vec3(side * 8., 58., 0.) + v * e * 2.2; p.y -= 60. * s * s; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = (1.2 + r.y * 2.2) * px * projectionMatrix[1][1] * .5 / -q.z; a = 1. - s / (.6 + r.x * .7); if (s < 0. || a < 0.) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(5., 2.7, .9) * a * pow(max(0., 1. - d), 1.6), 1.); }' })); sparks.frustumCulled = false; world.add(sparks);

  // the clock's own time: it stops at the hit, and goes on
  const own = t => (t < T.hit ? t : t < T.go ? T.hit + (t - T.hit) * .012 + .02 * (1 - Math.exp(-(t - T.hit) * 12)) : T.hit + .032 + (t - T.go) - .25 * (1 - Math.exp(-(t - T.go) * 4)));
  const from = V(-side * 300, 0, Z * 1.25), to = V(0, 0, Z);
  const cam = path([[0, V(side * 8, 560, 40), V(0, 0, -16), 40, side * .5], [T.land, V(side * 20, 470, 90), V(0, 0, -20), 40, side * .2], [1.6, V(side * 130, 150, 270), V(0, 50, -20), 42], [2.5, V(side * 96, 62, 236), V(0, 58, -14), 42], [T.hit, V(side * 64, 40, 202), V(side * 6, 58, -6), 42],
    [3.95, V(-side * 62, 46, 182), V(side * 2, 60, -6), 42], [T.go, V(-side * 128, 62, 176), V(0, 58, -4), 43], [5.4, V(-side * 104, 74, 212), V(-side * 20, 48, -6), 44], [T.end, V(-side * 20, 150, 250), V(-side * 12, 26, -14), 44]]);
  st.shocks.push([T.land, 5, .4], [T.hit, 4, .22], [T.go, 4, .5]);
  const ticks = [T.swing - .425, T.swing, T.swing + .425, T.swing + T.beat, T.swing + T.beat * 1.5];

  return {
    dur: T.end, warm: [1, 3.6, 5],
    cues: [[0, 'focus'], [T.land - .35, 'strike'], [T.land, 'slam', { buzz: [20, 30, 40] }], ...ticks.map((a, i) => [a, 'tick', { i }]), [T.swing - .3, 'swing', { i: 0 }], [T.swing + T.beat - .3, 'swing', { i: 1 }], [T.swing + T.beat + .1, 'beat'], [T.hit - .3, 'swing', { i: 2 }], [T.hit, 'freeze', { buzz: [60] }], [T.go - .02, 'bell', { buzz: [20, 30, 80] }], [T.go + .05, 'sand'], [T.go + .35, 'chord']],
    update(t) {
      const c = own(t); skyU.t.value = mu.t.value = c; mu.px.value = su.px.value = st.px;
      const k = line(t, T.land - .45, T.land) ** 2.4; ATT.position.copy(from).lerp(to, k); ATT.position.y = Math.sin(Math.PI * k) * 30;
      // the hands run from twenty-five to twelve, slower and slower, in steps
      const q = line(t, 0, T.hit), run = 1 - (1 - q) ** 1.7, step = t > T.land + .5 ? Math.floor(run * 25 + 1e-4) + ramp(run * 25 % 1, .75, 1) : run * 25, left = (25 - Math.min(25, step)) / 60; big.rotation.y = left * Math.PI * 2; small.rotation.y = left * Math.PI / 6;
      fu.lit.value = t < T.hit ? ramp(t, .1, T.land + .3) * .25 + .75 * ramp(t, T.land, T.hit) : 1; fu.strike_.value = (t > T.land ? .28 * Math.exp(-(t - T.land) * 5) : 0) + (t > T.go ? Math.exp(-(t - T.go) * 2.3) : 0);
      for (const [g, v] of gears) g.rotation.z = c * v; for (const [g, v] of under) g.rotation.z = c * v;
      // lower at each swing; on the third it reaches him
      const ph = (c - T.hit) / T.beat, L = PY - lerp(208, 124, ramp(c, T.swing - .2, T.hit - .25)), edge = 66;
      arm.rotation.z = side * (-Math.sin(ph * Math.PI) * 1.02 + edge / PY); bob.position.y = -L; arm.position.x = side * 4; arm.position.y = PY + 500 * (1 - ramp(t, .7, 1.3));
      const wind = Math.max(0, 1 - Math.abs(c - T.swing - T.beat) / .22); king.rotation.z = side * .1 * wind * Math.sin((c - T.swing - T.beat) * 20) + Math.sin(t * 60) * .006 * ramp(t, 2.4, 3) * (t < T.hit ? 1 : 0);
      king.u.gone.value = line(t, sand.t0, sand.t1); king.traverse(o => { if (o.isMesh) o.castShadow = t < T.go + .5; });
      for (const g of grains) { g.u.t.value = t; g.u.px.value = st.px; }
      su.s.value = t < T.hit ? -1 : t < T.go ? .05 + (t - T.hit) * .03 : .08 + (t - T.go);
      const ice = (t >= T.hit ? 1 : 0) * (1 - ramp(t, T.go - .03, T.go + .05));   // the cold light of the stopped moment
      key.intensity = lerp(3.1, 1.5, ice) * ramp(t, 0, .7); rim.intensity = lerp(1.7, 3.2, ice); rim2.intensity = lerp(1.5, .7, ice); king.u.tint.value.setRGB(lerp(1, .82, ice), lerp(1, .94, ice), lerp(1, 1.2, ice));
      look.flash = .8 * Math.exp(-(((t - T.hit - .01) / .035) ** 2)) + .55 * Math.exp(-(((t - T.go) / .05) ** 2)) + .35 * Math.exp(-(((t - T.land) / .03) ** 2)); look.flashColor.setRGB(1, .95, .85);
      look.split = .0016 + .012 * ice; look.bloom = .45; look.zoom = .09 * Math.exp(-(((t - T.hit) / .06) ** 2)) + .05 * Math.exp(-(((t - T.go) / .09) ** 2)); look.fade = ramp(t, 0, .4) * (1 - ramp(t, T.end - .55, T.end - .05));
      st.aim(t, cam(t));
    },
  };
}
