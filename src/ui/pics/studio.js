// The photo studio for the menu pictures (shots.js): renders each recipe from the game's own models on a transparent
// ground and either shows them (open this page) or posts them to bake.mjs (?to=<port>). Never part of the game build.
import * as THREE from 'three';
import * as cars from '../../models/cars.js';
import * as people from '../../models/characters.js';
import * as props from '../../models/props.js';
import * as vehicles from '../../models/vehicles.js';
import * as home from '../../models/buildings-home.js';
import * as main from '../../models/buildings-main.js';
import { buildGarage } from '../../models/world/garage.js';
import { createTarp } from '../../models/special/tarp.js';
import { SHOTS } from './shots.js';

// models/index.js would start the whole engine, so the factory files come in one by one
const M = { ...cars, ...people, ...props, ...vehicles, ...home, ...main, buildGarage, createTarp };
const Q = new URLSearchParams(location.search);
const SCALE = +Q.get('scale') || 2;      // file pixels per CSS pixel (?scale=6&only=b-paint: a close look)
const SUPER = 2;      // rendered larger by this much, then scaled down: clean edges
const NAVY = 0x1f3340;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0, 0);
renderer.localClippingEnabled = true;                    // `cut` in shots.js
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;      // as in the game (core/engine.js), so colours match
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene(), stage = new THREE.Group();
scene.add(stage);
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

// The shadow never ends at the edge of the picture: ground and patch fade out before it.
const frame = { value: new THREE.Vector2(1, 1) };
for (const m of [patch.material, ground.material]) m.onBeforeCompile = (sh) => {
  sh.uniforms.frame = frame;
  sh.fragmentShader = 'uniform vec2 frame;\n' + sh.fragmentShader.replace(/}\s*$/, `
    vec2 e = min(gl_FragCoord.xy, frame - gl_FragCoord.xy) / min(frame.x, frame.y);
    gl_FragColor.a *= smoothstep(0.0, 0.12, e.x) * smoothstep(0.0, 0.08, e.y);
  }`);
};

const _t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _m = new THREE.Matrix4();
const shown = (m) => (Array.isArray(m) ? m : [m]).some((x) => x.visible && x.opacity > 0.03);
/** Calls fn(corner in the world) for every triangle one sees, from the real vertices; what `cut` takes away is left out. */
function corners(obj, cut, fn) {
  obj.traverseVisible((o) => {
    const p = o.isMesh && shown(o.material) && o.geometry.attributes.position;
    if (!p) return;
    const idx = o.geometry.index, dr = o.geometry.drawRange, n = Math.min(idx ? idx.count : p.count, dr.start + dr.count);
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      _m.copy(o.matrixWorld);
      if (o.isInstancedMesh) { const im = new THREE.Matrix4(); o.getMatrixAt(q, im); _m.multiply(im); }
      for (let i = dr.start; i + 2 < n; i += 3) {
        for (let j = 0; j < 3; j++) {
          const k = idx ? idx.getX(i + j) : i + j, v = _t[j];
          if (o.isSkinnedMesh) o.getVertexPosition(k, v); else v.fromBufferAttribute(p, k);       // people: where the bones put it
          v.applyMatrix4(_m);
        }
        if (cut) {
          const [x0, x1, z0, z1] = cut;
          if (_t.every((v) => v.x <= x0) || _t.every((v) => v.x >= x1) || _t.every((v) => v.z <= z0) || _t.every((v) => v.z >= z1)) continue;
          for (const v of _t) { v.x = Math.min(x1, Math.max(x0, v.x)); v.z = Math.min(z1, Math.max(z0, v.z)); }
        }
        _t.forEach(fn);
      }
    }
  });
}

/** The same material, cut. A copy: the models share theirs. */
const cutMats = new Map();
function clipped(m, planes) {
  if (Array.isArray(m)) return m.map((x) => clipped(x, planes));
  const key = m.uuid + planes.map((p) => p.constant).join();
  if (!cutMats.has(key)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.clippingPlanes = planes; c.clipShadows = true; cutMats.set(key, c); }
  return cutMats.get(key);
}

/** The cut faces of walls and floors: what one sees of the inside of a body is painted in one flat colour. */
function capsOf(obj, color) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }), g = new THREE.Group();
  obj.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !shown(o.material) || o.material.transparent || o.material.side === THREE.DoubleSide) return;
    const m = new THREE.Mesh(o.geometry, mat); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); g.add(m);
  });
  return g;
}

