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
/** The wishes, the money and the chip as drawn by the interface, for films (labels are not on the canvas): pd.ps.film('g4', { over: await pd.labels() }) */
export async function labels() {
  const { ICON } = await import(/* @vite-ignore */ url('/src/ui/icons.js')), pic = {}, g = window.__game, V = g.player.pos.constructor, v = new V(), pops = []; let cash = g.state.cash;
  await Promise.all(['burger', 'pie', 'shake', 'coins', 'coffee', 'lunch'].map((n) => new Promise((ok) => { const i = pic[n] = new Image(); i.onload = i.onerror = ok; i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[n].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); })));
  return (k, w, h) => {
    const at = (x, y, z) => { v.set(x, y, z).project(g.engine.camera); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; }, box = (x, y, bw, bh, r, c) => { k.fillStyle = c; k.beginPath(); k.roundRect(x, y, bw, bh, r); k.fill(); }, D = g.world.diner; if (!D) return;
    if (D.live) for (const q of D.guests) if (q.wants) { const [x, y] = at(q.pos.x + (q.seat.k ? 0.26 : -0.26), 1.72, q.pos.z), on = String(q.wish).endsWith('true'); box(x - 24, y - 55, 48, 50, 13, '#1f334055'); box(x - 23, y - 57, 46, 49, 13, '#d9c49c'); box(x - 23, y - 58, 46, 46, 13, '#fffaf0'); if (on) { k.strokeStyle = '#f6c453'; k.lineWidth = 3; k.beginPath(); k.roundRect(x - 19, y - 54, 38, 38, 9); k.stroke(); } k.drawImage(pic[q.wants], x - 17, y - 52, 34, 34); }
    const t = performance.now(), c = g.state.cash; if (c > cash + 1) { const p = g.player.pos, l = pops.at(-1); if (l && t - l.t < 300) { l.v += c - cash; } else pops.push({ v: c - cash, t, x: p.x, z: p.z }); } cash = c; k.textAlign = 'center'; k.textBaseline = 'middle';
    for (const p of pops) { const a = (t - p.t) / 1100; if (a > 1) continue; const [x, y] = at(p.x, 1.9 + a * 1.1, p.z); k.globalAlpha = Math.min(1, (1 - a) * 2.5); k.font = '700 25px Fredoka, system-ui'; k.lineWidth = 6; k.lineJoin = 'round'; k.strokeStyle = '#1f3a4d'; k.fillStyle = '#9df0a5'; const s = '+$' + (p.v >= 1000 ? (p.v / 1000).toFixed(1) + 'K' : Math.round(p.v)); k.strokeText(s, x, y); k.fillText(s, x, y); k.globalAlpha = 1; }
    const L = D.lunch.state(), n = L.fed.filter((q) => q > 0).length; if (n) { const s = `Lunch: ${n} of the crew faster`; k.font = '700 17px Fredoka, system-ui'; const tw = k.measureText(s).width + 58; box((w - tw) / 2, 20, tw, 36, 18, '#1f3a4de6'); k.drawImage(pic.coffee, (w - tw) / 2 + 9, 25, 26, 26); k.fillStyle = '#fff6e6'; k.fillText(s, w / 2 + 14, 39); }
  };
}
export { ps };
