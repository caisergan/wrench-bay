// Passing the tow truck (TOWN.md 4.10, briefs/pass-the-truck.md): the player tows a car through full traffic, with customers of all three halls on their way. Nobody
// drives into the truck or the car on its hook (real shapes), nobody drives through anybody in the picture, nobody waits long behind a truck that leaves the other lane open.
import { boot, deep, watchStreets } from './town-life.mjs';

const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 5).join(' | ')}`;
/** Hooks a car at once: a call, the truck set down in front of it. */
export async function hookNow(G, spot = 'h1') {
  while (!G.game.rescue) await new Promise((r) => { setTimeout(r, 60); });
  const T = G.ctx.vehicles.get('tow'), pl = G.ctx.player, R = G.ctx.rescue; G.game.rescue(spot); G.step(0.5); G.game.drive('tow'); G.step(3); const call = R.calls[0]; if (!call || pl.vehicle !== T) return null;
  const P = call.hookPose, s = call.spot, f = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
  for (const back of [3.6, 3.9, 4.2, 4.6, 5]) { if (call.state !== 'waiting' && call.state !== 'arriving') break; T.pos.set(P?.x ?? s.x + f.x * back, 0, P?.z ?? s.z + f.z * back); T.yaw = pl.drive.vYaw = s.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; G.step(1.2); }
  G.step(25, 1 / 30, () => { G.stick.mag = 0; return call.state === 'towing'; }); return call.state === 'towing' ? { call, T } : null;
}
/** Steers along points like a thumb: towards a place a few metres on. */
export function steerer(G, pts, mid = null) {
  let i = 0, begun = false; const over = (p, ux, uz) => { let k = 0; for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) { if (c.gone || Math.abs(c.speed || 0) > 1.5) continue; const x = c.pos.x - p.x, z = c.pos.z - p.z, on = x * ux + z * uz; if (on > -9 && on < 13 && Math.abs(x * uz - z * ux) < 1.6 && Math.abs(Math.cos(c.yaw - Math.atan2(ux, uz))) > 0.9) k = 1; } return k; }; let side = 0, held = 0;
  return (mag) => { const V = G.ctx.player.vehicle; if (!V) return false; const p = V.pos; if (!begun) { begun = true; i = pts.findIndex((q) => q[0] > p.x + 6 && Math.abs(q[1] - p.z) < 5); if (i < 0) i = 0; } while (i < pts.length && Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z) < 2.6) i++; if (i >= pts.length) i = 0; const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, on = Math.max(0, Math.min(l, (p.x - a[0]) * ux + (p.z - a[1]) * uz + 4.5)), go = mid && l > 20 && on > 8 && on < l - 9 ? (over(p, ux, uz) ? 1.2 : Math.max(0, side - 0.03)) : 0, m = mid && Math.abs(ux) > 0.5 ? [0, (a[1] < 0 ? -22 : 13.6) - a[1]] : [(a[0] < 0 ? -48 : 48) - a[0], 0], dx = a[0] + ux * on - p.x + (go > 0 ? m[0] * 2 : 0), dz = a[1] + uz * on - p.z + (go > 0 ? m[1] * 2 : 0), d = Math.hypot(dx, dz) || 1; side = go; const cross = dx * uz - dz * ux; if (mid && l > 5 && Math.abs(cross) > 0.25 && held < 150) { const s = Math.sign(cross); for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) { if (c.gone || c.mode === 'lift') continue; const x = c.pos.x - p.x, z = c.pos.z - p.z, on2 = x * ux + z * uz, la = (x * uz - z * ux) * s; if (on2 > -17 && on2 < 4 && la > 0.9 && la < 2.9) { G.stick.x = ux; G.stick.z = uz; G.stick.mag = Math.min(mag, on > l - 7 ? 0 : 0.15); held++; return true; } } }
    held = Math.max(0, held - 0.5); G.stick.x = dx / d; G.stick.z = dz / d; G.stick.mag = mag; return true; };
}
/** Watches everybody who comes near the truck. */
export function watchTruck(G, T, towOf) {
  const road = (x, z) => Object.values(G.C.TOWN.roads).some((r) => Math.abs((r.axis === 'x' ? z - r.z : x - r.x)) < 1.6);
  const bad = { hit: [], ghost: [], wait: [] }, w = new Map(), r = { passed: 0, longest: 0, honks: 0 }; let last = 0;
  return {
    bad, r,
    look(dt, open) {
      const tow = towOf(), bodies = [T.capsule, ...(tow ? [tow.capsule] : [])];
      for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) {
        if (c.gone || c.mode === 'gone' || c.mode === 'lift' || c.mode === 'snap' || !c.capsule) continue; const d = Math.hypot(c.pos.x - T.pos.x, c.pos.z - T.pos.z); if (d > 26) { w.delete(c); continue; }
        const name = `${c.kind || c.mode || 'visitor'}${c.fac ? ' ' + c.fac.id : ''}`; let q = w.get(c); if (!q) w.set(c, q = { t: 0, side: 0 });
        for (const b of bodies) { const h = deep(c.capsule, b); if (h > 0.14 && Math.abs(c.pos.x) < 62) bad.hit.push(`${h.toFixed(2)} ${name} ${c.speed.toFixed(1)} m/s at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}, truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} ${T.speed.toFixed(1)} m/s t ${G.time.toFixed(0)}`); }
        // drives through somebody
        if ((c.ghostT > 0 || c.throughT > 0) && G.ctx.near(c.pos, 0) && (road(c.pos.x, c.pos.z) || c.throughT > 0)) for (const o of G.ctx.capsules) if (o.owner !== c && deep(c.capsule, o) > 0.2) { bad.ghost.push(`${name} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} through ${o.owner?.mode || o.owner?.kind} ${deep(c.capsule, o).toFixed(2)} t ${G.time.toFixed(0)}`); break; }
        // stands behind the truck, on a street, though the other lane is open
        const held = (c.by?.driver !== undefined || c.bodyT > 0) && (c.speed || 0) < 0.4 && !c.yields && d < 15 && road(c.pos.x, c.pos.z); const r0 = held && open && Object.values(G.C.TOWN.roads).find((k) => Math.abs(k.axis === 'x' ? c.pos.z - k.z : c.pos.x - k.x) < 1.6), busy = r0 && [...G.ctx.traffic.cars, ...G.ctx.allCars].some((o) => { if (o === c || o.gone || o.mode === 'gone') return false; const x = r0.axis === 'x', u = ((x ? o.pos.x : o.pos.z) - (x ? c.pos.x : c.pos.z)) * r0.dir, l = Math.abs((x ? o.pos.z : o.pos.x) - (x ? c.pos.z : c.pos.x)); return l > 1 && l < 3 && u > -16 && u < 13; }); if (!held || !open) q.t = 0; else if (!busy) q.t += dt; r.longest = Math.max(r.longest, q.t); if (q.t > 4 && !q.told) { q.told = true; bad.wait.push(`${name} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}, truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} t ${G.time.toFixed(0)}`); }
        const f = Math.sin(T.yaw), k = Math.cos(T.yaw), on = (c.pos.x - T.pos.x) * f + (c.pos.z - T.pos.z) * k, lat = Math.abs((c.pos.x - T.pos.x) * k - (c.pos.z - T.pos.z) * f); if (lat < 3.5 && Math.cos(c.yaw - T.yaw) > 0.7) { if (on < -4) q.side = -1; else if (on > 4) { if (q.side < 0) r.passed++; q.side = 1; } }
      }
      if (process.env.WHY && G.time - last > 1) for (const k in bad) if (bad[k].length > (r['w' + k] || 0) && (r['n' + k] = (r['n' + k] || 0) + 1) < 5) { r['w' + k] = bad[k].length + 25; last = G.time; console.log(`${k}: ${bad[k][bad[k].length - 1]}`); const m = bad[k][bad[k].length - 1].match(/at (-?[\d.]+),(-?[\d.]+)/); for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) if (Math.hypot(c.pos.x - m[1], c.pos.z - m[2]) < 14 && c.mode !== 'lift') console.log(`   ${c.id} ${c.kind || c.mode || 'visitor'} ${c.fac?.id || ''} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(2)} v ${c.speed.toFixed(1)} block ${c.blockT.toFixed(1)} body ${(c.bodyT || 0).toFixed(1)} by ${c.by?.kind || c.by?.id || c.blockedBy?.id} out ${c.keeper?.out ?? c.lane0} sees ${c.keeper?.sees} g ${c.keeper?.g?.hit ? [c.keeper.g.from, c.keeper.g.to, c.keeper.g.v].map((n) => n.toFixed(1)) : ''}`); console.log(`   truck ${T.pos.x.toFixed(1)},${T.pos.z.toFixed(1)} yaw ${T.yaw.toFixed(2)} v ${T.speed.toFixed(1)}`, tow ? `tow ${tow.pos.x.toFixed(1)},${tow.pos.z.toFixed(1)}` : ''); }
    },
    judge(t, name) {
      t.ok(`${name}: nobody drives into the truck or the car on its hook`, !bad.hit.length, some(bad.hit)); t.ok(`${name}: nobody drives through anybody in the picture`, !bad.ghost.length, some(bad.ghost)); t.ok(`${name}: nobody waits longer than 4 s behind it while the other lane is open`, !bad.wait.length, `longest ${r.longest.toFixed(1)} s, ${r.passed} passed it; ${some(bad.wait)}`);
    },
  };
}
/** Round the block; the outer lane is left before every corner: only the inner one turns, as painted. */
const on = (G, p) => Object.values(G.C.TOWN.roads).find((r) => { const v = r.axis === 'x' ? p.z - r.z : p.x - r.x; return Math.abs(v) > 0.7 && Math.abs(v) < 1.25; }), inLane = (G, a, b) => { const r = on(G, a); return !!r && !!b && on(G, b) === r; };
const RING = (G, k) => {
  const R = G.C.TOWN.roads, h = R.harbor.lanes, m = R.main.lanes, e = R.east.lanes[0], w = R.west.lanes[0]; if (!k) return [[w, h[0]], [e, h[0]], [e, m[0]], [w, m[0]]];
  return [[w, h[0]], [w + 6, h[0]], [w + 15, h[1]], [e - 17, h[1]], [e - 8, h[0]], [e, h[0]], [e, m[0]], [e - 6, m[0]], [e - 15, m[1]], [w + 17, m[1]], [w + 8, m[0]], [w, m[0]]];
};
/** Round the block with a car on the hook. plan(t) -> stick 0..1; lane 0 = the inner one, 1 = the outer one. */
async function tour(t, name, seconds, lane, plan, { least = 0 } = {}) {
  const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }), hk = await hookNow(G); if (!hk) { t.ok(`${name}: a car on the hook`, false, `${G.ctx.rescue.calls[0]?.state} ${G.ctx.player.mode}`); return; }
  const { call, T } = hk, go = steerer(G, RING(G, lane), true), w = watchTruck(G, T, () => call.tow), s = watchStreets(G); G.C.TRAFFIC.tow = 9; let still = 0;
  for (const c of G.ctx.traffic.cars) c.moved = true;
  G.step(seconds, 1 / 30, (dt) => { const m = plan(G.time); go(m); const r = G.C.TOWN.roads, z = T.pos.z, x = T.pos.x, lat = z > 11.7 ? z - 13.6 : z < -20.1 ? z + 22 : Math.abs(x) - 48; still = Math.abs(lat) > 0.75 ? still + dt : 0; G.engine.camTarget.set(T.pos.x, 0, T.pos.z); w.look(dt, still > 1 && inLane(G, T.pos, call.tow?.pos)); s.look(dt); void r; return false; });
  w.judge(t, name); t.ok(`${name}: they do pass it`, w.r.passed >= least, `${w.r.passed}`); s.judge(t, name, { zebra: false }); t.ok(`${name}: the car is still on the hook`, call.state === 'towing', call.state);
}
const stops = (t) => (t % 16 < 9 ? 0.85 : 0);
export const passFull = (t) => tour(t, 'full speed, outer lane', 150, 1, () => 1);
export const passHalf = (t) => tour(t, 'half speed, inner lane', 150, 0, () => 0.45);
export const passStops = (t) => tour(t, 'with stops, outer lane', 200, 1, stops, { least: 4 });
export const passStops2 = (t) => tour(t, 'with stops, inner lane', 200, 0, stops, { least: 3 });
export const passSlow = (t) => tour(t, 'at a crawl, outer lane', 200, 1, () => 0.2, { least: 6 });
