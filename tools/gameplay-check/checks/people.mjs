// The people's movements in the game: by the door in and out without losing time, the movement that fits the job, nobody inside a car.
import { bootGame } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';

const inBox = (p, c) => { const dx = p.x - c.pos.x, dz = p.z - c.pos.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(dx * k - dz * s) < 0.72 && Math.abs(dx * s + dz * k) < 1.38; };
const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);

/** A player with one or two lifts: the time from the ring to driving and from the wheel to the mat; never stuck half-way. */
export async function peopleDoors(t) {
  const G = await bootGame(null), bot = createBot(G, { work: true }), enter = [], mat = [], dt = 1 / 30;
  let now = 0, ring = 0, mode = 'foot', since = 0, left = 0, bay = null, longest = 0, unseen = 0;
  G.step(180, dt, () => {
    bot.step(dt); now += dt;
    const pl = G.ctx.player, cars = G.ctx.cars;
    if (pl.mode === 'foot') { if (cars.lane.some((c) => c.enterT > 0)) ring ||= now; else ring = 0; }
    if (pl.mode !== mode) {
      if (pl.mode === 'driving' && ring) { enter.push(now - ring); ring = 0; }
      if (mode === 'driving') { left = now; bay = G.ctx.lifts.list.find((l) => l?.car && Math.hypot(l.x - pl.pos.x, l.z - pl.pos.z) < 4); }
      mode = pl.mode; since = now;
    }
    if (mode === 'entering' || mode === 'exiting') longest = Math.max(longest, now - since);
    if (bay && pl.mode === 'foot') { if (bay.playerInZone()) { mat.push(now - left); bay = null; } else if (now - left > 4) bay = null; }
    // who is hidden in a car is its driver: the body is gone exactly while the player drives
    if (pl.mode === 'foot' && !pl.group.visible) unseen++;
  });
  t.ok('the player drives off 0.6 s after stepping up to the door, as ever', enter.length > 8 && mean(enter) < 0.63, `${mean(enter).toFixed(2)} s, ${enter.length} cars`);
  t.ok('from the wheel to the work mat takes a second', mat.length > 8 && mean(mat) < 1.1, `${mean(mat).toFixed(2)} s, ${mat.length} cars`);
  t.ok('never stuck in a door', longest < 1.2 && !unseen, `${longest.toFixed(2)} s, ${unseen} steps invisible`);
}

/** The running garage: every job has its own movement, the lift comes down for the bonnet, people keep out of the cars, the crew shows what it feels. */
export async function peopleWork(t) {
  const G = await bootGame('garage'), dt = 1 / 30, acts = {}, low = {}, plays = {}, g = G.ctx.facilities.garage; let inside = 0, lone = 0, moving = 0, seconds = 0;
  const KIND = { tire: ['tyre'], oil: ['drain', 'pour'], battery: ['battery'], engine: ['engine'], paint: ['touchUp'] }; let wrong = 0, right = 0, ride = 0, free = 0;
  const watch = (ch) => { if (ch.__seen) return; ch.__seen = true; const a = ch.setActivity, p = ch.play; ch.setActivity = (n, o) => { ch.__act = n; if (n) acts[n] = (acts[n] || 0) + 1; return a(n, o); }; ch.play = (n, o) => { if (n) plays[n] = (plays[n] || 0) + 1; return p(n, o); }; };
  G.step(240, dt, () => {
    seconds += dt;
    if (g.staff.valet?.state === 'idle' && !g.staff.valet.path.length) { free += dt; if (g.staff.valet.actName === 'attention') acts.attention = (acts.attention || 0) + 1; }
    const people = [...g.staff.mechanics, ...(g.staff.valet ? [g.staff.valet] : []), ...g.owners.list];
    for (const w of people) {
      watch(w.ch);
      if (w.ch.boarding) { ride = Math.max(ride, (w.__ride = (w.__ride || 0) + dt)); continue; }
      w.__ride = 0;
      if (w.ch.group.visible) for (const c of G.ctx.allCars) if (inBox(w.pos, c)) inside += dt;
    }
    for (const m of g.staff.mechanics) if (m.workingAt && m.workShown) { const j = m.workingAt.car.firstReady(); if (j) KIND[j.type].includes(m.ch.__act) ? right++ : wrong++; if (j && m.workingAt.jobDip === m.workingAt.jobDipTo) (low[m.ch.__act] ||= []).push(m.workingAt.car.pos.y); }
    for (const c of g.cars.list) if (c.mode === 'arriving' && !c.special) { moving++; if (!c.ownerLook) lone++; }
  });
  t.ok('every job has its own movement', right > 200 && wrong < right * 0.03, `${right} steps right, ${wrong} wrong`);
  for (const n of ['tyre', 'drain', 'pour', 'battery', 'engine', 'touchUp']) t.ok(`somebody was seen at: ${n}`, acts[n] > 0);
  t.ok('the car comes down for the bonnet and stays up for the wheels', mean(low.tyre) > 0.85 && mean(low.pour) < 0.42 && mean(low.battery) < 0.44 && mean(low.engine) < 0.52, ['tyre', 'pour', 'battery', 'engine'].map((n) => n + ' ' + mean(low[n] || []).toFixed(2)).join(', '));
  t.ok('people keep out of the cars (old game: 6 to 8 s a minute)', inside / (seconds / 60) < 2.5, `${(inside / (seconds / 60)).toFixed(1)} s a minute`);
  t.ok('nobody hangs in a car door', ride < 3, `${ride.toFixed(1)} s`);
  t.ok('whoever rolls in is who gets out later', moving > 0 && !lone);
  t.ok('customers pass the time, the crew too', ['wait', 'readPhone', 'phone', 'sip', 'armsFolded', 'applaud'].filter((n) => acts[n] > 0).length >= 3 && (acts.attention > 0 || free < 1) && plays.delighted > 0 && plays.pick > 0 && plays.handOver > 0, JSON.stringify([acts, plays]));
}
