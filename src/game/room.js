// Room to move for whoever the player steers (on foot, a customer's car, the tow truck, a classic): nobody is ever held for good.
//   stepBody()   one step against everything solid. A body that is inside somebody (a car backed into it, it turned on the spot) is never pushed
//                further than it can go: it may not get deeper, every step that leads out is free, and it is eased out gently where there is room.
//                With `own` it is the box it is drawn as (the player's vehicles), else circles.
//   stepDrawn()  a step or a turn of such a vehicle, as far as there is room.
//   pocket()     is there a way out of here at all, and who shuts it?
//   intoPlayer() may somebody else's car make this step, or does it lead deeper into what the player drives?
//   MakeRoom     whoever stands in the player's way backs up
//   WayOut       watches the player's body: shut in? A second later, if they have not driven on by themselves (crossing.js),
//                the body inches out between them (counts.squeezed at a wheel, counts.slipped on foot; the checks want squeezed to stay next to never).
import { clamp } from './util.js';

const _n = { d: 0, x: 0, z: 0 };
/** Distance to a box (negative = inside) and the way out of it. */
function toBox(x, z, b, o = _n) {
  const cx = clamp(x, b.minX, b.maxX), cz = clamp(z, b.minZ, b.maxZ), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
  if (d > 1e-6) { o.d = d; o.x = dx / d; o.z = dz / d; return o; }
  const l = x - b.minX, r = b.maxX - x, t = z - b.minZ, s = b.maxZ - z, m = Math.min(l, r, t, s);
  o.d = -m; o.x = m === l ? -1 : m === r ? 1 : 0; o.z = o.x ? 0 : m === t ? -1 : 1; return o;
}
/** Distance to the middle line of a capsule and the way off it. */
function toCapsule(x, z, c, o = _n) {
  const sx = c.bx - c.ax, sz = c.bz - c.az, l2 = sx * sx + sz * sz || 1e-6, t = clamp(((x - c.ax) * sx + (z - c.az) * sz) / l2, 0, 1), dx = x - c.ax - sx * t, dz = z - c.az - sz * t, d = Math.hypot(dx, dz);
  o.d = d; if (d > 1e-5) { o.x = dx / d; o.z = dz / d; } else { const l = Math.sqrt(l2); o.x = -sz / l; o.z = sx / l; } return o;
}
export const gapTo = (x, z, c) => toCapsule(x, z, c).d - c.r;

