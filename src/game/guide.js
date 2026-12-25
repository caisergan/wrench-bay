// The guide: one pin, one lit outline and one trail that show the player the way (TOWN.md 6a.8). This file decides WHERE it points;
// guide-show.js moves it, guide-way.js finds the way, guide-steps.js knows the first steps and the free bays.
//
//   ctx.guide.show(id, { pos, icon, zone?, rank?, kind?, up?, to?, tail?, ring?, mode?, skip? })     say (again) where to go; call it as often as you like
//     pos   Vector3 or { x, y?, z }: the exact spot the tip points at      icon  a name of ui/icons.js: what to do there
//     yaw   how the outline is turned
//     zone  { w, d, r, y?, yaw?, dz?, tone? }: the outline that lights up, exactly on the thing's own mat, pad or ring (ZONES); none: a circle
//     rank  who goes first when several want it (RANK, lower = first)      kind  the sort of step, for "the first two times" (default: id)
//     to    where one walks or drives to, if that is not pos               ring  a mesh whose pulse the outline follows
//   ctx.guide.hide(id, done = false)      done: the step has been done (the pin pops, else it sinks)
//   ctx.guide.stay(id, on)                the player is in the middle of their first visit to a place: only its own steps (RANK.place) and what goes
//                                         before them are shown, also in the pauses between two steps. A waiting call keeps its chip and its edge pointer
//   ctx.guide.toys.push(() => running)    something the player does with their thumb and eyes (exact fill, pit stop, perfect turn, serving, polishing): while one
//                                         runs, pin and trail step back, whatever they point at, and come back QUIET seconds after it
//   ctx.guide.target                      { id, key, kind, pos, icon } | null: what it shows now
//
// Calm: it stays with its target until that is done, or something is clearly better for HOLD seconds; at least GAP seconds between two
// changes unless the step is done. A target that jumps is a new one: the pin never slides over the floor.
import { damp } from './util.js';
import { createGuideShow } from './guide-show.js';
import { ZONES, createSteps } from './guide-steps.js';

export { ZONES };
export const RANK = { bay: 5, place: 8, rescue: 10, special: 15, project: 20, steps: 30, town: 35, map: 40 };
const HOLD = 0.45, HOLD_BAY = 0.3, GAP = 1.0, BETTER = 1.5, JUMP = 1.5, THINK = 0.12, QUIET = 2;

