// Cars: entity (AI driving, jobs, patience, job bubble), spawner, drop-off lane queue and the way out.
// One car system per facility (fac.cars); every car of every facility is also in ctx.allCars (collision, yielding).
//
// Car modes:
//   arriving   street -> carEntry -> drop-off lane slot          (in sys.lane)
//   queued     waiting in the lane (rolls forward when the lane shuffles; enterable when stopped)  (in sys.lane)
//   boarding   the player / valet is hopping in
//   driven     the player drives it with the joystick
//   valet      the valet drives it to a reserved bay (AI path)
//   snap       tweening onto a bay (lifts.js)
//   lift       on a bay (lifts.js runs raise / work / lower, or the facility's own sequence)
//   ready      finished, waiting for its departure slot (exitGap)
//   reversing  straight back from the bay to the exit lane
//   toPickup   forward along the exit lane to pickupStop
//   waitOwner  at pickupStop until the owner hops in (4 s max; longer while a far owner walks over: owner.farWalk)
//   exiting    carExit -> despawn
//   (add-ons) fac.hooks.leave(fac, car) may take a leaving car instead of 'exiting' (wash.js: wash* modes);
//             car.holding = true marks a car stopped on purpose (cars behind wait for it, they never ghost through)
//   gone
// Facility code may add its own modes; the car only drives itself in the modes above (`custom` = someone else
// moves it, like 'driven').
import * as THREE from 'three';
import { createCar, createZoneRing } from '../models/index.js';
import { ECONOMY, CAR, PLAYER } from '../config.js';
import { ui } from '../ui/index.js';
import { circleHitsBoxes } from './collision.js';
import { gapTo, intoPlayer } from './room.js';
import { createCrossing } from './crossing.js';
import { seatOwner } from './owners.js';
import { HAND } from './getin.js';
import { LaneKeeper, besideTow, bodyAhead, byPlayer, comes, comesOut, follow, middle, queueOf, reversing, roadAt, waitsToJoin, roundable, solid, STAND, DRIVE_GAP, turnsAcross, waitsFor } from './passing.js';
import { Tag, damp, lerpAngle, angleDiff, clamp, detach } from './util.js';

const ACCEL = 6.5, BRAKE = 10;
const HALF_SEG = (CAR.length - CAR.width) / 2;   // capsule half segment along the car
const CAP_R = CAR.width / 2;
const PICKUP_WAIT = 4, GIVE = 7, GAP = 3.15, LOT = 10.5, DOWN = 10.3;      // LOT: z, from there on it is the street; DOWN: z where the way in waits while a wreck is set down at its end
const AWAY = 10;                         // s with the stick at rest at a wheel: the player has put the phone down
const FAR_PICKUP_WAIT = 30;   // owner.farWalk (walking over from the lounge annex): wait while they come
let uid = 0;
const _w = { x: 0, z: 0 };
const GIVES = new Set(['arriving', 'queued', 'valet', 'reversing', 'toPickup', 'exiting', 'offerIn']);      // modes in which it drives by itself (drive())
const near = [], STILL = new Set(['lift', 'snap', 'driven', 'gone']);      // (onWay: the player's car has rules of its own, clearRoad)
const NUDGE = 0.5;      // m/s: the player's car is in the way and nobody else can do anything about it: it is moved aside, bumper to bumper
const LINE = CAR.width / 2 + CAR.length / 2 + 0.15;      // backing off a lift: so far before the middle of the exit lane our tail is still out of everybody's way
/** It stands there for a reason and drives on by itself. */
const stays = (o) => o.holding || o.mode === 'waitOwner';

export class Car {
  constructor(sys, opts = {}) {
    const fac = sys.fac;
    this.sys = sys; this.fac = fac; this.ctx = sys.ctx; this.id = ++uid;
    this.opts = opts;
    const look = opts.look || fac.h('rollLook', opts);
    this.look = look;
    this.vip = !!look.vip;
    this.tier = fac.h('tier', look);
    this.payMult = opts.payMult || 1;       // e.g. rescue x2.5 (repairPayout { mult })
    this.model = opts.model || createCar(look);     // (a project car brings its own along: project-car.js)
    this.group = this.model.group;
    this.pos = this.group.position;
    const types = (opts.problems && opts.problems.length ? opts.problems : fac.h('rollJobs', opts, look)).slice(0, opts.maxJobs || 4);
    this.types = types;
    this.jobs = types.map((type) => ({ type, state: 'need', progress: 0, claim: null, incoming: false }));
    this.remaining = types.slice();
    if (!opts.model) this.model.setProblems(this.remaining);

    this.mode = 'arriving';
    this.yaw = Math.PI / 2;
    this.speed = 0; this.vx = 0; this.vz = 0;
    this.path = []; this.reverse = false; this.restYaw = null; this.maxSpeed = ECONOMY.carSpeed;
    this.slotX = null;
    this.patience = 1; this.patienceMax = 1; this.patienceOn = false; this.patienceGone = false;
    this.owner = null; this.ownerIn = false; this.lift = null; this.claim = null;
    this.enterT = 0; this.queuedT = 0; this.readyT = 0; this.waitT = 0;
    this.blockT = this.jamT = 0; this.blockedBy = null; this.ghostT = 0; this.ghostBy = 'all'; this.honked = false;
    this.keeper = null; this.bodyT = this.throughT = this.backT = this.giveT = this.gaveT = this.leanT = this.letIn = this.truckWait = this.letT = this.nudgeT = 0;      // on a street (passing.js)
    this.asks = this.gaveBack = false; this.askT = 0; this.roundT = 0;      // the player is shut in: we make room; at the edge of the exit lane
    this.wheelSpeed = 0;
    this.jobsDirty = true; this.patShown = -1;
    this.tagUp = 0; this.turnUp = 0; this.tagHop = 0;      // the bubble makes room: for a look at the nose, for the ring round the player; a hop
    this.capsule = { ax: 0, az: 0, bx: 0, bz: 0, r: CAP_R, owner: this };
    this.tag = new Tag({ text: '', kind: 'job' }, 2.05);
    this.tag.setVip(this.vip);
    this.tag.setVisible(false);
    this.ring = null;
    this.group.rotation.y = this.yaw;
    sys.ctx.root.add(this.group);
  }

  get finished() { for (const j of this.jobs) if (j.state !== 'done') return false; return true; }
  /** First job still waiting for its part (not in flight) of `type`; prefers jobs claimed by `who` or nobody. */
  findNeed(type, who = null, allowOthers = true) {
    let fallback = null;
    for (const j of this.jobs) {
      if (j.state !== 'need' || j.incoming || j.type !== type) continue;
      if (j.claim === who || j.claim === null) return j;
      if (allowOthers && !fallback) fallback = j;
    }
    return fallback;
  }
  firstReady() { for (const j of this.jobs) if (j.state === 'ready') return j; return null; }
  /** Nose position (engine bay) in world space, used as the target for delivered parts and sparks. */
  nose(out, up = 0.9) {
    return out.set(this.pos.x + Math.sin(this.yaw) * 0.95, this.pos.y + up, this.pos.z + Math.cos(this.yaw) * 0.95);
  }

  startPatience() {
    if (this.patienceOn || this.patienceGone) return;
    this.patienceMax = this.fac.h('patience', this);
    this.patience = this.patienceMax;
    this.patienceOn = true;
  }

  markJobsDirty() { this.jobsDirty = true; }

  /** Job finished: update damage on the model. */
  jobDone(job) {
    job.state = 'done'; job.progress = 0; job.claim = null;
    const i = this.remaining.indexOf(job.type);
    if (i >= 0) this.remaining.splice(i, 1);
    this.model.setProblems(this.remaining);
    this.jobsDirty = true;
  }

  // ------------------------------------------------------------ AI driving
  setPath(points, { reverse = false, restYaw = null, maxSpeed = ECONOMY.carSpeed } = {}) {
    this.path = points; this.reverse = reverse; this.restYaw = restYaw; this.maxSpeed = maxSpeed;
    this.blockT = 0;
  }

