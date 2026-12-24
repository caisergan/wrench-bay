// The photo studio for the menu pictures (shots.js): renders each recipe from the game's own models on a transparent
// ground and either shows them (open this page) or posts them to bake.mjs (?to=<port>). Never part of the game build.
import * as THREE from 'three';
import * as cars from '../../models/cars.js';
import * as people from '../../models/characters.js';
import * as props from '../../models/props.js';
import * as vehicles from '../../models/vehicles.js';
import * as home from '../../models/buildings-home.js';
import * as main from '../../models/buildings-main.js';
import { SHOTS } from './shots.js';

// models/index.js would start the whole engine, so the factory files come in one by one
const M = { ...cars, ...people, ...props, ...vehicles, ...home, ...main };
const SCALE = 2;      // file pixels per CSS pixel
const SUPER = 2;      // rendered larger by this much, then scaled down: clean edges
const NAVY = 0x1f3340;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;      // as in the game (core/engine.js), so colours match
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0xc4b49a, 1.3));
const sun = new THREE.DirectionalLight(0xfff1dd, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
scene.add(sun, sun.target);

// The ground only receives: a soft dark patch where the thing touches it, and the sun's shadow on top.
const patchTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 10; i++) { const t = i / 10; r.addColorStop(t, `rgba(31,51,64,${(0.62 * (1 - t * t) ** 2).toFixed(3)})`); }
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const flat = (mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
const patch = flat(new THREE.MeshBasicMaterial({ map: patchTex, transparent: true, depthWrite: false, toneMapped: false }));
const ground = flat(new THREE.ShadowMaterial({ color: NAVY, opacity: 0.2, depthWrite: false }));
ground.receiveShadow = true;
patch.renderOrder = -2; ground.renderOrder = -1;

const _v = new THREE.Vector3();
/** Screen rectangle (NDC) of everything visible, from the real vertices. */
function screenBox(obj, cam, above = -Infinity) {
  const b = new THREE.Box2();
  obj.traverseVisible((o) => {
    const p = o.isMesh && o.geometry.attributes.position;
    if (!p) return;
    const idx = o.geometry.index, dr = o.geometry.drawRange, n = Math.min(idx ? idx.count : p.count, dr.start + dr.count);
    for (let i = dr.start; i < n; i++) { 
      const k = idx ? idx.getX(i) : i;
      if (o.isSkinnedMesh) o.getVertexPosition(k, _v); else _v.fromBufferAttribute(p, k);       // people: where the bones put it
      _v.applyMatrix4(o.matrixWorld);
      if (_v.y >= above) b.expandByPoint(_v.project(cam));
    }
  });
  return b;
}

function shoot(s) {
  const { size: [w, h], yaw = 32, pitch = 24, fov = 16, pad = 0.05, shadow = true, above } = s;
  const obj = s.build(M);
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), mid = box.getCenter(new THREE.Vector3()), dim = box.getSize(new THREE.Vector3());
  const R = dim.length() / 2, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;

  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200), D = R / Math.sin(fov * Math.PI / 360) * 1.1;
  cam.position.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(D).add(mid);
  cam.lookAt(mid);
  cam.updateMatrixWorld(true); cam.updateProjectionMatrix();

  // light from the upper left of the picture, whatever the camera angle is
  sun.position.set(Math.sin(y - 0.95) * 9, 13, Math.cos(y - 0.95) * 9).add(mid);
  sun.target.position.copy(mid);
  Object.assign(sun.shadow.camera, { left: -R * 1.6, right: R * 1.6, top: R * 1.6, bottom: -R * 1.6, near: 0.5, far: 40 });
  sun.shadow.camera.updateProjectionMatrix();
  patch.visible = ground.visible = shadow;
  patch.position.set(mid.x, box.min.y + 0.002, mid.z); patch.scale.set(dim.x * 1.5, dim.z * 1.3, 1);
  ground.position.set(mid.x, box.min.y + 0.001, mid.z); ground.scale.setScalar(R * 8);

  // crop: move the thing's own rectangle into the frame, a little room below for the shadow
  // (a portrait stands on the lower edge instead)
  const b = screenBox(obj, cam, above), bw = b.max.x - b.min.x, bh = b.max.y - b.min.y;
  const k = Math.min((2 - pad * 4) / bw, (2 - pad * (above ? 2 : 5)) / bh);
  const crop = new THREE.Matrix4().set(
    k, 0, 0, -k * (b.min.x + b.max.x) / 2,
    0, k, 0, above ? -1 - k * b.min.y : -k * (b.min.y + b.max.y) / 2 + pad * 0.6,
    0, 0, 1, 0, 0, 0, 0, 1);
  cam.projectionMatrix.premultiply(crop);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  const W = w * SCALE, H = h * SCALE;
  renderer.setSize(W * SUPER, H * SUPER, false);
  renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(renderer.domElement, 0, 0, W, H);
  scene.remove(obj);
  return c;
}

const q = new URLSearchParams(location.search), only = q.get('only')?.split(','), to = q.get('to');
const out = document.getElementById('out'), say = document.getElementById('say');
let n = 0;
const waiting = [];
for (const s of SHOTS) {
  if (only ? !only.includes(s.id) && !only.includes('all') : s.wait) { if (s.wait && !only) waiting.push(`${s.id} (${s.wait})`); continue; }
  let c;
  const t0 = performance.now();
  try { c = shoot(s); } catch (e) { say.textContent += `${s.id}: ${e.message}  `; console.error(s.id, e); continue; }
  const ms = Math.round(performance.now() - t0);
  for (const navy of [false, true]) {
    const f = document.createElement('figure'), i = new Image(s.size[0], s.size[1]);
    f.className = navy ? 'navy' : ''; i.src = c.toDataURL(); f.append(i, navy ? `${ms} ms` : s.id); out.append(f);
  }
  if (to) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await fetch(`http://127.0.0.1:${to}/${s.id}.png`, { method: 'POST', body: blob });
  }
  n++;
}
if (to) await fetch(`http://127.0.0.1:${to}/done`, { method: 'POST' });
say.textContent += `${n} pictures${to ? ' saved' : ''}${waiting.length ? `. Left out, old model: ${waiting.join(', ')}` : ''}`;
document.title = 'done';
