// Chess pieces for the page, made in code: turned on a lathe like real ones, with wood grain that runs through the
// whole piece. The knight is the mascot: the horse of the app's logo, carved in relief and left plain.
import * as THREE from 'three';

/* ---- turning ---- */
// A profile is a list of [radius, height, corner]. Points without a corner are joined by one smooth curve;
// at a corner the edge is rounded a little, so it catches the light.
const EDGE = 0.45;
function profile(pts) {
  const line = [], corners = new Set();
  let run = [];
  const flush = () => { const c = run.length > 2 ? new THREE.SplineCurve(run).getPoints(run.length * 9) : run; line.push(...c.slice(line.length ? 1 : 0)); };
  pts.forEach(([r, y, sharp], i) => {
    const p = new THREE.Vector2(Math.max(r, 0.001), y); run.push(p);
    if (sharp || i === pts.length - 1) { if (run.length > 1) flush(); else line.push(p); corners.add(line.length - 1); run = [p]; }
  });
  return line.flatMap((p, i) => {
    const a = line[i - 1], b = line[i + 1];
    if (!corners.has(i) || !a || !b) return [p];
    const cut = q => p.clone().lerp(q, Math.min(0.45, EDGE / p.distanceTo(q))), from = cut(a), to = cut(b);
    return new THREE.QuadraticBezierCurve(from, p, to).getPoints(5);
  });
}
const turned = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(profile(pts), 96), mat);

// base, waist and collars shared by the set
const FOOT = [[0, 0, 1], [17, 0, 1], [17.4, 2.2], [17, 4.6, 1], [16, 4.9, 1], [16, 5.7, 1], [16.6, 7.4], [15.2, 10.6], [12.4, 12.4, 1], [12.4, 13.4, 1]];
const collar = (r, y) => [[r * 0.66, y, 1], [r * 0.88, y + 0.3, 1], [r, y + 1.9], [r * 0.9, y + 3.3, 1], [r * 0.8, y + 3.5, 1], [r * 0.84, y + 4.5], [r * 0.72, y + 5.4, 1]];
const PROFILE = {
  pawn: [...FOOT, [8.6, 18], [6, 25], [5.3, 32, 1], ...collar(9.6, 32), [5.2, 38.2, 1], [8.6, 41.4], [9.7, 46.2], [8.5, 51], [4.8, 54.6], [0, 55.6]],
  bishop: [...FOOT, [8.8, 19], [6, 31], [5.4, 46, 1], ...collar(10, 46), [5.6, 52, 1], [6.6, 53, 1], [9.2, 58], [9.4, 63], [7, 71], [2.4, 77.6, 1], [2.2, 78.2, 1], [3.3, 80], [2.6, 82.4], [0, 83.2]],
  rook: [...FOOT, [10.6, 18], [8.6, 27], [8.2, 38, 1], [9.4, 38.6, 1], [10, 39.6], [9.4, 40.6, 1], [9, 41, 1], [11.8, 44.6], [12.2, 47, 1], [12.2, 50, 1], [8.6, 50, 1], [8.6, 47, 1], [0, 47]],
  king: [...FOOT, [9.6, 19], [6.6, 35], [6, 54, 1], ...collar(11.6, 54), [6.6, 60, 1], [8.4, 60.6, 1], [9.2, 61.6], [8.2, 62.6, 1], [7, 63, 1], [7.6, 70], [10.6, 80.6, 1], [11.2, 81.2, 1], [11.2, 82.4, 1], [10.2, 83, 1], [8, 86], [3.4, 88.2, 1], [2.6, 88.6, 1], [2.6, 90, 1], [0, 90]],
};

function battlements(mat) {
  const g = new THREE.Group(), n = 6, half = (Math.PI / n) * 0.72;
  const s = new THREE.Shape(); s.absarc(0, 0, 12, -half, half, false); s.absarc(0, 0, 8.8, half, -half, true); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelOffset: -0.2, bevelSegments: 3, curveSegments: 14 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, 49.6, 0);
  for (let i = 0; i < n; i++) { const m = geo.clone(); m.rotateY((i * 2 * Math.PI) / n); g.add(new THREE.Mesh(m, mat)); }
  return g;
}
function cross(mat) {
  const s = new THREE.Shape(), arm = [[-1.1, 1.1], [-2.5, 5], [2.5, 5], [1.1, 1.1]];
  [0, 1, 2, 3].forEach(q => arm.forEach(([x, y], i) => {
    for (let k = 0; k < q; k++) [x, y] = [y, -x];
    if (!q && !i) s.moveTo(x, y); else s.lineTo(x, y);
  }));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.6, bevelOffset: -0.2, bevelSegments: 4 });
  geo.translate(0, 0, -0.9); geo.scale(1.08, 1.08, 1.08); geo.translate(0, 94.6, 0);
  return new THREE.Mesh(geo, mat);
}

