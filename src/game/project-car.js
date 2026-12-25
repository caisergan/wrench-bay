// The cars behind project.js: the wreck on the lot that you push, on a lift and in a booth (ProjectCar, a facility's car with its own
// model and no owner, no patience, no bill), the yard man who rolls it to the gate, and a small driver for cars that move by themselves.
import * as THREE from 'three';
import * as M from '../models/index.js';
import { PROJECT, PLAYER } from '../config.js';
import { Car } from './cars.js';
import { resolveCircle } from './collision.js';
import { Walker } from './walker.js';
import { manoeuvre } from './roads.js';
import { angleDiff, clamp, damp, lerpAngle, detach } from './util.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const PU = PROJECT.push;
const AREA = { minX: -13.2, maxX: 9.6, minZ: -2.6, maxZ: 10.75 };        // it only rolls on the lot
const PUSH_ACT = M.createCharacter?.ACTIVITIES?.includes('push') ? 'push' : null;

/** Arms against a car: the people's own push movement when they have one, else the carrying arms and a lean. */
export function pushPose(ch, on) {
  if (PUSH_ACT) ch.setActivity(on ? PUSH_ACT : null, on ? { height: 0.7 } : undefined); else ch.setCarrying(on);
  ch.group.rotation.x = 0;
}

/** Make a project version of a facility's car class: Base = Car (garage) or the paint shop's own. */
export function projectCarClass(Base = Car) {
  return class ProjectCar extends Base {
    /** opts: { model, types, states?: ['need' | 'ready' | 'done'], sys: the project } */
    constructor(sys, opts) {
      super(sys, { look: opts.model.look, model: opts.model, problems: opts.types, maxJobs: 8 });
      this.project = opts.project; this.special = 'project';           // (never through the car wash)
      this.mode = 'parked';
      this.types = opts.types.slice();
      opts.states?.forEach((s, i) => { if (this.jobs[i]) this.jobs[i].state = s; });
      this.remaining = this.jobs.filter((j) => j.state !== 'done').map((j) => j.type);
      this.halfSeg = Math.max(0, (this.model.dims.length - this.model.dims.width) / 2);
      this.radius = this.model.dims.width / 2 + 0.02;
      this.capsule.r = this.model.dims.width / 2;
      this.dir = 1; this.ang = 0; this.idleT = 0; this.grabT = 0; this.untouched = 0; this.strain = 0;
      this.tag.setVisible(false);
    }
    updateCapsule() {
      const h = this.halfSeg ?? 0.6, sx = Math.sin(this.yaw) * h, sz = Math.cos(this.yaw) * h, c = this.capsule;
      c.ax = this.pos.x - sx; c.az = this.pos.z - sz; c.bx = this.pos.x + sx; c.bz = this.pos.z + sz;
    }
    /** The wreck keeps its look while it is worked on: the damage of a customer's car does not apply. */
    jobDone(j) {
      j.state = 'done'; j.progress = 0; j.claim = null;
      const i = this.remaining.indexOf(j.type); if (i >= 0) this.remaining.splice(i, 1);
      this.jobsDirty = true;
      this.project.jobDone(this, j);
    }
    /** The bubble holds four pictures and this one needs six: it shows what is still open. */
    updateTag() {
      if (!this.tag.visible || Base !== Car) { super.updateTag(); return; }
      if (this.jobsDirty) this.open = null;
      super.updateTag();
      if (!this.open) { this.open = this.jobs.filter((j) => j.state !== 'done').slice(0, 4); this.tag.setJobs(this.open); }
    }
    /** How much a mechanic should rather do something else: customers first, until this one has waited too long. */
    crewLast() { return this.untouched > PROJECT.crewAfter ? -70 : 100; }

    // ------------------------------------------------------------ pushing
    canPush() { return this.mode === 'parked' && !this.lift; }
    pushStart(ch) {
      const pl = this.ctx.player.pos;
      this.ch = ch; this.dir = 1; this.idleT = 0; this.speed = 0; this.strain = 0;
      this.ang = angleDiff(this.yaw + Math.PI, Math.atan2(pl.x - this.pos.x, pl.z - this.pos.z));    // 0 = at the tail
      pushPose(ch, true);
      this.project.onPush(this, true);
    }
    pushEnd() { if (this.ch) { pushPose(this.ch, false); this.ch = null; } this.speed = 0; this.wheelSpeed = 0; this.vx = this.vz = 0; this.project.onPush(this, false); }
    /**
     * One step of pushing: the stick says where to. The player walks round to the end that has to be pushed (the tail, or the nose
     * when it has to go straight back), then the car gets rolling slowly: it is heavy, turns only while it rolls and runs on a little.
     */
    pushStep(dt, inp, group) {
      if (this.mode !== 'driven') return;
      const on = inp.mag > 0.05, want = on ? Math.atan2(inp.x, inp.z) : 0;
      if (on) {
        const off = Math.abs(angleDiff(this.yaw, want));
        if (this.dir > 0 ? off > 2.35 : off < 1.75) this.dir = -this.dir;
        this.idleT = 0;
      } else this.idleT += dt;
      const goal = this.dir > 0 ? 0 : Math.PI, left = angleDiff(this.ang, goal);
      this.ang += clamp(left, -6 * dt, 6 * dt);
      const ready = Math.abs(left) < 0.45;
      let e = 0, target = 0;
      if (on && ready) {
        e = angleDiff(this.yaw + (this.dir > 0 ? 0 : Math.PI), want);
        target = this.dir * PU.speed * Math.min(1, inp.mag * 1.15) * (Math.abs(e) > 1 ? 0.5 : 1);
      }
      const acc = on ? (Math.sign(target) === Math.sign(this.speed || target) ? PU.accel : PU.accel * 2) : 2.4;
      this.speed += clamp(target - this.speed, -acc * dt, acc * dt);
      const k = Math.min(1, Math.abs(this.speed) / PU.speed);
      if (on && ready) this.yaw += clamp(e, -PU.turn * dt * (0.25 + 0.75 * k), PU.turn * dt * (0.25 + 0.75 * k));
      const px = this.pos.x, pz = this.pos.z, f0 = Math.sin(this.yaw), f1 = Math.cos(this.yaw);
      this.pos.x += f0 * this.speed * dt; this.pos.z += f1 * this.speed * dt;
      this.collide();
      const real = ((this.pos.x - px) * f0 + (this.pos.z - pz) * f1) / dt;
      if (Math.abs(real) < Math.abs(this.speed)) this.speed = Math.sign(this.speed) * Math.max(Math.abs(real), Math.abs(this.speed) - 10 * dt);
      this.vx = (this.pos.x - px) / dt; this.vz = (this.pos.z - pz) / dt;
      this.wheelSpeed = this.speed;
      this.group.rotation.y = this.yaw;
      // the pusher: on a rounded way round the car
      const h = this.model.dims.length / 2 + 0.44, w = this.model.dims.width / 2 + 0.36, a = this.ang + Math.PI;
      const lx = Math.sin(a) * w, lz = Math.cos(a) * h;
      group.position.set(this.pos.x + lx * f1 + lz * f0, 0, this.pos.z - lx * f0 + lz * f1);
      group.rotation.y = lerpAngle(group.rotation.y, Math.atan2(this.pos.x - group.position.x, this.pos.z - group.position.z), damp(14, dt));
      if (this.idleT > 0.8 && Math.abs(this.speed) < 0.05) { this.pushEnd(); this.mode = 'parked'; this.claim = null; this.ctx.player.letGo(); }
    }
    collide() {
      const f0 = Math.sin(this.yaw) * this.halfSeg, f1 = Math.cos(this.yaw) * this.halfSeg, p = this.pos;
      for (let pass = 0; pass < 2; pass++) {
        _a.set(p.x + f0, 0, p.z + f1); _b.set(p.x - f0, 0, p.z - f1);
        const ax = _a.x, az = _a.z, bx = _b.x, bz = _b.z;
        resolveCircle(_a, this.radius, this.ctx.obstacles, AREA, this.ctx.capsules, this);
        resolveCircle(_b, this.radius, this.ctx.obstacles, AREA, this.ctx.capsules, this);
        const d = [_a.x - ax, _b.x - bx], e = [_a.z - az, _b.z - bz];
        const dx = Math.abs(d[0]) > Math.abs(d[1]) ? d[0] : d[1], dz = Math.abs(e[0]) > Math.abs(e[1]) ? e[0] : e[1];
        if (!dx && !dz) break;
        p.x += dx; p.z += dz;
      }
    }
    /** Walking up to it and leaning against it is enough. */
    wantsGrab(dt) {
      const pl = this.ctx.player, c = this.capsule;
      const vx = c.bx - c.ax, vz = c.bz - c.az, L2 = vx * vx + vz * vz || 1, t = clamp(((pl.pos.x - c.ax) * vx + (pl.pos.z - c.az) * vz) / L2, 0, 1);
      const dx = c.ax + vx * t - pl.pos.x, dz = c.az + vz * t - pl.pos.z, d = Math.hypot(dx, dz);
      this.beside = pl.onFoot && d < c.r + PLAYER.radius + PU.reach;
      const inp = this.project.stick(), into = inp.mag > 0.3 && (dx * inp.x + dz * inp.z) / (d || 1) > 0.45;
      this.grabT = this.beside && into && d < c.r + PLAYER.radius + 0.14 ? this.grabT + dt : 0;
      return this.grabT > 0.14;
    }

    // ------------------------------------------------------------ per frame
    update(dt) {
      if (this.mode === 'snap' && this.ch) this.pushEnd();
      super.update(dt);
      if (this.mode !== 'lift') return;
      // touched: somebody works, brings something or stands here
      let done = 0; for (const j of this.jobs) done += j.state === 'done' ? 3 : j.state === 'ready' ? 1 + j.progress : j.incoming ? 0.5 : 0;
      const waiting = this.fac.cars.lane.length > 0 && !this.fac.bays.capturableCount();
      if (done !== this.seen || this.lift?.playerHere || !waiting) { if (done !== this.seen || this.lift?.playerHere) this.untouched = 0; this.seen = done; } else this.untouched += dt;
    }
    /** Out of the facility's hands. The model stays in the world: somebody else (vehicle, turntable) takes it. */
    hand() {
      if (this.ch) this.pushEnd();
      this.mode = 'gone';
      const F = this.fac.cars, i = F.list.indexOf(this), k = this.ctx.allCars.indexOf(this);
      if (i >= 0) F.list.splice(i, 1);
      if (k >= 0) this.ctx.allCars.splice(k, 1);
      if (this.lift?.car === this) this.lift.release(this);
      this.tag.remove();
      return this.model;
    }
  };
}