// ---- bodies as they are drawn: boxes with round corners. The player's vehicle and the car on its hook meet other cars like this (walls: circles, as before).
const ROUND = 0.15, ARCH = 0.72;      // radius of the corners; a car is this wide to each side, wheel arches included (where nobody can be measured)
const core = () => ({ x: 0, z: 0, s: 0, c: 1, w: 0, l: 0, r: ROUND });
/** shape = { hw, back, front } (metres from the middle) standing at (x, z), yaw -> its core box: what is left without the round rim. */
export function coreOf(shape, x, z, yaw, o = core()) {
  const s = Math.sin(yaw), c = Math.cos(yaw), m = (shape.front - shape.back) / 2; o.r = Math.min(shape.round ?? ROUND, shape.hw);
  o.x = x + s * m; o.z = z + c * m; o.s = s; o.c = c; o.w = shape.hw - o.r; o.l = (shape.front + shape.back) / 2 - o.r; return o;
}
const looks = new WeakMap();
/** How long and wide somebody's car is drawn (once per car; an open door does not count). */
function looksOf(k) {
  const g = k.owner?.kind || k.owner?.fac ? k.owner.group : null; if (!g) return null; let q = looks.get(g); if (q) return q;
  const l = Math.hypot(k.bx - k.ax, k.bz - k.az) / 2 + k.r; if (l - k.r < 0.05) return null; const m = shapeOf(g, 2 * k.r, 2 * l, -l - 0.7, l + 0.7);
  q = m ? { w: clamp(m.hw, k.r - 0.05, k.r + 0.1), a: clamp(m.front, l - 0.25, l + 0.7), b: clamp(m.back, l - 0.25, l + 0.7) } : { w: Math.max(k.r, k.r > 0.5 ? ARCH : 0), a: l, b: l }; looks.set(g, q); return q;
}
export function coreOfCapsule(k, o = core()) {
  const dx = k.bx - k.ax, dz = k.bz - k.az, l = Math.hypot(dx, dz); o.x = (k.ax + k.bx) / 2; o.z = (k.az + k.bz) / 2;
  if (l < 0.05) { o.s = 0; o.c = 1; o.w = o.l = 0; o.r = k.r; } else { const w = k.r > 0.5 ? Math.max(k.r, ARCH) : k.r; o.s = dx / l; o.c = dz / l; o.r = Math.min(ROUND, k.r); o.w = w - o.r; o.l = l / 2 + k.r - o.r; const q = looksOf(k); if (q) { const m = (q.a - q.b) / 2; o.w = q.w - o.r; o.l = (q.a + q.b) / 2 - o.r; o.x += o.s * m; o.z += o.c * m; } } return o;
}
/** Nearest corner of a to box b, a's way off b (sign -1: the other way round). */
function corners(a, b, sign, o) {
  for (let i = 0; i < 4; i++) {
    const u = i & 1 ? a.w : -a.w, v = i & 2 ? a.l : -a.l, x = a.x + a.c * u + a.s * v, z = a.z - a.s * u + a.c * v, dx = x - b.x, dz = z - b.z, p = dx * b.c - dz * b.s, q = dx * b.s + dz * b.c, ex = p - clamp(p, -b.w, b.w), ez = q - clamp(q, -b.l, b.l), d = Math.hypot(ex, ez);
    if (d < o.d) { o.d = d; if (d > 1e-6) { o.x = (sign * (ex * b.c + ez * b.s)) / d; o.z = (sign * (-ex * b.s + ez * b.c)) / d; } }
  }
}
/** Two core boxes: metres between them (negative = that deep in each other) and the way a gets off b. */
export function between(a, b, o = _n) {
  const dx = a.x - b.x, dz = a.z - b.z, cc = Math.abs(a.c * b.c + a.s * b.s), sc = Math.abs(a.s * b.c - a.c * b.s); let best = -1e9;
  for (let i = 0; i < 4; i++) {
    const k = i < 2 ? a : b, q = i < 2 ? b : a, along = i & 1, x = along ? k.s : k.c, z = along ? k.c : -k.s, h = dx * x + dz * z, m = Math.abs(h) - (along ? k.l + q.l * cc + q.w * sc : k.w + q.w * cc + q.l * sc);
    if (m > best) { best = m; o.x = h < 0 ? -x : x; o.z = h < 0 ? -z : z; }
  }
  o.d = best; if (best > 0) { o.d = 1e9; corners(a, b, 1, o); corners(b, a, -1, o); } return o;
}
/** The same, slim and all round: it slips past where the drawn one is held. */
export const slim = (q) => ({ hw: q.hw - 0.1, round: q.hw - 0.1, front: q.front - 0.25, back: q.back - 0.25 });
/** The outline of a model from above: half width (without the mirrors), front and back from its middle. from, to: only this stretch of it (z), as it is. */
export function shapeOf(group, width, length, from = -9, to = 9) {
  let x = 0, a = -9, b = -9, v = 0, w = 0; const lo = 0.25, hi = 1.2; group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), m = inv.clone();
  group.traverse((q) => {
    const p = q.isMesh && q.visible && !q.material?.transparent && q.geometry?.attributes.position; if (!p) return; const e = m.multiplyMatrices(inv, q.matrixWorld).elements;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; if (y < lo || y > hi) continue; v = Math.abs(e[0] * X + e[4] * Y + e[8] * Z + e[12]); w = e[2] * X + e[6] * Y + e[10] * Z + e[14]; if (w < from || w > to) continue; x = Math.max(x, v); a = Math.max(a, w); b = Math.max(b, -w); }
  });
  const half = length / 2; if (from > -9 || to < 9) return a > -9 && x > 0.1 ? { hw: x, front: a, back: b } : null; if (a < 0 || b < 0) return { hw: width / 2, front: half, back: half };
  return { hw: clamp(x - 0.05, width / 2, width / 2 + 0.3), front: clamp(a, half - 0.3, half + 0.5), back: clamp(b, half - 0.3, half + 0.5) };
}
/** How fast somebody comes towards us (m/s along the way we get off them). */
export function closing(c, q) { const o = c.owner, vx = c.vx ?? o?.vx, vz = c.vz ?? o?.vz, v = o?.speed || 0; return Math.max(0, vx !== undefined && vx !== 0 ? vx * q.x + (vz || 0) * q.z : o?.yaw !== undefined ? v * (Math.sin(o.yaw) * q.x + Math.cos(o.yaw) * q.z) : 0); }

