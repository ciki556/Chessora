// Black hole: the board floats in space, the mating move tears a hole behind the king, and it takes him.
// The hole is real optics: each ray of light is followed while the hole bends it, past a disk of hot gas.
import { THREE, V, clamp, lerp, ramp, line, dice, path, piece, lamp, NOISE } from './stage.js';
import { RoundedBoxGeometry } from '../../website/vendor/three/RoundedBoxGeometry.js';

const T = { go: .7, hit: 1.1, open: 1.35, full: 2.3, pull: 2.0, lift: 3.45, gone: 5.0, end: 6.1 }, S = 46;
const at = sq => V((sq.charCodeAt(0) - 97 - 3.5) * S, 0, (4.5 - Number(sq[1])) * S);

const SPACE = `uniform vec3 eye, H, N; uniform mat4 inv; uniform float t, Rs, lit; uniform vec2 res; varying vec2 uv_;
${NOISE}
vec3 stars(vec3 d) { vec3 c = vec3(0.);
  for (int k = 0; k < 2; k++) { float s = k == 0 ? 70. : 150.; vec3 q = d * s, i = floor(q), f = fract(q) - .5; float r = h31(i + float(k) * 17.), g = h31(i + 5.3);
    if (r > .9) { vec3 o = (vec3(h31(i + 1.1), h31(i + 2.2), h31(i + 3.3)) - .5) * .6; float b = smoothstep(.16, .0, length(f - o)); c += b * b * (g * g * g * 9. + .5) * mix(vec3(1., .74, .5), vec3(.6, .78, 1.), h31(i + 9.1)) * (.8 + .2 * sin(t * 3. + r * 900.)); } }
  float a = fbm(d * 2.3 + 4.), b = fbm(d * 4.6 + a * 2.2 + 9.), m = smoothstep(.42, .85, a);
  c += m * mix(vec3(.02, .035, .13), vec3(.22, .05, .20), b) * (.25 + 1.5 * b * b) + vec3(.03, .10, .16) * smoothstep(.55, .9, fbm(d * 3.1 - 7.)) * .6; return c; }
vec4 gas(vec3 p, vec3 v) {   // the disk: hot inside, torn into rings that turn faster near the hole
  float r = length(p), k = (r - 2.6) / 6.; if (k < 0. || k > 1.) return vec4(0.);
  vec3 x = normalize(cross(N, vec3(.3, .1, 1.))), y = cross(N, x); float a = atan(dot(p, y), dot(p, x)), w = 7. * pow(r, -1.5), ph = a - t * w * 1.4;
  float n = 0.; for (int i = 0; i < 2; i++) { float q = a - w * 1.4 * (mod(t + float(i) * 2., 4.) + 3.); float f = 1. - abs(mod(t + float(i) * 2., 4.) / 2. - 1.); n += f * fbm(vec3(cos(q) * r * .55, sin(q) * r * .55, r * 2.6)); }
  float ring = .55 + .45 * vnoise(vec3(r * 5.5, 1., 1.)), dens = smoothstep(0., .07, k) * pow(1. - k, 1.5) * ring * smoothstep(.22, .72, n) * 1.7;
  vec3 go = normalize(cross(N, p)); float beta = .62 * pow(r, -.5) * 1.5, dop = 1. / (1. + beta * dot(go, v)); dop = pow(dop, 3.);
  vec3 c = mix(vec3(1., .74, .42), mix(vec3(1., .36, .08), vec3(.7, .09, .03), smoothstep(.25, 1., k)), smoothstep(0., .26, k)); c = mix(c, vec3(.72, .84, 1.), clamp((dop - 1.5) * .35, 0., .55));
  return vec4(c * dop * (1.5 * exp(-k * 2.4) + .16), clamp(dens, 0., .96)); }
void main() {
  vec4 w = inv * vec4(uv_ * 2. - 1., 1., 1.); vec3 d = normalize(w.xyz / w.w - eye), col = vec3(0.); float left = 1.;
  if (Rs > .01) { vec3 p = (eye - H) / Rs; float b = length(cross(p, d)), tc = -dot(p, d);
    if (tc > 0. && b < 13.) { float go = max(0., tc - sqrt(max(0., 196. - b * b))); p += d * go; vec3 v = d, h = cross(p, v); float h2 = dot(h, h); bool in_ = false;
      for (int i = 0; i < 110; i++) { float r = length(p), dt = clamp(r * .11, .03, 1.2); vec3 q = p + v * dt; v += -1.5 * h2 * p / pow(r, 5.) * dt; float s0 = dot(p, N), s1 = dot(q, N);
        if (s0 * s1 < 0.) { vec4 g = gas(mix(p, q, s0 / (s0 - s1)), normalize(v)); g.a *= lit; col += left * g.a * g.rgb; left *= 1. - g.a; }
        p = q; if (r < 1.02) { in_ = true; break; } if (r > 15. && dot(p, v) > 0.) break; }
      if (in_) left = 0.; d = normalize(v); }
    else if (b > .5 && tc > 0.) { vec3 c0 = normalize(p + d * tc); d = normalize(d - c0 * 2. / b * smoothstep(40., 13., b)); } }
  gl_FragColor = vec4(col + left * stars(d), 1.); }`;

