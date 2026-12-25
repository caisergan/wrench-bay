// Other people's cars on the town's streets (TOWN.md 4.12, 4.10). One carrier for all of them: today the visitors of the side businesses, next the ordinary
// traffic. A car runs on rails: its two axles stay on the line (so it turns like a car), and only its speed is decided, every frame:
//   - it keeps its distance to whatever is on its line ahead: cars of any kind, towed ones too, the player on foot or at a wheel, people crossing;
//   - before it joins a street (from a forecourt, round a corner) it waits at the kerb until nobody is coming; a customer who turns into a driveway goes first;
//   - it signals before it leaves the line it is on and before it pulls out, and sits still with its engine off where it has stopped.
// Nobody drives an empty car, and none appears or vanishes in the picture: they start upstream where nobody looks, and are gone when they are out of sight.
//   ctx.traffic.drive({ look, legs: [{ pts: [{ x, z }], back, speed }], onStop(car, i), onGone(car) }) -> TrafficCar     a leg ends standing; car.go() starts the next
//   ctx.traffic.visit('gas' | 'quickfit', { look, onStop }) -> TrafficCar      from the street to the place's post (VISITS) and, after go(), away again
//   TrafficCar: { group, model, pos, yaw, speed, stopped, leg, engine, hold (true = stay), go(), remove() }
import * as THREE from 'three';
import * as M from '../models/index.js';
import { TOWN, TRAFFIC, VISITS } from '../config.js';
import { registerSystem } from './registry.js';
import { shirtOf } from './getin.js';
import { angleDiff, clamp, damp, detach } from './util.js';

const STEP = 0.25, R = 2.9, ACC = 2.6, BRAKE = 4.2, GAP = 0.75, CORNER = 3.4, SIGNAL = 9;      // m; m/s2; m between two bumpers; m/s in a bend; m before a turn the indicator starts
const ROADS = Object.values(TOWN.roads);
const roadAt = (x, z) => { for (const r of ROADS) { const a = r.axis === 'x', v = a ? z - r.z : x - r.x, u = a ? x : z; if (Math.abs(v) < r.halfWidth && u > r.from && u < r.to) return r; } return null; };

/** Corners rounded off, a point every STEP metres: { x, z, s, k (how sharp it bends here) }. */
function rail(pts, radius = R) {
  const out = [], put = (x, z) => { const p = out[out.length - 1]; if (p && Math.hypot(x - p.x, z - p.z) < 1e-3) return; out.push({ x, z, s: 0, k: 0 }); };
  const run = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / STEP)); for (let i = 1; i <= n; i++) put(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n); };
  put(pts[0].x, pts[0].z); let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1], l1 = Math.hypot(b.x - a.x, b.z - a.z), l2 = Math.hypot(c.x - b.x, c.z - b.z), r = Math.min(radius, l1 * 0.48, l2 * 0.48);
    const p = { x: b.x + ((a.x - b.x) / l1) * r, z: b.z + ((a.z - b.z) / l1) * r }, q = { x: b.x + ((c.x - b.x) / l2) * r, z: b.z + ((c.z - b.z) / l2) * r };
    run(from, p); const n = Math.max(2, Math.ceil((r * 1.6) / STEP));
    for (let j = 1; j <= n; j++) { const t = j / n, u = 1 - t; put(u * u * p.x + 2 * u * t * b.x + t * t * q.x, u * u * p.z + 2 * u * t * b.z + t * t * q.z); }
    from = q;
  }
  run(from, pts[pts.length - 1]);
  for (let i = 1; i < out.length; i++) out[i].s = out[i - 1].s + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z);
  for (let i = 4; i < out.length - 4; i++) { const a = out[i - 4], b = out[i], c = out[i + 4]; out[i].k = angleDiff(Math.atan2(b.x - a.x, b.z - a.z), Math.atan2(c.x - b.x, c.z - b.z)); }
  return out;
}
const at = (r, s, out) => { const n = r.length, i = clamp(Math.floor((s / r[n - 1].s) * (n - 1)), 0, n - 2); let k = i; while (k > 0 && r[k].s > s) k--; while (k < n - 2 && r[k + 1].s < s) k++; const a = r[k], b = r[k + 1], t = (s - a.s) / Math.max(1e-5, b.s - a.s); out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; out.k = a.k; return out; };      // (before the start and past the end: straight on)

