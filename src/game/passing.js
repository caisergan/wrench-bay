// What is in the way in a street, and how one gets past it (TOWN.md 4.10): the shared eyes of the customers' cars (cars.js) and of the town's traffic
// (traffic.js). Everything is measured on real shapes, the capsules of ctx.capsules: a tow truck is 0.85 m to each side, not a circle of its length.
//   Along a street: u = metres in the direction of travel, lat = the coordinate across it (z on Harbour and Main Street, x on the avenues).
//   ahead(...)      the first thing in a lane, together with everything so close before it that nobody fits in between: truck and towed car are one long thing
//   laneFree(...)   may one go to the other lane now?
//   passLine(...)   the line of somebody who passes: a hand's breadth from the kerb
//   LaneKeeper      a customer's car on a street: keeps to its lane, sees the truck early, signals, passes, goes back; or follows calmly
import * as THREE from 'three';
import { DRIVE, TOWN } from '../config.js';
import { clamp } from './util.js';

const ROADS = Object.values(TOWN.roads);
export const roadAt = (x, z) => { for (const r of ROADS) { const a = r.axis === 'x', v = a ? z - r.z : x - r.x, u = a ? x : z; if (Math.abs(v) < r.halfWidth && u > r.from && u < r.to) return r; } return null; };
export const middle = (r) => (r.axis === 'x' ? r.z : r.x);
export const passLine = (r, side, width) => middle(r) + side * Math.min(1.06, r.halfWidth - width / 2 - (width > 1.7 ? 0.02 : 0.09));      // (a bus takes the gutter as well)

/** ctx.capsules, and what cars keep off though nothing stands there (ctx.keepOff: the stretch a tow truck needs to back up to a wreck, dispatcher.js). Only cars look at it; whoever is between that truck and the stretch
 *  drives on through it: the truck waits behind them. */
const between = (k, p) => { const t = k.truck?.pos; if (!t || !p) return false; const x = (k.ax + k.bx) / 2 - t.x, z = (k.az + k.bz) / 2 - t.z, l = Math.hypot(x, z) || 1, X = p.x - t.x, Z = p.z - t.z, on = (X * x + Z * z) / l; return on > 0 && on < l && Math.abs(X * z - Z * x) / l < 1.2; };
const _all = []; export function shapes(ctx, self = null) { const k = ctx.keepOff; if (!k || between(k, self?.pos)) return ctx.capsules; _all.length = 0; for (const c of ctx.capsules) _all.push(c); _all.push(k); return _all; }
/** How fast it really gets on, m/s: a truck or car that the player pushes against something stands, whatever the stick asks for (that is its `speed`) and however it trembles. */
export const pace = (o) => (byPlayer(o) && o.ctx?.player.standT > 1 ? 0 : o.driver !== undefined && o.vx !== undefined ? Math.hypot(o.vx, o.vz) : Math.abs(o.speed || o.wheelSpeed || 0));
/** Metres per second along the street. */
function along(o, r) {
  if (!o) return 0; const x = r.axis === 'x';
  if (o.vx !== undefined && o.driver !== undefined) return (x ? o.vx : o.vz) * r.dir;
  const v = o.speed || 0, y = o.yaw ?? 0; return v * (x ? Math.sin(y) : Math.cos(y)) * r.dir * (o.back ? -1 : 1);
}
/** A body one drives round when it stands or creeps: a truck, a car on its hook or broken down at the kerb, a bus at its stop. Others queue for a reason: one waits behind them. */
export function roundable(o) { return !!o && (o.driver !== undefined || !!o.spot || o.tow !== undefined || o.mode === 'rescueHold' || (!!o.rail && !!o.street && (o.stopped || o.stay >= 0) && !o.yields) || (o.truckWait > 0 && Math.max(o.blockT || 0, o.bodyT || 0) > 6)); }      // (... or somebody who has been behind such a truck for a while and cannot get past it: a bus)