// what is near enough to matter: one entry per circle of the body and obstacle (reused, nothing is allocated while driving)
const near = []; let n = 0;
const put = (box, o, k, full, d) => { const e = near[n] ||= {}; n++; e.box = box; e.o = o; e.k = k; e.full = full; e.d0 = d; e.lim = Math.min(full, d); e.push = 0; return e; };
const _own = [], _was = [];      // the parts of the body that steps, as they stand after the step (gx, gz: from its place to the middle of the part) and before it
const measure = (e, p, offs) => { if (e.k >= 0) return (e.box ? toBox : toCapsule)(p.x + offs[e.k].x, p.z + offs[e.k].z, e.o); const a = _own[-1 - e.k]; a.x = p.x + a.gx; a.z = p.z + a.gz; return between(a, e.body); };
function solve(p, offs, r, bounds, most = 4) {
  for (let pass = 0; pass < most; pass++) {
    let hit = false;
    for (let i = 0; i < n; i++) { const e = near[i], q = measure(e, p, offs); if (q.d < e.lim - 1e-6) { const m = e.lim - q.d; p.x += q.x * m; p.z += q.z * m; hit = true; } }
    for (const o of offs) { p.x = clamp(p.x + o.x, bounds.minX + r, bounds.maxX - r) - o.x; p.z = clamp(p.z + o.z, bounds.minZ + r, bounds.maxZ - r) - o.z; }
    if (!hit) break;
  }
}
const _q = { x: 0, z: 0 }, ONE = [{ x: 0, z: 0 }];

/**
 * p = where the step would lead (written back), from = where the body was. offs = its circles of radius r, measured from its middle (null = one).
 * w = { boxes, bounds, capsules }, skip = the owner of our own capsule. ease = metres it may be pushed out of a car this time, soft = cars do not count.
 * own = { shapes, yaw0, yaw1 }: against cars it is the boxes it is drawn as, not the circles, and turns from yaw0 to yaw1 in this step; who drives into it takes it along.
 * -> metres something solid took off the step; stepBody.short = metres it is deeper in a car than before all the same (between a car and a wall).
 */