const amber = new THREE.MeshBasicMaterial({ color: 0xffab2e });
const _v2 = { x: 0, z: 0, k: 0 }, _a = { x: 0, z: 0, k: 0 }, _b = { x: 0, z: 0, k: 0 }, _c = { x: 0, z: 0, k: 0 }, _v = new THREE.Vector3();
let ids = 0;

class TrafficCar {
  constructor(sys, o) {
    const m = this.model = M.createCar(o.look), d = m.dims; this.sys = sys; this.ctx = sys.ctx; this.id = ++ids; this.o = o; this.look = o.look;
    this.group = m.group; this.pos = m.group.position; this.half = d.length / 2; this.width = d.width; this.axle = d.length * 0.31;
    m.setProblems?.([]); m.setDriver?.(shirtOf(M.randomCustomerLook?.() ?? null));
    this.legs = o.legs.map((l) => ({ ...l, rail: rail(l.pts, l.radius) })); this.leg = -1; this.s = 0; this.speed = 0; this.yaw = 0; this.stopped = false; this.hold = false; this.blockT = 0; this.gone = false; this.wait = 0; this.wheelSpeed = 0;
    this.capsule = { ax: 0, az: 0, bx: 0, bz: 0, r: d.width / 2, owner: this }; this.movers = [{}, {}].map(() => ({ pos: { x: 0, y: 0, z: 0 }, radius: 0.85, owner: this, hidden: false, ped: true }));      // front and back: customers' cars wait for them
    // indicators: one small lamp at each corner, a pair a side
    const box = new THREE.BoxGeometry(0.09, 0.09, 0.12); this.lamps = [1, -1].map((side) => { const g = new THREE.Group(); for (const e of [1, -1]) { const q = new THREE.Mesh(box, amber); q.position.set(side * (d.width / 2 - 0.06), 0.52, e * (this.half - 0.08)); g.add(q); } g.visible = false; this.group.add(g); return g; });
    this.blink = 0; this.turn = 0;
    this.next(); this.place();
    this.ctx.root.add(this.group); this.ctx.movers.push(...this.movers);
  }
  get rail() { return this.legs[this.leg].rail; }
  get back() { return !!this.legs[this.leg].back; }
  get engine() { return !this.stopped; }
  next() {
    this.leg++; const r = this.rail; this.s = this.leg ? this.axle : 0.01; this.end = r[r.length - 1].s; this.stopped = false; this.wait = 0;
    // where this line joins a street or changes to another one: there somebody may be coming
    this.joins = []; let was = roadAt(r[0].x, r[0].z);
    for (const p of r) { const q = roadAt(p.x, p.z); if (q && q !== was) { at(r, Math.min(r[r.length - 1].s, p.s + 6), _v2); this.joins.push({ s: p.s, road: q, lane: q.axis === 'x' ? _v2.z : _v2.x }); } if (q || !this.joins.length) was = q; if (!q) was = null; }
  }
  /** Both axles on the line. On the way back the car looks the other way. */
  place() {
    const f = this.back ? -1 : 1, r = this.rail; at(r, this.s + this.axle, _a); at(r, this.s - this.axle, _b);
    this.pos.x = (_a.x + _b.x) / 2; this.pos.z = (_a.z + _b.z) / 2; this.yaw = Math.atan2((_a.x - _b.x) * f, (_a.z - _b.z) * f); this.group.rotation.y = this.yaw;
    const c = this.capsule, l = this.half - c.r, s = Math.sin(this.yaw), k = Math.cos(this.yaw); c.ax = this.pos.x - s * l; c.az = this.pos.z - k * l; c.bx = this.pos.x + s * l; c.bz = this.pos.z + k * l;
    const [a, b] = this.movers; a.pos.x = c.ax; a.pos.z = c.az; b.pos.x = c.bx; b.pos.z = c.bz; a.ped = b.ped = this.blockT < 3;      // (stuck nose to nose: the customer may squeeze past, as past everybody)
  }
  go() { if (!this.stopped || this.leg + 1 >= this.legs.length) return false; this.next(); return true; }

