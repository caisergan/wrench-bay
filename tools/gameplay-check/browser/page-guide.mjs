// In the page: a player who only follows the guide (lib/guide-bot.mjs), through the game's own joystick.
//   const pg = await import('/tools/gameplay-check/browser/page-guide.mjs'); await pg.ready(); pg.play(true | false); pg.walk(x, z) | pg.stop(); pg.state()
import { createGuideBot } from '../lib/guide-bot.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n;      // (the browser remembers only so many)
const at = (n) => import(/* @vite-ignore */ url(n));
const stick = { x: 0, z: 0, mag: 0 };
let on = false, bot = null, dir = null, E = null;
export async function ready() {
  const [{ input }, C, engine, { onWay }] = await Promise.all([at('/src/core/input.js'), at('/src/config.js'), at('/src/core/engine.js'), at('/src/game/guide-way.js')]);
  Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  bot = window.__guideBot = createGuideBot({ stick, C, onWay, get ctx() { return window.__game.world; }, get state() { return window.__game.state; } });
  E = engine;
  E.onUpdate((dt) => { if (on) bot.step(dt); else if (dir) Object.assign(stick, dir); else stick.mag = 0; });
}
export const play = (v) => { on = v; dir = null; };
export const walk = (x, z, mag = 1) => { on = false; const l = Math.hypot(x, z) || 1; dir = { x: x / l, z: z / l, mag }; };
export const stop = () => { on = false; dir = null; };
export function state() {
  const g = window.__game.world.guide, v = g.view, r = v.run, t = g.target;
  return JSON.stringify({ t: t && t.key, icon: t?.icon, pins: v.actors.map((a) => a.phase + ' ' + a.edge.toFixed(1) + ' ' + a.tilt.toFixed(1)), way: v.ways.state, len: r.way?.length.toFixed(1), s: +r.s.toFixed(1), level: +r.level.toFixed(2), mode: window.__game.player.mode, cash: window.__game.state.cash, unlocks: window.__game.state.stats.unlocks, ms: [v.ways.stats.last.toFixed(2), v.ways.stats.worst.toFixed(2)] });
}
/** Play on until the guide has shown a target that starts with `k` for `ms`, then freeze the game for a look. go() runs it again. */
export function stopAt(k, ms = 700) {
  const G = window.__game; let t = 0, last = performance.now(); E.setPaused(false); on = true;
  const id = setInterval(() => { const n = performance.now(), a = G.world.guide.target; t = a?.key.startsWith(k) ? t + n - last : 0; last = n; if (t >= ms) { clearInterval(id); E.setPaused(true); } }, 16);
}
export const go = () => E.setPaused(false);