export function stepBody(w, p, from, offs, r, skip, ease, soft = false, own = null, dt = 0) {
  offs ||= ONE; n = 0; const parts = own ? own.shapes.length : 0; for (let j = 0; j < parts; j++) { const a = _own[j] ||= core(); coreOf(own.shapes[j], from.x, from.z, own.yaw0, _was[j] ||= core()); coreOf(own.shapes[j], 0, 0, own.yaw1, a); a.gx = a.x; a.gz = a.z; } const step = Math.hypot(p.x - from.x, p.z - from.z) + 0.2;
  // (cars first, walls last: where both cannot be had, the wall wins)
  if (!soft) for (let i = 0; i < w.capsules.length; i++) {
    const c = w.capsules[i], R = r + c.r; if (c.owner === skip) continue;
    if (own) {
      const m = 4 + step + c.r; if (Math.min(Math.abs(from.x - c.ax), Math.abs(from.x - c.bx)) > m || Math.min(Math.abs(from.z - c.az), Math.abs(from.z - c.bz)) > m) continue;
      for (let j = 0; j < parts; j++) { const e = put(false, c, -1 - j, 0, 0), b = coreOfCapsule(c, e.body ||= core()), q = between(_was[j], b); e.full = b.r + _was[j].r; if (q.d > e.full + step + 0.6) { n--; continue; } e.lim = e.lim0 = Math.min(e.full, q.d); e.push = Math.min(8, closing(c, q)) * dt; }
      continue;
    }
    for (let k = 0; k < offs.length; k++) { const x = from.x + offs[k].x, z = from.z + offs[k].z; if (Math.abs(x - c.ax) > R + step + 4 || Math.abs(z - c.az) > R + step + 4) continue; const d = toCapsule(x, z, c).d; if (d < R + step) put(false, c, k, R, d); }
  }
  for (let i = 0; i < w.boxes.length; i++) {
    const b = w.boxes[i];
    for (let k = 0; k < offs.length; k++) { const x = from.x + offs[k].x, z = from.z + offs[k].z, m = r + step; if (x < b.minX - m || x > b.maxX + m || z < b.minZ - m || z > b.maxZ + m) continue; const d = toBox(x, z, b).d; if (d < m) put(true, b, k, r, d); }
  }
  const wx = p.x, wz = p.z; solve(p, offs, r, w.bounds, own ? 10 : 4); const pushed = Math.hypot(p.x - wx, p.z - wz);
  // still inside somebody: out, gently, as long as that leads nobody deeper into anybody else
  stepBody.eased = 0; let inside = false; for (let i = 0; i < n; i++) { const e = near[i]; e.at = measure(e, p, offs).d; if (e.at < e.full - 1e-3) inside = true; }
  if (inside) for (const cars of [true, false]) {
    _q.x = p.x; _q.z = p.z; for (let i = 0; i < n; i++) { const e = near[i]; e.lim = e.box ? e.full : Math.min(e.full, e.at + (cars ? ease + e.push : 0)); }
    solve(_q, offs, r, w.bounds); let good = true;
    if (own) { let most = ease + 0.02; for (let i = 0; i < n; i++) most = Math.max(most, ease + near[i].push); const d = Math.hypot(_q.x - p.x, _q.z - p.z); if (d > most) { _q.x = p.x + ((_q.x - p.x) * most) / d; _q.z = p.z + ((_q.z - p.z) * most) / d; } }      // (never farther than that in one frame)
    for (let i = 0; i < n && good; i++) { const e = near[i]; good = measure(e, _q, offs).d >= Math.min(e.full, e.at) - 2e-3; }
    if (good) { stepBody.eased = Math.hypot(_q.x - p.x, _q.z - p.z); p.x = _q.x; p.z = _q.z; break; }
  }
  stepBody.short = 0; if (own) for (let i = 0; i < n; i++) if (near[i].k < 0) stepBody.short = Math.max(stepBody.short, near[i].lim0 - measure(near[i], p, offs).d);
  return pushed;
}

const SWING = 1.2, _turn = { shapes: null, yaw0: 0, yaw1: 0 };      // m/s: a turn may push the vehicle aside that fast
/**
 * One step of a vehicle the player steers, drawn as b.shapes: to p, or turning from yaw0 to yaw1, as far as there is room for both (halved, and halved again: it slides along or stops).
 * b = { shapes, offs, r (its circles against walls), ends(yaw) sets them, skip, soft, shoved = whoever drives into it takes it along, fits(x, z, yaw)? = has what hangs on it room there? }. -> the yaw it got to; stepDrawn.pushed as stepBody returns it, held = it hardly got on, and a car is why.
 */
