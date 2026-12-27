// Fishing off the quay: a rod whose tip bends, line and float, rings and drops on the water, a bucket, a rest for the rod. The catches: catches.js.
import * as THREE from 'three';
import { vinylMat } from '../people/geometry.js';
import { Mesher } from '../people/mesher.js';
import { clamp, damp, lerp, ramp } from '../people/util.js';
import { TONE } from '../world/color.js';
import { lathe } from './lathe.js';

const CREAM = 0xf7f1e4, CORAL = 0xf26b5b, NAVY = 0x33506a, CORK = 0xc99b6a, STEEL = 0x9aa6b0, V = () => new THREE.Vector3();
/** Length of the rod ahead of the palm, metres. */
export const ROD_LENGTH = 1.42;
const FROM = 0.2, ROWS = 9;

/**
 * The rod. group goes into sockets.handR of somebody who fishes (switch the stiff one off: setActivity('fishWait', { prop: false })): it lies along the palm's +z.
 *   setBend(0..1)  how hard something pulls: 0.08 waiting, 0.5 a bite, 1 a big one; it springs there and back by itself
 *   aim(place)     where the line goes (world, the float): the tip bends towards it        tip(out)  end of the rod in the world, for the line        update(dt)
 */
export function createFishingRod() {
  const m = new Mesher({ skinned: false }), group = new THREE.Group();
  m.tube([[0, 0, -0.2], [0, 0, -0.199], [0, 0, FROM], [0, 0, FROM + 0.001]], [0, 0.024, 0.021, 0.013], CORK, 0, { seg: 6, up: [0, 1, 0], hard: [1, 2] });
  m.tube([[0.028, -0.052, 0.1], [0.029, -0.052, 0.1], [0.07, -0.052, 0.1], [0.071, -0.052, 0.1]], [0, 0.046, 0.046, 0], NAVY, 0, { seg: 8, up: [0, 1, 0], hard: [1, 2] }); m.box([0.012, -0.034, 0.1], [0.03, 0.046, 0.034], STEEL); m.box([0.084, -0.074, 0.1], [0.026, 0.066, 0.02], STEEL);
  const first = m.pos.length / 3, L = ROD_LENGTH, z = (i) => lerp(FROM - 0.01, L, i / (ROWS - 1));
  m.tube([...Array.from({ length: ROWS }, (_, i) => [0, 0, z(i)]), [0, 0, L + 0.004]], [...Array.from({ length: ROWS }, (_, i) => lerp(0.019, 0.0095, i / (ROWS - 1))), 0], (i) => (i >= ROWS - 2 ? CREAM : i === 3 || i === 5 ? NAVY : CORAL), 0, { seg: 5, up: [0, 1, 0] });      // (coral: it has to stand out from the pale water, its bend is what one plays by)
  const geo = m.build(), P = geo.attributes.position, rest = P.array.slice(), mesh = new THREE.Mesh(geo, vinylMat); P.setUsage(THREE.DynamicDrawUsage); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.6), 1.2); mesh.castShadow = true; mesh.name = 'fishing-rod'; group.add(mesh);
  const dir = new THREE.Vector2(0, -1), to = V(), want = new THREE.Vector2(0, -1); let goal = 0.06, k = 0.06, v = 0, drawn = NaN, has = false;
  /** Bend at a way z along the rod: [sideways, shorter]. */
  const curve = (zz, q) => { const u = clamp((zz - FROM) / (L - FROM), 0, 1); return [0.62 * q * u ** 2.3, 0.3 * q * q * u ** 3]; };
  function draw() {
    if (Math.abs(drawn - k) < 1e-4 && dir.distanceToSquared(want) < 1e-6) return; drawn = k;
    for (let i = first; i < P.count; i++) { const zz = rest[i * 3 + 2], [d, s] = curve(zz, k); P.setXYZ(i, rest[i * 3] + dir.x * d, rest[i * 3 + 1] + dir.y * d, zz - s); } P.needsUpdate = true;
  }
  draw();
  return {
    group, mesh, setBend(q) { goal = clamp(q, 0, 1); }, get bend() { return k; }, aim(place) { to.copy(place); has = true; },
    tip(out = V()) { const [d, s] = curve(L, k); mesh.updateWorldMatrix(true, false); return out.set(dir.x * d, dir.y * d, L - s).applyMatrix4(mesh.matrixWorld); },
    update(dt) {
      for (let left = Math.min(dt, 0.1); left > 1e-6;) { const h = Math.min(left, 1 / 120); v += ((goal - k) * 260 - v * 11) * h; k += v * h; left -= h; } k = clamp(k, -0.25, 1.15);
      if (has) { mesh.updateWorldMatrix(true, false); const e = mesh.worldToLocal(_a.copy(to)); if (Math.hypot(e.x, e.y) > 0.05) want.set(e.x, e.y).normalize(); dir.lerp(want, damp(9, dt)); const l = dir.length(); if (l > 0.05) dir.multiplyScalar(1 / l); else dir.copy(want); } draw();
    },
    dispose() { geo.dispose(); group.removeFromParent(); },
  };
}
const _a = V(), _b = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V();

