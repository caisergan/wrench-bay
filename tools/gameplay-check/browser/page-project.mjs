// The project bot plays in the page (see page-bot.mjs). In the page (dev server):
//   const pp = await import('/tools/gameplay-check/browser/page-project.mjs'); await pp.ready({ paint: 'blue' });
//   pp.on(true); await pp.until((s) => s.rolling); pp.on(false)          s = __game.project()
const w = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop();
let on_ = false;
export const on = (v = true) => { on_ = v; };
export async function ready(opts = {}) {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js'));
  const S = await import(/* @vite-ignore */ url('/src/core/state.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js'));
  const { createBot } = await import('/tools/gameplay-check/lib/bot.mjs'), { createProjectBot } = await import('/tools/gameplay-check/lib/project-bot.mjs');
  const stick = { x: 0, z: 0, mag: 0 };
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  const G = { stick, S, C, get ctx() { return window.__game.world; } };
  const bot = window.__pbot = createProjectBot(G, createBot(G), opts);
  onUpdate((dt) => { if (!on_ || !bot.step(dt)) stick.mag = 0; });
  return bot;
}
export async function until(fn, ms = 90000) { const t = performance.now(); while (!fn(window.__game.project() || {}, window.__game) && performance.now() - t < ms) await w(30); return JSON.stringify(window.__game.project()); }
