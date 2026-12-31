// The phone, built in code. Real proportions in millimetres: 71.5 wide, 147.6 tall, 8.25 deep.
// The screen crossfades between two pictures. Adapted from the phone on the HAVOC website.
import * as THREE from 'three';
import { mergeVertices } from '../vendor/three/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';

const DISPLAY_W = 65.6, DISPLAY_ASPECT = 844 / 390;

export const SIZE = Object.freeze({
  w: 71.5, h: 147.6, d: 8.25, r: 11.6,
  bevelT: 1.9, bevelS: 1.2,   // how the band rounds, front to back and inward
  lip: 1.25,                  // glass inset from the outline
  dispW: DISPLAY_W, dispH: DISPLAY_W * DISPLAY_ASPECT,
});

const CORNER = 0.68;    // >0.5523 makes the corners slightly squarer than a circle, like the real one

export function squircleShape(w, h, r, c = CORNER) {
  const s = new THREE.Shape();
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, k = r * c;
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.bezierCurveTo(x1 - r + k, y0, x1, y0 + r - k, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.bezierCurveTo(x1, y1 - r + k, x1 - r + k, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.bezierCurveTo(x0 + r - k, y1, x0, y1 - r + k, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.bezierCurveTo(x0, y0 + r - k, x0 + r - k, y0, x0 + r, y0);
  return s;
}

/** A flat shape whose UVs run 0..1 over its own bounds (ShapeGeometry uses raw positions). */
function flatShape(w, h, r, segments = 48, c = CORNER) {
  const geo = new THREE.ShapeGeometry(squircleShape(w, h, r, c), segments);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function smooth(geo) {
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const merged = mergeVertices(geo, 1e-4);
  merged.computeVertexNormals();
  return merged;
}

function bodyGeometry() {
  const { w, h, d, r, bevelT, bevelS } = SIZE;
  const shape = squircleShape(w - 2 * bevelS, h - 2 * bevelS, r - bevelS);
  const depth = d - 2 * bevelT;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevelT, bevelSize: bevelS, bevelSegments: 10, curveSegments: 40,
  });
  geo.translate(0, 0, -depth / 2);
  return smooth(geo);
}

function materials() {
  return {
    titanium: new THREE.MeshPhysicalMaterial({ color: 0xd9cbb6, metalness: 1, roughness: 0.27, envMapIntensity: 1.15 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x050404, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.5 }),
    island: new THREE.MeshBasicMaterial({ color: 0x060505 }),
    back: new THREE.MeshPhysicalMaterial({ color: 0xb3501c, roughness: 0.5, clearcoat: 0.3 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x8d8172, roughness: 0.7, metalness: 0.2 }),
    port: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 }),
  };
}

const SCREEN_VERTEX = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SCREEN_FRAGMENT = `
  uniform sampler2D mapA, mapB;
  uniform float mixv;    // 0 shows A, 1 shows B
  uniform float shift;   // moves the reflection as the phone turns
  varying vec2 vUv;
  void main() {
    float m = smoothstep(0.0, 1.0, mixv);
    // the next screen pushes in from the right, like a page in the app
    vec2 a = vec2(vUv.x + m * 0.3, vUv.y), b = vec2(vUv.x - (1.0 - m), vUv.y);
    vec3 c = b.x >= 0.0 && mixv > 0.0 ? texture2D(mapB, b).rgb : texture2D(mapA, a).rgb * (1.0 - 0.25 * m);
    float d = (vUv.x * 0.55 + vUv.y) - (1.12 + shift);
    float band = smoothstep(0.0, 0.012, d) * (1.0 - smoothstep(0.2, 0.62, d));
    c = mix(c, vec3(1.0), band * 0.1);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

function addSideParts(group, m) {
  const { w, h, d } = SIZE;
  const button = (len, x, yTop) => {
    const geo = new RoundedBoxGeometry(1.3, len, 3.1, 3, 0.55);
    const mesh = new THREE.Mesh(geo, m.titanium);
    mesh.position.set(x, h / 2 - yTop - len / 2, 0);
    group.add(mesh);
  };
  const left = -w / 2 - 0.05, right = w / 2 + 0.05;
  button(7.2, left, 24);     // action button
  button(11.5, left, 36);    // volume up
  button(11.5, left, 50.5);  // volume down
  button(17, right, 38);     // side button

  const flat = d - 2 * SIZE.bevelT + 0.6;
  const seamSide = new THREE.BoxGeometry(0.14, 0.9, flat);
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    const seam = new THREE.Mesh(seamSide, m.seam);
    seam.position.set(sx * (w / 2 + 0.02), sy * (h / 2 - 16.5), 0);
    group.add(seam);
  });
  const seamEnd = new THREE.BoxGeometry(0.9, 0.14, flat);
  [-1, 1].forEach((sx) => {
    const seam = new THREE.Mesh(seamEnd, m.seam);
    seam.position.set(sx * 15, -h / 2 - 0.02, 0);
    group.add(seam);
  });
  const port = new THREE.Mesh(new RoundedBoxGeometry(9, 0.3, 3.2, 2, 0.14), m.port);
  port.position.set(0, -h / 2 + 0.05, 0);
  group.add(port);
}

/** The whole phone, standing with its lower edge at y = 0 and facing +z. */
export function buildPhone() {
  const { w, h, d, lip, r, dispW, dispH } = SIZE;
  const m = materials(), group = new THREE.Group();
  const body = new THREE.Mesh(bodyGeometry(), m.titanium);
  body.castShadow = true;
  const glass = new THREE.Mesh(flatShape(w - 2 * lip, h - 2 * lip, r - lip, 48), m.glass);
  glass.position.z = d / 2 + 0.03;
  const back = new THREE.Mesh(flatShape(w - 2 * lip, h - 2 * lip, r - lip, 40), m.back);
  back.rotation.y = Math.PI; back.position.z = -d / 2 - 0.03;
  const screenMaterial = new THREE.ShaderMaterial({
    uniforms: { mapA: { value: null }, mapB: { value: null }, mixv: { value: 0 }, shift: { value: 0 } },
    vertexShader: SCREEN_VERTEX, fragmentShader: SCREEN_FRAGMENT, toneMapped: false,
  });
  const screen = new THREE.Mesh(flatShape(dispW, dispH, r - lip - (w - 2 * lip - dispW) / 2 - 0.25, 64), screenMaterial);
  screen.position.z = d / 2 + 0.12;
  const iw = 18, ih = 5.2;
  const island = new THREE.Mesh(flatShape(iw, ih, ih / 2, 24, 0.5523), m.island);
  island.position.set(0, dispH / 2 - 2.1 - ih / 2, d / 2 + 0.2);
  group.add(body, glass, back, screen, island);
  addSideParts(group, m);
  group.position.y = h / 2;
  const holder = new THREE.Group();
  holder.add(group);
  return { phone: holder, screenMaterial };
}
