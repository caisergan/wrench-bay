// The tank flap of a car: where it is, a little round hole with its lid, and the frame a nozzle hangs in. The place is found on the car's own body, once
// per type: the calm painted piece of the rear wing above the wheel. Both sides have one, so a pump on either side of the car works. The two cars
// whose wheels stand free (hot rod, open tourer) have their tank in the tail: there one stands behind the car, whatever side was asked for.
import * as THREE from 'three';
import { shape, solid } from '../world/parts.js';
import { linear, TONE } from '../world/color.js';
import { SPOUT } from './hose.js';
import { FUEL_AT as FUEL_HAND } from '../people/acts-play.js';

/** What the hand does at a flap: it is this far to the right and ahead of the middle of whoever holds the nozzle. */
export { FUEL_AT as FUEL_HAND } from '../people/acts-play.js';
const HOLE = 0.056, places = new Map(), _v = new THREE.Vector3();
const bodyOf = (car) => car.group.children[0]?.children[0]?.children[0];             // group > tow > chassis > body (cars/build.js)

/** The outermost skin of a mesh at (y, z) seen from side s (+1 / -1): [x, normal, paint 0..1 colour]. */
function skinAt(tris, y, z, s) {
  let best = null;
  for (const t of tris) {
    if (y < t.y0 || y > t.y1 || z < t.z0 || z > t.z1 || t.n[0] * s < 0.1) continue;
    const [A, B, C] = t.p, d = (B[1] - C[1]) * (A[2] - C[2]) + (C[2] - B[2]) * (A[1] - C[1]); if (Math.abs(d) < 1e-10) continue;
    const i = ((B[1] - C[1]) * (z - C[2]) + (C[2] - B[2]) * (y - C[1])) / d, j = ((C[1] - A[1]) * (z - C[2]) + (A[2] - C[2]) * (y - C[1])) / d, k = 1 - i - j;
    if (i < -1e-4 || j < -1e-4 || k < -1e-4) continue;
    const x = A[0] * i + B[0] * j + C[0] * k; if (!best || x * s > best.x * s) best = { x, n: t.n, c: t.c };
  }
  return best;
}
function trisOf(mesh, z0, z1) {
  const g = mesh.geometry, p = g.attributes.position, c = g.attributes.color, ix = g.index, out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
    const v = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)), P = v.map((q) => [p.getX(q), p.getY(q), p.getZ(q)]), z = P.map((q) => q[2]), y = P.map((q) => q[1]);
    if (Math.max(...z) < z0 || Math.min(...z) > z1) continue;
    const N = a.set(...P[0]).sub(d.set(...P[1])).cross(b.set(...P[1]).sub(d.set(...P[2]))).normalize();
    out.push({ p: P, n: [N.x, N.y, N.z], y0: Math.min(...y), y1: Math.max(...y), z0: Math.min(...z), z1: Math.max(...z), c: c ? [c.getX(v[0]), c.getY(v[0]), c.getZ(v[0])] : null });
  }
  return out;
}
const TAIL = new Set(['hotrod', 'classic']);
function tailPlace(tris) {                                                                 // the same search with x and z changed over: seen from behind
  const T = tris.map((t) => ({ ...t, p: t.p.map(([x, y, z]) => [z, y, x]), n: [t.n[2], t.n[1], t.n[0]], z0: Math.min(...t.p.map((q) => q[0])), z1: Math.max(...t.p.map((q) => q[0])) }));
  let best = null, score = Infinity;
  for (let y = 0.48; y < 0.8; y += 0.02) { const m = skinAt(T, y, 0.001, -1); if (!m || m.n[0] > -0.4) continue; const s = Math.abs(y - 0.62) + (1 + m.n[0]) * 0.5; if (s < score) { score = s; best = { x: 0, y, z: m.x, n: [0, m.n[1], m.n[0]], tail: true, flat: 0, off: 0 }; } }
  return best;
}
/** Where the flap of this car's type is, for its right side (mirror x for the left): { x, y, z, n: [x, y, z] outwards, tail }, car space. */
export function flapPlace(car) {
  const L = car.look, key = [L.type, L.vip ? 1 : 0, L.service ?? ''].join('|');
  let q = places.get(key); if (q) return q;
  const mesh = bodyOf(car), axR = car.dims.axR, top = car.dims.wheelR * 2, tris = trisOf(mesh, TAIL.has(L.type) ? -2 : axR - 0.5, axR + 0.6), paint = linear(L.color);
  let best = null, score = Infinity, wide = 0;
  for (const t of tris) for (const v of t.p) if (v[1] > top && v[1] < 0.95) wide = Math.max(wide, -v[0]);
  if (TAIL.has(L.type)) best = tailPlace(tris);
  else for (let z = axR - 0.42; z <= axR + 0.44; z += 0.03) for (let y = top - 0.02; y <= 1.12; y += 0.03) {
    const m = skinAt(tris, y, z, -1); if (!m || m.n[0] > -0.55 || m.x > -wide * 0.8) continue;           // steep enough to carry a flap, not a look into the wheel's arch
    let flat = 0, off = 0;
    for (const [dy, dz] of [[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]]) { const e = skinAt(tris, y + dy, z + dz, -1); if (!e) { flat = 9; break; } flat = Math.max(flat, Math.abs(e.x - m.x)); if (e.c) off += Math.min(1, Math.abs(e.c[0] - paint[0]) + Math.abs(e.c[1] - paint[1]) + Math.abs(e.c[2] - paint[2])); }
    if (flat > 0.045) continue;
    const s = flat * 9 + off * 0.35 + Math.abs(y - Math.max(0.64, top + 0.12)) * 1.4 + Math.abs(z - axR) * 0.5 + (1 + m.n[0]) * 0.6;
    if (s < score) { score = s; best = { x: m.x, y, z, n: m.n, flat, off }; }
  }
  q = best ?? { x: -0.72, y: 0.66, z: axR, n: [-1, 0, 0], flat: 0, off: 0, guess: true };
  places.set(key, q); return q;
}

