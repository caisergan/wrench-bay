// Special jobs only the player can do ("Needs the boss", docs/gameplay-overhaul/ONLY-YOU.md, TOWN.md 4.18). Every few minutes, while the
// player is on the garage lot, one pulls up at the boss spot (LAYOUT.bossSpot). Walking up and getting in is the yes; if nobody
// comes the driver shrugs and leaves. Crew and valet never touch such a car, and it can never block a lift: when its time is up
// or the player leaves it alone (SPECIALS.away / stuck) it becomes a normal car and the crew finishes it for normal pay.
//
// This file has the offer, the car, its driver and the rules every kind shares. A kind is a small file of its own:
//   registerSpecial(id, { look(ctx) -> car look, driver?(look) -> person look, types(ctx, look) -> problem ids, hintAt: 'arrive' | 'lift', hint,
//                         can?(ctx) -> may it come at all now, begin(car, ctx, sys) -> job })          SPECIALS.order lists the ids in turn
//   job: { arrive?(), onLift(bay), update(dt), offer?(left 0..1), jobDone?(j), deliver?(bay), wants?() -> part types that may fit,
//          release?() (now a normal car), finished?(won), leave?() (drives off), dispose?() }   car.won = the job counts as won when it pays out
// A car that never sees a lift (test drive): car.ownWay = { area() -> where it may be driven, driven(dt, push) every frame at the wheel }; the job then
// moves things on itself: sys.phase(name), sys.dock(car, then) = the last metre onto the boss spot, sys.settle(car, pay, how) = the owner nods
// (how = a gesture), pays on the spot and drives off. sys.callDriver(car, home) = somebody fetches a car that was left standing.
// ownWay.rides = true: it moves by itself (mode 'ride': along its path, then car.onRide()) while the player sits in it. car.wayOut = [{ x, z }]: from
// where it stands at the end straight off to the street. K.away: seconds alone on the lift (default SPECIALS.away). job.holds(place) -> keep one free there.
// SpecialCar modes on top of cars.js: offerIn (drives to the boss spot), offer (waits there), ride. ctx.specials: current, start(id), release(),
// watchSpot(mechanic), state(). Debug: __game.special(id), __game.specialState().
import * as THREE from 'three';
import { LAYOUT, SPECIALS, CAR, PLAYER, UNLOCKS } from '../config.js';
import { state, save, mechanicCount, averagePayout, isUnlocked, incomeBoostActive } from '../core/state.js';
import { townIncome, countLump } from '../core/missions.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createBossSpot } from '../models/special/marks.js';
import '../models/special/people.js';
import { registerSystem } from './registry.js';
import { Car } from './cars.js';
import { Owner, seatOwner } from './owners.js';
import { CashPile } from './cash.js';
import { tween, ease } from './tween.js';
import { rand, clamp, damp, fmt, angleDiff } from './util.js';

const KINDS = {};
export function registerSpecial(id, def) { KINDS[id] = def; }

const SPOT = LAYOUT.bossSpot, F = LAYOUT.forecourt, W = LAYOUT.walls;
const REACH = 0.75;                      // standing this close to the waiting car is close enough to get in
const HINT_TIME = 9;
/**
 * The pay of a special job: `mult` average cars, from its first number with the second mechanic to its last with the garage
 * complete (about a minute of the whole garage), and on top SPECIALS.minutes of what the rest of the town brings: so it is worth coming home for at every
 * size of the town. The kinds keep their order: minutes counts for the express job, the others by their own `mult`.
 */
export function rewardFor(mult) {
  const from = UNLOCKS.findIndex((u) => u.type === 'mechanic' && u.index === SPECIALS.crew - 1) + 1, left = UNLOCKS.slice(from);
  const k = left.filter((u) => isUnlocked(u.id)).length / left.length, car = averagePayout(), boost = incomeBoostActive() ? 2 : 1;
  const rest = Math.max(0, townIncome() - SPECIALS.garage * car / boost) * boost, sum = car * (mult[0] + (mult[1] - mult[0]) * k) + rest * SPECIALS.minutes * mult[1] / SPECIALS.express.mult[1];
  const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(sum)) - 1));
  return Math.max(1, Math.round(sum / step) * step);          // a round sum: it stands on the bubble
}
const onLot = (p) => p.x > F.minX && p.x < F.maxX && p.z > W.minZ && p.z < F.maxZ;

