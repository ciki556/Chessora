// Crows: under a blood moon the attacker falls apart into crows, they circle the king, and it stands behind him. One cut.
import { THREE, V, clamp, lerp, ramp, line, dice, path, piece, dust, floor, sky, lamp, NOISE } from './stage.js';

const T = { burst: .85, orbit: 1.5, form: 2.55, formed: 3.0, dash: 3.5, cut: 3.6, still: 4.0, slide: 4.45, fall: 4.8, end: 6.3 };

/** One crow, 2 wide, looking towards +z. "w" says how far out on the wing a corner is. */
function crowShape() {
  const pos = [], wing = [], tri = (...c) => c.forEach(([x, y, z, w = 0]) => { pos.push(x, y, z); wing.push(w); });
  const body = [[0, .62], [.035, .5], [.085, .42], [.1, .34], [.085, .26], [.14, .1], [.13, -.12], [.06, -.34], [.02, -.42]], n = 7;   // beak, head, neck, trunk
  for (let i = 0; i < body.length - 1; i++) for (let j = 0; j < n; j++) {
    const P = (k, q) => { const a = (q / n) * 6.2832, [r, z] = body[k]; return [Math.cos(a) * r, Math.sin(a) * r * .85 + (z > .3 ? .03 : 0), z]; };
    tri(P(i, j), P(i + 1, j), P(i + 1, j + 1)); tri(P(i, j), P(i + 1, j + 1), P(i, j + 1));
  }
  for (const s of [-1, 1]) {
    const W = (x, z) => [x * s, .04, z, x * s], lead = [[.06, .24], [.3, .36], [.52, .34]], back = [[.06, -.16], [.24, -.17], [.46, -.12]];
    for (let i = 0; i < 2; i++) { tri(W(...lead[i]), W(...back[i]), W(...back[i + 1])); tri(W(...lead[i]), W(...back[i + 1]), W(...lead[i + 1])); }
    for (const [a, b, c] of [[[.52, .34], [.47, .2], [1.0, .2]], [[.5, .26], [.46, .1], [1.03, .03]], [[.49, .16], [.46, .0], [.98, -.13]], [[.48, .06], [.46, -.07], [.86, -.25]], [[.47, -.02], [.44, -.12], [.7, -.32]]]) tri(W(...a), W(...b), W(...c));   // fingers
  }
  for (let i = -2; i <= 2; i++) tri([0, .0, -.26], [i * .07 - .05, 0, -.72 + Math.abs(i) * .03], [i * .07 + .05, 0, -.72 + Math.abs(i) * .03]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(wing, 1));
  return g;
}
function flock(n, color, rim) {
  const g = crowShape(), rnd = dice(n + 5), ph = new Float32Array(n * 2).map(() => rnd());
  g.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 2));
  const u = { t: { value: 0 }, c: { value: new THREE.Color(color) }, rim: { value: new THREE.Color(rim) } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute float w; attribute vec2 ph; uniform float t; varying vec3 W;
      void main() { float a = abs(w), f = t * (15. + ph.y * 7.) + ph.x * 6.283, up = sin(f) * .95 + .18, tip = sin(f - 1.1) * .8;   // the tip follows the arm
        vec3 p = position; if (a > .05) { float arm = min(a, .48), out_ = a - arm; p.x = sign(w) * (cos(up) * arm + cos(up + tip) * out_); p.y += sin(up) * arm + sin(up + tip) * out_; }
        p.y -= sin(f) * .1; vec4 q = modelMatrix * instanceMatrix * vec4(p, 1.); W = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `uniform vec3 c, rim; varying vec3 W; void main() { vec3 n = normalize(cross(dFdx(W), dFdy(W))); float k = pow(abs(dot(n, normalize(vec3(.25, .5, -1.)))), 3.); gl_FragColor = vec4(c + rim * k, 1.); }` });
  const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.u = u;
  return mesh;
}