export function hole(st, { type, color, king: ks, from, to, others = [] }) {
  const { scene, world, look, camera, renderer } = st, loser = color === 'w' ? 'b' : 'w', rnd = dice(8), K = at(ks), F = at(from), G = at(to);
  // the hole opens over the edge that is nearest to the king, so the board lies in front of it
  const out = K.clone(); if (out.length() < S) out.copy(K).sub(G); if (Math.abs(out.x) > Math.abs(out.z)) out.z *= .45; else out.x *= .45; out.y = 0; out.normalize();
  const R = V(-out.z, 0, out.x), H = K.clone().addScaledVector(out, 330).add(V(0, 175, 0)), hand = Math.sign(G.clone().sub(K).dot(R)) || 1;
  const N = V(0, 1, 0).addScaledVector(out, -.34).addScaledVector(R, .2 * hand).normalize();

  // space is drawn once, a little coarser, and put behind everything
  const u = { eye: { value: camera.position }, H: { value: H }, N: { value: N }, inv: { value: new THREE.Matrix4() }, t: { value: 0 }, Rs: { value: 0 }, lit: { value: 0 }, res: { value: new THREE.Vector2() } };
  const QUAD = 'varying vec2 uv_; void main() { uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), tri = new THREE.PlaneGeometry(2, 2), flat = new THREE.Mesh(tri, new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: SPACE, uniforms: u, depthTest: false, depthWrite: false })), fs = new THREE.Scene(); flat.frustumCulled = false; fs.add(flat);
  const back = new THREE.Mesh(tri, new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 uv_; uniform sampler2D a; void main() { gl_FragColor = vec4(texture2D(a, uv_).rgb, 1.); }', uniforms: { a: { value: rt.texture } }, depthTest: false, depthWrite: false }));
  back.frustumCulled = false; back.renderOrder = -10; scene.add(back);
  st.resized = px => { const n = Math.round(px * .72); rt.setSize(n, n); }; st.resized(st.px);
  st.before.push(() => { u.inv.value.copy(camera.projectionMatrix).invert().premultiply(camera.matrixWorld); renderer.setRenderTarget(rt); renderer.render(fs, camera); });
  const free = st.dispose; st.dispose = () => { rt.dispose(); flat.material.dispose(); free(); };

  scene.environmentIntensity = .3;
  const cold = lamp(st, 0x9db4ff, 1.5, K.clone().addScaledVector(out, -300).addScaledVector(R, -hand * 260).add(V(0, 420, 0))), warm = lamp(st, 0xff9a4a, 0, H.clone()); scene.add(new THREE.AmbientLight(0x39406e, .9));
  warm.target.position.copy(K);

  // the board: 64 tiles that can come loose
  const tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(S - 1.2, 13, S - 1.2, 2, 1.6), new THREE.MeshStandardMaterial({ roughness: .38, metalness: .05 }), 64), held = new Set([ks, to, ...others.map(o => o[0])]), info = [], c = new THREE.Color();
  for (let i = 0; i < 64; i++) { const sq = 'abcdefgh'[i % 8] + (1 + (i >> 3)), p = at(sq), dK = p.distanceTo(K), d = dK - p.clone().sub(K).dot(out) * .5; info.push({ p, dK, d: p.distanceTo(G), loose: !held.has(sq) || sq === ks ? T.pull + .15 + d / 150 + rnd() * .35 + (p.clone().sub(K).dot(out) < -S * .6 ? 1.5 : 0) : 99, king: sq === ks, r: [rnd(), rnd(), rnd(), rnd()] }); tiles.setColorAt(i, c.set((i % 8 + (i >> 3)) % 2 ? 0xe4cba4 : 0x8a5a3c)); if (sq === ks) info.at(-1).loose = T.lift; }
  tiles.frustumCulled = false; world.add(tiles);

  const king = piece('k', loser), ATT = piece(type, color), pals = others.map(([sq, k]) => { const p = piece(k, color), q = at(sq); p.position.copy(q); if (k === 'n') p.rotation.y = Math.atan2(-(K.z - q.z), K.x - q.x); world.add(p); return p; });
  if (type === 'n') ATT.rotation.y = Math.atan2(-(K.z - G.z), K.x - G.x);
  king.u.hole.value.copy(H); world.add(king, ATT);

  // the comet tail of the mating piece and the wave it makes
  const dir = G.clone().sub(F), len = dir.length(); dir.normalize();
  const tailN = 900, tg = new THREE.BufferGeometry(), tr = new Float32Array(tailN * 4).map(() => rnd()); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tailN * 3), 3)); tg.setAttribute('r', new THREE.BufferAttribute(tr, 4));
  const add = (uniforms, vs, fs2) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms, vertexShader: vs, fragmentShader: fs2 });
  const DOT = 'varying vec4 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c.rgb * c.a * pow(max(0., 1. - d), 2.), 1.); }';
  const tu = { t: { value: 0 }, px: { value: 800 }, F: { value: F }, G: { value: G } }, tail = new THREE.Points(tg, add(tu, `attribute vec4 r; uniform float t, px; uniform vec3 F, G; varying vec4 c; void main() {
    float s = r.x, born = ${T.go.toFixed(2)} + ${(T.hit - T.go).toFixed(2)} * pow(s, .42), a = t - born; bool boom = r.w > .55; vec3 p = mix(F, G, s) + vec3(0., 10. + r.y * 55., 0.) + (vec3(r.z, r.y, r.w) - .5) * (10. + 50. * max(a, 0.));
    if (boom) { a = t - ${T.hit.toFixed(2)}; float an = r.x * 6.283; p = G + vec3(cos(an), .15 + r.y * .8, sin(an)) * (1. - exp(-3. * max(a, 0.))) * (40. + 130. * r.z); }
    float k = a / (.35 + r.z * .7); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = (2.5 + r.y * 4.) * px * projectionMatrix[1][1] * .5 / -q.z; c = vec4(mix(vec3(.35, .65, 2.6), vec3(1.6, 1.8, 2.6), r.y), 1. - k); if (a < 0. || k > 1.) gl_Position = vec4(2., 2., 2., 1.); }`, DOT)); tail.frustumCulled = false; world.add(tail);

  // dust from the board, on its way into the hole
  const dn = 2600, dg = new THREE.BufferGeometry(), dr = new Float32Array(dn * 4).map(() => rnd()); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dn * 3), 3)); dg.setAttribute('r', new THREE.BufferAttribute(dr, 4));
  const SPIN = 'vec3 spin(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }';
  const du = { t: { value: 0 }, px: { value: 800 }, K: { value: K }, H: { value: H }, N: { value: N }, o: { value: 0 } }, stream = new THREE.Points(dg, add(du, `attribute vec4 r; uniform float t, px, o; uniform vec3 K, H, N; varying vec4 c; ${SPIN} void main() {
    float k = fract(t * (.28 + r.w * .3) + r.x), u = k * k * (1.6 - .6 * k); float a = r.y * 6.283; vec3 s = K + vec3(cos(a), 0., sin(a)) * sqrt(r.z) * 190. + vec3(0., 6. + r.w * 30., 0.); vec3 v = s - H; float l = length(v);
    v = spin(v / l, N, 2.9 * pow(u, 1.6)) * mix(l, 30., u); v -= N * dot(v, N) * u * .8; vec4 q = viewMatrix * vec4(H + v, 1.); gl_Position = projectionMatrix * q; gl_PointSize = max(1.2, (1.2 + r.z * 2.4) * px * projectionMatrix[1][1] * .5 / -q.z);
    c = vec4(mix(vec3(1., .78, .55), vec3(2.6, .9, .25), u), o * smoothstep(0., .12, k) * (1. - smoothstep(.55, .8, u)) * (.25 + .75 * r.w)); }`, DOT)); stream.frustumCulled = false; world.add(stream);

  const spin = (v, a) => v.applyAxisAngle(N, a), fall = (p0, u, turns, near, to_) => { const v = to_.copy(p0).sub(H), l = v.length(); v.divideScalar(l); spin(v, turns * u ** 1.6); const y = v.dot(N); v.addScaledVector(N, -y * .85 * u).normalize(); return v.multiplyScalar(lerp(l, near, u)).add(H); };
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = V(0, 1, 0), m4 = new THREE.Matrix4(), P = V(), D = V(), sc = V(), eul = new THREE.Euler(), base = q0.clone().setFromAxisAngle(UP, Math.atan2(-out.x, -out.z));
  const from_ = (o, u_, r) => K.clone().addScaledVector(out, -o).addScaledVector(R, r * hand).add(V(0, u_, 0)), look_ = (o, y, r = 0) => K.clone().addScaledVector(out, o).addScaledVector(R, r * hand).add(V(0, y, 0)), behind = (...l) => Math.max(0, ...l.map(p => K.clone().sub(p).dot(out))), wide = Math.abs(F.clone().sub(K).dot(R));
  const mid = F.clone().add(G).multiplyScalar(.5).lerp(K, .5);
  const cam = path([[0, from_(330 + behind(F, G) * .95 + wide * .5, 270 + behind(F, G) * .35, -210), mid.clone().add(V(0, 30, 0)), 46], [T.hit, from_(255 + behind(G) * .95, 190 + behind(G) * .3, -150), mid.clone().lerp(K, .5).add(V(0, 40, 0)), 44], [T.full, from_(250, 112, -60), look_(90, 84), 50], [T.lift, from_(212, 92, 10), look_(110, 92), 52],
    [4.3, from_(120, 130, 50), look_(190, 142), 52], [T.gone, from_(-10, 176, 46), H.clone(), 52], [T.end, from_(-205, 178, 10), H.clone(), 64]]);
  st.shocks.push([T.hit, 6, .45], [T.open, 4, .5], [T.pull, 1.3, 30], [T.lift, 5, .4], [T.gone, 8, .6]);
  const kp = V(), feet = V();

  return {
    dur: T.end, warm: [.9, 1.5, 3, 4.5],
    cues: [[0, 'focus'], [T.go - .3, 'charge'], [T.go, 'strike'], [T.hit, 'slam', { buzz: [20, 30, 50] }], [T.open - .05, 'open'], [T.pull, 'pull'], [2.7, 'beat'], [T.lift, 'lift', { buzz: [10, 20, 10, 20, 40] }], [T.gone - .1, 'swallow', { buzz: [30, 30, 90] }], [T.gone + .15, 'chord']],
    update(t) {
      u.t.value = t; tu.t.value = du.t.value = t; tu.px.value = du.px.value = st.px;
      const o = line(t, T.open, T.full), grow = o <= 0 ? 0 : 1 - Math.pow(2, -9 * o) * Math.cos(o * 9) * (1 - o * .2), fed = Math.exp(-(((t - T.gone - .12) / .22) ** 2));
      u.Rs.value = 27 * clamp(grow, 0, 1.3) * (1 + .16 * fed) * (1 + .05 * ramp(t, T.lift, T.gone)); u.lit.value = ramp(t, T.open + .1, T.full);
      warm.intensity = 3 * ramp(t, T.open, T.full) * (1 + .12 * Math.sin(t * 17)) + 14 * Math.exp(-(((t - T.open) / .09) ** 2)); cold.intensity = lerp(1.9, .9, ramp(t, T.open, T.full));
      du.o.value = .5 * ramp(t, T.pull, T.pull + .8) * (1 - .4 * ramp(t, T.gone, T.end));
      // the move
      const w = ramp(t, T.go - .3, T.go) * (t < T.go ? 1 : 1 - line(t, T.go, T.go + .08)), k = line(t, T.go, T.hit) ** 2.3, hop = Math.sin(Math.PI * k) * Math.min(40, len * .22);
      ATT.position.copy(F).lerp(G, k).addScaledVector(dir, -9 * w).add(V(0, hop + w * 5, 0)); ATT.visible = true; ATT.u.glow.value.setRGB(.05, .12, .5).multiplyScalar(Math.sin(Math.PI * clamp((t - T.go) / (T.hit - T.go + .35))) * .9);
      // the tiles: a wave, then one after the other lets go
      for (let i = 0; i < 64; i++) { const e = info[i], a = t - T.hit - e.d / 620, wave = a > 0 ? Math.sin(a * 17) * 9 * Math.exp(-a * 5) * Math.exp(-e.d / 260) : 0, f = t - e.loose;
        P.copy(e.p); P.y = -6.5 + wave; q0.identity(); sc.setScalar(1);
        const shiver = ramp(t, e.loose - .5, e.loose) * (f < 0 ? 1 : 0); P.y += Math.sin(t * 60 + i) * .8 * shiver;
        if (f > 0) { const n = clamp(f / (1.9 + e.r[0] * .7)); P.y += 10 * Math.min(1, f * 2); fall(P, n * n, 2.4 + e.r[1], 26, D); P.copy(D); eul.set((e.r[1] - .5) * f * 5, (e.r[2] - .5) * f * 4, (e.r[3] - .5) * f * 5); q0.setFromEuler(eul); sc.setScalar(n >= 1 ? 0 : 1 - n ** 4); }
        tiles.setMatrixAt(i, m4.compose(P, q0, sc)); }
      tiles.instanceMatrix.needsUpdate = true;
      // the king: shivers, leans, holds on with his foot, and is gone
      const lean = ramp(t, T.pull, T.lift), n = line(t, T.lift, T.gone), e = n ** 1.9;
      feet.copy(K); feet.y += Math.sin(t * 60) * .6 * lean * (n ? 0 : 1); D.copy(H).sub(K).normalize(); q1.setFromUnitVectors(UP, V(0, 1, 0).addScaledVector(out, .5).normalize()); q2.identity().slerp(q1, lean * (.75 + .1 * Math.sin(t * 23)));
      fall(feet, e, 3.3, 22, kp); D.copy(H).sub(kp).normalize(); q1.setFromUnitVectors(UP, D); q2.slerp(q1, ramp(n, 0, .45)); king.quaternion.copy(q2).multiply(base); king.position.copy(kp); king.visible = n < 1;
      king.u.mid.value.copy(kp); king.u.tidal.value = .35 * lean ** 2 + 2.6 * n ** 1.5; king.scale.setScalar(1 - .62 * e); king.u.tint.value.setRGB(1 + e * 1.2, 1 - .45 * e, 1 - .75 * e); king.u.dim.value = 1 - .9 * ramp(e, .8, 1); king.u.glow.value.setRGB(.5, .14, .03).multiplyScalar(e * (1 - ramp(e, .85, 1)));
      look.flash = .9 * Math.exp(-(((t - T.hit) / .035) ** 2)) + .75 * Math.exp(-(((t - T.open - .05) / .06) ** 2)) + .09 * fed; look.flashColor.setRGB(1, lerp(1, .85, ramp(t, 1.2, 1.4)), lerp(1, .66, ramp(t, 1.2, 1.4)));
      look.gain = 1 + fed * .5; look.bloom = .3 + fed * .2; look.split = .0016 + .01 * ramp(t, T.lift, T.gone) + .012 * Math.exp(-(((t - T.hit) / .1) ** 2));
      look.fade = ramp(t, 0, .35) * (1 - ramp(t, T.end - .5, T.end - .08));
      const [p, a, fov] = cam(t); st.aim(t, [p, a, fov, hand * .1 * ramp(t, T.pull, T.gone)]);
      look.zoom = .05 * Math.exp(-(((t - T.hit) / .08) ** 2)) + .16 * ramp(t, T.gone, T.end); P.copy(H).project(camera); if (look.zoom > .002) look.zoomAt.set(clamp(P.x * .5 + .5), clamp(P.y * .5 + .5));
    },
  };
}
