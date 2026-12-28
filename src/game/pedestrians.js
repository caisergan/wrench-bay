// People on the pavement (TOWN.md 4.10): they stroll from place to place, look at the sea and into shop windows, sit on benches, wait for the bus and cross on the
// zebras. They want nothing from the player. Rules:
//   - they give way to the player and to each other (crowd.js), wait at the kerb until the street is free, and stop for cars that come out of a drive;
//   - the ordinary traffic stops for whoever waits at a crossing (traffic.zebras); customers' cars and the player do not have to;
//   - they come and go where nobody looks; at most PEDESTRIANS.inView of them are in the picture. Twelve people are made once and used again and again.
//   ctx.walkers   { list, person({ x, z, yaw }) -> Stroller | null for somebody else's play (bus, ice-cream van): .follow(points, then), .free() = strolls on,
//                   nearest(p, r, test), wave(p, n), waiting(busStop) -> Stroller[] }
// Debug: __game.walkers().
import * as M from '../models/index.js';
import { DRIVE, PEDESTRIANS } from '../config.js';
import { townOpen } from '../core/state.js';
import { events } from '../core/events.js';
import { registerSystem } from './registry.js';
import { Passer, crowdOf } from './crowd.js';
import { act } from './moods.js';
import { clamp, damp, detach, lerpAngle, rand } from './util.js';

const P = PEDESTRIANS, Z = DRIVE.zebras, LOOKS = ['readPhone', 'phone', 'wait', 'sip', 'armsFolded'], CARS = 5, HOLD = 9, SEATED = ['readPhone', 'eat', 'sip', 'phone'];

// ---------------------------------------------------------------- the net: where the lines meet, and the crossings between them
/** Crossing i as the two kerbs it joins: a and b. */
const CROSS = Z.map((b) => { const x = (b.minX + b.maxX) / 2, z = (b.minZ + b.maxZ) / 2, along = b.maxZ - b.minZ > b.maxX - b.minX; return along ? { a: { x, z: b.minZ - 0.38 }, b: { x, z: b.maxZ + 0.42 } } : { a: { x: b.minX - 0.4, z }, b: { x: b.maxX + 0.4, z } }; });
const on = (l, p) => (l[0] === 'x' ? { x: clamp(p.x, l[2], l[3]), z: l[1] } : { x: l[1], z: clamp(p.z, l[2], l[3]) }), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const NODES = [], LINKS = [];
function node(p, line) { let i = NODES.findIndex((n) => dist(n, p) < 0.4); if (i < 0) { i = NODES.length; NODES.push({ x: p.x, z: p.z, lines: new Set(), to: [] }); } NODES[i].lines.add(line); return i; }
P.lines.forEach((l, i) => { node(on(l, { x: -99, z: -99 }), i); node(on(l, { x: 99, z: 99 }), i); P.lines.forEach((m, k) => { if (k <= i || m[0] === l[0]) return; const p = l[0] === 'x' ? { x: m[1], z: l[1] } : { x: l[1], z: m[1] }; if (dist(on(l, p), p) < 0.2 && dist(on(m, p), p) < 0.2) { node(p, i); node(p, k); } }); });
CROSS.forEach((c, i) => { const near = (p) => { let b = 0, d = 1e9; P.lines.forEach((l, k) => { const e = dist(on(l, p), p); if (e < d) { d = e; b = k; } }); return node(on(P.lines[b], p), b); }; LINKS.push([near(c.a), near(c.b), i]); });
P.lines.forEach((l, i) => { const on1 = NODES.map((n, k) => k).filter((k) => NODES[k].lines.has(i)).sort((a, b) => (l[0] === 'x' ? NODES[a].x - NODES[b].x : NODES[a].z - NODES[b].z)); for (let k = 1; k < on1.length; k++) LINKS.push([on1[k - 1], on1[k], -1]); });
for (const [a, b, c] of LINKS) { const d = dist(NODES[a], NODES[b]) + (c >= 0 ? 7 : 0); NODES[a].to.push([b, d, c]); NODES[b].to.push([a, d, c]); }
const stray = (p) => P.lines[lineAt(p)][4] ?? 0.16;
const lineAt = (p) => { let b = 0, d = 1e9; P.lines.forEach((l, k) => { const e = dist(on(l, p), p); if (e < d) { d = e; b = k; } }); return b; };
/** From p to q over the net: [{ x, z, cross }] (cross = the crossing that leads to this point, or -1). */
function route(p, q) {
  const a = lineAt(p), b = lineAt(q), A = on(P.lines[a], p), B = on(P.lines[b], q); if (a === b) return [{ ...A, cross: -1 }, { ...B, cross: -1 }, { x: q.x, z: q.z, cross: -1 }];
  const d = NODES.map((n) => (n.lines.has(a) ? dist(n, A) : 1e9)), from = NODES.map(() => null), open = new Set(NODES.keys());
  while (open.size) { let u = -1; for (const i of open) if (u < 0 || d[i] < d[u]) u = i; open.delete(u); if (d[u] > 1e8) break; for (const [v, w, c] of NODES[u].to) if (d[u] + w < d[v]) { d[v] = d[u] + w; from[v] = [u, c]; } }
  let e = -1; NODES.forEach((n, i) => { if (n.lines.has(b) && (e < 0 || d[i] + dist(n, B) < d[e] + dist(NODES[e], B))) e = i; }); if (e < 0 || d[e] > 1e8) return null;
  const out = [{ ...B, cross: -1 }, { x: q.x, z: q.z, cross: -1 }]; for (let k = e; k >= 0;) { const f = from[k]; out.unshift({ x: NODES[k].x, z: NODES[k].z, cross: f ? f[1] : -1 }); k = f ? f[0] : -1; } out.unshift({ ...A, cross: -1 }); return out;
}

