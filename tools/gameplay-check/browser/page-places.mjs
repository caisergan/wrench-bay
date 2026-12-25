// Browser helper for Pump & Go and Quick-Fit: a bot plays in the page, the page's clock is moved by hand (page-strip.mjs). In the page (dev server):
//   from /package.json: await (await import('/tools/gameplay-check/browser/page-diner.mjs')).save({ gas: 3 }, { preset: 'late' }); then load /?autoplay&save=gameplay
//   const pq = window.pq = await import('/tools/gameplay-check/browser/page-places.mjs'); await pq.start('gas'); await pq.ps.run(5); pq.play(true)
import * as ps from './page-strip.mjs';
import { createGasBot, createPitBot } from '../lib/places-bot.mjs';
import { createWalker } from '../lib/diner-bot.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n;
let on = false; export let bot = null, walk = null, stick = { x: 0, z: 0, mag: 0 };
export async function start(id = 'gas', { x = null, z = null, opts = {} } = {}) {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js')), way = await import(/* @vite-ignore */ url('/src/game/guide-way.js'));
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  const G = { stick, C, way, get ctx() { return window.__game.world; } }, at = id === 'gas' ? [-53.2, 6.6] : [53.6, 6.6]; bot = await (id === 'gas' ? createGasBot : createPitBot)(G, opts); walk = await createWalker(G);
  onUpdate((dt) => { if (typeof on === 'function') on(dt); else if (on) bot.step(dt); else stick.mag = 0; });
  window.__game.teleport(x ?? at[0], z ?? at[1]); ps.hold(); await new Promise((r) => setTimeout(r, 120)); await ps.run(0.3); return JSON.stringify(window.__game[id]?.());
}
/** true: the bot plays; a function(dt): that steers; false: hands off. */
export const play = (v) => { on = v; };
export { ps };
