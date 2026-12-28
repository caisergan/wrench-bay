// What moves in the water while somebody fishes (fishing.js): the shadow of a fish that comes, looks and nibbles, and fish that jump. Places are in the
// space of the group they are added to, y = 0 is the surface.
import * as THREE from 'three';
import * as M from '../models/index.js';
import { angleDiff, clamp } from './util.js';

const TWO = Math.PI * 2;
// half widths of the outline from the nose (0) to the tail (1): body, the narrow place, the fin
const ROWS = [[0, 0], [0.06, 0.07], [0.2, 0.145], [0.38, 0.16], [0.56, 0.12], [0.72, 0.06], [0.82, 0.028], [0.93, 0.1], [1, 0.13]];

/** The shadow under the surface: one flat mesh, its nose at the group's origin, swimming along +z. look(kind) sets size and shape, swim(x, z, speed, dt) goes there. */
export function createShade() {
  const n = ROWS.length, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), ix = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(ix); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -0.5), 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0x0d3f52, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), mesh = new THREE.Mesh(geo, mat); mesh.visible = false; mesh.renderOrder = 2; mesh.name = 'fish-shade';
  let size = 1, wide = 1, T = 0, speed = 0, yaw = 0, show = 0, goal = 0;
  const s = {
    mesh, get x() { return mesh.position.x; }, get z() { return mesh.position.z; }, get yaw() { return yaw; }, get on() { return goal > 0; }, get size() { return size; },
    look(K) { size = 0.8 * (K.size || 0.6); wide = K.thin ? 0.42 : K.round ? 1.7 : K.flat ? 2.1 : 1; mat.color.setHex(K.gold ? 0xffc93c : 0x0d3f52); },
    /** Appears at (x, z), its nose towards yaw. */
    put(x, z, a) { mesh.position.set(x, 0.02, z); yaw = a; goal = 1; show = 0; mesh.visible = true; },
    fade() { goal = 0; },
    /** How dark: 1 = right under the surface. */
    depth: 0.75,
    /** One step towards (x, z), turning as a fish does; the distance still to go. */
    swim(x, z, v, dt, turn = 5) {
      const dx = x - mesh.position.x, dz = z - mesh.position.z, d = Math.hypot(dx, dz), e = d > 0.02 ? angleDiff(yaw, Math.atan2(dx, dz)) : 0; yaw += clamp(e, -turn * dt, turn * dt); speed += (v - speed) * Math.min(1, 5 * dt);
      const m = Math.min(d, speed * dt * Math.max(0.25, Math.cos(e))); mesh.position.x += Math.sin(yaw) * m; mesh.position.z += Math.cos(yaw) * m; return d;
    },
    update(dt) {
      show += clamp(goal - show, -2.2 * dt, 1.4 * dt); mat.opacity = 0.52 * show * s.depth; if (show <= 0 && !goal) { mesh.visible = false; return; }
      T += dt * (3 + speed * 6); mesh.rotation.y = yaw;
      for (let i = 0; i < n; i++) { const [u, w] = ROWS[i], x = 0.13 * u ** 1.4 * Math.sin(T - u * 2.6), hw = w * size * (i > 5 ? Math.min(1.2, wide) : wide), o = i * 6; pos[o] = (x * 1.3) * size + hw; pos[o + 2] = pos[o + 5] = -u * size; pos[o + 3] = x * 1.3 * size - hw; }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); mesh.removeFromParent(); },
  };
  return s;
}

/** A fish in the air, mouth first along its way. fly(id, from, to, { high, time, end }): `to` may be a function of the moment. One at a time. */
export function createLeap(parent) {
  const pool = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), was = new THREE.Vector3(), dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let f = null;
  const place = (u, out) => { const to = typeof f.to === 'function' ? f.to(b) : f.to; out.lerpVectors(a, to, u); out.y += f.high * 4 * u * (1 - u); return out; };
  const L = {
    get flying() { return f; },
    /** The mouth, where the line holds it. */
    mouth: (out) => out.copy(f.c.group.position),
    fly(id, from, to, { high = 0.8, time = 0.8, end } = {}) {
      L.stop(); let c = pool.get(id); if (!c) pool.set(id, (c = M.createCatch(id))); parent.add(c.group); c.group.scale.setScalar(1.2); a.copy(from); f = { c, to, high, time, t: 0, end }; place(0, was); place(0.02, q); dir.subVectors(q, was).normalize(); c.group.position.copy(was); c.group.quaternion.setFromUnitVectors(UP, dir); c.mesh.rotation.set(0, 0, 0); return c;
    },
    stop() { if (f) { f.c.group.removeFromParent(); f = null; } },
    update(dt) {
      if (!f) return; f.t += dt; const u = Math.min(1, f.t / f.time), g = f.c.group; place(u, q); dir.subVectors(q, g.position); if (dir.lengthSq() > 1e-8) { dir.normalize(); g.quaternion.setFromUnitVectors(UP, dir); } g.position.copy(q); f.c.mesh.rotation.set(0, 0, 0.35 * Math.sin(f.t * 22));
      if (u >= 1) { const e = f.end, c = f.c; f = null; c.group.removeFromParent(); e?.(c); }
    },
    dispose() { L.stop(); for (const c of pool.values()) c.dispose(); pool.clear(); },
  };
  return L;
}
/** A shoal under the surface: small shadows that swim round a place together. */
export function createShoal(parent, n = 5) {
  const list = Array.from({ length: n }, (_, i) => { const s = createShade(); s.look({ size: 0.42 + 0.07 * (i % 3) }); s.depth = 0.75; parent.add(s.mesh); s.a = (i / n) * TWO; s.r = 0.8 + 0.42 * (i % 3); return s; }); let on = false, T = 0;
  return {
    get on() { return on; },
    show(v, x = 0, z = 0) { if (v === on) return; on = v; for (const s of list) if (v) s.put(x + 3.4 * Math.sin(s.a * 0.4 + 0.5), z + 2.6 + s.a * 0.2, Math.PI); else s.fade(); },
    update(dt, x, z) { T += dt; for (const s of list) { if (on) { const a = s.a + T * 0.9; s.swim(x + Math.sin(a) * s.r, z + Math.cos(a) * s.r * 0.8, 1.5, dt, 5); } else if (s.mesh.visible) s.swim(x + 5, z + 5, 2.4, dt, 5); s.update(dt); } },
    dispose() { for (const s of list) s.dispose(); },
  };
}
export const around = (n) => { const a = Math.random() * TWO; return { x: Math.sin(a) * n, z: Math.cos(a) * n }; };
