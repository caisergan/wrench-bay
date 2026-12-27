// The exit lane is a crossing. One rule for everybody who drives over it (the valet, the player) or backs into it (a car off its lift):
//   you go when all the ground you need is free, so you get right through and never stand on it;
//   the cars in the exit lane stop before ground that somebody has asked for (whoever is on it already drives on, off it).
// So nobody waits in a ring: whoever asks waits only for cars further down the exit lane, and those drive off at its end. Nobody waits for the one
// who asked first, only for the one who goes: his ground is free by then. And between the two lanes nobody ever stops, the player always gets out there.
import { CAR } from '../config.js';
import { gapTo } from './room.js';

const R = CAR.width / 2, HALF = (CAR.length - CAR.width) / 2, AIR = 0.03, LOOK = 5;      // AIR: nearer than that to the ground is on it (for the one who asks and for the one in the lane alike, or both wait)
const GIVEN = 3, LEFT = 10, PARKED = 8;      // s without getting on: the ground is kept that long for the player at a wheel; then the car counts as left standing; s of waiting for something else that stands there: one goes round it (cars.js)
const FLOW = new Set(['toPickup', 'waitOwner', 'washWait', 'washDrive', 'exiting', 'reversing', 'valet', 'offerIn']), ASKS = new Set(['valet', 'reversing', 'offerIn', 'ride']);      // FLOW: they drive on by themselves; ASKS: modes in which a car asks (cars.js, specials.js)

/** Two capsules: metres of air between them (the short one is a car, three places of it are enough). */
const air = (car, way) => {
  let d = Math.min(gapTo(way.ax, way.az, car), gapTo(way.bx, way.bz, car)) - way.r;
  for (const t of [0, 0.5, 1]) d = Math.min(d, gapTo(car.ax + (car.bx - car.ax) * t, car.az + (car.bz - car.az) * t, way) - car.r);
  return d;
};

