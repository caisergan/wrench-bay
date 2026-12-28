// Nobody drives by themselves: whenever a car or a truck moves on its own wheels, somebody sits behind the glass. A rescue from the call to the
// lane, the tow truck backing into its shed, cars that come, are parked, washed and leave.
// The owner stays in until the car is first in the lane or somebody comes for it; off the lift a yard hand (HAND) drives. Nobody is in two places at once.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { stageSave } from './specials.mjs';

export async function atTheWheel(t) {
  const G = await bootGame(await stageSave('town'), { env: true }), empty = {}, seen = {}, watch = new Map();
  // setDriver(null) = nobody there: listen at every model
  const listen = (o) => { if (watch.has(o)) return; const m = o.model, set = m.setDriver, w = { on: null }; watch.set(o, w); if (!set) { w.on = true; return; } m.setDriver = (c = null, ...a) => { w.on = c !== null && c !== undefined; w.col = c; return set.call(m, c, ...a); }; };
  let twice = 0, whoT = ''; const { HAND, shirtOf } = await src('game/getin.js');
  const look = (dt) => {
    for (const o of [...G.ctx.allCars, ...G.ctx.vehicles.list]) {
      listen(o); const w = watch.get(o); if (w.on === null || o.mode === 'snap' || o.mode === 'lift') continue;       // not told yet since the check began
      const own = o.owner; if (w.on && !['valet', 'driven', 'boarding'].includes(o.mode) && own?.group?.visible && ['toLounge', 'lounge', 'toCurb', 'toCar'].includes(own.state) && w.col === shirtOf(o.ownerLook) && w.col !== HAND) { twice++; whoT = `${o.mode} ${own.state}`; }
      const v = o.px === undefined ? 0 : Math.hypot(o.pos.x - o.px, o.pos.z - o.pz) / dt; o.px = o.pos.x; o.pz = o.pos.z;
      if (v > 0.4 && v < 30) { const k = `${o.id === 'tow' ? 'truck' : 'car'} ${o.mode}`; seen[k] = (seen[k] || 0) + dt; if (!w.on) empty[k] = (empty[k] || 0) + dt; }
    }
  };
  // ---- a rescue by the player: call, hook, tow, drop. The steps in between are driven by the script of the check
  const R = G.ctx.rescue, T = G.ctx.vehicles.get('tow'), pl = G.ctx.player;
  G.step(8, 1 / 30, look); G.game.rescue?.('h3'); G.step(3, 1 / 30, look);
  G.game.drive('tow'); G.step(3, 1 / 30, look); listen(T);
  const call = R.calls[0], cars = G.ctx.cars; let got = null;
  if (call && pl.mode === 'vehicle') {
    const P = call.hookPose || null; const s = call.spot, f = { x: Math.sin(s.yaw), z: Math.cos(s.yaw) };
    for (const back of [3.6, 3.9, 4.2, 4.6, 5]) { if (call.state !== 'waiting') break; T.pos.set(P?.x ?? s.x + f.x * back, 0, P?.z ?? s.z + f.z * back); T.yaw = pl.drive.vYaw = s.yaw; pl.drive.dSpeed = 0; T.wasMoving = true; G.step(1.2, 1 / 30, look); }
    G.step(25, 1 / 30, (dt) => { look(dt); return call.state === 'towing'; }); G.step(1, 1 / 30, look);
    if (call.state === 'towing') { const d = G.C.RESCUE.drop; T.pos.set(d.x, 0, d.z); T.yaw = pl.drive.vYaw = d.yaw; pl.drive.dSpeed = 0; call.tow?.snap?.(); T.wasMoving = true; G.step(20, 1 / 30, (dt) => { look(dt); got ||= cars.list.find((c) => c.rescue); return !!got; }); }
  }
  t.ok('the rescue was driven to the drop zone', !!got, `call ${call?.state}, player ${pl.mode}`);
  if (got) {
    let sat = null, t0 = G.time; G.step(40, 1 / 30, (dt) => { look(dt); if (got.mode === 'arriving' && sat === null) sat = G.time - t0; return got.mode === 'queued' && !got.path.length && !!got.owner; });
    t.ok('its owner drives it into the lane and gets out there', got.mode === 'queued' && !!got.owner && sat !== null && sat < 9, `${got.mode}, sets off ${sat?.toFixed(1)} s after the drop`);
  }
  // ---- home with the truck: into the shed with somebody at the wheel
  const b = G.C.TOWN.parking.find((x) => x.id === 'home'); if (pl.mode === 'vehicle') { T.pos.set(b.x, 0, b.z); T.yaw = pl.drive.vYaw = 0; pl.drive.dSpeed = 0; }
  let t1 = G.time, out = 0; G.step(60, 1 / 30, (dt) => { look(dt); if (pl.onFoot && !out) out = G.time; return T.bay === 'shed' && T.mode === 'parked'; });
  t.ok('the truck backs into its shed', T.bay === 'shed' && T.mode === 'parked', `${(G.time - out).toFixed(0)} s after the player got out`);
  G.step(20, 1 / 30, look); t.ok('... and nobody is left in it or beside it', !T.hand && !T.handInside);
  t.ok('the player can take it again', G.game.drive('tow') && (G.step(4, 1 / 30, look), pl.mode === 'vehicle'), pl.mode);
  G.step(60, 1 / 30, look);
  t.ok('nobody is behind the glass and on foot at the same time', !twice, `${twice} frames, ${whoT}`);
  t.ok('nobody missing: cars that come, roll up, leave the lift, are parked, washed, rescued or leave town, and the truck', !Object.keys(empty).length && Object.keys(seen).length > 4, JSON.stringify(Object.keys(empty).length ? empty : Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, Math.round(v) + ' s']))));
}