const _g = { hit: false, from: 0, to: 0, lo: 0, hi: 0, v: 0, round: false, first: null };
/** out: hit, from .. to along u, lo .. hi across, v = the speed of the fastest of them, round = the first one may be passed, first = its owner. */
export function ahead(ctx, r, self, u, lat, hw, back, reach, room, out = _g) {
  out.hit = false; out.first = null; const x = r.axis === 'x', dir = r.dir, caps = shapes(ctx, self), n = caps.length; let best = 1e9;
  for (let i = 0; i < n; i++) {
    const c = caps[i], o = c.owner; if (o === self) continue; const a = (x ? c.ax : c.az) * dir, b = (x ? c.bx : c.bz) * dir, p = x ? c.az : c.ax, q = x ? c.bz : c.bx;
    const lo = Math.min(p, q) - c.r, hi = Math.max(p, q) + c.r; if (lo > lat + hw || hi < lat - hw) continue; const from = Math.min(a, b) - c.r, to = Math.max(a, b) + c.r;
    if (back <= 0 && from + to < 2 * u + 0.8) continue;      // (beside or behind us)
    if (c === ctx.keepOff && from < u + 1.4) continue;      // (already on the stretch that is kept free: on, out of it)
    if (to < u - back || from > u + reach || from > best || (o?.driver !== undefined && o.mode === 'parked')) continue; best = from; out.hit = true; out.from = from; out.to = to; out.lo = lo; out.hi = hi; out.v = along(o, r); out.first = o; out.round = roundable(o);
  }
  // what stands or creeps right before it belongs to it
  for (let more = out.hit, k = 0; more && k < 6; k++) {
    more = false;
    for (let i = 0; i < n; i++) {
      const c = caps[i], o = c.owner; if (o === self) continue; const a = (x ? c.ax : c.az) * dir, b = (x ? c.bx : c.bz) * dir, p = x ? c.az : c.ax, q = x ? c.bz : c.bx, lo = Math.min(p, q) - c.r, hi = Math.max(p, q) + c.r;
      if (lo > lat + hw + 0.3 || hi < lat - hw - 0.3) continue; const from = Math.min(a, b) - c.r, to = Math.max(a, b) + c.r; if (to <= out.to + 0.01 || from > out.to + (roundable(o) ? Math.max(room, 9) : room) || to < out.from) continue;
      const v = along(o, r); if (v > 3 && v > out.v + 1) continue; if (o?.driver !== undefined && o.mode === 'parked') continue; out.to = to; out.lo = Math.min(out.lo, lo); out.hi = Math.max(out.hi, hi); if (roundable(o)) out.v = Math.max(out.v, v); more = true;
    }
  }
  return out;
}
/**
 * May `self` (its middle at u, half long, hw half its width) go to the line `lat` and drive there up to `to`? Not when somebody is beside it there, comes from behind faster,
 * stands in that stretch, or walks there. ignore(owner) = does not count.
 */
export function laneFree(ctx, r, self, u, lat, half, hw, to, speed, ignore = null) {
  const x = r.axis === 'x', dir = r.dir, m = hw > 0.85 ? 0 : 0.06;
  for (const c of shapes(ctx, self)) {
    const o = c.owner; if (o === self || (ignore && ignore(o)) || (o?.driver !== undefined && o.mode === 'parked')) continue; const a = (x ? c.ax : c.az) * dir, b = (x ? c.bx : c.bz) * dir, p = x ? c.az : c.ax, q = x ? c.bz : c.bx;
    if (Math.min(p, q) - c.r > lat + hw + m || Math.max(p, q) + c.r < lat - hw - m) continue; const from = Math.min(a, b) - c.r, end = Math.max(a, b) + c.r, v = along(o, r);
    if (end < u - half) { if (u - half - end < 1.4 + Math.max(0, v - speed) * 2.8) return false; } else if (from < u + half + 1.6) return false; else if (from < to + 1 && v < 4) return false; else if (v < -0.5 && from < to + 10) return false;
  }
  for (const m of ctx.movers) if (!m.hidden && !m.owner?.capsule && folk(m.pos)) return false; const pl = ctx.player; if (pl.onFoot && folk(pl.pos)) return false; return true;
  function folk(p) { const w = (x ? p.z : p.x) - lat, d = (x ? p.x : p.z) * dir - u; return Math.abs(w) < hw + 0.5 && d > -half && d < Math.min(to - u + 1, 16); }
}

