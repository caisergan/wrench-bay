// The game's particle effects: poof, sparks, confetti, mist, foam, sparkle, dust, splash, rain. All of them are sprites
// (sprites.js) in ONE mesh per parent, so a view full of them costs one draw call and two triangles per bit.
// Free of the engine: fx.js calls tick(dt, camera) and gives the calls their old names.
import * as THREE from 'three';
import { CELL, Sprites } from './sprites.js';
import { linear } from './color.js';

const MAX = 320, live = [], free = [], batches = [];
const POOF = 0, SPARK = 1, PAPER = 2, DROP = 3, STAR = 4, SOFT = 5, RING = 6, FOAM = 7;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _z = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _back = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const rnd = (a, b) => a + Math.random() * (b - a);

/** The mesh in this parent. An empty mesh of another parent (an old world, a preview) is moved over instead of making a new one. */
function batchOf(parent) {
  let b = batches.find((x) => x.parent === parent) ?? batches.find((x) => !x.live);
  if (!b && batches.length > 2) { b = batches[0]; for (let i = live.length - 1; i >= 0; i--) if (live[i].b === b) free.push(live.splice(i, 1)[0]); b.live = 0; }
  if (!b) batches.push(b = { sprites: new Sprites(MAX), parent: null, live: 0, i: 0 });
  if (b.parent !== parent || b.sprites.mesh.parent !== parent) { b.parent = parent; parent.add(b.sprites.mesh); }
  return b;
}
function spawn(parent, pos, kind, cell, hex) {
  if (live.length >= MAX) return null;
  const p = free.pop() ?? {}, b = batchOf(parent);
  b.live++;
  p.b = b; p.kind = kind; p.cell = cell; p.c = linear(hex); p.c2 = null;
  p.x = pos.x; p.y = pos.y; p.z = pos.z; p.vx = p.vy = p.vz = 0; p.age = 0; p.life = 0.5; p.s = 0.2; p.w = 1; p.op = 1;
  p.drag = 0; p.rise = 0; p.fall = 0; p.grow = 1; p.rot = rnd(-0.5, 0.5); p.spin = 0; p.a = p.d = 0; p.low = false; p.floor = 0.03;
  live.push(p);
  return p;
}

