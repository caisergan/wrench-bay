// The line the wash's top roller rides on: measured once from the car's own body, so that it follows hood, windshield, roof and tail.
import * as THREE from 'three';

const HALF = 1.7, N = 69, STEP = (HALF * 2) / (N - 1), D = 2.4, M = 97, DSTEP = (D * 2) / (M - 1);
/** Metres the roller climbs / sinks per metre the car drives: it lifts before a steep front reaches it. */
const UP = 1.7, DOWN = 1.25, AIR = 0.012;
const lines = new WeakMap(), rides = new WeakMap(), flats = new Map();
const _m = new THREE.Matrix4(), _p = [0, 1, 2].map(() => new THREE.Vector3());

/** Highest point of the body per slice along the car (local z, tail to nose), within `reach` of its middle. */
function roofLine(mesh, group, reach = 0.68) {
  const line = new Float32Array(N), geo = mesh.geometry, pos = geo.attributes.position, ix = geo.index, count = ix ? ix.count : pos.count;
  _m.identity(); for (let o = mesh; o && o !== group; o = o.parent) _m.premultiply(o.matrix);
  const hit = (z, y) => { const u = (z + HALF) / STEP, i = Math.floor(u); for (let j = i; j <= Math.ceil(u); j++) if (j >= 0 && j < N && y > line[j]) line[j] = y; };      // both slices beside it: never too low
  for (let i = 0; i < count; i += 3) {
    for (let q = 0; q < 3; q++) _p[q].fromBufferAttribute(pos, ix ? ix.getX(i + q) : i + q).applyMatrix4(_m);
    for (let q = 0; q < 3; q++) {
      const a = _p[q], b = _p[(q + 1) % 3], n = Math.min(40, Math.max(1, Math.ceil(Math.abs(b.z - a.z) / STEP) * 2));
      for (let k = 0; k <= n; k++) { const t = k / n; if (Math.abs(a.x + (b.x - a.x) * t) <= reach) hit(a.z + (b.z - a.z) * t, a.y + (b.y - a.y) * t); }
    }
  }
  return line;
}
/** Height of the roller's axis against its place over the car (dz = roller - car, positive over the nose): touching, never inside. */
function ride(line, R) {
  const out = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const dz = -D + i * DSTEP;
    for (let j = 0; j < N; j++) { const s = -HALF + j * STEP - dz; if (line[j] > 0 && Math.abs(s) < R) out[i] = Math.max(out[i], line[j] + AIR + Math.sqrt(R * R - s * s)); }
  }
  for (let i = 1; i < M; i++) out[i] = Math.max(out[i], out[i - 1] - UP * DSTEP);
  for (let i = M - 2; i >= 0; i--) out[i] = Math.max(out[i], out[i + 1] - DOWN * DSTEP);
  return out;
}
const flat = (h) => { const l = new Float32Array(N); for (let i = 0; i < N; i++) if (Math.abs(-HALF + i * STEP) <= 1.42) l[i] = h; return l; };

/** The ride for one entry of setCars: { model } = the car's own shape, { h } = a plain roof height, neither = null. Cached per body shape. */
export function rideOf(car, R) {
  const g = car.model?.group;
  if (g) {
    let mesh = lines.get(g);
    if (!mesh) { let best = 0; g.traverse((o) => { const n = o.isMesh && o.castShadow && o.visible ? o.geometry.attributes.position?.count ?? 0 : 0; if (n > best) { best = n; mesh = o; } }); if (!mesh) return null; lines.set(g, mesh); }
    let r = rides.get(mesh.geometry);
    if (!r) rides.set(mesh.geometry, r = ride(roofLine(mesh, g), R));
    return r;
  }
  if (!Number.isFinite(car.h)) return null;
  const k = Math.round(car.h * 100);
  if (!flats.has(k)) flats.set(k, ride(flat(k / 100), R));
  return flats.get(k);
}
/** Look the ride up at dz (0 = nothing there). */
export function rideAt(r, dz) { const u = (dz + D) / DSTEP, i = Math.floor(u); return i < 0 || i >= M - 1 ? 0 : r[i] + (r[i + 1] - r[i]) * (u - i); }