class Stroller extends Passer {
  constructor(ctx, sys, i) { super(ctx, M.createCharacter(M.pedestrianLook(i)), P.speed * rand(0.88, 1.1)); this.sys = sys; this.i = i; this.state = 'off'; this.mover = { pos: this.pos, radius: 0.34, ped: true, hidden: true, owner: this }; this.t = 0; this.legs = []; this.spot = null; this.cross = -1; this.waveT = 0; this.then = null; this.side = rand(-0.16, 0.16); this.waitT = 0; this.held = 0; }
  put(p, yaw) { this.pos.set(p.x, 0, p.z); this.yaw = this.targetYaw = yaw; this.group.rotation.y = yaw; this.cur = 0; this.path = []; this.legs = []; this.spot = null; this.cross = -1; this.idleYaw = null; this.then = null; this.stops = 1 + Math.floor(Math.random() * 3); this.sit(false); this.ctx.root.add(this.group); this.enter(); this.ctx.movers.push(this.mover); this.state = 'walk'; }
  off() { if (this.state === 'off') return; this.state = 'off'; act(this, null); this.sit(false); this.exit(); detach(this.group); this.mover.hidden = true; const m = this.ctx.movers, i = m.indexOf(this.mover); if (i >= 0) m.splice(i, 1); }
  sit(v) { if (this.sitting === v) return; this.sitting = v; this.ch.setSitting(v); }
  get busy() { return this.state === 'script'; }

  /** Off to a spot, or to any place. */
  goTo(q) {
    const r = route(this.pos, q); if (!r) return false; this.sit(false); act(this, null); this.idleYaw = null; this.spot = q.yaw === undefined ? null : q; this.state = 'walk'; this.cross = -1;
    this.legs = [[]]; r.forEach((p, i) => { if (p.cross >= 0) { const c = CROSS[p.cross], back = dist(c.a, this.legs.at(-1).at(-1) || this.pos) > dist(c.b, this.legs.at(-1).at(-1) || this.pos), a = back ? c.b : c.a, b = back ? c.a : c.b; this.legs.at(-1).push({ x: a.x, z: a.z }); this.legs.push(Object.assign([{ x: b.x, z: b.z }], { cross: p.cross })); this.legs.push([]); } const last = i > r.length - 2, s = last ? 0 : clamp(this.side, -stray(p), stray(p)); this.legs.at(-1).push({ x: p.x + s, z: p.z + s }); });
    this.nextLeg(); return true;
  }
  nextLeg() { const l = this.legs.shift(); if (!l) return false; this.cross = l.cross ?? -1; if (this.cross >= 0) { this.state = 'kerb'; this.waitT = 0; this.over = l[0]; this.from = { x: this.pos.x, z: this.pos.z }; this.idleYaw = Math.atan2(l[0].x - this.pos.x, l[0].z - this.pos.z); this.setPath([]); } else { this.state = 'walk'; this.setPath(l.map((p) => ({ ...p }))); } return true; }
  /** Somebody else's play: these points, then `then`. */
  follow(pts, then = null, yaw = null) { this.sit(false); act(this, null); this.state = 'script'; this.cross = -1; this.legs = []; this.spot = null; this.setPath(pts.map((p) => ({ x: p.x, z: p.z }))); this.then = then; this.idleYaw = yaw; }
  /** The same along the pavement, without crossing a street. false = there is no such way. */
  come(q, then = null, yaw = null) { const r = route(this.pos, q); if (!r || r.some((p) => p.cross >= 0)) return false; this.follow(r, then, yaw); return true; }
  free() { this.then = null; this.state = 'walk'; this.idleYaw = null; this.stops = 1; this.path = []; }