/** One step of everything. camera: the sprites turn to it. */
export function tick(dt, camera) {
  tickRain(dt, camera);
  if (!live.length) { for (const b of batches) if (b.sprites.mesh.visible) b.sprites.done(0); return; }
  camera.getWorldQuaternion(_q); _back.set(0, 0, 1).applyQuaternion(_q); _right.set(1, 0, 0).applyQuaternion(_q); _up.set(0, 1, 0).applyQuaternion(_q);
  for (const b of batches) b.i = 0;
  let n = 0;
  for (let i = 0; i < live.length; i++) {
    const p = live[i]; p.age += dt;
    const k = p.age / p.life;
    if (k >= 1) { p.b.live--; free.push(p); continue; }
    live[n++] = p;                                                            // keeps the order: older ones stay behind newer ones
    const dr = p.drag ? Math.exp(-dt * p.drag) : 1;
    p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.fall * dt;
    let sx = p.s, sy = p.s * p.w, al = p.op, lift = 0.45, r = p.c[0], g = p.c[1], bl = p.c[2];
    if (p.kind === PAPER) {
      p.vy = Math.max(p.vy, -1.1);                                            // paper floats down, sways, then lies on the floor
      if (!p.low) { p.x += Math.sin(p.age * 5 + p.a) * 0.4 * dt; p.z += Math.cos(p.age * 4 + p.d) * 0.4 * dt; p.rot += dt * p.spin; }
      const q = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, p.age * 8); sx *= q; sy *= q; lift = 0;
    } else if (p.kind === SPARK) {
      const sp = Math.hypot(p.vx, p.vy, p.vz); sx = p.s * (1 + sp * 0.55) * (1 - k * 0.4); sy = p.s * (1 - k * 0.5);
      p.rot = Math.atan2(p.vx * _up.x + p.vy * _up.y + p.vz * _up.z, p.vx * _right.x + p.vy * _right.y + p.vz * _right.z);
      const h = Math.min(1, k * 1.6); r += (p.c2[0] - r) * h; g += (p.c2[1] - g) * h; bl += (p.c2[2] - bl) * h;
    } else if (p.kind === POOF) {
      const q = k < 0.3 ? 0.55 + 0.45 * Math.sin((k / 0.3) * 1.5708) : 1 - ((k - 0.3) / 0.7) ** 2; sx *= q; sy *= q;
    } else if (p.kind === STAR) {
      const q = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (0.8 + 0.2 * Math.sin(p.age * 26 + p.a)); sx *= Math.max(0, q); sy = sx;
    } else if (p.kind === RING) {
      sx = sy = p.s * (0.25 + 0.75 * Math.sqrt(k)); al *= 1 - k; lift = 0;
    } else if (p.kind === FOAM) {
      const q = (1 + (p.grow - 1) * Math.sqrt(k)) * (k > 0.86 ? 1 + (k - 0.86) * 1.4 : 1); sx *= q; sy *= q; al *= k < 0.1 ? k / 0.1 : k > 0.86 ? (1 - k) / 0.14 : 1;
    } else if (p.kind === SOFT) {
      const q = 1 + (p.grow - 1) * Math.sqrt(k); sx *= q; sy *= q; al *= k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
    } else { const q = 1 - k * 0.5; sx *= q; sy *= q; }                       // water drops
    p.x += p.vx * dt; p.y += (p.vy + p.rise) * dt; p.z += p.vz * dt;
    if (p.kind !== PAPER) p.rot += p.kind === SPARK ? 0 : p.spin * dt;
    if (p.y < p.floor) {
      p.y = p.floor;
      if (p.kind === SPARK && p.vy < 0) { p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } else if (p.kind === DROP && p.vy < 0) p.age = p.life;
      else if (p.kind === PAPER && !p.low) { p.low = true; p.vx = p.vz = 0; }
    }
    if (p.kind === PAPER) { if (p.low) _z.copy(FLAT).multiply(_qz(p.a)); else _z.setFromEuler(_e.set(p.rot, p.a + p.age * 2, p.d + p.rot * 0.6)); }
    else if (p.kind === RING) _z.copy(FLAT);
    else _z.copy(_q).multiply(_qz(p.rot));
    // pulled towards the camera by about its radius: the lower edge of a puff never cuts into the floor
    const L = lift * Math.max(sx, sy);
    _m.compose(_p.set(p.x + _back.x * L, p.y + _back.y * L, p.z + _back.z * L), _z, _s.set(Math.max(1e-4, sx), Math.max(1e-4, sy), 1));
    p.b.sprites.put(p.b.i++, _m, p.cell, r, g, bl, al);
  }
  live.length = n;
  for (const b of batches) b.sprites.done(b.i);
}
const _qa = new THREE.Quaternion(), _qz = (a) => _qa.setFromAxisAngle(Z, a);

/** Draw the sheet and get it to the graphics card before the first effect of a game is seen (game/warmup.js): one speck nobody can see. */
export function warmEffects(parent) { const p = spawn(parent, { x: 0, y: 0.1, z: 0 }, SOFT, CELL.ball, 0xffffff); if (p) { p.s = 1e-4; p.op = 0; p.life = 0.25; } }