/** A truck with its nose out of a drive at u0 of this street (side: which kerb), on its way out: it is let out. */
export function comesOut(ctx, r, u0, side) {
  const x = r.axis === 'x'; for (const v of ctx.vehicles?.list || []) {
    if (v.mode === 'parked' || (pace(v) < 0.3 && v.driver === 'player')) continue; const u = (x ? v.pos.x : v.pos.z) * r.dir - u0, w = ((x ? v.pos.z : v.pos.x) - middle(r)) * side, f = (x ? Math.cos(v.yaw) : Math.sin(v.yaw)) * side;
    if (Math.abs(u) < 5 && w > 0.4 && w < r.halfWidth + 2.8 && f < -0.3) return true;
  } return false;
}
/** Metres from u to a truck of the crew that waits at a corner or in a drive to come onto this street just ahead (99 = none): it is let in once. */
export function waitsToJoin(ctx, r, u) {
  const x = r.axis === 'x'; for (const v of ctx.vehicles?.list || []) {
    if (v.mode !== 'auto') continue; const d = (x ? v.pos.x : v.pos.z) * r.dir - u, w = (x ? v.pos.z : v.pos.x) - middle(r), f = -Math.sign(w) * (x ? Math.cos(v.yaw) : Math.sin(v.yaw)); if (d > 3.6 && d < 13 && Math.abs(w) > 0.9 && Math.abs(w) < r.halfWidth + 3.6 && f > 0.6) return d;
  } return 99;
}
/** Is somebody coming along this lane that reaches u0 within `sec` seconds, or just passing it? (Whoever stands is not coming.) */
export function comes(ctx, r, self, lat, u0, sec) {
  // (one that stands with nothing before it is just setting off: it is coming as well)
  const off = (o) => (o.speed < 1.5 && (o.mode === 'exiting' || o.mode === 'arriving') && !o.waits && !(o.blockT > 0) && !(o.bodyT > 0) && !(o.backT > 0) && Math.abs(Math.sin(o.yaw) * (r.axis === 'x' ? 1 : 0) + Math.cos(o.yaw) * (r.axis === 'x' ? 0 : 1)) > 0.5 ? 1.5 : 0);
  const x = r.axis === 'x', hit = (o, w, u, v) => { const d = u0 - u; return Math.abs(w - lat) < 1.25 && v > 0.8 && d > -2.6 && d < 2.8 + v * sec; };
  for (const o of ctx.allCars) if (o !== self && o.mode !== 'gone' && o.mode !== 'lift' && !o.reverse && hit(o, x ? o.pos.z : o.pos.x, (x ? o.pos.x : o.pos.z) * r.dir, o.mode === 'exiting' && along(o, r) > 0 ? Math.max(o.speed, off(o)) : Math.max(along(o, r), off(o)))) return true;      // (one that swings into the lane is as fast as it drives, not as it gets on along the street)
  for (const o of ctx.traffic?.cars || []) if (!o.gone && !o.stopped && !o.back) { const v = along(o, r), w = x ? o.pos.z : o.pos.x, d = u0 - (x ? o.pos.x : o.pos.z) * r.dir; if (Math.abs(w - lat) < 1.25 && v > 0.8 && d > -o.half - 1.2 && d < o.half + 1.3 + (v * v) / 7) return true; }      // (the town's traffic lets us go first, as long as it can still stop)
  for (const o of ctx.vehicles?.list || []) if (o.mode !== 'parked' && hit(o, x ? o.pos.z : o.pos.x, (x ? o.pos.x : o.pos.z) * r.dir, along(o, r))) return true; return false;
}

/** A customer in the other lane who turns across this one into a drive, at u0 or just behind it: whoever comes out of a drive here lets them do it (also when they wait for a gap as well: or both take the same one). */
export function turnsAcross(ctx, r, self, lat, u0, rest) {
  const x = r.axis === 'x'; for (const o of ctx.allCars) {
    if (o === self || !(o.mode === 'arriving' || o.mode === 'offerIn') || o.path.length < 2 || (o.speed < 0.6 && !(o.giveT > 0 && o.giveT < 9))) continue; const p = o.path[0], n = o.path[1], w = x ? o.pos.z : o.pos.x, t = x ? n.z : n.x, d = (x ? p.x : p.z) * r.dir - u0;
    if (Math.abs(x ? n.x - p.x : n.z - p.z) < 0.5 && (w - lat) * (t - lat) < 0 && d > -2 && d < 12 && Math.hypot(p.x - o.pos.x, p.z - o.pos.z) / Math.max(2.5, o.speed) < (rest + 2.5 + Math.max(0, d)) / 4.5 + 1.2) return true;      // (they are there before us, or as we are)
  } return false;
}