// ------------------------------------------------------------------ the car
export class SpecialCar extends Car {
  constructor(sys, kind, look, types) {
    super(sys, { look, problems: types });
    this.special = kind;
    this.bossOnly = true;                // crew and valet keep their hands off (lifts.js isWorkable)
    this.won = false; this.job = null;
    this.reward = 0;                     // what it pays when it is won; 0 = normal pay
    this.shake = 0;                      // "no, that was not it"
    this.yaw = Math.PI / 2;
  }
  /** Won or not (any more): the reward and its ribbon on the bubble. */
  promise(reward) { this.reward = reward; this.won = reward > 0; this.tag.setBonus(reward > 0 ? '$' + fmt(reward) : null); }
  update(dt) {
    // (it drives over the exit lane as well: it waits at the edge of the lot until it gets through in one go, crossing.js)
    if (this.mode === 'offerIn' && this.asks && this.path.length < 4 && this.pos.x > LAYOUT.bounds.minX - 2.5) { this.waits = 1; if (this.backT > 0) this.drive(dt); else if (this.sys.cross.ask(this, [this.pos, ...this.path])) this.asks = false; else this.stand(dt); }
    else if (this.mode === 'offerIn') { if (this.drive(dt)) { this.mode = 'offer'; this.restYaw = Math.PI; this.onOffer?.(); } }
    else if (this.mode === 'offer') this.coast(dt);
    else if (this.mode === 'ride' && this.drive(dt)) this.onRide?.();
    super.update(dt);
    if (this.mode === 'gone') return;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.4); this.group.rotation.y = this.yaw + 0.13 * Math.sin(this.shake * Math.PI * 4) * Math.min(1, this.shake * 2); }
    this.job?.update(dt);
  }
  jobDone(j) { super.jobDone(j); this.job?.jobDone?.(j); }
  dispose() { this.job?.dispose?.(); super.dispose(); }
}

// ------------------------------------------------------------------ its driver
/** Waits by the car and waves; watches from beside the lift; gets in at the lift. Never sits in the lounge, never blocks the exit lane. */
class Driver extends Owner {
  constructor(sys, car) {
    sys.reserve();                       // takeSpot() in Owner gives a promised place back: keep the count of the lane's customers right
    super(sys, car);
    sys.freeSpot(this.spot);
    this.spot = { x: this.pos.x, z: this.pos.z, yaw: 0, overflow: true };
    this.speed = 3.2;
    this.mover = { pos: this.pos, radius: 0.3, ped: true, ignore: car, hidden: true };       // cars wait for them while they walk
    sys.ctx.movers.push(this.mover);
  }
  loungePath() { return [{ x: SPOT.x - 1.15, z: SPOT.z + 1.15 }]; }
  taken() { this.pointTo = null; this.ch.setWaving(false); this.waved = true; }
  watch(bay) {
    if (this.state === 'hopOut') { this.watchBay = bay; return; }
    const x = bay.x > SPOT.x ? SPOT.x + 0.5 : bay.x > 0 ? SPOT.x - 0.5 : -SPOT.x;
    this.path = [{ x: this.pos.x, z: 1.0 }, { x, z: 1.0 }, { x, z: -0.35 }];
    this.idleYaw = Math.atan2(bay.x - x, bay.z + 0.35);
    this.state = 'lounge';
  }
  /** Off to somewhere on foot, looking to `yaw` there (star customer: to the fans, to the wash). */
  stroll(path, yaw) { this.ch.setWaving(false); this.waved = true; this.pointTo = null; this.watchBay = null; this.path = path; this.idleYaw = yaw; this.state = 'lounge'; }
  /** Between two waves the finger goes to a place on the car: "listen to this". at = { x, z } in the world. */
  showAt(at) { this.pointTo = at; this.pointT = 1.2; }
  /** The job is done without a lift: one gesture says it, then they get in. */
  verdict(name) {
    this.pointTo = null; this.ch.setWaving(false); this.waved = true; this.path = [];
    const pl = this.sys.ctx.player.pos; this.targetYaw = Math.atan2(pl.x - this.pos.x, pl.z - this.pos.z); this.idleYaw = null;
    this.state = 'salute'; this.t = Math.max(0.9, this.ch.play(name) || 0);
  }
  shrugOff() { this.ch.setWaving(false); this.waved = true; this.state = 'shrug'; this.t = this.ch.play('shrug') || 1; }
  carReady(speedy) {
    this.emote(this.car?.won ? 'star' : 'happy', 2.2);
    this.state = 'salute'; this.idleYaw = null;
    const pl = this.sys.ctx.player.pos; this.targetYaw = Math.atan2(pl.x - this.pos.x, pl.z - this.pos.z);
    this.path = [];
    this.t = this.ch.play(this.car?.won ? 'salute' : 'nod') || 0.7;
  }
  goCurb() { this.goIn(); }
  /** The driver's door of the car, on its left. */
  goIn() {
    const c = this.car; if (!c) return;
    const s = this.pos.x < c.pos.x ? -1 : 1;
    this.state = 'goIn'; this.idleYaw = null;
    if (Math.abs(angleDiff(c.yaw, Math.PI)) > 0.5) { this.path = [this.doorOf(c)]; return; }      // (not on the boss spot or a lift)
    this.path = [{ x: c.pos.x + s * 1.2, z: Math.max(c.pos.z + 1.7, this.pos.z) }, { x: c.pos.x + s * 1.15, z: c.pos.z + 0.75 }];
  }
  update(dt) {
    if (this.state === 'hopOut' || this.state === 'boarding' || this.state === 'leaving') { super.update(dt); this.mover.hidden = this.state !== 'leaving'; return; }
    const idle = this.step(dt);
    this.mover.hidden = idle;
    const c = this.car;
    if (this.state === 'toLounge' && idle) this.state = 'lounge';
    if (this.state === 'lounge') {
      if (this.watchBay) { const b = this.watchBay; this.watchBay = null; this.watch(b); }
      if (idle && !this.waved) { this.waved = true; this.ch.setWaving(true); }
      if (idle && this.pointTo && (this.pointT -= dt) <= 0) {
        this.pointing = !this.pointing; this.ch.setWaving(!this.pointing);
        this.idleYaw = this.pointing ? Math.atan2(this.pointTo.x - this.pos.x, this.pointTo.z - this.pos.z) : this.watchYaw ?? 0;
        this.pointT = this.pointing ? (this.ch.play('pointAt') || 1) + 0.3 : 1.9;
      }
    } else if (this.state === 'shrug' || this.state === 'salute') { this.t -= dt; if (this.t <= 0) this.goIn(); }
    else if (this.state === 'goIn' && idle && c && c.pos.y < 0.05) this.hopIn();
    this.emo.update(dt, this.group);
  }
}