// ------------------------------------------------------------------ the effects
/** Cotton-ball puffs that burst outwards, swell and shrink away. */
export function poof(scene, position, color = 0xffffff) {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const p = spawn(scene, position, POOF, i % 3 ? CELL.ball : CELL.cloud, i % 4 === 3 ? 0xffffff : color); if (!p) return;
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, sp = rnd(2.2, 4.4);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(1.4, 3.6); p.drag = 5; p.rise = 0.35;
    p.life = rnd(0.45, 0.62); p.s = i % 3 ? rnd(0.17, 0.27) : rnd(0.32, 0.42); p.spin = rnd(-1.5, 1.5); p.y += 0.25;
  }
}
const HOT = [0xffffff, 0xfff3b0, 0xffd34d, 0xffb02e];
/** Fast glowing streaks (call repeatedly while wrenching). */
export function sparks(scene, position) {
  for (let i = 0; i < 9; i++) {
    const p = spawn(scene, position, SPARK, CELL.streak, HOT[i % 4]); if (!p) return;
    const a = Math.random() * 6.283, sp = rnd(2.2, 5.4);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(1.5, 5); p.fall = 14; p.floor = 0.02;
    p.life = rnd(0.22, 0.44); p.s = rnd(0.085, 0.13); p.c2 = linear(i % 2 ? 0xff7a2e : 0xf26b5b);
  }
}
const PARTY = [0xf26b5b, 0xf6c453, 0x2a9d8f, 0x5aa9e6, 0x9b8fd4, 0xfff6e6, 0x8fd1b0, 0xe98fb0];
/** Celebration: paper scraps shot up, tumbling down, lying about for a moment. size: larger scraps where the camera is far away. */
export function confetti(scene, position, size = 1) {
  for (let i = 0; i < 46; i++) {
    const p = spawn(scene, position, PAPER, CELL.paper, PARTY[i % 8]); if (!p) return;
    const a = Math.random() * 6.283, sp = rnd(1.2, 4.4);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(5, 9.5); p.drag = 2.4; p.fall = 6; p.floor = 0.03 + (i % 8) * 0.003;
    p.life = rnd(1.8, 2.7); p.s = rnd(0.13, 0.22) * size; p.w = i % 3 ? 0.62 : 0.34; p.a = rnd(0, 6.28); p.d = rnd(0, 6.28); p.rot = rnd(0, 6.28); p.spin = rnd(4, 10); p.y += 0.3;
  }
}
/** Spray-paint mist in `hex`: call 20 to 30 times a second while a gun sprays, `pos` at the nozzle, `dir` = where it points (default +z). A short cone, gone 0.4 s after the last call. */
export function mist(scene, pos, hex = 0xffffff, dir) {
  let x = 0, y = 0, z = 1; if (dir && Number.isFinite(dir.x)) { const l = Math.hypot(dir.x, dir.y ?? 0, dir.z) || 1; x = dir.x / l; y = (dir.y ?? 0) / l; z = dir.z / l; }
  for (let i = 0; i < 2; i++) {
    const p = spawn(scene, pos, SOFT, i ? CELL.soft : CELL.cloud, hex); if (!p) return;
    const sp = rnd(2.6, 4);
    p.vx = (x + rnd(-0.14, 0.14)) * sp; p.vy = (y + rnd(-0.14, 0.14)) * sp; p.vz = (z + rnd(-0.14, 0.14)) * sp; p.drag = 4.5;
    p.life = rnd(0.32, 0.44); p.s = i ? rnd(0.14, 0.2) : rnd(0.08, 0.12); p.grow = 3.6; p.op = i ? 0.8 : 0.42; p.spin = rnd(-2, 2); p.rot = rnd(0, 6.28);
  }
}
/** Soap bubbles: clumps that swell, drift up a little and pop. */
export function foam(scene, pos) {
  for (let i = 0; i < 4; i++) {
    const p = spawn(scene, pos, FOAM, i < 3 ? CELL.foam : CELL.ball, i % 2 ? 0xe6f5fc : 0xffffff); if (!p) return;
    const a = Math.random() * 6.283, sp = rnd(0.2, 0.7);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(0.2, 0.7); p.drag = 2; p.rise = 0.15; p.op = 0.95;
    p.life = rnd(0.8, 1.3); p.s = i < 3 ? rnd(0.17, 0.27) : 0.07; p.grow = 1.7; p.spin = rnd(-0.6, 0.6); p.rot = rnd(0, 6.28);
  }
}
const GLINT = [0xffffff, 0xfff3b0, 0xd5f3ff, 0xffe27a];
/** A few four-point glints that rise and twinkle: polish, shine, premium moments. */
export function sparkle(scene, pos) {
  for (let i = 0; i < 4; i++) {
    const p = spawn(scene, pos, STAR, CELL.star, GLINT[i]); if (!p) return;
    p.vy = rnd(0.5, 1.2); p.life = rnd(0.55, 0.95); p.s = rnd(0.26, 0.46); p.a = rnd(0, 6.28); p.rot = rnd(-0.3, 0.3); p.spin = rnd(-1, 1);
    p.x += rnd(-0.3, 0.3); p.y += rnd(0, 0.4); p.z += rnd(-0.3, 0.3);
  }
}
const EARTH = [0xcbbf9f, 0xdccfb6, 0xbdb196];
/** A low cloud that rolls outwards along the ground and thins: builders, landings, hard stops. */
export function dust(scene, pos) {
  for (let i = 0; i < 6; i++) {
    const p = spawn(scene, pos, SOFT, CELL.cloud, EARTH[i % 3]); if (!p) return;
    const a = (i / 6) * 6.283 + Math.random() * 0.8, sp = rnd(0.6, 1.5);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = 0.1; p.drag = 2.8; p.rise = 0.25; p.op = 0.72;
    p.life = rnd(0.7, 1.1); p.s = rnd(0.24, 0.36); p.grow = 2.2; p.spin = rnd(-0.8, 0.8); p.y = Math.max(0.1, pos.y);
  }
}
const WATER = [0x8fd0ee, 0xbfe6f6, 0xffffff, 0x5aa9e6];
/** A ring spreading on the ground and drops thrown up that fall back. */
export function splash(scene, pos) {
  const o = spawn(scene, pos, RING, CELL.ring, 0x9ad6f0);
  if (o) { o.life = 0.5; o.s = 1.9; o.op = 0.9; o.y = Math.max(0.03, pos.y) + 0.02; }
  for (let i = 0; i < 10; i++) {
    const p = spawn(scene, pos, DROP, CELL.ball, WATER[i % 4]); if (!p) return;
    const a = Math.random() * 6.283, sp = rnd(0.5, 1.8);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(2.4, 4.6); p.fall = 12; p.life = 1.2; p.s = rnd(0.07, 0.12); p.y = Math.max(0.05, pos.y + 0.05);
  }
}