/* ---- the knight: the logo's horse (assets/logo.png), traced in its pixels ---- */
const HORSE = '108,50 111,64 101,72 68,110 66,115 66,119 66,124 68,127 75,132 78,133 83,133 88,131 96,123 104,120 108,118 126,119 132,117 139,112 144,108 147,102 149,94 150,95 151,98 151,108 148,115 142,121 117,134 106,142 98,150 88,164 82,178 172,178 172,166 182,144 185,128 185,116 184,107 178,90 172,79 162,68 150,60 141,56 136,50 130,45 124,43 124,60 115,52';
const EYE = '115,81 113,87 110,90 100,95 98,95 100,90 102,86 114,81';
const K = 0.4;                            // millimetres per logo pixel
const SLIT = [8.4, 27.6, 9, 33.6];        // the narrow gap behind the jaw becomes a groove, from x, y to x, y (mm)
function outline(text) {                  // rounds the traced points, keeps the real corners
  const p = text.split(' ').map(t => { const [x, y] = t.split(',').map(Number); return new THREE.Vector2((x - 127) * K, (178 - y) * K); });
  const n = p.length, sharp = i => { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n]; return b.clone().sub(a).normalize().dot(c.clone().sub(b).normalize()) < 0.55; };
  const out = [], from = p.findIndex((_, i) => sharp(i));
  let run = [p[from]];
  for (let j = 1; j <= n; j++) {
    const i = (from + j) % n; run.push(p[i]);
    if (sharp(i) || j === n) { out.push(...(run.length > 2 ? new THREE.SplineCurve(run).getPoints(run.length * 4) : run).slice(0, -1)); run = [p[i]]; }
  }
  return out;
}
/** Signed distance to a closed outline: positive inside. */
function distance(pts, x, y) {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[j], b = pts[i], ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y;
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    if ((a.y > y) !== (b.y > y) && x < (ex * (y - a.y)) / ey + a.x) inside = !inside;
  }
  return Math.sqrt(d) * (inside ? 1 : -1);
}
/** Swells the flat outline into a carved head: thin at the edge, full in the middle, slimmer towards the ears. */
let horse = null;
function horseGeometry() {
  if (horse) return horse;
  const pts = outline(HORSE), eye = outline(EYE), STEP = 0.5, X0 = -26, Y0 = -1, W = 105, H = 114, ROUND = 9;
  const raw = new Float32Array(W * H), at = (f, i, j) => f[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i * STEP, y = Y0 + j * STEP, t = Math.min(1, Math.max(0, (y - SLIT[1]) / (SLIT[3] - SLIT[1]))), dx = x - SLIT[0] - (SLIT[2] - SLIT[0]) * t, dy = y - SLIT[1] - (SLIT[3] - SLIT[1]) * t;
    raw[j * W + i] = Math.max(distance(pts, x, y), 1.5 - Math.hypot(dx, dy));
  }
  let soft = raw;                         // blurred inside, so the middle has no crease; exact at the edge
  for (let k = 0; k < 7; k++) {
    const next = soft.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const r = at(raw, i, j), w = Math.min(1, Math.max(0, (r - 0.6) / 2.2));
      if (w) next[j * W + i] = at(soft, i, j) * (1 - w) + w * (at(soft, i, j) * 2 + at(soft, i - 1, j) + at(soft, i + 1, j) + at(soft, i, j - 1) + at(soft, i, j + 1)) / 6;
    }
    soft = next;
  }
  const height = (d, y) => { const t = Math.min(1, Math.max(0, d / ROUND)); return (10.6 - 4.4 * Math.min(1, Math.max(0, y / 50))) * Math.sqrt(1 - (1 - t) ** 2); };
  const pos = [], nor = [], eyes = [], idx = [], seen = new Map();
  const slope = (i, j) => [(at(soft, i + 1, j) - at(soft, i - 1, j)) / (2 * STEP), (at(soft, i, j + 1) - at(soft, i, j - 1)) / (2 * STEP)];
  function vertex(key, i, j) {            // i, j may lie between grid points (on the outline)
    if (seen.has(key)) return seen.get(key);
    const i0 = Math.floor(i), j0 = Math.floor(j), u = i - i0, v = j - j0, mix = f => (f(i0, j0) * (1 - u) + f(i0 + 1, j0) * u) * (1 - v) + (f(i0, j0 + 1) * (1 - u) + f(i0 + 1, j0 + 1) * u) * v;
    const x = X0 + i * STEP, y = Y0 + j * STEP, d = Math.max(0, mix((a, b) => at(soft, a, b)));
    const gx = mix((a, b) => slope(a, b)[0]), gy = mix((a, b) => slope(a, b)[1]);
    const e = distance(eye, x, y), sink = 0.7 * Math.min(1, Math.max(0, (e + 0.5) / 1)), z = height(d, y) - sink;
    const full = 10.6 - 4.4 * Math.min(1, Math.max(0, y / 50)), t = Math.min(1, d / ROUND), steep = (full / ROUND) * (1 - t) / Math.sqrt(Math.max(0.0004, 1 - (1 - t) ** 2));
    const n = new THREE.Vector3(-gx * steep, -gy * steep, 1).normalize(), k = pos.length / 3;
    pos.push(x, y, Math.max(0, z), x, y, -Math.max(0, z)); nor.push(n.x, n.y, n.z, n.x, n.y, -n.z); eyes.push(e, e);
    seen.set(key, k); return k;
  }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], poly = [];
    c.forEach(([a, b], q) => {
      const [a2, b2] = c[(q + 1) % 4], d = at(raw, a, b), d2 = at(raw, a2, b2);
      if (d > 0) poly.push(vertex(`${a},${b}`, a, b));
      if (d > 0 !== d2 > 0) { const t = d / (d - d2), key = [`${a},${b}`, `${a2},${b2}`].sort().join('|'); poly.push(vertex(key, a + (a2 - a) * t, b + (b2 - b) * t)); }
    });
    for (let q = 1; q < poly.length - 1; q++) idx.push(poly[0], poly[q], poly[q + 1], poly[0] + 1, poly[q + 1] + 1, poly[q] + 1);
  }
  horse = new THREE.BufferGeometry();
  horse.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  horse.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  horse.setAttribute('eye', new THREE.Float32BufferAttribute(eyes, 1));
  horse.setIndex(idx);
  return horse;
}
function knight(color) {
  const g = new THREE.Group(), plain = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.55 });
  const carved = plain.clone();
  carved.onBeforeCompile = s => {         // the eye is cut in and darker
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float eye; varying float vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = eye;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEye;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.02, 0.01), smoothstep(-0.12, 0.12, vEye));');
  };
  const head = new THREE.Mesh(horseGeometry(), carved); head.position.y = 13;
  g.add(turned([...FOOT, [13.4, 14.4], [14, 15.6], [13, 17, 1], [0, 17]], plain), head);
  return g;
}