export function crow(st, { type, color, side, allies }) {
  const { world, scene, look } = st, loser = color === 'w' ? 'b' : 'w', rnd = dice(3);
  scene.fog = new THREE.FogExp2(0x1c0508, .0013); scene.environmentIntensity = .1;
  const MOON = V(-side * .05, .2, -1).normalize();
  sky(st, `uniform vec3 M; uniform float t; void main() { vec3 d = normalize(D); float h = max(d.y, 0.), a = acos(clamp(dot(d, M), -1., 1.)), R = .25;
    vec3 c = mix(vec3(.10, .016, .022), vec3(.008, .004, .012), smoothstep(0., .55, h));
    vec3 x = normalize(cross(M, vec3(0., 1., 0.))), y = cross(x, M); vec2 m = vec2(dot(d, x), dot(d, y)) / R;
    float sea = smoothstep(.42, .62, fbm(vec3(m * 1.7, 3.))), pit = fbm(vec3(m * 7., 9.)), disc = smoothstep(R, R - .006, a), ball = sqrt(max(0., 1. - dot(m, m)));
    vec3 moon = mix(vec3(1.15, .085, .05), vec3(.4, .012, .018), sea) * (.62 + .6 * pit) * (.66 + .34 * ball);
    float cl = smoothstep(.45, .8, fbm(vec3(d.x * 5. + t * .05, d.y * 22., 1.)));
    c += vec3(.5, .03, .03) * (exp(-max(a - R, 0.) * 7.) * .42 + exp(-max(a - R, 0.) * 26.) * .5) * (1. - disc);
    c = mix(c, moon, disc); c = mix(c, vec3(.03, .005, .01), cl * (.8 - .35 * disc) * smoothstep(.0, .06, h));
    c += step(.9982, h31(floor(d * 260.))) * (1. - disc) * .35 * (1. - cl); gl_FragColor = vec4(c, 1.); }`, { M: { value: MOON }, t: { value: 0 } });
  const skyU = world.children.at(-1).material.uniforms;
  const key = lamp(st, 0xff4a38, 3.4, V(-side * 60, 190, -420), 300), fill = lamp(st, 0x7486ff, .5, V(side * 200, 160, 300)), front = lamp(st, 0xffd9c8, .0, V(-side * 120, 140, 260));
  scene.add(new THREE.AmbientLight(0x551a22, .5));

  // the shadow that runs over the floor
  const A = V(side * 205, 0, -40), B = V(-side * 30, 0, -62), C = V(side * 58, 0, 34), ink = { at: { value: V() }, from: { value: V() }, ink: { value: 0 }, t: { value: 0 } };
  floor(st, { a: 0x5a2c2c, b: 0x0b0607, rough: .5, mirror: .45, uniforms: ink, head: 'uniform vec3 at, from; uniform float ink, t;',
    more: `{ vec2 p = P.xz, d = at.xz - from.xz; float k = clamp(dot(p - from.xz, d) / max(dot(d, d), 1.), 0., 1.), n = vnoise(vec3(p * .07, t * 2.)) * .6 + vnoise(vec3(p * .2, t * 3.)) * .4;
      float s = smoothstep(1., .35, length(p - from.xz - d * k) / mix(8., 34., k) + (n - .5) * .9) * ink; c *= 1. - s; mir *= 1. - .9 * s; rough_ = mix(rough_, .9, s); }` });

  // mist that lies on the floor
  const mist = new THREE.Group(), mistU = { t: { value: 0 } };
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 120), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...mistU, s: { value: i * 7.3 }, c: { value: new THREE.Color(i < 8 ? 0x6b1218 : 0x2a0a12) } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform float t, s; uniform vec3 c; ${NOISE} void main() { float n = fbm(vec3(v.x * 5. + t * .25 + s, v.y * 2. - t * .1, s + t * .15)); float a = smoothstep(.3, .85, n) * smoothstep(0., .25, v.y) * smoothstep(1., .3, v.y) * smoothstep(0., .25, v.x) * smoothstep(1., .75, v.x); gl_FragColor = vec4(c, a * .5); }` }));
    m.position.set((rnd() - .5) * 500, 38, -420 + i * 42); mist.add(m);
  }
  world.add(mist);

  // who is there
  const king = new THREE.Group(), low = piece('k', loser), high = piece('k', loser), tip = new THREE.Group(), ATT = piece(type, color), cut = V(side * .62, 1, .34).normalize(), at = 45 * cut.y;
  low.u.half_.value = -1; high.u.half_.value = 0; for (const k of [low, high]) { k.u.cut.value.set(cut.x, cut.y, cut.z, at); k.u.cap.value.setRGB(2.6, .16, .1); k.u.edge.value.setRGB(3, .25, .1); }
  low.visible = false; tip.add(high); king.add(low, tip); king.rotation.y = side * .35; ATT.u.edge.value.setRGB(2.4, .12, .08);
  const pals = allies.slice(0, 4).map((k, i) => { const p = piece(k, color), a = (i % 2 ? 1 : -1) * side * (.55 + (i >> 1) * .42); p.position.set(Math.sin(a) * 250, 0, -Math.cos(a) * 250); p.rotation.y = k === 'n' ? a + Math.PI / 2 : 0; p.u.dim.value = .5; world.add(p); return p; });
  world.add(king, ATT);
  const H = { p: 46, n: 59, b: 62, r: 46, q: 70, k: 72 }[type], eyes = new THREE.Group(), eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, .5, .3), fog: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), eyeMat); e.scale.set(2.3, .8, .7); e.position.set(s * 4.2, H, 10.5); e.rotation.z = s * .32; eyes.add(e); }
  world.add(eyes);

  // crows: a flock that carries the attacker, and one that leaves the king
  const N = 170, M = 130, birds = flock(N, 0x020103, 0x2c0508), last = flock(M, 0x020103, 0x220406);
  world.add(birds, last);
  const tall = { p: 54, n: 76, b: 82, r: 52, q: 88, k: 98 }[type], seeds = (n, s) => { const d = dice(s); return Array.from({ length: n }, () => Array.from({ length: 8 }, d)); };
  const S1 = seeds(N, 11), S2 = seeds(M, 23), P = V(), Q = V(), D = V(), mx = new THREE.Matrix4(), rot = new THREE.Matrix4(), ZERO = V(), UP = V(0, 1, 0);
  const one = (s, t, out) => {
    const r = T.burst + (1 - s[1]) * .5 + s[2] * .08, a = s[0] * 6.283, R = 48 + s[2] * s[2] * 95, hh = 12 + s[3] * 105, dir = -side, w = a + dir * (t - r) * (3.1 - s[2] * 1.3);
    const ox = Math.cos(w) * R, oz = Math.sin(w) * R * .9, u = ramp(t, r, r + .7 + s[4] * .45), v = ramp(t, T.form - .28 + s[5] * .28, T.form + .12 + s[5] * .36);
    out.set(lerp(A.x + Math.cos(a) * 12, ox, u) + Math.sin(u * 3.14) * (s[6] - .5) * 70, lerp(6 + s[1] * tall, hh + Math.sin(t * 3 + a) * 5, u) + Math.sin(u * 3.14) * (8 + s[7] * 50), lerp(A.z + Math.sin(a) * 12, oz, u) + Math.sin(u * 3.14) * (20 + (s[7] - .3) * 80));
    out.lerp(Q.set(B.x + Math.cos(a) * 7, 8 + s[1] * tall * .9, B.z + Math.sin(a) * 7), v);
    return t < r || v >= 1 ? 0 : Math.min(1, (t - r) / .15) * (1 - ramp(v, .6, 1)) * (6.5 + s[4] * 5);
  };
  const two = (s, t, out) => {
    const r = T.fall - .1 + s[0] * .42, e = Math.max(0, t - r), a = s[1] * 6.283, near = s[2] < .6, go = 60 * e + 250 * e * e;
    out.set(side * 12 + (s[3] - .5) * 20 + Math.cos(a) * go * (near ? .28 : .9) - side * e * 20, 50 + s[4] * 42 + Math.sin(a * 1.7 + e * 3) * 14 * e + go * (near ? (s[5] - .45) * .3 : s[5] * .8), (s[6] - .5) * 16 + go * (near ? .95 : Math.sin(a) * .8));
    return e <= 0 ? 0 : Math.min(1, e / .2) * (8 + s[7] * 7);
  };
  const fly = (mesh, list, f, t) => { mesh.u.t.value = t; list.forEach((s, i) => { const k = f(s, t, P); if (k) { f(s, t + .016, D); D.sub(P); if (D.lengthSq() < 1e-6) D.set(0, 0, 1); rot.lookAt(D, ZERO, UP); mx.makeScale(k, k, k).premultiply(rot).setPosition(P); } else mx.makeScale(0, 0, 0); mesh.setMatrixAt(i, mx); }); mesh.instanceMatrix.needsUpdate = true; };

  // feathers that sink
  const plume = new THREE.BufferGeometry(), fp = []; for (let i = 0; i < 8; i++) { const z = k => (k / 8 - .5) * 2, w = k => .26 * Math.sin(Math.PI * clamp(k / 8 * .92 + .04)) ** .7, y = k => z(k) ** 2 * .25; fp.push(-w(i), y(i), z(i), w(i), y(i), z(i), w(i + 1), y(i + 1), z(i + 1), -w(i), y(i), z(i), w(i + 1), y(i + 1), z(i + 1), -w(i + 1), y(i + 1), z(i + 1)); }
  plume.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); plume.computeVertexNormals();
  const FN = 70, feathers = new THREE.InstancedMesh(plume, new THREE.MeshStandardMaterial({ color: 0x0b080b, roughness: .45, side: THREE.DoubleSide }), FN), S3 = seeds(FN, 31), eul = new THREE.Euler();
  feathers.frustumCulled = false; world.add(feathers);

  const ash = dust(high, 5200, { t0: T.fall, t1: T.fall + .55, color: [1, .12, .06], glow: 1.5, size: 1.3, blow: V(-side * 30, 60, 30), spread: 60, drop: 30, swirl: 26, life: 1.3, add: true });
  tip.add(ash);

  // the cut itself: one line of light across the picture
  const slash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, o: { value: 0 } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float k, o; void main() { float e = abs(v.y - .5) * 2., w = pow(sin(3.1416 * clamp(v.x, 0., 1.)), .6), a = smoothstep(w * .32, 0., e) * 9. + smoothstep(w, 0., e) * .9; gl_FragColor = vec4(vec3(1., .82, .78) * a * step(v.x, k) * o, 1.); }' }));
  slash.scale.set(430, 7, 1); slash.position.set(0, 46, 14); slash.rotation.z = -Math.atan2(cut.x, cut.y); world.add(slash);

  const shotA = path([[0, V(A.x - side * 46, 15, A.z + 205), V(A.x - side * 14, 58, A.z), 42], [T.burst, V(A.x - side * 38, 13, A.z + 176), V(A.x - side * 12, 56, A.z), 42], [1.12, V(A.x - side * 50, 15, A.z + 190), V(A.x - side * 26, 58, A.z), 43], [1.65, V(A.x * .35, 34, 210), V(10 * side, 54, -10), 46],
    [2.2, V(-side * 105, 46, 196), V(0, 55, 0), 42], [T.formed, V(-side * 32, 40, 190), V(-side * 7, 58, -12), 36], [T.dash, V(-side * 16, 38, 172), V(-side * 8, 58, -12), 34]]);
  const shotB = path([[T.dash, V(-side * 12, 34, 222), V(side * 12, 50, 0), 42], [T.still, V(-side * 14, 33, 216), V(side * 13, 50, 0), 42], [T.slide + .2, V(side * 2, 62, 190), V(side * 10, 50, 0), 42], [T.end, V(side * 6, 66, 178), V(side * 4, 60, 0), 44]]);
  st.shocks.push([T.burst, 1.2, .5], [T.cut, 5, .3], [T.slide, 1.2, .3], [T.fall, 2.4, .5]);
  const red = new THREE.Color(.62, .012, .02), blackout = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });

  return {
    dur: T.end, warm: [1.3, 2.6, 3.7, 5],
    cues: [[0, 'focus'], [.35, 'caw', { i: 1 }], [T.burst, 'burst'], [T.orbit - .1, 'swarm'], [2.1, 'caw', { i: 2 }], [2.35, 'beat'], [T.formed - .15, 'form'], [T.dash - .04, 'strike'], [T.cut, 'slam', { buzz: [20, 30, 60] }], [T.slide, 'slide'], [T.fall, 'fall', { buzz: [15, 30, 15] }], [T.fall + .1, 'chord']],
    update(t) {
      skyU.t.value = mistU.t.value = ink.t.value = t; mist.visible = t < T.dash || t > T.still;
      // the attacker: here, in the air, behind him, in front of him
      const there = t < 2.3, d = line(t, T.dash, T.cut);
      ATT.position.copy(there ? A : B).lerp(there ? A : C, d * d); ATT.u.gone.value = there ? line(t, T.burst, T.burst + .55) : 1 - ramp(t, T.form, T.formed); 
      ATT.scale.setScalar(t < T.dash && !there ? 1.16 : 1); ATT.visible = ATT.u.gone.value < 1; if (type === 'n') ATT.rotation.y = there || t > T.dash ? (side > 0 ? Math.PI : 0) : -Math.PI / 2; ATT.rotation.z = -side * .32 * Math.sin(Math.PI * clamp((t - T.dash) / .22));
      ATT.u.dim.value = there ? 1 : lerp(.5, 1, ramp(t, T.still, T.still + .3));
      eyes.visible = t > T.formed - .12 && t < T.dash; eyes.position.set(B.x, H * .16, B.z); eyes.scale.setScalar(1); eyeMat.color.setRGB(9, .5, .3).multiplyScalar(ramp(t, T.formed - .12, T.formed + .12) * (1 + Math.sin(t * 40) * .1));
      const s = ramp(t, T.burst + .1, 2.25); ink.at.value.copy(A).lerp(B, s); ink.from.value.copy(A).lerp(B, ramp(t, T.burst + .5, 2.45)); ink.ink.value = ramp(t, T.burst - .2, T.burst + .2) * (1 - ramp(t, T.formed, T.dash));
      // he trembles, is cut, and only then notices
      const fear = ramp(t, 1.6, 2.4) * (t < T.dash ? 1 : 0); king.position.x = Math.sin(t * 71) * .7 * fear; king.rotation.z = Math.sin(t * 53) * .006 * fear;
      const off = Math.max(0, t - T.slide), g = Math.min(off, .42), sl = 42 * g * g + 9 * Math.min(off, .1), f = Math.max(0, off - .42);
      low.visible = t >= T.cut; high.u.half_.value = t >= T.cut ? 1 : 0;
      tip.position.set(side * (cut.y * sl * 1.6 + f * 46), -Math.abs(cut.x) * sl * 1.6 - f * 30 - 190 * f * f, 0); tip.rotation.z = -side * (off * .1 + f * 1.3);
      high.u.gone.value = line(t, T.fall, T.fall + .55); for (const k of [low, high]) k.u.cap.value.setRGB(2.6, .16, .1).multiplyScalar(1 - .6 * ramp(t, T.slide, T.fall + .6));
      ash.u.t.value = t; ash.u.px.value = st.px;
      fly(birds, S1, one, t); birds.visible = t > T.burst && t < T.form + .6; fly(last, S2, two, t); last.visible = t > T.fall - .1;
      for (let i = 0; i < FN; i++) { const q = S3[i], e = t + q[0] * 3, x = (q[1] - .5) * 420 + Math.sin(e * 1.3 + q[2] * 6) * 16, y = 150 - ((e * (16 + q[3] * 12) + q[4] * 150) % 150), z = (q[5] - .5) * 300 + Math.cos(e * 1.1 + q[6] * 6) * 10; eul.set(Math.sin(e * 1.7 + q[2] * 6) * .9, e * .8 + q[6] * 6, Math.cos(e * 1.4 + q[7] * 6) * .9); rot.makeRotationFromEuler(eul); mx.makeScale(5, 5, 5).premultiply(rot).setPosition(x, y, z); feathers.setMatrixAt(i, mx); }
      feathers.instanceMatrix.needsUpdate = true;
      // the frozen picture: black shapes on red, one white line
      const ice = t >= T.cut && t < T.still; scene.overrideMaterial = ice ? blackout : null; scene.background = ice ? red : null; world.children[0].visible = !ice; feathers.visible = !ice; st.floor.visible = !ice;
      slash.visible = t >= T.cut && t < T.still + .25 && !ice; slash.material.uniforms.k.value = 1; slash.material.uniforms.o.value = 1 - ramp(t, T.still, T.still + .25);
      front.intensity = 1.6 * ramp(t, T.still, T.slide); 
      look.flash = t >= T.cut && t < T.cut + .05 ? 1 : .28 * (1 - line(t, T.still, T.still + .14)) * (t >= T.still ? 1 : 0); look.flashColor.setRGB(1, t < T.still ? 1 : .2, t < T.still ? 1 : .15);
      look.slash = ice ? ramp(t, T.cut, T.cut + .09) : 0; look.slashAngle = Math.atan2(cut.x, cut.y);
      look.zoom = .1 * Math.sin(Math.PI * line(t, T.dash, T.cut + .02)) + .05 * Math.sin(Math.PI * line(t, T.burst, T.burst + .4));
      look.fade = ramp(t, 0, .35) * (1 - ramp(t, T.end - .45, T.end - .05)); look.bloom = ice ? .1 : .42; look.vignette = ice ? 0 : .9;
      st.aim(t, t < T.dash ? shotA(t) : shotB(t));
    },
  };
}
