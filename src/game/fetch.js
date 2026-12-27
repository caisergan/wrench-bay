// Somebody brings a car home that the player left standing in town (special jobs): a runner from the garage comes along the road, the
// player gets out, the runner takes the wheel and drives it back over the streets (way.js) to the boss spot, then walks off.
//   seated: somebody sits in it already (it has just been backed out of a bay): only the way home
//   const f = fetchCar(ctx, car, { onHome, onCancel, seated }); f.update(dt); f.dispose()
import { LAYOUT, PLAYER } from '../config.js';
import { findWay } from './way.js';
import { createCharacter, valetLook } from '../models/index.js';
import { getIn, getOut, beside, DOOR } from './getin.js';
import { Walker } from './walker.js';
import { detach } from './util.js';

const SPOT = LAYOUT.bossSpot;
const OUT = LAYOUT.carExit[0], GATE = { x: LAYOUT.carEntry[0].x, z: LAYOUT.bossLaneZ }, LOT = [{ x: SPOT.x - 2.4, z: LAYOUT.bossLaneZ }, { x: SPOT.x, z: SPOT.z + 2.4 }, { x: SPOT.x, z: SPOT.z }];
/** Home over the streets, round everything solid, onto the lot from the west like the special customers: along the free strip between the two lanes, and over the exit lane in one go (it asks first: crossing.js). */
const wayHome = (ctx, from) => {
  const x = from.x, z = from.z; let way;
  if (x > GATE.x && x < LOT[0].x - 1 && z > 3.9 && z < GATE.z + 1.4) way = LOT;
  // (left in the exit lane or at its end: out with the others and round, never against them)
  else if (x > LAYOUT.bounds.minX && x < OUT.x - 0.5 && z > 0.8 && z < GATE.z + 1.4) { const on = { x: OUT.x, z: 5 }; way = [...(x < LAYOUT.pickupStop.x - 0.5 ? [LAYOUT.pickupStop] : []), OUT, ...(findWay(ctx, on, GATE) || [GATE]), ...LOT]; }
  else way = [...(findWay(ctx, from, GATE) || [GATE]), ...LOT];
  return way.map((p) => ({ x: p.x, z: p.z }));
};
/** The point `d` metres along a way and what comes before it, from there back to the start. */
function backFrom(route, d) {
  const out = []; let left = d;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], l = Math.hypot(b.x - a.x, b.z - a.z);
    out.unshift(a);
    if (l >= left) { out.unshift({ x: a.x + (b.x - a.x) * left / l, z: a.z + (b.z - a.z) * left / l }); return out; }
    left -= l;
  }
  out.unshift(route[route.length - 1]); return out;
}

export function fetchCar(ctx, car, { onSeat = null, onHome, onCancel = null, seated = false }) {
  const pl = ctx.player, way = backFrom([{ x: car.pos.x, z: car.pos.z }, ...wayHome(ctx, car.pos)], 13), w = new Walker(createCharacter(valetLook()), 5.2), start = way.shift();
  w.pos.set(start.x, 0, start.z); ctx.root.add(w.group);
  const mover = { pos: w.pos, radius: 0.3, ped: true, ignore: car, hidden: false }; ctx.movers.push(mover);
  let state = 'run', done = false, asked = false;
  const door = () => beside(car.pos, car.yaw, 1.15, 0);
  w.path = [...way.slice(0, -1), door()];
  function gone() { if (done) return; done = true; const i = ctx.movers.indexOf(mover); if (i >= 0) ctx.movers.splice(i, 1); detach(w.group); }
  function drive() {
    state = 'drive'; mover.hidden = true; w.group.visible = false; car.mode = 'valet';
    car.setPath(wayHome(ctx, car.pos), { restYaw: Math.PI, maxSpeed: 7 }); asked = car.wentOver = false;
    car.onArrive = () => onHome(self);
    ctx.sfxAt('engine', car.pos);
  }
  const self = {
    get state() { return state; }, get done() { return done; },
    update(dt) {
      if (done) return;
      if (state === 'seat' || state === 'out') { w.ch.update(dt, 0); return; }
      if (state === 'drive') { w.pos.set(car.pos.x, 0, car.pos.z); if (!asked && car.path.length <= LOT.length && car.pos.x > GATE.x + 0.4) { car.sys.cross.done(car); asked = car.asks = true; } return; }      // (whatever ground it still holds from backing out of a booth is not this one)
      const idle = w.step(dt), d = door(), near = Math.hypot(w.pos.x - d.x, w.pos.z - d.z);
      mover.hidden = idle;
      if (state === 'run') {
        if (pl.car === car && car.speed > PLAYER.stillSpeed) { state = 'off'; w.speed = 2.6; w.path = [start]; onCancel?.(); return; }      // the player drives on after all
        if (near < 1.6 && pl.car === car) pl.stepOut('R');
        if (idle && pl.car !== car && pl.mode !== 'exiting') {
          state = 'seat'; car.mode = 'boarding'; car.claim = 'valet'; onSeat?.();
          getIn(w, car.model, { side: 'L', time: DOOR.staff, onDone: drive });
        }
      } else if (state === 'off' && idle) gone();
    },
    /** The car stands: out by the right door and away along the pavement. */
    alight() {
      state = 'out'; w.group.visible = true;
      getOut(w, car.model, { side: 'R', time: DOOR.staffOut, onDone: () => { state = 'off'; w.speed = 3; w.path = [{ x: 5.4, z: 3.9 }, { x: 10.2, z: 3.9 }, { x: 10.2, z: 11.4 }, { x: 21, z: 11.4 }]; } });
    },
    dispose: gone,
  };
  if (seated) drive();
  return self;
}
