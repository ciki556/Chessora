// Chess pieces for the page, made in code: turned on a lathe like real ones, with wood grain that runs through the
// whole piece. The queen and the knight are only used by the app's checkmate films (../../js/mate3d/): the only knight on the
// page is the one who shows visitors around (guide.js).
import * as THREE from 'three';
import { mergeVertices } from '../vendor/three/BufferGeometryUtils.js';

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
  queen: [...FOOT, [9.4, 19], [6.4, 34], [5.7, 50, 1], ...collar(11, 50), [6.2, 56, 1], [7.8, 56.6, 1], [8.5, 57.5], [7.6, 58.4, 1], [6.2, 59, 1], [6.8, 66], [9.2, 74], [11.6, 78.6, 1], [11, 79.6, 1], [9, 78.4, 1], [7.4, 80.6], [3.4, 83.4, 1], [2.6, 83.8, 1], [3.6, 86], [2.8, 88.6], [0, 89.6]],
  knight: [...FOOT, [12.6, 14.6], [11.4, 16.4, 1], [0, 16.4]],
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
function coronet(mat) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const a = (i * 2 * Math.PI) / 9, b = new THREE.SphereGeometry(1.75, 16, 12); b.translate(Math.cos(a) * 11, 80, Math.sin(a) * 11); g.add(new THREE.Mesh(b, mat)); }
  return g;
}
/** The horse, looking towards +x: a thick outline, narrow at the nose and wide at the chest. */
function horse(mat) {
  const back = [[-10, 14], [-13.5, 26], [-14, 40], [-10.5, 55], [-4, 66], [-1.5, 71]], face = [[4.5, 70.5], [9.5, 65.5], [15, 57], [21, 49.5], [22.6, 45.4], [20.4, 41.6], [16, 41.2], [10.5, 43.6], [5, 42], [3.6, 37], [7, 29], [10.6, 21], [11, 14]];
  const s = new THREE.Shape(), run = l => s.splineThru(l.map(([x, y]) => new THREE.Vector2(x, y)));
  s.moveTo(...back[0]); run(back.slice(1)); s.lineTo(1, 79.5); s.lineTo(...face[0]); run(face.slice(1)); s.closePath();
  let geo = new THREE.ExtrudeGeometry(s, { depth: 7, steps: 2, curveSegments: 40, bevelEnabled: true, bevelThickness: 4, bevelSize: 2.6, bevelOffset: -1.6, bevelSegments: 7 });
  geo.translate(0, 0, -3.5); geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo = mergeVertices(geo, 0.01);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getY(i) - 14) / 56)), nose = Math.max(0, p.getX(i) - 8) / 14; p.setZ(i, p.getZ(i) * (1.35 - 0.6 * k) * (1 - 0.28 * nose)); }
  geo.computeVertexNormals();
  const g = new THREE.Group(), eye = new THREE.SphereGeometry(1.5, 12, 10), eyes = [1, -1].map(z => { const e = eye.clone(); e.translate(8.4, 59.5, z * 5); return new THREE.Mesh(e, mat); });
  g.add(new THREE.Mesh(geo, mat), ...eyes);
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

/** kind: pawn, knight, bishop, rook, queen or king with wood 'light' or 'dark'. Stands on y = 0. */
export function buildPiece(kind, look) {
  const mat = wood(look, kind === 'bishop'), g = new THREE.Group();
  g.add(turned(PROFILE[kind], mat));
  if (kind === 'king') g.add(cross(mat));
  if (kind === 'rook') g.add(battlements(mat));
  if (kind === 'queen') g.add(coronet(mat));
  if (kind === 'knight') g.add(horse(mat));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
