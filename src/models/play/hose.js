// The fuel hose and its nozzle. The hose is a little rope of NODES points under gravity: it hangs, swings, lies on the ground and lets out as much of
// itself as the way needs (the pump has a reel inside), so it never heaps up and never cuts a corner. One mesh whose vertices are rewritten; nothing is made
// per frame, and a hose at rest costs nothing at all.
import * as THREE from 'three';
import { softMat } from '../world/sculpt.js';
import { shape, solid } from '../world/parts.js';
import { TONE, darker, linear, lighter } from '../world/color.js';

const NODES = 15, RINGS = (NODES - 1) * 2 + 1, SIDES = 5, R = 0.036, STEP = 1 / 60, G = 13, RED = 0xdc4b3f, CHROME = 0xd9e0e4;

/** Where the spout ends and which way it looks, in the nozzle's own space (= palm space: -y ahead of the fist, +z the thumb's side, up). */
export const SPOUT = { tip: [0, -0.33, 0.035], reach: 0.215 };
/** Nozzle: black grip in the fist, red body above it, chrome spout; the hose comes in at the bottom of the grip. */
const nozzleGeo = () => shape('fuel-nozzle', (k) => {
  k.tube([[0, 0.012, -0.095], [0, 0.004, 0.05]], 0.028, 0x2b3036, 0, 0, 0, { sides: 6 });
  k.tube([[0, 0.012, -0.125], [0, 0.012, -0.088]], 0.042, TONE.mustard, 0, 0, 0, { sides: 7 });
  k.at(0, 0, 0.078, 0, () => k.lathe([[0, -0.06], [0.044, -0.05], [0.05, 0.0], [0.05, 0.1], [0.034, 0.16]], [RED, lighter(RED, 0.12)], 0, 0, 0, { seg: 8, fade: 0 }), 1, Math.PI);
  k.tube([[0, -0.15, 0.078], [0, -0.215, 0.078], [0, -0.33, 0.035]], 0.024, CHROME, 0, 0, 0, { sides: 6, bend: 0.08, bendN: 2 });
  k.at(0, 0, 0.078, 0, () => k.lathe([[0.052, 0.17], [0.06, 0.18], [0.052, 0.19]], 0x2b3036, 0, 0, 0, { seg: 8, fade: 0 }), 1, Math.PI);            // splash guard: meets the car
  k.tube([[0, -0.055, 0.045], [0, -0.075, -0.03], [0, -0.035, -0.085]], 0.012, CHROME, 0, 0, 0, { sides: 4, bend: 0.05, bendN: 2, caps: false });     // trigger guard
}, []);
/**
 * Holding it: add it at 0, 0, 0 to a hand (`ch.sockets.handR`), to a flap (`createFlap(car).seat`) or to a pump (`station.pumps[i].rest`).
 * nozzle.hoseEnd = where the hose is fixed (its +z points along the hose).
 */
