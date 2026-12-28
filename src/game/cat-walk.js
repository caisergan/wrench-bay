// How the garage cat (cat.js) gets about on the busy lot: a way round everything solid (A* on a small grid), and every frame the step that keeps
// it clear of whoever walks and whatever drives there, now and in the next second. It never waits in front of a car: it runs out of the way first.
//   const w = createCatWalk(ctx, cat)
//   w.to(x, z, { speed, yaw })   go there (again and again is fine: a new way is only looked for when the goal has moved)     w.stop()
//   w.update(dt) -> true         it is there (and turned to yaw)        w.dodging: it is getting out of somebody's way right now
//   w.calm(x, z) -> nothing solid, nobody and no car there now or in the next second          w.inside(x, z) -> on the lot
import { LAYOUT } from '../config.js';
import { angleDiff, clamp } from './util.js';

export const LOT = { minX: -15.6, maxX: 16.2, minZ: -10.6, maxZ: 11.5 };
const S = 0.3, W = Math.ceil((LOT.maxX - LOT.minX) / S), H = Math.ceil((LOT.maxZ - LOT.minZ) / S), BODY = 0.2;
const CAR_W = 0.78, CAR_L = 1.42, LOOK = [0.12, 0.3, 0.55, 0.85, 1.15];              // seconds ahead
const DIRS = Array.from({ length: 16 }, (_, i) => ({ x: Math.sin((i * Math.PI) / 8), z: Math.cos((i * Math.PI) / 8), a: (i * Math.PI) / 8 }));
const TURN = 7.5, RUN = 4.6;
const MOUTH = LAYOUT.lifts.map((l) => ({ l, minX: l.x - 1.3, maxX: l.x + 1.3, minZ: l.z + 1.6, maxZ: l.z + 4.4 }));      // where cars roll on: it does not stroll there
const LIFTS = LAYOUT.lifts.map((l) => ({ minX: l.x - 1.0, maxX: l.x + 1.0, minZ: l.z - 1.75, maxZ: l.z + 1.75 }));      // not a way for a cat: a car may roll on or come down there

