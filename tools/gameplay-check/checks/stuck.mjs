// Nobody is held for good (src/game/room.js, cars.js). wayOut*: the player's car, the truck and the player on foot are put into every kind of
// neighbour at random places, then a thumb steers out. shutIn: the pocket that stood still for ever, built by hand. flowLate1..4: 25 minutes each.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { flow } from '../lib/flow.mjs';
import { stageSave } from './specials.mjs';

const OUT = 4;      // seconds. Nobody is stuck: set down in the middle of others, 500 places in five sets of random numbers took 2.4 s at most, one 3.27 s
const DT = 1 / 30, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const toBox = (x, z, b) => { const d = Math.hypot(x - clamp(x, b.minX, b.maxX), z - clamp(z, b.minZ, b.maxZ)); return d || -Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z); };
const toCap = (x, z, c) => { const sx = c.bx - c.ax, sz = c.bz - c.az, t = clamp(((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6), 0, 1); return Math.hypot(x - c.ax - sx * t, z - c.az - sz * t); };
const own = (seed) => { let s = seed + 1000 * (+process.env.SEED || 0); Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** What the player steers right now: its circles, what counts as solid for it. */
function body(G) {
  const pl = G.ctx.player, v = pl.vehicle, o = pl.car || v; if (o === v && v) { const f = () => [Math.sin(v.yaw) * v.halfSeg, Math.cos(v.yaw) * v.halfSeg]; return { o, r: v.r, pos: v.pos, at: (x, z) => { const [a, b] = f(); return [[x + a, z + b], [x - a, z - b]]; }, boxes: G.ctx.obstacles, area: G.ctx.bounds }; }
  return o ? { o, r: G.C.CAR.radius, pos: o.pos, at: (x, z) => [[x, z]], boxes: G.ctx.carObstacles, area: o.fac.L.driveArea } : { o: null, r: G.C.PLAYER.radius, pos: pl.pos, at: (x, z) => [[x, z]], boxes: G.ctx.obstacles, area: G.ctx.bounds };
}
/** How deep a body at (x, z) is in a car, and in a wall. */
const inCar = (G, b, x, z) => { let m = 0; for (const c of G.ctx.capsules) if (c.owner !== b.o) for (const [u, w] of b.at(x, z)) m = Math.max(m, b.r + c.r - toCap(u, w, c)); return m; };
const inWall = (G, b, x, z) => { let m = 0; for (const q of b.boxes) for (const [u, w] of b.at(x, z)) m = Math.max(m, b.r - toBox(u, w, q)); for (const [u, w] of b.at(x, z)) m = Math.max(m, b.area.minX + b.r - u, u - b.area.maxX + b.r, b.area.minZ + b.r - w, w - b.area.maxZ + b.r); return m; };

/** Eyes and thumb: the way to the nearest free ground that is `far` metres off, looked for again five times a second; no way = straight at it. */
function thumb(G, far) {
  const S = 0.25, N = 22, W = 2 * N + 1, at0 = body(G).pos, home = { x: at0.x, z: at0.z }; let t = 0, dx = 0, dz = 0;      // (metres from where it begins: measured from where it is now, the goal would jump from side to side)
  return (dt) => {
    const b = body(G), p = b.pos;
    if ((t -= dt) <= 0) {
      t = b.o ? 0.2 : 0.06; const x0 = p.x, z0 = p.z, car0 = inCar(G, b, x0, z0) + 0.04, wall0 = Math.max(0.03, inWall(G, b, x0, z0) + 0.02), prev = new Int32Array(W * W).fill(-1), q = [N * W + N]; prev[q[0]] = q[0]; let goal = -1, near = 1e9, aim = null;
      for (let a = 0; a < q.length && goal < 0; a++) {
        const k = q[a], i = k % W, j = (k / W) | 0;
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const I = i + u, J = j + v, m = J * W + I; if (I < 0 || J < 0 || I >= W || J >= W || prev[m] >= 0) continue; const x = x0 + (I - N) * S, z = z0 + (J - N) * S; if (inWall(G, b, x, z) > wall0) continue;
          const c = inCar(G, b, x, z), d = Math.hypot(x - x0, z - z0), D = Math.hypot(x - home.x, z - home.z); if (c < 0.03 && D >= far && d < near) { near = d; aim = { x, z }; } if (c > Math.min(car0, a ? 0.06 + car0 * Math.max(0, 1 - d) : car0)) continue;
          prev[m] = k; q.push(m); if (c < 0.03 && D >= far) { goal = m; break; }
        }
      }
      if (goal >= 0) { const way = []; for (let k = goal; k !== N * W + N; k = prev[k]) way.unshift(k); const k = way[Math.min(way.length - 1, 2)]; aim = { x: x0 + ((k % W) - N) * S, z: z0 + (((k / W) | 0) - N) * S }; }
      else { near = 1e9; aim = null; for (let k = 0; k < W * W; k++) { const x = x0 + ((k % W) - N) * S, z = z0 + (((k / W) | 0) - N) * S, d = Math.hypot(x - x0, z - z0); if (Math.hypot(x - home.x, z - home.z) >= far && d < near && inWall(G, b, x, z) < 0.03 && inCar(G, b, x, z) < 0.03) { near = d; aim = { x, z }; } } }      // no way: straight at the nearest free ground
      if (aim) { const l = Math.hypot(aim.x - x0, aim.z - z0) || 1; dx = (aim.x - x0) / l; dz = (aim.z - z0) / l; }
    }
    G.stick.x = dx; G.stick.z = dz; G.stick.mag = 1;
  };
}

/** Into neighbour after neighbour; kinds = { name: () => the capsules of that kind right now }. */
function trials(t, G, count, kinds, set, ready, say) {
  const names = Object.keys(kinds), slow = [], held = [], done = {}, nets = () => { const c = G.ctx.player.wayOut.counts; return c.squeezed + c.slipped; }, C0 = nets(); let n = 0, worst = 0, miss = 0;
  for (let k = 0; n < count && miss < 400; k++) {
    const name = names[k % names.length]; G.stick.mag = 0; if (!ready()) { G.step(0.5, DT); miss++; continue; }
    let list = kinds[name](); if (!list.length) { G.step(0.7, DT); miss++; list = ready() ? kinds[name]() : []; if (!list.length) continue; }
    const c = list[(Math.random() * list.length) | 0], b = body(G), pl0 = G.ctx.player; let ok = false, x = 0, z = 0;
    for (let i = 0; i < 40 && !ok; i++) {
      const yaw = Math.random() * 6.283; set(null, null, yaw);
      if (c.minX !== undefined) { const side = Math.random() * 4 | 0, u = Math.random(), deep = b.r - 0.35 * Math.random(); x = side < 2 ? c.minX + (c.maxX - c.minX) * u : side === 2 ? c.minX - deep : c.maxX + deep; z = side >= 2 ? c.minZ + (c.maxZ - c.minZ) * u : side ? c.maxZ + deep : c.minZ - deep; const s = deep - b.r - 0.03, out = side < 2 ? [0, side ? -s : s] : [side === 2 ? s : -s, 0]; ok = inWall(G, b, x, z) < 0.36 && inWall(G, b, x + out[0], z + out[1]) < 0.02 && Math.hypot(x, z) < 90 && (!pl0.car || z > -0.5); }      // (not behind the lifts, not in an alley that is narrower than the car)
      else { const u = Math.random(), a = Math.random() * 6.283, d = (b.r + c.r) * (0.25 + 0.65 * Math.random()); x = c.ax + (c.bx - c.ax) * u + Math.sin(a) * d; z = c.az + (c.bz - c.az) * u + Math.cos(a) * d; ok = inWall(G, b, x, z) < 0.02 && inCar(G, b, x, z) > 0.12; }
    }
    if (!ok) { miss++; continue; }
    set(x, z); G.step(2 * DT, DT); const from = { x: b.pos.x, z: b.pos.z }, go = thumb(G, 0.3), who = () => { const o = c.owner; return `${name} at ${x.toFixed(1)}, ${z.toFixed(1)}${o ? ` (${o.mode || o.kind || 'tow'} ${((c.ax + c.bx) / 2).toFixed(1)}, ${((c.az + c.bz) / 2).toFixed(1)})` : ''}`; };
    let T = 0, out = false; const track = [], pl = G.ctx.player; G.step(OUT, DT, (dt) => { T += dt; if (!ready()) { out = true; return true; } go(dt); if (process.env.WHY && T % 0.3 < dt) track.push(`   ${T.toFixed(1)} s (${b.pos.x.toFixed(2)}, ${b.pos.z.toFixed(2)}) stick ${G.stick.x.toFixed(1)},${G.stick.z.toFixed(1)} v ${pl.drive.dSpeed.toFixed(1)} in ${inCar(G, b, b.pos.x, b.pos.z).toFixed(2)} press ${pl.wayOut.press.toFixed(1)} shut ${pl.wayOut.shut.toFixed(1)} soft ${pl.wayOut.soft} | ${G.ctx.capsules.filter((q) => q.owner !== b.o && toCap(b.pos.x, b.pos.z, q) < 3.2).map((q) => `${q.owner?.mode ?? q.owner?.kind ?? 'tow'} ${((q.ax + q.bx) / 2).toFixed(1)},${((q.az + q.bz) / 2).toFixed(1)} v${(q.owner?.speed || 0).toFixed(1)}`).join('; ')}`); out = inCar(G, b, b.pos.x, b.pos.z) < 0.07 && inWall(G, b, b.pos.x, b.pos.z) < 0.05; return out; });
    n++; done[name] = (done[name] || 0) + 1; if (!out && process.env.WHY) console.log(who() + '\n' + track.join('\n')); worst = Math.max(worst, T); if (!out) slow.push(`${who()}: still ${inCar(G, b, b.pos.x, b.pos.z).toFixed(2)} m in a car, ${inWall(G, b, b.pos.x, b.pos.z).toFixed(2)} in a wall after ${OUT} s, moved ${Math.hypot(b.pos.x - from.x, b.pos.z - from.z).toFixed(2)} m`);
    // ... and from there on their way
    if (out && ready()) { const s = { x: b.pos.x, z: b.pos.z }, on = thumb(G, 2.6); let far = 0, u = 0; track.length = 0; G.step(8, DT, (dt) => { if (!ready()) { far = 9; return true; } on(dt); if (process.env.WHY && (u += dt) % 1 < dt) track.push(`(${b.pos.x.toFixed(2)}, ${b.pos.z.toFixed(2)}) stick ${G.stick.x.toFixed(1)},${G.stick.z.toFixed(1)}`); far = Math.hypot(b.pos.x - s.x, b.pos.z - s.z); return far > 2; }); if (far <= 2 && process.env.WHY) console.log(`held: ${who()}, now ${b.pos.x.toFixed(2)}, ${b.pos.z.toFixed(2)}\n   cars ${G.ctx.capsules.filter((q) => q.owner !== b.o && toCap(b.pos.x, b.pos.z, q) < 3).map((q) => `${q.owner?.mode ?? q.owner?.kind ?? 'tow'} ${((q.ax + q.bx) / 2).toFixed(1)},${((q.az + q.bz) / 2).toFixed(1)} yaw ${(q.owner?.yaw ?? 0).toFixed(1)}`).join('; ')}\n   walls ${b.boxes.filter((q) => toBox(b.pos.x, b.pos.z, q) < 2).map((q) => `x ${q.minX.toFixed(1)}..${q.maxX.toFixed(1)} z ${q.minZ.toFixed(1)}..${q.maxZ.toFixed(1)}`).join('; ')}\n   way ${track.join(' ')}`); if (far <= 2) held.push(`${who()}: ${far.toFixed(1)} m in 8 s from ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); }
  }
  const sq = nets() - C0;
  t.ok(`${say}: ${count} places`, n >= count, `${n}: ${JSON.stringify(done)}`);
  t.ok(`${say}: out within ${OUT} s, every time`, !slow.length, `${slow.length} of ${n}, longest ${worst.toFixed(1)} s ${slow.slice(0, 4).join(' | ')}`);
  t.ok(`${say}: and on, two metres and more`, !held.length, `${held.length} of ${n} ${held.slice(0, 4).join(' | ')}; ${sq} times between two that could not make room`);
}

const mode = (G, ...m) => () => G.ctx.facilities.garage.cars.list.filter((c) => m.includes(c.mode) && c !== G.ctx.player.car).map((c) => c.capsule);
/** A customer's car, in the garage at its busiest. */
const inCarOf = (seed, count, pick) => async (t) => {
  own(seed); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), cars = G.ctx.cars, pl = G.ctx.player; G.step(40, DT);
  const ready = () => { if (pl.mode === 'driving' && pl.car) return true; if (pl.onFoot && cars.lane.length) { const c = cars.lane.find((q) => cars.isWaiting(q)); if (c) pl.enterCar(c); } return false; };
  const lot = G.ctx.carObstacles.filter((b) => b.maxX > -8 && b.minX < 8 && b.maxZ > -5 && b.minZ < 10);
  const all = { 'waiting in the lane': mode(G, 'queued'), 'at the pick-up stop': mode(G, 'waitOwner', 'toPickup'), 'backing off a lift': mode(G, 'reversing'), 'for the wash': mode(G, 'washWait', 'washDrive'), 'the valet': mode(G, 'valet'), 'coming and going': mode(G, 'arriving', 'exiting'), walls: () => lot };
  trials(t, G, count, Object.fromEntries(pick.map((k) => [k, all[k]])), (x, z, yaw) => { const c = pl.car; if (yaw !== undefined) c.yaw = pl.drive.vYaw = yaw; if (x !== null) { c.pos.x = x; c.pos.z = z; pl.drive.dSpeed = 0; c.updateCapsule(); } }, ready, "a customer's car");
};
export const wayOutLane = inCarOf(11, 100, ['waiting in the lane', 'at the pick-up stop', 'the valet', 'coming and going']);
export const wayOutLift = inCarOf(12, 100, ['backing off a lift', 'for the wash', 'at the pick-up stop', 'walls']);

/** The tow truck in the street and on the lot; then on foot. */
export async function wayOutTruck(t) {
  own(13); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late'), { env: true }), pl = G.ctx.player, V = G.ctx.vehicles.get('tow'); G.step(40, DT); G.game.drive('tow'); G.step(4, DT);
  const near = (c) => Math.abs((c.ax + c.bx) / 2) < 45 && (c.az + c.bz) / 2 > -26, moving = (o) => !!o && o !== V && o.tow !== V;
  const kinds = { 'customers on the lot': () => mode(G, 'queued', 'waitOwner', 'toPickup', 'washWait')(), 'customers on the way': () => mode(G, 'arriving', 'exiting', 'valet')(), "the town's traffic": () => G.ctx.capsules.filter((c) => c.owner?.rail && moving(c.owner) && near(c)), walls: () => G.ctx.obstacles.filter((b) => Math.abs(b.minX) < 40 && b.minZ > -26 && b.maxZ < 20 && (b.maxX - b.minX) * (b.maxZ - b.minZ) > 0.5) };
  trials(t, G, 60, kinds, (x, z, yaw) => { if (yaw !== undefined) V.yaw = pl.drive.vYaw = yaw; if (x !== null) { V.pos.x = x; V.pos.z = z; pl.drive.dSpeed = 0; V.syncTransform(); } }, () => pl.mode === 'vehicle', 'the tow truck');
}
export async function wayOutFoot(t) {
  own(14); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), pl = G.ctx.player; G.step(40, DT); pl.enterCar = () => false;
  const kinds = { 'waiting in the lane': mode(G, 'queued'), 'at the pick-up stop': mode(G, 'waitOwner', 'toPickup', 'washWait'), 'backing off a lift': mode(G, 'reversing'), 'on a lift': mode(G, 'lift', 'ready'), 'coming and going': mode(G, 'arriving', 'exiting', 'valet') };
  trials(t, G, 60, kinds, (x, z) => { if (x !== null) { pl.pos.x = x; pl.pos.z = z; } }, () => pl.onFoot, 'on foot');
}

/** The pocket that held a garage for good: patio, the edge of the lot, a car before and one behind, and nobody of them can roll. Then the same with room. */
export async function shutIn(t) {
  const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), cars = G.ctx.cars, pl = G.ctx.player, L = G.ctx.facilities.garage.L; G.step(20, DT);
  const no = (why) => { if (process.env.WHY) console.log('not built:', why); return null; };
  const build = (fixed) => {
    cars.paused = true; for (const c of cars.list.slice()) if (c.mode !== 'lift') cars.remove(c);
    let mine = null; for (let i = 0; i < 8 && !mine; i++) { mine = cars.spawn({ problems: ['tire'] }, true); if (!mine) G.step(1, DT); } if (!mine) return no('no car from the tunnel'); G.stick.mag = 0; mine.pos.set(0, 0, 6); mine.path = []; pl.teleport(0, 4.4); if (!pl.enterCar(mine)) return no(`${pl.mode}, does not get in`); G.step(1.5, DT);
    for (const x of [8.3, 6.32, 3.26]) {
      let c = null; for (let i = 0; i < 8 && !c; i++) { c = cars.spawn({ problems: ['tire'] }, true); if (!c) G.step(0.5, DT); } if (!c) return no(`no car for ${x}`); cars.leaveLane(c); c.pos.set(x, 0, L.exitLaneZ); c.yaw = Math.PI / 2; c.path = []; c.mode = fixed ? 'held' : 'toPickup'; if (!fixed) c.setPath([{ ...L.pickupStop }], { restYaw: Math.PI / 2 }); if (fixed) c.askRoom = null; c.updateCapsule();
    }
    mine.pos.set(7.85, 0, 3.65); pl.drive.dSpeed = 0; mine.updateCapsule(); return mine;
  };
  for (const fixed of [true, false]) {
    const say = fixed ? 'shut in by cars that cannot move' : 'shut in by cars with somebody at the wheel', best = [];
    for (let k = 0; k < 4; k++) {      // straight on with the thumb, whatever the direction: it gets somewhere
      const car = build(fixed), a = k * Math.PI / 2 + 0.6; if (!car) { best.push(-1); continue; }
      const x = car.pos.x, z = car.pos.z; let far = 0; G.step(3, DT, () => { G.stick.x = Math.sin(a); G.stick.z = Math.cos(a); G.stick.mag = 1; far = Math.max(far, Math.hypot(car.pos.x - x, car.pos.z - z)); });
      best.push(far); G.stick.mag = 0; if (pl.car) { pl.stepOut('L'); G.step(1, DT); } for (const c of cars.list.slice()) if (c.mode !== 'lift') cars.remove(c);
    }
    t.ok(`${say}: 3 s of the thumb lead out`, best.filter((d) => d > 1).length >= 2 && best.every((d) => d >= 0), best.map((d) => d.toFixed(1) + ' m').join(', ') + (fixed ? `, squeezed ${pl.wayOut?.counts.squeezed}` : ''));
  }
}

/** The last lift is a car's length from the pick-up stop: whoever backs off it waits until its place is free, and does not stand in the car there. */
export async function backOff(t) {
  own(15); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), list = G.ctx.facilities.garage.cars.list, over = {}; let frames = 0, deep = 0, at = '';
  G.step(420, DT, () => { frames++; const c = list.filter((o) => ['reversing', 'toPickup', 'waitOwner', 'washWait', 'exiting'].includes(o.mode));
    for (let i = 0; i < c.length; i++) for (let k = i + 1; k < c.length; k++) { const p = c[i].capsule, q = c[k].capsule; let d = 9; for (const s of [0, 0.25, 0.5, 0.75, 1]) d = Math.min(d, toCap(p.ax + (p.bx - p.ax) * s, p.az + (p.bz - p.az) * s, q), toCap(q.ax + (q.bx - q.ax) * s, q.az + (q.bz - q.az) * s, p)); const m = p.r + q.r - d; if (m > 0.12) { const n = [c[i].mode, c[k].mode].sort().join(' + '); over[n] = (over[n] || 0) + 1; if (m > deep) { deep = m; at = `${n} at ${c[i].pos.x.toFixed(1)}, ${c[i].pos.z.toFixed(1)}`; } } } });
  const sum = Object.values(over).reduce((a, b) => a + b, 0);
  t.ok('cars that leave: none stands in another', sum < frames * 0.002, `${sum} of ${frames} frames, deepest ${deep.toFixed(2)} m ${at} ${JSON.stringify(over)}`);
}

/** A finished car rolls up in the exit lane right through the player's car, which stands or pushes at the edge of the lot: it is never thrown out at the side (on 31824c3 this check shows 0.90 m in one frame). */
export async function notThrown(t) {
  own(17); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), cars = G.ctx.cars, pl = G.ctx.player, L = G.ctx.facilities.garage.L; let far = 0, at = '', n = 0;
  G.step(20, DT); cars.paused = true;
  for (let k = 0; k < 40; k++) {
    for (const c of cars.list.slice()) if (c.mode !== 'lift' && c !== pl.car) cars.remove(c); if (!pl.car) { let mine = null; for (let i = 0; i < 8 && !mine; i++) { mine = cars.spawn({ problems: ['tire'] }, true); if (!mine) G.step(1, DT); } mine.pos.set(0, 0, 6); mine.path = []; pl.teleport(0, 4.4); G.stick.mag = 0; pl.enterCar(mine); G.step(1.5, DT); }
    let c = null; for (let i = 0; i < 8 && !c; i++) { c = cars.spawn({ problems: ['tire'] }, true); if (!c) G.step(1, DT); } if (!c || pl.mode !== 'driving') continue; cars.leaveLane(c); c.pos.set(2 + Math.random() * 2, 0, L.exitLaneZ); c.yaw = Math.PI / 2; c.mode = 'toPickup'; c.setPath([{ ...L.pickupStop }], { restYaw: Math.PI / 2 }); c.updateCapsule();
    const car = pl.car, a = (k % 4) * Math.PI / 2; car.pos.set(6.4 + Math.random() * 1.45, 0, L.exitLaneZ + (Math.random() - 0.5) * 2.4); car.yaw = pl.drive.vYaw = Math.random() * 6.283; pl.drive.dSpeed = 0; car.updateCapsule(); n++;
    // (nobody brakes: as if it had been let through, the worst there is)
    G.step(2 * DT, DT); let x = car.pos.x, z = car.pos.z; G.step(3, DT, () => { c.throughT = c.ghostT = 1; c.ghostBy = 'all'; c.creep = false; G.stick.x = Math.sin(a); G.stick.z = Math.cos(a); G.stick.mag = k % 8 < 4 ? 1 : 0; if (pl.car !== car || car.mode !== 'driven') return true; const d = Math.hypot(car.pos.x - x, car.pos.z - z); if (d > far) { far = d; at = `(${x.toFixed(2)}, ${z.toFixed(2)}) -> (${car.pos.x.toFixed(2)}, ${car.pos.z.toFixed(2)}), the other one at ${c.pos.x.toFixed(2)}`; } x = car.pos.x; z = car.pos.z; return false; });
  }
  t.ok('a car drives through the player at the edge of the lot, 40 times: nobody is thrown', n >= 36 && far < 0.4, `${n} times, ${far.toFixed(2)} m in one frame at most ${at}`);      // (0.4: at the wheel 12 m/s)
}

/** The phone is put down at the wheel, anywhere on the lot: the garage goes on round the car. */
export async function leftAtTheWheel(t) {
  own(16); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), fac = G.ctx.facilities.garage, cars = fac.cars, pl = G.ctx.player, bad = [], n = []; G.step(40, DT); let far = 0, where = '';
  for (const [x, z] of [[2.6, 3.3], [-3, 3], [5.6, 3.4], [0, 4.4], [4.2, 5], [-6.3, 2.6], [7.4, 3.4], [1, 6]]) {
    let car = null; G.stick.mag = 0; G.step(90, DT, () => { car = cars.lane.find((c) => cars.isWaiting(c)); return !!car && pl.onFoot && fac.bays.freeCount() > 0; }); if (!car || !pl.enterCar(car)) { bad.push(`no car for ${x}, ${z}`); continue; } G.step(1.2, DT);
    const b = body(G); let k = 0; for (; k < 200 && (inCar(G, b, x, z) > 0 || pl.mode !== 'driving'); k++) G.step(0.2, DT); car.pos.x = x; car.pos.z = z; car.yaw = pl.drive.vYaw = Math.random() * 6.283; car.updateCapsule();
    const f = flow(G); G.step(100, DT, (dt) => { f(dt); }); f.off(); const off = Math.hypot(car.pos.x - x, car.pos.z - z); n.push(f.cars); if (off > far) { far = off; where = `${x}, ${z} -> ${car.pos.x.toFixed(1)}, ${car.pos.z.toFixed(1)}`; } if (process.env.WHY) console.log(`${x}, ${z} -> ${car.pos.x.toFixed(1)}, ${car.pos.z.toFixed(1)}: ${f.cars} cars, dry ${f.dry.toFixed(0)}`); if (f.dry > 60) bad.push(`at ${x}, ${z}: ${f.dry.toFixed(0)} s without a car, ${f.at}`);
    if (pl.car) { pl.stepOut('L'); G.step(1.5, DT); cars.remove(car); pl.teleport(0, -6.5); }      // (away from the lane: there he would get into the next one)
  }
  t.ok('eight places, 100 s each: something is finished every minute', !bad.length, `${n.join(', ')} cars; ${bad.slice(0, 2).join(' | ')}`); t.ok('... and nobody pushes the car across the lot', far < 2.5, `${far.toFixed(1)} m at most, ${where}`);
}

/** Somebody of the crew brings a car home that the player left standing in town: over the exit lane in one go, into nobody. */
export async function fetchedHome(t) {
  own(18); const { SPECIALS } = await src('config.js'); SPECIALS.first = 4; SPECIALS.every = [4, 9]; SPECIALS.lot = 2; SPECIALS.order = ['drive']; const G = await bootGame(await stageSave('late'), { env: true }), bot = createBot(G, { specials: true, work: true }), f = flow(G);
  Object.assign(bot.opts, { specials: true, work: false, drive: false, drv: 'stop' }); let n = 0, on = 0, long = 0, lot = 0, m = 0, secs = 0, at = '';
  G.step(1500, DT, (dt) => {
    bot.step(dt); f(dt); const pl = G.ctx.player, c = G.ctx.specials.current?.car; if (!c && pl.onFoot && (Math.abs(pl.pos.x) > 9 || pl.pos.z < -11.2)) pl.teleport(0, 2.4); if (!c || c.mode !== 'valet') { if (on) { n++; on = lot = 0; } return n >= 5; }
    on += dt; if (c.pos.z < 10.4 && Math.abs(c.pos.x) < 11) lot += dt; long = Math.max(long, lot); let d = 0; for (const k of G.ctx.capsules) if (k.owner !== c) for (const s of [0, 0.5, 1]) d = Math.max(d, c.capsule.r + k.r - toCap(c.capsule.ax + (c.capsule.bx - c.capsule.ax) * s, c.capsule.az + (c.capsule.bz - c.capsule.az) * s, k)); if (d > 0.2) { secs += dt; if (d > m) { m = d; at = `(${c.pos.x.toFixed(1)}, ${c.pos.z.toFixed(1)})`; } }
  });
  t.ok('five cars left in town are brought home', n >= 5, `${n}`); t.ok('... into nobody', secs < 0.3, `${secs.toFixed(1)} s, ${m.toFixed(2)} m ${at}`); t.ok('... and none waits long for its way over the exit lane', long < 45, `${long.toFixed(0)} s on the lot`); t.ok('the garage goes on', f.dry < 60, `${f.dry.toFixed(0)} s`);
}

/** Whoever stands in the player's way backs up (room.js, MakeRoom), and nobody gets into anybody meanwhile: nose to nose on the free strip of the lot (customer's car against the valet), and in the street (truck against a town car). */
export async function makesRoom(t) {
  own(19); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late'), { env: true }), cars = G.ctx.cars, pl = G.ctx.player; G.step(30, DT); const say = [];
  const push = (b, x, z, other, must = 1) => { const from = { x: b.o.pos.x, z: b.o.pos.z }, was = { x: other.pos.x, z: other.pos.z }; let far = 0, T = 0, deep = 0, back = 0, by = 0; G.step(9, DT, (dt) => { T += dt; G.stick.x = x; G.stick.z = z; G.stick.mag = 1; far = Math.max(far, (b.o.pos.x - from.x) * x + (b.o.pos.z - from.z) * z); deep = Math.max(deep, inCar(G, b, b.o.pos.x, b.o.pos.z)); back = Math.max(back, (other.pos.x - was.x) * x + (other.pos.z - was.z) * z); if (far > 2 && !by) by = T; return far > 2.4; }); G.stick.mag = 0; say.push(`${far.toFixed(1)} m in ${by.toFixed(1)} s, the other one ${back.toFixed(1)} m back, ${deep.toFixed(2)} m deep`); return far > 2 && back > must - 1e-9 && deep < 0.35 && !pl.wayOut.soft; };
  let good = 0; for (let k = 0; k < 4; k++) {
    cars.paused = true; for (const c of cars.list.slice()) if (c.mode !== 'lift' && c !== pl.car) cars.remove(c); const two = []; for (let i = 0; i < 12 && two.length < 2; i++) { const c = cars.spawn({ problems: ['tire'] }, true); if (c) two.push(c); G.step(0.7, DT); } if (two.length < 2) { say.push('no cars'); continue; }
    const [mine, v] = two; for (const c of two) { cars.leaveLane(c); c.path = []; } mine.pos.set(1.5 - k * 0.7, 0, 5); pl.teleport(1.5 - k * 0.7, 3.6); pl.enterCar(mine); G.step(1.4, DT); mine.yaw = pl.drive.vYaw = -Math.PI / 2; v.pos.set(mine.pos.x - 3.1, 0, 5); v.yaw = Math.PI / 2; v.mode = 'valet'; v.wentOver = true; v.onArrive = null; v.setPath([{ x: 7.6, z: 5 }], { restYaw: Math.PI / 2 }); v.updateCapsule(); mine.updateCapsule(); G.step(0.5, DT);
    if (push(body(G), -1, 0, v)) good++; pl.stepOut('L'); G.step(1, DT);
  }
  t.ok('nose to nose on the lot, four times: the valet backs up and the player gets on', good === 4, `${good} of 4: ${say.join(' | ')}`); say.length = 0;
  cars.paused = false; G.game.drive('tow'); G.step(3, DT); const V = pl.vehicle; good = 0; let n = 0; for (let k = 0; k < 160 && n < 4 && V; k++) {
    const c = G.ctx.traffic.cars.find((q) => q.street && !q.stopped && q.speed > 2 && Math.abs(q.pos.z - 13) < 2 && Math.sin(q.yaw) > 0.95 && q.pos.x > -36 && q.pos.x < 24 && q.half < 1.8 && !G.ctx.capsules.some((o) => o.owner !== q && o.owner !== V && Math.abs((o.ax + o.bx) / 2 - q.pos.x - 1) < 8.5 && Math.abs((o.az + o.bz) / 2 - q.pos.z) < 1.2)); if (!c) { V.pos.set(-20.5, 0, -6); V.syncTransform(); G.engine.camTarget.set(0, 0, 12); G.step(0.7, DT); continue; }
    n++; V.pos.set(c.pos.x + c.half + 5, 0, c.pos.z); V.yaw = pl.drive.vYaw = -Math.PI / 2; pl.drive.dSpeed = 0; V.syncTransform(); G.engine.camTarget.set(V.pos.x, 0, V.pos.z); G.step(1.5, DT); V.pos.set(c.pos.x + c.half + V.shape.front + 0.25, 0, c.pos.z); V.yaw = pl.drive.vYaw = -Math.PI / 2; V.syncTransform(); if (push(body(G), -1, 0, c, -9)) good++;
  }
  t.ok('nose to nose with a town car in the street: the truck gets on, past it or because it backs up, and into nobody', n >= 3 && good >= n - 1, `${good} of ${n}: ${say.join(' | ')}`);
}

/** 25 minutes of the late garage with a player who works and drives: something is finished all the time, and whoever drives gets on. */
const late = (k) => async (t) => {
  own(20261224 + k); const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; const G = await bootGame(await stageSave('late')), bot = createBot(G, { work: true, turn: 0.7 }), f = flow(G); G.ctx.player.teleport(0, 2.4);
  G.step(1500, DT, (dt) => { bot.step(dt); f(dt); return f.dry > 75; }); f.ok(t, 'late garage, 25 minutes');
  t.ok('nobody drives into the car at the player\'s wheel, and it goes through nobody', f.inside < 1, `${f.inside.toFixed(1)} s, ${f.deepest.toFixed(2)} m ${f.whom}; made room ${JSON.stringify(G.ctx.player.makeRoom?.counts)}`);
  const n = G.ctx.player.wayOut.counts; t.ok('nearly never between two that could not make room', n.squeezed <= 2, JSON.stringify(n));
};
export const flowLate1 = late(0), flowLate2 = late(3), flowLate3 = late(6), flowLate4 = late(9);
