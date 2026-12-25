// Nobody drives by themselves: whenever a car or a truck moves on its own wheels, somebody sits behind the glass. A rescue from the call to the
// lane, the tow truck backing into its shed, cars that come, are parked, washed and leave.
// The owner stays in until the car is first in the lane or somebody comes for it; off the lift a yard hand (HAND) drives. Nobody is in two places at once.
import { bootGame, src } from '../lib/world.mjs';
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