// ------------------------------------------------------------------ the yard man
/** Way of a wreck from a stand to the kerb in front of the gate: backwards out of the gate, tail to the east, nose to the west. */
export function gateWay(from) {
  const K = PROJECT.kerb, lat = from.x - K.gateX;
  const steps = [], z1 = K.z - K.turnR, R = 2.6;
  let along = 0;
  const first = Math.abs(lat) > 0.05 ? Math.max(0, Math.min(0.9, z1 - from.z - 2 * R)) : 0;          // straight first: past the boards of the next stand
  if (first) steps.push(['line', first]);
  if (Math.abs(lat) > 0.05) { const r = Math.max(R, Math.abs(lat) / 2 + 0.05); steps.push(['s', lat, r]); along = Math.sqrt(Math.max(0, r * r - (r - Math.abs(lat) / 2) ** 2)) * 2; }
  steps.push(['line', Math.max(0, z1 - from.z - along - first)], ['arc', K.turnR, Math.PI / 2]);
  let m = manoeuvre({ x: from.x, z: from.z, h: Math.PI }, steps, { back: true });
  steps.push(['line', Math.max(0, K.x - m.end.x)]);
  return manoeuvre({ x: from.x, z: from.z, h: Math.PI }, steps, { back: true });
}

const MAN = { role: 'mechanic', shirt: 0x7c5a3b, outfit: 'overalls', outfitColor: 0x6b6f52, pants: 0x6b6f52, hat: 'cap', hatColor: 0xb8482c, beard: true, hair: 0x6b5a4a, skin: 0xdba57e, shoe: 0x3a2d24 };
export class YardMan extends Walker {
  constructor(ctx, x, z) {
    const ch = M.createCharacter(MAN);
    super(ch);
    this.ctx = ctx; this.speed = 2.4;
    this.pos.set(x, 0, z); this.idleYaw = 0;
    ctx.root.add(this.group);
  }
  update(dt) { this.step(dt); }
  dispose() { detach(this.group); }
}