  /** Metres of free line ahead of the bumper (at most `far`), and who ends it. */
  free(far) {
    const r = this.rail, ctx = this.ctx, w = this.width / 2, nose = this.s + this.half; this.by = null;
    const near = this.sys.near; near.length = 0;
    const reach = far + this.half + 2;
    for (const c of ctx.capsules) { if (c.owner === this || Math.abs((c.ax + c.bx) / 2 - this.pos.x) > reach || Math.abs((c.az + c.bz) / 2 - this.pos.z) > reach) continue; near.push(c); }
    for (const m of ctx.movers) { if (m.owner === this || m.hidden || Math.abs(m.pos.x - this.pos.x) > reach || Math.abs(m.pos.z - this.pos.z) > reach) continue; near.push({ ax: m.pos.x, az: m.pos.z, bx: m.pos.x, bz: m.pos.z, r: Math.min(1, m.radius ?? 1), owner: m.owner || m, ped: m.ped }); }
    // a customer who comes out of a drive or turns into one looks at the garage, not at us: seen where they will be in a moment
    for (const c of ctx.allCars) {
      // (one in the far lane who signals to turn across ours goes first, as long as we can still stop for it)
      const e = c.mode === 'arriving' && c.pos.z > 13.5 && c.speed > 1 && this.blockT < 2 ? c.fac?.L.carEntry?.[0] : null, gap = e ? e.x - 0.9 - this.pos.x - this.half : -1;
      if (e && e.x - c.pos.x < 8 && e.x - c.pos.x > -1 && gap > 0.3 + (this.speed * this.speed) / (2 * BRAKE) && gap < reach && Math.sin(this.yaw) > 0.9 && Math.abs(this.pos.z - 12.8) < 0.6) near.push({ ax: e.x, az: 14.2, bx: e.x, bz: 11, r: 0.9, owner: c });
      const v = c.speed || 0; if (Math.abs(v) < 0.8 || c.mode === 'gone' || Math.abs(c.pos.x - this.pos.x) > reach + 4 || Math.abs(c.pos.z - this.pos.z) > reach + 4 || Math.abs(Math.sin(c.yaw - this.yaw)) < 0.3) continue;
      const l = Math.sign(v) * (1.4 + Math.abs(v) * 0.85); near.push({ ax: c.pos.x, az: c.pos.z, bx: c.pos.x + Math.sin(c.yaw) * l, bz: c.pos.z + Math.cos(c.yaw) * l, r: 0.75, owner: c });
    }
    // (the boss stands in the way and looks at the clouds: after two seconds it creeps on, and its bumper moves them aside; at walking pace it passes closer)
    const pl = ctx.player; if (pl.onFoot && !(this.nudge > 0) && Math.abs(pl.pos.x - this.pos.x) < reach && Math.abs(pl.pos.z - this.pos.z) < reach) near.push({ ax: pl.pos.x, az: pl.pos.z, bx: pl.pos.x, bz: pl.pos.z, r: this.speed < 2.4 ? 0.28 : 0.45, owner: pl, ped: true });
    if (!near.length) return far;
    for (let d = 0; d <= far; d += 0.4) {
      at(r, Math.min(nose + d, this.end + this.half), _c);
      for (const c of near) {
        const sx = c.bx - c.ax, sz = c.bz - c.az, l = sx * sx + sz * sz || 1e-6, t = clamp(((_c.x - c.ax) * sx + (_c.z - c.az) * sz) / l, 0, 1), e = Math.hypot(_c.x - c.ax - sx * t, _c.z - c.az - sz * t);
        if (e < c.r + w * 0.92) { if (d < 0.05 && this.inside(c)) continue; this.by = c.owner; return d; }
      }
      if (nose + d > this.end + this.half) break;
    }
    return far;
  }
  /** Something that already overlaps our own body cannot be braked for (a door next to us): it does not hold us for ever. */
  inside(c) { const o = c.owner; return !!o && this.blockT > 4 && o.blockedBy === this && this.id < (o.id || 0); }

