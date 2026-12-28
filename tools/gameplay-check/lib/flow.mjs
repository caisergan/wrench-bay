// Nothing waits for ever: the watchdog of the long runs (only in the checks, the game has none).
//   const f = flow(G);  G.step(900, 1 / 30, (dt) => { f(dt); bot.step(dt); });  f.ok(t, 'late');
// f.dry     longest time (s) in which the garage finished no car although cars waited for a lift or stood on one
// f.wedged  longest time (s) somebody at a wheel pushed the stick and got nowhere (0.3 m in all)
// f.inside  seconds in which somebody else's car was more than 0.2 m in the (round) car at the player's wheel, on the lot; f.deepest m, f.whom
// f.thrown  the farthest (m) the car at the player's wheel went in one frame beyond what it can drive (pushed, or slipped out of somebody)
const say = (c) => `${c.mode} (${c.pos.x.toFixed(1)}, ${c.pos.z.toFixed(1)})`;

const toCap = (x, z, c) => { const sx = c.bx - c.ax, sz = c.bz - c.az, t = Math.max(0, Math.min(1, ((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); return Math.hypot(x - c.ax - sx * t, z - c.az - sz * t); };
const FAST = 13;      // m/s: nobody at a wheel is faster than that
export function flow(G, { id = 'garage' } = {}) {
  let held = null, since = 0, push = 0, ax = 0, az = 0, body = null, bx = 0, bz = 0;
  const f = (dt) => {
    const fac = G.ctx.facilities[id], pl = G.ctx.player; if (!fac) return;
    const busy = fac.cars.lane.some((c) => c.mode === 'queued') || fac.bays.list.some((l) => l?.car);
    since = busy ? since + dt : 0;
    if (since > f.dry) { f.dry = since; if (since > 30 && since - dt <= 30) f.at = `from ${(G.time - 30).toFixed(0)} s on: player ${pl.mode} (${pl.pos.x.toFixed(1)}, ${pl.pos.z.toFixed(1)}), ${fac.cars.list.filter((c) => c.mode !== 'lift').map(say).join(', ')}`; }
    const at = pl.mode === 'driving' && !pl.car?.ownWay?.rides ? pl.car.pos : pl.mode === 'vehicle' ? pl.vehicle.pos : null;
    // (a lift takes the car in one smooth movement of its own: that is mode 'snap')
    if (at && body === at && (pl.mode === 'vehicle' || pl.car.mode === 'driven')) { const far = Math.hypot(at.x - bx, at.z - bz) - FAST * dt; if (far > f.thrown) { f.thrown = far; f.who = `${pl.mode} from ${bx.toFixed(2)}, ${bz.toFixed(2)} to ${at.x.toFixed(2)}, ${at.z.toFixed(2)} at ${G.time.toFixed(1)} s`; } } body = at; if (at) { bx = at.x; bz = at.z; }
    if (!at || G.stick.mag < 0.3 || Math.hypot(at.x - ax, at.z - az) > 0.3) { push = 0; if (at) { ax = at.x; az = at.z; } } else push += dt;
    const own = pl.mode === 'driving' && pl.car?.mode === 'driven' && !pl.car.ownWay && !pl.car.pushStep ? pl.car : null; if (own && own === held) { let m = 0, w = null; for (const c of G.ctx.capsules) if (c.owner !== own && c.owner?.mode !== 'driven') { const d = 0.85 + c.r - toCap(at.x, at.z, c); if (d > m) { m = d; w = c.owner; } } if (m > 0.2) { f.inside += dt; if (m > f.deepest) { f.deepest = m; f.whom = `${w?.mode || w?.kind || '?'} at (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) t ${G.time.toFixed(0)}`; } } } held = own;
    if (push > f.wedged) { f.wedged = push; f.where = `${pl.mode} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) at ${G.time.toFixed(0)} s`; }
  };
  Object.assign(f, { inside: 0, deepest: 0, whom: '', dry: 0, wedged: 0, thrown: 0, who: '', at: '', where: '', cars: 0 });
  f.off = G.events.on('car:repaired', (e) => { if (e.facility === id) { since = 0; f.cars++; } });
  /** The three checks every long run ends with. */
  f.ok = (t, name, { dry = 60, wedged = 8 } = {}) => {
    t.ok(`${name}: never ${dry} s without a finished car while cars wait`, f.dry < dry, `longest ${f.dry.toFixed(0)} s, ${f.cars} cars ${f.dry < dry ? '' : f.at}`);
    t.ok(`${name}: whoever sits at a wheel gets on`, f.wedged < wedged, `longest ${f.wedged.toFixed(1)} s ${f.wedged < wedged ? '' : f.where}`);
    t.ok(`${name}: nobody's car is thrown`, f.thrown < 0.06, `${f.thrown.toFixed(2)} m in one frame ${f.thrown < 0.06 ? '' : f.who}`);
  };
  return f;
}
