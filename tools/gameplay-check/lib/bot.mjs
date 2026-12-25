// A player for the checks: steers the real joystick (stub-input.mjs), walks round the lifts, carries parts, drives cars.
//   const bot = createBot(G, { work: true, specials: true, react: 0.35 });  G.step(60, 1 / 30, bot.step)
// work: repairs normal cars too. specials: takes the offers. late / wrong / leaveAlone(kind): how it plays a special (checks).
// turn: 0..1 = tries every perfect turn and hits this share of them; what it misses is a bit too early or too late.
const CROSS = [-4.2, 0, 4.2];                      // the ways between the lifts

export function createBot(G, { work = false, specials = false, drive = work, react = 0.35, late = false, wrong = false, home = { x: 0, z: 2.4 }, turn = 0 } = {}) {
  const { stick, S, C } = G;
  const L = C.LAYOUT, bot = { mode: '', opts: { work, specials, drive, late, wrong, abandon: false, turn } };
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
  const SPOT = (cur) => ({ x: cur.car.pos.x - 1.2, z: cur.car.pos.z + 1.2 });

  /** Walk to a check spot of the car on a bay (checks: is there room between two full lifts?). */
  bot.toSpot = (bay, id) => { const q = C.SPECIALS.mystery.spots[id]; if (walk(bay.x + q.x, bay.z + q.z, 0.2)) halt(); };

  /** Carry and work for this bay only (project-bot.mjs). */
  bot.serveBay = (bay) => serve(bay);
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
      if (b) driveTo(b); else if (cur?.car === pl.car) steer(p.x, Math.max(1.5, p.z)); else halt();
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
