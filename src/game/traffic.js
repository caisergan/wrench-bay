// Other people's cars on the town's streets (TOWN.md 4.12, 4.10). One carrier for all of them: the visitors of the side businesses and the ordinary
// traffic (streets.js says who comes and when). A car runs on rails: its two axles stay on the line (so it turns like a car), and only its speed is decided, every frame:
//   - it keeps its distance to whatever is on its line ahead: cars of any kind, towed ones too, the player on foot or at a wheel, people crossing;
//   - before it joins a street (from a forecourt, round a corner) it waits at the kerb until nobody is coming; a customer who turns into a driveway goes first;
//   - it signals before it leaves the line it is on and before it pulls out, and sits still with its engine off where it has stopped;
//   - it never stops on a crossing, in front of a driveway or in a junction (ZONES): it waits before it until there is room behind it;
//   - it stops at the line for people on a crossing or about to step on it, lets the player's truck out of a drive, and goes round what stands in its lane
//     when the other one is free (relane): the player's truck, a bus at its stop. Nose to nose with the player it backs off a little first.
// Nobody drives an empty car, and none appears or vanishes in the picture: they start upstream where nobody looks, and are gone when they are out of sight.
//   ctx.traffic.drive({ look, legs: [{ pts: [{ x, z }], back, speed }], onStop(car, i), onGone(car) }) -> TrafficCar     a leg ends standing; car.go() starts the next
//        instead of pts a leg may have { line: a rail other cars use too (sys.line(pts)), from, to } = the stretch of it in metres; kind: 'taxi' .. = one of TRAFFIC_TYPES instead of look
//   ctx.traffic.visit('gas' | 'quickfit', { look, onStop }) -> TrafficCar      from the street to the place's post (VISITS) and, after go(), away again
//   TrafficCar: { group, model, pos, yaw, speed, stopped, leg, engine, hold (true = stay), polite (waits for the player as long as it takes: the ferry), go(), remove() }
import { intoPlayer } from './room.js';
import * as THREE from 'three';
import * as M from '../models/index.js';
import { DRIVE, TOWN, TRAFFIC, TRAFFIC_TYPES, VISITS } from '../config.js';
import { registerSystem } from './registry.js';
import { shirtOf } from './getin.js';
import { DODGE, SWING, atCorner, besideTow, OUT, SEE, SPARE, ahead, indicators, queueOf, reversing, shapes, laneFree, middle, pace, passLine, roadAt, roundable } from './passing.js';
import { angleDiff, clamp, damp, detach } from './util.js';

const STEP = 0.25, R = 2.9, ACC = 2.6, BRAKE = 4.2, GAP = 0.75, CORNER = 3.4, SIGNAL = 9, ROOM = 5.3, LINE = 1.05, LET = 7;      // ROOM: m kept to something one can drive round; LINE: m before a crossing; LET: seconds the player's truck is let out of a drive m; m/s2; m between two bumpers; m/s in a bend; m before a turn the indicator starts
const TURNS = new Set(['arriving', 'offerIn']);      // customers on their way in: they turn across our lane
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
/** Where nobody stops: crossings (as painted), driveways of the places on Harbour Street, the junctions with the avenues. { minX, maxX, minZ, maxZ, zebra } */
const ZONES = [
  ...DRIVE.zebras.map((b, i) => ({ ...b, zebra: i })),
  ...TRAFFIC.clear.map(([minX, maxX]) => ({ minX, maxX, minZ: 11.7, maxZ: 15.5, zebra: -1 })),
  ...[TOWN.roads.west, TOWN.roads.east].flatMap((r) => [TOWN.roads.harbor, TOWN.roads.main].map((q) => ({ minX: r.x - 1.9, maxX: r.x + 1.9, minZ: q.z - 1.9, maxZ: q.z + 1.9, zebra: -1 }))),
];
/** What a line crosses, worked out once and kept with it: zones [{ a, b, zebra }] in metres, joins [{ s, road, lane, hold }] = where it joins another street. */
function facts(r) {
  if (r.joins) return r;
  r.zones = []; r.joins = []; let was = roadAt(r[0].x, r[0].z);
  for (const z of ZONES) { let a = -1, b = 0; for (const p of r) if (p.x > z.minX && p.x < z.maxX && p.z > z.minZ && p.z < z.maxZ) { if (a < 0) a = p.s; b = p.s; } if (a >= 0) r.zones.push({ a, b, zebra: z.zebra }); }
  r.zones.sort((p, q) => p.a - q.a);
  for (const p of r) { const q = roadAt(p.x, p.z); if (q && q !== was) { at(r, Math.min(r[r.length - 1].s, p.s + 6), _v2); const z = r.zones.find((k) => k.zebra >= 0 && k.b < p.s && p.s - k.b < 4.5); r.joins.push({ s: p.s, road: q, lane: q.axis === 'x' ? _v2.z : _v2.x, hold: z ? z.a - LINE + 0.5 : p.s }); } if (q || !r.joins.length) was = q; if (!q) was = null; }
  return r;
}
const at = (r, s, out) => { const n = r.length, i = clamp(Math.floor((s / r[n - 1].s) * (n - 1)), 0, n - 2); let k = i; while (k > 0 && r[k].s > s) k--; while (k < n - 2 && r[k + 1].s < s) k++; const a = r[k], b = r[k + 1], t = (s - a.s) / Math.max(1e-5, b.s - a.s); out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; out.k = a.k; return out; };      // (before the start and past the end: straight on)

const H0 = TOWN.roads.harbor.lanes[0], H1 = TOWN.roads.harbor.lanes[1];
const _g = { hit: false, from: 0, to: 0, lo: 0, hi: 0, v: 0, round: false, first: null };
const _v2 = { x: 0, z: 0, k: 0 }, _a = { x: 0, z: 0, k: 0 }, _b = { x: 0, z: 0, k: 0 }, _c = { x: 0, z: 0, k: 0 }, _d = { x: 0, z: 0, k: 0 }, _v = new THREE.Vector3();
let ids = 0;

