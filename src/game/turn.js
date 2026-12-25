// Perfect turn: while the player works at a mat a ring runs round them, with a bright stretch somewhere in its second half. Setting off
// while the ring's end is inside it finishes that job at once. (The work stops the moment the stick moves, so that is the moment that
// counts, not the edge of the mat.) Standing still works as ever and setting off elsewhere pauses the job as ever: nobody loses anything.
// Each pays a small tip; after three in a row the stretches are narrower and pay twice that. A stretch that goes by unused ends the row.
// With fast tools a single job is over too soon for a ring: then one ring runs over everything that lies ready at the car, and one hit
// finishes all of it.
//   ctx.turn.watch(bay, job, works) -> the jobs that are done now, or null (lifts.js asks every frame, before it adds any work)
// No ring: in the first steps (TURN.after), on an express job or a project car (a clock of their own), in the Spray Bay, on jobs shorter than
// TURN.shortest. Debug: __game.turn().
import { TURN, PLAYER } from '../config.js';
import { state, averagePayout } from '../core/state.js';
import { events } from '../core/events.js';
import { viewSize } from '../core/engine.js';
import { ui } from '../ui/index.js';
import { createTurnRing } from '../models/special/turn.js';
import { registerSystem } from './registry.js';
import { damp, fmt } from './util.js';

