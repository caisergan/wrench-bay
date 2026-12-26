// Nothing waits for ever: the watchdog of the long runs (only in the checks, the game has none).
//   const f = flow(G);  G.step(900, 1 / 30, (dt) => { f(dt); bot.step(dt); });  f.ok(t, 'late');
// f.dry     longest time (s) in which the garage finished no car although cars waited for a lift or stood on one
// f.wedged  longest time (s) somebody at a wheel pushed the stick and got nowhere (0.3 m in all)
const say = (c) => `${c.mode} (${c.pos.x.toFixed(1)}, ${c.pos.z.toFixed(1)})`;

export function flow(G, { id = 'garage' } = {}) {
  let since = 0, push = 0, ax = 0, az = 0;
  const f = (dt) => {
    const fac = G.ctx.facilities[id], pl = G.ctx.player; if (!fac) return;
    const busy = fac.cars.lane.some((c) => c.mode === 'queued') || fac.bays.list.some((l) => l?.car);
    since = busy ? since + dt : 0;
    if (since > f.dry) { f.dry = since; if (since > 30 && since - dt <= 30) f.at = `from ${(G.time - 30).toFixed(0)} s on: player ${pl.mode} (${pl.pos.x.toFixed(1)}, ${pl.pos.z.toFixed(1)}), ${fac.cars.list.filter((c) => c.mode !== 'lift').map(say).join(', ')}`; }
    const at = pl.mode === 'driving' && !pl.car?.ownWay?.rides ? pl.car.pos : pl.mode === 'vehicle' ? pl.vehicle.pos : null;
    if (!at || G.stick.mag < 0.3 || Math.hypot(at.x - ax, at.z - az) > 0.3) { push = 0; if (at) { ax = at.x; az = at.z; } } else push += dt;
    if (push > f.wedged) { f.wedged = push; f.where = `${pl.mode} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) at ${G.time.toFixed(0)} s`; }
  };
  Object.assign(f, { dry: 0, wedged: 0, at: '', where: '', cars: 0 });
  f.off = G.events.on('car:repaired', (e) => { if (e.facility === id) { since = 0; f.cars++; } });
  /** The two checks every long run ends with. */
  f.ok = (t, name, { dry = 60, wedged = 8 } = {}) => {
    t.ok(`${name}: never ${dry} s without a finished car while cars wait`, f.dry < dry, `longest ${f.dry.toFixed(0)} s, ${f.cars} cars ${f.dry < dry ? '' : f.at}`);
    t.ok(`${name}: whoever sits at a wheel gets on`, f.wedged < wedged, `longest ${f.wedged.toFixed(1)} s ${f.wedged < wedged ? '' : f.where}`);
  };
  return f;
}