  /** Is somebody coming on the street we are about to join at rail position s? */
  coming(j, sec) {
    at(this.rail, j.s, _c); const r = j.road, ax = r.axis === 'x', u = ax ? _c.x : _c.z, v = j.lane;      // (the lane we go to: whoever drives in the other one does not matter)
    const hit = (o, p, speed, yaw) => {
      if (o === this) return false; const q = ax ? p.x : p.z, w = ax ? p.z : p.x; if (Math.abs(w - v) > 1.25) return false;
      const d = (u - q) * r.dir, vel = Math.max(0, speed * (ax ? Math.sin(yaw) : Math.cos(yaw)) * r.dir); return d > -2.8 && d < 3.4 + vel * sec;      // (from a standstill round the bend: that long until we are as fast as they are)
    };
    for (const c of this.ctx.allCars) if (c.mode !== 'gone' && hit(c, c.pos, c.speed, c.yaw)) return true;
    for (const c of this.sys.cars) if (!(c.stopped || c.gone) && hit(c, c.pos, c.speed * (c.back ? -1 : 1), c.yaw)) return true;
    for (const c of this.ctx.vehicles?.list || []) if (Math.abs(c.wheelSpeed || c.speed || 0) > 0.3 && hit(c, c.pos, Math.abs(c.speed || c.wheelSpeed), c.yaw)) return true;
    return false;
  }

  update(dt) {
    const m = this.model;
    if (this.stopped) { this.speed = 0; this.wheelSpeed = 0; this.signal(0, dt); this.anim(dt); return; }
    const top = this.back ? 1.6 : this.legs[this.leg].speed || TRAFFIC.speed, left = this.end - this.s, r = this.rail;
    // the bends ahead, the end of the leg
    let v = Math.min(top, Math.sqrt(2 * BRAKE * 0.45 * Math.max(0, left)) + 0.06), sharp = 0, bend = 0;
    for (let d = 0; d < SIGNAL + 2; d += 0.75) { if (this.s + d > this.end) break; at(r, this.s + d, _c); const k = Math.abs(_c.k); if (k > 0.05) { v = Math.min(v, Math.sqrt(Math.max(CORNER * CORNER * clamp(0.32 / k, 0.35, 2.4), 0) + 2 * BRAKE * 0.5 * Math.max(0, d - 0.8))); if (sharp <= 0.12 && k > sharp) { sharp = k; bend = Math.sign(_c.k); } } }      // (the lamp shows the next bend, not the sharpest one)
    // the street we want to join
    let wait = 0; const j = this.joins.find((q) => q.s > this.s + this.half - 0.15);        // (with the nose over the kerb one goes)
    if (j) { const d = j.s - this.s - this.half - 0.5; if (d < 9 && this.coming(j, this.wait < 14 ? 3.6 : 1.8)) { v = Math.min(v, Math.sqrt(2 * BRAKE * 0.55 * Math.max(0, d))); wait = d < 1.2 ? 1 : 0; } }
    this.wait = wait ? this.wait + dt : j ? this.wait : 0;
    // whoever is ahead
    const far = 3 + this.speed * 0.9 + (this.speed * this.speed) / (2 * BRAKE * 0.6), free = this.free(far);
    if (free < far) v = Math.min(v, Math.sqrt(2 * BRAKE * 0.6 * Math.max(0, free - GAP)));
    if (this.nudge > 0) { this.nudge -= dt; v = Math.min(v, 0.5); } else if (this.blockT > 2 && this.blockedBy === this.ctx.player) this.nudge = 3;
    if (this.hold) v = 0;
    const by = free < GAP + 0.6 && this.speed < 0.3 ? this.by : null; this.blockedBy = by; this.blockT = by ? this.blockT + dt : 0;
    this.speed += clamp(v - this.speed, -BRAKE * 1.9 * dt, ACC * dt); if (this.speed < 0.02 && v < 0.05) this.speed = 0;
    this.s = Math.min(this.end, this.s + this.speed * dt); this.wheelSpeed = this.speed * (this.back ? -1 : 1);
    this.place(); this.signal(sharp > 0.12 ? (this.back ? -bend : bend) : wait && j ? 1 : 0, dt); this.anim(dt);
    if (this.end - this.s < 0.05) {
      this.speed = 0; this.wheelSpeed = 0;
      if (this.leg + 1 < this.legs.length || !this.legs[this.leg].out) { this.stopped = true; this.o.onStop?.(this, this.leg); } else this.leave();
    } else if (this.legs[this.leg].out && this.s > this.end * 0.4 && !this.ctx.near(this.pos, 5)) this.leave();
  }
  /** side: 1 = left, -1 = right (as the car looks), 0 = off. */
  signal(side, dt) { if (side !== this.turn) { this.turn = side; this.blink = 0; } this.blink += dt; const on = side !== 0 && this.blink % 0.72 < 0.4; this.lamps[0].visible = on && side > 0; this.lamps[1].visible = on && side < 0; }
  anim(dt) { if (this.ctx.near(this.pos, 3)) this.model.update(dt, this.wheelSpeed); }
  leave() { if (!this.gone) { this.remove(); this.o.onGone?.(this); } }
  remove() { if (this.gone) return; this.gone = true; detach(this.group); for (const m of this.movers) { const i = this.ctx.movers.indexOf(m); if (i >= 0) this.ctx.movers.splice(i, 1); } }
}