/** The line between rod and float: set(from, to, slack) in world space every frame; slack 0 = taut, 1 = hangs deep. The mesh belongs into the scene itself. */
export function createFishingLine() {
  const N = 15, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 9), col = new Float32Array(N * 9).fill(1), nor = new Float32Array(N * 9), ix = [], R = 0.0085;
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2 + 0.4; nor[(i * 3 + j) * 3] = Math.cos(a); nor[(i * 3 + j) * 3 + 1] = Math.sin(a); if (i < N - 1) { const p = i * 3 + j, q = i * 3 + ((j + 1) % 3); ix.push(p, p + 3, q, q, p + 3, q + 3); } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(ix); geo.boundingSphere = new THREE.Sphere();
  const mesh = new THREE.Mesh(geo, lineMat); mesh.name = 'fishing-line'; mesh.visible = false;
  return { mesh, dispose() { geo.dispose(); mesh.removeFromParent(); }, set(a, b, slack = 0.3) {
    const d = a.distanceTo(b), sag = slack * (0.12 + d * 0.16), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l;
    for (let i = 0; i < N; i++) { const t = i / (N - 1), x = a.x + dx * t, y = a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t) * (1.25 - 0.5 * (1 - t)), z = a.z + dz * t; for (let j = 0; j < 3; j++) { const o = (i * 3 + j) * 3, c = nor[(j) * 3], s = nor[j * 3 + 1]; pos[o] = x + sx * c * R; pos[o + 1] = Math.max(Math.min(a.y, b.y) - 0.02, y + s * R); pos[o + 2] = z + sz * c * R; } }
    geo.attributes.position.needsUpdate = true; geo.boundingSphere.center.addVectors(a, b).multiplyScalar(0.5); geo.boundingSphere.radius = d / 2 + sag + 0.05; mesh.visible = true;
  } };
}
const lineMat = new THREE.MeshBasicMaterial({ color: 0xfffdf4 });