// ------------------------------------------------------------------ rain
// Streaks on a world-fixed lattice that wraps around the spot the camera looks at: rain falls where the camera is without
// ever sliding along with it. Roofs hide the drops below them by themselves.
const N = 220, RW = 18, RD = 30, RH = 16, FALL = 13, TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2 - 0.12));
const storm = { s: null, seed: null, level: 0, want: 0, cam: null, parent: null, t: 0 };
/** Storm rain on or off, fading. opts: { scene, camera, intensity 0..1 (0.7) }. Safe to call every frame. */
export function rain(on, opts = {}, fallback = null) {
  storm.cam = opts.camera || null;
  const to = opts.scene || storm.parent || fallback;
  if (!storm.s) {
    if (!on) return;
    storm.s = new Sprites(N, 'rain'); storm.seed = Float32Array.from({ length: N * 4 }, (_, i) => [RW, RH, RD, 0.4][i % 4] * Math.random() + (i % 4 === 3 ? 0.8 : 0));
    const c = linear(0x8cc0e0); for (let i = 0; i < N; i++) storm.s.put(i, _m.identity(), CELL.streak, c[0], c[1], c[2], 0.9);
    storm.s.mesh.renderOrder = 3; storm.s.mesh.instanceColor.needsUpdate = storm.s.fx.needsUpdate = true;
  }
  storm.want = on ? Math.max(0, Math.min(1, opts.intensity ?? 0.7)) : 0;
  if (on && to && storm.s.mesh.parent !== to) { storm.parent = to; to.add(storm.s.mesh); }
}
function tickRain(dt, camera) {
  const { s, seed } = storm; if (!s || (!storm.want && !s.mesh.parent)) return;
  storm.level += (storm.want - storm.level) * Math.min(1, dt * 1.5);
  if (storm.level < 0.01 && !storm.want) { s.mesh.removeFromParent(); storm.level = 0; return; }
  const cam = storm.cam || camera; cam.getWorldDirection(_back);
  const t = -cam.position.y / Math.min(-0.2, _back.y), lx = cam.position.x + _back.x * t, lz = cam.position.z + _back.z * t, n = Math.min(N, Math.round(N * storm.level));
  storm.t += dt; _s.set(1.35, 0.24, 1);
  for (let i = 0; i < n; i++) {
    const x = seed[i * 4], y = seed[i * 4 + 1], z = seed[i * 4 + 2];
    _p.set(x + RW * Math.floor((lx - RW / 2 - x) / RW + 1), ((((y - storm.t * FALL * seed[i * 4 + 3]) % RH) + RH) % RH) + 0.2, z + RD * Math.floor((lz - RD / 2 - z) / RD + 1));
    _m.compose(_p, TILT, _s).toArray(s.mesh.instanceMatrix.array, i * 16);
  }
  s.done(n, false);
}
/** For tests: how many bits are flying, how many meshes exist. */
export const stats = () => ({ live: live.length, meshes: batches.length });
