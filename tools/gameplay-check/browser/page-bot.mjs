// Browser helper for the special jobs: the headless bot plays in the page, through the game's own joystick. In the page (dev server):
//   const pb = await import('/tools/gameplay-check/browser/page-bot.mjs'); await pb.ready();
//   pb.on(true | false); await pb.mystery('oil'); await pb.at('tail'); await pb.express('police')
const w = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n;      // (the list ends at 250 files)
let on = false;
export async function ready() {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js'));
  const S = await import(/* @vite-ignore */ url('/src/core/state.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js'));
  const { createBot } = await import('/tools/gameplay-check/lib/bot.mjs'), { findWay } = await import(/* @vite-ignore */ url('/src/game/way.js'));
  const stick = { x: 0, z: 0, mag: 0 };
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  const bot = window.__bot = createBot({ stick, S, C, findWay, get ctx() { return window.__game.world; } }, { specials: true, react: 0.5 });
  onUpdate((dt) => { if (on) bot.step(dt); else stick.mag = 0; });
}
/** Test drive with the page's clock held (page-strip.mjs): ps.hold() first, then await pb.stepBot(sec) moves the game and the bot. */
export async function stepBot(ps, sec, each = null, dt = 1 / 30) { on = true; for (let s = 0; s < sec; s += dt) { await ps.run(dt, dt); if (each?.()) break; } on = false; return JSON.stringify(window.__game.specialState()); }
const g = () => window.__game, st = () => g().specialState();
export function play(v) { on = v; }
export async function until(phase, ms = 60000) { const t = performance.now(); while (st().phase !== phase && performance.now() - t < ms) await w(40); return st(); }
/** Bring one, let the bot park it, then stand still. */
export async function bring(id, opts) {
  on = false; g().timeScale = 4; await until(null); g().special(id, opts); await until('waiting'); g().timeScale = 1;
  on = true; await until('lift'); on = false; await w(700);
  return st();
}
export const mystery = (fault, hide = false) => bring('mystery', { fault, hide });
export const express = (service) => bring('express', { service });
const M = { nose: [-1.5, -1.75], wheel: [-1.5, 1], tail: [0, 2.4], below: [1.55, 1] };
export async function at(k, ms = 1500) { const l = g().lifts[st().lift]; g().teleport(l.x + M[k][0], l.z + M[k][1]); await w(ms); return JSON.stringify(st().job); }
