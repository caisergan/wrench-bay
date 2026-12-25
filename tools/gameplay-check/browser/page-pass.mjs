// A rescue through full traffic in the page (film "pass the truck"): const pp = await import('/tools/gameplay-check/browser/page-pass.mjs'); await pp.ready();
//   then page-strip.mjs (hold, run, film) with pp.go(points, mag) as the hand on the stick; pp.call(spot), pp.hook() sets the truck in front of the wreck.
import { steerer } from '../lib/steer.mjs';
// (vite adds ?import to a computed import() and hands out a second copy of the module, a stick nobody reads: the browser's own import gets the game's)
const load = new Function('u', 'return import(u)'); export let G = null; let drive = null;
export async function ready() {
  const { input } = await load('/src/core/input.js'), C = await load('/src/config.js'), { onUpdate } = await load('/src/core/engine.js'); const stick = { x: 0, z: 0, mag: 0 };
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); G = { stick, C, get ctx() { return window.__game.world; } }; onUpdate(() => { if (!drive) stick.mag = 0; else drive(); }); return G;
}
export function go(pts, mag) { const s = pts && steerer(G, pts, null, 1); drive = s ? () => s(typeof mag === 'function' ? mag() : mag) : null; }
export function hook() { const T = G.ctx.vehicles.get('tow'), pl = G.ctx.player, c = G.ctx.rescue.calls[0], P = G.ctx.rescue.hookPose(c); T.pos.set(P.x, 0, P.z); T.yaw = pl.drive.vYaw = c.spot.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; return c.state; }
/**
 * The film "passing the tow truck" in one go: const pp = ..., ps = await import('./page-strip.mjs'); await pp.ready(); await pp.take(ps, 'q')
 * From the hook at m4 to the drop-off (pass-route.mjs): real time while the others pass, x2 round the block to the garage, real time again for the drop. Returns who passed and how near anybody came.
 */
export async function take(ps, name, { calm = 0.25, fast = 0.55, lead = 12, warm = 20, cars = 2 } = {}) {
  const { route, hand, SPOT } = await import('./pass-route.mjs'), g = window.__game, T = () => G.ctx.vehicles.get('tow'), call = () => G.ctx.rescue.calls[0], w = watch(T, () => call()?.tow); let left = 0;
  ps.hold(); go(null); g.rescue(SPOT); g.drive('tow'); await ps.run(warm); hook(); const s = steerer(G, route(G.C), null, 0); drive = () => { if (call()?.state !== 'towing') { G.stick.mag = 0; return; } s(ahead(T(), call()?.tow) ? 0 : hand(G.C, T(), calm, fast)); };
  const west = G.C.TOWN.roads.west.lanes[0], out = [], shot = (o) => ps.film(name, { text: '', over: () => w.look(), ...o });
  await ps.runTo(() => call()?.state === 'towing', 20); if (call()?.state !== 'towing') return 'not hooked: ' + call()?.state;
  out.push(await shot({ from: 0, max: 34, until: () => T().pos.x < west + lead || (w.result().passed.filter((q) => !q.startsWith('scooter')).length >= cars && !w.beside()) }));
  out.push(await shot({ speed: 2, max: 40, until: () => T().pos.x > -17 && T().pos.z > 5 && T().pos.z < 13.3 && T().pos.x < -5 }));
  out.push(await shot({ max: 12, until: () => { if (!call() || call().state === 'dropping') left++; return left > 45; } }));
  return JSON.stringify({ out, ...w.result(), end: call()?.state || 'delivered' });
}
/** Somebody stands or creeps just ahead (a queue before a crossing): a driver waits behind them. */
function ahead(t, tow) {
  const f = Math.sin(t.yaw), k = Math.cos(t.yaw), far = 3.6 + Math.abs(t.speed || 0) * 0.75;
  return [...G.ctx.traffic.cars, ...G.ctx.allCars].some((c) => { if (c.gone || c.mode === 'gone' || c === tow || (c.speed || 0) > Math.abs(t.speed || 0) + 0.5) return false; const x = c.pos.x - t.pos.x, z = c.pos.z - t.pos.z, on = x * f + z * k; return on > 0 && on < far + (c.half || 1.4) && Math.abs(x * k - z * f) < 1.35; })
    || G.ctx.walkers.list.some((p) => { if (p.state !== 'cross') return false; const x = p.pos.x - t.pos.x, z = p.pos.z - t.pos.z, on = x * f + z * k; return on > 0 && on < far + 1 && Math.abs(x * k - z * f) < 2.2; });
}
/** Who passes the truck, and the smallest distance (m, real shapes) between anybody and the truck or the car on its hook. */
function watch(T, tow) {
  const side = new Map(), r = { passed: [], near: 9, who: '', honks: 0 }; let n = 0;
  const seg = (a, b) => { let d = 9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) d = Math.min(d, Math.hypot(a.ax + ((a.bx - a.ax) * i) / 6 - b.ax - ((b.bx - b.ax) * j) / 6, a.az + ((a.bz - a.az) * i) / 6 - b.az - ((b.bz - b.az) * j) / 6)); return d - a.r - b.r; };
  return {
    look() {
      n++; const t = T(), k = [t.capsule, tow()?.capsule].filter(Boolean), f = Math.sin(t.yaw), c0 = Math.cos(t.yaw);
      for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) {
        if (!c.capsule || c.gone || c.mode === 'gone' || c === tow()) continue; const x = c.pos.x - t.pos.x, z = c.pos.z - t.pos.z; if (Math.hypot(x, z) > 24) continue;
        for (const b of k) { const d = seg(c.capsule, b); if (d < r.near) { r.near = +d.toFixed(2); r.who = `${c.kind || c.mode} picture ${n} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`; } }
        const on = x * f + z * c0, lat = Math.abs(x * c0 - z * f); if (lat < 3.5 && Math.cos(c.yaw - t.yaw) > 0.7) { if (on < -4) side.set(c, -1); else if (on > 4 && side.get(c) === -1) { side.set(c, 1); r.passed.push(`${c.kind || c.mode} picture ${n}`); } }
      }
    },
    beside: () => { const t = T(), f = Math.sin(t.yaw), k = Math.cos(t.yaw); return G.ctx.traffic.cars.some((c) => { const x = c.pos.x - t.pos.x, z = c.pos.z - t.pos.z, on = x * f + z * k; return on > -13 && on < 8 && Math.abs(x * k - z * f) < 3.5; }); },
    result: () => r,
  };
}
