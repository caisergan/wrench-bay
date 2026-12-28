// The garage cat in the page, picture by picture (page-strip.mjs): const pc = await import('/tools/gameplay-check/browser/page-cat.mjs'); await pc.ready();
//   await pc.film('visit' | 'bowl' | 'follow' | 'rub' | 'pet' | 'bonnet' | 'gift')   one scene after the other, files cat-00001.jpg ... (shots.mjs receives them)
import * as ps from './page-strip.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, stick = { x: 0, z: 0, mag: 0 }, g = () => window.__game, C = () => g().world.cat, pl = () => g().world.player;
export { ps };
export async function ready() {
  const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')); Object.defineProperty(input, 'vector', { get: () => stick, configurable: true });
  [...document.querySelectorAll('button')].filter((b) => /collect|explore/i.test(b.textContent)).forEach((b) => b.click());
  ps.hold(); await new Promise((r) => setTimeout(r, 300)); await ps.run(1); zoom(0.55);
}
export const zoom = (k) => g().world.cam.lead(0, 0, k);
/** The stick towards a place; true when the player is there. */
export function go(x, z, near = 0.2) { const p = pl().pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), there = d < near; stick.x = there ? 0 : dx / d; stick.z = there ? 0 : dz / d; stick.mag = there ? 0 : Math.min(1, 0.4 + d * 0.3); return there; }
export const quiet = () => { const w = C().acts_.wait; for (const k in w) w[k] = 1e6; }, near = () => Math.hypot(C().cat.group.position.x - pl().pos.x, C().cat.group.position.z - pl().pos.z);
const act = (n) => C().act === n, SCENES = {
  async visit() { g().teleport(5.6, 9.4); C().come(0); await ps.runTo(() => C().visit?.phase === 'sit', 60); await ps.run(1); return ps.film('cat', { max: 5, text: 'One day somebody sits at the edge of the lot', from: 0 }); },
  async bowl() { g().state.cash = 3000; g().teleport(-6.2, 2.0); C().come(3); await ps.runTo(() => act('beg') && C().cat.state !== 'stand', 40); await ps.run(1.5); return ps.film('cat', { max: 18, speed: 1.6, text: 'Fill the empty bowl, and it stays', until: () => { go(-8.35, 1.95); return C().adopted && C().acts_.act?.meal === 0; } }); },
  async follow() { quiet(); let i = 0; const W = [[-4.2, 1.2], [-4.2, 5.2], [6.2, 8.9], [8.4, 9.5]]; C().want('follow'); await ps.run(1.2); C().want('follow'); return ps.film('cat', { max: 9, text: 'It comes along', until: () => { if (go(...W[i], 0.35) && i < W.length - 1) i++; return i === W.length - 1 && near() < 2 && C().cat.state === 'sit'; } }); },
  async rub() { C().acts_.wait.rub = 0; await ps.runTo(() => act('rub'), 12); return ps.film('cat', { max: 6.4, text: 'Stand still for a while ...', until: () => !act('rub') }); },
  async pet() { quiet(); C().want('follow'); await ps.runTo(() => C().cat.state === 'sit' && !C().walk.dodging, 20); C().acts_.wait.pet = 0; return ps.film('cat', { max: 6, text: '... or beside it', until: () => { if (!act('pet')) { const p = C().cat.group.position; go(p.x + 0.72, p.z + 0.1, 0.25); } else stick.mag = 0; return false; } }); },
  async bonnet() { quiet(); g().teleport(-1.6, 9.7); zoom(0.62); C().acts_.wait.bonnet = 0; await ps.runTo(() => act('bonnet'), 240); const car = C().acts_.car; g().teleport(1.5, 9.6); await ps.film('cat', { max: 13, speed: 1.5, text: 'A warm bonnet is the best bed', until: () => C().cat.state === 'sleep' && C().acts_.act.up }); await ps.film('cat', { max: 3, text: 'A warm bonnet is the best bed' });
    return ps.film('cat', { max: 9, speed: 1.2, text: 'The car waits until it is down', until: () => { if (pl().mode === 'foot') go(car.pos.x, car.pos.z - 1.5, 0.3); return pl().mode === 'driving'; } }); },
  async gift() { quiet(); if (pl().mode !== 'foot') return 'at the wheel'; g().teleport(8.2, 9.5); C().want('gift'); await ps.runTo(() => act('gift') && near() < 3.5, 40); let coin = null; return ps.film('cat', { max: 8, text: 'Once a day it brings something', until: () => { const c = C().acts_.coin; if (c && c.t > 1.4) coin ||= c.mesh.position.clone(); if (coin) go(coin.x, coin.z, 0.2); return coin && !c && (coin.w = (coin.w || 0) + 1) > 30; } }); },
};
export async function film(name) { const r = await SCENES[name](); stick.mag = 0; return name + ': ' + r + ' ' + JSON.stringify(C().state()); }
