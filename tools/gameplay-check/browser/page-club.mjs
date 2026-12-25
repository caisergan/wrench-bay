// Browser helper for the Platinum Club (await pc.film('g3', { say, until, max, speed }) films with the stars in the caption): the club's bot plays in the page, the page's clock is moved by hand (page-strip.mjs). In the page (dev server):
//   const pc = await import('/tools/gameplay-check/browser/page-club.mjs'); await pc.start({ pieces: ['vip_bay1'], bot: { bump: true } });
//   pc.car({ type: 'limo', jobs: 3 }); await pc.till((s) => s.table.phase === 'polish'); pc.see();     // see(): one drawn frame, then a screenshot
import * as ps from './page-strip.mjs';
import { createClubBot } from '../lib/club-bot.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n;
let on = true; export let bot = null;
/** Write a save with the club and only these pieces into this tab's slot; then load the page again. */
export async function save(pieces = [], preset = 'late', slot = 'gameplay') {
  const { PRESETS } = await import(/* @vite-ignore */ url('/src/dev/actions.js')), S = await import(/* @vite-ignore */ url('/src/core/state.js')), s = JSON.parse(JSON.stringify(S.state));
  PRESETS.find((p) => p.id === preset).build(s);
  s.town.props.vip = 1; s.town.unlocked = s.town.unlocked.filter((id) => !id.startsWith('vip_')).concat(pieces); s.town.managers = s.town.managers.filter((m) => m !== 'vip'); s.lastSeen = Date.now();
  return s;
}
export async function start({ opts = {}, paused = true, x = 38.4, z = 1.6 } = {}) {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')), C = await import(/* @vite-ignore */ url('/src/config.js')), { onUpdate } = await import(/* @vite-ignore */ url('/src/core/engine.js'));
  const stick = { x: 0, z: 0, mag: 0 }; Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  bot = createClubBot({ stick, C, get ctx() { return window.__game.world; } }, opts);
  onUpdate((dt) => { if (on) bot.step(dt); else stick.mag = 0; });
  const W = window.__game.world; if (paused) for (const f of W.facilityList) f.cars.paused = true;
  window.__game.teleport(x, z); ps.hold(); await new Promise((r) => setTimeout(r, 120)); await ps.run(1.2);
  return JSON.stringify(window.__game.club());
}
export const play = (v) => { on = v; };
export const car = (o) => window.__game.spawnVip(o);
export async function till(fn, max = 60) { let s = 0; for (; s < max && !fn(window.__game.club()); s += 1 / 30) await ps.run(1 / 30, 1 / 30); return JSON.stringify([+s.toFixed(1), window.__game.club()]); }
export { ps };
/** Caption with the three stars of the car that is being looked after (the labels are not on the canvas): film(name, { say: 'Drive gently', ... }) */
export async function film(name, { say = '', id = null, ...o } = {}) {
  const sign = (v) => (v === true ? '★' : v === false ? '✕' : '☆'), text = () => { const c = window.__game.club()?.cars.find((q) => (id ? q.id === id : q.mode !== 'queued' && q.mode !== 'arriving')); return c && c.mode !== 'exiting' ? `${say}   ${sign(c.stars.careful)}${sign(c.stars.fast)}${sign(c.stars.spotless)}` : say; };
  return ps.film(name, { text, ...o });
}