export function stepDrawn(w, p, from, b, yaw0, yaw1, dt, out) {
  const x = p.x - from.x, z = p.z - from.z, far = Math.hypot(x, z); if (yaw0 === yaw1) stepDrawn.held = false; const h = tryStep(w, p, from, b, yaw0, yaw1, dt, out), got = far > 1e-4 ? ((p.x - from.x) * x + (p.z - from.z) * z) / far : far; if (yaw0 !== yaw1 || b.soft || far < 1e-4 || got > far * 0.3) return h;
  for (let i = 0; i < n; i++) if (near[i].k < 0 && measure(near[i], p, b.offs || ONE).d < near[i].full + 0.05) stepDrawn.held = true;
  // straight into somebody: along them, to the side it stands on already, as a round nose would
  let e = null, most = 0.5; for (let i = 0; i < n; i++) { const q = near[i]; if (q.k >= 0) continue; const m = measure(q, p, b.offs || ONE), on = -(m.x * x + m.z * z) / far; if (m.d < q.full + 0.03 && on > most) { most = on; e = q; } } if (!e) return h;
  const side = (p.x - e.body.x) * z - (p.z - e.body.z) * x < 0 ? -1 : 1, l = Math.max(0, Math.min(far * 4, SLIP * dt) - stepBody.eased), was = stepDrawn.pushed, X = p.x, Z = p.z; _from.x = X; _from.z = Z; p.x += (side * z * l) / far; p.z -= (side * x * l) / far; tryStep(w, p, _from, b, h, h, dt, 0); stepDrawn.pushed = was; return h;
}
const SLIP = 1.6, _from = { x: 0, z: 0 };      // m/s
function tryStep(w, p, from, b, yaw0, yaw1, dt, out) {
  const x = p.x, z = p.z, far = Math.hypot(x - from.x, z - from.z), turns = yaw0 !== yaw1, ease = turns ? 0 : out * dt, d = Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0)), o = _turn; o.shapes = b.shapes; o.yaw0 = yaw0;      // (who came too close is left while it drives, not once more while it turns)
  for (let k = 1, i = 0; ; i++, k = i === 4 ? 0 : k / 2) {
    const h = yaw0 + d * k; p.x = from.x + (x - from.x) * k; p.z = from.z + (z - from.z) * k; b.ends?.(h); o.yaw1 = h; const push = stepBody(w, p, from, b.offs, b.r, b.skip, ease, b.soft, o, turns || !b.shoved ? 0 : dt); if (!i) stepDrawn.pushed = push;
    if (!k || b.soft) return h;
    // its tail meets somebody: it turns as far as that lets it, nothing is thrown aside; nor does a wall press it into a car
    if ((turns && push > SWING * dt) || stepBody.short > 2e-4 || Math.hypot(p.x - from.x, p.z - from.z) > far + stepBody.eased + (turns ? SWING : 0.3) * dt) continue;
    if (!b.fits || b.fits(p.x, p.z, h)) return h; if (!turns) stepDrawn.held = true;
  }
}

const _p = core(), _q0 = core(), _q1 = core(), _me = [core(), core(), core(), core()], LOT_CAR = 0.85;      // (CAR.radius: the customer's car at the player's wheel meets others as a circle)
/** What the player steers right now, as other cars meet it: the boxes the truck or a classic is drawn as and the car on its hook, or the circle of a customer's car. -> how many of `out` */
function playersBodies(ctx, out = _me) {
  const pl = ctx.player, V = pl.vehicle; if (V) { if (V.mode !== 'driven' || pl.mode !== 'vehicle') return 0; const T = V.hung || V.towed, l = T ? T.truckShapes() : V.alone; let n = 0; for (const h of l) coreOf(h, V.pos.x, V.pos.z, V.yaw, out[n++]); if (T) coreOf(T.shape, T.pos.x, T.pos.z, T.h, out[n++]); return n; }
  const c = pl.mode === 'driving' ? pl.car : null; if (!c || c.mode !== 'driven' || c.ownWay?.rides || c.pushStep) return 0; const o = out[0]; o.x = c.pos.x; o.z = c.pos.z; o.s = 0; o.c = 1; o.w = o.l = 0; o.r = LOT_CAR; return 1;
}
/**
 * For everybody else's cars (cars.js, traffic.js): does a step of car o, from (x0, z0, yaw0) to where it stands now, lead deeper into what the player drives or into the car on its hook?
 * Then that step is not made. Who already is in it may always go out.
 */
