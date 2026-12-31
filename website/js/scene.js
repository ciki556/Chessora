// The hero: the phone stands on a chessboard among the pieces. The shadows are real: four lamps close to
// each other act as one wide light, so a shadow is sharp where a thing stands and softer further away.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { buildPhone, SIZE } from './phone.js';
import { buildPiece } from './pieces.js';

const DEG = Math.PI / 180, FOV = 24, ELEVATION = 10.5 * DEG, SQUARE = 58;
const BASE_YAW = -15 * DEG, SWAY = 3.5 * DEG, CHANGE = 620, ENTER = 900;
const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), clamp = t => Math.min(1, Math.max(0, t));

// which piece stands where, in squares from the phone (x to the right, z towards you), and how it is turned
const PIECES = [
  ['king', 'orange', 0.98, -1.05, 0.6, 0.92], ['knight', 'ivory', -1.12, 0.32, 0.3, 0.92], ['pawn', 'orange', 1.5, 0.9, 0, 0.82],
  ['pawn', 'ivory', 2.42, -0.1, 0, 0.82], ['rook', 'dark', -2.45, 1.02, 0, 0.8],
];
const NARROW = [
  ['king', 'orange', 0.92, -1.1, 0.6, 0.95], ['knight', 'ivory', -0.95, 0.5, 0.3, 0.8], ['pawn', 'orange', 0.98, 0.6, 0, 0.8], ['bishop', 'ivory', -1.05, -1.2, 0, 0.95],
];

function boardTexture() {
  const n = 14, px = 128, c = document.createElement('canvas'); c.width = c.height = n * px;
  const x = c.getContext('2d');
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? '#c4966f' : '#f0dcba'; x.fillRect(i * px, j * px, px, px); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return [t, n * SQUARE];
}