  /** Who stands in my way along (ux, uz)? Returns the blocker (car, 'player', 'ped') or null. */
  findBlocker(ux, uz) {
    // nobody squeezes through people, nor through a town car that stands before us in the same line, however long it has stood (it waits as we do; only one that comes towards us or across may be stuck for good)
    const held = (o) => o.pass !== this && (o.ped || (o.owner?.legs && Math.sin(o.owner.yaw) * ux + Math.cos(o.owner.yaw) * uz > 0.7));
    const free = this.ghostT > 0, all = free && this.ghostBy === 'all';      // squeezing past one customer, or the player on foot: everybody else still counts
    const px = this.pos.x, pz = this.pos.z;
    const look = 3.15 + this.speed * 0.22;
    const list = this.ctx.allCars, lot = pz < LOT && pz > -12, far = GAP + (this.speed * this.speed) / 15; this.easeV = 99;
    if (!all && !this.sys.cross.goes(this)) for (let i = 0; i < list.length; i++) {      // (whoever goes over the exit lane: the ground is free, crossing.js)
      const o = list[i];
      if (o === this || (free && o === this.ghostBy) || o.mode === 'gone' || o.mode === 'snap' || o.mode === 'lift' || o.mode === 'ready' || o.mode === 'driven') continue;      // (the player's car: by its real shape, clearRoad(); nobody squeezes past it)
      const dx = o.pos.x - px, dz = o.pos.z - pz;
      const along = dx * ux + dz * uz;
      if (along < 0.3 || along > Math.max(look, far)) continue;
      const lat = Math.abs(dx * uz - dz * ux);
      if (along > look || (lot && along > GAP && lat < 1)) { if (lat < 1) this.easeV = Math.min(this.easeV, Math.sqrt(Math.max(0, o.speed * (Math.sin(o.yaw) * ux + Math.cos(o.yaw) * uz)) ** 2 + 15 * (along - GAP))); continue; }      // (braked for in time: bumper to bumper there is a hand's breadth left)
      if (lat < 1.5) return o;
    }
    const pl = this.ctx.player;
    if (!(free && (all || this.ghostBy === 'player')) && pl && pl.onFoot) {
      const dx = pl.pos.x - px, dz = pl.pos.z - pz;
      const along = dx * ux + dz * uz;
      if (along > 0.2 && along < 2.1 && Math.abs(dx * uz - dz * ux) < 1.05) return 'player';
    }
    // other moving things (player vehicles, towed cars, traffic, people on a crossing): { pos, radius, ped? } in ctx.movers
    const mv = this.ctx.movers;
    for (let i = 0; i < mv.length; i++) {
      const o = mv[i];
      if (o.ignore === this || o.hidden || (free && (!held(o) || o.owner === this.ghostBy)) || solid(o.owner)) continue;      // (a truck and what hangs on it: by their real shape, clearRoad())
      const ped = held(o), dx = o.pos.x - px, dz = o.pos.z - pz;
      const along = dx * ux + dz * uz;
      const r = o.radius ?? 1;
      // round a corner, out of a drive or into one: whoever is in the street right behind the corner is in the way as well
      if (ped && this.path.length > 1 && (this.mode === 'exiting' ? Math.abs(uz) > 0.7 : this.mode === 'arriving' && uz > -0.3 && pz > 13.5)) { const w = this.path[0], n = this.path[1], l = Math.hypot(n.x - w.x, n.z - w.z) || 1; if (Math.hypot(w.x - px, w.z - pz) < 3.4 && Math.hypot(w.x + ((n.x - w.x) / l) * 1.9 - o.pos.x, w.z + ((n.z - w.z) / l) * 1.9 - o.pos.z) < 0.9 + r) return 'ped'; }
      if (ped && this.path.length === 1) {
        // a car pulling up short of the crossing (the pickup stop) needn't wait for the people on it
        const w = this.path[0], rest = (w.x - px) * ux + (w.z - pz) * uz;
        if (along > rest + CAR.length / 2 + r) continue;
      }
      if (along > 0.2 && along < look + r * 0.5 && Math.abs(dx * uz - dz * ux) < 0.85 + r) { this.pedBy = o.owner; return ped ? 'ped' : 'player'; }
    }
    return null;
  }