export function intoPlayer(ctx, o, x0, z0, yaw0, slack = 0) {      // slack: so many metres are allowed (it nudges the player's car aside)
  const pl = ctx.player, at = pl.vehicle?.pos || pl.car?.pos; if (!at || pl.car === o || Math.abs(o.pos.x - at.x) > 9 || Math.abs(o.pos.z - at.z) > 9 || (o.pos.x === x0 && o.pos.z === z0 && o.yaw === yaw0)) return false; const n = playersBodies(ctx); if (!n) return false;
  const k = o.capsule, r = Math.max(k.r, k.r > 0.5 ? ARCH : 0), h = Math.hypot(k.bx - k.ax, k.bz - k.az) / 2 + k.r, q = looksOf(k) || { w: r, a: h, b: h }, l = { hw: q.w, front: q.a, back: q.b }, A = coreOf(l, x0, z0, yaw0, _q0), B = coreOf(l, o.pos.x, o.pos.z, o.yaw, _q1);
  for (let i = 0; i < n; i++) { const full = _me[i].r + A.r, d = between(_me[i], B).d; if (d < full - slack && d < between(_me[i], A).d - 5e-4) return true; } return false;
}

const WAIT = 1.6, AGAIN = 0.7, TOUCH = 0.3, WRIGGLE = 2, LONG = 3.5;      // s: the stick is pushed and it does not get half a metre on: then somebody makes room; and again; m: as near as that it is him who is in the way; or it wriggles to and fro inside so many metres for so many seconds
/**
 * The one rule for whoever stands in the player's way (truck, classic, wreck on the hook, a customer's car on the lot): after a moment he backs up, whoever stands behind him first (giveGround in cars.js and traffic.js), and lets the player by.
 * look() every frame while the player is at a wheel. no: nobody who holds it can (a finished car in its bay). counts.asked: how often somebody was asked, .none: nobody could.
 */
export class MakeRoom {
  constructor(ctx) { this.ctx = ctx; this.counts = { asked: 0, none: 0 }; this.clear(); }
  clear() { this.x = this.z = this.X = this.Z = 1e9; this.t = this.next = this.T = 0; this.no = false; }
  look(dt, me, pos, stick) {
    if (Math.hypot(pos.x - this.x, pos.z - this.z) > 0.5) { this.x = pos.x; this.z = pos.z; this.t = 0; this.no = false; } if (Math.hypot(pos.x - this.X, pos.z - this.Z) > WRIGGLE) { this.X = pos.x; this.Z = pos.z; this.T = this.next = 0; }
    if (stick.mag > 0.3) { this.t += dt; this.T += dt; } else { this.t = Math.max(0, this.t - dt); return; } if ((this.next -= dt) > 0 || (this.t < WAIT && this.T < LONG)) return;
    const n = playersBodies(this.ctx), l = [], len = Math.hypot(stick.x, stick.z) || 1, sx = stick.x / len, sz = stick.z / len; for (const c of this.ctx.capsules) {
      const o = c.owner; if (!o?.giveGround || o === me || Math.abs(c.ax - pos.x) > 9 || Math.abs(c.az - pos.z) > 9) continue; const b = coreOfCapsule(c, _q0); let on = -2; for (let i = 0; i < n; i++) { const q = between(_me[i], b); if (q.d < _me[i].r + b.r + TOUCH) on = Math.max(on, -(q.x * sx + q.z * sz)); } if (on > -2) l.push({ o, on });
    }
    if (!l.length) return; this.next = AGAIN; l.sort((a, b) => b.on - a.on); let one = false; for (const { o, on } of l) if (on > 0.2 || !one) one = o.giveGround(1) || one; this.no = !one; this.counts[one ? 'asked' : 'none']++;      // (everybody it pushes against; if none of them can, whoever holds its tail)
  }
}