// ------------------------------------------------------------------ the system
registerSystem('specials', (ctx) => createSpecials(ctx));

let live = null;
/** Dev: __game.special('express' | 'mystery', { fault, service }) brings one now, __game.specialState() tells how it goes. */
function debug() {
  const g = typeof window !== 'undefined' && window.__game;
  if (!g) return;
  g.special = (id, opts) => live?.start(id, opts);
  g.specialState = () => live?.state();
}

function createSpecials(ctx) {
  const fac = ctx.facilities.garage;
  const mark = createBossSpot(SPOT.w, SPOT.d);
  mark.group.position.set(SPOT.x, 0, SPOT.z); mark.group.visible = false;
  ctx.root.add(mark.group);
  let cur = null, wait = SPECIALS.first, lotT = 0, t = 0, glow = 0, hintT = 0, ptr = null, opened = false;
  const offs = [], drivers = [], guests = [], counts = { offers: 0, taken: 0, ignored: 0, won: 0, released: 0 };

  function hint(id, text) {
    if (!text || state.specials.hints[id]) return;
    state.specials.hints[id] = 1; save();
    ui.hint(text); hintT = HINT_TIME;
  }
  const clearHint = () => { if (hintT > 0) { hintT = 0; ui.hint(null); } };

  /** Moments that belong to something else: a rescue, painting, building, a sheet or the first steps. */
  function allowed() {
    const pl = ctx.player;
    if (!pl.onFoot || lotT < SPECIALS.lot || ui.anyModalOpen?.() === true) return false;
    if (fac.board?.isOpen || ctx.cat?.cosy || ctx.fishing?.busy || ctx.trial?.busy) return false;
    for (const c of ctx.rescue?.calls || []) if (c.state === 'dropping' || (c.claimedBy !== 'dispatcher' && (c.state === 'hooking' || c.state === 'towing'))) return false;
    // somebody still drives over the mark (a car the player left there ...): wait until it is empty
    for (const c of ctx.allCars) if (Math.abs(c.pos.x - SPOT.x) < 1.6 && Math.abs(c.pos.z - SPOT.z) < 2.6) return false;
    const e = fac.h('entryPath').spawn; for (const c of ctx.allCars) if (Math.hypot(c.pos.x - e.x, c.pos.z - e.z) < 3.4) return false;      // (somebody is just coming out of the tunnel there)
    return true;
  }

  /** Whose turn it is: the next in SPECIALS.order that may come now. */
  function nextKind() {
    const order = SPECIALS.order, n = order.length;
    for (let i = 0; i < n; i++) { const id = order[(state.specials.turn + i) % n], K = KINDS[id]; if (K && K.can?.(ctx) !== false) return id; }
    return null;
  }
  function start(id = null, opts = {}) {
    if (cur) return null;
    id ||= nextKind();
    const K = KINDS[id];
    if (!K) return null;
    const look = K.look(ctx, opts), car = new SpecialCar(fac.cars, id, look, K.types(ctx, look, opts));
    car.ownerLook = K.driver?.(car.look); seatOwner(car);
    const s = fac.h('entryPath').spawn, L = LAYOUT;
    car.pos.set(s.x, 0, s.z);
    car.setPath([{ x: L.carEntry[0].x, z: L.carEntry[0].z }, { x: L.carEntry[0].x, z: L.bossLaneZ }, { x: SPOT.x - 2.4, z: L.bossLaneZ }, { x: SPOT.x, z: SPOT.z + 2.4 }, { x: SPOT.x, z: SPOT.z }], { restYaw: Math.PI });
    car.mode = 'offerIn'; car.asks = true;
    fac.cars.add(car);
    cur = { id, K, car, phase: 'coming', t: 0, enter: 0, away: 0, still: 0, seen: 0, driver: null, bay: null };
    counts.offers++;
    car.job = K.begin(car, ctx, sys, opts);
    car.onOffer = arrive;
    car.onLift = (bay) => {
      cur.phase = 'lift'; cur.bay = bay; cur.t = cur.away = cur.still = 0;
      cur.driver?.watch(bay);
      if (K.hintAt === 'lift') { clearHint(); hint(id, K.hint); }
      car.job.onLift(bay);
    };
    return car;
  }

  function arrive() {
    const car = cur.car, K = cur.K;
    cur.phase = 'waiting'; cur.t = 0;
    const o = cur.driver = new Driver(fac.owners, car);
    car.owner = o; fac.owners.list.push(o); drivers.push(o);
    car.tag.setVisible(true); car.jobsDirty = true;
    ctx.sfxAt('offer', car.pos);
    car.job.arrive?.();
    if (K.hintAt === 'arrive') hint(cur.id, K.hint);
    ptr = ctx.pointers.add({ kind: 'goal', icon: K.icon, worldPos: new THREE.Vector3(SPOT.x, 1, SPOT.z) });
    ctx.guide?.show('special', { pos: SPOT, icon: K.icon, up: 0.9, zone: { w: SPOT.w, d: SPOT.d, r: 0.3 } });
    events.emit('special:offer', { id: cur.id });
  }
  const dropPointer = () => { ptr?.remove(); ptr = null; ctx.guide?.hide('special', true); };

  /** Nobody came: a friendly shrug, the driver gets in and drives off by the exit lane. Nothing is lost. */
  function leave() {
    const { car, driver } = cur;
    cur.phase = 'leaving'; cur.t = 0; counts.ignored++;
    dropPointer(); clearHint();
    driver.shrugOff();
    ctx.sfxAt('offer-bye', car.pos);
    car.job.leave?.();
    car.tag.setVisible(false);
  }
  function driveOff(car) {
    if (car.wayOut) { car.mode = 'exiting'; car.holding = false; car.setPath(car.wayOut); ctx.sfxAt('engine', car.pos); return; }
    car.mode = 'reversing';
    car.setPath([{ x: SPOT.x, z: LAYOUT.exitLaneZ }], { reverse: true, restYaw: Math.PI });
    ctx.sfxAt('engine', car.pos);
  }

  /** From now on a normal car: the crew may work on it, normal pay, no harm done. */
  function release() {
    if (!cur || cur.phase !== 'lift' || !cur.car.bossOnly) return;
    const car = cur.car;
    car.bossOnly = false; car.promise(0); car.bonusText = null;
    cur.phase = 'normal'; counts.released++;
    clearHint();
    car.job.release?.();
    car.markJobsDirty();
  }

  function onRepaired(e) {
    if (!cur || e.car !== cur.car) return;
    const { car } = cur;
    cur.phase = 'out'; cur.t = 0;
    clearHint();
    if (car.won) { counts.won++; state.specials.won++; ctx.fx.confetti({ x: car.pos.x - 0.8, y: car.pos.y + 0.6, z: car.pos.z }); ctx.fx.confetti({ x: car.pos.x + 0.8, y: car.pos.y + 0.6, z: car.pos.z }); ctx.sfxAt('special-won', car.pos, true); }
    car.job.finished?.(car.won);
  }
  offs.push(events.on('car:repaired', onRepaired));

  function end() {
    dropPointer(); clearHint();
    state.specials.turn = (Math.max(0, SPECIALS.order.indexOf(cur.id)) + 1) % SPECIALS.order.length;
    cur = null;
    wait = rand(...SPECIALS.every);
  }

  /** How far the player is from getting in: standing at the waiting car fills it. */
  function updateWaiting(dt) {
    const pl = ctx.player, car = cur.car;
    const near = pl.onFoot && Math.abs(pl.pos.x - car.pos.x) < CAR.width / 2 + REACH && Math.abs(pl.pos.z - car.pos.z) < CAR.length / 2 + REACH;
    cur.enter = near && pl.speed < 1.6 ? cur.enter + dt : Math.max(0, cur.enter - dt * 2);
    const left = 1 - cur.t / SPECIALS.wait;
    if (car.job.offer) car.job.offer(clamp(left, 0, 1)); else car.tag.setPatience(clamp(left, 0, 1));
    if (cur.enter >= pl.enterDelay(car.pos) && cur.driver.state !== 'hopOut') {
      cur.phase = 'taken'; cur.t = 0; counts.taken++;
      dropPointer(); clearHint();
      cur.driver.taken();
      car.tag.setVisible(false);
      pl.enterCar(car);
      events.emit('special:taken', { id: cur.id });
    } else if (left <= 0 && !near) leave();
  }

  /** On the lift: it goes to the crew when the player stays away or nothing happens for a long time. */
  function updateLift(dt) {
    const car = cur.car, pl = ctx.player, bay = cur.bay;
    if (!car.bossOnly) return;
    const near = pl.onFoot && Math.abs(pl.pos.x - bay.x) < 2.3 && Math.abs(pl.pos.z - bay.z) < 3.2;
    cur.away = near ? 0 : cur.away + dt;
    let done = car.job.progress?.() || 0;
    for (const j of car.jobs) done += j.state === 'done' ? 3 : j.state === 'ready' ? 1 + j.progress : j.incoming ? 0.5 : 0;
    if (done !== cur.seen) { cur.seen = done; cur.still = 0; } else cur.still += dt;
    if (cur.away >= (cur.K.away ?? SPECIALS.away) || cur.still >= SPECIALS.stuck) release();
  }

  // ---------------------------------------------------------------- without a lift (car.ownWay)
  const piles = {};
  /** The last metre: the car rolls onto the boss spot by itself, straightens, and whoever drives gets out on the way. */
  function dock(car, then) {
    const x = car.pos.x, z = car.pos.z, y = car.yaw, dy = angleDiff(y, Math.PI), d = Math.hypot(SPOT.x - x, SPOT.z - z);
    car.mode = 'snap'; car.path.length = 0; car.speed = car.vx = car.vz = 0;
    tween({ duration: clamp(0.3 + d * 0.16, 0.35, 0.8), ease: ease.outQuad,
      onUpdate: (e, k) => { car.pos.x = x + (SPOT.x - x) * e; car.pos.z = z + (SPOT.z - z) * e; car.yaw = y + dy * e; car.wheelSpeed = (1 - k) * 4; },
      onComplete: () => { car.wheelSpeed = 0; car.mode = 'offer'; car.restYaw = Math.PI; then?.(); } });
  }
  /** The owner says it with one gesture, pays on the spot and drives off. pay = { total, won }: won = by the player's own hand. at: where the money lands. */
  function settle(car, pay, how = 'nod', at = null) {
    if (!cur || cur.car !== car) return;
    if (!pay.won) { car.promise(0); counts.released++; } else { car.won = true; car.reward = pay.total; }
    car.bossOnly = false;
    cur.driver.verdict(how);
    const p = at || { x: SPOT.x, z: SPOT.z - 2.2 }, pile = piles[p.x + ',' + p.z] ||= new CashPile(ctx, p.x, 0, p.z, { radius: 1.35 });
    const n = clamp(Math.round(4 + car.types.length * 2), 3, 10), each = Math.floor(pay.total / n), from = new THREE.Vector3(cur.driver.pos.x, 1.1, cur.driver.pos.z);
    for (let i = 0; i < n; i++) pile.add(i === n - 1 ? pay.total - each * (n - 1) : each, from, 0.25 + i * 0.06);
    ui.floatText({ x: car.pos.x, y: car.pos.y + 2.6, z: car.pos.z }, '+$' + fmt(pay.total), 'cash');
    for (const j of car.jobs) j.state = 'done';
    fac.h('onFinished', car, { total: pay.total, base: pay.total, speedy: true, streakMult: 1 });      // -> car:repaired -> onRepaired
    cur.phase = 'leaving'; cur.t = 0;
  }

  const sys = {
    start, release, hint, counts, dock, settle, nextKind,
    /** People who stay a little longer than the job: { update(dt), done, dispose() }, looked after until they are done. */
    keep(g) { guests.push(g); return g; },
    /** Is a place kept free for the car on its way there? place: a facility or 'wash'. */
    holdBay: (place) => !!cur?.car.job?.holds?.(place),
    phase(name) { if (cur) { cur.phase = name; cur.t = 0; } },
    get current() { return cur; },
    /** A mechanic with nothing to do stands by, arms folded, a step back from the boss's car: { x, z, yaw } or null. */
    watchSpot(m) {
      if (!cur || cur.phase !== 'lift' || m.fac !== fac || !cur.car.bossOnly) return null;
      if (cur.watcher && cur.watcher !== m && cur.watcher.state === 'watch') return null;
      cur.watcher = m;
      return { x: cur.bay.x - 1.15, z: cur.bay.z - 3.55, yaw: 0.25 };
    },
    state: () => ({ open: opened, wait: +wait.toFixed(1), lot: +lotT.toFixed(1), kind: cur?.id || null, phase: cur?.phase || null, t: +(cur?.t || 0).toFixed(1), mode: cur?.car.mode || null, won: !!cur?.car.won, boss: !!cur?.car.bossOnly, lift: cur?.bay ? cur.bay.index : null, job: cur?.car.job?.state?.() || null, ...counts }),
    update(dt) {
      t += dt;
      for (let i = guests.length - 1; i >= 0; i--) { guests[i].update(dt); if (guests[i].done) guests.splice(i, 1)[0].dispose(); }
      if (hintT > 0) { hintT -= dt; if (hintT <= 0) ui.hint(null); }
      for (let i = drivers.length - 1; i >= 0; i--) if (drivers[i].state === 'gone') { const m = ctx.movers.indexOf(drivers[i].mover); if (m >= 0) ctx.movers.splice(m, 1); drivers.splice(i, 1); }
      opened = ctx.game.started && mechanicCount() >= SPECIALS.crew;
      mark.group.visible = opened;
      const pl = ctx.player;
      lotT = pl.mode !== 'vehicle' && onLot(pl.pos) ? lotT + dt : 0;
      const wanted = cur?.phase === 'waiting' || !!cur?.car.job?.wantsSpot?.();
      glow += ((wanted ? 1 : 0) - glow) * damp(6, dt);
      mark.set(glow * (0.72 + 0.28 * Math.sin(t * 5)), cur?.phase === 'waiting' ? Math.min(1, cur.enter / PLAYER.enterCarDelay) : 0);
      if (!cur) {
        if (!opened) return;
        wait = Math.max(0, wait - dt);
        if (wait <= 0 && allowed()) start();
        return;
      }
      cur.t += dt;
      const car = cur.car;
      ptr?.setVisible(lotT > 0);
      switch (cur.phase) {
        case 'coming': cur.held = car.speed > 0.3 ? 0 : (cur.held || 0) + dt; if (cur.held > 25 && !ctx.near(car.pos, 3)) { cur.held = 19; car.asks = false; car.ghostT = 3; car.ghostBy = 'all'; car.forced = true; } break;       // it has stood that long, wedged behind something, and nobody looks: it gets through
        case 'waiting': updateWaiting(dt); break;
        case 'leaving': if (car.ownerIn && car.mode === 'offer') driveOff(car); break;
        case 'lift': updateLift(dt); break;
      }
      if (car.mode === 'gone' || car.mode === 'exiting') end();
    },
    dispose() {
      for (const f of offs) f();
      for (const g of guests) g.dispose(); guests.length = 0;
      dropPointer(); clearHint();
      mark.dispose();
      if (live === sys) live = null;
    },
  };
  live = sys;
  queueMicrotask(debug);             // window.__game exists once the first world is up
  return sys;
}
