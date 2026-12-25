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
    if (!inHall(p) && !north(p) && p.x > 9.2 && p.x < 12 && p.z < 2.4 && to.x < 9) out.push(W(10.6, 3));          // beside the hall's east wall: out to the front first
    if (inYard(p) && !inYard(to)) out.push(W(-35, -28), GATE_OUT);
    if (!north(p) && north(to)) out.push(W(-9.3, 2.6), ALLEY_S, ALLEY_N);
    if (p.z < -21 && p.z > -27.5 && !inYard(p)) out.push(W(p.x, -20.4));                                          // off the kerb first
    if (north(p) && !north(to)) out.push(ALLEY_N, ALLEY_S, W(-9.3, 2.6));
    if (inYard(to) && !inYard(p)) out.push(GATE_OUT, GATE_IN);
    if (!north(p) && !north(to) && to.x < -9.4 && to.z < 2.2 && p.x > -9.8) out.push(W(-9.9, 2.8));          // round the corner of the hall to the shed
    if (p.z < 7 && p.z > -1.2 && to.z > 8.6 && Math.abs(to.x) < 9) out.push(to.x < -3 ? W(-9.4, 8.7) : W(5.75, 8.6));          // round the end of the drop-off lane
    const show = (q) => q.z < -27.4 && q.x > 24.8 && q.x < 43.2;
    if (show(to) && !show(p)) out.push(W(34, -24.6), W(34, -28.4)); else if (show(p) && !show(to)) out.unshift(W(34, -28.4), W(34, -24.6));
    out.push(to);
    return out;
  }
  /** Inside the Spray Bay: along the free lane between the tanks and the booths, then straight to the mat. */
  const room = (key, x, z, near) => { const p = pl().pos, L = -7.35; return go(key, [...(Math.abs(p.x - x) > 0.5 ? [...(p.z > L + 0.5 ? [W(p.x, L)] : []), W(x, L)] : []), W(x, z)], { near, pass: 0.35 }); };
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
    if (me.car && me.car !== p.car) { garage.step(dt); return true; }   // in a customer's car (walked past it too slowly): onto a lift with it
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
      if (!truck || G.ctx.project.state().truck) { if (p.haul.state === 'dropping') halt(); return false; }
      if (p.haul.state === 'waiting') {
        if (me.vehicle === truck) { const S = ctx().rescue.hookPose(p.haul); const fromN = truck.pos.z < -19;
          if (truck.pos.z < -21 && Math.abs(truck.pos.x - S.x) < 1.2 && Math.abs(Math.sin(truck.yaw) + 1) < 0.3) { halt(); return true; }
          return go('hook', [...(fromN ? [] : [W(-11.7, 2.6), W(-14.6, 5), W(-15, 1), ALLEY_N, W(-16, -20)]), W(-24, -22.4), W(-30, -22.8), W(S.x - 2, -23.2)], { near: 0.45, slow: 0, pass: 2 }), true; }
        if (me.vehicle) return leaveVehicle();
        const d = truck.doorSpot(new me.pos.constructor());
        if (truck.mode !== 'parked') { return false; }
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
    if (r.runs && p.car && p.car.fac.id === 'garage') { const c = p.car; if (me.car || me.vehicle) { halt(); return true; } foot('hop', W(c.pos.x, c.pos.z - 2.3), 0.35); return true; }
    return second(dt, p, r, me);
  }
  // ---- the second half: colour, polish, sell
  const EXIT = [W(12.6, 4.4), W(13.5, 9), W(14.5, 13)];
  /** Ways for a car: from the lot, the Spray Bay, Main Street to a place. */
  function wheels(to) {
    const q = pl().vehicle.pos, out = [];
    const lot = q.x > -13 && q.x < 13 && q.z > -1 && q.z < 11.2, main = q.z < -12, paint = q.x < -16.5 && q.z > -12 && q.z < 11.2;
    if (to.x < -17 && to.z > -12) { if (main) out.push(W(-46, -22.4), W(-48, -18), W(-48, 9)); if (lot) out.push(W(-1, 12.6), W(-14, 13.6)); if (!paint) out.push(W(-39, 12.4), W(-39, 6)); return out.concat(to); }
    if (to.z > -12) { if (main) out.push(W(-46, -22.4), W(-48, -18), W(-48, 9), W(-44, 13)); if (paint) out.push(W(-39.4, 4.8), W(-39.4, 12.6)); return out.concat(W(-9, 12.6), W(-4.5, 10.6), to); }
    if (lot) out.push(...(q.z < 6 ? [W(-9.4, 5), W(-14.8, 4)] : [W(2, 12.6), W(-13.5, 12), W(-14.6, 6)]), ALLEY_N); else if (paint) out.push(W(-39.4, 4.8), W(-39.4, 12.6), W(-18, 13), W(-14.5, 10.5), ALLEY_N); else if (!main) out.push(W(-14.5, 12.5), ALLEY_N);
    return out.concat(to);
  }
  function second(dt, p, r, me) {
    const st = p.steps, C = G.C, show = ctx().showroom;
    if (p.car) {                                            // in a booth: fetch, load, spray
      const b = p.car.lift, fac = ctx().facilities.paint; if (!b || b.phase === 'snap') { halt(); return true; }
      if (st.ready) { foot('hop2', W(p.car.pos.x, p.car.pos.z - 2.4), 0.5); return true; }
      if (b.phase === 'cure' || r.paint) { foot('dry', W(b.x, b.z - 3.6), 0.4); return true; }
      const need = p.car.jobs.filter((j) => j.state === 'need' && !j.incoming).length, key = p.car.jobs[0].type === 'spray:any' ? bot.paint : p.car.jobs[0].type.slice(6);
      const have = me.stack.items.filter((it) => it.userData.partType === 'spray:' + key).length;
      if (need && (have >= need || (have && me.stack.count >= me.capacity()) || (have && bot.loading))) { bot.loading = true; room('feed' + b.index, b.feedPos.x, b.feedPos.z, 0.15); return true; }
      bot.loading = false;
      if (need) { const z = fac.stations.get(key).zonePos; room('tank' + key, z.x, z.z, 0.15); return true; }
      room('spray' + b.index, b.workPos.x, b.workPos.z, 0.12);
      return true;
    }
    const v = p.v; if (!v) { halt(); return true; }
    if (me.vehicle && me.vehicle !== v) { halt(); return true; }
    const inIt = me.vehicle === v;
    if (st.moment || (v.mode !== 'parked' && v.mode !== 'driven')) { halt(); return true; }
    const enter = () => { const d = v.doorSpot(new me.pos.constructor()); foot('door', W(d.x, d.z), 0.15); return true; };
    if (st.needsColour()) {
      if (!inIt) return enter();
      const b = ctx().facilities.paint.bays.list.find((k) => k?.canCapture);
      const q = b || { x: C.PAINT.bays[0].x, z: 8 };
      go('booth' + (b ? b.index : 'w'), [...wheels(W(q.x, 4.6)), ...(b ? [W(q.x, 1), W(q.x, -3)] : [])], { near: 0.4, pass: 1.1 }); return true;
    }
    if (st.needsPolish()) {
      if (st.polishing()) {
        if (Math.hypot(me.pos.x - v.pos.x, me.pos.z - v.pos.z) > 4) { foot('pol', W(v.pos.x + 1.8, v.pos.z)); return true; }
        const D = p.model.dims, sides = r.gloss || [0, 0, 0, 0], i = [1, 0, 3, 2].find((k) => sides[k] < 1), s = Math.sin(v.yaw), c = Math.cos(v.yaw);
        const lx = [0, 1, 0, -1][i] * (D.width / 2 + 0.6), lz = [1, 0, -1, 0][i] * (D.length / 2 + 0.6), dx = me.pos.x - v.pos.x, dz = me.pos.z - v.pos.z, ax = dx * c - dz * s, az = dx * s + dz * c;
        const wv = (a, b2) => W(v.pos.x + a * c + b2 * s, v.pos.z - a * s + b2 * c), cs = Math.abs(ax) > D.width / 2 + 0.3 ? Math.sign(lz) : Math.sign(az) || 1, corner = wv((ax || 1) > 0 ? D.width / 2 + 0.7 : -D.width / 2 - 0.7, cs * (D.length / 2 + 0.7));
        const far = i % 2 ? Math.sign(ax) !== Math.sign(lx) || Math.abs(ax) < D.width / 2 : Math.sign(az) !== Math.sign(lz) || Math.abs(az) < D.length / 2;
        const goal = i % 2 ? wv(lx, Math.sin(bot.t * 1.6) * D.length * 0.35) : wv(Math.sin(bot.t * 2) * D.width * 0.3, lz);
        const next = i % 2 ? wv(Math.sign(lx) * (D.width / 2 + 0.7), (az > 0 ? 1 : -1) * (D.length / 2 + 0.7)) : corner;
        bot.key = ''; if (far && Math.hypot(next.x - me.pos.x, next.z - me.pos.z) > 0.3 && Math.max(Math.abs(ax) - D.width / 2, Math.abs(az) - D.length / 2) < 2.5) steer(next.x, next.z, 0.05); else steer(goal.x, goal.z, 0.12);
        return true;
      }
      if (!inIt) return enter();
      const b = st.polishBays()[0];
      if (b.id === 'lot') { if (Math.hypot(v.pos.x - b.x, v.pos.z - b.z) < 0.9) { halt(); return true; } go('home', wheels(W(b.x + 0.3, b.z)), { near: 0.3, slow: 2.5, pass: 1.6 }); return true; }
      if (Math.hypot(v.pos.x - b.x, v.pos.z - b.z) < 1.1) { halt(); return true; }
      go('tt', wheels(W(26, -21)).concat(W(33.5, -23.4), W(34, -27), W(b.x, b.z)), { near: 0.3, slow: 2.5, pass: 1.5 }); return true;
    }
    if (r.done && bot.sell) {
      if (!inIt) return enter();
      const K = C.PROJECT.kerb;
      if (Math.abs(v.pos.x - K.x) < 1.6 && Math.abs(v.pos.z - K.z) < 1.4) { halt(); return true; }
      go('sale', wheels(W(-20, -21.4)).concat(W(K.x + 4, K.z + 0.9), W(K.x, K.z + 0.4)), { near: 0.3, slow: 2, pass: 1.6 }); return true;
    }
    void show; void EXIT; void dt;
    return false;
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