export function createCatWalk(ctx, cat) {
  const p = cat.group.position, last = new WeakMap(), people = [], cars = [];
  let goal = null, path = [], v = 0, yaw = cat.group.rotation.y, solid = null, key = '', seen = 0, near = [], nearT = 0;

  // ---- the lot, with everything solid a cat's width thicker
  function grid() {
    const k = ctx.obstacles.length + ':' + ctx.obstaclesVersion;
    if (k === key) return solid;
    key = k; map = null; solid = new Uint8Array(W * H); nearT = 0;
    for (const b of [...ctx.obstacles, ...LIFTS]) {
      const i0 = Math.max(0, Math.floor((b.minX - BODY - LOT.minX) / S)), i1 = Math.min(W - 1, Math.floor((b.maxX + BODY - LOT.minX) / S)), j0 = Math.max(0, Math.floor((b.minZ - BODY - LOT.minZ) / S)), j1 = Math.min(H - 1, Math.floor((b.maxZ + BODY - LOT.minZ) / S));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) solid[j * W + i] = 1;
    }
    return solid;
  }
  let map = null;
  /** ... and with the cars and people that stand on it right now. */
  function withCars() {
    map = new Uint8Array(grid());
    for (const c of cars) { if (c.moves) continue; for (let j = Math.floor((c.z - 2 - LOT.minZ) / S); j < (c.z + 2 - LOT.minZ) / S; j++) for (let i = Math.floor((c.x - 2 - LOT.minX) / S); i < (c.x + 2 - LOT.minX) / S; i++) if (i >= 0 && j >= 0 && i < W && j < H && gap(c, LOT.minX + (i + 0.5) * S, LOT.minZ + (j + 0.5) * S, -1) < BODY + 0.06) map[j * W + i] = 1; }
    for (const o of people) if (!o.moves) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) * S < 0.5) { const k = at(o.x + i * S, o.z + j * S); if (Math.hypot(px(k) - o.x, pz(k) - o.z) < 0.5) map[k] = 1; }
    return map;
  }
  const at = (x, z) => clamp(Math.floor((z - LOT.minZ) / S), 0, H - 1) * W + clamp(Math.floor((x - LOT.minX) / S), 0, W - 1);
  const px = (k) => LOT.minX + ((k % W) + 0.5) * S, pz = (k) => LOT.minZ + (Math.floor(k / W) + 0.5) * S;
  function open(k) { const m = map; if (!m[k]) return k; for (let r = 1; r < 6; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const i = (k % W) + a, j = Math.floor(k / W) + b; if (i >= 0 && j >= 0 && i < W && j < H && !m[j * W + i]) return j * W + i; } return k; }
  function clear(ax, az, bx, bz) { const m = map || withCars(), d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.12); for (let i = 1; i < n; i++) if (m[at(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)]) return false; return true; }
  /** Corners from here to (x, z), round everything solid and round the cars that stand there. */
  function way(x, z) {
    const m = withCars(); if (clear(p.x, p.z, x, z)) return [{ x, z }];
    const a = open(at(p.x, p.z)), b = open(at(x, z)), g = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), q = [[0, a]]; g[a] = 0;
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
      const k = q[bi][1]; q[bi] = q[q.length - 1]; q.pop(); if (k === b) break; if (m[k] === 2) continue; m[k] = m[k] ? 1 : 2;
      const i = k % W, j = Math.floor(k / W);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x1 = i + di, z1 = j + dj, n = z1 * W + x1; if ((!di && !dj) || x1 < 0 || z1 < 0 || x1 >= W || z1 >= H || m[n] === 1 || (di && dj && (m[j * W + x1] === 1 || m[z1 * W + i] === 1))) continue;
        const c = g[k] + Math.hypot(di, dj); if (c < g[n]) { g[n] = c; from[n] = k; q.push([c + Math.hypot((b % W) - x1, Math.floor(b / W) - z1), n]); }
      }
    }
    for (let k = 0; k < m.length; k++) if (m[k] === 2) m[k] = 0;
    if (from[b] < 0) return [{ x, z }];
    const line = []; for (let k = b; k >= 0; k = from[k]) line.unshift({ x: px(k), z: pz(k) }); line[line.length - 1] = { x, z };
    const out = []; let c = { x: p.x, z: p.z }, i = 0; while (i < line.length - 1) { let j = line.length - 1; while (j > i + 1 && !clear(c.x, c.z, line[j].x, line[j].z)) j--; out.push((c = line[j])); i = j; } return out;
  }

  // ---- who and what is about: where they are and how fast they really move
  function note(o, pos, dt, list, extra) {
    let q = last.get(o); if (!q) last.set(o, (q = { x: pos.x, z: pos.z, vx: 0, vz: 0, n: 0 }));
    if (q.n === seen - 1 && dt > 0) { const vx = (pos.x - q.x) / dt, vz = (pos.z - q.z) / dt, k = Math.hypot(vx, vz) > 14 ? 0 : 1; q.vx += (vx * k - q.vx) * 0.5; q.vz += (vz * k - q.vz) * 0.5; } else q.vx = q.vz = 0;
    q.x = pos.x; q.z = pos.z; q.n = seen; q.o = o; if (extra) extra(q);
    if (Math.abs(pos.x - p.x) < 8 && Math.abs(pos.z - p.z) < 8) list.push(q);
  }
  function look(dt) {
    seen++; people.length = cars.length = 0; const pl = ctx.player;
    if (pl.onFoot || pl.mode === 'exiting') note(pl, pl.pos, dt, people);
    for (const f of ctx.facilityList) {
      for (const m of f.staff?.mechanics || []) if (m.group.visible) note(m, m.pos, dt, people);
      const v = f.staff?.valet; if (v && !v.hidden) note(v, v.pos, dt, people);
      for (const o of f.owners?.list || []) if (o.group.visible && o.state !== 'inCar') note(o, o.pos, dt, people);
    }
    const aim = (c) => (q) => {
      q.yaw = c.yaw; q.l = c.sys ? CAR_L : (c.length || 3.4) / 2; q.w = c.sys ? CAR_W : (c.width || 1.8) / 2;
      // one that stands but is about to go: as if it moved already
      const end = c.path?.[c.path.length - 1], way = c.mode === 'snap' && c.lift ? [{ x: c.lift.x, z: c.lift.z }] : c.mode === 'valet' && end ? [...c.path, { x: end.x, z: end.z - 3.2 }] : c.mode === 'reversing' && end ? [...c.path, LAYOUT.pickupStop] : c.path?.length && c.mode !== 'lift' ? c.path : c.mode === 'ready' ? [{ x: c.pos.x, z: c.pos.z + 4 }] : c.mode === 'boarding' && c.pos.z > 5 ? [{ x: c.pos.x, z: c.pos.z - 4 }] : null;
      q.swings = !!way && (c.mode === 'boarding' || c.mode === 'valet') && Math.hypot(q.vx, q.vz) < 1.5;      // out of the lane it turns on the spot first: its tail comes round
      q.wild = c.mode === 'driven' || c.driver === 'player';                       // the player's thumb: it may turn any moment
      ahead(q, way, way && c.maxSpeed !== 0 ? 2.6 : 0);
    };
    for (const c of ctx.allCars) if (c.mode !== 'gone') note(c, c.pos, dt, cars, aim(c));
    for (const c of ctx.vehicles.list) note(c, c.pos, dt, cars, aim(c));
    for (const q of people) ahead(q, q.o === pl ? null : q.o.path, 0);
    aimed();
  }
  /** Where it will be after LOOK seconds: along its own way if it has one, else straight on. */
  function ahead(q, way, least) {
    q.at ||= LOOK.map(() => ({ x: 0, z: 0, yaw: 0 })); const real = Math.hypot(q.vx, q.vz), sp = Math.max(real, least); q.moves = sp > 0.3; q.held = least > 0 && real < 1;      // held: wants to go and still stands: both count
    let x = q.x, z = q.z, i = 0, s = 0, yaw = q.yaw ?? 0;
    for (let k = 0; k < LOOK.length; k++) {
      let left = sp * LOOK[k] + (least > 0 ? Math.min(6.5 - sp, 2 * LOOK[k]) * LOOK[k] : 0) - s; const w = q.at[k];
      if (!way?.length) { const f = real > 0.3 ? LOOK[k] : 0; w.x = q.x + q.vx * f; w.z = q.z + q.vz * f; w.yaw = yaw; continue; }
      while (left > 1e-4 && i < way.length) { const dx = way[i].x - x, dz = way[i].z - z, d = Math.hypot(dx, dz); if (d < 1e-3) { i++; continue; } const r = Math.min(d, left); x += (dx / d) * r; z += (dz / d) * r; s += r; left -= r; if (sp > 0.6 && s > 0.8) yaw = Math.atan2(dx, dz); if (r === d) i++; }
      if (q.swings) { const e = way.find((n) => Math.hypot(n.x - q.x, n.z - q.z) > 0.3); if (e) yaw = q.yaw + clamp(angleDiff(q.yaw, Math.atan2(e.x - q.x, e.z - q.z)), -6 * LOOK[k], 6 * LOOK[k]); }
      w.x = x; w.z = z; w.yaw = yaw;
    }
  }
  /** How far (x, z) is from the car's body at the i-th moment (-1 = now); below 0: under it. */
  function gap(c, x, z, i) {
    const q = i < 0 ? c : c.at[i], dx = x - q.x, dz = z - q.z, s = Math.sin(q.yaw), k = Math.cos(q.yaw), side = Math.abs(dx * k - dz * s) - c.w, on = Math.abs(dx * s + dz * k) - c.l;
    return side > 0 && on > 0 ? Math.hypot(side, on) : Math.max(side, on);
  }
  /** What a second of standing or going (vx, vz) from here costs: near misses with cars weigh most. It has to turn that way first and does not get on meanwhile. */
  function risk(vx, vz, mind, most = 9) {      // most: metres to its goal, it stops there
    let r = 0; const sp = Math.hypot(vx, vz), late = sp > 0.01 ? Math.max(0, Math.abs(angleDiff(yaw, Math.atan2(vx, vz))) - 0.6) / TURN : 0;
    for (let i = 0; i < LOOK.length; i++) {
      const t = LOOK[i], go = Math.max(0, t - late), q = sp * go > most ? most / sp : go, x = p.x + vx * q, z = p.z + vz * q, soon = 1.5 - t; if (open_.length && inOpen(x, z)) r += 7 * soon;
      for (const c of cars) { const g = Math.min(gap(c, x, z, i), c.held || i < 3 ? gap(c, x, z, -1) + 0.12 : 9) - BODY, m = c.moves ? (c.wild ? 0.42 + 0.55 * t : t > 1 ? 0.1 : 0.3) : 0.06; if (g < m) r += (g < 0 ? 60 : 24) * (m - g + 0.2) * soon; }
      for (const o of people) { if (o.o === mind || t > 1) continue; const d = Math.hypot(x - o.at[i].x, z - o.at[i].z); if (d < (vx || vz || o.moves ? 0.6 : 0.36)) r += (d < 0.42 ? 12 : 4) * (0.7 - d) * soon; }
    }
    return r;
  }
  function hits(x, z) { for (const b of near) if (x > b.minX - BODY && x < b.maxX + BODY && z > b.minZ - BODY && z < b.maxZ + BODY) return true; return x < LOT.minX || x > LOT.maxX || z < LOT.minZ || z > LOT.maxZ; }

  /** Lifts somebody at the wheel may roll onto within two seconds: nobody can tell which, so it keeps off in front of all of them. */
  let open_ = [];
  function aimed() {
    open_ = []; const bays = ctx.facilities.garage?.bays?.active; if (!bays) return;
    for (const c of cars) { if (!c.wild || c.o.finished || !c.o.sys) continue; const sp = Math.hypot(c.vx, c.vz); if (sp < 1) continue;
      for (const m of MOUTH) { if (open_.includes(m) || c.z < m.minZ - 0.6) continue; const b = bays.find((q) => Math.abs(q.x - m.l.x) < 0.1 && Math.abs(q.z - m.l.z) < 0.1); if (b && !b.car && Math.hypot(c.x - m.l.x, c.z - m.minZ) < sp * 1.6 + 1.5) open_.push(m); } }
  }
  const inOpen = (x, z) => { for (const m of open_) if (x > m.minX && x < m.maxX && z > m.l.z - 1.9 && z < m.maxZ) return true; return false; };      // (the lift itself as well: that is no way out)
  const mouth = (x, z) => MOUTH.some((l) => x > l.minX && x < l.maxX && z > l.minZ && z < l.maxZ);
  const deck = (x, z) => LIFTS.some((l) => x > l.minX && x < l.maxX && z > l.minZ && z < l.maxZ);

  const api = {
    dodging: false, people, cars, mind: null,               // mind: somebody it does not shy from (goal.mind for one way)
    inside: (x, z) => x > LOT.minX && x < LOT.maxX && z > LOT.minZ && z < LOT.maxZ,
    get speed() { return v; }, get goal() { return goal; },
    to(x, z, { speed = 1.4, yaw: y = null, mind = null } = {}) {
      if (goal && Math.hypot(goal.rx - x, goal.rz - z) < 0.06) { goal.speed = speed; goal.yaw = y; goal.mind = mind; return; }
      const rx = x, rz = z, k = at(x, z), o = grid()[k] ? (withCars(), open(k)) : k; if (o !== k) { x = px(o); z = pz(o); }      // in a wall or on a lift: the nearest place beside it
      const same = goal && path.length === 1 && Math.hypot(goal.x - x, goal.z - z) < 0.8; goal = { x, z, rx, rz, speed, yaw: y, mind, t: 0 };
      if (same && clear(p.x, p.z, x, z)) path = [{ x, z }]; else path = way(x, z);
    },
    stop() { goal = null; path.length = 0; },
    /** The walk starts again from where something else (a jump, a rub) has left the cat. */
    sync() { yaw = cat.group.rotation.y; v = 0; },
    calm(x, z) {
      for (const b of ctx.obstacles) if (x > b.minX - BODY && x < b.maxX + BODY && z > b.minZ - BODY && z < b.maxZ + BODY) return false;
      for (let i = -1; i < LOOK.length; i++) { for (const c of cars) if (gap(c, x, z, i) < BODY + (c.moves ? 0.35 : 0.12)) return false; for (const o of people) { const q = i < 0 ? o : o.at[i]; if (Math.hypot(x - q.x, z - q.z) < 0.6) return false; } }
      return true;
    },
    look,
    /** Nobody and nothing comes near while it stands where it is (mind: somebody who may). */
    safe: (mind = null) => risk(0, 0, mind) < 0.6,
    free: (x, z) => !grid()[at(x, z)],
    /** One frame on its paws. */
    update(dt) {
      if (!(dt > 0)) return !goal;
      nearT -= dt; if (nearT <= 0) { nearT = 0.4; near = ctx.obstacles.filter((b) => b.maxX > p.x - 3 && b.minX < p.x + 3 && b.maxZ > p.z - 3 && b.minZ < p.z + 3); }
      const w0 = path[0]; if (w0 && Math.hypot(w0.x - p.x, w0.z - p.z) < (path.length > 1 ? 0.22 : 0.035)) path.shift();
      const w = path[0], mind = goal?.mind ?? api.mind, x0 = p.x, z0 = p.z; let gx = 0, gz = 0, d = 0, rest = 0;
      if (w) { gx = w.x - p.x; gz = w.z - p.z; d = Math.hypot(gx, gz) || 1e-6; gx /= d; gz /= d; rest = path.length > 1 ? 9 : d; }
      const want = w ? Math.min(mouth(p.x, p.z) ? Math.max(goal.speed, 2.8) : goal.speed, 0.14 + rest * 3) : 0, stay = risk(0, 0, mind);
      // straight on if that is safe; else the best of sixteen ways at three speeds, or staying
      let bx = gx, bz = gz, bv = want, best = w ? risk(gx * want, gz * want, mind, rest) + (hits(p.x + gx * 0.3, p.z + gz * 0.3) && rest > 0.5 ? 30 : 0) : stay;
      api.dodging = best > 0.6;
      if (api.dodging) {
        best = w && best < 1e3 ? best - 0.4 : stay; if (stay <= best + 0.5) { best = stay + 0.5; bv = 0; }
        for (const q of DIRS) {
          let far = 9; for (const e of [0.2, 0.45, 0.8]) if (hits(p.x + q.x * e, p.z + q.z * e)) { far = e; break; } if (far < 0.3) continue;
          for (const s of [1.2, 2.6, RUN]) {
            if (far < 9 && s > 1.2) continue;
            const c = risk(q.x * s, q.z * s, mind) + 0.05 * s + 0.35 * Math.abs(angleDiff(yaw, q.a)) + (w ? 0.9 * (1 - (q.x * gx + q.z * gz)) : 0) + (deck(p.x + q.x * 0.6, p.z + q.z * 0.6) ? 3 : 0);
            if (c < best) { best = c; bx = q.x; bz = q.z; bv = s; }
          }
        }
      }
      const e = bv > 0.01 ? angleDiff(yaw, Math.atan2(bx, bz)) : goal && !w && goal.yaw !== null ? angleDiff(yaw, goal.yaw) : 0, q = Math.min(1, 9 * dt) * (api.dodging ? 1.6 : 1);
      yaw += clamp(e * Math.min(1, q), -TURN * dt, TURN * dt);
      const go = bv * Math.max(0, Math.cos(e)) ** (api.dodging ? 1 : 2); v += clamp(go - v, -22 * dt, (api.dodging ? 26 : 9) * dt);
      const s = w && !api.dodging ? Math.min(v * dt, d) : v * dt, x = p.x + Math.sin(yaw) * s, z = p.z + Math.cos(yaw) * s;
      if (!w || api.dodging || rest > 0.12) { if (!hits(x, z) || hits(p.x, p.z)) { p.x = x; p.z = z; } else if (!hits(x, p.z)) p.x = x; else if (!hits(p.x, z)) p.z = z; }
      else { p.x += gx * s; p.z += gz * s; }                                      // the last hand's width: straight onto the place
      // caught out all the same: a leap to the side it is on
      for (const c of cars) {
        const g0 = gap(c, p.x, p.z, -1); if (!c.moves || g0 > (c.wild ? 0.5 : 0.32)) continue;
        const a = Math.atan2(c.vx, c.vz), side = (p.x - c.x) * Math.cos(a) - (p.z - c.z) * Math.sin(a) < 0 ? -1 : 1, m = (c.wild ? 8.5 : 6.4) * dt; let far = g0, nx = p.x, nz = p.z;
        for (const e of [1.57, 0.8, 2.2, -1.57, 0.3]) { const x = x0 + Math.sin(a + side * e) * m, z = z0 + Math.cos(a + side * e) * m; if (hits(x, z)) continue; let g = gap(c, x, z, -1) + (e < 0 ? -0.3 : 0); for (const o of cars) if (o !== c) g = Math.min(g, gap(o, x, z, -1) + 0.15); if (g > far) { far = g; nx = x; nz = z; } }
        if (far > g0) { p.x = nx; p.z = nz; api.dodging = true; }
      }
      cat.group.rotation.y = yaw;
      if (goal && (goal.t += dt) > 1.2) { goal.t = 0; withCars(); if (path.length && (v < 0.3 || !clear(p.x, p.z, path[0].x, path[0].z))) path = way(goal.x, goal.z); }      // pushed off its way
      return !api.dodging && (!goal || (!path.length && v < 0.25 && (goal.yaw === null || Math.abs(angleDiff(yaw, goal.yaw)) < 0.08)));
    },
  };
  return api;
}