function shoot(s) {
  const { size: [w, h], yaw = 32, pitch = 24, fov = 16, pad = 0.05, shadow = true, above = -Infinity, cut, cap = 0xd8c8aa, soft = 1 } = s;
  const obj = s.build(M);
  stage.clear(); stage.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  corners(obj, cut, (v) => box.expandByPoint(v));
  const mid = box.getCenter(new THREE.Vector3()), dim = box.getSize(new THREE.Vector3());
  const R = dim.length() / 2, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;

  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200), D = R / Math.sin(fov * Math.PI / 360) * 1.1;
  cam.far = D + R * 4;
  cam.position.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(D).add(mid);
  cam.lookAt(mid);
  cam.updateMatrixWorld(true); cam.updateProjectionMatrix();

  // light from the upper left of the picture, whatever the camera angle is
  const far = Math.max(1, R / 4);
  sun.position.set(Math.sin(y - 0.95) * 9, 13, Math.cos(y - 0.95) * 9).multiplyScalar(far).add(mid);
  sun.target.position.copy(mid);
  Object.assign(sun.shadow.camera, { left: -R * 1.6, right: R * 1.6, top: R * 1.6, bottom: -R * 1.6, near: 0.5, far: 40 * far });
  sun.shadow.camera.updateProjectionMatrix();
  patch.visible = ground.visible = shadow; patch.material.opacity = soft;
  patch.position.set(mid.x, box.min.y + 0.002, mid.z); patch.scale.set(dim.x * 1.5, dim.z * 1.3, 1);
  ground.position.set(mid.x, box.min.y + 0.001, mid.z); ground.scale.setScalar(R * 8);

  // crop: move the thing's own rectangle into the frame, a little room below for the shadow
  // (a portrait stands on the lower edge instead)
  const b = new THREE.Box2(), clip = above > -Infinity;
  corners(obj, cut, (v) => { if (v.y >= above) b.expandByPoint(v.project(cam)); });
  const bw = b.max.x - b.min.x, bh = b.max.y - b.min.y;
  const k = Math.min((2 - pad * 4) / bw, (2 - pad * (clip ? 2 : 5)) / bh);
  const crop = new THREE.Matrix4().set(
    k, 0, 0, -k * (b.min.x + b.max.x) / 2,
    0, k, 0, clip ? -1 - k * b.min.y : -k * (b.min.y + b.max.y) / 2 + pad * 0.6,
    0, 0, 1, 0, 0, 0, 0, 1);
  cam.projectionMatrix.premultiply(crop);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  const W = w * SCALE, H = h * SCALE;
  renderer.setSize(W * SUPER, H * SUPER, false);
  frame.value.set(W * SUPER, H * SUPER);
  const caps = cut && capsOf(obj, cap);
  if (cut) stage.add(caps);
  const plane = (x, z, d) => new THREE.Plane(new THREE.Vector3(x, 0, z), d);
  const planes = cut ? [plane(1, 0, -cut[0]), plane(-1, 0, cut[1]), plane(0, 1, -cut[2]), plane(0, -1, cut[3])] : [];
  obj.traverse((o) => { if (o.isMesh && cut) o.material = clipped(o.material, planes); });
  caps && caps.traverse((o) => { if (o.isMesh) { o.material.clippingPlanes = planes; } });
  renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(renderer.domElement, 0, 0, W, H);
  return c;
}

const only = Q.get('only')?.split(','), to = Q.get('to'), close = SCALE > 2 ? SCALE / 2 : 1;
const out = document.getElementById('out'), say = document.getElementById('say');
let n = 0;
const waiting = [];
for (const s of SHOTS) {
  if (only ? !only.includes(s.id) && !only.includes('all') : s.wait) { if (s.wait && !only) waiting.push(`${s.id} (${s.wait})`); continue; }
  let c;
  const t0 = performance.now();
  // three r187 trips over the very first picture with clipping planes, not over the next: that one is taken again
  try { try { c = shoot(s); } catch (e) { if (!s.cut) throw e; cutMats.clear(); c = shoot(s); } } catch (e) { say.textContent += `${s.id}: ${e.message}  `; console.error(s.id, e.stack); continue; }
  const ms = Math.round(performance.now() - t0);
  for (const navy of [false, true]) {
    const f = document.createElement('figure'), i = new Image(s.size[0] * close, s.size[1] * close);
    if (navy && close > 1) break;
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