/* ---- wood: rings around the heart of the tree, fibres along the piece, pores ---- */
const WOOD = {
  light: { early: 0xcfa272, late: 0x935f34, pore: 0x623c1c, rough: 0.42 },
  dark: { early: 0x575350, late: 0x242221, pore: 0x0d0c0c, rough: 0.36 },
};
let seed = 0;
function wood(kind, slit) {
  const w = WOOD[kind], m = new THREE.MeshPhysicalMaterial({ roughness: w.rough, clearcoat: 0.45, clearcoatRoughness: 0.28, envMapIntensity: 0.6 }), n = ++seed;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { early: { value: new THREE.Color(w.early) }, late: { value: new THREE.Color(w.late) }, pore: { value: new THREE.Color(w.pore) },
      shiftBy: { value: new THREE.Vector3(n * 37.1, n * 91.7, n * 17.3) }, heart: { value: new THREE.Vector2(15 + (n % 3) * 6, -9 - (n % 2) * 8) }, slit: { value: slit ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWood;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWood = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWood; uniform vec3 early, late, pore, shiftBy; uniform vec2 heart; uniform float slit;
      float rnd(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(rnd(i), rnd(i + vec3(1,0,0)), f.x), mix(rnd(i + vec3(0,1,0)), rnd(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(rnd(i + vec3(0,0,1)), rnd(i + vec3(1,0,1)), f.x), mix(rnd(i + vec3(0,1,1)), rnd(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float grain; `)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vWood + shiftBy;
        float r = length(vWood.xz - heart + vWood.y * vec2(0.09, -0.05)) + 5.0 * noise3(q * vec3(0.06, 0.018, 0.06)) + 0.9 * noise3(q * vec3(0.3, 0.05, 0.3));
        float s = fract(r / 3.1), ring = smoothstep(0.1, 0.82, s) * (1.0 - smoothstep(0.88, 1.0, s));
        float fibre = noise3(q * vec3(1.5, 0.05, 1.5)), tone = noise3(q * vec3(0.05, 0.02, 0.05));
        float dots = smoothstep(0.7, 0.88, noise3(q * vec3(1.9, 0.14, 1.9))) * (0.35 + 0.65 * ring);
        grain = clamp(ring * 0.62 + fibre * 0.34 + (tone - 0.5) * 0.4, 0.0, 1.0);
        diffuseColor.rgb = mix(mix(early, late, grain), pore, dots * 0.6);
        float cut = abs(vWood.y - 65.0 - vWood.x * 0.9);   // the bishop's slit
        diffuseColor.rgb *= 1.0 - slit * 0.85 * (1.0 - smoothstep(0.7, 1.1, cut)) * step(1.5, vWood.x); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor += (grain - 0.4) * 0.22;');
  };
  return m;
}

/** kind: pawn, bishop, rook or king with wood 'light' or 'dark'; knight with a plain colour. Stands on y = 0. */
export function buildPiece(kind, look) {
  let g;
  if (kind === 'knight') g = knight(look);
  else {
    const mat = wood(look, kind === 'bishop');
    g = new THREE.Group(); g.add(turned(PROFILE[kind], mat));
    if (kind === 'king') g.add(cross(mat));
    if (kind === 'rook') g.add(battlements(mat));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