export function createNozzle() {
  const m = solid(nozzleGeo()); m.name = 'nozzle';
  m.hoseEnd = new THREE.Object3D(); m.hoseEnd.position.set(0, 0.012, -0.12); m.hoseEnd.rotation.x = Math.PI; m.add(m.hoseEnd);
  return m;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _da = new THREE.Vector3(), _db = new THREE.Vector3(), _q = new THREE.Quaternion();
/** Position and leaving direction of an end: an Object3D (its +z) or a plain point (straight down). */
function end(e, p, d) {
  if (e.isObject3D) { e.updateWorldMatrix(true, false); p.setFromMatrixPosition(e.matrixWorld); d.set(0, 0, 1).applyQuaternion(e.getWorldQuaternion(_q)); } else { p.copy(e); d.set(0, -1, 0); }
}
/**
 * createFuelHose({ length, floor }) -> { mesh, nozzle, set(from, to, dt), reset(), stretch }. Add `mesh` to the scene (world coordinates, no transform).
 *   set(from, to, dt)  every frame while it is seen; from / to = Object3D or Vector3. Usually set(pump.outlet, nozzle.hoseEnd, dt). A jump of an end lays it anew.
 *   stretch            how far the ends are apart, as a share of the longest hose: at 1 it is straight and somebody should let go
 */
export function createFuelHose({ length = 3.6, floor = 0.0 } = {}) {
  const p = new Float32Array(NODES * 3), old = new Float32Array(NODES * 3), pos = new Float32Array(RINGS * SIDES * 3), nor = new Float32Array(RINGS * SIDES * 3), col = new Float32Array(RINGS * SIDES * 3), idx = [];
  const dark = linear(0x2a2f36), light = linear(0x4c545f);
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) {
    const o = (i * SIDES + j) * 3, c = i < 2 || i > RINGS - 3 ? linear(darker(TONE.mustard, 0.1)) : j === 0 ? light : dark;
    col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    if (i < RINGS - 1) { const a = i * SIDES + j, b = i * SIDES + ((j + 1) % SIDES); idx.push(a, b, b + SIDES, a, b + SIDES, a + SIDES); }
  }
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), N = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(); geo.boundingBox = new THREE.Box3();
  const mesh = new THREE.Mesh(geo, softMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'fuel-hose'; mesh.matrixAutoUpdate = false; mesh.visible = false;      // until its ends are known
  const nozzle = createNozzle(), lastA = new THREE.Vector3(NaN), lastB = new THREE.Vector3();
  let len = 1.4, left = 0, still = 0, stretch = 0;
  const y0 = floor + R + 0.004;

  /** One step of the rope. drag: how much of the speed stays; k: share of a step's fall. */
  function sim(drag, fall) {
    const seg = len / (NODES - 1);
    let far = 0;
    for (let i = 2; i < NODES - 2; i++) for (let c = 0, o = i * 3; c < 3; c++, o++) {
      const ground = p[i * 3 + 1] <= y0 + 0.002 && c !== 1 ? 0.3 : 1, v = (p[o] - old[o]) * drag * ground;
      old[o] = p[o]; p[o] += v - (c === 1 ? fall : 0); far = Math.max(far, Math.abs(v));
    }
    for (let it = 0; it < 14; it++) {
      fix(0, _a, _da, seg); fix(NODES - 1, _b, _db, seg);
      for (let i = 1; i < NODES - 2; i++) link(i, i + 1, seg, false);
      for (let i = 0; i < NODES - 2; i++) link(i, i + 2, seg * 1.86, true);                   // it is a hose, not a string: no sharp kinks
      for (let i = 0; i < NODES - 4; i++) link(i, i + 4, seg * 3.1, true);
      for (let i = 2; i < NODES - 2; i++) if (p[i * 3 + 1] < y0) p[i * 3 + 1] = y0;
    }
    return far;
  }
  function fix(i, e, d, seg) {
    const o = i * 3, q = (i ? i - 1 : 1) * 3;
    p[o] = old[o] = e.x; p[o + 1] = old[o + 1] = e.y; p[o + 2] = old[o + 2] = e.z;
    p[q] = old[q] = e.x + d.x * seg; p[q + 1] = old[q + 1] = Math.max(y0, e.y + d.y * seg); p[q + 2] = old[q + 2] = e.z + d.z * seg;
  }
  function link(i, j, want, min) {
    const a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6;
    if (min && l >= want) return;
    const k = ((l - want) / l) * 0.5, fa = i < 2 ? 0 : 1, fb = j > NODES - 3 ? 0 : 1, w = fa + fb; if (!w) return;
    const s = (2 * k) / w;
    p[a] += x * s * fa; p[a + 1] += y * s * fa; p[a + 2] += z * s * fa; p[b] -= x * s * fb; p[b + 1] -= y * s * fb; p[b + 2] -= z * s * fb;
  }
  /** Lay it anew between its ends: a sagging line, then let it fall. */
  function reset() {
    len = goal(); const dx = _b.x - _a.x, dz = _b.z - _a.z, l = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < NODES; i++) {
      const t = i / (NODES - 1), s = Math.sin(t * Math.PI), o = i * 3;
      p[o] = _a.x + dx * t + (_da.x + _db.x) * 0.25 * s - (dz / l) * 0.06 * s; p[o + 1] = Math.max(y0, _a.y + (_b.y - _a.y) * t - s * 0.6); p[o + 2] = _a.z + dz * t + (_da.z + _db.z) * 0.25 * s + (dx / l) * 0.06 * s;
    }
    old.set(p);
    for (let i = 0; i < 120; i++) sim(0.9, G * STEP * STEP);
    old.set(p); still = 0;
  }
  const goal = () => { const d = _a.distanceTo(_b); stretch = d / length; return Math.max(d * 1.004, Math.min(length, 1.18 * d + 1.0)); };

  const f = new Float32Array(6);                                                                // the ring's two axes, carried along the hose
  function draw() {
    let ux = 1, uy = 0, uz = 0;
    for (let i = 0; i < RINGS; i++) {
      const s = i >> 1, h = i & 1, a = s * 3, b = Math.min(NODES - 1, s + 1) * 3, z = Math.max(0, s - 1) * 3, e = Math.min(NODES - 1, s + 2) * 3;
      // on a node, or half-way between two of them on a smooth curve through all
      const at = (c) => (h ? (p[a + c] + p[b + c]) * 0.5625 - (p[z + c] + p[e + c]) * 0.0625 : p[a + c]), tan = (c) => (h ? p[b + c] - p[a + c] : p[b + c] - p[z + c]);
      const x = at(0), y = at(1), w = at(2); let tx = tan(0), ty = tan(1), tz = tan(2); const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (i === 0 && Math.abs(tx) > 0.9) { ux = 0; uz = 1; }
      const d = ux * tx + uy * ty + uz * tz; ux -= tx * d; uy -= ty * d; uz -= tz * d; const ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      f[0] = ty * uz - tz * uy; f[1] = tz * ux - tx * uz; f[2] = tx * uy - ty * ux;
      const r = i < 2 || i > RINGS - 3 ? R * 1.22 : R;
      for (let j = 0; j < SIDES; j++) {
        const c = COS[j], q = SIN[j], o = (i * SIDES + j) * 3, nx = ux * c + f[0] * q, ny = uy * c + f[1] * q, nz = uz * c + f[2] * q;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; pos[o] = x + nx * r; pos[o + 1] = y + ny * r; pos[o + 2] = w + nz * r;
      }
    }
    P.needsUpdate = N.needsUpdate = true;
    const sp = geo.boundingSphere; sp.center.addVectors(_a, _b).multiplyScalar(0.5); sp.radius = len * 0.6 + 0.3;
  }
  function set(from, to, dt = STEP) {
    end(from, _a, _da); end(to, _b, _db);
    const moved = lastA.distanceToSquared(_a) + lastB.distanceToSquared(_b);
    if (!(moved < 2.5)) { lastA.copy(_a); lastB.copy(_b); reset(); draw(); mesh.visible = true; return; }              // the first time, or somebody was put elsewhere
    if (moved > 1e-8) still = 0; else if (still > 20) return;                                      // it hangs quietly
    lastA.copy(_a); lastB.copy(_b);
    left = Math.min(0.07, left + Math.max(0, dt || 0));
    let far = 0, n = 0;
    while (left >= STEP) { left -= STEP; len += (goal() - len) * 0.16; far = Math.max(far, sim(0.965, G * STEP * STEP)); n++; }
    if (n || moved > 1e-8) { fix(0, _a, _da, len / (NODES - 1)); fix(NODES - 1, _b, _db, len / (NODES - 1)); draw(); }
    if (n) still = far < 4e-4 ? still + n : 0;
  }
  return { mesh, nozzle, set, reset() { lastA.set(NaN, 0, 0); }, get stretch() { return stretch; }, length, dispose() { geo.dispose(); mesh.removeFromParent(); nozzle.removeFromParent(); } };
}
const COS = Array.from({ length: SIDES }, (_, j) => Math.cos((j / SIDES) * Math.PI * 2)), SIN = Array.from({ length: SIDES }, (_, j) => Math.sin((j / SIDES) * Math.PI * 2));
