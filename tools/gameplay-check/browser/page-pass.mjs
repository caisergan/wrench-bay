// A rescue through full traffic in the page (film "pass the truck"): const pp = await import('/tools/gameplay-check/browser/page-pass.mjs'); await pp.ready();
//   then page-strip.mjs (hold, run, film) with pp.go(points, mag) as the hand on the stick; pp.call(spot), pp.hook() sets the truck in front of the wreck.
import { steerer } from '../lib/steer.mjs';
const url = (u) => u; export let G = null; let drive = null;
export async function ready() {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js')); const stick = { x: 0, z: 0, mag: 0 };
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); G = { stick, C, get ctx() { return window.__game.world; } }; onUpdate(() => { if (!drive) stick.mag = 0; else drive(); }); return G;
}
export function go(pts, mag) { const s = pts && steerer(G, pts, true, 1); drive = s ? () => s(typeof mag === 'function' ? mag() : mag) : null; }
export function hook() { const T = G.ctx.vehicles.get('tow'), pl = G.ctx.player, c = G.ctx.rescue.calls[0], P = G.ctx.rescue.hookPose(c); T.pos.set(P.x, 0, P.z); T.yaw = pl.drive.vYaw = c.spot.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; return c.state; }
