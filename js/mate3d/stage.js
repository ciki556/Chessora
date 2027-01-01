// What the 3D checkmate films share: the picture (light that glows, lens, film look), the camera, pieces that can crumble, be cut
// or be stretched, and the dust they leave. Everything is a function of the time, so a film can be stopped or shown at any moment.
import * as THREE from 'three';
import { RoomEnvironment } from '../../website/vendor/three/RoomEnvironment.js';
import { buildPiece } from '../../website/js/pieces.js';
export { THREE };

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before a, 1 after b, soft at both ends. */
export const ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const line = (t, a, b) => clamp((t - a) / (b - a));
/** The same "random" numbers every time, so a film looks the same at the same moment. */
export function dice(seed = 1) { let s = seed * 7919 + 13; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export const NOISE = `
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }`;

/* ------------------------------------------------------------------ the picture */
const QUAD = 'varying vec2 uv_; void main() { uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 uv_;\n' + frag, uniforms, depthTest: false, depthWrite: false });
const LEVELS = 5;

/** mirror: the floor at y = 0 reflects the group "world". */
export function createStage(canvas, size, { mirror = false, shadows = true, fov = 40, bloom = .5, far = 6000 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) { renderer.dispose(); throw new Error('no HDR'); }
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group(), camera = new THREE.PerspectiveCamera(fov, 1, 2, far);
  scene.add(world);
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(), env = pm.fromScene(room, .04);
  scene.environment = env.texture; scene.environmentIntensity = .12; pm.dispose();

  const rt = (more = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...more });
  const main = rt({ depthBuffer: true, samples: 4 }), down = Array.from({ length: LEVELS }, () => rt()), up = Array.from({ length: LEVELS - 1 }, () => rt()), glass = mirror ? rt({ depthBuffer: true }) : null;
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const flat = new THREE.Mesh(tri), flatScene = new THREE.Scene(), flatCam = new THREE.Camera();
  flat.frustumCulled = false; flatScene.add(flat);
  const shrink = pass(`uniform sampler2D a; uniform vec2 px; uniform float cut; void main() {
    vec3 c = texture2D(a, uv_).rgb * .5; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); c += min(texture2D(a, uv_ + o * px).rgb, 30.) * .125; }
    float l = max(c.r, max(c.g, c.b)); c *= mix(1., smoothstep(cut * .6, cut * 1.6, l), step(.001, cut)); gl_FragColor = vec4(c, 1.); }`, { a: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } });
  const grow = pass(`uniform sampler2D a, b; uniform vec2 px; void main() { vec3 c = vec3(0.);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) c += texture2D(a, uv_ + vec2(i, j) * px).rgb * float((2 - abs(i)) * (2 - abs(j))) / 16.;
    gl_FragColor = vec4(texture2D(b, uv_).rgb + c, 1.); }`, { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  // look: what a film may change at any time
  const look = { bloom, flash: 0, flashColor: new THREE.Color(1, 1, 1), fade: 1, zoom: 0, split: .0016, vignette: .9, gain: 1, slash: 0, slashAngle: 0, zoomAt: new THREE.Vector2(.5, .5) };
  const lens = pass(`uniform sampler2D a, b; uniform float bloom, flash, fade, zoom, split, vignette, gain, time, slash, slashAngle; uniform vec3 flashColor; uniform vec2 zoomAt;
    vec3 aces(vec3 x) { x *= .72; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main() { vec2 d = uv_ - .5; vec3 c;
      if (zoom > .002) { c = vec3(0.); float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5); for (int i = 0; i < 12; i++) c += texture2D(a, mix(uv_, zoomAt, zoom * (float(i) + j) / 12.)).rgb; c /= 12.; }
      else { vec2 o = d * dot(d, d) * split * 8.; c = vec3(texture2D(a, uv_ + o).r, texture2D(a, uv_).g, texture2D(a, uv_ - o).b); }
      c = (c + texture2D(b, uv_).rgb * bloom) * gain;
      c *= 1. - vignette * smoothstep(.1, .62, dot(d, d) * 1.25);
      c = aces(c + flashColor * flash * flash * 14.) * fade;
      if (slash > 0.) { float cs = cos(slashAngle), sn = sin(slashAngle); vec2 q = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs); float w = .012 * pow(max(0., 1. - pow(abs(q.x) * 1.45, 2.)), .8);
        c = mix(c, vec3(1.), smoothstep(w, w * .6, abs(q.y)) * step(q.x + .72, slash * 1.44)); }
      c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c += (fract(sin(dot(gl_FragCoord.xy + time * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022;
      gl_FragColor = vec4(c, 1.); }`, { a: { value: null }, b: { value: null }, time: { value: 0 }, ...Object.fromEntries(Object.keys(look).map(k => [k, { value: look[k] }])) });
  const run = (mat, to) => { flat.material = mat; renderer.setRenderTarget(to); renderer.render(flatScene, flatCam); };

  let px = 0;
  const resize = k => {
    px = Math.round(size * Math.min(devicePixelRatio || 1, 2) * k); px = Math.max(240, Math.min(1000, px));
    renderer.setSize(px, px, false); main.setSize(px, px); glass?.setSize(px >> 1, px >> 1);
    down.forEach((r, i) => r.setSize(Math.max(2, px >> (i + 1)), Math.max(2, px >> (i + 1)))); up.forEach((r, i) => r.setSize(Math.max(2, px >> (i + 1)), Math.max(2, px >> (i + 1))));
    st.resized?.(px);
  };
  const st = {
    renderer, scene, world, camera, look, env, glass, floor: null, before: [], shocks: [], get px() { return px; }, resize,
    /** Aim the camera. roll in radians. The shocks [time, strength, length] shake it. */
    aim(t, [pos, at, fov, roll = 0]) {
      camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(at);
      let s = 0; for (const [a, g, l = .5] of st.shocks) if (t >= a && t < a + l) s += g * (1 - (t - a) / l) ** 2;
      if (s) { camera.position.x += Math.sin(t * 91) * s; camera.position.y += Math.sin(t * 113 + 1) * s; roll += Math.sin(t * 77) * s * .004; }
      if (roll) camera.rotateZ(roll);
      if (fov !== camera.fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
    draw(t) {
      camera.updateMatrixWorld();
      for (const f of st.before) f(t);
      if (glass && st.floor) {   // the world upside down, seen by the same camera
        st.floor.visible = false; world.scale.y = -1; const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(glass); renderer.render(scene, camera);
        st.floor.visible = true; world.scale.y = 1; renderer.shadowMap.autoUpdate = auto;
      }
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      let from = main;
      down.forEach((to, i) => { shrink.uniforms.a.value = from.texture; shrink.uniforms.px.value.setScalar(1 / from.width); shrink.uniforms.cut.value = i ? 0 : .8; run(shrink, to); from = to; });
      for (let i = LEVELS - 2; i >= 0; i--) { grow.uniforms.a.value = from.texture; grow.uniforms.b.value = down[i].texture; grow.uniforms.px.value.setScalar(1 / from.width); run(grow, up[i]); from = up[i]; }
      for (const k in look) lens.uniforms[k].value = look[k];
      lens.uniforms.a.value = main.texture; lens.uniforms.b.value = from.texture; lens.uniforms.time.value = t % 10;
      run(lens, null);
    },
    dispose() {
      scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } o.shadow?.map?.dispose(); o.dispose?.(); });
      for (const r of [main, glass, ...down, ...up, env]) r?.dispose();
      room.dispose(); tri.dispose(); [shrink, grow, lens].forEach(m => m.dispose());
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
  resize(1);
  return st;
}

/* ------------------------------------------------------------------ the camera's way: keys [time, position, target, fov, roll], one smooth curve */
export function path(keys) {
  const flat = keys.map(([t, p, a, f = 40, r = 0]) => [t, [p.x, p.y, p.z, a.x, a.y, a.z, f, r]]), n = flat.length;
  const slope = (i, k) => (i === 0 || i === n - 1 ? 0 : (flat[i + 1][1][k] - flat[i - 1][1][k]) / (flat[i + 1][0] - flat[i - 1][0]));
  const out = new Array(8), pos = V(), at = V();
  return t => {
    let i = 0; while (i < n - 2 && t > flat[i + 1][0]) i++;
    const [t0, a] = flat[i], [t1, b] = flat[Math.min(n - 1, i + 1)], d = t1 - t0 || 1, s = clamp((t - t0) / d), s2 = s * s, s3 = s2 * s;
    for (let k = 0; k < 8; k++) out[k] = (2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * d * slope(i, k) + (-2 * s3 + 3 * s2) * b[k] + (s3 - s2) * d * slope(Math.min(n - 1, i + 1), k);
    return [pos.set(out[0], out[1], out[2]), at.set(out[3], out[4], out[5]), out[6], out[7]];
  };
}

/* ------------------------------------------------------------------ pieces */
const KIND = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
// how far a spot is from being eaten: the crumbling starts where "way" points
const FIELD = 'float field(vec3 p, vec4 way) { return .6 * (dot(p, way.xyz) + way.w) + .4 * vnoise(p * .16 + 7.); }\n';
/** A wooden piece. .u: gone 0..1 crumbles it (from where way points), cut + half cut it, tidal stretches it towards hole, dim and tint colour it. */
export function piece(type, color) {
  const g = buildPiece(KIND[type], color === 'w' ? 'light' : 'dark');
  const u = { gone: { value: 0 }, way: { value: new THREE.Vector4(0, .01, 0, 0) }, edge: { value: new THREE.Color(0, 0, 0) }, cut: { value: new THREE.Vector4(0, 1, 0, 50) }, half_: { value: 0 }, cap: { value: new THREE.Color(1, 1, 1) },
    dim: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, hole: { value: V(0, 1e4, 0) }, mid: { value: V() }, tidal: { value: 0 } };
  let mat;
  g.traverse(o => { if (o.isMesh) { mat = o.material; o.frustumCulled = false; } });
  const wood = mat.onBeforeCompile;
  mat.side = THREE.DoubleSide; mat.shadowSide = THREE.FrontSide;
  mat.customProgramCacheKey = () => 'mate-wood';
  mat.onBeforeCompile = s => {
    wood(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 hole, mid; uniform float tidal;')
      .replace('#include <project_vertex>', `vec4 wp = modelMatrix * vec4(transformed, 1.);
        if (tidal > 0.) { vec3 ax = hole - mid; float far = length(ax); ax /= far; vec3 q = wp.xyz - mid; float al = dot(q, ax); q -= ax * al;
          float k = tidal * (.45 + max(0., al) * .012); al = min(al * (1. + k), far * .985); wp.xyz = mid + ax * al + q / sqrt(1. + k * 1.6); }
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float gone, half_, dim; uniform vec4 way, cut; uniform vec3 edge, cap, tint, glow;\n${NOISE}${FIELD}`)
      .replace('#include <clipping_planes_fragment>', `float lim = 1.02 - gone * 1.08, fld = gone > 0. ? field(vWood, way) : 0.; if (fld > lim) discard;
        if (half_ * (dot(vWood, cut.xyz) - cut.w) < 0.) discard;`)
      .replace('#include <dithering_fragment>', `if (half_ != 0. && !gl_FrontFacing) gl_FragColor.rgb = cap;
        gl_FragColor.rgb = gl_FragColor.rgb * tint * dim + glow; if (gone > 0.) gl_FragColor.rgb += edge * smoothstep(.07, 0., lim - fld);`);
  };
  return Object.assign(g, { u });
}

/** n points on the surface of a piece, in its own space. */
function surface(g, n, rnd) {
  const tris = [], a = V(), b = V(), c = V(); let sum = 0;
  g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, m = ix ? ix.count : p.count, at = i => (ix ? ix.getX(i) : i);
    for (let i = 0; i < m; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); sum += b.clone().cross(c).length(); tris.push([sum, a.clone(), b.clone(), c.clone()]); } });
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const want = rnd() * sum; let lo = 0, hi = tris.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (tris[k][0] < want) lo = k + 1; else hi = k; }
    let s = rnd(), t = rnd(); if (s + t > 1) { s = 1 - s; t = 1 - t; } const [, p, q, r] = tris[lo];
    out.set([p.x + q.x * s + r.x * t, p.y + q.y * s + r.y * t, p.z + q.z * s + r.z * t], i * 3);
  }
  return out;
}
/** The dust of a crumbling piece: each grain leaves when the edge reaches it. t0, t1: when u.gone goes from 0 to 1. */
export function dust(g, n, { t0, t1, color = [1, .7, .25], glow = 1, size = 1.6, blow = V(), spread = 14, drop = 60, swirl = 10, life = 2, add = false, floor = -1e4 } = {}) {
  const rnd = dice(n), geo = new THREE.BufferGeometry(), r = new Float32Array(n * 4).map(() => rnd());
  geo.setAttribute('position', new THREE.BufferAttribute(surface(g, n, rnd), 3)); geo.setAttribute('r', new THREE.BufferAttribute(r, 4));
  const u = { t: { value: 0 }, px: { value: 800 }, t0: { value: t0 }, t1: { value: t1 }, way: g.u.way, blow: { value: blow }, c: { value: new THREE.Vector3(...color).multiplyScalar(glow) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec4 r; uniform float t, px, t0, t1; uniform vec4 way; uniform vec3 blow; varying float k; varying float s;\n${NOISE}${FIELD}
      void main() { float a = t - (t0 + (t1 - t0) * (1.02 - field(position, way)) / 1.08) - r.w * .05; k = a / (${life.toFixed(2)} * (.5 + r.z)); s = r.y;
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz;
        float e = (1. - exp(-1.6 * max(a, 0.))) / 1.6; vec3 v = normalize(r.xyz - .5) * ${spread.toFixed(1)} * (.3 + r.w);
        p += (blow * (.35 + r.x * .9) + v) * e; p.y -= .5 * ${drop.toFixed(1)} * max(a, 0.) * max(a, 0.) * (.5 + r.y * .6);
        vec3 w = p * .035 + vec3(0., -t * .5, 0.); p += (vec3(vnoise(w), vnoise(w + 31.), vnoise(w + 67.)) - .5) * ${swirl.toFixed(1)} * 2. * min(1., max(a, 0.) * 1.5);
        p.y = max(p.y, ${floor.toFixed(1)} + r.x);
        vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = max(1., ${size.toFixed(2)} * (.5 + r.w) * px * projectionMatrix[1][1] * .5 / -q.z);
        if (a < 0. || k > 1.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 c; varying float k; varying float s; void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard;
      gl_FragColor = vec4(c * (.35 + s * s * 1.6), (1. - smoothstep(.55, 1., k)) * ${add ? '(1. - d * 2.)' : '1.'}); }` });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.u = u;
  return pts;
}

/** A dark polished floor of squares that mirrors what stands on it. more: GLSL that may change "c" (colour), "mir" (how much it mirrors), with vec3 P on the floor. */
export function floor(st, { a, b, square = 46, size = 2400, rough = .34, mirror = .55, more = '', head = '', uniforms = {}, geo } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: .1 }), mesh = new THREE.Mesh(geo || new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { glass: { value: st.glass.texture }, res: { get value() { return st.px; } }, ca: { value: new THREE.Color(a) }, cb: { value: new THREE.Color(b) } }, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 P;').replace('#include <begin_vertex>', '#include <begin_vertex>\nP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 P; uniform sampler2D glass; uniform float res; uniform vec3 ca, cb;\n${NOISE}${head}\nfloat mir, metal_, rough_;`)
      .replace('#include <color_fragment>', `vec2 g = P.xz / ${square.toFixed(1)} + .5, f = abs(fract(g) - .5); float w = fwidth(g.x) + fwidth(g.y);
        vec3 c = mix(ca, cb, mod(floor(g.x) + floor(g.y), 2.)); c = mix(c, (ca + cb) * .5, smoothstep(.3, 1.2, w)); c *= 1. - .6 * smoothstep(.485 - w * .5, .492, max(f.x, f.y)) * (1. - smoothstep(.1, .5, w));
        mir = ${mirror.toFixed(2)}; metal_ = .1; rough_ = ${rough.toFixed(2)}; vec3 add_ = vec3(0.); ${more} diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough_;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal_;')
      .replace('#include <opaque_fragment>', `vec2 su = gl_FragCoord.xy / res; float bl = .0016 + .004 * vnoise(P * .25); vec3 re = vec3(0.);
        for (int i = 0; i < 8; i++) { float an = float(i) * 2.4; re += min(texture2D(glass, su + vec2(cos(an), sin(an) * 1.8) * bl * sqrt(float(i) + .5)).rgb, 12.); }
        float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.); outgoingLight += re / 8. * mir * (.25 + .75 * fr) + add_;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'mate-floor' + more.length + head.length;
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  st.scene.add(mesh); st.floor = mesh;
  return mesh;
}
export function sky(st, frag, uniforms = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: 'varying vec3 D; void main() { D = position; vec4 p = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 D;\n${NOISE}\n${frag}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), m); s.renderOrder = -1; s.frustumCulled = false;
  st.world.add(s);
  return s;
}
export function lamp(st, color, power, at, shadow = 0) {
  const l = new THREE.DirectionalLight(color, power); l.position.copy(at);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(1024); const c = l.shadow.camera; c.left = c.bottom = -shadow; c.right = c.top = shadow; c.near = 10; c.far = at.length() * 2; l.shadow.normalBias = .8; l.shadow.bias = -.0006; l.shadow.radius = 3; }
  st.scene.add(l, l.target);
  return l;
}
