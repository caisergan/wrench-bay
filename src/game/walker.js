// Waypoint-following character wrapper with smooth speed and facing. Used by customers, helpers, cashier.
import { damp, lerpAngle } from './util.js';

export class Walker {
  constructor(ch, speed, yaw = 0) {
    this.ch = ch; this.group = ch.group; this.pos = ch.group.position;
    this.speed = speed; this.cur = 0; this.yaw = yaw; this.targetYaw = yaw; this.idleYaw = null;
    this.path = []; this.sitting = false;
    this.group.rotation.y = yaw;
  }
  setPath(p) { this.path = p; }
  get arrived() { return this.path.length === 0; }

  /** A car that drives crosses the next step: wait for it (never longer than 2.5 s, so nobody gets stuck). */
  giveWay(dt, cars, laneZ = null) {
    const w = this.path[0];
    this.hurry = 1;
    // one that comes right at us: out of its way, to the side we are on
    for (const c of cars) {
      const dx = this.pos.x - c.pos.x, dz = this.pos.z - c.pos.z;
      if (Math.abs(dx) > 3.4 || Math.abs(dz) > 3.4 || Math.abs(c.speed) < 0.3) continue;
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), side = dx * k - dz * s, on = (dx * s + dz * k) * (c.speed < 0 ? -1 : 1);
      if (Math.abs(side) > 1.02 || on < -1.6 || on > 1.7 + Math.abs(c.speed) * 0.22) continue;
      const q = (side < 0 ? -1 : 1) * Math.min(1.05 - Math.abs(side), 5 * dt);
      this.pos.x += k * q; this.pos.z -= s * q;
      if (laneZ !== null && this.pos.z > laneZ - 1.05) this.pos.z = Math.min(this.pos.z, Math.max(laneZ - 1.05, this.pos.z - 6 * dt));      // not into the next car in the lane
      return true;
    }
    if (this.wayMine > 0) this.wayMine -= dt; else if (this.wayT > 2.5) this.wayMine = 3;      // (waited for one that stands: past it now, it is not coming)
    if (!w || (this.wayT || 0) > 2.5) { if (this.wayT) this.wayT = Math.max(0, this.wayT - dt * (w ? 0.4 : 9)); return false; }
    const dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, 0.75), x = this.pos.x + dx / d * r, z = this.pos.z + dz / d * r;
    for (const c of cars) {
      // somebody is getting in or pulls out of the lane: not past its nose now (whoever is there already hurries on)
      if ((c.mode === 'boarding' || c.mode === 'valet' || c.mode === 'driven') && !(this.wayMine > 0 && Math.abs(c.speed) < 1)) {
        const inWay = (px, pz) => Math.abs(px - c.pos.x) < 1.7 && pz < c.pos.z && pz > c.pos.z - 3.6;
        if (inWay(this.pos.x, this.pos.z)) this.hurry = 1.8;
        else if (inWay(x, z)) { this.wayT = (this.wayT || 0) + dt; return true; }
      }
      if (Math.abs(c.pos.x - x) > 4 || Math.abs(c.pos.z - z) > 4 || Math.abs(c.speed) < 0.3) continue;
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), ex = x - c.pos.x, ez = z - c.pos.z, side = ex * k - ez * s, go = c.speed < 0 ? -1 : 1, on = (ex * s + ez * k) * go;
      if (Math.abs(side) < 1.1 && on > -1.5 && on < 1.8 + Math.abs(c.speed) * 0.5) { this.wayT = (this.wayT || 0) + dt; return true; }
    }
    return false;
  }

  /** Advance along the path. Returns true when there is nothing left to walk to. */
  step(dt) {
    if (this.sitting) { this.ch.update(dt, 0); return true; }
    let moving = false;
    while (this.path.length) {
      const w = this.path[0];
      const dx = w.x - this.pos.x, dz = w.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) { this.path.shift(); continue; }
      moving = true;
      this.cur += (this.speed * (this.hurry || 1) - this.cur) * damp(10, dt);
      const s = Math.min(d, this.cur * dt);
      this.pos.x += (dx / d) * s; this.pos.z += (dz / d) * s;
      this.targetYaw = Math.atan2(dx, dz);
      break;
    }
    if (!moving) {
      this.cur += (0 - this.cur) * damp(12, dt);
      if (this.idleYaw !== null) this.targetYaw = this.idleYaw;
    }
    this.yaw = lerpAngle(this.yaw, this.targetYaw, damp(12, dt));
    this.group.rotation.y = this.yaw;
    this.ch.update(dt, Math.min(1, this.cur / 2.4));
    return this.path.length === 0;
  }
}