/** Rings and drops on the water, two draw calls while there is something to see, none otherwise. Put `group` at the height of the water. ring(x, z, size), splash(x, z, power 0..1). */
export function createSplashes() {
  const RINGS = 7, SEG = 18, DROPS = 16, group = new THREE.Group(), geo = new THREE.BufferGeometry(), pos = new Float32Array(RINGS * SEG * 6), col = new Float32Array(RINGS * SEG * 8).fill(1), ix = [];
  for (let r = 0; r < RINGS; r++) for (let j = 0; j < SEG; j++) { const p = (r * SEG + j) * 2, q = (r * SEG + ((j + 1) % SEG)) * 2; ix.push(p, q, p + 1, p + 1, q, q + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(ix); geo.boundingSphere = new THREE.Sphere(V(), 1e4);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), rings = new THREE.Mesh(geo, mat); rings.visible = false; rings.renderOrder = 3; rings.name = 'rings';
  const dm = new Mesher({ skinned: false }); dm.blob([0, 0, 0], 0.5, 0.62, 0.5, 0xeafaf8, 0, { seg: 5, rings: 3 }); const dg = dm.build(), drops = new THREE.InstancedMesh(dg, vinylMat, DROPS); drops.visible = false; drops.frustumCulled = false; drops.name = 'drops'; group.add(rings, drops);
  const R = Array.from({ length: RINGS }, () => ({ t: 9, x: 0, z: 0, size: 1, life: 1 })), D = Array.from({ length: DROPS }, () => ({ t: 9, life: 0, p: V(), v: V(), r: 0.04 })); let nr = 0, nd = 0;
  const self = {
    group, ring(x, z, size = 0.5, life = 1.5) { const r = R[nr++ % RINGS]; r.t = 0; r.x = x; r.z = z; r.size = size; r.life = life; rings.visible = true; },
    splash(x, z, power = 0.6) { const n = Math.round(6 + 10 * power); for (let i = 0; i < n; i++) { const d = D[nd++ % DROPS], a = (i / n) * Math.PI * 2 + Math.random() * 0.6, out = 0.35 + Math.random() * 0.75 * power; d.t = 0; d.p.set(x + Math.cos(a) * 0.05, 0, z + Math.sin(a) * 0.05); d.v.set(Math.cos(a) * out, 1.7 + Math.random() * 1.6 * power + power, Math.sin(a) * out); d.r = 0.045 + Math.random() * 0.05 * (0.5 + power); d.life = (2 * d.v.y) / 9.8; } drops.visible = true; self.ring(x, z, 0.35 + 0.5 * power, 1.1); self.ring(x, z, 0.7 + 0.7 * power, 1.9); },
    update(dt) {
      if (rings.visible) {
        let any = false; R.forEach((r, k) => { r.t += dt; const u = r.t / r.life, on = u < 1; any ||= on; const a = on ? 0.8 * (1 - u) ** 1.4 * Math.min(1, u * 9) : 0, rad = r.size * (0.12 + 0.88 * (1 - (1 - u) ** 2)), w = on ? 0.05 * (1 - 0.35 * u) : 0; for (let j = 0; j < SEG; j++) { const c = Math.cos((j / SEG) * Math.PI * 2), s = Math.sin((j / SEG) * Math.PI * 2), o = (k * SEG + j) * 6, q = (k * SEG + j) * 8; pos[o] = r.x + c * rad; pos[o + 1] = pos[o + 4] = 0.012 + k * 0.004; pos[o + 2] = r.z + s * rad; pos[o + 3] = r.x + c * (rad + w); pos[o + 5] = r.z + s * (rad + w); col[q + 3] = col[q + 7] = a; } });
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; rings.visible = any;
      }
      if (drops.visible) { let any = false; D.forEach((d, i) => { d.t += dt; const on = d.t < d.life; any ||= on; if (on) { d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); } const s = on ? d.r * Math.min(1, (1 - d.t / d.life) * 4) : 0; drops.setMatrixAt(i, _m.compose(d.p, _q.identity(), _s.setScalar(Math.max(1e-4, s)))); }); drops.instanceMatrix.needsUpdate = true; drops.visible = any; }
    },
    dispose() { geo.dispose(); mat.dispose(); dg.dispose(); drops.dispose(); group.removeFromParent(); },
  };
  return self;
}

let floatGeo = null;
/**
 * The float, 13 cm across, coral over white; its middle line lies on the water. Put `group` at the height of the water.
 *   setState('rest' | 'dip' | 'pull' | 'off')   lies there and nods / something nibbles: it goes under for a moment, twice a second or so / it is dragged down and about
 *   splashes (createSplashes) makes the rings; top(out): where the line ends, world. throwTo(from, x, z) -> seconds: flies there in an arc and lands with a splash.
 */