  /** Where our middle will be d metres on: along the lane, round the corners of the path. */
  wayPoint(d, out, st) {
    const p = this.path, K = this.keeper; let x = this.pos.x, z = this.pos.z, i = 0;
    if (st) { const l = Math.min(d, Math.max(0, K.rest)), v = K.at(l), a = K.r.axis === 'x'; x = a ? x + l * K.r.dir : v; z = a ? v : z + l * K.r.dir; d -= l; i = 1; if (d <= 0 || !p[1]) { if (a) x += d * K.r.dir; else z += d * K.r.dir; out.x = x; out.z = z; return out; } }
    for (; i < p.length; i++) { const dx = p[i].x - x, dz = p[i].z - z, l = Math.hypot(dx, dz); if (l < 1e-4) continue; if (d <= l || i === p.length - 1) { out.x = x + (dx / l) * Math.min(d, l); out.z = z + (dz / l) * Math.min(d, l); return out; } d -= l; x = p[i].x; z = p[i].z; }
    out.x = x; out.z = z; return out;
  }
  /** A truck, a car on its hook, one broken down at the kerb: the speed that keeps us behind it, calmly. */
  clearRoad(dt, vt, st) {
    if (st) vt = Math.min(vt, besideTow(this.ctx, this, CAR.length / 2)); this.onStreet = st; this.wayFn ||= (d, out) => this.wayPoint(d, out, this.onStreet);
    if (this.throughT > 0) { this.throughT -= dt; this.bodyT = 0; return Math.min(vt, this.creep ? 2 : 99); }
    const B = bodyAhead(this.ctx, this, this.wayFn, CAR.length / 2, CAP_R, 4.5 + this.speed * (this.speed / 7 + 0.5), this.bodyT > 12 ? 0.22 : 0);
    this.bodyBy = B.who; this.leanT = !B.who ? Math.max(0, this.leanT - 2 * dt) : this.speed > 0.5 ? 0 : this.leanT + dt; if (!B.who) { this.bodyT = 0; this.bodyHonk = false; return vt; }
    const round = st && !(this.keeper.out && this.keeper.passes) && roundable(B.who), keep = round ? STAND - (clamp(B.v, 0, 3) / 3) * (STAND - DRIVE_GAP) : 0.7, v = Math.min(vt, follow(B.d, B.v, keep));
    if (v > 0.4 || this.speed > 0.4) { this.bodyT = 0; return v; }
    this.bodyT += dt; const w = B.who, own = !!w.fac;      // own: a customer's car, the player drives it
    // across both lanes for no reason: one honk, after a while. Nose to nose: two steps back
    if (this.bodyT > (own ? 2 : 5) && !this.bodyHonk && byPlayer(w) && !this.ctx.rescue?.calls?.some((c) => c.state === 'hooking' || c.state === 'dropping')) { this.bodyHonk = true; this.ctx.sfxAt('honk', this.pos); }
    if (st && this.bodyT > 2.5 && (B.d < (round ? 2.7 : 1.2) || this.keeper.cramped) && !(this.backT > 0)) { if (this.freeBehind()) this.backT = 1.7; else this.tail?.askBack?.(1); }
    // (nose to nose with the player off the street: the same, now and then)
    // (leanT: also while they wriggle to and fro. The line behind a valet makes room first, as it does for the player)
    // held up on ground it has claimed: it gives the ground back, or the exit lane waits for us, the player for the exit lane, and we for the player
    // (none of this for a car that was left standing: one goes round it or past it, below)
    if (byPlayer(w) && this.ctx.player.standT > AWAY) this.leanT = 0;
    if (this.leanT > 3.5 && (this.mode === 'valet' || this.mode === 'offerIn') && this.sys.cross.goes(this) && this.pos.z > this.fac.L.exitLaneZ + 1) { this.sys.cross.done(this); this.asks = this.gaveBack = true; this.askT = 2; }
    // it cannot turn off and has its ground (off a lift, out of the lane): the player at the stick is pushed aside, slowly, as long as their car has room to go
    if (own && !st && this.ctx.player.restT < 1 && this.leanT > (this.reverse ? 2 : 6) && B.d < 0.5) { this.nudgeT = 0.3; return Math.min(vt, NUDGE); }
    this.gaveT -= dt; if (!st && this.leanT > 3.5 && B.d < 1 && this.gaveT <= 0 && !(this.backT > 0)) { if (this.freeBehind()) { this.gaveT = 8; this.goBack(1.6); } else if (this.tail?.mode === 'queued') this.sys.shove = 3; else this.tail?.askBack?.(1); }
    if (this.bodyT > 3 && byPlayer(w)) this.makeRoom(dt, w);
    if (own && !st && !this.reverse && this.bodyT > 1.5 && w.speed < 0.4 && (this.roundT -= dt) <= 0) { this.roundT = 0.5; if (this.goRound(w)) { this.bodyT = 0; return 1; } }
    if (byPlayer(w) && this.bodyT > 6 && this.ctx.player.standT > AWAY && !st) { this.throughT = 3; this.creep = true; return 0; }      // left standing with the player in it, and there is no way round: past it at walking pace
    this.creep = false; if (this.bodyT > 12 && !this.ctx.near(this.pos, 2.5) && !this.ctx.near(w.pos || w.mover?.pos || this.pos, 1)) this.throughT = 2.5;       // the last way out, where nobody looks
    return 0;
  }
  /** Real rules at the drives: who turns across the other lane, or comes out of a drive, lets the cars on the street go by (another customer, a truck). For `GIVE` seconds; after that a smaller gap will do, but never before the nose of somebody who comes. */
  giveWay(dt, vt, st) {
    if (st && this.letIn < 12) { const d = waitsToJoin(this.ctx, this.keeper.r, this.keeper.u); if (d < 99) { this.letIn += dt; this.waits = 1; return Math.min(vt, follow(Math.max(0, d - 4), 0, 0, 5)); } }
    const p = this.path, n = p[1]; if (!n || this.reverse) { if (!n) this.giveT = 0; return vt; } const long = this.giveT > GIVE; let rest = 99, r = null, lat = 0, u0 = 0;
    if (st) { const K = this.keeper; r = K.r; if (K.rest > 7 || Math.abs(K.lat - K.lane) > 0.6) return vt; const w = r.axis === 'x' ? n.z : n.x, side = Math.sign(w - K.lane), other = r.lanes[r.lanes[0] < middle(r) === K.lane < middle(r) ? 1 : 0]; if (Math.abs(w - K.lane) < 0.5 || side !== Math.sign(other - K.lane)) return vt; rest = K.rest - 1.35; lat = other; u0 = K.u + K.rest;
      if (!long && K.rest > 1.6 && comesOut(this.ctx, r, u0, side)) { if (K.rest < 6) { this.giveT += dt; this.waits = 1; } return Math.min(vt, follow(Math.max(0, K.rest - 4.6), 0, 0, 5)); } }
    else {
      // (out of the wash the last bend comes before the street: the place where the way enters it is the next but one)
      const e = p[2] && !roadAt(p[0].x, p[0].z) ? 1 : 0, a = p[e], b = p[e + 1]; r = roadAt(a.x, a.z); if (!r || roadAt(this.pos.x, this.pos.z) || (r.axis === 'x' ? Math.abs(b.z - a.z) : Math.abs(b.x - a.x)) > 0.5) return vt;
      // (they wait behind the pavement: people walk there)
      lat = r.axis === 'x' ? a.z : a.x; u0 = (r.axis === 'x' ? a.x : a.z) * r.dir; rest = Math.abs((r.axis === 'x' ? this.pos.z : this.pos.x) - middle(r)) - r.halfWidth - CAR.length / 2 - 0.85; if (rest < -0.5 || rest > 6) return vt;
    }
    if (rest < -0.3 || !(comes(this.ctx, r, this, lat, u0, long ? 1.2 : st ? (this.speed < 1.5 ? 2.3 : 1.5) : 1.9) || (!st && turnsAcross(this.ctx, r, this, lat, u0, Math.max(0, rest))))) { if (this.speed > 0.5) this.giveT = 0; return vt; }
    if (rest < 0.4) { this.giveT += dt; this.waits = 1; } return Math.min(vt, follow(rest, 0, 0, 5));
  }
  /** Does our way pass this car by (its real shape, the next 4 m)? */
  roomFor(o, st) { const q = _w; for (let d = 0.4; d < 5.4; d += 0.5) { this.wayPoint(d, q, st); if (gapTo(q.x, q.z, o.capsule) < CAP_R - 0.05) return false; } return true; }
  /** Truck or towed car leans on us and neither gets on: we roll aside at walking pace, as long as there is room. */
  makeRoom(dt, w) {
    const m = this.capsule, X = this.pos.x, Z = this.pos.z; for (const c of this.ctx.capsules) {
      if (c.owner !== w) continue; let d = 9, nx = 0, nz = 0; const sx = c.bx - c.ax, sz = c.bz - c.az, l = sx * sx + sz * sz || 1e-6;
      for (const k of [0, 0.5, 1]) { const x = m.ax + (m.bx - m.ax) * k, z = m.az + (m.bz - m.az) * k, t = clamp(((x - c.ax) * sx + (z - c.az) * sz) / l, 0, 1), dx = x - c.ax - sx * t, dz = z - c.az - sz * t, e = Math.hypot(dx, dz); if (e < d) { d = e; nx = dx / (e || 1); nz = dz / (e || 1); } }
      if (d > c.r + CAP_R + 0.12) continue; const x = X + nx * 0.6 * dt, z = Z + nz * 0.6 * dt, s = Math.sin(this.yaw) * HALF_SEG, k = Math.cos(this.yaw) * HALF_SEG;
      if (circleHitsBoxes(x + s, z + k, CAP_R - 0.05, this.ctx.obstacles) || circleHitsBoxes(x - s, z - k, CAP_R - 0.05, this.ctx.obstacles)) continue; if (this.ctx.capsules.some((o) => o.owner !== this && o.owner !== w && Math.abs(o.ax - x) < 6 && Math.abs(o.az - z) < 6 && [0, 1, -1].some((e) => { const g = gapTo(x + s * e, z + k * e, o); return g < CAP_R && g < gapTo(X + s * e, Z + k * e, o) - 1e-4; }))) continue; this.pos.x = x; this.pos.z = z;
    }
  }
  /** The player's car stands in our way and there is real room beside it: round it, a hand's breadth off, on the shorter side (rather not past the mouths of the lifts: somebody backs out of there). */
  goRound(o) {
    const p = this.path.filter((q) => !q.via), t = p[0]; if (!t) return false; const X = this.pos.x, Z = this.pos.z, l = Math.hypot(t.x - X, t.z - Z); if (l < 1) return false;
    const ux = (t.x - X) / l, uz = (t.z - Z) / l, c = o.capsule, cx = (c.bx - c.ax) / 2, cz = (c.bz - c.az) / 2, a = Math.abs(cx * ux + cz * uz) + c.r, b = Math.abs(cx * uz - cz * ux) + c.r, on = (o.pos.x - X) * ux + (o.pos.z - Z) * uz, w = (o.pos.x - X) * uz - (o.pos.z - Z) * ux; if (on < 0.3) return false;
    let best = null, cost = 1e9; for (const side of [1, -1]) for (const more of [0.14, 0.5]) {
      const off = w + side * (b + CAP_R + more), at = (d) => ({ x: X + ux * d + uz * off, z: Z + uz * d - ux * off, via: true }), k = Math.abs(off) + more + (this.fac.L.exitLaneZ !== undefined && Z > this.fac.L.exitLaneZ - 1 && at(on).z < this.fac.L.exitLaneZ - 1.4 ? 2 : 0), way = [at(Math.max(0.5, on - a - 0.5))]; if (on + a + 0.8 < l) way.push(at(on + a + 0.8)); if (k < cost && Math.abs(off) + more < 3.6 && this.isClear([...way, t])) { best = way; cost = k; }
    }
    if (!best || !this.sys.cross.round(this, [this.pos, ...best, t])) return false; this.path = [...best, ...p]; return true;
  }
  /** Is this way free of everything solid, by real shapes, from our nose to our tail? (Whom we touch already: not nearer.) */
  isClear(way) {
    const r = CAP_R + 0.06, me = this.capsule, now = (c) => Math.min(gapTo(me.ax, me.az, c), gapTo(me.bx, me.bz, c), gapTo(this.pos.x, this.pos.z, c)), pl = this.ctx.player; let x = this.pos.x, z = this.pos.z, first = true;
    for (const q of way) {
      const l = Math.hypot(q.x - x, q.z - z), n = Math.ceil(l / 0.3), ux = (q.x - x) / (l || 1), uz = (q.z - z) / (l || 1);
      for (let i = 1; i <= n; i++) for (const k of [0, HALF_SEG, -HALF_SEG]) {
        const on = (l * i) / n + k; if (first && on < 0) continue; const u = x + ux * on, v = z + uz * on; if (circleHitsBoxes(u, v, r, this.ctx.carObstacles)) return false;
        for (const c of this.ctx.capsules) if (c.owner !== this) { const g = gapTo(u, v, c); if (g < r && g < now(c) - 0.01) return false; }
        for (const m of this.ctx.movers) if (m.ped && !m.hidden && Math.hypot(m.pos.x - u, m.pos.z - v) < CAP_R + (m.radius ?? 0.4)) return false; if (pl.onFoot && Math.hypot(pl.pos.x - u, pl.pos.z - v) < CAP_R + 0.5) return false;
      } x = q.x; z = q.z; first = false;
    } return true;
  }
  /** Backing off a lift: up to the edge of the exit lane, over it only when our whole place there is free (crossing.js). -> how fast */
  backOut() {
    const L = this.fac.L, z = L.exitLaneZ, rest = z - LINE - this.pos.z; if (rest > 2.6 || rest < -0.3) return 99;
    const x = this.path[this.path.length - 1].x; return this.sys.cross.ask(this, [{ x: this.pos.x, z: z - 0.6 }, { x, z: z + 0.65 }, { x: x - 0.65, z }, { x: x + 0.65, z }]) ? 99 : follow(Math.max(0, rest), 0, 0, 5);
  }
  /** Asks for the ground of its way over the exit lane (crossing.js). Whoever was held up on it has given it back and asks only now and then: nobody waits for him meanwhile. */
  mayGo(dt) {
    // (... and it does not stand with its nose in the exit lane meanwhile, or that waits for us and we for it: back out of it, the line behind makes room)
    const L = this.fac.L, c = this.capsule; if (this.gaveBack && this.backT <= 0 && this.pos.z > L.exitLaneZ + 0.8 && Math.min(c.az, c.bz) < L.exitLaneZ + 2 * CAP_R + 0.12) { if (this.freeBehind()) this.backT = 0.4; else if (this.tail?.mode === 'queued') this.sys.shove = 3; }
    if (this.gaveBack && (this.askT -= dt) > 0) return false; if (this.sys.cross.ask(this, [this.pos, ...this.path])) { this.gaveBack = false; return true; }
    if (this.gaveBack) { this.sys.cross.done(this); this.askT = 1.5; } return false;
  }
  /** Two stand in each other's way and neither gets past the other: the later one of the line (or whoever has room behind) backs up a little, then the other one goes. */
  roomAgain(o) {
    if (this.backT > 0 || o.backT > 0 || this.speed > 0.1 || this.sys.cross.goes(this)) return;
    if (o.rail) { if (this.jamT < 1.5) return; if (o.canBack()) o.askBack(1); else if (this.freeBehind()) this.goBack(1.2); else { this.tail?.askBack?.(1); o.tail?.askBack?.(1); } return; }      // (a town car: it goes first)
    const l = this.sys.lane, a = l.indexOf(this), b = l.indexOf(o), later = !this.reverse !== !o.reverse ? this.reverse : a >= 0 && b >= 0 ? a > b : this.id > o.id;      // (who backs off a lift rolls forward again)
    if (!later && this.jamT < 2.5) return; if (this.freeBehind()) this.goBack(1.2); else if (this.jamT > 2) this.tail?.askBack?.(1);
  }
  /** Two steps back; out of a bend it comes back the way it went. */
  goBack(sec) { this.backT = sec; if (!this.reverse && this.path.length && !this.path[0].via && !this.keeper?.r) this.path.unshift({ x: this.pos.x, z: this.pos.z, via: true }); }
  /** Metres to the first car on our way by its real shape, round the bends as well (99 = none in `far`; wayBy = who). Whom we touch already is in the way only if we would get deeper. */
  onWay(far, st) {
    this.wayBy = null; const q = _w, X = this.pos.x, Z = this.pos.z; near.length = 0; if (this.ghostT > 0 && this.forced) return 99;
    for (const c of this.ctx.capsules) { const o = c.owner; if (o === this || !(o?.fac || o?.rail) || STILL.has(o.mode) || Math.abs((c.ax + c.bx) / 2 - X) > far + 4.2 || Math.abs((c.az + c.bz) / 2 - Z) > far + 4.2) continue; near.push(c);
      // (somebody crosses our way at speed: seen where he will be in half a second as well. One of the two only, or both stop: whoever drives straight along a street goes first, else the one who was there first)
      if (!st && o.fac && o.speed > 1 && !o.reverse && Math.abs(Math.sin(o.yaw - this.yaw)) > 0.5 && (o.onStreet || this.id > o.id)) { const l = o.speed * 0.55, x = Math.sin(o.yaw) * l, z = Math.cos(o.yaw) * l; near.push({ ax: c.ax + x, az: c.az + z, bx: c.bx + x, bz: c.bz + z, r: c.r, owner: o, now: 0 }); } }
    if (!near.length) return 99;
    this.wayPoint(HALF_SEG, q, st); for (const c of near) c.now = Math.min(CAP_R - 0.05, gapTo(q.x, q.z, c) - 0.004);
    for (let d = 0.2; d <= far; d += 0.25) { this.wayPoint(d + HALF_SEG, q, st); for (const c of near) if (gapTo(q.x, q.z, c) < c.now) { this.wayBy = c.owner; return d - 0.2; } } return 99;
  }
  /** Somebody before us in the street wants to back up and we stand in their way: we go first, or ask whoever stands behind us. */
  askBack(n) { if (n > 5 || this.speed > 0.1 || this.backT > 0 || !this.path.length || this.reverse || this.sys.cross.goes(this)) return; if (this.freeBehind()) this.goBack(1.7); else this.tail?.askBack?.(n + 1); }
  /** The player cannot get on because of us (room.js, MakeRoom): two steps back and a moment's patience, or whoever stands behind us first. -> somebody makes room */
  giveGround(n) {
    if (n > 7 || !GIVES.has(this.mode) || this.holding || (this.mode === 'reversing' && this.sys.cross.goes(this))) return false;      // (off its lift and out over the exit lane: it has to get out of there, and nudges)
    if (this.backT > 0) return true; const L = this.fac.L;
    if (this.speed > 0.1) return true;
    // (the line backs up as one, and a valet does not leave its place in it backwards: the next one has moved up by then)
    if (L.exitLaneZ !== undefined && ((this.mode === 'queued' && this.sys.lane.includes(this)) || (this.mode === 'valet' && this.pos.z > L.queueLaneZ - 1.5))) { this.letT = 0; this.sys.openAt(this.ctx.player.wheelAt?.x); return true; }
    if (this.gaveN > 1) return false;      // (twice in a quarter of a minute is enough: then it keeps its place and drives on, or a thumb that wriggles about in the lane holds the whole garage)
    if (!this.freeBehind()) return this.tail?.giveGround?.(n + 1) || false; this.gaveN = (this.gaveN || 0) + 1; this.gaveW = 15;
    if (this.sys.cross.goes(this) && !this.reverse) { this.sys.cross.done(this); if (this.mode !== 'toPickup' && this.pos.z > L.exitLaneZ + 1) { this.asks = this.gaveBack = true; this.askT = 2; } }      // (the ground it had claimed is given back)
    if (!this.path.length) this.path = [{ x: this.pos.x, z: this.pos.z }]; this.goBack(n > 1 ? 2.3 : 1.7); this.letT = 3.5; return true;      // (further, when somebody before it has to follow)
  }
  /** At a wheel, thumb on the stick, that near? */
  playerNear(d) { const p = this.ctx.player, a = p.wheelAt; return !!a && p.restT < 1 && Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < d; }
  /** Nobody drives into what the player steers: a step from there to here that leads deeper into it is not made (room.js); if only its tail would swing into it, it drives on without turning for now. Past a car that was left standing: at walking pace (clearRoad). */
  keepOut(x0, z0, yaw0) { if (this.throughT > 0 || STILL.has(this.mode) || !intoPlayer(this.ctx, this, x0, z0, yaw0, this.nudgeT > 0 ? 0.1 : 0)) return; this.yaw = yaw0; if (!intoPlayer(this.ctx, this, x0, z0, yaw0)) return; this.pos.x = x0; this.pos.z = z0; this.shutT = 0.4; this.speed = this.vx = this.vz = this.wheelSpeed = 0; }
  freeBehind() {
    this.tail = null; const e = this.reverse ? -1 : 1, s = Math.sin(this.yaw) * e, c = Math.cos(this.yaw) * e, pl = this.ctx.player, folk = (p, r) => { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, on = -(dx * s + dz * c); return on > 0 && on < 3.6 + r && Math.abs(dx * c - dz * s) < CAP_R + r; };
    if ((pl.onFoot && folk(pl.pos, 0.4)) || this.ctx.movers.some((m) => m.ped && !m.hidden && !m.owner?.capsule && m.ignore !== this && folk(m.pos, m.radius ?? 0.4))) return false; for (const k of this.ctx.capsules) { if (k.owner === this) continue; for (const [x, z] of [[k.ax, k.az], [k.bx, k.bz]]) { const dx = x - this.pos.x, dz = z - this.pos.z, on = -(dx * s + dz * c); if (on > 0 && on < 4.4 && Math.abs(dx * c - dz * s) < CAP_R + k.r) { this.tail = k.owner; return false; } } } return true;
  }

