// People at a place who give way to each other (guests and staff of the side businesses, the player): nobody walks through anybody. A Passer goes along its
// path like every Walker; when somebody is in the way it bends round them (rather on its right, so two who meet pass each other), slows down or waits,
// and never ends up closer than CLOSE. Whoever stands in somebody's way for a while takes a step aside and comes back. The player is never held up:
// a person they walk into is moved aside gently, one who sits is part of a solid table.
//   class Guest extends Passer { constructor(ctx) { super(ctx, character, speed, yaw) } }      .step(dt) as before, .enter() / .exit(): in the world or not
//   crowdOf(ctx)   { list, free(x, z, me) -> is there room to stand?, player(dt) }
import { Walker } from './walker.js';
import { angleDiff, clamp, damp, lerpAngle } from './util.js';

const BODY = 0.52, CLOSE = 0.42, WALL = 0.2, LOOK = 1.15;          // m between two people who pass; never closer; half a body beside a wall; seconds ahead
const SIDES = [0, -0.35, 0.35, -0.7, 0.7, -1.1, 1.1, -1.6, 1.6, -2.3, 2.3, 3.14];

let ids = 0;
class Crowd {
  constructor(ctx) { this.ctx = ctx; this.list = []; this.near = []; this.key = -1; this.me = { pos: ctx.player.pos, vx: 0, vz: 0, player: true, path: [] }; this.last = { x: 0, z: 0 }; }
  /** Solid boxes within 12 m of p (kept until something is built or the place changes). */
  boxes(p) {
    const c = this.ctx; if (this.key !== c.obstaclesVersion * 1e4 + c.obstacles.length || Math.abs(p.x - this.bx) > 5 || Math.abs(p.z - this.bz) > 5) {
      this.key = c.obstaclesVersion * 1e4 + c.obstacles.length; this.bx = p.x; this.bz = p.z; this.near = c.obstacles.filter((b) => b.maxX > p.x - 12 && b.minX < p.x + 12 && b.maxZ > p.z - 12 && b.minZ < p.z + 12);
    }
    return this.near;
  }
  /** Something solid within r of a place? Not the table somebody (me) sits down at or gets up from: boxes they stand in or go to. */
  hits(x, z, r = WALL, me = null) {
    const w = me?.path?.[0], p = me?.pos, inside = (b, q) => !!q && q.x > b.minX - 0.16 && q.x < b.maxX + 0.16 && q.z > b.minZ - 0.16 && q.z < b.maxZ + 0.16;
    for (const b of this.boxes({ x, z })) { const dx = x - clamp(x, b.minX, b.maxX), dz = z - clamp(z, b.minZ, b.maxZ); if (dx * dx + dz * dz >= r * r) continue; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2; if ((b.maxX - b.minX) * (b.maxZ - b.minZ) > 2 || !(inside(b, p) || inside(b, w)) || Math.hypot(x - cx, z - cz) < 0.66) return true; }      // (its top all the same)
    return false;
  }
  free(x, z, me = null, r = BODY) { for (const o of this.list) if (o !== me && Math.hypot(o.pos.x - x, o.pos.z - z) < r) return false; return !this.hits(x, z); }
  /** A way round what is solid, for somebody who has got lost behind a table: corners from p to q on a grid of 0.3 m (rare, about a millisecond), null = none. */
  route(me, q) {
    const S = 0.3, p = me.pos, x0 = Math.min(p.x, q.x) - 3, z0 = Math.min(p.z, q.z) - 3, W = Math.ceil((Math.max(p.x, q.x) + 3 - x0) / S), D = Math.ceil((Math.max(p.z, q.z) + 3 - z0) / S), from = new Int32Array(W * D).fill(-1);
    const cell = (a) => Math.round((a.x - x0) / S) + Math.round((a.z - z0) / S) * W, at = (k) => ({ x: x0 + (k % W) * S, z: z0 + Math.floor(k / W) * S }), a = cell(p), b = cell(q), todo = [a]; from[a] = a;
    for (let i = 0; i < todo.length && from[b] < 0; i++) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = todo[i], x = (k % W) + u, z = Math.floor(k / W) + v, n = x + z * W; if (x < 0 || z < 0 || x >= W || z >= D || from[n] >= 0) continue; const c = at(n); if (n !== b && this.hits(c.x, c.z, WALL + 0.02, me)) continue; from[n] = k; todo.push(n); }
    if (from[b] < 0) return null; const out = []; for (let k = b; k !== a; k = from[k]) out.unshift(at(k)); out.pop();
    return [...out.filter((_, i) => i % 2 === 1), { x: q.x, z: q.z }];
  }
  /** Once a frame, from whoever comes first: how fast the player goes, and room for them. */
  player(dt, t) {
    if (this.at === t) return; this.at = t; const pl = this.ctx.player, m = this.me, l = this.last, d = Math.hypot(pl.pos.x - l.x, pl.pos.z - l.z);
    m.vx = d < 1 && dt > 0 ? (pl.pos.x - l.x) / dt : 0; m.vz = d < 1 && dt > 0 ? (pl.pos.z - l.z) / dt : 0; l.x = pl.pos.x; l.z = pl.pos.z; m.off = !pl.onFoot;
  }
}
export const crowdOf = (ctx) => (ctx.crowd ||= new Crowd(ctx));

