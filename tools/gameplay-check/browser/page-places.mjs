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
/** Counter, wheel sign, results and money as the interface draws them, for films (labels are not on the canvas): pq.ps.film('g4', { over: await pq.labels() }) */
export async function labels() {
  const { ICON } = await import(/* @vite-ignore */ url('/src/ui/icons.js')), g = window.__game, v = new g.player.pos.constructor(), pops = [], tire = new Image(); await new Promise((ok) => { tire.onload = tire.onerror = ok; tire.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON.tire.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); });
  let cash = g.state.cash, end = null;
  return (k, w, h) => {
    const at = (x, y, z) => { v.set(x, y, z).project(g.engine.camera); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; }, say = (s, x, y, size, c) => { k.font = `700 ${size}px Fredoka, system-ui`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = 6; k.strokeStyle = '#1f3a4d'; k.fillStyle = c; k.strokeText(s, x, y); k.fillText(s, x, y); };
    const gas = g.world.gas, q = g.world.quickfit, p = g.player.pos, n = gas?.now, y = gas?.playing; if (n) { const [a, b] = at(-54.55, 1.1, y.s.z - 0.2); say('$' + ((y.round * n.k) / ((n.from + n.to) / 2)).toFixed(2), a, b, 23, '#fffaf0'); }
    const o = q?.run && q.goal; if (o && o.key !== 'busy') { const rack = o.key === 'rack', [a, b] = at(rack ? 52.4 : o.x, rack ? 1.75 : 1.5, rack ? 4.9 : o.z); k.fillStyle = '#d9c49c'; k.beginPath(); k.roundRect(a - 23, b - 48, 46, 48, 13); k.fill(); k.fillStyle = '#fffaf0'; k.beginPath(); k.roundRect(a - 23, b - 49, 46, 46, 13); k.fill(); k.drawImage(tire, a - 17, b - 43, 34, 34); }
    const c = g.state.cash; if (c > cash + 50) pops.push({ v: c - cash, s: 0, x: p.x, z: p.z }); cash = c; for (const f of pops) { f.s += 1 / 30; const a = f.s / 1.1; if (a > 1) continue; const [x, z] = at(f.x, 1.9 + a, f.z); k.globalAlpha = Math.min(1, (1 - a) * 2.5); say('+$' + (f.v >= 1000 ? (f.v / 1000).toFixed(1) + 'K' : Math.round(f.v)), x, z, 25, '#a5f0ac'); k.globalAlpha = 1; }
    const b = q?.bays[0].v; if (b?.band && end?.v !== b) end = { v: b, band: b.band, time: Math.round(b.clock * 10) / 10, s: 0 };
    if (end && (end.s += 1 / 30) < 1.6) { const [x, z] = at(p.x, 2.7 + end.s * 0.4, p.z); say(`${end.band === 'none' ? '' : end.band[0].toUpperCase() + end.band.slice(1) + '! '}${end.time.toFixed(1)} s`, x, z, 27, '#ffe08a'); }
  };
}
export { ps };