/** The player sits in a customer's car and one lift is free: it stays theirs, whoever else wants one, for as long as they like (nobody can be left sitting
 *  in a car that has nowhere to go). Nobody repairs, so no other lift ever becomes free. withWhom: what else is waiting for a lift in that moment. */
const kept = (cases) => async (t) => {
  for (const [name, wants] of cases) {
    const s = await stageSave('late'); s.unlocked = s.unlocked.filter((id) => !/^mechanic/.test(id)); s.town.classics = []; s.town.project = s.town.show = null;
    s.town.props = { wash: s.town.props.wash, lounge: s.town.props.lounge, junkyard: 1, tow: wants.tow ? 3 : 2 };
    if (wants.wreck) s.town.project = { uid: 1, id: 'hotrod', hex: 0x7fa6a8, at: 'lot', jobs: ['tire', 'oil', 'battery'].map((k) => ({ t: k, s: 0 })), runs: false, paint: null, cans: 0, gloss: null, done: false };
    const G = await bootGame(s), fac = G.ctx.facilities.garage, bays = fac.bays, pl = G.ctx.player, still = () => { G.stick.mag = 0; }; pl.teleport(-1, 5.6);
    let car = null, seen = 0; G.step(1); while (wants.tow && !G.game.rescue) await new Promise((r) => { setTimeout(r, 100); });      // (rescue.js hangs its helpers in a moment later)
    // the valet fills the lifts; in the very frame in which one is left the player gets in
    G.step(120, 1 / 30, () => {
      still(); if (bays.freeCount() !== 1) return false; car = fac.cars.lane.find((c) => fac.cars.isWaiting(c) && !c.claim);
      if (!car) return false; if (wants.special && !G.ctx.specials.current) G.game.special(wants.special); if (wants.tow) G.game.rescue('h3');
      return pl.enterCar(car);
    });
    t.ok(`${name}: the player gets in while one lift is left`, pl.driving && pl.car === car && bays.freeCount() === 1, `${pl.mode}, ${bays.freeCount()} free, valet ${!!fac.staff.valet}`);
    let least = 9, lane = 0, drops = 0; const off = G.events.on('rescue:done', () => { drops++; });
    G.step(wants.tow ? 130 : 45, 1 / 30, () => { still(); least = Math.min(least, bays.freeCount()); lane = Math.max(lane, fac.cars.lane.length); if (wants.special && G.ctx.specials.current) seen = 1; if (wants.tow && G.ctx.rescue.calls.some((c) => c.state === 'towing' && G.ctx.vehicles.get('tow').pos.x > -14 && G.ctx.vehicles.get('tow').pos.z < 8)) seen = 1; if (wants.wreck && G.ctx.project.car) seen = 1; return false; }); off?.();
    if (Object.keys(wants).length) t.ok(`${name}: the other one is really there`, !!seen);
    t.ok(`${name}: it stays free while they sit there`, least === 1 && pl.mode === 'driving', `${least} free, ${lane} cars in the lane, ${pl.mode}`);
    const bot = createBot(G), t0 = G.time; G.step(30, 1 / 30, (dt) => { bot.step(dt); return !pl.driving; }); G.step(2, 1 / 30, still);
    t.ok(`${name}: they drive onto it and get out`, car.lift && pl.onFoot, `${car.mode}, ${pl.mode}, ${(G.time - t0).toFixed(0)} s`);
  }
};
export const liftKept = kept([['valet', {}], ['a wreck on the lot', { wreck: true }], ['express job', { special: 'express' }]]);
export const liftKept2 = kept([['a towed car', { tow: true }], ['mystery job', { special: 'mystery' }], ['star customer', { special: 'star' }]]);

/** One lift, no crew: the player fetches the next car while the last one still backs off the lift, and drives straight at it. Neither waits for the other. */
export async function liftMeets(t) {
  const s = await stageSave('start'), G = await bootGame(s), fac = G.ctx.facilities.garage, pl = G.ctx.player, bot = createBot(G, { work: true }), times = []; let car = null, since = 0, longest = 0;
  G.state.unlocked = G.state.unlocked.filter((id) => !/mechanic|valet/.test(id));
  G.step(420, 1 / 30, (dt) => {
    const out = fac.bays.list.find((b) => b?.free && b.outgoing?.mode === 'reversing');
    if (out && pl.onFoot && !car) { const c = fac.cars.lane.find((q) => fac.cars.isWaiting(q)); if (c && pl.enterCar(c)) { car = c; since = G.time; } }
    if (car && !pl.driving) { times.push(G.time - since); car = null; }
    if (car) longest = Math.max(longest, G.time - since);
    bot.step(dt); return false;
  });
  t.ok('a car backs off the only lift, the next one waits right behind it', times.length > 3 && longest < 25, `${times.length} times, longest ${longest.toFixed(1)} s, ${fac.bays.active.length} lift(s)`);
}