const amber = new THREE.MeshBasicMaterial({ color: 0xffab2e }), lampGeo = new THREE.BoxGeometry(0.09, 0.09, 0.12);
/** Indicators: a small lamp at each corner, a pair a side: [left, right]. */
export function indicators(group, width, half) {
  return [1, -1].map((side) => { const g = new THREE.Group(); for (const e of [1, -1]) { const q = new THREE.Mesh(lampGeo, amber); q.position.set(side * (width / 2 - 0.06), width > 1.7 ? 0.7 : 0.52, e * (half - 0.08)); g.add(q); } g.visible = false; group.add(g); return g; });
}

const white = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
/** Reversing lamps: two small white ones at the tail, lit while it backs up (every frame; made when they are needed for the first time). keep = who remembers them. */
export function reversing(keep, group, width, half, on) {
  let g = keep.whiteLamps; if (!g) { if (!on) return; g = keep.whiteLamps = new THREE.Group(); for (const s of [1, -1]) { const q = new THREE.Mesh(lampGeo, white); q.position.set(s * (width / 2 - 0.27), width > 1.7 ? 0.7 : 0.52, -(half - 0.07)); g.add(q); } } if (g.parent !== group) group.add(g); g.visible = on;
}

export const SEE = 17, OUT = 10.5, SPARE = 2.8, DODGE = 0.42, SWING = 0.7;
const ROOM = 4.6, NEAR = 2.5;      // m: sees it from there; pulls out at the latest that near; kept to something that stands (room to swing out), to something that drives; behind us before we go back; a small step inside one's own lane
/** It rolls towards the end of the street, where it may turn: its tail goes wide there, so nobody goes beside it. */
export function atCorner(r, g) { if (g.v < 0.6) return false; let end = 1e9; for (const q of ROADS) if (q.axis !== r.axis) { const e = middle(q) * r.dir; if (e > g.to - 3) end = Math.min(end, e); } return end - g.to < 11; }
/** One customer's car on a straight stretch of a street. */
export class LaneKeeper {
  constructor(car, half, width) { this.car = car; this.half = half; this.hw = width / 2; this.width = width; this.r = null; this.lane = 0; this.a = this.b = 0; this.run = this.len = 1; this.side = 0; this.signT = 0; this.out = this.passes = this.wants = false; this.waitT = 0; this.back = 0; this.backT = 0; this.lamps = null; this.blink = 0; this.g = { ..._g }; this.slow = 0; }
  /** The stretch: its street, the lane of the next place on the way; false = this is not a straight stretch of a street. */
  on(pos, wp) {
    const r = roadAt(pos.x, pos.z); if (!r) return this.off(); const x = r.axis === 'x', w = x ? wp.z : wp.x, rest = ((x ? wp.x : wp.z) - (x ? pos.x : pos.z)) * r.dir;
    if (Math.abs(w - middle(r)) > r.halfWidth || rest < (this.r === r && Math.abs(this.lane - w) < 0.05 ? -1.5 : 1.2)) return this.off();      // (out of a drive one comes across the street first)
    this.u = (x ? pos.x : pos.z) * r.dir; this.lat = x ? pos.z : pos.x; this.rest = rest;
    if (this.r !== r || Math.abs(this.lane - w) > 0.05) { this.r = r; this.lane = w; this.a = this.lat; this.b = w; this.run = 0; this.len = clamp(Math.abs(w - this.lat) * 3.4, 1, 9); this.out = false; this.side = 0; this.wants = Math.abs(w - this.lat) > 1.3; if (this.wants) this.to(this.lat, 1); }      // (wants: over into the other lane, once that is free)
    return true;
  }
  off() { if (this.r) { this.r = null; this.out = false; this.signal(0, 1); } return false; }
  /** The lateral line d metres ahead. */
  at(d) { const k = clamp((this.run + d) / this.len, 0, 1); return this.a + (this.b - this.a) * k * k * (3 - 2 * k); }
  /** The line that just clears it on our side. */
  need(g, own) { return (own > 0 ? g.lo : g.hi) - own * (this.hw + 0.18); }
  to(lat, len) { this.a = this.lat; this.b = lat; this.run = 0; this.len = len; }
  /** Every frame: decides, moves the line on. turn: what comes after this stretch leads across the other lane. top: how fast we would like to go. */
  think(dt, speed, top, turn) {
    const ctx = this.car.ctx, r = this.r, c = middle(r), me = this.car, own = this.lane < c ? -1 : 1, left = this.rest + (turn ? 0.5 : 60), u = this.u, half = this.half; this.run += speed * dt; this.blink += dt; this.sees = this.cramped = false;
    const g = ahead(ctx, r, me, u, this.lane, this.hw + 0.12, this.out ? half + SPARE : -half + 0.2, half + SEE, half * 2 + SPARE, this.g);
    if (this.wants) { const s = (this.lane > this.lat ? 1 : -1) * r.dir * (r.axis === 'x' ? -1 : 1); this.signal(s, dt); if (laneFree(ctx, r, me, u, this.lane, half, this.hw, u + half + 6, speed) || this.rest < 3) { this.wants = false; this.side = s; this.signT = 1.1; this.to(this.lane, clamp(Math.abs(this.lane - this.lat) * 3.4, 4, 9)); } return; }
    // (a small step round something at the kerb, and that has pulled out before us meanwhile, or stands there now and wants to back up: decide again, now it takes the other lane)
    if (this.out && !this.passes && g.hit && g.round && (g.v > 0.5 ? g.from > u + half + 0.8 : speed < 0.1) && ((this.lane - this.need(g, own)) * own >= DODGE || (speed < 0.1 && (this.b - this.need(g, own)) * own > 0.04))) { this.out = false; this.waitT = 0; }      // (... or the small step is a hand's breadth too small by now)
    if (this.out) {
      // back again when they are a car's length behind us; whoever turns off across this lane anyway stays
      this.signal(this.signT > 0 ? this.side : 0, dt); this.signT -= dt; const block = g.hit && (g.round || g.v < 1.5) && g.to > u - half - SPARE && g.from < u + left;
      if (!block && !(turn && this.rest < 14) && this.run > this.len && laneFree(ctx, r, me, u, this.lane, half, this.hw, u + half + 4, speed)) { this.to(this.lane, clamp(speed * 1.3, 4.5, 8)); this.out = false; this.side = -this.side; this.signT = 1.1; }
      return;
    }
    if (this.signT > 0) { this.signT -= dt; this.signal(this.side, dt); if (this.signT <= 0) this.signal(0, dt); }
    const gap = g.from - u - half; if (!g.hit || !g.round || g.from > u + left || g.v > Math.min(4.4, top * 0.68) || gap > SEE || atCorner(r, g)) { this.waitT = 0; return; }
    this.sees = true;
    // a small step inside our own lane is enough: something at the kerb that sticks out a little
    const edge = own > 0 ? g.lo : g.hi, need = edge - own * (this.hw + 0.18), step = (this.lane - need) * own; if (step <= 0) return;
    if (step < DODGE) { if (gap < 7) { this.to(need, clamp(gap - 0.4, 2.2, 6)); this.out = true; this.passes = false; this.side = 0; } return; }
    const line = passLine(r, -own, this.width), way = ((g.to - u + half + SPARE) / Math.max(1, top - g.v)) * top; if (!turn && g.v > 1 && way > 60) return; if (turn && g.v > 1 && way > this.rest + 12) return;
    // it has to look before it goes: indicator first, then out, 6 to 10 m before it
    const side = -own * r.dir * (r.axis === 'x' ? 1 : -1) > 0 ? -1 : 1; this.side = side; this.signal(side, dt); this.waitT += dt; const tight = gap < 2.4 + speed * 0.3 && Math.abs(this.lat - line) > 0.7; this.cramped = tight && this.waitT > 2.5; if (gap > OUT || this.waitT < 0.5 || tight) return;      // (still over there, on its way back: it needs no room to swing out. cramped: it backs up for that, cars.js)
    const end = Math.min(g.to + half, u + left); if (!laneFree(ctx, r, me, u, line, half, this.hw, end, speed) || this.people(u, end)) return;
    this.to(line, clamp(gap - 0.9, 1.6, 8)); this.out = this.passes = true; this.signT = 0.9;
  }
  /** Somebody on a crossing in that stretch? */
  people(from, to) { const tr = this.car.ctx.traffic, x = this.r.axis === 'x', dir = this.r.dir; if (!tr?.zebras) return false; for (let i = 0; i < tr.zebras.length; i++) { const z = DRIVE.zebras[i]; if (tr.zebras[i] <= 0 || (x ? z.minZ < this.lane && z.maxZ > this.lane : z.minX < this.lane && z.maxX > this.lane) === false) continue; const a = (x ? z.minX : z.minZ) * dir, b = (x ? z.maxX : z.maxZ) * dir; if (Math.max(a, b) > from && Math.min(a, b) < to) return true; } return false; }
  signal(side, dt) { const c = this.car; if (!side && !this.lamps) return; this.lamps ||= indicators(c.group, this.width, this.half); if (side !== this.shown) { this.shown = side; this.blink = 0; } void dt; const on = side !== 0 && this.blink % 0.72 < 0.4; this.lamps[0].visible = on && side > 0; this.lamps[1].visible = on && side < 0; }
}

