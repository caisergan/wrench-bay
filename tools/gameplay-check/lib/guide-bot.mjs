// A player who knows nothing and only follows the guide: walks along its trail to where the pin points, stands there, drives where the
// trail leads. Used by the job `guide` and, in the page, by browser/page-guide.mjs.
//   const bot = createGuideBot(G, { react: 0.3, wobble: 0.1 });  G.step(60, 1 / 30, bot.step)
export function createGuideBot(G, { react = 0.35, wobble = 0.08, buy = true } = {}) {
  const { stick, C } = G, q = { s: 0, off: 0, i: 0 };
  let wait = react, key = '', idle = 0, t = 0, onWay = null, buyT = 0;
  const bot = { lost: 0, noWay: 0, wayT: 0, bought: 0, log: [] };
  const halt = () => { stick.x = stick.z = stick.mag = 0; };
  bot.step = (dt) => {
    onWay ||= G.onWay;
    const ctx = G.ctx, pl = ctx.player, g = ctx.guide, a = g.target, body = pl.car || pl.vehicle, p = body?.pos || pl.pos;
    t += dt;
    const board = ctx.facilities.garage.board;
    if (board.isOpen) {                               // buys what it can, then steps off the pad
      halt(); idle = 0; key = '';
      if ((buyT -= dt) > 0 || board.api.revealing) return;
      const u = buy && board.api.plan().find((x) => x.sale && x.price <= G.state.cash);
      if (u) { board.api.buy(u.id); bot.bought++; buyT = 1; } else { stick.z = 1; stick.mag = 1; }
      return;
    }
    if (!a) { halt(); idle += dt; bot.lost = Math.max(bot.lost, idle); key = ''; return; }
    idle = 0;
    if (a.key !== key) { key = a.key; wait = react; bot.log.push(key); }        // sees it, thinks, goes
    if ((wait -= dt) > 0) { halt(); return; }
    const z = a.zone, c = Math.cos(z.yaw || 0), s = Math.sin(z.yaw || 0), dx = p.x - a.pos.x, dz = p.z - a.pos.z, in1 = Math.abs(c * dx - s * dz) < z.w / 2 - 0.25 && Math.abs(s * dx + c * dz) < z.d / 2 - 0.25;
    if (in1 && !body) {
      halt(); buyT = 0.6;
      return;
    }
    const w = g.view.ways.way, run = g.view.run; let tx = (a.to || a.pos).x, tz = (a.to || a.pos).z;
    if (w && run.way) {
      onWay(w, p.x, p.z, q); if (Math.abs(q.s - run.s) > 3) { q.i = 0; onWay(w, p.x, p.z, q); }
      const o = g.view.floor.sample(w, Math.min(w.length, q.s + (body ? 1.5 : 0.8))); tx = o.x; tz = o.z; bot.wayT += dt;
    } else if (g.view.ways.state === 'none') bot.noWay += dt;
    else { halt(); return; }                                                       // the way is just being found
    const l = Math.hypot(tx - p.x, tz - p.z); if (l < 0.04) { halt(); return; }
    const turn = Math.sin(t * 1.7) * wobble, ux = (tx - p.x) / l, uz = (tz - p.z) / l;      // nobody holds a stick exactly
    stick.x = ux * Math.cos(turn) - uz * Math.sin(turn); stick.z = ux * Math.sin(turn) + uz * Math.cos(turn); stick.mag = body ? 0.8 : 1;
  };
  return bot;
}