export function createGuide(ctx) {
  const recs = new Map(), stays = new Set(), steps = createSteps(ctx), show = createGuideShow(ctx);
  const cur = { on: false, id: '', key: '', kind: '', icon: '', pos: { x: 0, y: 0, z: 0 }, to: null, zone: null, up: 0, yaw: 0, tail: null, mode: 'foot', skip: null, bay: null, ring: null, bounds: null, rank: 0, cost: 0 };
  let since = 9, rival = '', rivalT = 0, think = 0, clock = 0, done = false, bays = false;
  let turns = 0;
  const toys = []; let quiet = 0;
  const wanted = [], log = [];                         // log: the changes, for the check

  const sys = {
    log, toys, show: put, hide,
    /** Pin and trail have stepped back. */
    get quiet() { return quiet > 0; },
    stay(id, on) { if (on) stays.add(id); else stays.delete(id); },
    get target() { return cur.on ? cur : null; },
    get view() { return show; },
    ZONES, RANK, update,
    dispose() { show.dispose(); recs.clear(); stays.clear(); },
  };

  function put(id, o) {
    let r = recs.get(id);
    if (!r) recs.set(id, r = { id, key: id, pos: { x: NaN, y: 0, z: 0 } });
    if (!(Math.hypot(o.pos.x - r.pos.x, o.pos.z - r.pos.z) < JUMP) || (o.key ?? '') !== r.sub) { r.sub = o.key ?? ''; r.key = id + ':' + ++turns; }      // (counted for all: one that ends and starts again in the same moment is a new target)
    r.pos.x = o.pos.x; r.pos.y = o.pos.y || 0; r.pos.z = o.pos.z;
    r.icon = o.icon || 'flag'; r.kind = o.kind || id; r.zone = o.zone || ZONES.spot; r.rank = o.rank ?? RANK[id] ?? RANK.town; r.up = o.up || 0; r.yaw = o.yaw ?? o.zone?.yaw ?? 0;
    r.to = o.to || null; r.tail = o.tail || null; r.ring = o.ring || null; r.mode = o.mode || null; r.skip = o.skip || null; r.bay = null; r.bounds = null; r.cost = 0;
  }
  function hide(id, isDone = false) {
    if (!recs.delete(id)) return;
    if (cur.on && cur.id === id && isDone) done = true;
  }

  /** Bays the thing the player drives (or pushes) can go to; empty = it is not on its way to one. */
  function drives() {
    const pl = ctx.player; wanted.length = 0;
    const own = pl.mode === 'driving' && pl.car?.mode === 'driven' && !pl.car.pushStart && !pl.car.ownWay ? pl.car.fac : null;       // (a bay that takes the car changes its mode; on a test drive no bay is offered)
    if (!own && !ctx.project?.wantsBay) return null;
    for (const f of ctx.facilityList) for (const b of f.bays.list) if (b?.canCapture && (own ? f === own : ctx.project.wantsBay(b))) wanted.push(b);
    if (!wanted.length) return null;
    return pl.car || pl.vehicle || null;
  }

  function best() {
    const body = drives(); bays = !!body;
    show.bays(body ? wanted : null);
    if (body) {
      const pl = ctx.player, v = pl.drive, l = steps.bays(body, v.dSpeed || body.speed || 0, v.vYaw || 0, wanted);
      return pickOf(l, RANK.bay, body);
    }
    let r = null;
    for (const q of recs.values()) if ((!r || q.rank < r.rank) && (!stays.size || q.rank <= RANK.place)) r = q;
    if (stays.size) return r;
    if (!r || r.rank > RANK.steps) { const l = steps.first(); if (l.length) return pickOf(l, RANK.steps, null); }
    return r;
  }
  /** The cheapest of a list. The one we are at keeps its place unless another is clearly better (then `rivalT` counts). */
  let kept = null;
  function pickOf(l, rank, body) {
    let b = null; kept = null;
    for (const c of l) { c.rank = rank; if (body) { c.skip = body; c.bounds = body.fac?.L.driveArea || null; } if (cur.on && c.key === cur.key) kept = c; if (!b || c.cost < b.cost) b = c; }
    return kept && b.cost > kept.cost - BETTER ? kept : b;
  }

  function take(c) {
    const was = cur.on;
    cur.on = !!c;
    if (c) {
      for (const k of ['id', 'key', 'kind', 'icon', 'zone', 'tail', 'skip', 'bay', 'ring', 'rank', 'bounds']) cur[k] = c[k] ?? null;
      cur.pos.x = c.pos.x; cur.pos.y = c.pos.y || 0; cur.pos.z = c.pos.z; cur.to = c.to || null; cur.up = c.up || 0; cur.yaw = c.yaw ?? c.zone?.yaw ?? 0;
      cur.mode = c.mode || (ctx.player.vehicle || ctx.player.car?.ownWay ? 'truck' : ctx.player.car ? 'car' : 'foot');
    }
    if (was || c) log.push({ t: clock, key: c ? c.key : null, done });
    if (log.length > 400) log.splice(0, 200);
    show.target(c ? cur : null, done);
    since = 0; rival = ''; rivalT = 0; done = false;
  }
  const alive = () => {                                // is what we show still wanted?
    if (cur.id !== 'steps') { const r = recs.get(cur.id); return !!r && r.key === cur.key && (!stays.size || r.rank <= RANK.place); }
    return !!kept;
  };

  function update(dt, t) {
    clock += dt; since += dt; think -= dt;
    if (!ctx.game.started) { if (cur.on) take(null); show.update(dt, t); return; }
    const flips = think <= 0;
    if (flips) {
      const step = THINK - think; think = THINK; kept = null;
      const b = best(), here = cur.on && alive();
      if (!b) { if (cur.on) { done ||= cur.id === 'steps'; take(null); } }
      else if (!cur.on) take(b);
      else if (!here) { done ||= cur.id === 'steps' && cur.kind !== 'car' || cur.kind === 'bay'; take(b); }                // done, or gone: the next one at once
      else if (b.key !== cur.key) {
        rivalT = rival === b.key ? rivalT + step : 0; rival = b.key;
        if (rivalT >= (bays ? HOLD_BAY : HOLD) && since >= GAP) take(b);
      } else { rival = ''; rivalT = 0; }
    }
    // it may move a little (a truck that rolls, a wreck that is pushed)
    if (cur.on) {
      const r = cur.id === 'steps' ? null : recs.get(cur.id);
      if (r && r.key === cur.key) { const k = damp(10, dt); cur.pos.x += (r.pos.x - cur.pos.x) * k; cur.pos.z += (r.pos.z - cur.pos.z) * k; cur.pos.y = r.pos.y; cur.icon = r.icon; cur.up = r.up; cur.zone = r.zone; cur.to = r.to; cur.ring = r.ring; }
    }
    quiet = toys.some(running) ? QUIET : Math.max(0, quiet - dt); show.hush(quiet > 0 ? (cur.on && cur.rank === RANK.place ? 'own' : 'all') : '');
    show.update(dt, t);
  }
  const running = (f) => f();
  return sys;
}