  update(dt) {
    if (this.carry) { this.carry(dt); return; }      // (aboard the ferry: ferry.js moves them)
    const seen = this.ctx.near(this.pos, 2); this.waveT -= dt; this.mover.hidden = !(this.state === 'cross' || this.inDrive());
    if (this.waving > 0) { this.waving -= dt; this.targetYaw = Math.atan2(this.at.x - this.pos.x, this.at.z - this.pos.z); this.yaw = lerpAngle(this.yaw, this.targetYaw, damp(9, dt)); this.group.rotation.y = this.yaw; this.ch.update(dt, 0); return; }
    // cars that come out of a drive or right at us
    const go = this.path.length && this.state !== 'cross' && this.sys.cars.length && this.aside(dt) ? this.stand(dt) : seen ? this.step(dt) : this.slide(dt);
    switch (this.state) {
      case 'walk': if (go && !this.path.length) this.arrive(); break;
      case 'kerb': this.waitT += dt; this.offRoad(); if (this.waitT > 0.5 && this.sys.clear(this.cross, this)) { this.state = 'cross'; this.hurry = 1.25; this.setPath([this.over]); } else if (this.waitT > 13 && !this.sys.onIt(this.cross, this)) { this.legs = []; this.cross = -1; this.wander(); } break;
      case 'cross': this.hurry = 1.25; if (go && !this.path.length) { this.hurry = 1; this.cross = -1; this.arrive(); } break;
      case 'stay': this.t -= dt; if (this.spot?.sit && !this.sitting && go) { this.sit(true); act(this, null); } if (this.t <= 0) this.wander(); else if ((this.actT -= dt) <= 0) { this.actT = rand(5, 9); act(this, this.actName ? null : this.spot?.sit ? SEATED[Math.floor(Math.random() * SEATED.length)] : Math.random() < 0.6 ? LOOKS[Math.floor(Math.random() * LOOKS.length)] : null); } break;
      case 'script': if (go && !this.path.length && this.then) { const f = this.then; this.then = null; f(this); } break;
    }
  }
  /** A car comes: they wait, or step aside, but not into a wall. */
  aside(dt) { const p = this.pos, x = p.x, z = p.z, C = this.crowd, was = C.hits(x, z, 0.13, this), gives = this.giveWay(dt, this.sys.cars); if (!was && (p.x !== x || p.z !== z) && C.hits(p.x, p.z, 0.13, this)) { p.x = x; p.z = z; } return gives; }
  /** Several wait at the same kerb: whoever is pushed aside goes along it, never down into the road. */
  offRoad() { const a = this.from, b = this.over, x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1, on = ((this.pos.x - a.x) * x + (this.pos.z - a.z) * z) / l - 0.08; if (on > 0) { this.pos.x -= (x / l) * on; this.pos.z -= (z / l) * on; } }
  /** Waits for a car, and keeps apart from whoever waits there as well. */
  stand(dt) { const p = this.path; this.path = []; this.step(dt); this.path = p; return false; }
  /** On a street or in front of a drive: customers' cars see them. */
  inDrive() { const p = this.pos; return this.path.length > 0 && p.z > 10.9 && p.z < 11.7 && ((Math.abs(p.x + 12) < 1.6) || Math.abs(p.x - 13.5) < 1.6 || Math.abs(p.x + 42.2) < 1.6 || Math.abs(p.x + 18.7) < 1.6 || Math.abs(p.x - 29.4) < 1.6 || Math.abs(p.x - 43.6) < 1.6 || Math.abs(p.x - 26.2) < 1.6); }
  arrive() {
    if (this.legs.length) { while (this.legs.length && !this.legs[0].length) this.legs.shift(); if (this.nextLeg()) return; }
    const s = this.spot; if (!s) { this.wander(); return; } this.state = 'stay'; this.t = s.bus ? rand(40, 70) : s.sit ? rand(16, 30) : rand(5, 11); this.idleYaw = s.yaw; this.actT = rand(0.8, 2); if (s.sit) { this.yaw = this.targetYaw = s.yaw; }
  }
  /** The next place; after a few of them they go home, that is: out of the picture. */
  wander() { this.stops--; const q = this.sys.somewhere(this, this.stops <= 0); if (!q || !this.goTo(q)) { this.state = 'stay'; this.t = 3; this.spot = null; } }
  /** Where nobody looks one just moves along. */
  slide(dt) { const w = this.path[0], p = this.pos; if (!w) return true; const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz), s = this.speed * dt; this.trail.length = 0; this.stuckT = 0; if (d <= s) { p.x = w.x; p.z = w.z; this.path.shift(); } else { p.x += (dx / d) * s; p.z += (dz / d) * s; this.yaw = this.targetYaw = Math.atan2(dx, dz); this.group.rotation.y = this.yaw; } return !this.path.length; }
}