class TrafficCar {
  constructor(sys, o) {
    const own = o.own || (o.kind ? sys.fleet.take(o.kind, o.look) : null), m = this.model = own ? own.model : M.createCar(o.look), d = own?.dims || m.dims; this.own = own; this.kind = o.kind || null; this.sys = sys; this.ctx = sys.ctx; this.id = ++ids; this.o = o; this.look = o.look;
    this.group = m.group; this.pos = m.group.position; this.half = d.length / 2; this.width = d.width; this.axle = d.length * 0.31;
    if (!own) { m.setProblems?.([]); m.setDriver?.(shirtOf(M.randomCustomerLook?.() ?? null)); }
    this.legs = o.legs.map((l) => ({ ...l, rail: facts(l.line || rail(l.pts, l.radius)) })); this.leg = -1; this.street = !!o.street; this.cruise = o.speed || 0; this.s = 0; this.speed = 0; this.yaw = 0; this.stopped = false; this.hold = false; this.blockT = 0; this.gone = false; this.wait = 0; this.wheelSpeed = 0;
    this.slowT = 0; this.room = ROOM + Math.max(0, this.half - 1.7) * 1.7; this.lane0 = undefined; this.signT = this.backed = 0; this.lineT = this.bold = 0; this.laneT = 0; this.laneSide = 0; this.backT = 0; this.stay = -1; this.atZebra = -1; this.onRoad = false; this.joinT = null; this.byStill = 0; this.byWas = null; this.yields = false; this.letT = 0;
    this.capsule = { ax: 0, az: 0, bx: 0, bz: 0, r: d.width / 2, owner: this }; this.movers = [{}, {}].map(() => ({ pos: { x: 0, y: 0, z: 0 }, radius: Math.min(0.85, d.width / 2 + 0.12), owner: this, hidden: false, ped: true }));      // front and back: customers' cars wait for them
    // indicators: one small lamp at each corner, a pair a side
    this.lamps = own?.lamps || indicators(this.group, d.width, this.half); if (own) own.lamps = this.lamps;
    this.blink = 0; this.turn = 0;
    this.next(); this.place();
    this.ctx.root.add(this.group); this.ctx.movers.push(...this.movers);
  }
  get rail() { return this.legs[this.leg].rail; }
  get back() { return !!this.legs[this.leg].back; }
  get engine() { return !this.stopped; }
  next() {
    this.leg++; const l = this.legs[this.leg], r = l.rail; this.s = l.from ?? 0.01; this.end = l.to ?? r[r.length - 1].s; this.stopped = false; this.wait = 0; this.stay = -1;
  }
  /** Both axles on the line. On the way back the car looks the other way. */
  place() {
    const f = this.back ? -1 : 1, r = this.rail; at(r, this.s + this.axle, _a); at(r, this.s - this.axle, _b);
    this.pos.x = (_a.x + _b.x) / 2; this.pos.z = (_a.z + _b.z) / 2; this.yaw = Math.atan2((_a.x - _b.x) * f, (_a.z - _b.z) * f); this.group.rotation.y = this.yaw;
    const c = this.capsule, l = this.half - c.r, s = Math.sin(this.yaw), k = Math.cos(this.yaw); c.ax = this.pos.x - s * l; c.az = this.pos.z - k * l; c.bx = this.pos.x + s * l; c.bz = this.pos.z + k * l;
    const [a, b] = this.movers; a.pos.x = c.ax; a.pos.z = c.az; b.pos.x = c.bx; b.pos.z = c.bz; const o = this.by; this.truckWait = queueOf(!!o && this.blockT > 0 && o.driver !== undefined && (o.driver === 'player' || Math.abs(o.speed || 0) > 0.1 || this.blockT < 20), this.blockT > 0 ? o : null); a.ped = b.ped = this.truckWait > 0 || this.blockT < 12; a.pass = b.pass = o && o.fac && this.blockT > 3 && !this.truckWait ? o : null; b.radius = a.radius * (this.wait > 0 ? 0.42 : 1);      // (stuck nose to nose: that one customer may squeeze past. One that waits at the kerb keeps its nose out of the lane)
  }
  go() { if (!this.stopped || this.leg + 1 >= this.legs.length) return false; this.next(); return true; }

  /** Does not stop where it was going to: straight on along the same line. */
  through() { const l = this.legs[this.leg], z = this.legs[this.legs.length - 1]; if (l.rail !== z.rail) { this.legs[this.leg] = { ...l, to: undefined, out: true }; this.legs.length = this.leg + 1; this.end = this.rail[this.rail.length - 1].s; this.stopped = false; return; }      // (it has moved aside on its way: its own line goes on to the tunnel)
    this.legs[this.leg] = { ...z, from: this.s }; this.legs.length = this.leg + 1; this.end = this.rail[this.rail.length - 1].s; if (this.stopped) { this.stopped = false; this.leg = this.legs.length - 1; } }

