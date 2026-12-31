// Renders assets/knight.webp: the hero's knight seen from the front, with its shadow, on a transparent ground.
//   node website/tools/knight.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../..', import.meta.url)), port = 1950;
const server = spawn('node', ['serve.mjs', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  await page.route('**/__k', r => r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/website/vendor/three/three.module.min.js"}}</script>' }));
  await page.goto(`http://localhost:${port}/__k`);
  const out = await page.evaluate(async () => {
    const THREE = await import('three'), { RoomEnvironment } = await import('/website/vendor/three/RoomEnvironment.js'), { buildPiece } = await import('/website/js/pieces.js');
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setSize(1000, 1000); r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; r.toneMapping = THREE.NeutralToneMapping;
    const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.7;
    s.add(new THREE.AmbientLight(0xffeee2, 1.4));
    const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(-160, 230, 60); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.radius = 9; l.shadow.blurSamples = 25; l.shadow.normalBias = 0.5;
    Object.assign(l.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, far: 600 }); s.add(l);
    const k = buildPiece('knight', 0x9a3a10); k.rotation.y = Math.PI - 0.42; s.add(k);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: 0x3a1804, opacity: 0.5 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
    const c = new THREE.PerspectiveCamera(20, 1, 10, 2000); c.position.set(12, 125, 250); c.lookAt(12, 31, 0);
    r.render(s, c);
    return r.domElement.toDataURL('image/webp', 0.9).split(',')[1];
  });
  writeFileSync(new URL('../assets/knight.webp', import.meta.url), Buffer.from(out, 'base64'));
} finally { await browser.close(); server.kill(); }