const S = 0.3, FAR = 5, N = Math.ceil(FAR / S), W = 2 * N + 1, seen = new Uint8Array(W * W), queue = new Int16Array(W * W);
/** Floods the free ground round a body of radius r. -> { open, by }: open = it gets five metres from here (or to a place where(x, z) likes), by = the cars that shut it in. */
export function pocket(w, pos, r, skip, where = null) {
  const caps = [], boxes = [], by = new Set(), lim = FAR + r + 0.2, B = w.bounds;
  for (const c of w.capsules) if (c.owner !== skip) { const d = toCapsule(pos.x, pos.z, c).d; if (d < lim + c.r) caps.push([c, Math.min(r + c.r - 0.08, d - 0.02)]); }
  for (const b of w.boxes) { const d = toBox(pos.x, pos.z, b).d; if (d < lim) boxes.push([b, Math.min(r - 0.03, d - 0.02)]); }
  seen.fill(0); let a = 0, e = 0; queue[e++] = N * W + N; seen[N * W + N] = 1;
  while (a < e) {
    const k = queue[a++], i = k % W, j = (k / W) | 0;
    if ((i - N) ** 2 + (j - N) ** 2 >= (N - 1) ** 2 || (where && where(pos.x + (i - N) * S, pos.z + (j - N) * S))) return { open: true, by };
    for (let q = 0; q < 4; q++) {
      const u = i + (q === 0) - (q === 1), v = j + (q === 2) - (q === 3), m = v * W + u; if (seen[m]) continue; seen[m] = 1;
      const x = pos.x + (u - N) * S, z = pos.z + (v - N) * S; if (x < B.minX + r - 0.02 || x > B.maxX - r + 0.02 || z < B.minZ + r - 0.02 || z > B.maxZ - r + 0.02) continue;
      if (boxes.some(([b, d]) => toBox(x, z, b).d < d)) continue;
      const c = caps.find(([o, d]) => toCapsule(x, z, o).d < d); if (c) { for (const [o, d] of caps) if (toCapsule(x, z, o).d < d) by.add(o.owner); continue; }
      queue[e++] = m;
    }
  }
  return { open: false, by };
}

const PRESS = 0.35, ROAM = 4, ASK = 1.7, DEEP = 0.3, FREE = 0.8;       // s: pushing without getting on; inside three metres although the stick is pushed; how long the others have to drive on; so deep inside somebody nobody gets by driving: out after so long
/** One for the player. look() every frame with the body that is steered; soft = it inches out between the others now, slowly. */
export class WayOut {
  constructor() { this.counts = { shut: 0, squeezed: 0, slipped: 0, freed: 0 }; this.clear(); }
  clear() { this.press = this.roam = this.shut = this.wait = 0; this.soft = false; this.ax = this.az = 1e9; }
  deep(b) { const o = b.offs || ONE; for (const c of b.w.capsules) if (c.owner !== b.skip) for (const q of o) if (toCapsule(b.pos.x + q.x, b.pos.z + q.z, c).d < b.r + c.r - DEEP) return true; return false; }
  /** b = { w, pos, r, skip, pushed (does the stick want to move?), v (m/s it really moved), offs (its circles), where, free (s: deep inside somebody it goes through them after so long; one that meets cars as a box is eased out of them first) } */
  look(dt, b) {
    const p = b.pos;
    if (Math.hypot(p.x - this.ax, p.z - this.az) > 3) { this.ax = p.x; this.az = p.z; this.roam = 0; }
    if (b.pushed) this.roam += dt;
    this.press = b.pushed && b.v < 0.35 ? this.press + dt : Math.max(0, this.press - 2 * dt);
    if (this.soft) {      // until nobody is touched any more
      this.idle = b.pushed ? 0 : this.idle + dt; let touch = false;
      for (const c of b.w.capsules) if (c.owner !== b.skip && (b.offs || ONE).some((q) => toCapsule(p.x + q.x, p.z + q.z, c).d < b.r + c.r - 0.06)) { touch = true; break; }
      if (!touch || this.idle > 1.5) this.clear(); return;
    }
    if (this.press < PRESS && this.roam < ROAM) { this.shut = Math.max(0, this.shut - dt); this.wait = 0; return; }
    if (this.press > (b.free ?? FREE) && this.deep(b)) { this.soft = true; this.idle = 0; this.counts.freed++; return; }
    if ((this.wait -= dt) > 0) { if (this.shut > 0) this.shut += dt; } else {
      this.wait = 0.25; const q = pocket(b.w, p, b.r, b.skip, b.where);
      if (q.open || !q.by.size) { this.shut = 0; if (this.press < PRESS) { this.roam = 0; } return; }
      if (!this.shut) this.counts.shut++; this.shut += 1e-3;
    }
    if (this.shut > ASK && this.press > PRESS) { this.soft = true; this.idle = 0; this.counts[b.skip ? 'squeezed' : 'slipped']++; }
  }
}