  /** Metres of free line ahead of the bumper (at most `far`), and who ends it (`by`). */
  free(far) {
    const r = this.rail, ctx = this.ctx, w = this.width / 2, nose = this.s + this.half, sys = this.sys, reach = far + this.half + 2, X = this.pos.x, Z = this.pos.z; this.by = null; this.cross = false; sys.clear();
    for (const c of shapes(ctx, this)) { if (c.owner === this || (c === ctx.keepOff && Math.min(c.ax, c.bx) - 1.6 < X && Math.max(c.ax, c.bx) + 1.6 > X && Math.min(c.az, c.bz) - 1.6 < Z && Math.max(c.az, c.bz) + 1.6 > Z) || Math.abs((c.ax + c.bx) / 2 - X) > reach || Math.abs((c.az + c.bz) / 2 - Z) > reach) continue; sys.put(c.ax, c.az, c.bx, c.bz, c.r, c.owner);
      // (a truck that comes across: seen where it will be in a moment, with what hangs on it)
      const o = c.owner; if (o?.driver !== undefined && this.blockT < 3) { const vx = c.vx ?? o.vx ?? 0, vz = c.vz ?? o.vz ?? 0, v = Math.hypot(vx, vz), side = v > 1 ? Math.abs(vx * Math.cos(this.yaw) - vz * Math.sin(this.yaw)) / v : 0; if (side > 0.2 && c !== o.capsule) sys.near[sys.n - 1].r += SWING; if (side > 0.2) sys.put(c.ax + vx * 0.65, c.az + vz * 0.65, c.bx + vx * 0.65, c.bz + vz * 0.65, c.r, o, true); } }
    for (const m of ctx.movers) { if (m.owner === this || m.hidden || m.owner?.capsule || Math.abs(m.pos.x - X) > reach || Math.abs(m.pos.z - Z) > reach) continue; sys.put(m.pos.x, m.pos.z, m.pos.x, m.pos.z, Math.min(m.ped && !m.tow ? 1 : 0.85, m.radius ?? 1), m.owner || m); }      // (whoever has a body of their own is in the first list)
    // a customer who comes out of a drive or turns into one looks at the garage, not at us: seen where they will be in a moment
    const east = Math.sin(this.yaw) > 0.9 && Math.abs(Z - H0) < 0.6;
    for (const c of ctx.allCars) {
      // (one in the far lane who signals to turn across ours goes first, as long as we can still stop for it)
      const e = east && TURNS.has(c.mode) && c.pos.z > 13.5 && c.speed > 1 && this.blockT < 2 ? c.fac?.L.carEntry?.[0] : null, gap = e ? e.x - 0.9 - X - this.half : -1;
      if (e && e.x - c.pos.x < 8 && e.x - c.pos.x > -1 && gap > 0.3 + (this.speed * this.speed) / (2 * BRAKE) && gap < reach) sys.put(e.x, 14.2, e.x, 11, 0.9, c, true);
      const v = c.speed || 0; if (Math.abs(v) < 0.8 || c.mode === 'gone' || Math.abs(c.pos.x - X) > reach + 4 || Math.abs(c.pos.z - Z) > reach + 4 || Math.abs(Math.sin(c.yaw - this.yaw)) < 0.3) continue;
      const l = Math.sign(v) * (1.4 + Math.abs(v) * 0.85); sys.put(c.pos.x, c.pos.z, c.pos.x + Math.sin(c.yaw) * l, c.pos.z + Math.cos(c.yaw) * l, 0.75, c);
    }
    // somebody has been waiting at the kerb for a gap: we make one (after a while also for those who stand before the crossing at the corner)
    if (this.onRoad) for (const c of sys.cars) if (c !== this && c.wait > (c.overZ ? 0.8 : 4) && c.speed < 0.6 && Math.abs(Math.sin(c.yaw - this.yaw)) > 0.4 && Math.abs(c.pos.x - X) < reach && Math.abs(c.pos.z - Z) < reach) { const l = c.wait > 9 ? 8.2 : c.half + 2.6, bx = c.pos.x + Math.sin(c.yaw) * l, bz = c.pos.z + Math.cos(c.yaw) * l, along = Math.abs(Math.sin(this.yaw)) > 0.7, ahead = along ? (c.pos.x - X) * Math.sin(this.yaw) : (c.pos.z - Z) * Math.cos(this.yaw); if (this.canStop(bx, bz) && ahead - this.half - 0.8 > 1 + (this.speed * this.speed) / (2 * BRAKE)) sys.put(c.pos.x, c.pos.z, bx, bz, 0.8, c); }
    // the player's truck with its nose at the kerb is let out, for LET seconds at most
    const pl = ctx.player, V = sys.truck, me = sys.me; if (V && sys.letT < (V.mode === 'auto' ? 14 : LET) && Math.abs(Math.sin(V.yaw - this.yaw)) > 0.6 && Math.abs(V.pos.x - X) < reach && Math.abs(V.pos.z - Z) < reach) { const l = 2.2 + Math.abs(V.speed || 0) * 0.7, k = (V.speed || 0) < -0.2 ? -1 : 1, bx = V.pos.x + Math.sin(V.yaw) * l * k, bz = V.pos.z + Math.cos(V.yaw) * l * k; if (this.canStop(bx, bz)) sys.put(V.pos.x, V.pos.z, bx, bz, 0.8, V); }
    // (the boss stands in the way and looks at the clouds: after two seconds it creeps on, and its bumper moves them aside; at walking pace it passes closer.
    //  Whoever runs into the street is seen where they will be in a moment)
    if (pl.onFoot && !(this.nudge > 0) && Math.abs(pl.pos.x - X) < reach && Math.abs(pl.pos.z - Z) < reach) { const q = this.speed < 2.4 ? 0 : 0.6; sys.put(pl.pos.x, pl.pos.z, pl.pos.x + me.vx * q, pl.pos.z + me.vz * q, this.speed < 2.4 ? 0.28 : 0.45, pl); }
    const n = sys.n, near = sys.near; if (!n) return far;
    for (let d = 0; d <= far; d += 0.4) {
      at(r, Math.min(nose + d, this.end + this.half), _c);
      for (let i = 0; i < n; i++) {
        const c = near[i], sx = c.bx - c.ax, sz = c.bz - c.az, l = sx * sx + sz * sz || 1e-6, t = clamp(((_c.x - c.ax) * sx + (_c.z - c.az) * sz) / l, 0, 1), e = Math.hypot(_c.x - c.ax - sx * t, _c.z - c.az - sz * t);
        if (e < c.r + w * 0.92) { if (d < 0.05 && this.inside(c)) continue; this.by = c.owner; this.cross = c.cross; return d; }
      }
      if (nose + d > this.end + this.half) break;
    }
    return far;
  }
  /** Could it still stop before this place without standing on its nose? */
  canStop(x, z) { return Math.hypot(x - this.pos.x, z - this.pos.z) - this.half > 1.6 + (this.speed * this.speed) / (2 * BRAKE); }
  /** Something that already overlaps our own body cannot be braked for (a door next to us), nor somebody who comes from behind: neither holds us for ever. */
  inside(c) { const o = c.owner, dx = (c.ax + c.bx) / 2 - this.pos.x, dz = (c.az + c.bz) / 2 - this.pos.z; return !!o && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) < 0 && !this.back || (this.blockT > 4 && o.blockedBy === this && this.id < (o.id || 0))); }

  /** Is somebody coming on the street we are about to join at rail position s? */
  coming(j, sec, over = false) {
    at(this.rail, j.s, _c); const r = j.road, ax = r.axis === 'x', u = ax ? _c.x : _c.z, v = j.lane;      // (the lane we go to: whoever drives in the other one does not matter)
    for (const c of this.ctx.allCars) if (c.mode !== 'gone' && this.meets(c, r, ax, u, v, sec, c.speed)) return true;
    // a customer who is about to turn across our lane just behind the corner looks at the garage, not at us
    if (ax && r === TOWN.roads.harbor && v < 13.5) for (const c of this.ctx.allCars) { const e = TURNS.has(c.mode) && c.pos.z > 12 && (this.wait < 8 || c.speed > 0.5) ? c.fac?.L.carEntry?.[0] : null; if (e && e.x - u > -1.5 && e.x - u < 8 && e.x - c.pos.x < (over ? 9 : this.wait < 6 ? 24 : this.wait < 12 ? 14 : 9) && e.x - c.pos.x > -1.5) return true; }
    // (over a crossing only when nobody rolls out of a drive just before it: they are not in the lane yet, but will be)
    if (!over && this.wait < 14) for (const c of this.sys.cars) { const q = c.joinT; if (c === this || !q || q.road !== r || Math.abs(q.lane - v) > 0.6 || c.speed < 0.6) continue; at(c.rail, q.s, _d); const d = (u - (ax ? _d.x : _d.z)) * r.dir; if (d > 0 && d < 12) return true; }
    for (const c of this.sys.cars) if (!(c.stopped || c.gone || (c.by === this && c.speed < 0.3)) && this.meets(c, r, ax, u, v, sec, c.speed * (c.back ? -1 : 1))) return true;      // (one that stands and lets us out is not coming)
    if (this.wait < 14) for (const c of this.ctx.vehicles?.list || []) if (Math.abs(c.wheelSpeed || c.speed || 0) > 0.3 && this.meets(c, r, ax, u, v, sec, Math.abs(c.speed || c.wheelSpeed))) return true;
    return false;
  }
  meets(o, r, ax, u, v, sec, speed) {
    if (o === this || (this.wait > 8 && Math.abs(speed || 0) < 0.3)) return false;      // (one of us has to go first: whoever stands is not coming)
    const p = o.pos, q = ax ? p.x : p.z, w = ax ? p.z : p.x; if (Math.abs(w - v) > 1.25) return false;
    const d = (u - q) * r.dir, vel = Math.max(0, speed * (ax ? Math.sin(o.yaw) : Math.cos(o.yaw)) * r.dir); return d > -2.8 && d < 3.4 + vel * sec;      // (from a standstill round the bend: that long until we are as fast as they are)
  }

  // ---------------------------------------------------------------- round what stands in the lane
  /** The player's truck, a car on somebody's hook, a bus at its stop: one may drive round it. Whoever waits in a queue, for a crossing or to turn is waited for. */
  round(o) { return !!o && (o === this.ctx.player ? this.byStill > 3 : roundable(o)); }
  /** Metres until our line leaves this lane of the street (a turn, a drive), 1e9 = it goes on to the tunnel (the cars for the ferry turn off just before it). */
  leaves(r, ax, v) { const l = this.rail; for (let i = 0; i < l.length; i += 2) { if (l[i].s <= this.s) continue; if (l[i].s > this.end) return this.end - this.s; if (Math.abs((ax ? l[i].z : l[i].x) - v) > 0.35 || roadAt(l[i].x, l[i].z) !== r) return Math.abs(l[i].x) > 60 && Math.abs(l[l.length - 1].x) > 62 ? 1e9 : l[i].s - this.s; } return 1e9; }
  /**
   * Round who stands or creeps ahead (passing.js: truck and towed car are one long thing), or back to our own lane when they are behind us. Decides early and once, signals, goes.
   * false = not now: it turns off soon, people are on a crossing, somebody is in the other lane. Then it follows.
   */
  relane(dt, top) {
    if (this.back || this.laneT > 0) return false; const p = this.pos, r = roadAt(p.x, p.z); if (!r) return false;
    const ax = r.axis === 'x', dir = r.dir, u = (ax ? p.x : p.z) * dir, v = ax ? p.z : p.x, f = ax ? Math.sin(this.yaw) : Math.cos(this.yaw); if (f * dir < 0.995) return false;
    if (this.road0 !== r) { this.road0 = r; this.lane0 = this.lat0 = undefined; }      // (round a corner: the lane it left was one of the other street, a place there means nothing here)
    const c = middle(r), near = v < c === r.lanes[0] < c ? 0 : 1, mine = this.lane0 ?? near, hw = this.width / 2, g = ahead(this.ctx, r, this, u, r.lanes[mine], hw + 0.12, this.lane0 === undefined ? 0.2 - this.half : this.half + SPARE, this.half + SEE, this.half * 2 + SPARE, _g), gap = g.from - u - this.half;
    let to, L, mineStays = false;
    if (this.lane0 !== undefined) {      // we are beside them or past them
      let step = 0; if ((g.hit && (g.round || g.v < 1.5)) || !laneFree(this.ctx, r, this, u, r.lanes[mine], this.half, hw, u + this.half + 5, this.speed)) {
        // not past them yet, and something at the kerb sticks out in this lane as well: a small step round that one
        const h = ahead(this.ctx, r, this, u, v, hw + 0.05, 0.2 - this.half, this.half + SEE, 3, _g), side = v < c ? -1 : 1, need = (side > 0 ? h.lo : h.hi) - side * (hw + 0.12); step = h.hit && h.round && h.v < 1 ? (v - need) * side : 0; if (step < 0.05 || step > DODGE || h.from - u - this.half > 8 || h.from - u - this.half < 1) return false;
        to = need; L = Math.max(3, Math.min(6, h.from - u - this.half)); mineStays = true;
      } else to = this.lat0 ?? r.lanes[mine];
      if (!mineStays) L = Math.max(4.7, this.speed * 1.4); if (this.leaves(r, ax, v) < L + 3) { this.lane0 = undefined; return false; }
    } else {
      if (!g.hit || !g.round || g.v > Math.min(4.4, top * 0.68) || gap > SEE || atCorner(r, g)) { this.slowT = 0; return false; } this.slowT += dt;
      const own = r.lanes[mine] < c ? -1 : 1, need = (own > 0 ? g.lo : g.hi) - own * (hw + 0.18), step = (v - need) * own, turn = this.leaves(r, ax, v); if (step <= 0.02) return false;
      to = step < DODGE ? need : passLine(r, -own, this.width); if (step >= DODGE) { this.signT = 0.4; this.laneSide = -own * dir * (ax ? 1 : -1) > 0 ? -1 : 1; }
      // (between the truck and the wreck it wants, with no room to swing out and none to back up: after ten seconds it squeezes out, or they stand for good)
      if (gap > OUT || gap < (this.byStill > 10 ? -0.4 : 1.5) + Math.max(0, this.half - 1.7) * 3 || (this.slowT < 0.5 && gap > 5)) return false; const end = g.to - u + this.half; if (turn < end + (step < DODGE ? 5 : SPARE + 10) || (g.v > 1 && ((end + SPARE) / (top - g.v)) * top > Math.min(60, turn - 12))) return false;
      if (step >= DODGE) { if (!laneFree(this.ctx, r, this, u, to, this.half, hw, u + end, this.speed)) return false; for (let i = 0; i < DRIVE.zebras.length; i++) if (this.sys.zebras[i] > 0) { const z = DRIVE.zebras[i], a = (ax ? z.minX : z.minZ) * dir - u, b = (ax ? z.maxX : z.maxZ) * dir - u; if (Math.max(a, b) > 0 && Math.min(a, b) < end && (ax ? z.minZ < v && z.maxZ > v : z.minX < v && z.maxX > v)) return false; } }
      L = Math.max(3.8, Math.min(gap + 0.2, 4 + this.speed * 0.9) - Math.max(0, this.half - 1.4) * 2);      // (a bus: its tail follows later)
    }
    const l = this.legs[this.leg], w = l.pts || l.line?.pts, stop = l.to !== undefined ? at(this.rail, l.to, _v2) && (ax ? _v2.x : _v2.z) * dir : null, turn = this.leaves(r, ax, v), pts = [], put = (a, b) => pts.push(ax ? { x: a * dir, z: b } : { x: b, z: a * dir }), nose = this.axle + 0.15; put(u - this.axle - 1.5, v); put(u + nose, v); put(u + nose + L, to);
    if (turn < 1e9) { const e = this.rail[this.rail.length - 1], rest = stop !== null ? [ax ? { x: e.x, z: v } : { x: v, z: e.z }] : this.way(r, ax); if (!rest) return false; if (stop !== null && this.lane0 !== undefined) rest[0][ax ? 'z' : 'x'] = to; if (this.lane0 === undefined) { const back = u + turn - (Math.abs(to - v) < DODGE + 0.02 ? 1 : 3), ramp = Math.abs(to - v) < DODGE + 0.02 ? 3.2 : 7; if (back - ramp < u + nose + L) return false; put(back - ramp, to); put(back, stop !== null ? v : r.lanes[mine]); } pts.push(...rest); } else { const e = this.rail[this.rail.length - 1]; put((ax ? e.x : e.z) * dir, to); }
    this.legs[this.leg] = { ...l, line: null, pts: w, from: undefined, to: undefined, rail: facts(rail(pts, this.street ? 2.2 : l.radius)) }; this.s = this.axle + 1.5; this.end = this.rail[this.rail.length - 1].s; this.stay = -1; this.slowT = 0;
    if (stop !== null) { const q = this.rail.find((k) => (ax ? k.x : k.z) * dir >= stop); this.end = q ? q.s : this.end; this.legs[this.leg].to = this.end; }      // (a bus that still has its stop ahead)
    if (this.lane0 === undefined) this.lat0 = v; this.lane0 = this.lane0 === undefined || mineStays ? mine : undefined; this.laneT = 2.2; this.laneSide = (to - v) * dir * (ax ? 1 : -1) > 0 ? -1 : 1; if (Math.abs(to - v) < DODGE + 0.1) this.laneSide = 0; this.place(); return true;
  }
  /** The corners of its route that are still to come. */
  way(r, ax) { const w = this.legs[this.leg].pts || this.legs[this.leg].line?.pts; if (!w) return null; let i = 0; for (let k = 0; k < w.length - 1; k++) { const a = w[k], b = w[k + 1]; if (Math.abs(ax ? a.z - b.z : a.x - b.x) < 0.1 && roadAt((a.x + b.x) / 2, (a.z + b.z) / 2) === r) i = k + 1; } return i ? w.slice(i) : null; }
  update(dt) {
    if (this.stopped) { this.speed = 0; this.wheelSpeed = 0; this.signal(0, dt); this.anim(dt); return; }
    const top = this.back ? 1.6 : this.legs[this.leg].speed || this.cruise || TRAFFIC.speed, left = this.end - this.s, r = this.rail, nose = this.s + this.half; this.laneT -= dt; this.yields = false;
    if (this.backT > 0) { this.reverse(dt); return; }
    // the bends ahead, the end of the leg
    const lastOut = this.legs[this.leg].out && this.leg === this.legs.length - 1; this.lineT = Math.max(0, this.lineT - dt * 0.5); this.bold -= dt; let v = lastOut ? top : Math.min(top, Math.sqrt(2 * BRAKE * 0.45 * Math.max(0, left)) + 0.06), sharp = 0, bend = 0;
    for (let d = 0; d < SIGNAL + 2; d += 0.75) { if (this.s + d > this.end) break; at(r, this.s + d, _c); const k = Math.abs(_c.k); if (k > 0.05) { v = Math.min(v, Math.sqrt(Math.max(CORNER * CORNER * clamp(0.32 / k, 0.35, 2.4), 0) + 2 * BRAKE * 0.5 * Math.max(0, d - 0.8))); if (sharp <= 0.12 && k > sharp) { sharp = k; bend = Math.sign(_c.k); } } }      // (the lamp shows the next bend, not the sharpest one)
    // the street we want to join: at the kerb, or before the crossing there
    let wait = 0; this.overZ = false; const j = this.back ? null : r.joins.find((q) => q.s > nose - 0.15);        // (with the nose over the kerb one goes)
    if (j) { const over = nose > j.hold + 0.6; this.overZ = over && j.s - j.hold > 1; const d = (over ? j.s : j.hold) - nose - 0.5; if (d < 9 && d > -0.6 && this.coming(j, j.s - j.hold > 1 ? (over ? 1.5 : this.wait < 9 ? 6 : 3.4) : this.wait < 14 ? 3.6 : 1.8, over)) { v = Math.min(v, Math.sqrt(2 * BRAKE * 0.55 * Math.max(0, d))); wait = d < 1.2 ? 1 : 0; this.yields = true; } }
    this.wait = wait ? this.wait + dt : j ? this.wait : 0; this.joinT = j || null;
    // whoever is ahead
    // (the next place where one must not stop, with those behind it that leave no room for a car in between)
    let zone = null, clear = 0; if (!this.back) for (const z of r.zones) { if (z.a < nose + 0.15) continue; if (!zone) { zone = z; clear = z.b; } else if (z.a - clear < this.half * 2 + LINE + 0.4) clear = Math.max(clear, z.b); else break; }
    const road0 = this.onRoad = this.street || (!this.back && !!roadAt(this.pos.x, this.pos.z)); let far = 3 + this.speed * 0.9 + (this.speed * this.speed) / (2 * BRAKE * 0.6) + (this.street ? 3 : 0); if (zone && zone.a < nose + far) far = Math.min(26, Math.max(far, clear + this.half * 2 + GAP + 0.6 - nose)); const free = this.free(far), o = this.by, still = !!o && pace(o) < 0.3;
    this.byStill = o && still && o === this.byWas ? this.byStill + dt : 0; this.byWas = o; const truck = !!o && o.driver !== undefined, onRoad = this.street || (truck && !!roadAt(this.pos.x, this.pos.z)), round = onRoad && still && this.round(o), gap = round ? this.room : onRoad && truck ? this.room - (Math.min(3, pace(o)) / 3) * (this.room - 2.5) : this.street && o === this.ctx.player ? 1.9 : GAP;
    if (free < far) v = Math.min(v, Math.sqrt(2 * BRAKE * 0.6 * Math.max(0, free - gap)));
    // crossings, drives, junctions: not into one that we could not leave again, and for people we stop at the line
    this.atZebra = zone && zone.zebra >= 0 && this.speed < 0.3 && zone.a - LINE - nose < 1.2 ? zone.zebra : -1;      // (the crossing it stands before: pedestrians.js)
    if (zone && zone.a < nose + far) {
      const z = zone, d = z.a - LINE - nose, stops = o instanceof TrafficCar && o.leg + 1 < o.legs.length ? o.end - o.s : 99,      // (one that is about to stop at the kerb: how far it still goes)
        full = free < far && nose + free - gap + (stops < 14 ? stops : 0) < clear + this.half * 2 + 0.3 && (this.cross || stops < 14 || Math.abs(o?.speed || 0) < 1.5), folk = z.zebra >= 0 && this.sys.folk(z.zebra, this);
      if ((full || folk) && d > (this.speed * this.speed) / (2 * BRAKE * 1.7) - 0.75) { v = Math.min(v, Math.sqrt(2 * BRAKE * 0.6 * Math.max(0, d))); this.yields = true; if (folk && this.speed < 0.3 && (this.lineT += dt * 1.5) > 4.5) { this.bold = 9; this.lineT = 0; } }
    }
    if (road0) v = Math.min(v, besideTow(this.ctx, this, this.half));
    if (this.stay >= 0) { v = 0; }      // (its driver waits: streets.js)
    if (this.speed > 1.2) this.passT = 0; else if (v > 0 && road0 && !this.back && (this.passT || 0) < 9 && this.passed()) { this.passT = (this.passT || 0) + dt; v = 0; }
    // round it, when the other lane is free
    this.signT -= dt; this.backed -= dt; const road = road0;
    if (road && this.laneT <= 0) {
      if (this.lane0 !== undefined || (o && this.round(o) && o !== this.ctx.player)) this.relane(dt, top); else this.slowT = 0;
      if (this.byStill > 2 && round && free < this.room - 0.9 && this.speed < 0.1 && !(this.backed > 0)) { if (this.canBack()) { this.backT = 1.6 + (this.room - free) / 1.2; this.backed = 12; } else this.tail?.askBack?.(1); }      // (nose to nose, or too close to get round it)
    }
    if (this.nudge > 0) { this.nudge -= dt; v = Math.min(v, 0.5); this.shoo(); } else if (!this.polite && this.blockT > (this.street ? 3.6 : 2) && this.blockedBy === this.ctx.player) this.nudge = 3.4;
    if (this.letT > 0) { const p = this.ctx.player, a = p.wheelAt; this.letT -= dt; if (!a || p.restT > 1 || Math.hypot(a.x - this.pos.x, a.z - this.pos.z) > this.half + 7) this.letT = 0; else v = 0; }      // (it has made room for the player: they go first)
    if (this.hold) v = 0;
    const by = free < gap + 0.6 && this.speed < 0.3 ? o : null; if (by !== this.blockedBy) this.honked = false; this.blockedBy = by; this.blockT = by ? this.blockT + dt : 0;
    if (by === this.ctx.player && this.street && !this.polite && this.blockT > 1.6 && !this.honked) { this.honked = true; this.ctx.sfxAt('honk', this.pos); }
    this.speed += clamp(v - this.speed, -BRAKE * 1.9 * dt, ACC * dt); if (this.speed < 0.02 && v < 0.05) this.speed = 0;
    const s0 = this.s; this.s = Math.min(this.end, this.s + this.speed * dt); this.wheelSpeed = this.speed * (this.back ? -1 : 1);
    const X0 = this.pos.x, Z0 = this.pos.z, Y0 = this.yaw; this.place(); if (intoPlayer(this.ctx, this, X0, Z0, Y0)) { this.s = s0; this.speed = 0; this.place(); } this.signal(this.laneT > 1 || this.signT > 0 ? this.laneSide : sharp > 0.12 ? (this.back ? -bend : bend) : wait && j ? 1 : 0, dt); this.anim(dt);
    if (this.end - this.s < 0.05) {
      if (this.leg + 1 < this.legs.length || !this.legs[this.leg].out) { this.speed = 0; this.wheelSpeed = 0; this.stopped = true; this.blockedBy = this.by = null; this.blockT = 0; this.o.onStop?.(this, this.leg); } else this.leave();
    } else if (!this.street && this.legs[this.leg].out && this.s > this.end * 0.4 && !this.ctx.near(this.pos, 5)) this.leave();
  }
  /** The boss dreams in the road and has been honked at: with the stick at rest they walk to the nearer kerb. */
  shoo() {
    const pl = this.ctx.player, p = pl.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, on = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw); if (!this.street || !pl.onFoot || on < 0 || on > this.half + 3 || Math.hypot(dx, dz) > this.half + 3) return; const r = roadAt(p.x, p.z); if (!r) return;
    const x = r.axis === 'x', side = (x ? p.z - r.z : p.x - r.x) < 0 ? -1.5 : 1.5; pl.drift = x ? { x: 0, z: side } : { x: side, z: 0 };
  }
  /** A few steps back on its own line, slowly, as long as nobody is there. */
  reverse(dt) { this.backT -= dt; const go = this.backT > 0.3 && this.canBack() ? -1.2 : 0; this.speed = 0; this.s = Math.max(this.axle + 0.05, this.s + go * dt); this.wheelSpeed = go; this.by = null; this.place(); this.signal(0, dt); this.anim(dt); if (!go) this.backT = 0; }
  /** Is somebody in the other lane just driving round us (a bus, the rubbish truck, a customer)? They swing back in right before our nose: whoever stands lets them do it first. */
  passed() {
    const r = roadAt(this.pos.x, this.pos.z); if (!r) return false; const ax = r.axis === 'x', u = (ax ? this.pos.x : this.pos.z) * r.dir, w = ax ? this.pos.z : this.pos.x, side = (o, half) => { const d = (ax ? o.pos.x : o.pos.z) * r.dir - u, e = Math.abs((ax ? o.pos.z : o.pos.x) - w); return e > 0.5 && e < 3 && d > -this.half - half - 4 && d < this.half + half + 2.5 && o.speed > 0.6; };
    for (const c of this.sys.cars) if (c !== this && c.road0 === r && (c.lane0 !== undefined || c.laneT > 0.8) && side(c, c.half)) return true; for (const c of this.ctx.allCars) if (c.keeper?.r === r && c.keeper.out && c.keeper.passes && side(c, 1.4)) return true; return false;
  }
  /** Somebody before us wants to back up and we stand in their way: we go first, or ask whoever stands behind us. */
  askBack(n) { if (n > 5 || this.speed > 0.1 || this.backT > 0 || this.stopped) return; if (this.canBack()) this.backT = 1.9; else this.tail?.askBack?.(n + 1); }
  /** The player cannot get on because of us (room.js, MakeRoom): the same, and then they go first. -> somebody makes room */
  giveGround(n) {
    if (n > 7 || this.stopped || this.stay >= 0) return false; this.letT = Math.max(this.letT, 1); if (this.backT > 0 || this.speed > 0.1) return true;
    if (!this.canBack()) return this.tail?.giveGround?.(n + 1) || false; this.backT = 1.9; this.letT = 3.5; return true;
  }
  canBack() {
    this.tail = null; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), p = this.pos; if (this.s < this.axle + 1) return false; const tail = this.s - this.half; for (const z of this.rail.zones) if (z.zebra >= 0 && z.b < tail + 0.1 && z.b > tail - 1.5 && (this.blockT < 8 || this.sys.folk(z.zebra, this))) return false;      // (not onto a crossing; when nothing else helps over an empty one. A drive is no crossing)
    const near = (x, z, h) => { const dx = x - p.x, dz = z - p.z, on = -(dx * s + dz * c), side = Math.abs(dx * c - dz * s); return on > 0 && on < this.half + h + 1.2 && side < 1.5; };
    for (const o of this.ctx.capsules) if (o.owner !== this && near((o.ax + o.bx) / 2, (o.az + o.bz) / 2, Math.hypot(o.bx - o.ax, o.bz - o.az) / 2 + o.r)) { this.tail = o.owner; return false; } const q = this.ctx.player; if (q.onFoot && near(q.pos.x, q.pos.z, 0.4)) return false;
    for (const m of this.ctx.movers) if (m.owner !== this && !m.hidden && !m.owner?.capsule && near(m.pos.x, m.pos.z, m.radius || 0.5)) return false; return true;
  }
  /** side: 1 = left, -1 = right (as the car looks), 0 = off. */
  signal(side, dt) { if (side !== this.turn) { this.turn = side; this.blink = 0; } this.blink += dt; const on = side !== 0 && this.blink % 0.72 < 0.4; this.lamps[0].visible = on && side > 0; this.lamps[1].visible = on && side < 0; }
  anim(dt) { if (!this.ctx.near(this.pos, 3)) return; this.model.update(dt, this.wheelSpeed); reversing(this.own || this, this.group, this.width, this.half, this.wheelSpeed < -0.05); }
  /** Somebody else takes the body over (the ferry's deck): off the street, not back into the fleet. */
  release() { if (this.gone) return this.own; this.gone = true; detach(this.group); this.lamps[0].visible = this.lamps[1].visible = false; for (const m of this.movers) { const i = this.ctx.movers.indexOf(m); if (i >= 0) this.ctx.movers.splice(i, 1); } return this.own; }
  leave() { if (!this.gone) { this.remove(); this.o.onGone?.(this); } }
  remove() { if (this.gone) return; this.gone = true; detach(this.group); if (this.own) { this.lamps[0].visible = this.lamps[1].visible = false; this.sys.fleet.give(this.kind, this.own); } for (const m of this.movers) { const i = this.ctx.movers.indexOf(m); if (i >= 0) this.ctx.movers.splice(i, 1); } }
}