registerSystem('walkers', (ctx) => {
  const people = [], list = [], cars = [], turn = Z.map(() => 0), held = Z.map(() => 0), tr = ctx.traffic, crowd = crowdOf(ctx); let t = 1, carT = 0, open = false;
  const me = () => (ctx.player.vehicle || ctx.player.car || ctx.player).pos, seen = (p, m = 2) => ctx.near(p, m), far = (p) => dist(p, me());
  const sys = {
    list, cars, CROSS,
    /** Is the way across free for as long as it takes? */
    clear(i, who) {
      const c = CROSS[i], x = (c.a.x + c.b.x) / 2, z = (c.a.z + c.b.z) / 2;
      for (const o of cars) { if (z > 0 && o.mode === 'exiting' && x - o.pos.x > 0 && x - o.pos.x < 14 && o.pos.z > 9 && (o.speed || 0) > 0.4) return false;      // (one that comes out of a drive will be here in a moment)
        const dx = x - o.pos.x, dz = z - o.pos.z, v = Math.abs(o.speed || o.wheelSpeed || 0), k = (o.speed || 0) < 0 ? -1 : 1, on1 = (dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) * k, side = Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)); if (v < 0.4 && side < 2.6 && Math.abs(on1) < 2.6) return false; if (v > 0.4 && side < 2.6 && on1 > -3 && on1 < (o.street ? o.half + 1.5 + (v * v) / 9 : 2.4 + v * 2.9)) return false; }      // (the ordinary traffic stops for them if it still can: before the crossing, not on it)
      return !who || true;
    },
    /** Somebody at a wheel stands right on it: they drive off it first. Whoever waits at the kerb for them has no turn yet, or both wait for each other. */
    shut(i) { const c = CROSS[i], x = (c.a.x + c.b.x) / 2, z = (c.a.z + c.b.z) / 2; return cars.some((o) => { const dx = x - o.pos.x, dz = z - o.pos.z, s = Math.sin(o.yaw), k = Math.cos(o.yaw); return Math.abs(o.speed || o.wheelSpeed || 0) < 0.4 && Math.abs(dx * k - dz * s) < 2.6 && Math.abs(dx * s + dz * k) < 2.6; }); },
    onIt: (i, me1) => list.some((o) => o !== me1 && o.state === 'cross' && o.cross === i),
    /** The next place for somebody: one of the spots nobody has, rather in the part of the town where the player is. away = somewhere nobody looks. */
    somewhere(who, away) {
      if (away) { for (let i = 0; i < 14; i++) { const l = P.lines[Math.floor(Math.random() * P.lines.length)], u = rand(l[2], l[3]), q = l[0] === 'x' ? { x: u, z: l[1] } : { x: l[1], z: u }; if (!seen(q, 5) && dist(q, who.pos) < 34) return q; } return null; }
      const l = P.spots.filter((s) => dist(s, who.pos) > 3 && dist(s, who.pos) < 44 && !list.some((o) => o.spot === s) && !ctx.rescue?.calls?.some((c) => Math.abs(c.spot.x - s.x) < 6 && Math.abs(c.spot.z - s.z) < 3)); return l.length ? l[Math.floor(Math.random() * l.length)] : null;
    },
    /** Somebody for a play, at this place (which nobody sees, or a door hides them). */
    person({ x, z, yaw = 0, extra = 0 }) { let s = people.find((q) => q.state === 'off'); if (!s && people.length < P.max + 4 + extra) people.push(s = new Stroller(ctx, sys, people.length)); if (!s) return null; s.put({ x, z }, yaw); s.state = 'script'; list.push(s); return s; },
    nearest(p, r, test = () => true) { let b = null, d = r; for (const s of list) { const e = dist(s.pos, p); if (e < d && !s.busy && test(s)) { d = e; b = s; } } return b; },
    waiting: (id) => list.filter((s) => s.state === 'stay' && s.spot?.bus === id),
    gone(s) { s.off(); const i = list.indexOf(s); if (i >= 0) list.splice(i, 1); },
    /** A few of those who see it wave: that is all they ever want. */
    wave(p, n = 2) { for (const s of list) if (n > 0 && s.waveT <= 0 && s.state !== 'cross' && s.state !== 'script' && !s.sitting && seen(s.pos, -0.5) && dist(s.pos, p) < P.wave.near) { n--; s.waveT = P.wave.rest; s.waving = 1.9; s.at = { x: p.x, z: p.z }; act(s, null); s.ch.play('wave'); } },
    update(dt, time) {
      if (!townOpen()) return; crowd.player(dt, time);
      if ((carT -= dt) <= 0) { carT = 0.1; cars.length = 0; const near = (c) => ctx.near(c.pos, 15); for (const c of tr.cars) if (!c.gone && near(c)) cars.push(c); for (const c of ctx.allCars) if (c.mode !== 'gone' && near(c)) cars.push(c); for (const v of ctx.vehicles.list) if (v.mode !== 'parked' && near(v)) cars.push(v); }
      tr.zebras.fill(0); for (const s of list) if (s.cross >= 0) { if (s.state === 'cross') { tr.zebras[s.cross]++; turn[s.cross] = CARS; } else if (s.waitT > 0.2 && turn[s.cross] <= 0 && !sys.shut(s.cross)) tr.zebras[s.cross]++; }
      // After somebody has crossed it is the cars' turn. It lasts until whoever has waited long for a gap in the street behind the crossing has got one (`HOLD` seconds more at most)
      for (let i = 0; i < turn.length; i++) { if (tr.zebras[i]) held[i] = 0; else if (turn[i] > 0) { if (turn[i] < 1 && held[i] < HOLD && tr.cars.some((c) => c.atZebra === i && c.wait > 4)) held[i] += dt; else turn[i] -= dt; } }
      for (const s of list) s.update(dt);
      for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; if (s.busy || seen(s.pos, 3)) continue; if (far(s.pos) > P.activeRadius + 3 || (s.stops <= 0 && s.state === 'stay')) sys.gone(s); }
      if (!open) { open = true; for (let i = 0; i < 6; i++) come(true); }
      if ((t -= dt) <= 0) { t = rand(1.5, 4); if (list.length < P.max) come(false); }
      drive(dt);
    },
    dispose() { off1(); off2(); for (const s of list) s.off(); list.length = 0; tr.zebras.fill(0); },
  };
  /** One more, from where nobody looks (first: anywhere nobody looks, some of them at a spot already). */
  function come(first) {
    if (list.filter((s) => seen(s.pos, 0) || (s.spot && seen(s.spot, 0))).length >= P.inView && !first) return;
    for (let i = 0; i < 10; i++) {
      const l = P.lines[Math.floor(Math.random() * P.lines.length)], u = rand(l[2], l[3]), q = l[0] === 'x' ? { x: u, z: l[1] } : { x: l[1], z: u }; if (seen(q, 4) || far(q) > P.activeRadius - 4 || !crowd.free(q.x, q.z)) continue;
      const s = people.find((o) => o.state === 'off') || (people.length < P.max ? (people.push(new Stroller(ctx, sys, people.length)), people.at(-1)) : null); if (!s) return; s.put(q, rand(-3, 3)); s.stops = 2 + Math.floor(Math.random() * 3); list.push(s); s.wander(); return;
    }
  }
  // the few moments they wave at: a rescued car brought home, a restored classic driving by
  let classicT = 0; const off1 = events.on('rescue:delivered', () => sys.wave(me(), 2)), off2 = events.on('classic:restored', () => sys.wave(me(), 3));
  function drive(dt) { const v = ctx.player.vehicle; if (!v || v.id === 'tow' || !(Math.abs(v.speed || 0) > 1.5)) { classicT = 1.5; return; } if ((classicT -= dt) <= 0) { classicT = 5; sys.wave(v.pos, 1); } }
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.walkers = () => list.map((s) => [s.state, +s.pos.x.toFixed(1), +s.pos.z.toFixed(1), s.cross, s.actName || '']); });
  return sys;
}, { after: 'traffic' });
