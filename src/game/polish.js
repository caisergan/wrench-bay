// The cloth: polishing a car by hand (project cars: project-steps.js, the Platinum Club: club-table.js). Which side somebody stands at, the step up to
// the panel while the stick rests, and the light that runs along a finished side. Sides as in model.setGloss: 0 front, 1 the car's left, 2 back, 3 right.
import { clamp } from './util.js';

/** Where p is, seen from a car: { side: 0..3 or -1 when farther than reach from the paint, lx (to its left), lz (ahead), ox, oz (outside its box) }. */
export function panelAt(p, pos, yaw, D, reach, out = {}) {
  const dx = p.x - pos.x, dz = p.z - pos.z, s = Math.sin(yaw), c = Math.cos(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
  out.lx = lx; out.lz = lz; out.ox = Math.abs(lx) - D.width / 2; out.oz = Math.abs(lz) - D.length / 2;
  out.side = Math.max(out.ox, out.oz) < reach ? (out.oz > out.ox ? (lz > 0 ? 0 : 2) : lx > 0 ? 1 : 3) : -1;
  return out;
}
const nx = (side) => (side === 1 ? 1 : side === 3 ? -1 : 0), nz = (side) => (side === 0 ? 1 : side === 2 ? -1 : 0);
/** The stick rests: they step up to the panel q.side (arm: this far from it) and look at it, so the cloth is on the paint. */
export function stepUp(pl, q, yaw, D, arm) {
  const { side, lx, lz } = q, s = Math.sin(yaw), c = Math.cos(yaw), X = nx(side), Z = nz(side), far = (side % 2 ? q.ox : q.oz) - arm, k = clamp(-far * 5, -0.9, 0.9);
  const ax = side % 2 ? 0 : clamp(lx, -D.width * 0.4, D.width * 0.4) - lx, az = side % 2 ? clamp(lz, -D.length * 0.44, D.length * 0.44) - lz : 0;      // not past the corner
  const mx = X * k + clamp(ax * 5, -0.9, 0.9), mz = Z * k + clamp(az * 5, -0.9, 0.9);
  if (Math.abs(far) > 0.04 || ax || az) pl.drift = { x: mx * c + mz * s, z: -mx * s + mz * c };
  pl.face = { x: pl.pos.x - (X * c + Z * s), z: pl.pos.z - (-X * s + Z * c) };
}
/** A place beside the middle of a side, `off` metres from the paint: { x, z, yaw } (yaw: looking at it). along -1..1: towards its ends. */
export function spotAt(pos, yaw, D, side, off, along = 0, out = {}) {
  const s = Math.sin(yaw), c = Math.cos(yaw), X = nx(side), Z = nz(side), a = side % 2 ? D.width / 2 + off : D.length / 2 + off, u = along * (side % 2 ? D.length : D.width) * 0.44;
  const lx = X * a + (side % 2 ? 0 : u), lz = Z * a + (side % 2 ? u : 0);
  out.x = pos.x + lx * c + lz * s; out.z = pos.z - lx * s + lz * c; out.yaw = Math.atan2(-(X * c + Z * s), -(-X * s + Z * c));
  return out;
}

/** On foot round a car that stands along x or z, never through it: over the corners of a box about it. c: its middle. near: that much inside the box
 *  one may stand (at the paint with a cloth) without the way being cut off. */
export function roundCar(at, c, to, X = 1.5, Z = 2.15, near = 0.42) {
  const P = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(([x, z]) => ({ x: c.x + x, z: c.z + z }));
  const hit = (a, b) => { for (let i = 1; i < 12; i++) { const k = i / 12; if (Math.abs(a.x + (b.x - a.x) * k - c.x) < X - near && Math.abs(a.z + (b.z - a.z) * k - c.z) < Z - near) return true; } return false; };
  let best = [], bd = 1e9;
  if (hit(at, to)) for (let i = 0; i < 4; i++) for (const d of [1, -1]) for (let n = 0; n < 4; n++) {
    const pts = Array.from({ length: n + 1 }, (_, q) => P[(i + d * q + 8) % 4]); if (hit(at, pts[0]) || hit(pts[n], to)) continue;
    let len = 0, p = at; for (const q of [...pts, to]) { len += Math.hypot(q.x - p.x, q.z - p.z); p = q; }
    if (len < bd) { bd = len; best = pts; }
  }
  return [...best, to].map((p) => ({ x: p.x, z: p.z }));
}

/** A side is done: the light runs along it from one end to the other. */
export class Glints {
  constructor(ctx) { this.ctx = ctx; this.list = []; }
  run(pos, yaw, D, side) {
    const s = Math.sin(yaw), c = Math.cos(yaw), n = side % 2 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 0.9, q = side % 2 ? [nx(side) * D.width * 0.5, -u * D.length] : [u * D.width, nz(side) * D.length * 0.5];
      this.list.push({ t: i * 0.055, x: pos.x + q[0] * c + q[1] * s, y: 0.85, z: pos.z - q[0] * s + q[1] * c });
    }
  }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const g = this.list[i]; if ((g.t -= dt) > 0) continue; this.list.splice(i, 1); this.ctx.fx.sparkle(g); } }
}