/** A line other cars drive too: worked out once, never changed. */
function line(pts) { const r = facts(rail(pts)); r.pts = pts; return r; }

/** The town's own cars, used again and again: a taxi that has left the picture is the next taxi. Ordinary cars: a few looks. */
function createFleet() {
  const free = {}, made = {};
  return {
    take(kind, look) {
      const l = free[kind] ||= []; if (l.length > (kind === 'car' && (made.car || 0) < 5 ? 2 : 0)) return l.splice(kind === 'car' ? Math.floor(Math.random() * l.length) : 0, 1)[0]; made[kind] = (made[kind] || 0) + 1;
      if (kind === 'car') { const m = M.createCar(look || M.randomCarLook({ vip: false })); m.setProblems?.([]); m.setDriver?.(shirtOf(M.randomCustomerLook?.() ?? null)); return { model: m, dims: m.dims, lamps: null }; }
      const [width, length] = TRAFFIC_TYPES[kind].size, m = M.createTrafficVehicle(kind); m.setSiren?.(false); return { model: m, dims: { width, length }, lamps: null };
    },
    give(kind, own) { own.model.setDoors?.(false); (free[kind] ||= []).push(own); },
  };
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
    ctx, cars, rail, unseen, line, roadAt, ZONES, fleet: createFleet(), me: { vx: 0, vz: 0, x: 0, z: 0 }, letT: 0, truck: null,
    // what is near the car that looks ahead: a list that is filled again and again, nothing is made for it
    near: [], n: 0, clear() { sys.n = 0; },
    put(ax, az, bx, bz, r, owner, cross = false) { const c = sys.near[sys.n] || (sys.near[sys.n] = { ax: 0, az: 0, bx: 0, bz: 0, r: 0, owner: null, cross: false }); c.cross = cross; c.ax = ax; c.az = az; c.bx = bx; c.bz = bz; c.r = r; c.owner = owner; sys.n++; },
    /** People on crossing i (index in DRIVE.zebras) or about to step on it? The player counts too. pedestrians.js fills `zebras`. */
    zebras: DRIVE.zebras.map(() => 0),
    folk(i, car) { const z = DRIVE.zebras[i], p = ctx.player; if (sys.zebras[i] > 0) return true; if (!p.onFoot || car.bold > 0) return false;      // (the boss who only stands there: after a while they come closer, slowly)
      const x = p.pos.x + sys.me.vx * 0.5, q = p.pos.z + sys.me.vz * 0.5, m = Math.hypot(sys.me.vx, sys.me.vz) > 0.4 ? 0.7 : 0.05; return x > z.minX - m && x < z.maxX + m && q > z.minZ - m && q < z.maxZ + m; },
    /** Somebody else's car starts here, where nobody looks: ours are gone. */
    clearAt(x, z, r) { for (const c of cars) if (!c.gone && Math.hypot(c.pos.x - x, c.pos.z - z) < r && !ctx.near(c.pos, 2)) c.leave(); },
    /** Metres to the next of our cars ahead of a car that somebody else moves (half = half its length); 99 = none near. */
    gap(p, yaw, half) { const s = Math.sin(yaw), k = Math.cos(yaw); let m = 99; for (const c of cars) { if (c.gone) continue; const dx = c.pos.x - p.x, dz = c.pos.z - p.z, on = dx * s + dz * k; if (on > 0 && Math.abs(dx * k - dz * s) < 1.25) m = Math.min(m, on - half - c.half); } return m; },
    drive(o) { const c = new TrafficCar(sys, o); cars.push(c); return c; },
    /** From the street to the post of a place and away again. null = no room upstream to start unseen, or somebody stands there. */
    visit(id, { look = M.randomCarLook({ vip: false }), onStop = null, onGone = null, inn: to = null, away = null, there = false } = {}) {      // inn, away: another post of the place; there: it has been standing there (nobody looks)
      const V = VISITS[id], path = to || V.path, harbor = TOWN.roads.harbor.lanes[0], W = TOWN.roads.west.lanes[1];
      const M0 = TOWN.roads.main.lanes[0], W0 = TOWN.roads.west.lanes[0], come = V.from === 'west' ? [{ x: 60, z: M0 }, { x: W0, z: M0 }, { x: W0, z: -14.4 }, { x: W, z: -8.6 }] :      // (only the inner lane turns off Main Street, as painted)
        [{ x: TOWN.edge.westX, z: harbor }, { x: path[0].x - 1.5, z: harbor }];
      const way = to || path.slice(0, V.stop + 1), inn = there ? way : unseen([...come, ...way]); if (!inn) return null;
      if (!there && (cars.some((c) => !c.gone && Math.hypot(c.pos.x - inn[0].x, c.pos.z - inn[0].z) < 7) || ctx.allCars.some((c) => Math.hypot(c.pos.x - inn[0].x, c.pos.z - inn[0].z) < 7))) return null;
      const end = { x: TOWN.edge.eastX, z: harbor }, out = (away || V.away || [{ pts: path.slice(V.stop) }]).map((l) => ({ ...l, pts: [...l.pts] })), q = out[out.length - 1]; q.pts.push(end); q.out = true;
      const c = sys.drive({ look, legs: [{ pts: inn }, ...out], onStop, onGone }); if (there) { c.s = c.end; c.place(); }
      return c;
    },
    update(dt) {
      let V = ctx.player.vehicle; if (!V) for (const v of ctx.vehicles?.list || []) if (v.mode === 'auto') V = v; sys.truck = V; const p = ctx.player, m = sys.me, dx = p.pos.x - m.x, dz = p.pos.z - m.z, k = dt > 0 && Math.hypot(dx, dz) < 1 ? 1 / dt : 0; m.vx += (dx * k - m.vx) * 0.4; m.vz += (dz * k - m.vz) * 0.4; m.x = p.pos.x; m.z = p.pos.z;
      // (its nose at the kerb, and it has not moved for a while: then it does not want to come out)
      const road = V && roadAt(V.pos.x, V.pos.z); if (!V || road || Math.abs(V.speed || 0) > 0.6) sys.letT = Math.max(0, sys.letT - dt * (road ? 9 : 1)); else sys.letT = Math.min(15, sys.letT + dt);
      for (const c of cars) if (!c.gone) c.update(dt); for (let i = cars.length - 1; i >= 0; i--) if (cars[i].gone) cars.splice(i, 1); },
    dispose() { for (const c of cars) c.remove(); cars.length = 0; const i = ctx.capsuleSources.indexOf(pushCaps); if (i >= 0) ctx.capsuleSources.splice(i, 1); },
  };
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.visit = (id, n = 6) => { const c = sys.visit(id, { onStop: (q) => { q.leaveT = n; } }); return c && c.id; }; });      // (dev)
  return sys;
});
