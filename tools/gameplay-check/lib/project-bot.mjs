// A player who takes a wreck the whole way with the stick (project.js). const pb = createProjectBot(G, garageBot); in a step hook:
// pb.step(dt) returns true while it has something to do for the project; else the garage bot may play (income.mjs, checks).
const W = (x, z) => ({ x, z });
const ALLEY_N = W(-15.4, -15.5), ALLEY_S = W(-14.2, 4.6), GATE_IN = W(-35, -27.6), GATE_OUT = W(-35, -20.4);

export function createProjectBot(G, garage, { buy = true, paint = 'red', sell = true, react = 0.3, human = false } = {}) {
  const { stick } = G, bot = { path: null, key: '', log: [], t: 0, buy, paint, sell };
  const ctx = () => G.ctx, pl = () => G.ctx.player, P = () => G.ctx.project;
  const halt = () => { stick.x = stick.z = stick.mag = 0; };
  let stuck = 0, side = 1, last = W(0, 0), think = 0;
  function steer(x, z, near, slow = 0) {
    const p = pl().vehicle?.pos || pl().car?.pos || pl().pos, d = Math.hypot(x - p.x, z - p.z);
    if (d < near) { halt(); return true; }
    let dx = (x - p.x) / d, dz = (z - p.z) / d;
    if (stuck > 0.8) { const q = dx; dx = dx * 0.2 - dz * side; dz = dz * 0.2 + q * side; if (stuck > 1.6) { stuck = 0; side = -side; } }
    stick.x = dx; stick.z = dz; stick.mag = slow && d < slow ? Math.max(0.22, d / slow) : 1;
    return false;
  }
  /** Follow points; a new key starts a new way. The last one is approached slowly when slow > 0. */
  function go(key, pts, { near = 0.25, slow = 0, pass = 1.6 } = {}) {
    if (bot.key !== key) { bot.key = key; bot.path = pts.slice(); stuck = 0; }
    while (bot.path.length > 1) { const p = pl().vehicle?.pos || pl().car?.pos || pl().pos; if (Math.hypot(bot.path[0].x - p.x, bot.path[0].z - p.z) < pass) bot.path.shift(); else break; }
    const l = bot.path.length === 1;
    return steer(bot.path[0].x, bot.path[0].z, l ? near : 0.01, l ? slow : 0) && l;
  }
  const inYard = (p) => p.z < -25.6 && p.x < -29 && p.x > -45, north = (p) => p.z < -12.4, inHall = (p) => p.z < 1.4 && p.z > -11.5 && Math.abs(p.x) < 9.5;
  /** Ways for the feet between the garage, the alley, the street and the yard. */
  function feet(to) {
    const p = pl().pos, out = [];
    if (inHall(p) && !inHall(to)) out.push(W(p.x < -2.1 ? -4.2 : p.x < 2.1 ? 0 : 4.2, 1.9));
    if (inYard(p) && !inYard(to)) out.push(W(-35, -28), GATE_OUT);
    if (!north(p) && north(to)) out.push(W(-9.3, 2.6), ALLEY_S, ALLEY_N);
    if (north(p) && !north(to)) out.push(ALLEY_N, ALLEY_S, W(-9.3, 2.6));
    if (inYard(to) && !inYard(p)) out.push(GATE_OUT, GATE_IN);
    out.push(to);
    return out;
  }
  const foot = (key, to, near = 0.3) => go(key, feet(to), { near, pass: 0.9 });

  function dropOnLot(truck, tow) {             // round the block: Main Street west, West Avenue south, Harbor Street east, into the lay-by
    const C = G.C.PROJECT.lot, last = [W(-13, 13), W(-7, 11.4), W(-3.4, C.z), W(C.x + 9, C.z)];
    if (truck.pos.x > C.x + 5.6 && truck.pos.x < 30 && truck.pos.z > 0) { bot.again = (bot.again || 0) + 1; }          // missed it: round again
    const again = bot.again && bot.key !== 'tow' + bot.again;
    go('tow' + (bot.again || 0), again ? [W(truck.pos.x, 13.4), W(-10, 14.2), W(-14, 13.4), ...last] : [W(-46, -22.4), W(-48, -19), W(-48, 9), W(-46, 13), ...last], { pass: 1.8 });
    if (truck.pos.z > 0 && truck.pos.x > -10 && truck.pos.x < C.x + 6 && truck.pos.z < 12) stick.mag = 0.42;
    void tow;
  }
  function step(dt) {
    bot.t += dt;
    const p = P(), r = p?.rec, me = pl();
    const q = me.vehicle?.pos || me.car?.pos || me.pos;
    if (stick.mag > 0.3 && Math.hypot(q.x - last.x, q.z - last.z) < dt * 0.5) stuck += dt; else stuck = Math.max(0, stuck - dt * 2);
    last = W(q.x, q.z);
    if (!p || me.mode === 'entering' || me.mode === 'exiting') { halt(); return true; }
    if (think > 0) { think -= dt; halt(); return true; }
    if (!r) {
      if (!bot.buy) return false;
      if (me.vehicle) return leaveVehicle();
      const own = ctx().yard?.stands.filter((s) => s.id && s.pad && s.pad.remaining <= G.S.state.cash).sort((a, b) => b.pad.price - a.pad.price)[0];
      if (!own) return false;
      if (bot.want && own.id !== bot.want) { const o = ctx().yard.stands.find((s) => s.id === bot.want); if (o?.pad) { foot('buy' + o.i, W(o.x, o.z + 3)); return true; } }
      foot('buy' + own.i, W(own.x, own.z + 3));
      return true;
    }
    if (p.haul) {
      const truck = ctx().vehicles.get('tow');
      if (!truck) { if (p.haul.state === 'dropping') halt(); return false; }
      if (p.haul.state === 'waiting') {
        if (me.vehicle === truck) { const S = ctx().rescue.hookPose(p.haul); const fromN = truck.pos.z < -19;
          if (truck.pos.z < -21 && Math.abs(truck.pos.x - S.x) < 1.2 && Math.abs(Math.sin(truck.yaw) + 1) < 0.3) { halt(); return true; }
          return go('hook', [...(fromN ? [] : [W(-11.7, 2.6), W(-14.6, 5), W(-15, 1), ALLEY_N, W(-16, -20)]), W(-24, -22.4), W(-30, -22.8), W(S.x - 2, -23.2)], { near: 0.45, slow: 0, pass: 2 }), true; }
        if (me.vehicle) return leaveVehicle();
        const d = truck.doorSpot(new me.pos.constructor());
        if (truck.mode !== 'parked') { halt(); return true; }
        foot('truck', W(d.x, d.z), 0.2); return true;
      }
      if (me.vehicle === truck && truck.mode === 'driven') { if (p.haul.state === 'towing') { const tow = p.haul.tow; if (p.haul.haul.dropOk(truck, tow) && tow.pos.x > G.C.PROJECT.lot.x - 0.9) halt(); else dropOnLot(truck, tow); } else halt(); } else halt();
      return true;
    }
    if (me.vehicle && me.vehicle.id === 'tow') return leaveVehicle();
    if (p.car && !p.car.lift && p.car.fac.id === 'garage') {
      const c = p.car, G0 = ctx().facilities.garage;
      if (me.car === c) {
        let best = null, bd = 1e9; for (const l of G0.bays.list) if (l?.canCapture) { const d = Math.hypot(l.x - c.pos.x, l.z - c.pos.z); if (d < bd) { bd = d; best = l; } }
        const lane = G0.cars.lane.some((o) => o.pos.x < c.pos.x + 2.4 && o.pos.x > -9) && c.pos.z > 6;
        if (!best) { if (c.pos.z < 6) halt(); else go('pushw', [W(-9.4, 9.5), W(-9.8, 6), W(-6.5, 4.4)], { near: 0.6 }); return true; }
        const x = best.x, straight = !lane || c.pos.z < 6.2;
        if (bot.pushKey !== best.index && c.pos.z > 6.2) { bot.pushKey = best.index; bot.key = ''; }
        go('push' + best.index + (straight ? 's' : 'w'), [...(straight ? [] : [W(-9.4, 9.6), W(-9.8, 6.4)]), W(x, 2.6), W(x, -3)], { near: 0.2, pass: 0.8 });
        return true;
      }
      if (me.stack.count) { }
      if (Math.hypot(me.pos.x - (c.pos.x - 2.1), me.pos.z - c.pos.z) > 1.1 && !c.beside) { foot('wreck', W(c.pos.x - 2.1, c.pos.z), 0.4); return true; }
      steer(c.pos.x, c.pos.z, 0.05); return true;
    }
    if (p.car && p.car.lift && !r.runs) return garage.serveBay ? garage.serveBay(p.car.lift) : false;
    if (r.runs && p.car) { const c = p.car; if (me.car || me.vehicle) { halt(); return true; } foot('hop', W(c.pos.x, c.pos.z - 2.3), 0.35); return true; }
    return bot.rest ? bot.rest(dt) : false;
  }
  function leaveVehicle() {
    const v = pl().vehicle; if (!v || v.mode !== 'driven') { halt(); return true; }
    const b = v.id === 'tow' ? W(-14.6, -1.2) : null, p = v.pos;
    if (!b) { halt(); return true; }
    if (Math.abs(p.x - b.x) < 0.7 && Math.abs(p.z - b.z) < 1.1) { if (Math.abs(Math.sin(v.yaw)) < 0.5) { halt(); return true; } bot.park = (bot.park || 0) + 1; }
    const pts = [...(p.z < -12 ? [ALLEY_N] : [W(4.4, 12.4), W(0, 13), W(-10, 13), W(-13.6, 9)]), W(-14.6, 5), W(-14.6, -4)];
    go('park' + (bot.park || 0), pts, { near: 0.3, slow: 0, pass: 1.8 });
    if (p.x < -13.4 && p.z < 6) stick.mag = 0.5;
    return true;
  }
  void react; void human;
  return Object.assign(bot, { step, go, foot, feet, steer, halt, W, leaveVehicle });
}
