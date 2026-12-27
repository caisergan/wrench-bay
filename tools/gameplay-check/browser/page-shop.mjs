// Pump & Go's market for pictures and films (dev server, see page-places.mjs for the save): slot with gas 5, then
//   const sp = window.sp = await import('/tools/gameplay-check/browser/page-shop.mjs'); await sp.ready(); await sp.driver('g4e', { over: sp.close(sp.onDriver) }); await sp.shopper('g4e'); await sp.customer('g4e');
import * as pq from './page-places.mjs';
const ps = pq.ps, W = window, gas = () => W.__game.world.gas, shop = () => gas().shop;
let C = null;
export async function ready({ x = -53.0, z = 3.4 } = {}) {
  W.__shotPort = 5314; const url = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes('/src/config.js')).pop(); await pq.start('gas', { x, z }); C = (await import(/* @vite-ignore */ url)); C.GAS.shop.chance = 1; await ps.run(1); return JSON.stringify(W.__game.gas());
}
/** The film closer up: what the camera sees round a place that glides after `at()` (k: this part of the picture's width), then what `then` draws. */
export function close(at, k = 0.6, then = null) {
  let f = null; return (c, w, h) => {
    const E = W.__game.engine, src = E.renderer.domElement, p = at(); f ||= { x: p.x, z: p.z }; f.x += (p.x - f.x) * 0.05; f.z += (p.z - f.z) * 0.05; const v = new W.__game.player.pos.constructor(f.x, 0.6, f.z).project(E.camera), sw = src.width * k, sh = src.height * k;
    c.drawImage(src, Math.min(src.width - sw, Math.max(0, (v.x * 0.5 + 0.5) * src.width - sw / 2)), Math.min(src.height - sh, Math.max(0, (0.5 - v.y * 0.5) * src.height - sh / 2)), sw, sh, 0, 0, w, h); then?.(c, w, h);
  };
}
/** Where to look while v is on its way: the driver on foot, else the car. */
export const onDriver = () => (v?.trip && v.trip.state !== 'out' ? v.trip.pos : v?.car.pos || W.__game.player.pos);
const walk = (x, z) => { pq.play((dt) => { const p = W.__game.player.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); pq.stick.x = dx / (d || 1); pq.stick.z = dz / (d || 1); pq.stick.mag = d > 0.2 ? Math.min(1, 0.35 + d * 0.3) : 0; }); };
/** One car from the street to the pump, its driver to the hatch and back, and out again. v stays in sp.v. */
export let v = null;
export async function driver(name, { over = null, garage = false } = {}) {
  walk(-51.9, 7.9); await ps.runTo(() => (v = gas().cars.find((q) => q.state === 'come' && q.car.pos.z > -9 && q.car.pos.z < -4 && gas().cars.every((o) => o === q || (o.state === 'come' ? o.car.pos.z < q.car.pos.z : o.car.pos.z > 5)))), 240);
  const r = []; r.push(await ps.film(name, { max: 30, speed: 1, text: 'Filled up. And something for the road', over, until: () => { if (garage && v.state === 'leave') v.garage = true; return v.went && v.car.pos.z > 8.5; } })); return JSON.stringify([r, v.state, W.__game.gas()]);
}
/** Somebody off the pavement at the fruit. */
export async function shopper(name, { over = null, max = 22 } = {}) {
  walk(-59.4, 3.4); let q = null; await ps.runTo(() => (q = shop().shoppers.find((o) => o.step === 'crate' && o.w.pos.z < 8.6)), 120); await ps.film(name, { max, speed: 1, text: 'Looks, takes one, pays, goes home', over: over || close(() => q.w.pos, 0.5), until: () => q.step === 'home' && q.w.pos.z > 7 }); return JSON.stringify([q.step, W.__game.gas()]);
}
/** The car of driver({ garage: true }) as the garage's next customer: it drives up, the same person gets out. */
export async function customer(name, { over = null } = {}) {
  let c = null; const look = v.look; await ps.runTo(() => (c = W.__game.world.facilities.garage.cars.list.find((q) => q.ownerLook === look)), 60); if (!c) return 'no'; W.__game.teleport(-1.2, 4.4); pq.play(false); await ps.runTo(() => c.pos.x > -13.5, 40);
  const text = 'Next stop: the garage', see = close(() => (c.owner && c.owner.state !== 'inCar' ? c.owner.pos : c.pos), 0.6); await ps.film(name, { max: 5, speed: 1, text, over: see }); await ps.runTo(() => c.owner?.state === 'hopOut' || c.owner?.state === 'toLounge', 90); await ps.film(name, { max: 4, speed: 1, text, over: see }); return JSON.stringify([c.mode, c.owner?.state, c.owner?.ch.look === look]);
}
export { ps, pq };
