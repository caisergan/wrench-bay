// Players for Pump & Go and Quick-Fit: they steer the real joystick.
//   createGasBot(G, { miss: 0..1, late: 0..1 })   walks to the next car, fills it, walks off in the green; miss = share of times too early, late = never lets go
//   createPitBot(G, { slow })                     runs a pit stop whenever the mat is lit; slow = seconds it dawdles at every step
import { createWalker } from './diner-bot.mjs';

export async function createGasBot(G, opts = {}) {
  const w = await createWalker(G), bot = { opts: { miss: 0, late: 0, ...opts }, idle: 0, mode: '' }; let off = 0, plan = null;
  bot.step = (dt) => {
    const g = G.ctx.gas, pl = G.ctx.player, n = g?.now; if (!g || !pl.onFoot) return;
    if (off > 0) { off -= dt; return; }
    if (n) { if (!plan) { const r = Math.random(); plan = r < bot.opts.miss ? 'early' : r < bot.opts.miss + bot.opts.late ? 'late' : 'hit'; } const at = plan === 'early' ? 0.6 : plan === 'late' ? 2 : (n.from + n.to) / 2; if (n.k >= at) { G.stick.x = 0; G.stick.z = -1; G.stick.mag = 1; off = 0.35; plan = null; } else w.halt(); return; }
    if (g.playing) { w.halt(); return; } plan = null;
    const p = pl.pos, v = g.cars.filter((q) => q.state === 'open' && !q.tried && !q.by).sort((a, b) => Math.hypot(a.spot.x - p.x, a.spot.z - p.z) - Math.hypot(b.spot.x - p.x, b.spot.z - p.z))[0];
    if (v) w.to(v.spot.x, v.spot.z, 0.2); else { w.halt(); bot.idle += dt; }
  };
  bot.halt = () => w.halt(); return bot;
}
export async function createPitBot(G, opts = {}) {
  const w = await createWalker(G), bot = { opts: { slow: 0, ...opts }, idle: 0 }; let wait = 0, was = '';
  bot.step = (dt) => {
    const q = G.ctx.quickfit, pl = G.ctx.player; if (!q || !pl.onFoot) return;
    const g = q.goal; if (wait > 0) { wait -= dt; w.halt(); return; }
    if (!g) { w.halt(); bot.idle += dt; return; } if (g.key !== was) { was = g.key; if (bot.opts.slow) { wait = bot.opts.slow; return; } }
    w.to(g.x, g.z, g.near || 0.25);
  };
  bot.halt = () => w.halt(); return bot;
}