export async function createScene({ canvas, slot, hero, calm, src, first, rest, onLost }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  pm.dispose();

  // ---- light: exact board colours in the sun, 42% of them in full shadow
  scene.add(new THREE.AmbientLight(0xffeee2, Math.PI * 0.44));
  const sun = new THREE.Vector3(-0.66, 0.86, -0.5).normalize(), side = new THREE.Vector3(-0.6, 0, 0.8);
  for (let i = 0; i < 4; i++) {
    const l = new THREE.DirectionalLight(0xffffff, (Math.PI * 0.55) / 4 / sun.y);
    const spread = (i - 1.5) * 0.045;
    l.position.copy(sun).addScaledVector(side, spread); l.position.y += (i % 2 ? 1 : -1) * 0.03; l.position.multiplyScalar(420);
    l.target.position.set(20, 20, -20);
    l.castShadow = true;
    l.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
    const s = l.shadow.camera; s.left = -250; s.right = 250; s.top = 200; s.bottom = -200; s.near = 80; s.far = 900;
    l.shadow.radius = 5; l.shadow.normalBias = 0.5; l.shadow.bias = -0.0004;
    scene.add(l, l.target);
  }

  // ---- the board: fades into the page with distance
  const [map, size] = boardTexture();
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floorMat = new THREE.MeshLambertMaterial({ map, transparent: true, toneMapped: false });
  const fade = { value: new THREE.Vector2(20, 150) };
  floorMat.onBeforeCompile = s => {
    s.uniforms.fade = fade;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor; uniform vec2 fade;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - smoothstep(fade.x, fade.y, vFloor.y);\n#include <opaque_fragment>');
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const world = new THREE.Group();
  world.add(floor);
  scene.add(world);

  const { phone, screenMaterial } = buildPhone();
  phone.rotation.order = 'YXZ';
  scene.add(phone);
  let men = null, narrow = null;
  function setMen(small) {
    if (narrow === small) return;
    narrow = small; if (men) world.remove(men);
    men = new THREE.Group();
    for (const [kind, colour, x, z, turn, scale] of small ? NARROW : PIECES) {
      const p = buildPiece(kind, colour); p.position.set(x * SQUARE, 0, z * SQUARE); p.rotation.y = turn; p.scale.setScalar(scale); men.add(p);
    }
    world.add(men);
    fade.value.set(...(small ? [40, 220] : [10, 130]));
  }

  // ---- screens
  const U = screenMaterial.uniforms, loader = new THREE.TextureLoader(), cache = {};
  const tex = r => cache[r.screen] ||= loader.loadAsync(src(r.screen)).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; renderer.initTexture(t); return t; });
  U.mapA.value = U.mapB.value = await tex(first);
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => rest.forEach(r => tex(r).catch(() => {})));

  // ---- camera: the phone fills the slot in the page, the board runs on behind the text
  const camera = new THREE.PerspectiveCamera(FOV, 1, 20, 4000);
  function fit() {
    const box = hero.getBoundingClientRect(), at = slot.getBoundingClientRect();
    if (box.width < 2 || at.height < 2) return;
    setMen(box.width < 760);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    const fill = Math.min(at.height, (at.width * (narrow ? 0.72 : 0.94)) / (SIZE.w / SIZE.h));
    const dist = (SIZE.h * box.height) / fill / 2 / Math.tan((FOV * DEG) / 2);
    camera.position.set(0, SIZE.h / 2 + dist * Math.sin(ELEVATION), dist * Math.cos(ELEVATION));
    camera.lookAt(0, SIZE.h / 2, 0);
    const cx = at.left + at.width / 2 - box.left, cy = at.top + at.height / 2 - box.top;
    camera.setViewOffset(box.width, box.height, box.width / 2 - cx, box.height / 2 - cy, box.width, box.height);
    keepClear(at.left + at.width / 2, at.top + at.height / 2, fill / SIZE.h);
    draw(performance.now());
  }
  // pieces never stand behind words: the king slips behind the phone, the knight gets smaller.
  // The numbers are where they appear in the picture, in millimetres from the middle of the phone.
  function keepClear(cx, cy, scale) {
    const [king, horse] = men.children, list = hero.querySelector('.reel').getBoundingClientRect(), note = hero.querySelector('.copy small');
    if (narrow) return;
    const right = list.top < cy ? (list.left - 14 - cx) / scale : 99;
    king.position.x = (0.98 * SQUARE) - Math.max(0, 60 - right) * 1.2;
    const r = document.createRange(); r.selectNodeContents(note);
    const t = r.getBoundingClientRect(), under = (t.right + 14 - cx) / scale > -90 ? (t.bottom + 10 - cy) / scale : -99;
    horse.scale.setScalar(0.92 * Math.min(1, Math.max(0.45, (80 - under) / 63)));
  }

  // ---- motion
  let running = false, raf = 0, clock = 0, prev = 0, changeAt = -1, enterAt = -1, token = 0, aim = 0, turn = 0, drawn = 0, slow = 0;
  function draw(t) {
    let hop = 0, yaw = BASE_YAW + (calm ? 0 : Math.sin(clock / 2600) * SWAY) + turn, lean = 0;
    if (changeAt >= 0) {
      const p = clamp((t - changeAt) / CHANGE);
      U.mixv.value = ease(p);
      hop = Math.sin(Math.PI * p) * 7;            // a small hop, like a piece being moved
      if (p >= 1) { U.mapA.value = U.mapB.value; U.mixv.value = 0; changeAt = -1; }
    }
    if (enterAt >= 0) {                           // set down on its square
      const p = clamp((t - enterAt) / ENTER), q = 1 - (1 - p) ** 3;
      hop += (1 - q) * 70; yaw -= (1 - q) * 0.55; lean = (1 - q) * -0.12;
      if (p >= 1) enterAt = -1;
    }
    phone.position.y = hop + 0.2; phone.rotation.set(lean, yaw, 0);
    U.shift.value = -(yaw - BASE_YAW) * 1.4;
    renderer.render(scene, camera);
  }
  function frame(t) {
    raf = 0;
    const dt = t - prev; prev = t;
    if (dt < 200) { clock += dt; if (++drawn > 20 && drawn < 90 && dt > 55) slow++; }
    turn += (aim - turn) * 0.06;
    draw(t);
    if (slow > 35) running = false;               // a slow computer: keep the picture, stop the sway
    if (running || changeAt >= 0 || enterAt >= 0) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
  if (!calm) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = (e.clientX / innerWidth - 0.5) * 0.24; }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; cancelAnimationFrame(raf); onLost(); });
  const ro = new ResizeObserver(fit); ro.observe(hero); ro.observe(slot);
  fit();

  return {
    async show(r) {
      const mine = ++token, t = await tex(r);
      if (mine !== token) return;
      if (changeAt >= 0) U.mapA.value = U.mapB.value;
      U.mapB.value = t;
      if (calm) { U.mapA.value = t; draw(performance.now()); return; }
      changeAt = performance.now(); wake();
    },
    run(v) { running = v && !calm && slow <= 35; if (running) wake(); },
    enter() { if (!calm) { enterAt = performance.now(); wake(); } },
  };
}
