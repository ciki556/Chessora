// Chess pieces for the hero, turned on a lathe in code. The knight is a carved outline on a turned base, like the logo.
import * as THREE from 'three';

const V = pts => {                       // a smooth profile: [radius, height] points; a third value keeps a sharp edge
  const out = []; let run = [];
  const flush = () => { if (run.length > 2) out.push(...new THREE.SplineCurve(run).getPoints(run.length * 7)); else out.push(...run); };
  for (const [r, y, sharp] of pts) { const p = new THREE.Vector2(Math.max(r, 0.001), y); run.push(p); if (sharp) { flush(); run = [p]; } }
  flush();
  return out;
};
const FOOT = [[0, 0, 1], [16, 0, 1], [17, 2], [16.6, 5, 1], [14.6, 6.2, 1], [15, 8.4], [12.6, 11, 1]];
const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(V(pts), 72), mat);

const PROFILE = {
  pawn: [...FOOT, [9, 14], [6.4, 22], [5.6, 31, 1], [9.4, 32.4], [9.2, 34.6, 1], [5.6, 35.6, 1], [8.8, 39], [10, 44], [8.6, 49.4], [4.8, 53], [0, 54]],
  bishop: [...FOOT, [9, 15], [6.4, 27], [5.6, 44, 1], [10, 45.6], [9.8, 48, 1], [6.4, 49, 1], [6.2, 51.6, 1], [9.4, 56], [10, 62], [7.6, 70], [3, 77, 1], [3.4, 79], [2.6, 81.6], [0, 82.4]],
  rook: [...FOOT, [10.4, 15], [8.6, 26], [8, 40, 1], [11.6, 43, 1], [12, 45], [12, 54, 1], [9, 54, 1], [9, 50, 1], [0, 50]],
  king: [...FOOT, [10, 17], [7, 33], [6.4, 55, 1], [11.6, 57], [11.2, 60, 1], [7.4, 61, 1], [7.2, 64, 1], [8.6, 72], [11.6, 83, 1], [10.6, 85.6], [4, 88.4], [0, 89]],
};

// the horse of the app's logo (assets/logo.png), traced in its pixels
const HORSE = '108,50 111,64 101,72 68,110 66,115 66,119 66,124 68,127 75,132 78,133 83,133 88,131 96,123 104,120 108,118 126,119 132,117 139,112 144,108 147,102 149,94 150,95 151,98 151,108 148,115 142,121 117,134 106,142 98,150 88,164 82,178 172,178 172,166 182,144 185,128 185,116 184,107 178,90 172,79 162,68 150,60 141,56 136,50 130,45 124,43 124,60 115,52';
const EYE = '115,81 113,87 110,90 100,95 98,95 100,90 102,86 114,81';
function outline(text, k) {               // rounds the traced points, keeps the real corners
  const p = text.split(' ').map(t => { const [x, y] = t.split(',').map(Number); return new THREE.Vector2((x - 127) * k, (178 - y) * k); });
  const n = p.length, sharp = i => { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n]; return b.clone().sub(a).normalize().dot(c.clone().sub(b).normalize()) < 0.55; };
  const out = [], from = p.findIndex((_, i) => sharp(i));
  let run = [p[from]];
  for (let j = 1; j <= n; j++) {
    const i = (from + j) % n; run.push(p[i]);
    if (sharp(i) || j === n) { out.push(...(run.length > 2 ? new THREE.SplineCurve(run).getPoints(run.length * 5) : run).slice(0, -1)); run = [p[i]]; }
  }
  return new THREE.Shape(out);
}
function knight(mat) {
  const g = new THREE.Group(), k = 0.4;
  const geo = new THREE.ExtrudeGeometry(outline(HORSE, k), { depth: 8, bevelEnabled: true, bevelThickness: 3.6, bevelSize: 1.7, bevelOffset: -1.5, bevelSegments: 8 });
  geo.translate(0, 0, -4);
  const head = new THREE.Mesh(geo, mat); head.position.y = 11.5;
  const eye = new THREE.ShapeGeometry(outline(EYE, k)), dark = new THREE.MeshStandardMaterial({ color: 0x5a2a10, roughness: 0.6, side: THREE.DoubleSide });
  for (const z of [7.7, -7.7]) { const e = new THREE.Mesh(eye, dark); e.position.set(0, 11.5, z); g.add(e); }
  g.add(lathe([...FOOT, [13.6, 12.6, 1], [0, 12.6]], mat), head);
  return g;
}

function cross(mat) {
  const g = new THREE.Group();
  for (const [w, h, y] of [[2.8, 12, 94], [8.4, 2.8, 95.4]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.8), mat); m.position.y = y; g.add(m); }
  return g;
}

const wood = color => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.55 });
const MAT = { ivory: wood(0xf6e6cb), orange: wood(0x9a3a10), dark: wood(0x47291a) };

/** kind: pawn, knight, bishop, rook or king; colour: ivory, orange or dark. Stands on y = 0. */
export function buildPiece(kind, colour) {
  const mat = MAT[colour], g = kind === 'knight' ? knight(mat) : new THREE.Group();
  if (kind !== 'knight') g.add(lathe(PROFILE[kind], mat));
  if (kind === 'king') g.add(cross(mat));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
