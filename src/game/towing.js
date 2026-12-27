// Towing maths for rescue.js (TOWN.md 4.5 point 3): a car whose front axle hangs on a tow truck's hitch and whose rear
// wheels roll on the road, behind whoever drives the truck (player or dispatcher).
//   F = hitch (world xz, from the truck's pose and the hitch's local z at TOW_BOOM)
//   R = F - unit(F - R_prev) * Lh        rear axle pulled along (Lh = horizontal axle distance at setTowed(1))
//   heading clamped to RESCUE.maxArticulation of the truck's heading (never folds into the truck, also reversing or
//   pivoting on the spot); then the car swings out of other cars (the box it is drawn as, room.js) and two circles of it
//   (middle, rear) are pushed out of static obstacles and the bounds, so scraping a wall drags the car along it instead of
//   through it. Where it cannot swing out of the way the truck may not go on: fits(), asked by PlayerVehicle.collide.
//   Car group: yaw = heading, position = F - forward * dims.ax (the front axle stays at local z = ax in setTowed).
// No per-frame allocations; nothing changes while F stands still (no jitter at rest).
import * as THREE from 'three';
import { RESCUE } from '../config.js';
import { resolveCircle } from './collision.js';
import { angleDiff, clamp } from './util.js';
import { shapeOf, coreOf, coreOfCapsule, between, closing } from './room.js';
import { EASE } from './player.js';

const _c = new THREE.Vector3(), ROOM = 3e-4, LOOSE = 0.3;      // m: deeper than before by so much is nothing; the truck was held fast by it for seconds: so deep it may scrape along
const hitchCache = new WeakMap();   // truck model -> Map(boom * 1000 -> { y, z })

/** Local position (y, z) of a tow truck model's hitch at boom value k (measured once per model and k). */
export function hitchLocal(model, k) {
  let m = hitchCache.get(model);
  if (!m) { m = new Map(); hitchCache.set(model, m); }
  const key = Math.round(k * 1000);
  let r = m.get(key);
  if (r) return r;
  if (!model?.hitch || !model.setBoom) r = { y: 0.5, z: -2.0 };
  else {
    const prev = model.rescueBoom ?? 0;
    model.setBoom(k);
    r = { y: model.hitch.position.y, z: model.hitch.position.z };
    model.setBoom(prev);
  }
  m.set(key, r);
  return r;
}

const liftCache = new WeakMap();
/** The truck as it is drawn while it tows: its body, and the bar of the wheel-lift under the car (it sticks out on both sides). */
function liftShapes(truck, boom) {
  const model = truck.model; let r = liftCache.get(model); if (r) return r; r = [truck.shape];
  if (model?.setBoom && model.hitch) {
    const prev = model.rescueBoom ?? 0; model.setBoom(boom); const body = shapeOf(truck.group, 0, 0, -2.1, 9), bar = shapeOf(truck.group, 0, 0, -9, -2.3); model.setBoom(prev);
    if (body) r = [{ ...truck.shape, back: Math.min(truck.shape.back, body.back) }]; if (bar) r.push({ ...bar, round: 0.1 });
  }
  liftCache.set(model, r); return r;
}

/** Set a truck model's wheel-lift (remembered on the model so measuring can put it back). */
export function setBoom(model, k) {
  if (!model?.setBoom) return;
  model.rescueBoom = k;
  model.setBoom(k);
}

export class Tow {
  /** truck: PlayerVehicle; model: the towed car's model API (dims, group, setTowed ...). */
  constructor(ctx, truck, model, boom) {
    this.ctx = ctx; this.truck = truck; this.model = model;
    const d = model.dims;
    this.ax = d.ax; this.L = d.length; this.W = d.width;
    const span = d.ax - d.axR, c = (d.wheelRF ?? d.wheelR) - d.wheelR, lift = d.towLift ?? 0.42;
    const A = Math.hypot(c, span);
    this.Lh = Math.sqrt(Math.max(0.04, A * A - (c + lift) * (c + lift)));
    this.half = Math.max(0, this.L / 2 - this.W / 2);
    this.shape = shapeOf(model.group, this.W, this.L); this.me = coreOf(this.shape, 0, 0, 0); this.near = []; this.n = 0; this.short = 0; this.at = { x: 0, z: 0, h: 0 };      // short: metres it would be deeper in somebody after the last solve()
    this.boom = boom;                       // the lift value the hitch hangs at while towing
    this.hz = hitchLocal(truck.model, boom).z;
    this.hzModel = truck.model;
    this.Fx = 0; this.Fz = 0; this.Rx = 0; this.Rz = 0; this.h = 0;
    this.lastFx = NaN; this.lastFz = NaN; this.lastYaw = NaN;
    this.speed = 0;
    this.pos = new THREE.Vector3();           // car centre (= model origin)
    this.capsule = { ax: 0, az: 0, bx: 0, bz: 0, r: this.W / 2, owner: truck, vx: 0, vz: 0 };      // vx, vz: how its tail moves (it goes wide in a bend: others see it coming)
    this.mover = { pos: this.pos, radius: this.L / 2, hidden: false, owner: this };
  }