  /** Follow this.path. Returns true when the path is done. */
  drive(dt) { const x = this.pos.x, z = this.pos.z, yaw = this.yaw, there = this.driveOn(dt); if (!there) this.keepOut(x, z, yaw); return there; }
  driveOn(dt) {
    let wp = this.path[0]; const K = this.keeper ||= new LaneKeeper(this, CAR.length / 2, CAR.width);
    if (this.backT > 0 && wp) { this.backT -= dt; this.speed = 0; this.vx = this.vz = 0; this.wheelSpeed = 0; if (this.freeBehind()) { const v = this.reverse ? 1.2 : -1.2; this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; this.wheelSpeed = v; } else this.backT = 0; return false; }      // (before the next place is looked at: the one it came from, goBack(), is right here still)
    let st = !!wp && !this.reverse && K.on(this.pos, wp);
    while (wp && this.path.length > 1 && (st ? K.rest + 0.5 : Math.hypot(wp.x - this.pos.x, wp.z - this.pos.z)) < (wp.via ? 0.5 : 1.2)) {      // (out of a street a little later: not across the nose of whoever waits there)
      this.path.shift(); wp = this.path[0]; st = !this.reverse && K.on(this.pos, wp);
    }
    // (the other lane is not free yet: straight on in ours and over later, as long as the way goes on along the street)
    if (st && K.wants && K.rest < 4 && this.path[1] && Math.abs(K.r.axis === 'x' ? this.path[1].z - wp.z : this.path[1].x - wp.x) < 0.05) { this.path.shift(); wp = this.path[0]; st = K.on(this.pos, wp); }
    if (!wp) { this.coast(dt); return true; }
    if (this.letT > 0) { if (!this.playerNear(20)) this.letT = 0; else if (this.speed < 0.15) { this.speed = 0; this.vx = this.vz = 0; this.wheelSpeed = 0; this.waits = 1; return false; } }      // (it has made room for the player: they go first)
    this.viaT = wp.via && this.speed < 0.1 ? (this.viaT || 0) + dt : 0;
    if (wp.via && (this.blockT > 1.5 || this.viaT > 2.5)) { this.viaT = 0; if (this.sys.cross.rounds(this)) this.sys.cross.done(this); this.path = this.path.filter((q) => !q.via); this.blockT = 0; this.roundT = 1; return false; }      // (somebody stands in the way round by now: back to the lane, and look again from there)
    const last = this.path.length === 1;
    let dx = wp.x - this.pos.x, dz = wp.z - this.pos.z;
    if (last && st && K.rest < 0.4) { this.path.shift(); return true; }      // (the end of the street, whichever lane it is in)
    if (st) {      // along the lane, not straight at the next place
      const n = this.path[1], x = K.r.axis === 'x'; K.think(dt, this.speed, this.maxSpeed, !!n && Math.abs((x ? n.z : n.x) - K.lane) > 0.5);
      const A = 2 + this.speed * 0.22, l = K.at(A) - K.lat; dx = x ? A * K.r.dir : l; dz = x ? l : A * K.r.dir;
    }
    const m = Math.hypot(dx, dz), d = st ? Math.max(0.05, K.rest) : m;
    if (last && !st && d < 0.45 && this.shutT > 0 && this.mode === 'reversing') { this.path.shift(); this.speed = this.vx = this.vz = 0; return true; }      // (the player stands on the last bit: from here on it drives forward)
    if (last && !st && d < 0.03) {
      this.pos.x = wp.x; this.pos.z = wp.z;
      this.path.shift();
      this.speed = 0; this.vx = this.vz = 0;
      return true;
    }
    const ux = dx / m, uz = dz / m;
    let vt = this.maxSpeed;
    if (last) vt = Math.min(vt, Math.sqrt(2 * BRAKE * 0.55 * d) + 0.1);
    else {
      const n = this.path[1];
      const nx = n.x - wp.x, nz = n.z - wp.z, nl = Math.hypot(nx, nz) || 1;
      const cos = (ux * nx + uz * nz) / nl;
      vt = Math.min(vt, 2.2 + 3.6 * Math.max(0, (cos + 1) / 2) + d * 1.4);
    }
    const moveYaw = Math.atan2(ux, uz);
    const faceYaw = this.reverse ? moveYaw + Math.PI : moveYaw;
    const align = Math.cos(angleDiff(this.yaw, faceYaw));
    vt *= clamp((align + 0.25) / 1.25, 0.14, 1);
    if (this.reverse) vt = Math.min(vt, this.maxSpeed * 0.62);
    if (this.reverse && (this.mode === 'reversing' || this.mode === 'ride')) vt = Math.min(vt, this.backOut());
    const cross = this.sys.cross, gap = (this.mode === 'toPickup' && !cross.rounds(this)) || (this.mode === 'valet' && !this.wentOver && !cross.goes(this) && !cross.rounds(this) && this.pos.z > this.fac.L.exitLaneZ - 2) ? cross.rest(this) : this.mode === 'reversing' && !cross.goes(this) ? cross.rest(this, true) : 99; if (gap < 99) vt = Math.min(vt, follow(gap, 0, 0, 5));      // (crossing.js)

    // (a wreck is set down at the end of the way in: until it has rolled into the line nobody comes nearer, or it cannot get out)
    const down = this.sys.setDown && (this.mode === 'arriving' || this.mode === 'offerIn') && !this.rescue && Math.abs(this.pos.x - this.fac.L.carEntry[0].x) < 1.4 ? this.pos.z - DOWN : -1; if (down > -0.3 && down < 6) { vt = Math.min(vt, follow(Math.max(0, down), 0, 0, 5)); if (down < 0.3) this.waits = 1; }

    // yield to whoever is in front of us; break deadlocks
    let b = this.findBlocker(ux, uz);
    if (!b && !cross.goes(this)) { const far = 0.7 + this.speed * 0.12 + (this.speed * this.speed) / 13, d = this.onWay(far, st), o = this.wayBy; if (o) { vt = Math.min(vt, follow(d, (o.speed || 0) * Math.cos((o.yaw || 0) - this.yaw), 0.1, 7)); if (d < 0.3) { if (o.fac) b = o; else { b = 'ped'; this.pedBy = o; } } } }
    if (b) {
      let go = false; const pass = (who, t, forced = false) => { this.ghostBy = who; this.ghostT = t; this.forced = forced; go = true; if (forced && this.ctx.near(this.pos, 1)) this.ctx.forced = (this.ctx.forced || 0) + 1; }, lot = this.pos.z < LOT && this.pos.z > -12 && !roadAt(this.pos.x, this.pos.z) && this.fac.L.exitLaneZ !== undefined;      // (the club has no exit lane)
      this.blockT = b.waits ? Math.min(this.blockT, 1) : this.blockT + dt;      // (behind somebody who waits for a reason: that is no jam)
      // each in the other's way: whoever has room goes, the other one waits; only when neither has any does one squeeze past (on the lot that is only where the truck sets a car down in the way in: crossing.js)
      const both = b !== 'player' && b !== 'ped' && b.blockedBy === this, late = this.jamT > (this.ctx.near(this.pos, 3) ? 60 : 12); this.jamT = this.speed < 0.15 ? this.jamT + dt : 0;      // (how long it has really stood: also behind somebody who waits for a reason, that reason may be us)
      if (both && this.jamT > 0.8 && !this.roomFor(b, st)) this.roomAgain(b); else if (!both && this.jamT > 3 + (this.id % 4) && !this.sys.cross.goes(this) && waitsFor(b === 'ped' ? this.pedBy : b, this) && this.backT <= 0 && !this.reverse && this.freeBehind()) this.goBack(1.2); if (both && this.ghostT <= 0 && b.ghostT <= 0 && (b.speed < 0.3 || this.id < b.id) && this.roomFor(b, st)) pass(b, 0.25);      // (one of the two, not both at once)
      if (b === 'player') {
        if (!this.honked && this.blockT > 0.35) { this.honked = true; this.ctx.sfxAt('honk', this.pos); }
        if (this.blockT > 1.2) pass('player', 1);
      } else if (b === 'ped') {
        // someone on a zebra crossing: wait, no honk, never ghost through (they keep walking, so no deadlock). A town car that waits for us as we wait for it: past it where there is room, else one of us backs up
        const o = this.pedBy; if (o?.rail && (o.by === this || o.blockedBy === this) && this.jamT > 0.8) { if (this.roomFor(o, st)) pass(o, 0.25); else this.roomAgain(o); }
      } else if (late && (both || !lot) && !stays(b) && !b.waits) pass(b, 1.6, true);   // the very last way out: twelve seconds where nobody looks, a minute in the picture (counted: ctx.forced). Never through a car held on purpose (at the pick-up stop, before the wash)
      if (!go) vt = 0;
    } else { this.blockT = this.jamT = 0; this.honked = false; vt = Math.min(vt, this.easeV); }
    this.waits = b === 'ped' || (b && b !== 'player' && stays(b)) || (down > -0.3 && down < 0.3) ? 1 : b?.waits > 0 && b.waits < 9 ? b.waits + 1 : 0;      // for people on a crossing, or behind somebody who does: no deadlock
    this.blockedBy = b && b !== 'player' && b !== 'ped' ? b : null;

    vt = this.giveWay(dt, this.clearRoad(dt, vt, st), st); if (this.bodyT > 0 || gap < 0.5) this.waits = 1; this.truckWait = queueOf(this.bodyT > 0, b === 'ped' ? this.pedBy : this.blockedBy);      // (whoever is behind us waits as well)
    const dv = vt - this.speed;
    this.speed += clamp(dv, -BRAKE * dt, ACCEL * dt);
    if (last && !st && d < 0.35) {
      // final approach: move straight onto the target, no overshoot
      const s = Math.min(d, Math.max(0.5, this.speed) * dt);
      this.pos.x += ux * s; this.pos.z += uz * s;
      this.vx = ux * this.speed; this.vz = uz * this.speed;
    } else {
      const k = damp(9, dt);
      this.vx += (ux * this.speed - this.vx) * k;
      this.vz += (uz * this.speed - this.vz) * k;
      this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;
    }
    const v = Math.hypot(this.vx, this.vz);
    if (v > 0.25) {
      const vy = Math.atan2(this.vx, this.vz) + (this.reverse ? Math.PI : 0);
      this.yaw = lerpAngle(this.yaw, vy, damp(7.5, dt));
    } else if (this.speed > 0.05 || this.pos.z < LOT) this.yaw = lerpAngle(this.yaw, faceYaw, damp(5, dt));      // (in the street one that stands does not turn on the spot. On the lot it lines up in the exit lane: crosswise it would shut the way behind it)
    this.wheelSpeed = this.reverse ? -this.speed : this.speed;
    return false;
  }

