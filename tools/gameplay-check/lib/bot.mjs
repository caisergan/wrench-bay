// A player for the checks: steers the real joystick (stub-input.mjs), walks round the lifts, carries parts, drives cars.
//   const bot = createBot(G, { work: true, specials: true, react: 0.35 });  G.step(60, 1 / 30, bot.step)
// work: repairs normal cars too. specials: takes the offers. late / wrong / leaveAlone(kind): how it plays a special (checks).
// turn: 0..1 = tries every perfect turn and hits this share of them; what it misses is a bit too early or too late.
const CROSS = [-4.2, 0, 4.2];                      // the ways between the lifts

export function createBot(G, { work = false, specials = false, drive = work, react = 0.35, late = false, wrong = false, home = { x: 0, z: 2.4 }, turn = 0 } = {}) {
  const { stick, S, C } = G;
  const L = C.LAYOUT, bot = { mode: '', opts: { work, specials, drive, late, wrong, abandon: false, turn, drv: 'smooth' } };
  let think = 0, stuck = 0, lx = 0, lz = 0, side = 1, carried = 0;
  const ctx = () => G.ctx, fac = () => G.ctx.facilities.garage;
  const halt = () => { stick.x = stick.z = stick.mag = 0; };
  function steer(x, z, near = 0.12) {
    const p = ctx().player.driving ? ctx().player.car.pos : ctx().player.pos, d = Math.hypot(x - p.x, z - p.z);
    if (d < near) { halt(); return true; }
    let dx = (x - p.x) / d, dz = (z - p.z) / d;
    if (stuck > 0.5) { const q = dx; dx = dx * 0.3 - dz * side; dz = dz * 0.3 + q * side; if (stuck > 1.1) { stuck = 0; side = -side; } }      // slide round what is in the way
    stick.x = dx; stick.z = dz; stick.mag = Math.min(1, 0.35 + d * 1.4);
    return false;
  }
  /** Walk there: between the parts wall and the forecourt only along the ways between the lifts. */
  function walk(x, z, near) {
    const p = ctx().player.pos, N = -5.75, Sz = -1.0;
    if ((p.z < -4.6 && z > -1.8) || (p.z > -1.8 && z < -4.6) || (p.z >= -4.6 && p.z <= -1.8 && (z < -4.6 || z > -1.8))) {
      const inGap = p.z > -4.6 && p.z < -1.8;                  // already between two lifts: out along this way first
      const goN = z < -3.2, cx = inGap ? CROSS.concat(-8, 8).reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a)) : CROSS.reduce((a, b) => (Math.abs(b - p.x) + Math.abs(b - x) < Math.abs(a - p.x) + Math.abs(a - x) ? b : a));
      if (Math.abs(p.x - cx) > 0.3 && (p.z < N + 0.1 || p.z > Sz - 0.1)) steer(cx, goN ? Sz + 0.25 : N - 0.1, 0.05); else steer(cx, goN ? N - 0.3 : Sz + 0.4, 0.05);
      return false;
    }
    return steer(x, z, near);
  }
  function driveTo(bay) {
    const p = ctx().player.car.pos;
    if (Math.abs(p.x - bay.x) > 0.7 && p.z < 3.6) { if (Math.abs(p.x - bay.x) < 2.4 && p.z < 1.5) return steer(bay.x, bay.z + 2); return steer(p.x + Math.sign(bay.x - p.x) * 0.5, 4.6); }
    if (Math.abs(p.x - bay.x) > 0.7) return steer(bay.x, 4.4);
    return steer(bay.x, bay.z);
  }
  const onMat = (bay) => { const w = bay.workPos; return walk(w.x + 0.25, w.z, 0.2); };

  /** Bring what a bay's car needs and do the work there. Returns false when there is nothing to do. */
  function serve(bay) {
    const pl = ctx().player, car = bay.car, need = [];
    for (const j of car.jobs) if (j.state === 'need' && !j.incoming && (j.claim === null)) need.push(j.type);
    const have = need.filter((t) => pl.stack.countOf(t) > 0);
    if (have.length && (have.length === need.length || pl.stack.count >= pl.capacity() || bot.full)) { bot.full = true; onMat(bay); if (!pl.stack.items.length) bot.full = false; return true; }
    const get = need.filter((t) => pl.stack.countOf(t, true) < need.filter((x) => x === t).length);
    if (get.length && pl.stack.count < pl.capacity()) {
      const st = get.map((t) => fac().stations.get(t)).filter(Boolean).sort((a, b) => Math.abs(a.x - pl.pos.x) - Math.abs(b.x - pl.pos.x))[0];
      if (st) { walk(st.zonePos.x, st.zonePos.z, 0.15); return true; }
    }
    bot.full = false;
    if (car.firstReady() || car.jobs.some((j) => j.incoming)) { onMat(bay); return true; }
    if (get.length) { const b = L.scrapBin; walk(b.x - 1, b.z); return true; }     // hands full of the wrong things
    return false;
  }

  function special(cur) {
    const pl = ctx().player, car = cur.car, o = bot.opts, sp = SPOT(cur);
    if (cur.phase === 'waiting') { walk(sp.x, sp.z, 0.25); return true; }
    if (cur.id === 'drive') return false;
    if (cur.id === 'star') return starOnFoot(cur);
    if (cur.phase !== 'lift' || !car.bossOnly) return false;
    if (o.abandon) { walk(home.x, 9.5); return true; }
    if (cur.id === 'express') { if (o.late) { walk(cur.bay.x + 0.3, cur.bay.z - 3.1, 0.2); return true; } return serve(cur.bay); }
    const j = car.job.state(), M = C.SPECIALS.mystery;
    if (j.known) return serve(cur.bay);
    if (cur.bay.phase !== 'up') { halt(); return true; }
    // look until only one fault is left that fits
    let fits = Object.keys(M.signs).filter((f) => S.unlockedPartTypes().includes(f) && Object.entries(j.seen).every(([k, v]) => v === 'fine' || M.signs[f][k] === v)
      && Object.entries(j.seen).filter(([k, v]) => v === 'fine' && M.signs[f][k] !== 'fine').length <= 1);       // one sign may keep quiet
    let part = fits.length === 1 && !(o.full && Object.keys(j.seen).length < 4) ? fits[0] : null;      // full: look everywhere first (videos)
    if (part && o.wrong && !j.tried.length) part = Object.keys(M.signs).find((f) => f !== part && S.unlockedPartTypes().includes(f));
    if (part && pl.stack.countOf(part, true)) { onMat(cur.bay); if (pl.stack.countOf(part)) { const w = cur.bay.workPos; if (Math.hypot(pl.pos.x - w.x - 0.25, pl.pos.z - w.z) < 0.35) halt(); } return true; }
    if (part) {
      const st = fac().stations.get(part);
      if (pl.stack.count >= pl.capacity()) { const b = L.scrapBin; walk(b.x - 1, b.z); return true; }
      if (walk(st.zonePos.x, st.zonePos.z, 0.15)) halt();
      return true;
    }
    const next = ['tail', 'nose', 'wheel', 'below'].find((k) => !j.seen[k]), q = M.spots[next];
    if (walk(cur.bay.x + q.x, cur.bay.z + q.z, 0.2)) halt();
    return true;
  }
  /** Star customer on foot: the repair as ever, then in again; in the Spray Bay cans to the rack and to the mat (it steps from place to place there). */
  function starOnFoot(cur) {
    const pl = ctx().player, car = cur.car, j = car.job.state(), o = bot.opts, paint = ctx().facilities.paint, bay = car.lift;
    if (o.abandon) { walk(home.x, 9.5); return true; }
    if (j.phase === 'offer' || j.phase === 'over') return false;
    if (j.phase === 'work' && bay?.fac === fac()) return car.bossOnly ? serve(bay) : false;
    if (j.phase === 'work' && bay?.fac === paint && bay.phase === 'up') {
      const t = 'spray:' + j.key, open = car.jobs.filter((q) => q.state === 'need' && !q.incoming).length, hold = pl.stack.countOf(t), st = paint.stations.map[j.key], go = (p) => { if (Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) > 0.3) pl.teleport(p.x, p.z); };
      if (open && (hold >= open || pl.stack.count >= pl.capacity())) go(bay.feedPos); else if (open) go(st.zonePos); else go(bay.workPos);
    }
    halt(); return true;
  }
  /** ... and at the wheel: round everything solid to the next shop. */
  function starDrive(dt, car) {
    const j = car.job.state(), p = car.pos;
    if (j.phase !== 'road' || bot.opts.drv === 'park') { halt(); route = null; return; }
    if (!route || rf !== j.next || lost > 5) {
      rf = j.next; lost = 0; nearest = 1e9; const paint = ctx().facilities.paint, b = paint?.bays.active.find((q) => q.canCapture) || paint?.bays.active[0], K = C.WASH.kioskStop, sp = L.bossSpot;
      const ends = j.next === 'paint' ? [{ x: b.x, z: 2.8 }, { x: b.x, z: b.z }] : j.next === 'wash' ? [{ x: 12.6, z: 3.2 }, { x: K.x, z: K.z }] : [{ x: sp.x, z: sp.z + 3.6 }, { x: sp.x, z: sp.z }];
      route = [...(G.findWay(ctx(), p, ends[0]) || [ends[0]]), ends[1]];
    }
    while (route.length > 1 && Math.hypot(route[0].x - p.x, route[0].z - p.z) < 1) { route.shift(); nearest = 1e9; }
    const w = route[0], d = Math.hypot(w.x - p.x, w.z - p.z) || 1; if (d < nearest - 0.3) { nearest = d; lost = 0; } else lost += dt;
    const dx = (w.x - p.x) / d, dz = (w.z - p.z) / d, v = look(p, dx, dz, Math.min(d, 2.4), car) || look(p, dx, dz, 0.8, car);
    stick.x = v && dodge ? v.x : dx; stick.z = v && dodge ? v.z : dz; stick.mag = Math.min(1, 0.4 + d * 0.2);
  }
  const SPOT = (cur) => ({ x: cur.car.pos.x - 1.2, z: cur.car.pos.z + 1.2 });

  /** Walk to a check spot of the car on a bay (checks: is there room between two full lifts?). */
  bot.toSpot = (bay, id) => { const q = C.SPECIALS.mystery.spots[id]; if (walk(bay.x + q.x, bay.z + q.z, 0.2)) halt(); };

  /** Carry and work for this bay only (project-bot.mjs). */
  bot.serveBay = (bay) => serve(bay);
  /** The test drive: along the streets, through the next gate, home. drv: 'smooth' eases off before corners, 'rough' brakes hard now and then. */
  let route = null, rf = -1, brake = 0, ride = 0, wait = 0;
  /** Eyes: the free direction nearest to the wanted one (cars, walls), or null when there is none. `dodge` = the last one, kept while it is good. */
  let dodge = 0, nearest = 1e9, lost = 0;
  const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 2.8, -2.8];
  function clearOf(x, z, own) {
    const R = C.CAR.radius;
    for (const c of ctx().capsules) { if (c.owner === own) continue; const sx = c.bx - c.ax, sz = c.bz - c.az, k = Math.max(0, Math.min(1, ((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); if (Math.hypot(x - c.ax - sx * k, z - c.az - sz * k) < R + c.r) return false; }
    for (const b of ctx().carObstacles) if (Math.hypot(x - Math.max(b.minX, Math.min(b.maxX, x)), z - Math.max(b.minZ, Math.min(b.maxZ, z))) < R) return false;
    return true;
  }
  function look(p, dx, dz, far, own) {
    const a0 = Math.atan2(dx, dz); let best = null, bc = 1e9;
    for (const t of TURNS) {
      const x = Math.sin(a0 + t), z = Math.cos(a0 + t), here = clearOf(p.x, p.z, own); let free = true;
      for (let d = here ? 0.4 : 0.8; d <= far && free; d += 0.4) free = clearOf(p.x + x * d, p.z + z * d, own) && !(z < -0.05 && p.z + z * d < -0.2 && p.z > -9 && Math.abs(p.x) < 9.4);      // (never in behind the lifts)
      const c = Math.abs(t) + (dodge && Math.sign(t) !== Math.sign(dodge) ? 0.9 : 0);
      if (free && c < bc) { bc = c; best = t; }
    }
    if (best === null) return null;
    dodge = best; return { x: Math.sin(a0 + best), z: Math.cos(a0 + best) };
  }
  function testDrive(dt, car) {
    const j = car.job.state(), p = car.pos, style = bot.opts.drv || 'smooth', g = j.next;
    if (style === 'park' || (style === 'stop' && j.gate >= 2)) { halt(); return; }
    if (!route || rf !== j.gate || lost > 4) {                       // (lost: it dodged into a corner, so the way starts again from here)
      rf = j.gate; lost = 0; nearest = 1e9; const f = g && { x: Math.sin(g.yaw), z: Math.cos(g.yaw) }, sp = L.bossSpot;
      route = G.findWay(ctx(), p, g ? { x: g.x - f.x * 2.4, z: g.z - f.z * 2.4 } : { x: sp.x, z: sp.z + 3.8 }) || [];
      if (g) route.push({ x: g.x + f.x * 1.6, z: g.z + f.z * 1.6 }); else route.push({ x: sp.x, z: sp.z });
    }
    while (route.length > 1 && Math.hypot(route[0].x - p.x, route[0].z - p.z) < (style === 'smooth' ? 0.9 : 1.5)) { route.shift(); nearest = 1e9; }
    const w = route[0], d = Math.hypot(w.x - p.x, w.z - p.z) || 1;
    if (d < nearest - 0.3) { nearest = d; lost = 0; } else if (style !== 'smooth') lost += dt;
    const dx = (w.x - p.x) / d, dz = (w.z - p.z) / d;
    let mag = 1;
    if (style === 'smooth') { const n = route[1], turn = n ? 1 - ((n.x - w.x) * dx + (n.z - w.z) * dz) / (Math.hypot(n.x - w.x, n.z - w.z) || 1) : g ? 0 : 1; mag = Math.min(1, 0.36 + d * 0.13 + (turn < 0.12 ? 1 : turn < 0.4 ? 0.25 : 0));
      // eyes on the road: another car close ahead
      for (const o of ctx().allCars) { if (o === car || o.mode === 'lift' || o.mode === 'gone') continue; const ox = o.pos.x - p.x, oz = o.pos.z - p.z, a = ox * dx + oz * dz, l = Math.abs(ox * dz - oz * dx); if (a > 0.2 && a < 3.2 + car.speed * 0.75 && l < 1.9) mag = Math.min(mag, a < 3.4 ? 0 : 0.2 + (a - 3.4) * 0.14); }
      if (mag === 0) { stuck = Math.max(0, stuck - dt * 0.7); wait += dt; if (wait > 4) mag = 0.35; if (wait > 6) wait = 0; } else if (wait < 4) wait = 0;
    }
    else { ride += dt; if (brake > 0) { brake -= dt; halt(); return; } if (ride > 3.2) { ride = 0; brake = 0.8; } }
    if (style !== 'smooth') { const v = look(p, dx, dz, Math.min(d, 2.4), car) || look(p, dx, dz, 0.8, car); if (v && dodge) { stick.x = v.x; stick.z = v.z; stick.mag = 0.8; return; } }
    if (stuck > 0.6) { stick.x = dx * 0.2 - dz * side; stick.z = dz * 0.2 + dx * side; stick.mag = 0.7; if (stuck > 1.5) { stuck = 0; side = -side; } return; }
    stick.x = dx; stick.z = dz; stick.mag = mag;
  }

  /** Perfect turns: decides once per ring where to set off, then pushes the stick for a moment. */
  let plan = null, push = 0;
  function turning(dt) {
    if (push > 0) { push -= dt; stick.x = 0; stick.z = -1; stick.mag = 1; return true; }
    const n = ctx().turn?.now;
    if (!n || n.lost || !bot.opts.turn) return false;
    if (plan?.from !== n.from) {
      const w = n.to - n.from, good = Math.random() < bot.opts.turn, early = Math.random() < 0.5;
      plan = { from: n.from, at: good ? n.from + w * (0.15 + 0.7 * Math.random()) : early ? Math.max(0.51, n.from - 0.09) : n.to + 0.09 };
    }
    if (n.k < plan.at) return false;
    push = 0.12; stick.x = 0; stick.z = -1; stick.mag = 1;
    return true;
  }
  bot.step = (dt) => {
    const pl = ctx().player, p = pl.driving ? pl.car.pos : pl.pos;
    if (pl.onFoot && turning(dt)) return;
    if (stick.mag > 0 && Math.hypot(p.x - lx, p.z - lz) < 0.6 * dt) stuck += dt; else stuck = Math.max(0, stuck - dt * 0.3);
    lx = p.x; lz = p.z;
    if (pl.mode === 'driving') {
      const cur = ctx().specials?.current, d = (b) => Math.abs(b.x - p.x), b = fac().bays.active.filter((l) => l.canCapture).sort((m, n) => d(m) - d(n))[0];
      if (pl.car.ownWay && pl.car.special === 'drive') testDrive(dt, pl.car);
      else if (pl.car.ownWay && pl.car.special === 'star') starDrive(dt, pl.car);
      else if (b) driveTo(b); else if (cur?.car === pl.car) steer(p.x, Math.max(1.5, p.z)); else halt();
      return;
    }
    if (pl.mode !== 'foot') { halt(); think = react; return; }
    if ((think -= dt) > 0) { halt(); return; }
    const cur = ctx().specials?.current;
    if (bot.opts.specials && cur && special(cur)) { bot.mode = 'special'; return; }
    if (bot.opts.work) {
      const free = fac().bays.freeCount();
      // a car on a lift that is not finished, the one nearest to done first
      const bays = fac().bays.active.filter((l) => l.isWorkable()).sort((a, b) => Math.abs(a.x - pl.pos.x) - Math.abs(b.x - pl.pos.x));
      if (pl.stack.count) for (const b of bays) if (b.car.jobs.some((j) => j.state === 'need' && !j.incoming && pl.stack.countOf(j.type))) { bot.mode = 'work'; serve(b); return; }
      if (bot.opts.drive && free > 0) { const car = fac().cars.lane.find((c) => fac().cars.isWaiting(c)); if (car) { bot.mode = 'fetch'; walk(car.pos.x, car.pos.z + L.queuePickupOffsetZ, 0.3); return; } }
      for (const b of bays) if (serve(b)) { bot.mode = 'work'; return; }
    }
    bot.mode = 'home';
    walk(home.x, home.z, 0.4);
  };
  return bot;
}
