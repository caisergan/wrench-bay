// A player for The Greasy Spoon: steers the real joystick along the way the guide's path finder gives (walls, tables, parked cars).
//   createWalker(G)              .to(x, z, near) -> true when there      .halt()
//                                (G.way: the module guide-way.js, given in the browser)
//   createDinerBot(G, { load, clumsy })   takes `load` plates (default: what the capacity and the orders allow), serves whoever is nearest;
//                                patience: s it waits for a fourth plate; clumsy: walks up to a wrong guest first now and then, dawdles, takes one plate at a time

export async function createWalker(G) {
  const { createWays, onWay } = G.way || await (await import('./world.mjs')).src('game/guide-way.js'); const { stick } = G; let ways = null, world = null, goal = null, age = 0; const o = { i: 0 };
  const w = {
    halt() { stick.x = stick.z = stick.mag = 0; },
    to(x, z, near = 0.25) {
      if (world !== G.ctx) { world = G.ctx; ways = createWays(world); goal = null; }
      const p = G.ctx.player.pos, d = Math.hypot(x - p.x, z - p.z); if (d < near) { w.halt(); goal = null; return true; }
      if (!goal || Math.hypot(goal.x - x, goal.z - z) > 0.3 || (age += 1) > 45) { goal = { x, z }; age = 0; o.i = 0; ways.seek(p, goal); while (ways.state === 'busy') ways.step(); }
      const y = ways.state === 'found' && ways.way; let tx = x, tz = z;
      if (y) { onWay(y, p.x, p.z, o); const s = Math.min(y.length, o.s + 0.55); let i = 1; while (i < y.n - 1 && y.s[i] < s) i++; const k = Math.min(1, Math.max(0, (s - y.s[i - 1]) / Math.max(1e-4, y.s[i] - y.s[i - 1]))); tx = y.x[i - 1] + (y.x[i] - y.x[i - 1]) * k; tz = y.z[i - 1] + (y.z[i] - y.z[i - 1]) * k; if (y.length - o.s < 0.5) { tx = x; tz = z; } }
      const a = Math.atan2(tx - p.x, tz - p.z); stick.x = Math.sin(a); stick.z = Math.cos(a); stick.mag = Math.min(1, 0.35 + d); return false;
    },
  };
  return w;
}
export async function createDinerBot(G, opts = {}) {
  const w = await createWalker(G), D = G.C.DINER, bot = { opts: { load: 8, patience: 5, clumsy: false, ...opts }, mode: '', trips: 0 }; let wait = 0, wrong = 0, idle = 0;
  bot.step = (dt) => {
    const pl = G.ctx.player, d = G.ctx.diner, s = pl.stack; if (!d || !pl.onFoot) return;
    const n = s.items.filter((o) => String(o.userData.partType).startsWith('dish:')).length, room = Math.min(8, pl.capacity(), bot.opts.clumsy ? 1 : bot.opts.load) - s.count;
    const ready = d.plates.filter((p) => p.dish && !p.claim).length, ask = d.guests.filter((g) => g.wants);
    if (wait > 0) { wait -= dt; w.halt(); return; }
    if (n && !(bot.mode === 'load' && room > 0 && (n < 4 && !bot.opts.clumsy ? (idle += dt) < bot.opts.patience : ready > 0))) {
      let list = ask.filter((g) => s.countOf('dish:' + g.wants)); if (bot.opts.clumsy && wrong % 4 === 1) { const bad = ask.filter((g) => !s.countOf('dish:' + g.wants)); if (bad.length) list = bad; }
      const p = pl.pos, q = list.sort((a, b) => Math.hypot(a.seat.spot.x - p.x, a.seat.spot.z - p.z) - Math.hypot(b.seat.spot.x - p.x, b.seat.spot.z - p.z))[0];
      bot.mode = 'serve'; if (!q) { w.halt(); return; }
      const up = q.seat.z < -28, tx = up ? q.seat.table.x + (q.seat.k ? 1.5 : -1.5) : q.seat.spot.x, tz = up ? q.seat.z + 0.1 : -27.35;
      if (w.to(tx, tz, 0.3)) { if (bot.opts.clumsy) { wait = 0.8; wrong++; } }
      return;
    }
    if (bot.mode !== 'load') { bot.mode = 'load'; bot.trips++; idle = 0; wrong++; }
    w.to(D.hatch.x, D.hatch.z, 0.25);
  };
  bot.halt = () => w.halt();
  return bot;
}
