// Passing the tow truck (TOWN.md 4.10, briefs/pass-the-truck.md): the player tows a car through full traffic, with customers of all three halls on their way. Nobody
// drives into the truck or the car on its hook (real shapes), nobody drives through anybody in the picture, nobody waits long behind a truck that leaves the other lane open.
import { boot, deep, watchStreets } from './town-life.mjs';

const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 5).join(' | ')}`;
/** Hooks a car at once: a call, the truck set down in front of it. */
export async function hookNow(G, spot = 'h1') {
  G.stick.x = G.stick.z = G.stick.mag = 0;
  while (!G.game.rescue) await new Promise((r) => { setTimeout(r, 60); });
  const T = G.ctx.vehicles.get('tow'), pl = G.ctx.player, R = G.ctx.rescue; G.game.rescue(spot); G.step(0.5); G.game.drive('tow'); G.step(3); const call = R.calls[0]; if (!call || pl.vehicle !== T) return null;
  const P = R.hookPose?.(call), s = call.spot, f = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
  for (const back of [3.6, 3.9, 4.2, 4.6, 5]) { if (call.state !== 'waiting' && call.state !== 'arriving') break; T.pos.set(P?.x ?? s.x + f.x * back, 0, P?.z ?? s.z + f.z * back); T.yaw = pl.drive.vYaw = s.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; G.step(1.2); }
  G.step(25, 1 / 30, () => { G.stick.mag = 0; return call.state === 'towing'; }); return call.state === 'towing' ? { call, T } : null;
}
/** Steers along points like a thumb: towards a place a few metres on. */
export function steerer(G, pts, mid = null) {
  let i = 0, begun = false; const over = (p, ux, uz) => { let k = 0; for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) { if (c.gone || Math.abs(c.speed || 0) > 1.5) continue; const x = c.pos.x - p.x, z = c.pos.z - p.z, on = x * ux + z * uz; if (on > -9 && on < 13 && Math.abs(x * uz - z * ux) < 1.6 && Math.abs(Math.cos(c.yaw - Math.atan2(ux, uz))) > 0.9) k = 1; } return k; }; let side = 0, held = 0;
  return (mag) => { const V = G.ctx.player.vehicle; if (!V) return false; const p = V.pos; if (!begun) { begun = true; i = pts.findIndex((q) => q[0] > p.x + 6 && Math.abs(q[1] - p.z) < 5); if (i < 0) i = 0; } while (i < pts.length && Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z) < 2.6) i++; if (i >= pts.length) i = 0; const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, on = Math.max(0, Math.min(l, (p.x - a[0]) * ux + (p.z - a[1]) * uz + 4.5)), go = mid && l > 20 && on > 8 && on < l - 9 ? (over(p, ux, uz) ? 1.2 : Math.max(0, side - 0.03)) : 0, m = mid && Math.abs(ux) > 0.5 ? [0, (a[1] < 0 ? -22 : 13.6) - a[1]] : [(a[0] < 0 ? -48 : 48) - a[0], 0], dx = a[0] + ux * on - p.x + (go > 0 ? m[0] * 2 : 0), dz = a[1] + uz * on - p.z + (go > 0 ? m[1] * 2 : 0), d = Math.hypot(dx, dz) || 1; side = go; const cross = dx * uz - dz * ux; if (mid && l > 5 && Math.abs(cross) > 0.25 && held < 300) { const s = Math.sign(cross); for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) { if (c.gone || c.mode === 'lift') continue; const x = c.pos.x - p.x, z = c.pos.z - p.z, on2 = x * ux + z * uz, la = (x * uz - z * ux) * s; if (on2 > -17 && on2 < 4 && la > 0.9 && la < 2.9) { G.stick.x = ux; G.stick.z = uz; G.stick.mag = Math.min(mag, on > l - 7 ? 0 : 0.15); held++; return true; } } }
    held = Math.max(0, held - 0.5); G.stick.x = dx / d; G.stick.z = dz / d; G.stick.mag = mag; return true; };
}
/** Watches everybody who comes near the truck. */
export function watchTruck(G, T, towOf) {
  const road = (x, z) => Object.values(G.C.TOWN.roads).some((r) => Math.abs((r.axis === 'x' ? z - r.z : x - r.x)) < 1.6);
  const bad = { hit: [], ghost: [], wait: [] }, w = new Map(), r = { passed: 0, longest: 0, swiped: 0 }; let last = 0;
  return {
    bad, r,
    look(dt, open) {
      const tow = towOf(), bodies = [T.capsule, ...(tow ? [tow.capsule] : [])];
      for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) {
        if (c.gone || c.mode === 'gone' || c.mode === 'lift' || c.mode === 'snap' || !c.capsule) continue; const d = Math.hypot(c.pos.x - T.pos.x, c.pos.z - T.pos.z); if (d > 26) { w.delete(c); continue; }
        const name = `${c.kind || c.mode || 'visitor'}${c.fac ? ' ' + c.fac.id : ''}`; let q = w.get(c); if (!q) w.set(c, q = { t: 0, side: 0 });
        if (q.swiped > 0 && bodies.every((b) => deep(c.capsule, b) < 0.02)) q.swiped = -9;
        for (const b of bodies) {
          const h = deep(c.capsule, b); if (h <= 0.2 || Math.abs(c.pos.x) > 62) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), vx = b.vx ?? T.vx, vz = b.vz ?? T.vz, x = (b.ax + b.bx) / 2 - c.pos.x, z = (b.az + b.bz) / 2 - c.pos.z;
          // the truck swerves into somebody beside or before it: that is the player's doing (a scrape, the tow truck is pushed off again); everything else is theirs
          if (Math.abs(vx * k - vz * s) > 0.2 || x * s + z * k < 0 || q.swiped > 0) { q.swiped = G.time; if (h > r.swiped) { r.swiped = h; r.who = `${name} ${c.speed.toFixed(1)} m/s at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(1)}, truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} ${T.speed.toFixed(1)} m/s, body ${((b.ax + b.bx) / 2).toFixed(1)},${((b.az + b.bz) / 2).toFixed(1)} t ${G.time.toFixed(1)}`; } continue; }
          bad.hit.push(`${h.toFixed(2)} ${name} ${c.speed.toFixed(1)} m/s at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}, truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} ${T.speed.toFixed(1)} m/s t ${G.time.toFixed(0)}`);
        }
        // drives through somebody
        if ((c.ghostT > 0 || c.throughT > 0) && G.ctx.near(c.pos, 0) && (road(c.pos.x, c.pos.z) || c.throughT > 0)) for (const o of G.ctx.capsules) if (o.owner !== c && deep(c.capsule, o) > 0.2) { bad.ghost.push(`${name} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} through ${o.owner?.mode || o.owner?.kind} ${deep(c.capsule, o).toFixed(2)} t ${G.time.toFixed(0)}`); break; }
        // stands behind the truck, on a street, though the other lane is open
        const held = (c.by?.driver !== undefined || c.bodyT > 0) && (c.speed || 0) < 0.4 && !c.yields && d < 15 && road(c.pos.x, c.pos.z); const r0 = held && open && Object.values(G.C.TOWN.roads).find((k) => Math.abs(k.axis === 'x' ? c.pos.z - k.z : c.pos.x - k.x) < 1.6), busy = r0 && [...G.ctx.traffic.cars, ...G.ctx.allCars].some((o) => { if (o === c || o.gone || o.mode === 'gone') return false; const x = r0.axis === 'x', u = ((x ? o.pos.x : o.pos.z) - (x ? c.pos.x : c.pos.z)) * r0.dir, l = Math.abs((x ? o.pos.z : o.pos.x) - (x ? c.pos.z : c.pos.x)); return l > 1 && l < 3 && u > -16 && u < 13; }); if (!held || !open) q.t = 0; else if (!busy) q.t += dt; r.longest = Math.max(r.longest, q.t); if (q.t > 4 && !q.told) { q.told = true; bad.wait.push(`${name} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}, truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} t ${G.time.toFixed(0)}`); }
        const f = Math.sin(T.yaw), k = Math.cos(T.yaw), on = (c.pos.x - T.pos.x) * f + (c.pos.z - T.pos.z) * k, lat = Math.abs((c.pos.x - T.pos.x) * k - (c.pos.z - T.pos.z) * f); if (lat < 3.5 && Math.cos(c.yaw - T.yaw) > 0.7) { if (on < -4) q.side = -1; else if (on > 4) { if (q.side < 0) r.passed++; q.side = 1; } }
      }
      if (process.env.WHY && G.time - last > 1) for (const k in bad) if (bad[k].length > (r['w' + k] || 0) && (r['n' + k] = (r['n' + k] || 0) + 1) < 5) { r['w' + k] = bad[k].length + 25; last = G.time; console.log(`${k}: ${bad[k][bad[k].length - 1]}`); const m = bad[k][bad[k].length - 1].match(/at (-?[\d.]+),(-?[\d.]+)/); for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) if (Math.hypot(c.pos.x - m[1], c.pos.z - m[2]) < 14 && c.mode !== 'lift') console.log(`   ${c.id} ${c.kind || c.mode || 'visitor'} ${c.fac?.id || ''} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(2)} v ${c.speed.toFixed(1)} block ${c.blockT.toFixed(1)} body ${(c.bodyT || 0).toFixed(1)} by ${c.by?.kind || c.by?.id || c.blockedBy?.id} out ${c.keeper?.out ?? c.lane0} sees ${c.keeper?.sees} g ${c.keeper?.g?.hit ? [c.keeper.g.from, c.keeper.g.to, c.keeper.g.v].map((n) => n.toFixed(1)) : ''}`); console.log(`   truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} yaw ${T.yaw.toFixed(2)} v ${T.speed.toFixed(1)}`, tow ? `tow ${tow.pos.x.toFixed(1)},${tow.pos.z.toFixed(1)}` : ''); }
    },
    judge(t, name) {
      t.ok(`${name}: nobody drives into the truck or the car on its hook`, !bad.hit.length, `${some(bad.hit)}; the truck itself scraped somebody by at most ${r.swiped.toFixed(2)} m`); t.ok(`${name}: ... and it only scrapes whom it cuts off`, r.swiped < 0.85, `${r.swiped.toFixed(2)} ${r.who}`); t.ok(`${name}: nobody drives through anybody in the picture`, !bad.ghost.length, some(bad.ghost)); t.ok(`${name}: nobody waits longer than 4 s behind it while the other lane is open`, !bad.wait.length, `longest ${r.longest.toFixed(1)} s, ${r.passed} passed it; ${some(bad.wait)}`);
    },
  };
}
/** Round the block; the outer lane is left before every corner: only the inner one turns, as painted. */
const on = (G, p) => Object.values(G.C.TOWN.roads).find((r) => { const v = r.axis === 'x' ? p.z - r.z : p.x - r.x; return Math.abs(v) > 0.7 && Math.abs(v) < 1.25; }), inLane = (G, a, b) => { const r = on(G, a), end = r && (r.axis === 'x' ? Math.abs(Math.abs(a.x) - 48) < 13 : a.z > -1 || a.z < -9); return !!r && !end && !!b && on(G, b) === r; };
export const RING = (G, k) => {
  const R = G.C.TOWN.roads, h = R.harbor.lanes, m = R.main.lanes, e = R.east.lanes[0], w = R.west.lanes[0]; if (!k) return [[w, h[0]], [e, h[0]], [e, m[0]], [w, m[0]]];
  return [[w, h[0]], [w + 6, h[0]], [w + 15, h[1]], [e - 17, h[1]], [e - 8, h[0]], [e, h[0]], [e, m[0]], [e - 6, m[0]], [e - 15, m[1]], [w + 17, m[1]], [w + 8, m[0]], [w, m[0]]];
};
/** Round the block with a car on the hook. plan(t) -> stick 0..1; lane 0 = the inner one, 1 = the outer one. */
async function tour(t, name, seconds, lane, plan, { least = 0 } = {}) {
  const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }), hk = await hookNow(G); if (!hk) { t.ok(`${name}: a car on the hook`, false, `${G.ctx.rescue.calls[0]?.state} ${G.ctx.player.mode}`); return; }
  const { call, T } = hk, go = steerer(G, RING(G, lane), true), w = watchTruck(G, T, () => call.tow), s = watchStreets(G); G.C.TRAFFIC.tow = 9; let still = 0;
  for (const c of G.ctx.traffic.cars) c.moved = true;
  G.step(seconds, 1 / 30, (dt) => { const m = plan(G.time); go(m); const r = G.C.TOWN.roads, z = T.pos.z, x = T.pos.x, lat = z > 11.7 ? z - 13.6 : z < -20.1 ? z + 22 : Math.abs(x) - 48; still = Math.abs(lat) > 0.75 ? still + dt : 0; G.engine.camTarget.set(T.pos.x, 0, T.pos.z); w.look(dt, still > 1 && inLane(G, T.pos, call.tow?.pos)); s.look(dt); void r; return false; });
  w.judge(t, name); t.ok(`${name}: they do pass it`, w.r.passed >= least, `${w.r.passed}`); s.bad.car = s.bad.car.filter((l) => !/ driven at/.test(l)); s.judge(t, name, { zebra: false });      // (the truck: judged above) t.ok(`${name}: the car is still on the hook`, call.state === 'towing', call.state);
}
const stops = (t) => (t % 16 < 9 ? 0.85 : 0);
export const passFull = (t) => tour(t, 'full speed, outer lane', 150, 1, () => 1);
export const passHalf = (t) => tour(t, 'half speed, inner lane', 150, 0, () => 0.45);
export const passStops = (t) => tour(t, 'with stops, outer lane', 200, 1, stops, { least: 2 });
export const passStops2 = (t) => tour(t, 'with stops, inner lane', 200, 0, stops, { least: 2 });
export const passSlow = (t) => tour(t, 'at a crawl, outer lane', 200, 1, () => 0.2, { least: 3 });

const near = (o, T, d) => Math.hypot(o.pos.x - T.pos.x, o.pos.z - T.pos.z) < d;
/** The truck across both lanes for 20 s, on Harbour Street and on Main Street: a calm queue behind it, one honk at most each, gone soon after it moves. */
export async function passAcross(t) {
  for (const [name, x, z, yaw, dir] of [['Harbour Street', -22, 13.6, 0, 1], ['Main Street', 8, -22, Math.PI, -1]]) {
    const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }), hk = await hookNow(G); if (!hk) { t.ok(`${name}: hook`, false); continue; } const { call, T } = hk, pl = G.ctx.player; G.C.TRAFFIC.tow = 9; G.C.TRAFFIC.spawnEvery = 3;
    const cam = () => G.engine.camTarget.set(T.pos.x, 0, T.pos.z), put = (px, pz, y) => { T.pos.set(px, 0, pz); T.yaw = pl.drive.vYaw = y; pl.drive.dSpeed = 0; T.vx = T.vz = 0; call.tow.place(px - Math.sin(y) * 3.9, pz - Math.cos(y) * 3.9, y); };
    for (const c of G.ctx.traffic.cars.slice()) c.leave(); put(x, z > 0 ? 8.5 : -17.5, yaw + (z > 0 ? 0 : 0)); cam(); G.stick.mag = 0; G.step(12, 1 / 30, cam); for (const c of [...G.ctx.traffic.cars]) if (near(c, { pos: { x, z } }, 13)) c.leave(); for (const c of G.ctx.allCars.slice()) if (Math.abs(c.pos.x - x) < 9 && Math.abs(c.pos.z - z) < 2.5) c.sys.remove(c);
    const w = watchTruck(G, T, () => call.tow); let honks = 0; const sfx = G.ctx.sfxAt; G.ctx.sfxAt = (n, ...a) => { if (n === 'honk' && Math.abs(a[0].z - z) < 2.5) honks++; return sfx.call(G.ctx, n, ...a); };
    put(x, z, z > 0 ? 0 : Math.PI); for (let i = 0; i < 1; i++) G.step(20, 1 / 30, (dt) => { G.stick.mag = 0; cam(); w.look(dt, false); return false; });
    const behind = () => [...G.ctx.traffic.cars, ...G.ctx.allCars].filter((c) => !c.gone && c.mode !== 'lift' && Math.abs(c.pos.z - z) < 1.7 && (T.pos.x - c.pos.x) * dir > 0 && (x - c.pos.x) * dir < 30 && (x - c.pos.x) * dir > 0), q = behind(), first = Math.min(...q.map((c) => Math.abs(c.pos.x - x)));
    t.ok(`${name}, across both lanes: they queue behind it with room, nobody through it`, !w.bad.hit.length && !w.bad.ghost.length && q.length >= 2 && first > 3.4, `${q.length} wait, the first ${first.toFixed(1)} m away, ${some(w.bad.hit)} ${some(w.bad.ghost)}`); t.ok(`${name}: hardly any honking`, honks <= q.length + 1, `${honks} in 20 s`);
    // off it goes, along the inner lane
    const lane = (z > 0 ? G.C.TOWN.roads.harbor : G.C.TOWN.roads.main).lanes[0]; let calm = -1; G.step(16, 1 / 30, (dt) => { const p = T.pos; G.stick.x = dir; G.stick.z = Math.max(-1, Math.min(1, (lane - p.z) * 0.6)); G.stick.mag = 1; cam(); w.look(dt, false); if (calm < 0 && q.every((c) => c.gone || c.mode === 'gone' || c.speed > 1.5 || (c.pos.x - x) * dir > 3)) calm = G.time; return false; });
    t.ok(`${name}: the queue moves within 6 s after it has gone`, calm > 0, 'never'); w.judge(t, `${name}, off again`);
  }
}
/** Hooking up at every place there is, in full traffic: nobody drives into truck or wreck, nobody between the two, nobody waits for ever. */
const hooks = (spots) => async (t) => {
  for (const spot of spots) {
    const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }); G.C.TRAFFIC.tow = 9; G.C.TRAFFIC.spawnEvery = 3; const s0 = G.C.RESCUE.spots.find((q) => q.id === spot), hk = await hookNow(G, spot); if (!hk) { t.ok(`${spot}: hooked`, false, JSON.stringify(G.ctx.rescue.calls[0]?.state)); continue; }
    // the same again with everybody watching: unhooked is not a state one can go back to, so the watch begins with the car on the hook, off the kerb and away
    const { call, T } = hk, w = watchTruck(G, T, () => call.tow), r = Object.values(G.C.TOWN.roads).find((q) => Math.abs((q.axis === 'x' ? s0.z - q.z : s0.x - q.x)) < 3), x = r.axis === 'x'; G.engine.camTarget.set(T.pos.x, 0, T.pos.z);
    G.step(14, 1 / 30, (dt) => { G.stick.mag = 0; w.look(dt, false); return false; }); G.step(8, 1 / 30, (dt) => { const v = x ? T.pos.z : T.pos.x, d = Math.max(-0.5, Math.min(0.5, (r.lanes[1] - v) * 0.5)); G.stick.x = x ? r.dir : d; G.stick.z = x ? d : r.dir; G.stick.mag = 0.8; G.engine.camTarget.set(T.pos.x, 0, T.pos.z); w.look(dt, false); return false; });
    t.ok(`${spot}: nobody drives into the truck or the car, standing at the kerb and pulling out`, !w.bad.hit.some((l) => parseFloat(l) > 0.25) && !w.bad.ghost.length && w.r.swiped < 0.6, `${some(w.bad.hit)} ${some(w.bad.ghost)} ${w.r.swiped.toFixed(2)} ${w.r.who || ''}, ${w.r.passed} passed`);
  }
};
export const passHook = hooks(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
export const passHook2 = hooks(['h7', 'm1', 'm2', 'm3', 'm4']);
/** The gentle hand: beside its lane the truck drifts into it, never faster than half a metre a second; whoever steers feels nothing. */
export async function passLane(t) {
  const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }), T = G.ctx.vehicles.get('tow'), pl = G.ctx.player; G.C.TRAFFIC.max = 0; if (G.ctx.rescue) G.ctx.rescue.paused = true; G.step(1); G.game.drive('tow'); G.step(3); for (const c of G.ctx.traffic.cars.slice()) c.leave();
  const run = (x, z, yaw, sx, sz, secs) => { for (const c of G.ctx.allCars.slice()) if (Math.abs(c.pos.z - 13.6) < 2.2) G.ctx.cars.remove?.(c); T.pos.set(x, 0, z); T.yaw = pl.drive.vYaw = yaw; pl.drive.dSpeed = 6; T.laneK = 0; let fast = 0, was = T.pos.z, at = -1; const t0 = G.time; G.step(secs, 1 / 30, (dt) => { G.stick.x = sx; G.stick.z = sz; G.stick.mag = 1; fast = Math.max(fast, Math.abs(T.pos.z - was) / dt); was = T.pos.z; if (at < 0 && Math.min(...G.C.TOWN.roads.harbor.lanes.map((l) => Math.abs(l - T.pos.z))) < 0.15) at = G.time - t0; return false; }); return { z: T.pos.z, x: T.pos.x, fast, at }; };
  const E = Math.PI / 2, mid = run(-36, 13.5, E, 1, 0, 4), slant = run(-36, 13.1, E, 1, 0.05, 6), opts = T.opts, a = run(-36, 12.2, E, 0.8, 0.6, 0.8); opts.keepsLane = false; const b = run(-36, 12.2, E, 0.8, 0.6, 0.8); opts.keepsLane = true;
  t.ok('from the middle of the street into a lane, slowly', mid.at > 0 && mid.at < 3.6 && mid.fast < 0.55, `${mid.at.toFixed(1)} s, at most ${mid.fast.toFixed(2)} m/s sideways, ends at z ${mid.z.toFixed(2)}`);
  t.ok('a thumb that is a few degrees off does not matter', Math.min(Math.abs(slant.z - 12.62), Math.abs(slant.z - 14.58)) < 0.6, slant.z.toFixed(2)); t.ok('whoever steers steers alone', Math.hypot(a.x - b.x, a.z - b.z) < 0.15, `${Math.hypot(a.x - b.x, a.z - b.z).toFixed(3)} m apart`);
}
/** The hired tow driver and the yard's truck in full traffic: calls come and are answered, nobody drives into anybody. */
export async function passDriver(t) {
  const G = await boot('late', (s) => { s.town.props.tow = 3; }); while (!G.game.rescue) await new Promise((r) => { setTimeout(r, 60); }); const T = G.ctx.vehicles.get('tow'), w = watchTruck(G, T, () => G.ctx.rescue.calls[0]?.tow); let done = 0; G.events.on('rescue:delivered', () => done++); G.ctx.player.teleport(9, 9.8); G.game.rescue('h2'); const S = watchStreets(G); let next = 170;
  G.step(330, 1 / 30, (dt) => { G.stick.mag = 0; if ((next -= dt) < 0 && !G.ctx.rescue.calls.length) { next = 99; G.game.rescue('m2'); } G.engine.camTarget.set(T.mode === 'parked' ? 9 : T.pos.x, 0, T.mode === 'parked' ? 9.8 : T.pos.z); if (T.mode !== 'parked' && T.pos.z > 11 || T.pos.z < -16) w.look(dt, false); S.look(dt); return false; });
  t.ok('the tow driver brings the cars home through the traffic', done >= 1, `${done} brought, ${T.mode} ${T.pos.x.toFixed(0)},${T.pos.z.toFixed(0)}`); w.judge(t, 'the tow driver'); t.ok('nothing stuck', !S.bad.stuck.length, some(S.bad.stuck));
}
/** Cars a minute at the garage with the truck and a car on its hook going round the block all the time, and without it. */
export async function garageRate(plan, seconds = 780) {
  const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; delete s.town.props.gas; delete s.town.props.quickfit; }), hk = await hookNow(G); if (!hk) return { n: 0 }; G.C.TRAFFIC.tow = 9; const { T } = hk, go = steerer(G, RING(G, 1), true); let n = 0; G.events.on('car:repaired', () => n++); if (!plan) T.pos.set(-15, 0, -8);
  const ride = () => { if (plan) go(plan(G.time)); else G.stick.mag = 0; G.engine.camTarget.set(plan ? T.pos.x : 9, 0, plan ? T.pos.z : 9.8); return false; }; G.step(40, 1 / 30, ride); n = 0; const held = {}, was = new Map();
  G.step(seconds, 1 / 30, (dt) => { ride(); for (const c of G.ctx.facilities.garage.cars.list) if (c.speed < 0.3 && (c.mode === 'arriving' || c.mode === 'exiting' || c.mode === 'toPickup' || c.mode === 'reversing')) { const k = `${c.mode} ${Math.round(c.pos.x / 6) * 6} ${c.bodyT > 0 ? 'truck' : c.giveT > 0 ? 'gives way' : c.blockedBy ? 'behind ' + c.blockedBy.mode : 'traffic'}`; held[k] = (held[k] || 0) + dt; } return false; });
  void was; return { n: (n / seconds) * 60, held: Object.entries(held).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k}: ${v.toFixed(0)} s`).join(', ') };
}
export const PLANS = { full: () => 1, half: () => 0.45, stops };
export async function passRate(t) {
  const off = await garageRate(null), on = await garageRate(PLANS.half);
  t.ok('customers are not kept from the garage by the truck on tour', on.n > off.n * 0.97, `${off.n.toFixed(2)} cars a minute without, ${on.n.toFixed(2)} with it (${((on.n / off.n - 1) * 100).toFixed(1)} %)`);
}
/** The hired driver answers call after call at the places that once closed the street (h5, h6, h1, h7), the player far away: nobody stands longer than 45 s, the garage goes on. */
export async function passJams(t) {
  for (const [name, x, z, calls] of [['at Pump & Go', -52.6, 6.6, ['h5', 'h6', 'h1', 'h5']], ['at Quick-Fit', 52.6, 7.4, ['h7', 'h5', 'h2', 'h4']]]) {
    const G = await boot('late', (s) => { s.town.props.tow = 3; }); while (!G.game.rescue) await new Promise((r) => { setTimeout(r, 60); }); const T = G.ctx.vehicles.get('tow'), still = new Map(), bad = []; let n = 0, k = 0, done = 0; G.events.on('car:repaired', (e) => { if (e.facility === 'garage') n++; }); G.events.on('rescue:hooked', () => done++);
    G.ctx.player.teleport(x, z); G.engine.camTarget.set(x, 0, z); G.stick.mag = 0; G.step(8);
    G.step(420, 1 / 30, () => {
      if (!G.ctx.rescue.calls.length && T.mode === 'parked' && k < calls.length) G.game.rescue(calls[k++]);
      for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars, T]) { if (c.stopped || (c === T ? T.mode !== 'auto' : c.fac && c.mode !== 'arriving' && c.mode !== 'exiting')) { still.delete(c); continue; } const q = still.get(c); if (!q || Math.hypot(q.x - c.pos.x, q.z - c.pos.z) > 0.4) still.set(c, { x: c.pos.x, z: c.pos.z, t: G.time }); else if (G.time - q.t > 45 && !q.told) { q.told = true; bad.push(`${c === T ? 'tow truck' : c.kind || c.mode || 'visitor'} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} t ${G.time.toFixed(0)}`); } } return false;
    });
    t.ok(`${name}, call after call: nobody stands longer than 45 s`, !bad.length, `${done} hooked; ${some(bad)}`); t.ok(`${name}: the garage goes on`, n > 50 && done >= 2, `${n} cars in 7 minutes, ${done} hooked`);
  }
}
