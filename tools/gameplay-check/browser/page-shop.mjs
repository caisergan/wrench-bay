// Pump & Go's market for pictures and films (dev server, see page-places.mjs for the save): slot with gas 5, then
//   const sp = window.sp = await import('/tools/gameplay-check/browser/page-shop.mjs'); await sp.ready(); await sp.driver('g4e'); await sp.shopper('g4e'); await sp.customer('g4e');
import * as pq from './page-places.mjs';
const ps = pq.ps, W = window, gas = () => W.__game.world.gas, shop = () => gas().shop;
let C = null;
export async function ready({ x = -53.0, z = 3.4 } = {}) {
  W.__shotPort = 5314; const url = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes('/src/config.js')).pop(); await pq.start('gas', { x, z }); C = (await import(/* @vite-ignore */ url)); C.GAS.shop.chance = 1; await ps.run(1); return JSON.stringify(W.__game.gas());
}
const walk = (x, z) => { pq.play((dt) => { const p = W.__game.player.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); pq.stick.x = dx / (d || 1); pq.stick.z = dz / (d || 1); pq.stick.mag = d > 0.2 ? Math.min(1, 0.35 + d * 0.3) : 0; }); };
/** One car from the street to the pump, its driver to the hatch and back, and out again. v stays in sp.v. */
export let v = null;
export async function driver(name, { over = null, garage = false } = {}) {
  walk(-52.9, 3.9); await ps.runTo(() => !gas().cars.some((q) => q.state === 'come'), 60); await ps.runTo(() => (v = gas().cars.find((q) => q.state === 'come' && q.car.pos.z > -9 && q.car.pos.z < -4)), 90);
  const r = []; r.push(await ps.film(name, { max: 26, speed: 1, text: 'Filled up. And something for the road', over, until: () => { if (garage && v.state === 'leave') v.garage = true; return v.went && v.car.pos.z > 8.5; } })); return JSON.stringify([r, v.state, W.__game.gas()]);
}
/** Somebody off the pavement at the fruit. */
export async function shopper(name, { over = null, max = 22 } = {}) {
  walk(-59.4, 3.4); let q = null; await ps.runTo(() => (q = shop().shoppers.find((o) => o.step === 'crate' && o.w.pos.z < 8.6)), 120); await ps.film(name, { max, speed: 1, text: 'Looks, takes one, pays, goes home', over, until: () => q.step === 'home' && q.w.pos.z > 7 }); return JSON.stringify([q.step, W.__game.gas()]);
}
/** The car of driver({ garage: true }) as the garage's next customer: it drives up, the same person gets out. */
export async function customer(name, { over = null } = {}) {
  let c = null; const look = v.look; await ps.runTo(() => (c = W.__game.world.facilities.garage.cars.list.find((q) => q.ownerLook === look)), 60); if (!c) return 'no'; W.__game.teleport(1.2, 4.6); pq.play(false); await ps.runTo(() => c.pos.x > -13.5, 40);
  await ps.film(name, { max: 9, speed: 1, text: 'The same car and driver at the garage', over, until: () => c.owner?.state === 'lounge' }); return JSON.stringify([c.mode, c.owner?.state, c.owner?.ch.look === look]);
}
export { ps, pq };