registerSystem('turn', (ctx) => {
  const pl = ctx.player, ring = createTurnRing();
  ctx.root.add(ring.group);
  let cur = null;                         // { bay, job, zone } while the player works on it
  let row = 0, hops = null, touched = false, away = 9, at = null, ringed = false;      // away: seconds since the last work, at: the car
  const counts = { visits: 0, ringed: 0, jobs: 0, arcs: 0, bundles: 0, hits: 0, misses: 0, tips: 0, tipped: 0 };

  /** The first things are still being bought: one lesson at a time. */
  const teaching = () => state.stats.unlocks < TURN.after && state.unlocked.length < TURN.after;
  const allowed = (bay) => !teaching() && !bay.car.project && bay.car.special !== 'express';
  const work = (bay, job) => bay.fac.h('workTime', job);
  /** How far the ring is: one job, or everything it stands for. */
  const done = (zone) => { let sum = 0; zone.jobs.forEach((j, i) => { sum += zone.work[i] * (j.state === 'done' ? 1 : j.progress); }); return sum / zone.all; };
  /** Everything that lies at the car, flies there or is in the player's hands for it, this job first. */
  function lying(bay, job) {
    const hold = pl.stack.items.map((it) => it.userData.partType);
    return [job, ...bay.car.jobs.filter((j) => {
      if (j === job || j.state === 'done' || j.turn !== undefined) return false;
      if (j.state === 'ready' || j.incoming) return true;
      const i = hold.indexOf(j.type); if (i >= 0) hold.splice(i, 1); return i >= 0;
    })];
  }
  /** The ring for the job in hand: its own, or one for all if any of them is too short to have one. zone null = there is none. */
  function ringFor(bay, job) {
    const rate = Math.max(0.01, bay.fac.h('playerRate') + bay.mechanicRate()), long = (j) => work(bay, j) / rate >= TURN.shortest;
    let jobs = lying(bay, job); if (jobs.every(long)) jobs = [job];
    const zone = zoneFor(bay, jobs, rate);
    for (const j of zone ? jobs : [job]) j.turn = zone;
  }
  /** Where the bright stretch lies, null = there is none. */
  function zoneFor(bay, jobs, rate) {
    counts.jobs++;
    const zone = { jobs, work: jobs.map((j) => work(bay, j)), all: 0 }; for (const w of zone.work) zone.all += w;
    const time = zone.all / rate;
    if (!allowed(bay) || time < TURN.shortest || done(zone) > 0.5 - TURN.lead / time) return null;
    counts.arcs++; if (jobs.length > 1) counts.bundles++;
    const hard = row >= TURN.row, size = Math.max(hard ? TURN.narrow : TURN.arc, TURN.least / time);
    const from = 0.5 + Math.random() * Math.max(0, TURN.end - 0.5 - size);
    return Object.assign(zone, { from, to: from + size, late: TURN.grace / time, hard, lost: false });
  }
  function lose(zone) { zone.lost = true; row = 0; counts.misses++; }
  function drop() { if (cur) { cur = null; ring.close(); } }

  function perfect() {
    const { bay, zone } = cur, car = bay.car, at = pl.pos;
    row++; counts.hits++;
    ring.burst(); cur = null;
    hops = { car, t: 0 };
    ctx.sfxAt('perfect-turn', at, true);
    const p = pl.ch.workPoint?.(ring.group.position.clone()) ?? bay.car.nose(ring.group.position.clone(), 0.8);
    for (let i = 0; i < 3; i++) ctx.fx.sparks(p);
    ctx.fx.sparkle(p);
    ui.floatText({ x: at.x, y: 2.3, z: at.z }, 'Perfect!', 'good');
    const tip = Math.max(1, Math.round(averagePayout() * (zone.hard ? TURN.tipRow : TURN.tip) * Math.min(TURN.tipJobs, zone.jobs.length)));
    counts.tips++; counts.tipped += tip;
    if (bay.addTip) { bay.addTip(tip); ui.floatText({ x: at.x, y: 1.7, z: at.z }, '+$' + fmt(tip), 'cash'); }      // the club: it goes on the bill
    else {
      bay.pile.add(tip, car.nose(p, 1.2));
      ui.floatText({ x: bay.pile.trigger.x, y: 0.6, z: bay.pile.trigger.z }, '+$' + fmt(tip), 'cash');      // where the money lands
    }
    events.emit('turn:perfect', { row, tip, jobs: zone.jobs.length });
    return zone.jobs.filter((j) => j.state === 'ready');
  }

  const sys = {
    counts, get row() { return row; },
    /** For whoever plays by numbers (bot, dev): { k, from, to, lost } of the running ring or null. */
    get now() { return cur?.zone ? { k: done(cur.zone), jobs: cur.zone.jobs.length, from: cur.zone.from, to: cur.zone.to, lost: cur.zone.lost } : null; },
    /** Drop every ring and the row (a new check starts). */
    reset() { drop(); row = 0; for (const k in counts) counts[k] = 0; },
    watch(bay, job, works) {
      if (!works) {
        if (!cur || cur.bay !== bay) return null;
        const { zone } = cur, k = zone ? done(zone) : 0, moved = pl.onFoot && pl.speed >= PLAYER.stillSpeed, mine = zone && !zone.lost && zone.jobs.includes(job);
        if (mine && moved && k >= zone.from - zone.late * 0.4 && k <= zone.to + zone.late) return perfect();
        // too early is a try as well; whoever leaves in the first half just had something else to do
        if (mine && moved && k > 0.5) lose(zone);
        drop();
        return null;
      }
      touched = true;
      if (away > 1 || at !== bay.car) { counts.visits++; ringed = false; at = bay.car; }
      away = 0;
      if (!cur || cur.job !== job || cur.bay !== bay) {
        if (job.turn === undefined) ringFor(bay, job);
        const same = cur?.zone && cur.zone === job.turn;
        cur = { bay, job, zone: job.turn };
        if (cur.zone && !same) {
          if (!ringed) { ringed = true; counts.ringed++; }
          ring.open(cur.zone, row);
          if (!cur.zone.lost) ctx.specials?.hint?.('turn', 'Walk off while the ring is in the gold: perfect!');
        } else if (!cur.zone) ring.close();
      }
      const { zone } = cur;
      if (!zone) return null;
      const k = done(zone);
      if (!zone.lost && k > zone.to + zone.late) lose(zone);
      ring.set(k, zone);
      return null;
    },
    update(dt) {
      away += dt;
      if (!touched && cur && !(away < 0.5 && cur.zone?.jobs.some((j) => j.incoming))) drop();      // the car, the lift or the player is gone (the next part may still fly)
      touched = false;
      if (cur?.zone) {
        const g = ring.group.position, k = ring.group.visible ? damp(14, dt) : 1;
        g.x += (pl.pos.x - g.x) * k; g.y = 0.85; g.z += (pl.pos.z - g.z) * k;
        cur.bay.car.turnUp += (TURN.bubble - cur.bay.car.turnUp) * damp(16, dt);     // the bubble makes room, so the player shows inside the ring
      }
      for (const c of ctx.cars.list) if (c.turnUp > 0 && c !== cur?.bay.car) c.turnUp = c.turnUp < 0.02 ? 0 : c.turnUp * (1 - damp(12, dt));
      if (hops) { hops.t += dt / 0.36; hops.car.tagHop = hops.t < 1 ? 0.55 * Math.sin(hops.t * Math.PI) : 0; if (hops.t >= 1) hops = null; }
      ring.update(dt, viewSize.w, viewSize.h);
    },
    dispose() { ring.dispose(); },
  };
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.turn = () => ({ row, now: sys.now, ...counts, hintSeen: !!state.specials.hints.turn }); });
  return sys;
});