/** m/s beside a truck that stands or creeps with a car on its hook (it may move off any moment, and its tail goes wide), a little faster than it when it drives straight on; 99 = there is none beside or just ahead. */
export function besideTow(ctx, self, half) {
  const p = self.pos, s = Math.sin(self.yaw), k = Math.cos(self.yaw);
  for (const c of ctx.capsules) {
    if (c.vx === undefined) continue; const o = c.owner, v = Math.abs(o.speed || 0), straight = [c, o.capsule].every((b) => Math.abs((b.bx - b.ax) * k - (b.bz - b.az) * s) < 0.14 * Math.hypot(b.bx - b.ax, b.bz - b.az)); if (v > 4 && straight) continue;
    for (const q of [c, o.capsule]) { const x = (q.ax + q.bx) / 2 - p.x, z = (q.az + q.bz) / 2 - p.z, on = x * s + z * k, lat = Math.abs(x * k - z * s); if (lat > 1 && lat < 3 && on > -half - 1 && on < half + 7) return v > 1.5 && straight ? Math.max(4.2, v + 3) : v > 4 && on > 0 ? 2.4 : 4.2; }      // (it turns off at speed: its tail comes our way, we drop back)
  }
  return 99;
}

/** Bodies that a customer's car measures by their real shape: vehicles, cars on a hook or broken down, a customer's car with the player at the wheel. (The town's traffic and other customers have rules of their own.) */
export const solid = (o) => !!o && !!o.capsule && !o.rail && (!o.fac || o.mode === 'driven');
/** Does the player steer it? */
export const byPlayer = (o) => o.driver === 'player' || (!!o.fac && o.mode === 'driven');