  /** The car stands at (x, z) heading yaw; its front axle is on the hitch. */
  place(x, z, yaw) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    this.h = yaw;
    this.Fx = x + sx * this.ax; this.Fz = z + sz * this.ax;
    this.Rx = this.Fx - sx * this.Lh; this.Rz = this.Fz - sz * this.Lh;
    this.lastFx = this.lastFz = this.lastYaw = NaN;
    this.apply();
  }

  clampH(h, yaw) {
    const max = RESCUE.maxArticulation ?? 1.25;
    const d = angleDiff(yaw, h);
    return d > max ? yaw + max : d < -max ? yaw - max : h;
  }

  truckShapes() { return liftShapes(this.truck, this.boom); }
  /** Metres of air to a car near by when it hangs at (Fx, Fz) with heading h (negative = inside). */
  air(e, Fx, Fz, h) { return between(coreOf(this.shape, Fx - Math.sin(h) * this.ax, Fz - Math.cos(h) * this.ax, h, this.me), e.b).d - e.full; }
  /** The heading it takes when the hitch is at (Fx, Fz). Nobody it touches is pressed deeper than before; who came too close is left gently. */
  solve(Fx, Fz, yaw, dt) {
    const T = this.truck, ctx = this.ctx, caps = ctx.capsules, near = this.near, x = this.pos.x, z = this.pos.z, reach = this.L / 2 + 1 + Math.hypot(Fx - this.Fx, Fz - this.Fz); let n = 0;
    if (!T.playerIn || !ctx.player.wayOut.soft) for (let i = 0; i < caps.length; i++) {
      const c = caps[i], m = reach + c.r + Math.hypot(c.bx - c.ax, c.bz - c.az) / 2; if (c.owner === T || Math.abs((c.ax + c.bx) / 2 - x) > m || Math.abs((c.az + c.bz) / 2 - z) > m) continue;
      const e = near[n] ||= { b: null, full: 0, d0: 0, lim: 0 }; e.b = coreOfCapsule(c, e.b || undefined); e.full = e.b.r + this.me.r; e.d0 = Math.min(0, this.air(e, this.Fx, this.Fz, this.h)); e.lim = e.d0; if (e.d0 < 0) { const q = between(this.me, e.b); e.lim = Math.min(0, e.d0 + (EASE + Math.min(8, closing(c, q))) * dt); } n++;
    }
    this.n = n; let h = this.clampH(Math.atan2(Fx - this.Rx, Fz - this.Rz), yaw);
    for (let round = 0; round < 2; round++) {
      for (let k = 0; k < 6 && n; k++) {
        let worst = 5e-5, e = null; for (let i = 0; i < n; i++) { const m = near[i].lim - this.air(near[i], Fx, Fz, h); if (m > worst) { worst = m; e = near[i]; } } if (!e) break;
        const g = (this.air(e, Fx, Fz, h + 0.01) - this.air(e, Fx, Fz, h - 0.01)) / 0.02; if (Math.abs(g) < 0.15) break; h = this.clampH(h + clamp(worst / g, -0.25, 0.25), yaw);
      }
      const h0 = h; h = this.offWalls(Fx, Fz, h, yaw); if (h === h0 || !n) break;
      // between a wall and somebody: no deeper in the wall than it was will do, else no way at all would be left
      if (round && this.lack(Fx, Fz, h) > ROOM && this.wallAt(Fx, Fz, h0) <= this.wallAt(this.Fx, this.Fz, this.h) + 1e-3) h = h0;
    }
    this.short = this.lack(Fx, Fz, h); this.at.x = Fx; this.at.z = Fz; this.at.h = h; return h;
  }
  /** How deep it is in somebody there (at = { x, z, h } of the last solve). */
  inside(at) { let m = 0; for (let i = 0; i < this.n; i++) m = Math.max(m, -this.air(this.near[i], at.x, at.z, at.h)); return m; }
  /** Metres it would be deeper in somebody than it is. */
  lack(Fx, Fz, h) { let m = 0; for (let i = 0; i < this.n; i++) m = Math.max(m, this.near[i].d0 - this.air(this.near[i], Fx, Fz, h)); return m; }
  /** How deep its middle and rear circles are in walls. */
  wallAt(Fx, Fz, h) {
    let m = 0; for (let i = 0; i < 2; i++) { const di = this.ax + (i ? this.half : 0); _c.set(Fx - Math.sin(h) * di, 0, Fz - Math.cos(h) * di); const x = _c.x, z = _c.z; resolveCircle(_c, this.W / 2, this.ctx.obstacles, this.ctx.bounds, null, null); m = Math.max(m, Math.hypot(_c.x - x, _c.z - z)); } return m;
  }
  /** Would the car on the hook have room if the truck stood there? loose: a scrape will do. */
  fits(x, z, yaw, dt, loose = false) { this.solve(x + Math.sin(yaw) * this.hz, z + Math.cos(yaw) * this.hz, yaw, dt); return this.short < ROOM || (loose && this.inside(this.at) < LOOSE); }
  /** The car's middle and rear out of walls: the rear axle moves by the push, levered about F. */
  offWalls(Fx, Fz, h, yaw) {
    const ctx = this.ctx, r = this.W / 2;
    for (let pass = 0; pass < 2; pass++) {
      const sx = Math.sin(h), sz = Math.cos(h); let mx = 0, mz = 0, best = 0;
      for (let i = 0; i < 2; i++) {
        const di = this.ax + (i ? this.half : 0); if (di < 0.2) continue; const cx = Fx - sx * di, cz = Fz - sz * di; _c.set(cx, 0, cz); resolveCircle(_c, r, ctx.obstacles, ctx.bounds, null, null);
        const ddx = _c.x - cx, ddz = _c.z - cz, d2 = ddx * ddx + ddz * ddz; if (d2 > best) { best = d2; const k = this.Lh / di; mx = ddx * k; mz = ddz * k; }
      }
      if (best < 1e-8) break; h = this.clampH(Math.atan2(Fx - (Fx - sx * this.Lh + mx), Fz - (Fz - sz * this.Lh + mz)), yaw);
    }
    return h;
  }

  /** Follow the truck. Returns false when nothing moved (F still: no change at all). */
  update(dt) {
    const T = this.truck; T.towed = this;
    if (T.model !== this.hzModel) { this.hzModel = T.model; this.hz = hitchLocal(T.model, this.boom).z; }
    const yaw = T.yaw, Fx = T.pos.x + Math.sin(yaw) * this.hz, Fz = T.pos.z + Math.cos(yaw) * this.hz;
    if (Fx === this.lastFx && Fz === this.lastFz && yaw === this.lastYaw) { this.speed = 0; this.capsule.vx = this.capsule.vz = 0; return false; }
    this.lastFx = Fx; this.lastFz = Fz; this.lastYaw = yaw;
    const R0x = this.Rx, R0z = this.Rz, h = this.solve(Fx, Fz, yaw, dt), Rx = Fx - Math.sin(h) * this.Lh, Rz = Fz - Math.cos(h) * this.Lh;
    // the rear wheels roll by how far the rear axle moved along the car
    this.speed = dt > 0 ? ((Rx - R0x) * Math.sin(h) + (Rz - R0z) * Math.cos(h)) / dt : 0;
    if (dt > 0 && Math.hypot(Rx - R0x, Rz - R0z) < 1.5) { const k = Math.min(1, dt * 12), c = this.capsule; c.vx += ((Rx - R0x) / dt - c.vx) * k; c.vz += ((Rz - R0z) / dt - c.vz) * k; }
    this.Fx = Fx; this.Fz = Fz; this.Rx = Rx; this.Rz = Rz; this.h = h;
    this.apply();
    return true;
  }

  /** Car group + capsule from F and the heading. */
  apply() {
    const sx = Math.sin(this.h), sz = Math.cos(this.h);
    const ox = this.Fx - sx * this.ax, oz = this.Fz - sz * this.ax;
    this.pos.set(ox, 0, oz);
    const g = this.model.group;
    g.position.set(ox, 0, oz);
    g.rotation.y = this.h;
    const c = this.capsule;
    c.ax = ox - sx * this.half; c.az = oz - sz * this.half;
    c.bx = ox + sx * this.half; c.bz = oz + sz * this.half;
  }
}