export class Passer extends Walker {
  constructor(ctx, ch, speed, yaw = 0) { super(ch, speed, yaw); this.ctx = ctx; this.crowd = crowdOf(ctx); this.vx = this.vz = 0; this.stuckT = 0; this.side = 0; this.away = null; this.back = null; this.trail = []; this.waits = this.lost = this.noT = 0; this.best = 0; this.lastW = null; this.id = ++ids; }
  enter() { if (!this.crowd.list.includes(this)) this.crowd.list.push(this); this.vx = this.vz = 0; this.stuckT = 0; this.away = this.back = null; this.trail.length = 0; }
  exit() { const l = this.crowd.list, i = l.indexOf(this); if (i >= 0) l.splice(i, 1); }
  setPath(p) { this.path = p; this.away = this.back = null; this.stuckT = 0; }

  /** Cost of walking with (vx, vz): who would be met, and when; walls. */
  cost(vx, vz, others) {
    let c = 0;
    for (const o of others) {
      const px = o.pos.x - this.pos.x, pz = o.pos.z - this.pos.z, rx = vx - o.vx, rz = vz - o.vz, r2 = rx * rx + rz * rz, t = r2 > 1e-4 ? clamp((px * rx + pz * rz) / r2, 0, LOOK) : 0, d = Math.hypot(px - rx * t, pz - rz * t);
      if (d < BODY) c += (1 - d / BODY) * (3.2 - 1.6 * t / LOOK) + 0.5;
    }
    const v = Math.hypot(vx, vz); if (v > 0.05 && !this.inWall) { const r = this.tight ? 0.14 : WALL, hit = (q) => this.crowd.hits(this.pos.x + (vx / v) * q, this.pos.z + (vz / v) * q, r, this); if (hit(0.16)) c += 4; else if (hit(0.4)) c += 1.1; }
    return c;
  }
  step(dt) {
    const C = this.crowd, p = this.pos; if (this.sitting) { this.vx = this.vz = 0; this.stuckT = 0; return super.step(dt); }
    let w = this.path[0]; const last = this.path.length === 1;
    // a corner counts as reached when one is near it; the last place exactly
    while (w && Math.hypot(w.x - p.x, w.z - p.z) < (this.path.length === 1 ? 0.06 : 0.22)) { this.path.shift(); w = this.path[0]; }
    // a step out of somebody's way, and back when they are gone
    if (w) this.away = null; else if (this.away) { const a = this.away; a.t -= dt; if (a.t <= 0) { a.x = a.x0; a.z = a.z0; } if (Math.hypot(a.x - p.x, a.z - p.z) > 0.06) w = a; else if (a.t <= 0) this.away = null; }
    // face to face in a narrow aisle: one of the two goes back the way they came, waits a moment, and tries again
    const tr = this.trail, e = tr[tr.length - 1]; if (!this.back && (!e || Math.hypot(e.x - p.x, e.z - p.z) > 0.4)) { tr.push({ x: p.x, z: p.z }); if (tr.length > 9) tr.shift(); }
    const b = this.back; if (b) { b.t -= dt; if (b.way.length && Math.hypot(b.way[0].x - p.x, b.way[0].z - p.z) < 0.2) b.way.shift(); if (b.t <= 0) { this.back = null; tr.length = 0; } else w = b.way[0] || null; }
    const x0 = p.x, z0 = p.z, wall = C.hits(x0, z0, 0.13, this); this.inWall = wall; this.tight = C.hits(x0, z0, WALL, this);
    let held = false, dir = 0, who = null;
    if (w) {
      const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz), top = this.speed * (this.hurry || 1), others = who = [];
      for (const o of C.list) if (o !== this && Math.abs(o.pos.x - p.x) < 2.4 && Math.abs(o.pos.z - p.z) < 2.4) others.push(o); if (!C.me.off && Math.hypot(C.me.pos.x - p.x, C.me.pos.z - p.z) < 2.4) others.push(C.me);
      const straight = dir = Math.atan2(dx, dz), near = d < 0.5 && last ? 0.35 + d : 1; let a = straight, k = 1;
      if (others.length && this.cost(Math.sin(a) * top * near, Math.cos(a) * top * near, others) > 0) {
        let best = this.cost(0, 0, others) + 1.15; k = 0;
        for (const s of SIDES) for (const q of [1, 0.45]) { const v = top * q * near, b = straight + s, c = this.cost(Math.sin(b) * v, Math.cos(b) * v, others) + (1 - Math.cos(s)) * 0.75 + (1 - q) * 0.5 + (this.side && s && Math.sign(s) !== this.side ? 0.22 : 0); if (c < best - 1e-4) { best = c; a = b; k = q; } }
        if (k) this.side = Math.sign(a - straight) || this.side;
      } else this.side = 0;
      this.cur += (top * k - this.cur) * damp(10, dt); const s = Math.min(d, this.cur * dt); p.x += Math.sin(a) * s; p.z += Math.cos(a) * s;
      held = k === 0;
      if (this.cur > 0.15) this.targetYaw = a;
    } else { this.cur += (0 - this.cur) * damp(12, dt); if (this.idleYaw !== null) this.targetYaw = this.idleYaw; }
    // never into anybody: apart again, never into a wall for it
    for (const o of w || !C.me.off ? [...C.list, C.me] : C.list) {
      if (o === this || (o.player && o.off)) continue; const ex = p.x - o.pos.x, ez = p.z - o.pos.z, e = Math.hypot(ex, ez); if (e >= CLOSE) continue;
      const still = o.sitting || o.player || !o.path.length && !o.away, m = Math.min((CLOSE - e) * (still ? 1 : 0.6), dt * (o.player ? 5 : 2.6)), ux = e > 0.01 ? ex / e : 1, uz = e > 0.01 ? ez / e : 0;
      for (const [a, b] of [[ux, uz], [uz * 0.9 + ux * 0.3, -ux * 0.9 + uz * 0.3], [-uz * 0.9 + ux * 0.3, ux * 0.9 + uz * 0.3]]) if (!C.hits(p.x + a * m, p.z + b * m, WALL - 0.04, this)) { p.x += a * m; p.z += b * m; break; }
    }
    if (!wall && C.hits(p.x, p.z, 0.13, this)) { const x = p.x, z = p.z; if (!C.hits(x, z0, 0.13, this)) p.z = z0; else if (!C.hits(x0, z, 0.13, this)) p.x = x0; else { p.x = x0; p.z = z0; } }
    // no way on (somebody there, or caught in a corner): ask them to make room, else back a little and try again
    if (w && dt > 0) {
      this.stuckT = held || Math.hypot(p.x - x0, p.z - z0) < 0.2 * dt ? this.stuckT + dt : Math.max(0, this.stuckT - dt * 0.5); if (!this.stuckT) { this.waits = 0; if (this.noT === 0) this.lost = Math.max(0, this.lost - dt); }
      // (treading on the spot is no way on either)
      const far = Math.hypot(w.x - p.x, w.z - p.z); if (w !== this.lastW || far < this.best - 0.08) { this.lastW = w; this.best = far; this.noT = 0; } else if ((this.noT += dt) > 1.6) { this.noT = 0.6; this.stuckT = 0.81; }
      if (this.stuckT > 0.8) { this.stuckT = 0.3; const q = this.path[this.path.length - 1]; if (++this.lost > 4 && q && !this.clear(q)) { this.lost = 0; this.back = null; const r = C.route(this, q); if (r) this.path = r; } else if (b) { this.back = null; tr.length = 0; } else if (this.path.length > 1 && this.clear(this.path[1])) this.path.shift(); else if (this.path.length === 1 && !C.me.off && Math.hypot(w.x - p.x, w.z - p.z) < 0.85 && Math.hypot(C.me.pos.x - w.x, C.me.pos.z - w.z) < 0.7) this.path.shift();      /* (the boss stands right there: near enough, they reach past) */ else if (!this.ask(who, dir) && (!held || ++this.waits > 4) && tr.length > 1) this.back = { t: 1.4, way: tr.slice(0, -1).reverse() }; }
    }
    if (dt > 0) { this.vx = (p.x - x0) / dt; this.vz = (p.z - z0) / dt; }
    this.yaw = lerpAngle(this.yaw, this.targetYaw, damp(12, dt)); this.group.rotation.y = this.yaw; this.ch.update(dt, Math.min(1, Math.max(this.cur * (w ? 1 : 0.6), Math.hypot(this.vx, this.vz) * 0.8) / 2.4));
    return this.path.length === 0 && !this.away && !this.back;
  }
  /** Nothing solid on the straight line to q: the corner before it is not needed. */
  clear(q) { const p = this.pos, n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.3); for (let i = 1; i < n; i++) if (this.crowd.hits(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n, WALL, this)) return false; return true; }
  /** Somebody stands in the way and has nothing to do: would they step aside? */
  ask(others, dir) {
    for (const o of others) {
      if (o.player || o.sitting || o.away || o.back || Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) > 1.1 || Math.abs(angleDiff(dir, Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z))) > 1.2) continue;
      if (o.path.length) { if (o.stuckT > 0.25 && this.trail.length > 1 && (this.id < o.id || o.trail.length < 2 || (this.tries = (this.tries || 0) + 1) > 4)) { this.tries = 0; this.back = { t: 2.6, way: this.trail.slice(0, -1).reverse() }; return true; } continue; }
      for (const [s, r] of [[1.57, 0.62], [-1.57, 0.62], [0.8, 0.8], [-0.8, 0.8], [0, 0.8]]) { const x = o.pos.x + Math.sin(dir + s) * r, z = o.pos.z + Math.cos(dir + s) * r; if (this.crowd.free(x, z, o, 0.5)) { o.away = { x, z, x0: o.pos.x, z0: o.pos.z, t: 1.8 }; return true; } }
    }
    return false;
  }
}