/**
 * Metres to the first solid body on the way that is ahead of a car (point(d, out) = where its middle will be d metres on), and who it is. squeeze: m of the usual margin given up.
 * -> { d, v, who }: v = how fast it moves along with us.
 */
const _p = { x: 0, z: 0 }, _q = { x: 0, z: 0 }, _r = { d: 99, v: 0, who: null };
export function bodyAhead(ctx, self, point, half, hw, far, squeeze = 0) {
  _r.d = 99; _r.v = 0; _r.who = null; const pos = self.pos; let near = false; const all = shapes(ctx, self);
  for (const c of all) { const o = c.owner; if (o === self || !solid(o) || (o.driver !== undefined && o.mode === 'parked')) continue; if (Math.min(Math.hypot(c.ax - pos.x, c.az - pos.z), Math.hypot(c.bx - pos.x, c.bz - pos.z)) < far + half + 6) { near = true; break; } }
  if (!near) return _r; const w = hw + 0.1 - squeeze;
  point(0, _q); const inside = ctx.keepOff && dist(_q, ctx.keepOff.ax, ctx.keepOff.az, ctx.keepOff.bx, ctx.keepOff.bz) < ctx.keepOff.r + hw + 0.3;
  for (let d = half - hw; d <= far + half; d += 0.4) {
    point(d, _p);
    for (const c of all) {
      const o = c.owner; if (o === self || !solid(o) || (inside && c === ctx.keepOff) || (o.driver !== undefined && o.mode === 'parked')) continue; const wide = c !== o.capsule && o.vx !== undefined && Math.abs(Math.sin((o.yaw || 0) - self.yaw)) > 0.25 && Math.hypot(o.vx, o.vz) > 1 && d > half ? SWING : 0; const m = c.r + (dist(_q, c.ax, c.az, c.bx, c.bz) < c.r + hw + 0.4 ? hw - 0.06 : w + wide);      // (already alongside, it leans on us: only what is really in front counts)
      if (dist(_p, c.ax, c.az, c.bx, c.bz) < m) { if (behind(c, _p)) continue; done(o, d); return _r; }
      // it crosses our way: seen where it will be in a moment
      const vx = c.vx ?? o.vx ?? 0, vz = c.vz ?? o.vz ?? 0, v2 = vx * vx + vz * vz; if (v2 > 1) { const ux = _p.x - _q.x, uz = _p.z - _q.z, l = Math.hypot(ux, uz) || 1, side = Math.abs(ux * vz - uz * vx) / (l * Math.sqrt(v2)); if (side > 0.35 && d > half + 0.3 && dist(_p, c.ax + vx * 0.7, c.az + vz * 0.7, c.bx + vx * 0.7, c.bz + vz * 0.7) < c.r + w) { done(o, d); return _r; } }
    }
  }
  return _r;
  // something beside or behind our own middle cannot be braked for
  function behind(c, p) { const ux = p.x - _q.x, uz = p.z - _q.z, l = Math.hypot(ux, uz); if (l < 1e-3) return true; const t = nearest(_q, c); return ((c.ax + (c.bx - c.ax) * t) - _q.x) * ux + ((c.az + (c.bz - c.az) * t) - _q.z) * uz < 0; }
  function done(o, d) { const ux = _p.x - _q.x, uz = _p.z - _q.z, l = Math.hypot(ux, uz) || 1; _r.d = Math.max(0, d - (half - hw)); _r.who = o; _r.v = ((o.vx || 0) * ux + (o.vz || 0) * uz) / l; }
}
const nearest = (p, c) => { const sx = c.bx - c.ax, sz = c.bz - c.az; return clamp(((p.x - c.ax) * sx + (p.z - c.az) * sz) / (sx * sx + sz * sz || 1e-6), 0, 1); };
const dist = (p, ax, az, bx, bz) => { const sx = bx - ax, sz = bz - az, t = clamp(((p.x - ax) * sx + (p.z - az) * sz) / (sx * sx + sz * sz || 1e-6), 0, 1); return Math.hypot(p.x - ax - sx * t, p.z - az - sz * t); };
/** Places in a queue whose head waits for a truck (1 = right behind it, 0 = another reason): nobody in it honks or squeezes past. It empties by itself when the head drives on, also when two wait for each other. */
export const queueOf = (head, next) => (head ? 1 : next?.truckWait > 0 && next.truckWait < 9 ? next.truckWait + 1 : 0);
/** Does o wait for `me`, itself or through others (a ring)? One of them has to back up then. */
export function waitsFor(o, me) { for (let k = 0; o && typeof o === 'object' && k < 9; k++) { if (o === me) return k > 0; if (o.driver !== undefined ? o.mode === 'parked' : o.speed > 0.3) return false; o = (o.bodyT > 0 ? o.bodyBy : null) || o.blockedBy || (o.rail ? o.by : o.waits && o.pedBy) || o.driver?.td?.blocker || null; } return false; }
/** The speed that keeps `keep` metres to something `d` metres away that moves at v. */
export const follow = (d, v, keep, brake = 4) => Math.sqrt(Math.max(0, Math.max(0, v) ** 2 + 2 * brake * (d - keep)));
export { ROOM as STAND, NEAR as DRIVE_GAP };
