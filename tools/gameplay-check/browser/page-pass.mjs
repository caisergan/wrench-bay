// A rescue through full traffic in the page (film "pass the truck"): const pp = await import('/tools/gameplay-check/browser/page-pass.mjs'); await pp.ready();
//   then page-strip.mjs (hold, run, film) with pp.go(points, mag) as the hand on the stick; pp.call(spot), pp.hook() sets the truck in front of the wreck.
import { steerer } from '../lib/steer.mjs';
const url = (u) => u; export let G = null; let drive = null;
export async function ready() {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js')); const stick = { x: 0, z: 0, mag: 0 };
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); G = { stick, C, get ctx() { return window.__game.world; } }; onUpdate(() => { if (!drive) stick.mag = 0; else drive(); }); return G;
}
export function go(pts, mag) { const s = pts && steerer(G, pts, null, 1); drive = s ? () => s(typeof mag === 'function' ? mag() : mag) : null; }
export function hook() { const T = G.ctx.vehicles.get('tow'), pl = G.ctx.player, c = G.ctx.rescue.calls[0], P = G.ctx.rescue.hookPose(c); T.pos.set(P.x, 0, P.z); T.yaw = pl.drive.vYaw = c.spot.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; return c.state; }
/**
 * The film "passing the tow truck" in one go: const pp = ..., ps = await import('./page-strip.mjs'); await pp.ready(); await pp.take(ps, 'q')
 * From the hook at m4 to the drop-off (pass-route.mjs): real time while the others pass, x2 round the block to the garage, real time again for the drop. Returns who passed and how near anybody came.
 */
export async function take(ps, name, { calm = 0.25, fast = 0.5, lead = 12, warm = 20 } = {}) {
  const { route, hand, SPOT } = await import('./pass-route.mjs'), g = window.__game, T = () => G.ctx.vehicles.get('tow'), call = () => G.ctx.rescue.calls[0], w = watch(T, () => call()?.tow); let left = 0;
  ps.hold(); go(null); g.rescue(SPOT); g.drive('tow'); await ps.run(warm); hook(); const s = steerer(G, route(G.C), null, 0); drive = () => { if (call()?.state !== 'towing') { G.stick.mag = 0; return; } s(hand(G.C, T(), calm, fast)); };
  const west = G.C.TOWN.roads.west.lanes[0], out = [], shot = (o) => ps.film(name, { text: '', over: () => w.look(), ...o });
  await ps.runTo(() => call()?.state === 'towing', 20); if (call()?.state !== 'towing') return 'not hooked: ' + call()?.state;
  out.push(await shot({ from: 0, max: 34, until: () => T().pos.x < west + lead }));
  out.push(await shot({ speed: 2, max: 40, until: () => T().pos.x > -17 && T().pos.z > 5 && T().pos.z < 13.3 && T().pos.x < -5 }));
  out.push(await shot({ max: 12, until: () => { if (!call() || call().state === 'dropping') left++; return left > 75; } }));
  return JSON.stringify({ out, ...w.result(), end: call()?.state || 'delivered' });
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
    result: () => r,
  };
}
