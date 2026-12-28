// A player for the Platinum Club: steers the real joystick (stub-input.mjs). It drives to a gold lift, brings the gold cases, repairs, walks the polish
// round and takes the tray. What it does is switched on one by one: createClubBot(G, { drive, fix, polish, tray, bump, still })
//   bump: hits a wall on the way first; still: polishes standing at each side instead of in one flowing round.
export function createClubBot(G, opts = {}) {
  const { stick } = G, V = G.C.VIP, T = V.turntable, bot = { opts: { drive: true, fix: true, polish: true, tray: true, bump: false, still: false, home: { x: 38.4, z: 1.6 }, ...opts }, mode: '', bumped: null };
  let loop = null, think = 0, react = 0.3, last = '', stuck = 0, side = 1, lx = 0, lz = 0;
  const fac = () => G.ctx.facilities.vip, halt = () => { stick.x = stick.z = stick.mag = 0; };
  const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2];
  /** Is a circle of radius R free here? */
  function free(x, z, R, own) {
    for (const c of G.ctx.capsules) { if (c.owner === own) continue; const sx = c.bx - c.ax, sz = c.bz - c.az, k = Math.max(0, Math.min(1, ((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); if (Math.hypot(x - c.ax - sx * k, z - c.az - sz * k) < R + c.r) return false; }
    for (const b of G.ctx.obstacles) if (Math.hypot(x - Math.max(b.minX, Math.min(b.maxX, x)), z - Math.max(b.minZ, Math.min(b.maxZ, z))) < R) return false;
    return true;
  }
  function steer(x, z, { near = 0.15, R = 0.37, own = null, mag = 1, eyes = true } = {}) {
    const p = own ? own.pos : G.ctx.player.pos, d = Math.hypot(x - p.x, z - p.z);
    if (d < near) { halt(); return true; }
    const a0 = Math.atan2(x - p.x, z - p.z); let a = a0;
    if (eyes) for (const t of TURNS) { let ok = true; for (let q = 0.3; q <= Math.min(d, own ? 1.8 : 0.9) && ok; q += 0.3) ok = free(p.x + Math.sin(a0 + t * side) * q, p.z + Math.cos(a0 + t * side) * q, R, own); if (ok) { a = a0 + t * side; break; } }
    stick.x = Math.sin(a); stick.z = Math.cos(a); stick.mag = Math.min(mag, 0.3 + d * 1.2);
    return false;
  }
  function drive(car) {
    const f = fac(), p = car.pos, bays = f.bays.active.filter((b) => b.canCapture).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), b = bays[0];
    if (bot.opts.bump && bot.bumped !== car) { if (car.stars.careful === false) bot.bumped = car; else { stick.x = p.z > 3 ? 0.5 : 1; stick.z = p.z > 3 ? -1 : -0.25; stick.mag = 1; return; } }      // into the wall beside the carpet
    if (!b) { if (p.z > 2) steer(39.4, 0.9, { own: car, R: 0.9, mag: 0.5 }); else halt(); return; }
    if (p.z > 2.6 && p.x > b.x + 0.8) steer(39.7, 1.1, { own: car, R: 0.9, mag: 0.75 }); else if (Math.abs(p.x - b.x) > 0.6) steer(b.x, 0.7, { own: car, R: 0.9, mag: 0.8 }); else steer(b.x, b.z, { own: car, R: 0.9, mag: 0.8, eyes: false });
  }
  /** Round the car on the turntable, half a metre from the paint. */
  function polish(car) {
    const D = car.model.dims, X = D.width / 2 + 0.52, Z = D.length / 2 + 0.52, p = G.ctx.player.pos, P = [[-X, -Z], [0, -Z], [X, -Z], [X, 0], [X, Z], [0, Z], [-X, Z], [-X, 0]].map(([x, z]) => ({ x: car.pos.x + x, z: car.pos.z + z }));
    if (bot.opts.still) {
      const i = car.fac.table.left, q = [P[1], P[7], P[5], P[3]][i];                    // the car's nose is to the north: front, left = west, back, right = east
      const j = P.reduce((m, r, n) => (Math.hypot(r.x - p.x, r.z - p.z) < Math.hypot(P[m].x - p.x, P[m].z - p.z) ? n : m), 0), k = P.indexOf(q);
      const dir = (k - j + 8) % 8 <= 4 ? 1 : -1, next = Math.hypot(q.x - p.x, q.z - p.z) < 1.2 ? q : P[(j + dir + 8) % 8];
      if (steer(next.x, next.z, { near: 0.25, eyes: false })) halt(); return;
    }
    if (loop?.car !== car) { const j = P.reduce((m, r, n) => (Math.hypot(r.x - p.x, r.z - p.z) < Math.hypot(P[m].x - p.x, P[m].z - p.z) ? n : m), 0); loop = { car, i: j }; }
    if (Math.hypot(P[loop.i].x - p.x, P[loop.i].z - p.z) < 0.45) loop.i = (loop.i + 1) % 8;
    const q = P[loop.i]; steer(q.x, q.z, { near: 0.05, eyes: Math.hypot(q.x - p.x, q.z - p.z) > 2, mag: 1 }); stick.mag = 1;
  }
  function fix() {
    const f = fac(), pl = G.ctx.player, bays = f.bays.active.filter((b) => b.isWorkable()).sort((a, b) => a.car.patience - b.car.patience);
    for (const b of bays) {
      const need = b.car.jobs.filter((j) => j.state === 'need' && !j.incoming).length, open = b.car.jobs.filter((j) => j.state === 'need' && !j.incoming && !j.claim).length, hold = pl.stack.countOf('premium', true), st = f.stations.get('premium');
      if (open > hold && hold < pl.capacity() && !(hold && st.stack.ready === 0)) { steer(st.zonePos.x, st.zonePos.z, { near: 0.2 }); return true; }
      if ((need && hold) || b.car.firstReady() || b.car.jobs.some((j) => j.incoming)) { steer(b.workPos.x + 0.2, b.workPos.z, { near: 0.2 }); return true; }
    }
    return false;
  }
  bot.step = (dt) => {
    const f = fac(), pl = G.ctx.player, o = bot.opts, p = pl.driving ? pl.car.pos : pl.pos;
    if (!f) return;
    if (stick.mag > 0 && Math.hypot(p.x - lx, p.z - lz) < 0.5 * dt) { stuck += dt; if (stuck > 0.8) { side = -side; stuck = 0; } } else stuck = Math.max(0, stuck - dt);
    lx = p.x; lz = p.z;
    if (pl.mode === 'driving' && pl.car.fac === f) { bot.mode = 'drive'; drive(pl.car); return; }
    if (pl.mode !== 'foot') { halt(); think = react; return; }
    if ((think -= dt) > 0) { halt(); return; }
    const set = (m) => { bot.mode = m; if (m !== last) { last = m; think = react; halt(); } };
    if (o.polish && f.table.phase === 'polish' && !(o.finishOnly && !f.table.waits)) { set('polish'); if (think <= 0) polish(f.table.car); return; }
    if (o.tray && f.tray.amount > 0 && !f.bays.active.some((b) => b.isWorkable())) { set('tray'); if (think <= 0) steer(V.tray.x - 0.9, V.tray.z, { near: 0.3 }); return; }
    if (o.fix && fix()) { bot.mode = 'fix'; return; }
    const c = f.cars.lane[0];
    if (o.drive && c && f.cars.isWaiting(c) && f.bays.freeCount() > 0) { set('fetch'); if (think <= 0) steer(c.pos.x + 0.2, c.pos.z + V.queuePickupOffsetZ, { near: 0.25 }); return; }
    set('home'); if (think <= 0) steer(o.home.x, o.home.z, { near: 0.4 });
  };
  return bot;
}
/** Tests may use the town preset with the club, with only these pieces of its chain. */
export async function clubSave(presetSave, pieces = [], preset = 'late') {
  const s = await presetSave(preset);
  s.town.props.vip = 1; s.town.unlocked = s.town.unlocked.filter((id) => !id.startsWith('vip_')).concat(pieces); s.town.managers = s.town.managers.filter((m) => m !== 'vip');
  return s;
}