export function createFloat(splashes = null) {
  if (!floatGeo) { const m = new Mesher({ skinned: false }); m.tube([[0, -0.1, 0], [0, -0.085, 0], [0, -0.03, 0], [0, 0.0, 0], [0, 0.045, 0], [0, 0.075, 0], [0, 0.085, 0]], [0, 0.034, 0.066, 0.07, 0.056, 0.028, 0.013], (i) => (i < 3 ? 0xfaf6ec : CORAL), 0, { seg: 9, up: [0, 0, 1] }); m.tube([[0, 0.08, 0], [0, 0.19, 0], [0, 0.2, 0]], [0.0135, 0.0125, 0], (i) => (i ? CORAL : NAVY), 0, { seg: 5, up: [0, 0, 1] }); floatGeo = m.build(); }
  const group = new THREE.Group(), mesh = new THREE.Mesh(floatGeo, vinylMat); group.add(mesh); mesh.castShadow = true; mesh.name = 'float'; let state = 'rest', T = Math.random() * 5, st = 0, y = 0.01, was = 0, x0 = 0, z0 = 0, fly = null, nextRing = 0.6;
  return {
    group, mesh, get state() { return state; }, get flying() { return !!fly; }, setState(s) { if (s === state) return; state = s; st = 0; nextRing = 0; mesh.visible = s !== 'off'; if (s === 'pull') splashes?.splash(group.position.x + mesh.position.x, group.position.z + mesh.position.z, 0.55); }, place(x, z) { group.position.x = x; group.position.z = z; },
    throwTo(from, x, z) { group.parent?.updateWorldMatrix(true, false); const f = group.parent ? group.parent.worldToLocal(_a.copy(from)) : _a.copy(from); fly = { a: f.clone(), x, z, t: 0, dur: 0.75 }; state = 'rest'; mesh.visible = true; mesh.position.set(0, 0, 0); return fly.dur; },
    top(out = V()) { mesh.updateWorldMatrix(true, false); return out.set(0, 0.19, 0).applyMatrix4(mesh.matrixWorld); },
    update(dt) {
      T += dt; st += dt; const g = group.position;
      if (fly) { fly.t += dt; const u = Math.min(1, fly.t / fly.dur), h = 0.9; g.x = lerp(fly.a.x, fly.x, u); g.z = lerp(fly.a.z, fly.z, u); mesh.position.set(0, lerp(fly.a.y, 0, u) + h * 4 * u * (1 - u), 0); mesh.rotation.set(u * 5, 0, u * 3); if (u >= 1) { fly = null; st = 0; y = -0.08; splashes?.splash(g.x, g.z, 0.35); } return; }
      let goal = 0.012 * Math.sin(T * 1.9), tx = 0.1 * Math.sin(T * 1.3), tz = 0.12 * Math.sin(T * 1.7 + 1); x0 = z0 = 0;
      if (state === 'dip') { const u = (st % 0.9) / 0.9, d = ramp(u, 0.0, 0.14) * (1 - ramp(u, 0.2, 0.5)); goal = -0.13 * d + 0.02 * Math.sin(u * 20) * (1 - d) * (1 - u); tx = 0.35 * d; if (u < was) { nextRing = 0; } was = u; }
      if (state === 'pull') { goal = -0.24 + 0.05 * Math.sin(T * 9); x0 = 0.42 * Math.sin(T * 2.3) * ramp(st, 0, 0.5); z0 = 0.2 * Math.sin(T * 3.1) * ramp(st, 0, 0.5); }
      y += (goal - y) * damp(state === 'rest' ? 7 : 16, dt); mesh.position.set(lerp(mesh.position.x, x0, damp(8, dt)), y, lerp(mesh.position.z, z0, damp(8, dt))); mesh.rotation.set(tx, 0, tz);
      nextRing -= dt; if (splashes && mesh.visible && nextRing <= 0) { splashes.ring(g.x + mesh.position.x, g.z + mesh.position.z, state === 'rest' ? 0.42 : 0.62, state === 'rest' ? 2.2 : 1.2); nextRing = state === 'rest' ? 2.4 : state === 'dip' ? 0.9 : 0.38; }
    },
    dispose() { group.removeFromParent(); },
  };
}

const buckets = new Map();
/** A zinc bucket with water; setFish(0..3): so many tails stick out. 34 cm across, 32 cm high, 1 draw call. */
export function createBucket(fish = 0) {
  const geo = (n) => { let g = buckets.get(n); if (g) return g; const m = new Mesher({ skinned: false }), Z = 0xa9b8c2;
    lathe(m, [[0, 0], [0.125, 0.0001], [0.132, 0.05], [0.165, 0.29], [0.178, 0.32], [0.156, 0.315], [0.148, 0.265], [0, 0.2649]], (i) => (i < 2 ? 0x8493a0 : i === 3 || i === 4 ? 0xd7e0e5 : i < 3 ? Z : i === 5 ? 0x7d8c98 : 0x58c0cb), { seg: 12, hard: [1, 3, 5, 6] });
    m.tube([[0.17, 0.29, 0], [0.13, 0.36, 0.09], [0, 0.375, 0.15], [-0.13, 0.36, 0.09], [-0.17, 0.29, 0]], [0.011, 0.011, 0.013, 0.011, 0.011], 0x5d6b77, 0, { seg: 4, up: [0, 1, 0] });
    [[0.05, 0.03, 0.4, 0x3c7a68, 0xc9703a], [-0.06, 0.04, 2.3, 0x4aa3d8, 0xf6c84a], [0.0, -0.07, 4.3, 0x86ab4b, 0xe8743a]].slice(0, n).forEach(([x, z, a, c, f]) => { const lx = Math.cos(a) * 0.05, lz = Math.sin(a) * 0.05, at = (h) => [x + lx * h, 0.22 + h * 0.22, z + lz * h]; m.tube([at(0), at(0.55), at(0.9)], [0.042, 0.034, 0.017], c, 0, { seg: 6, up: [0, 0, 1] }); const t = at(0.86), px = -Math.sin(a), pz = Math.cos(a); for (const s of [1, -1]) m.grid([[[t[0] - lx * 0.1, t[1], t[2] - lz * 0.1], [t[0] + lx * 0.12, t[1] + 0.02, t[2] + lz * 0.12], [t[0], t[1] - 0.012, t[2]]], [[t[0] + px * s * 0.085 + lx * 0.4, t[1] + 0.085, t[2] + pz * s * 0.085 + lz * 0.4], [t[0] + px * s * 0.08 + lx * 0.55, t[1] + 0.09, t[2] + pz * s * 0.08 + lz * 0.55], [t[0] + px * s * 0.09 + lx * 0.45, t[1] + 0.07, t[2] + pz * s * 0.09 + lz * 0.45]]], { wrap: true, col: f }); });
    buckets.set(n, (g = m.build())); return g; };
  const mesh = new THREE.Mesh(geo(clamp(fish | 0, 0, 3)), vinylMat); mesh.castShadow = true; mesh.name = 'bucket'; mesh.setFish = (n) => { mesh.geometry = geo(clamp(n | 0, 0, 3)); }; return mesh;
}