export function createCrossing(ctx, fac) {
  const list = [], _far = { ax: 0, az: 0, bx: 0, bz: 0, r: R }, _q = { x: 0, z: 0 };
  const _on = { ax: 0, az: 0, bx: 0, bz: 0, r: R }, later = (w) => { const x = w.bx - w.ax, z = w.bz - w.az, l = Math.hypot(x, z) || 1, d = Math.min(1, l); _on.ax = w.ax + (x / l) * d; _on.az = w.az + (z / l) * d; _on.bx = w.bx; _on.bz = w.bz; _on.r = w.r; return _on; };
  const find = (car) => list.find((k) => k.car === car);
  const laid = (pts, r = R) => pts.slice(1).map((p, i) => ({ ax: pts[i].x, az: pts[i].z, bx: p.x, bz: p.z, r }));
  /** Everybody's real shape; whoever drives also needs the metres he brakes in. */
  function free(k) {
    for (const o of list) if (o !== k && o.go && o.way.some((a) => k.way.some((b) => air(a, b) < 0 || air(b, a) < 0))) return false;
    for (const c of ctx.capsules) {
      const o = c.owner; if (o === k.car || (k.wheel && (o?.asks || !FLOW.has(o?.mode))) || (ctx.player.standT > LEFT && (o === ctx.player.car || o === ctx.player.vehicle)) || (k.t > PARKED && !FLOW.has(o?.mode) && !(Math.abs(o?.speed || 0) > 0.3))) continue; let s = c; const v = o?.fac && o.mode !== 'driven' && !o.reverse ? o.speed : 0;
      if (v > 0.5) { const d = v * v / 9 + 0.3; _far.ax = c.ax; _far.az = c.az; _far.bx = c.bx + Math.sin(o.yaw) * d; _far.bz = c.bz + Math.cos(o.yaw) * d; s = _far; }
      // (the player leans on him where he stands: that is in his way only if it still is a metre on. Or he waits for them, and they for him)
      const lean = (o === ctx.player.vehicle || o === ctx.player.car) && k.car.capsule && air(k.car.capsule, c) < 0.35;
      if (k.way.some((w, i) => air(s, lean && !i ? later(w) : w) < AIR)) return false;
    }
    return true;
  }
  const X = {
    list,
    /** car needs the ground along pts ({ x, z }, from where it stands). -> true = go; from then on it is its own until done(). */
    ask(car, pts) {
      let k = find(car); if (!k) list.push(k = { car, way: laid(pts), go: false, t: 0 }); else if (k.go) return true;
      return k.go = free(k);
    },
    goes: (car) => { const k = find(car); return !!k?.go && !k.via; },
    /** On its way round somebody: it has its ground and drives on, whoever else asks. */
    rounds: (car) => !!find(car)?.via,
    /** A way round somebody who was left standing (cars.js): ground of its own too, until the car is back in the lane. false = somebody else is going over it. */
    round(car, pts) {
      const way = laid(pts); if (list.some((o) => o.car !== car && o.go && o.way.some((a) => way.some((b) => air(a, b) < 0 || air(b, a) < 0)))) return false;
      X.done(car); list.push({ car, way, go: true, via: true, t: 0 }); return true;
    },
    done(car) { const i = list.findIndex((k) => k.car === car); if (i >= 0) list.splice(i, 1); },
    /** A car in the exit lane: metres it can roll on before ground somebody has asked for (99 = none). */
    rest(car, only = false) {      // only: before ground somebody is going over (not what is only asked for)
      let best = 99;
      for (const k of list) {
        if (k.car === car || (only && !k.go)) continue; if (k.way.some((w) => air(car.capsule, w) < AIR)) { if (k.go) return 0; continue; }      // (on it already: on, off it; a hand's breadth too far while somebody goes: not one further)
        for (let d = 0; d < Math.min(LOOK, best); d += 0.25) { car.wayPoint(d + HALF, _q, false); if (k.way.some((w) => gapTo(_q.x, _q.z, w) < R + 0.1)) { best = Math.max(0, d - 0.25); break; } }
      }
      return best;
    },
    /** The player at a wheel asks for the ground before the nearest free lift, as long as they get on. */
    update(dt) {
      const pl = ctx.player, car = pl?.mode === 'driving' && pl.car?.fac === fac && !pl.car.ownWay && !pl.car.pushStep ? pl.car : null;
      for (let i = list.length - 1; i >= 0; i--) { const k = list[i]; k.t += dt; if (k.wheel ? k.car !== car : k.via ? !(k.car.path[0]?.via || (k.car.mode === 'valet' && k.car.pos.z > fac.L.exitLaneZ - 2.3) || (k.car.mode === 'toPickup' && Math.abs(k.car.pos.z - fac.L.exitLaneZ) > 0.4)) : !ASKS.has(k.car.mode)) list.splice(i, 1); }
      if (!car) return;
      const p = car.pos, z = fac.L.exitLaneZ; let to = null;
      if (pl.standT < GIVEN && p.z < z + 3.4 && p.z > z - 2.4) for (const l of fac.bays.list) if (l?.canCapture && Math.abs(l.x - p.x) < Math.min(2.3, to ? Math.abs(to.x - p.x) : 9)) to = l;
      if (!to) { X.done(car); return; }
      // (the way he takes from where he is now, with his own width: whoever he leans on is on it and drives on. Only cars that leave by themselves count: not the valet who waits in the lane)
      let k = find(car); if (!k) list.push(k = { car, wheel: true, t: 0 }); const last = Math.abs(fac.L.pickupStop.x - to.x) < CAR.length + 0.1;
      k.way = laid([p, last ? { x: to.x - 0.6, z: Math.min(p.z, z) } : { x: to.x, z: Math.min(p.z, z + 2.3) }, { x: to.x, z: z - 2 }], CAR.radius + 0.05); k.go = free(k);
    },
  };
  return X;
}