registerSystem('traffic', (ctx) => {
  const cars = [], pushCaps = (out) => { for (const c of cars) if (!c.gone) out.push(c.capsule); };
  ctx.capsuleSources.push(pushCaps);
  const seen = (p) => ctx.near(_v.set(p.x, 0, p.z), 4);
  /** The part of a way that starts where nobody looks, at least 14 m before its end; null when all of it is in the picture. */
  function unseen(pts) {
    const r = rail(pts), n = r.length, end = r[n - 1].s; let i = n - 1; while (i > 0 && end - r[i].s < 14) i--;
    for (; i > 0; i--) if (!seen(r[i])) { const s = r[i].s; let k = 1, d = 0; while (k < pts.length && (d += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z)) < s + R * 0.5) k++; return [{ x: r[i].x, z: r[i].z }, ...pts.slice(k)]; }
    return null;
  }
  const sys = {
    ctx, cars, near: [], rail, unseen,
    drive(o) { const c = new TrafficCar(sys, o); cars.push(c); return c; },
    /** From the street to the post of a place and away again. null = no room upstream to start unseen, or somebody stands there. */
    visit(id, { look = M.randomCarLook({ vip: false }), onStop = null, onGone = null, inn: to = null, away = null, there = false } = {}) {      // inn, away: another post of the place; there: it has been standing there (nobody looks)
      const V = VISITS[id], path = to || V.path, main = TOWN.roads.main.lanes[1], harbor = TOWN.roads.harbor.lanes[0], W = TOWN.roads.west.lanes[1];
      const come = V.from === 'west' ? [{ x: 60, z: main }, { x: W, z: main }] : [{ x: TOWN.edge.westX, z: harbor }, { x: path[0].x - 1.5, z: harbor }];
      const way = to || path.slice(0, V.stop + 1), inn = there ? way : unseen([...come, ...way]); if (!inn) return null;
      if (!there && (cars.some((c) => !c.gone && Math.hypot(c.pos.x - inn[0].x, c.pos.z - inn[0].z) < 7) || ctx.allCars.some((c) => Math.hypot(c.pos.x - inn[0].x, c.pos.z - inn[0].z) < 7))) return null;
      const end = { x: TOWN.edge.eastX, z: harbor }, out = (away || V.away || [{ pts: path.slice(V.stop) }]).map((l) => ({ ...l, pts: [...l.pts] })), q = out[out.length - 1]; q.pts.push(end); q.out = true;
      const c = sys.drive({ look, legs: [{ pts: inn }, ...out], onStop, onGone }); if (there) { c.s = c.end; c.place(); }
      return c;
    },
    update(dt) { for (const c of cars) if (!c.gone) c.update(dt); for (let i = cars.length - 1; i >= 0; i--) if (cars[i].gone) cars.splice(i, 1); },
    dispose() { for (const c of cars) c.remove(); cars.length = 0; const i = ctx.capsuleSources.indexOf(pushCaps); if (i >= 0) ctx.capsuleSources.splice(i, 1); },
  };
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.visit = (id, n = 6) => { const c = sys.visit(id, { onStop: (q) => { q.leaveT = n; } }); return c && c.id; }; });
  return sys;
});