/**
 * A wooden rest for the rod at the edge of the quay, the water towards +z: two crossed sticks, a block for the heel, a fish of wood on a post that says what this place is.
 * hold(rod): lays the rod on it (it points out over the water), rod.group belongs to it until somebody takes it. stand = where one stands to take it: { x, z, yaw }.
 */
export function createRodRest() {
  const group = new THREE.Group(), m = new Mesher({ skinned: false }), W = TONE.wood, D = TONE.woodDark, L = TONE.woodLight;
  m.box([0, 0.03, 0.0], [0.42, 0.06, 0.16], D, 0, { shadow: true }); for (const s of [1, -1]) m.tube([[s * 0.17, 0.05, 0], [-s * 0.095, 0.62, 0.012 * s]], [0.03, 0.026], W, 0, { seg: 5, up: [0, 0, 1] }); m.tube([[0, 0.43, -0.045], [0, 0.43, -0.044], [0, 0.43, 0.044], [0, 0.43, 0.045]], [0, 0.036, 0.036, 0], CORAL, 0, { seg: 7, up: [0, 1, 0], hard: [1, 2] });
  m.box([0, 0.07, -0.58], [0.2, 0.14, 0.14], D, 0, { shadow: true }); m.box([0, 0.155, -0.58], [0.1, 0.03, 0.16], L); m.box([0, 0.03, -0.29], [0.09, 0.05, 0.6], W, 0, { shadow: true });
  // the sign: a cream fish on a navy post, tilted towards the camera
  const x = -0.52; m.tube([[x, 0, -0.1], [x, 1.02, -0.1], [x, 1.05, -0.1]], [0.04, 0.034, 0], NAVY, 0, { seg: 6, up: [0, 0, 1] }); const c = Math.cos(0.55), s = Math.sin(0.55), P = (u, v, w) => [x + u, 1.02 + v * c + w * s, -0.06 - v * s + w * c], O = [[-0.3, 0.0], [-0.2, 0.1], [-0.04, 0.145], [0.1, 0.11], [0.2, 0.035], [0.31, 0.12], [0.31, -0.12], [0.2, -0.035], [0.1, -0.11], [-0.04, -0.145], [-0.2, -0.1]];
  const flat = (w, q, col, h) => { const ring = (e, d) => O.map(([u, v]) => P(u * e + 0.0, v * e, d)); m.grid([ring(q, w), ring(q, w + h)], { wrap: true, col, inside: P(0, 0, w + h / 2) }); const mid = (d) => O.map(() => P(-0.02, 0, d)); m.grid([ring(q, w + h), mid(w + h + 0.0005)], { wrap: true, col, inside: P(0, 0, w - 1), shadow: false }); };
  flat(0, 1.12, NAVY, 0.035); flat(0.03, 0.98, 0xfaf0da, 0.02); m.tube([P(-0.17, 0.035, 0.045), P(-0.17, 0.035, 0.0545), P(-0.17, 0.035, 0.055)], [0.022, 0.022, 0], 0x22384a, 0, { seg: 6, up: [0, 1, 0], shadow: false });
  const mesh = new THREE.Mesh(m.build(), vinylMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'rod-rest'; group.add(mesh); const seat = new THREE.Object3D(); seat.position.set(0, 0.215, -0.5); seat.rotation.set(-0.5, 0, 0); group.add(seat);
  return { group, mesh, seat, stand: { x: 0.42, z: -0.62, yaw: 0 }, hold(rod) { seat.add(rod.group); rod.group.position.set(0, 0, 0); rod.group.rotation.set(0, 0, 0); rod.setBend(0.04); }, dispose() { mesh.geometry.dispose(); group.removeFromParent(); } };
}
