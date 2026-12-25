// A special car on the road with the player at the wheel (test drive, star customer): everybody else lets it pass.
//   const r = rightOfWay(ctx, car); r.update(dt, on); r.dispose()
// Others wait for where it will be in a moment (as for people on a crossing: no horn, never through it), and while it crosses the garage's lot
// no car backs off a lift, for LOT seconds at most.
const LOT = 8;
export function rightOfWay(ctx, car) {
  const ahead = [2.6, 5.2, 7.8].map((m) => ({ m, pos: { x: 0, y: 0, z: 0 }, radius: 0.75, ped: true, ignore: car, hidden: true })), garage = ctx.facilities.garage.cars;
  ctx.movers.push(...ahead);
  let lotT = 0, mine = false;
  return {
    update(dt, on) {
      const p = car.pos, lot = on && p.z < 11 && Math.abs(p.x) < 12, v = Math.max(0, car.speed), s = Math.sin(car.yaw), c = Math.cos(car.yaw);
      lotT = lot ? lotT + dt : 0;
      const clear = lot && lotT < LOT; if (clear !== mine) { mine = clear; garage.clearWay = clear; }
      ahead.forEach((a, i) => { a.hidden = !on || v < 1 + i * 1.8; a.pos.x = p.x + s * a.m; a.pos.z = p.z + c * a.m; });
    },
    dispose() { if (mine) garage.clearWay = false; mine = false; for (const a of ahead) { const i = ctx.movers.indexOf(a); if (i >= 0) ctx.movers.splice(i, 1); } },
  };
}