  /** Comes to a stop and waits as it stands: it does not turn on the spot. */
  stand(dt) { this.bodyT = 0; this.bodyBy = null; this.speed = Math.max(0, this.speed - BRAKE * dt); this.vx = Math.sin(this.yaw) * this.speed; this.vz = Math.cos(this.yaw) * this.speed; this.pos.x += this.vx * dt; this.pos.z += this.vz * dt; this.wheelSpeed = this.speed; }
  coast(dt) {
    this.speed = Math.max(0, this.speed - BRAKE * dt);
    this.vx = this.vz = 0;
    this.wheelSpeed = 0;
    if (this.restYaw !== null) this.yaw = lerpAngle(this.yaw, this.restYaw, damp(6, dt));
  }

  updateCapsule() {
    const sx = Math.sin(this.yaw) * HALF_SEG, sz = Math.cos(this.yaw) * HALF_SEG;
    const c = this.capsule;
    c.ax = this.pos.x - sx; c.az = this.pos.z - sz;
    c.bx = this.pos.x + sx; c.bz = this.pos.z + sz;
  }

  // ------------------------------------------------------------ per-frame
  update(dt) {
    if (this.ghostT > 0) this.ghostT -= dt; if (this.nudgeT > 0) this.nudgeT -= dt; if (this.shutT > 0) this.shutT -= dt; if (this.gaveW > 0 && (this.gaveW -= dt) <= 0) this.gaveN = 0; if (this.letT > 0) this.letT -= dt;
    const sys = this.sys, L = this.fac.L;
    switch (this.mode) {
      case 'arriving':
        if (this.drive(dt)) {
          this.mode = 'queued';
          this.restYaw = L.laneYaw;
          this.onFirstStop();
        }
        break;
      case 'queued':
        if (this.path.length) this.drive(dt); else this.coast(dt);
        this.queuedT = this.path.length ? 0 : this.queuedT + dt;
        // its owner is out already (a wreck passes, they were called for nothing): somebody from the yard moves it up
        if (!!this.path.length !== !!this.hand && this.owner && this.owner.state !== 'inCar') { this.hand = !this.hand; this.model.setDriver?.(this.hand ? HAND : null); }
        break;
      case 'valet':
        // (sits in the car and waits for the moment to drive over the exit lane in one go)
        if (this.asks) { this.waits = 1; if (this.backT > 0) { this.drive(dt); break; } if (!this.mayGo(dt)) { this.stand(dt); break; } this.asks = false; this.wentOver = true; }      // (wentOver: it has had its ground, from then on it does not stop in the middle for those who ask)
        if (this.pos.z < L.exitLaneZ - LINE) this.sys.cross.done(this);
        if (this.drive(dt) && this.onArrive) { const f = this.onArrive; this.onArrive = null; f(this); }
        break;
      case 'reversing':
        if (this.drive(dt)) {
          this.sys.cross.done(this); this.mode = 'toPickup';
          this.setPath([{ x: L.pickupStop.x, z: L.pickupStop.z }], { restYaw: Math.PI / 2 });
        }
        break;
      case 'toPickup':
        // (pushed out of the lane by the player: back to its middle first, not slanting past whoever waits at its edge)
        if (this.path.length === 1 && Math.abs(this.pos.z - this.path[0].z) > 0.25 && this.path[0].x - this.pos.x > 3 && !this.sys.cross.rounds(this)) this.path.unshift({ x: this.pos.x + 1.6, z: this.path[0].z, via: true });
        if (this.drive(dt)) {
          this.mode = 'waitOwner'; this.waitT = 0;
          if (this.owner && !this.ownerIn) this.owner.board(this);
        }
        break;
      case 'waitOwner': {
        this.coast(dt);
        this.waitT += dt;
        const o = this.owner;
        const boarding = o && o.state === 'boarding';
        const close = o && o.state === 'toCar' && (o.farWalk || Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) < 4);
        const maxWait = o && o.farWalk ? FAR_PICKUP_WAIT : 9;
        if (this.ownerIn || !o || (!boarding && (this.waitT > PICKUP_WAIT && !(close && this.waitT < maxWait)))) {
          if (o && !this.ownerIn) o.abandon();
          // an add-on may take the leaving car its own way (the car wash): it sets its own mode and drives it
          if (!this.special && this.fac.hooks.leave && this.fac.h('leave', this)) break;
          this.mode = 'exiting';
          this.setPath(this.fac.h('exitPath', this));
          this.ctx.sfxAt('engine', this.pos);
        }
        break;
      }
      case 'exiting':
        if (this.drive(dt)) sys.remove(this);
        break;
      default:
        // boarding / driven: player.js moves us; snap / lift / ready: lifts.js owns the transform;
        // any facility-specific mode: its own code does
        break;
    }
    if (this.mode === 'ready') this.readyT += dt;
    if (this.mode === 'gone') return;
    this.group.rotation.y = this.yaw;
    // far from the camera: keep the logic, skip the model animation (wheels, smoke ...)
    if (this.ctx.near(this.pos, 4)) { this.model.update(dt, this.wheelSpeed); reversing(this, this.group, CAR.width, CAR.length / 2, this.wheelSpeed < -0.05 && this.mode !== 'driven' && this.mode !== 'lift'); }
    this.updateCapsule();
    this.updatePatience(dt);
    this.updateTag();
  }

  onFirstStop() {
    if (this.owner) return;
    this.fac.owners.spawnFor(this);
    this.startPatience();
    this.ctx.sfxAt('honk', this.pos);
    this.fac.h('onArrived', this);
    this.tag.setVisible(true);
    this.jobsDirty = true;
  }

  updatePatience(dt) {
    if (!this.patienceOn) return;
    // Owners further back in the lane can see the line: their patience drains slower until they are next.
    const behind = this.mode === 'queued' && this.sys.lane.indexOf(this) > 0;
    this.patience = Math.max(0, this.patience - dt * (behind ? ECONOMY.patienceQueueRate : 1));
    const p = this.patience / this.patienceMax;
    if (Math.abs(p - this.patShown) > 0.004 || (p === 0 && this.patShown !== 0)) { this.patShown = p; this.tag.setPatience(p); }
    if (this.patience <= 0 && !this.patienceGone) {
      this.patienceGone = true;
      if (this.owner) this.owner.emote('angry', 2.6);
    } else if (p < 0.25 && !this.waitEmoted) {
      this.waitEmoted = true;
      if (this.owner) this.owner.emote('wait', 2.2);
    }
  }

  updateTag() {
    if (!this.tag.visible) return;
    this.tag.place(this.pos.x, this.pos.y + (this.mode === 'lift' ? 0.15 : 0) + this.tagUp + this.turnUp + this.tagHop, this.pos.z);
    if (this.jobsDirty) {
      this.jobsDirty = false;
      // facilities may show jobs differently (paint: canister tiles in a colour; VIP: gold tiles; special jobs: their own)
      this.tag.setJobs(this.job?.tiles?.() ?? (this.fac.hooks.jobView ? this.jobs.map((j) => this.fac.h('jobView', j, this)) : this.jobs));
    }
    const r = this.firstReady();
    this.tag.setProgress(r ? r.progress : 0);
  }

  /** Stop the patience clock and freeze the bubble (repair done). */
  stopPatience() {
    this.patienceOn = false;
  }

  dispose() {
    this.tag.remove();
    if (this.ring) detach(this.ring);
    detach(this.group);
  }
}