// ------------------------------------------------------------------ cars that move by themselves on the lot
/**
 * Script step for PlayerVehicle: along pts [{ x, z }], forward or in reverse, waits for people and cars in its way, but never for ever.
 * opts: { reverse, speed, restYaw, ignore: car, onDone }.
 */
export function cruiseStep(ctx, pts, { reverse = false, speed = 3.6, restYaw = null, patience = 7, onDone = null } = {}) {
  const path = pts.map((p) => ({ x: p.x, z: p.z }));
  let v = 0, held = 0, free = 0;
  const inWay = (veh, ux, uz) => {
    const look = veh.length / 2 + 1.1 + v * 0.5, hit = (o, r) => { const dx = o.x - veh.pos.x, dz = o.z - veh.pos.z, a = dx * ux + dz * uz; return a > 0.3 && a < look + r && Math.abs(dx * uz - dz * ux) < veh.width / 2 + r; };
    if (ctx.player.onFoot && hit(ctx.player.pos, 0.4)) return true;
    for (const c of ctx.allCars) if (c.mode !== 'gone' && c.mode !== 'lift' && c.mode !== 'snap' && c.mode !== 'ready' && hit(c.pos, 0.85)) return true;
    for (const m of ctx.movers) if (!m.hidden && !m.owner?.capsule && m.owner !== veh && m.truck !== veh && hit(m.pos, m.radius ?? 1)) return true;
    // vehicles and the town's traffic by their real shape: who drives in the other lane is not in the way
    for (const c of ctx.capsules) { const o = c.owner; if (o === veh || !o || o.fac || o.truck === veh || (o.driver !== undefined && o.mode === 'parked')) continue; for (const k of [0, 0.5, 1]) { const dx = c.ax + (c.bx - c.ax) * k - veh.pos.x, dz = c.az + (c.bz - c.az) * k - veh.pos.z, a = dx * ux + dz * uz; if (a > 0.3 && a < look + c.r && Math.abs(dx * uz - dz * ux) < veh.width / 2 + c.r + 0.06) return true; } }
    return false;
  };
  return {
    kind: 'fn',
    fn(dt, veh) {
      const wp = path[0];
      if (!wp) { veh.speed = 0; veh.wheelSpeed = 0; veh.vx = veh.vz = 0; if (restYaw !== null) veh.yaw = restYaw; onDone?.(veh); return true; }
      const dx = wp.x - veh.pos.x, dz = wp.z - veh.pos.z, d = Math.hypot(dx, dz), last = path.length === 1;
      if (d < (last ? 0.05 : 0.9)) { path.shift(); return false; }
      const ux = dx / d, uz = dz / d, face = Math.atan2(ux, uz) + (reverse ? Math.PI : 0);
      free -= dt;
      const stop = free <= 0 && inWay(veh, ux, uz);
      held = stop ? held + dt : 0;
      if (held > patience) { free = 1.6; held = 0; }
      const align = clamp((Math.cos(angleDiff(veh.yaw, face)) + 0.35) / 1.35, 0.2, 1);
      const vt = stop ? 0 : Math.min(speed * align, last ? Math.sqrt(2 * 3 * d) + 0.12 : speed);
      v += clamp(vt - v, -9 * dt, 4 * dt);
      const s = Math.min(d, v * dt);
      veh.pos.x += ux * s; veh.pos.z += uz * s;
      const rest = last && d < 0.8 && restYaw !== null ? restYaw : face;
      veh.yaw = lerpAngle(veh.yaw, rest, damp(last && d < 0.8 ? 5 : 6.5, dt) * Math.min(1, v / 0.8));
      veh.speed = v; veh.wheelSpeed = reverse ? -v : v; veh.vx = ux * v; veh.vz = uz * v;
      return false;
    },
  };
}