const hole = () => shape('fuel-hole', (k) => {                                              // looking along +z
  k.at(0, 0, 0, 0, () => { k.lathe([[HOLE + 0.022, 0], [HOLE + 0.016, 0.012], [HOLE, 0.012]], TONE.steel, 0, 0, 0, { seg: 10, fade: 0 }); k.lathe([[HOLE + 0.002, 0.007], [0, 0.007]], 0x16191d, 0, 0, 0, { seg: 10, fade: 0 }); }, 1, Math.PI / 2);
}, []);
const lids = new Map();
const lid = (hex) => { let g = lids.get(hex); if (!g) lids.set(hex, g = shape('fuel-lid|' + hex, (k) => k.at(HOLE + 0.026, 0, 0, 0, () => k.lathe([[0, 0], [HOLE + 0.018, 0], [HOLE + 0.018, 0.012], [0, 0.014]], hex, 0, 0, 0, { seg: 10, fade: 0 }), 1, Math.PI / 2), [])); return g; };

/**
 * createFlap(car, side) puts the open flap on the car. side 'R' (default) = the car's own right, local -x (the pumps of Pump & Go), or 'L'.
 *   seat          Object3D: a nozzle added to it at 0, 0, 0 sits in the hole
 *   height        of the hand that holds it there, above the ground: setActivity('fuel', { height })
 *   spot(out)     where that person stands (world, on the ground); returns the way they face (rotation.y)
 *   open(on)      lid; update(dt) moves it; remove()
 */
export function createFlap(car, side = 'R') {
  const q = flapPlace(car), s = q.tail ? 1 : side === 'L' ? -1 : 1, holder = car.group.children[0]?.children[0] ?? car.group, group = new THREE.Group(), ring = solid(hole(), { cast: false }), door = solid(lid(car.look.color), { cast: false });
  const n = new THREE.Vector3(q.n[0] * s, q.n[1], q.n[2]);
  group.position.set(q.x * s, q.y, q.z).addScaledVector(n, 0.004); group.quaternion.setFromUnitVectors(_v.set(0, 0, 1), n);
  // upright: the frame's own y as near to the sky as the skin allows
  const X = new THREE.Vector3(0, 1, 0).cross(n).normalize(), Y = new THREE.Vector3().crossVectors(n, X); group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n));
  door.position.set(-HOLE - 0.02, 0, 0.008); group.add(ring, door); holder.add(group); group.name = 'fuel-flap';
  // the nozzle looks straight across the car and level, whatever the skin does: -y inwards, +z up
  const seat = new THREE.Object3D(), out = q.tail ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(-s, 0, 0), tip = SPOUT.reach;
  seat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(out, new THREE.Vector3(0, 1, 0)), out, new THREE.Vector3(0, 1, 0)));
  seat.position.set(q.x * s, q.y, q.z).addScaledVector(out, tip); seat.position.y -= 0.06; holder.add(seat);
  let k = 0, goal = 1; const show = () => { door.rotation.y = -2.2 * k; group.visible = k > 0.001; };
  show();
  return {
    group, seat, side: q.tail ? 'tail' : s > 0 ? 'R' : 'L',
    get height() { seat.updateWorldMatrix(true, false); return _v.setFromMatrixPosition(seat.matrixWorld).y; },
    spot(v = new THREE.Vector3()) {
      seat.updateWorldMatrix(true, false); v.setFromMatrixPosition(seat.matrixWorld); v.y = 0;
      const yaw = car.group.rotation.y + (q.tail ? 0 : (s * Math.PI) / 2), c = Math.cos(yaw), si = Math.sin(yaw);                      // facing the flank
      v.x -= FUEL_HAND[0] * c + FUEL_HAND[1] * si; v.z -= -FUEL_HAND[0] * si + FUEL_HAND[1] * c;
      v.yaw = yaw; return v;
    },
    open(on = true) { goal = on ? 1 : 0; },
    update(dt) { if (k === goal) return; k = goal > k ? Math.min(1, k + dt / 0.22) : Math.max(0, k - dt / 0.22); show(); },
    remove() { group.removeFromParent(); seat.removeFromParent(); },
  };
}