const CALL = 2.8;                        // metres: the player walks straight at a waiting car, so its driver gets out
export function createCars(ctx, fac) {
  const L = fac.L;
  const LANE_Z = L.queueLaneZ, LANE_GAP = 2.5;       // LANE_GAP: how far they back up to let something through
  const RING_DZ = L.queuePickupOffsetZ;
  const list = [];
  const lane = [];
  let spawnT = ECONOMY.spawnInterval - 1.2;
  let lastDepart = -99, clock = 0, down = false;
  const noLift = new Tag({ text: fac.def?.noFreeText || 'No free lift!', kind: 'info' }, 1.7);
  noLift.setVisible(false);
  const _v = new THREE.Vector3();

  /** The player drove round the front of the lane, or behind it: those in it back up a little, so the way he came in stays open. */
  let opened = false, at = 0, shoveAt = 0;
  function letOut() {
    const pl = ctx.player, p = pl?.mode === 'driving' && pl.car?.fac === fac && !pl.car.ownWay && !pl.car.pushStep ? pl.car.pos : null, X = L.queueSlots[0].x;
    const shut = L.exitLaneZ !== undefined && sys.shove > 0 || !!p && L.exitLaneZ !== undefined && ((p.x > X + 0.8 && p.z > LANE_Z - 1.5) || p.z > LANE_Z + 0.9);
    if (shut && sys.gap === null) { opened = true; at = sys.shove > 0 ? shoveAt : 0; sys.makeWay(at); } else if (!shut && opened) { opened = false; if (sys.gap === at) sys.makeWay(null); } if (!(sys.shove > 0)) shoveAt = 0;
  }

  const COMES = new Set(['arriving', 'queued', 'rescueHold']), toGo = (c) => { const p = c.path, e = p[p.length - 1]; let l = L.queueSlots[0].x - (e ? e.x : c.pos.x), x = c.pos.x, z = c.pos.z; for (const q of p) { l += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; } return l; };
  const sys = {
    ctx, fac, list, lane, laneZ: LANE_Z,
    get queued() { return lane; },
    /** true = a test-drive car crosses the lot right now: for these seconds nobody backs off a lift and the valet waits (special-drive.js). */
    clearWay: false,
    /** Seconds the line still backs up a little for somebody of ours who has to get out of the player's way. */
    shove: 0,
    /** The player pushes against the line from the side: it opens for them where they are. */
    openAt(x = 99) { if (!(sys.shove > 0)) { let d = 1e9; for (let i = 0; i < Math.min(lane.length, L.queueSlots.length); i++) { const e = Math.abs(sys.gapAt(i) - x); if (e < d) { d = e; shoveAt = i; } } } sys.shove = 3; },
    /** Who drives over the exit lane, or backs into it, and when (crossing.js). */
    cross: createCrossing(ctx, fac),
    /** Paused spawner (e.g. a facility that is not built yet). */
    paused: false,

    /** Lane slots held for cars that arrive later (reserveSlot); the spawner leaves them free. */
    reserved: 0,
    /** A truck comes in with a car on its hook, sets it down, or that car has not rolled into the line yet (only where the crew's trucks come: the garage). */
    get setDown() { return down; },
    look() {
      if (L.exitLaneZ === undefined || fac.id !== 'garage') return; const here = (p) => p.x > -16.5 && p.x < -9.6 && p.z > 1 && p.z < 11.4;
      down = lane.some((c) => c.rescue && (c.mode === 'rescueHold' || (c.mode === 'arriving' && c.pos.x < -9.6 && c.pos.z < 9.4))) || !!ctx.rescue?.calls?.some((c) => c.tow && here(c.tow.pos) && !(c.truck?.driver === 'player' && ctx.player.standT > 10));
    },
    /** Hold a lane slot + a waiting spot for a car that comes later (rescue tow). false = no room. */
    reserveSlot() {
      if (lane.length + sys.reserved >= L.queueSlots.length || !fac.owners.canReserve()) return false;
      sys.reserved++;
      fac.owners.reserve();
      return true;
    },
    releaseSlot() { if (sys.reserved > 0) { sys.reserved--; fac.owners.unreserve(); } },

    /**
     * Spawn a car (opts: { vip, type, problems, look, payMult, bonusText, at:{x,z,yaw}, path:[{x,z}], reserved }).
     * Default: at the street entry, along entryPath to its lane slot. opts.reserved uses a reserveSlot() slot.
     * null = lane full.
     */
    spawn(opts = {}, force = false) {
      const res = !!opts.reserved && sys.reserved > 0;
      if (lane.length + sys.reserved - (res ? 1 : 0) >= L.queueSlots.length) return null;
      if (!res && !force && !fac.owners.canReserve()) return null;
      if (!opts.at) { const e = fac.h('entryPath').spawn; for (const c of ctx.allCars) if ((c.mode === 'arriving' || c.mode === 'offerIn') && Math.hypot(c.pos.x - e.x, c.pos.z - e.z) < 3.4) return null; }      // (another hall's customer is just coming out of the tunnel)
      const car = new fac.classes.Car(sys, opts);
      if (res) sys.reserved--; else fac.owners.reserve();
      seatOwner(car);
      if (opts.bonusText) { car.bonusText = opts.bonusText; car.tag.setBonus(opts.bonusText); }
      const entry = fac.h('entryPath');
      const s = opts.at || entry.spawn;
      car.pos.set(s.x, 0, s.z);
      car.yaw = opts.at?.yaw ?? Math.PI / 2;
      const path = opts.path ? opts.path.map((p) => ({ x: p.x, z: p.z })) : entry.path;
      path.push({ x: 0, z: LANE_Z });
      car.setPath(path, { restYaw: L.laneYaw });
      sys.add(car);
      lane.push(car);
      sys.relane();
      return car;
    },
    /** The next arrival comes from somewhere else in town (a car that has just been filled at Pump & Go): instead of one of the spawner's. */
    arrive(opts) { const c = sys.paused || !fac.h('canSpawn') ? null : sys.spawn(opts); if (c) spawnT = 0; return c; },
    /** Register a car created elsewhere with this facility (it joins ctx.allCars). */
    add(car) { list.push(car); ctx.allCars.push(car); return car; },

    /** The drivers leave a gap for something that has to cross the lane (a wreck that is pushed): car i and those behind it back up a
     *  little. null = close up again. Returns nothing; gapAt(i) = the middle of that gap. */
    gap: null,
    makeWay(i) { if (sys.gap === i) return; sys.gap = i; sys.relane(); },
    gapAt: (i) => (i > 0 ? L.queueSlots[i - 1].x : L.queueSlots[0].x + 3.4) - (L.queueSlots[0].x - L.queueSlots[1].x + LANE_GAP) / 2,
    /** The line is in the order in which they stand: whoever is further on (set down by the truck, just filled at Pump & Go) is before one that is still on its way. */
    order() {
      let moved = false; for (let i = 1; i < lane.length; i++) { const a = lane[i - 1], b = lane[i]; if (a.mode === 'arriving' && !a.holding && COMES.has(b.mode) && toGo(b) + 1.2 < toGo(a)) { lane[i - 1] = b; lane[i] = a; moved = true; } }
      if (moved) sys.relane();
    },
    /** Re-target every lane car to its slot (cars behind roll forward). */
    relane() {
      for (let i = 0; i < lane.length; i++) {
        const car = lane[i];
        const sx = L.queueSlots[i].x - (sys.gap !== null && i >= sys.gap ? LANE_GAP : 0);
        if (car.slotX === sx) continue;
        car.slotX = sx;
        if (car.mode === 'arriving' || car.mode === 'rescueHold') {
          car.path[car.path.length - 1].x = sx;
        } else if (car.mode === 'queued') {
          car.setPath([{ x: sx, z: LANE_Z }], { restYaw: L.laneYaw, reverse: sx < car.pos.x - 0.1 });
          car.enterT = 0;
        }
      }
    },

    leaveLane(car) {
      const i = lane.indexOf(car);
      if (i >= 0) { lane.splice(i, 1); sys.relane(); }
      car.slotX = null;
      if (car.ring) car.ring.visible = false;
    },

    /** A stopped, unclaimed car in the lane the player or the valet may take. */
    isWaiting(car) {
      return car.mode === 'queued' && !car.path.length && !car.claim && car.owner && car.speed < 0.05;
    },

    /** Lift says: repaired + lowered. The car leaves when its exitGap slot comes up. */
    setReady(car) { if (car.onReady) { car.onReady(); return; } car.mode = 'ready'; car.readyT = 0; },

    depart(car) {
      lastDepart = clock;
      if (fac.hooks.depart && fac.h('depart', car)) return;   // facility moves it its own way
      const lift = car.lift;
      if (!car.ownerIn) car.model.setDriver?.(HAND);          // its owner waits at the pick-up stop
      lift.release(car);
      car.lift = null;
      car.mode = 'reversing';
      car.pos.y = 0;
      // (the last lift is next to the pick-up stop: a car's length behind whoever stands there, not into them)
      const x = Math.abs(L.pickupStop.x - lift.x) < CAR.length + 0.1 ? L.pickupStop.x - CAR.length - 0.1 : lift.x;
      car.setPath([...(x === lift.x ? [] : [{ x: lift.x, z: L.exitLaneZ - LINE }]), { x, z: L.exitLaneZ }], { reverse: true, restYaw: Math.PI });
      ctx.sfxAt('engine', car.pos);
      car.tag.setVisible(false);
    },

    remove(car) {
      if (car.mode === 'gone') return;
      car.mode = 'gone';
      const i = list.indexOf(car); if (i >= 0) list.splice(i, 1);
      const k = ctx.allCars.indexOf(car); if (k >= 0) ctx.allCars.splice(k, 1);
      const j = lane.indexOf(car); if (j >= 0) { lane.splice(j, 1); sys.relane(); }
      if (car.owner && !car.ownerIn) car.owner.abandon();
      if (car.lift && car.lift.car === car) car.lift.release(car);
      car.dispose();
    },

    update(dt) {
      clock += dt;
      // ---- spawner
      if (!sys.paused && fac.h('canSpawn')) {
        const interval = fac.h('spawnInterval');
        spawnT = Math.min(spawnT + dt, interval);
        const o = spawnT >= interval && ctx.opening.first(fac); if (o && sys.spawn(o)) spawnT = ctx.opening.came(fac);      // (the very first one when his car's shape is ready: warmup.js)
      }
      // ---- departures: one car every exitGap seconds, longest-waiting first (the driver of a special job gets in at the lift)
      if (clock - lastDepart >= ECONOMY.exitGap && !sys.clearWay) {
        let best = null;
        for (const c of list) if (c.mode === 'ready' && c.readyT > 0.15 && (!c.special || c.ownerIn || c.readyT > 6) && (!best || c.readyT > best.readyT)) best = c;
        if (best) sys.depart(best);
      }
      sys.order(); sys.look();
      // ---- entities
      for (let i = list.length - 1; i >= 0; i--) list[i].update(dt);
      sys.cross.update(dt); sys.shove -= dt; letOut();
      sys.updateRings(dt);
    },

    /** Pickup rings on the north side of waiting cars + hopping in. */
    updateRings(dt) {
      const pl = ctx.player;
      let info = null;
      for (const car of lane) {
        const waiting = sys.isWaiting(car);
        if (waiting && !car.ring) {
          car.ring = createZoneRing(L.queuePickupRadius);
          ctx.root.add(car.ring);
        }
        if (!car.ring) continue;
        car.ring.visible = waiting;
        if (!waiting) { car.enterT = 0; continue; }
        const rx = car.pos.x, rz = car.pos.z + RING_DZ;
        car.ring.position.x = rx; car.ring.position.z = rz;
        const far = Math.hypot(pl.pos.x - rx, pl.pos.z - rz), inside = pl.onFoot && far < L.queuePickupRadius;
        car.called = (inside || (pl.onFoot && far < CALL && pl.speed > 1 && pl.enterDelay(car.ring.position) < PLAYER.enterCarDelay)) && fac.bays.freeCount() > 0;      // here comes somebody for this one
        if (inside) {
          if (fac.bays.freeCount() > 0) {
            car.enterT += dt;
            // (the customer is still in the door: a moment, then at once)
            if (car.enterT >= pl.enterDelay(car.pos) && car.owner.state !== 'hopOut' && car.owner.state !== 'inCar') { car.enterT = 0; pl.enterCar(car); }
          } else { car.enterT = 0; info = car; }
        } else car.enterT = Math.max(0, car.enterT - dt * 2);
        const s = 1 + 0.3 * Math.min(1, car.enterT / PLAYER.enterCarDelay);
        car.ring.scale.set(s, s, s);
      }
      if (info) {
        _v.set(info.pos.x, 0, info.pos.z + RING_DZ);
        noLift.place(_v.x, 0, _v.z);
        if (!noLift.visible) ui.sfx('error');
        noLift.setVisible(true);
      } else noLift.setVisible(false);
    },

    dispose() {
      for (const c of list.slice()) {
        c.mode = 'gone'; c.dispose();
        const k = ctx.allCars.indexOf(c); if (k >= 0) ctx.allCars.splice(k, 1);
      }
      list.length = 0; lane.length = 0;
      noLift.remove();
    },
  };
  return sys;
}
