// Browser helper for The Greasy Spoon: the diner's bot plays in the page, the page's clock is moved by hand (page-strip.mjs). In the page (dev server):
//   await (await import('/tools/gameplay-check/browser/page-diner.mjs')).save({ diner: 2 }); from /package.json, then load /?autoplay&save=gameplay
//   const pd = await import('/tools/gameplay-check/browser/page-diner.mjs'); await pd.start({ x: 0, z: -26 }); await pd.ps.run(5); pd.play(true)
import * as ps from './page-strip.mjs';
import { createDinerBot, createWalker } from '../lib/diner-bot.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n;
let on = false; export let bot = null, walk = null;
/** Writes a save into this tab's slot: props = levels of places, more = (save) => changes. */
export async function save(props = {}, { preset = 'town', slot = 'gameplay', more = null } = {}) {
  const { PRESETS } = await import(/* @vite-ignore */ '/src/dev/actions.js'), S = await import(/* @vite-ignore */ '/src/core/state.js'), s = JSON.parse(JSON.stringify(S.state));
  PRESETS.find((p) => p.id === preset).build(s); Object.assign(s.town.props, props); s.lastSeen = Date.now(); s.tutorialDone = true; more?.(s);
  localStorage.setItem('wrench-bay-sound', 'off'); localStorage.setItem('wrench-bay-save-v1:' + slot, JSON.stringify(s)); return Object.keys(s.town.props).join();
}
export async function start({ opts = {}, x = -1.6, z = -25.4 } = {}) {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js')), way = await import(/* @vite-ignore */ url('/src/game/guide-way.js'));
  const stick = { x: 0, z: 0, mag: 0 }; Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  const G = { stick, C, way, get ctx() { return window.__game.world; } }; bot = await createDinerBot(G, opts); walk = await createWalker(G);
  onUpdate((dt) => { if (typeof on === 'function') on(dt); else if (on) bot.step(dt); else stick.mag = 0; });
  window.__game.teleport(x, z); ps.hold(); await new Promise((r) => setTimeout(r, 120)); await ps.run(0.3); return JSON.stringify(window.__game.diner?.());
}
/** true: the bot plays; a function(dt): that steers (pd.walk.to(x, z)); false: hands off. */
export const play = (v) => { on = v; };
export { ps };
