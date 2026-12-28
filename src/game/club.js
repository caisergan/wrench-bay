// The Platinum Club (TOWN.md 4.9): few cars, each one an event, and care pays. A third facility on the facility machine (TOWN.md 6a) with its own
// second half. One car's way:
//   lane      rolls to the red carpet; its owner gets out, walks the carpet, takes a sofa. Nobody hurries: the sand has not started yet
//   driven    by the player or the host onto a gold lift. A bump faster than VIP.bumpSpeed cracks the first star
//   lift      2..4 jobs, a gold case each (one kind for every fault). The second star is the sand glass: it runs from the moment somebody took the car
//   turntable the doorman backs it out (club-table.js); the cloth fills the third star, side by side
//   goodbye   the owner comes down the carpet, looks, pays into the boss's hand or onto the tray, gets in; the turntable has turned it to the exit
// The stars over the car are the only sign. No fail, no countdown, nobody gets angry: a star just stays empty.
// This file: the car with its stars, the gold lift, the owners, the facility. club-staff.js: doorman, host, master tech, detailer, barista.
// Debug: __game.spawnVip({ type, jobs }), __game.club().
import * as THREE from 'three';
import * as M from '../models/index.js';
import { lookOf } from '../models/cars.js';
import { VIP, VIP_CAR_TYPES, VIP_UNLOCKS, PROBLEMS, ECONOMY, TOWN } from '../config.js';
import { state, townUnlocked, setStreak, addFame, addGems, upgradeValue, vipPayout, proValue, crewMult, unlockedPartTypes, isUnlocked, addOfflineSource, owns, hasManager } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { PLACES, pieceSolids } from '../models/world/vip-places.js';
import { createTray, TRAY_Y } from '../models/special/club.js';
import { registerFacility } from './registry.js';
import { DEFAULT_HOOKS, townChain, previewObj, staffPreview } from './facility.js';
import { Car } from './cars.js';
import { Bay } from './lifts.js';
import { Owner } from './owners.js';
import { CashPile } from './cash.js';
import { createTable } from './club-table.js';
import { Host, MasterTech, Detailer, Barista } from './club-staff.js';
import { createClubGuide } from './club-guide.js';
import { roundCar } from './polish.js';
import { popIn } from './tween.js';
import { act, hands } from './moods.js';
import { angleDiff, clamp, damp, rand } from './util.js';

const KIT = 'premium', R90 = Math.PI / 2;
const _v = new THREE.Vector3();
const has = (id) => townUnlocked(id);

// ------------------------------------------------------------------ the car and its stars
export class ClubCar extends Car {
  constructor(sys, opts) {
    super(sys, opts);
    // every fault takes the same gold case; what it is shows on the car, in the bubble and in the movement of whoever repairs it
    this.kinds = this.types.slice();
    this.jobs.forEach((j, i) => { j.kind = this.kinds[i]; j.type = KIT; });
    this.types = this.kinds.map(() => KIT);
    this.vip = true; this.tag.setVip(false);
    /** true = earned, false = lost, null = open. sand: what is left of the time; shine: how far the cloth has got (0..1 each). */
    this.stars = { careful: null, fast: null, spotless: null };
    this.shine = 0; this.gloss = [0.32, 0.32, 0.32, 0.32]; this.done = [0, 0, 0, 0];
    this.byHand = false;                   // the player's own cloth has touched it
    this.tips = 0; this.bumpT = 0; this.shake = 0;
    this.model.setGloss?.(this.gloss);
    this.showStars();
  }
  get count() { const s = this.stars; return (s.careful === true) + (s.fast === true) + (s.spotless === true); }
  /** A star fills up: the first, second or third one (n), whichever it is. */
  earn(name, mine) { if (this.stars[name] !== null) return; this.stars[name] = true; this.ctx.sfxAt('star-fill', this.pos, mine, { n: this.count }); }
  jobDone(job) {
    job.state = 'done'; job.progress = 0; job.claim = null;
    const i = this.remaining.indexOf(job.kind); if (i >= 0) this.remaining.splice(i, 1);
    this.model.setProblems(this.remaining);
    this.jobsDirty = true;
  }

  // ---- fast: the sand runs once somebody has taken the car. Waiting in the lane costs nothing.
  startPatience() {}
  runSand() {
    if (this.patienceOn || this.patienceGone || this.stars.fast !== null) return;
    this.patience = this.patienceMax = this.fac.h('patience', this); this.patienceOn = true;
  }
  updatePatience(dt) {
    if (!this.patienceOn && this.mode !== 'arriving' && this.mode !== 'queued' && this.stars.fast === null && !this.finished) this.runSand();
    if (!this.patienceOn) return;
    this.patience = Math.max(0, this.patience - dt);
    if (this.patience <= 0) { this.patienceOn = false; this.patienceGone = true; }      // the star stays empty, that is all
  }
  // ---- careful: the player at the wheel ran into something. push = m/s it was pushed back with
  onPush(push) {
    const A = this.fac.L.driveArea, r = 0.87, p = this.pos;
    if (push < VIP.bumpSpeed || this.bumpT > 0 || p.x < A.minX + r || p.x > A.maxX - r || p.z < A.minZ + r || p.z > A.maxZ - r) return;      // (the edge of the club is not a wall)
    this.bumpT = 0.7; this.shake = 1;
    this.ctx.sfxAt('star-crack', p, true);
    ctx_dust(this.ctx, p);
    this.owner?.wince?.();
    if (this.stars.careful === null) { this.stars.careful = false; events.emit('vip:bump', { car: this }); }
  }
  showStars() {
    const s = this.stars, sand = s.fast ?? (this.patienceGone ? null : this.patienceOn ? Math.max(0.04, this.patience / this.patienceMax) : null);
    this.tag.call('setStars', [s.careful, sand, s.spotless ?? (this.shine > 0 || this.mode === 'table' ? this.shine : null)]);
  }
  update(dt) {
    super.update(dt);
    if (this.mode === 'gone') return;
    if (this.bumpT > 0) this.bumpT -= dt;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.4); this.group.rotation.z = 0.035 * Math.sin(this.shake * 18) * this.shake; }
    if (this.mode === 'backing') { if (this.drive(dt)) this.fac.table.arrived(this); }
  }
  /** Rolling up to the carpet: the car before it that is just being taken goes first, with room to turn. */
  drive(dt) {
    if (this.mode === 'arriving' || this.mode === 'queued') for (const c of this.fac.cars.list) {
      const dx = c.pos.x - this.pos.x;
      if (c === this || (c.mode !== 'valet' && c.mode !== 'driven' && c.mode !== 'boarding') || c.pos.z < 4.6 || dx < -0.5 || dx > 4.6 || Math.abs(c.pos.z - this.pos.z) > 4) continue;
      this.speed = Math.max(0, this.speed - 9 * dt); this.vx = this.vz = this.wheelSpeed = 0; return false;
    }
    return super.drive(dt);
  }
  updateTag() {
    if (!this.tag.visible) return;
    this.showStars();
    const open = this.mode === 'lift' && !this.finished;             // the gold cases show only while there is something to bring
    if (open !== this.tiles) { this.tiles = open; this.jobsDirty = true; }
    this.tag.place(this.pos.x, this.pos.y + (this.mode === 'lift' ? 0.15 : 0) + this.turnUp + this.tagHop, this.pos.z);
    if (this.jobsDirty) { this.jobsDirty = false; this.tag.setJobs(open ? this.jobs.map((j) => this.fac.h('jobView', j, this)) : []); }
    const r = open ? this.firstReady() : null;
    this.tag.setProgress(r ? r.progress : 0);
  }
}
const ctx_dust = (ctx, p) => ctx.fx.dust?.({ x: p.x, y: 0.3, z: p.z });

// ------------------------------------------------------------------ the gold lift
class GoldLift extends Bay {
  constructor(sys, index, animate) {
    super(sys, index, animate);
    // nothing is thrown on this floor: the money goes to the tray
    const i = this.ctx.piles.indexOf(this.pile); if (i >= 0) this.ctx.piles.splice(i, 1);
    this.pile.group.removeFromParent();
    this.pile = this.fac.tray;
  }
  capture(car, who, driver) {
    super.capture(car, who, driver);
    if (car.stars.careful === null) car.earn('careful', who === 'player');
  }
  /** A perfect turn's tip goes on the bill (turn.js). */
  addTip(n) { if (this.car) this.car.tips += n; }
  finish() {
    const car = this.car;
    this.phase = 'lower'; this.setWorkMat(false); this.dipTo = 0;
    car.tag.setSolid(false);
    car.stopPatience();
    const mine = this.playerInZone();
    if (!car.patienceGone) car.earn('fast', mine);
    this.model.setLight?.('done');
    this.ctx.sfxAt('done', car.pos, mine);
    car.jobsDirty = true;
    this.lowerAndRelease(car);
  }
}

// ------------------------------------------------------------------ the owners
const C = VIP.redCarpet, SEAT_STEP = 0.45, GATE = -3.9;
/** From the end of the carpet to the place in front of a sofa. */
function toSeat(s) {
  return s.x < 41 ? [{ x: 39.78, z: -4.4 }, { x: 39.66, z: s.z }, { x: s.x - SEAT_STEP, z: s.z }] : [{ x: 41.07, z: -4.3 }, { x: 41.07, z: s.z }, { x: s.x - SEAT_STEP, z: s.z }];
}
export class ClubOwner extends Owner {
  constructor(sys, car) { super(sys, car); this.speed = 2.35 * rand(0.95, 1.05); this.standT = 0; }
  loungePath(door, s) {
    const z = this.L.ownerWalkZ;
    return [{ x: door.x, z }, { x: C.x, z }, { x: C.x, z: C.zTo }, { x: C.x, z: GATE }, ...(s.sit ? toSeat(s) : [{ x: s.x, z: s.z }])];
  }
  /** From wherever they are now out to the carpet and down to the car. */
  wayOut() {
    const p = this.pos, out = [];
    if (p.z < GATE + 0.2) { const s = this.seat; if (s && Math.hypot(p.x - s.x, p.z - s.z) < 1) out.push({ x: s.x < 41 ? 39.66 : 41.07, z: s.z }); out.push({ x: p.x < 40.3 ? 39.78 : 41.07, z: -4.35 }, { x: C.x, z: GATE }); }
    if (p.z < C.zTo - 0.3) out.push({ x: C.x, z: Math.max(p.z, C.zTo - 0.2) });
    return out;
  }
  getUp() { act(this, null); if (this.sitting) { this.sitting = false; this.ch.setSitting(false); this.standT = 0.55; } }

  /** Something hit their car: they feel it wherever they are. */
  wince() {
    if (this.state === 'hopOut' || this.state === 'inCar' || this.state === 'boarding' || !this.car) return;
    this.hurt = 2.5;                                      // (first out of the car's way, then the feeling)
  }
  feel(dt) {
    this.hurt -= dt; const p = this.pos;
    if (!this.sitting && this.sys.ctx.allCars.some((c) => c.mode === 'driven' && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 2.5)) return;
    this.hurt = 0; act(this, null); this.winceT = 1.3; this.ch.setMood('sad'); this.ch.play('shakeHead');
  }
  /** club-table.js: the car is done. Down the carpet to where one sees it best. */
  come() {
    if (this.state === 'down' || this.state === 'look' || this.state === 'boarding' || this.state === 'gone') return false;
    if (this.state === 'inCar' || this.state === 'hopOut') return false;
    this.getUp();
    this.path = [...this.wayOut(), { x: VIP.look.x, z: VIP.look.z }];
    if (this.spot) { this.sys.freeSpot(this.spot); this.seat = this.spot = null; }
    this.state = 'down'; this.idleYaw = Math.atan2(VIP.turntable.x - VIP.look.x, VIP.turntable.z - VIP.look.z);
    if (!this.sys.fac.table.bossNear()) this.viaTray();
    return true;
  }
  /** On the way past the tray with nobody at the car to give it to: stop there first. */
  viaTray() {
    const T = VIP.tray, i = this.path.findIndex((p) => p.x === VIP.look.x && p.z === VIP.look.z);
    if (this.state !== 'down' || i < 0 || this.pos.z > T.z + 0.6) return false;
    const pre = this.path.slice(0, i).filter((p) => p.z < T.z - 0.3);
    this.trayPath = [{ x: C.x, z: C.zTo }, { x: VIP.look.x, z: VIP.look.z }];
    this.path = [...pre, { x: T.x + 0.62, z: T.z }]; this.state = 'toTray';
    return true;
  }
  /** The boss was here a moment ago and has run off: the rest goes to the tray after all. */
  backToTray() { const T = VIP.tray; this.trayPath = [{ x: VIP.look.x, z: VIP.look.z }]; this.path = [{ x: 38.6, z: 0.4 }, { x: T.x - 0.6, z: T.z + 0.1 }]; this.state = 'toTray'; }
  /** Up to the boss, wherever they stand near the car; club-table.js meet() when there, missed() when they are gone. */
  toBoss() { this.state = 'toBoss'; this.bossT = 0; this.wayT2 = 0; }
  walkToBoss(dt) {
    const pl = this.sys.ctx.player, T = this.sys.fac.table, dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
    this.bossT += dt;
    if (!pl.onFoot || d > 8 || this.bossT > 4.5) { this.path = []; T.missed(this); return; }
    if (d < 1.35) { this.path = []; T.meet(this); return; }
    if ((this.wayT2 -= dt) > 0) return;
    this.wayT2 = 0.25; const c = this.car.pos;
    this.path = roundCar(this.pos, c, { x: pl.pos.x - dx / d * 1.05, z: pl.pos.z - dz / d * 1.05 }, 2.15, 1.5);      // (the car stands across now)
  }
  carReady() {}
  board() {}
  goCurb() {}
  leavePath() { return [...this.wayOut(), { x: C.x, z: C.zFrom }, { x: 42.3, z: 9 }, { x: 42.3, z: 11.4 }, { x: 47, z: 11.4 }]; }
  abandon() { this.getUp(); super.abandon(); }

  update(dt) {
    if (this.state === 'inCar' || this.state === 'hopOut' || this.state === 'boarding') { super.update(dt); return; }
    const hold = () => { this.cur = 0; this.ch.update(dt, 0); this.emo.update(dt, this.group); };
    if (this.standT > 0) { this.standT -= dt; hold(); return; }
    if (this.hurt > 0) this.feel(dt);
    if (this.winceT > 0) { this.winceT -= dt; if (this.winceT <= 0) this.ch.setMood('neutral'); if (!this.sitting) { const c = this.car; if (c) { this.targetYaw = Math.atan2(c.pos.x - this.pos.x, c.pos.z - this.pos.z); this.yaw += angleDiff(this.yaw, this.targetYaw) * damp(9, dt); this.group.rotation.y = this.yaw; } hold(); return; } }
    if (this.state === 'gesture') { this.gestT -= dt; this.turnTo(dt); hold(); if (this.gestT <= 0) { this.state = this.nextState; this.then?.(); } return; }
    if (this.state !== 'lounge' && this.state !== 'look' && this.giveWay(dt, this.sys.ctx.allCars, this.state === 'toLounge' ? this.L.queueLaneZ : null)) { hold(); return; }
    const idle = this.step(dt);
    switch (this.state) {
      case 'toLounge': if (idle) { this.state = 'lounge'; this.seat = this.spot; } break;
      case 'lounge': this.lounge(dt); break;
      case 'down': if (idle) this.state = 'look'; break;
      case 'toTray': if (idle) this.sys.fac.table.atTray(this); break;
      case 'toBoss': this.walkToBoss(dt); break;
      case 'toDoor': if (idle) this.hopIn(); break;
      case 'leaving': if (idle) this.sys.remove(this); break;
    }
    this.emo.update(dt, this.group);
  }
  turnTo(dt) { if (this.faceTo) { this.targetYaw = Math.atan2(this.faceTo.x - this.pos.x, this.faceTo.z - this.pos.z); this.yaw += angleDiff(this.yaw, this.targetYaw) * damp(9, dt); this.group.rotation.y = this.yaw; } }
  /** One movement where they stand, then the next state. */
  gesture(name, next, { face = null, least = 0.7, then = null } = {}) {
    this.path = []; this.faceTo = face; this.state = 'gesture'; this.nextState = next; this.then = then;
    this.gestT = Math.max(least, this.ch.play(name) || 0);
  }
  /** To the driver's door of the car that stands ready. */
  toDoor() { this.state = 'toDoor'; this.path = roundCar(this.pos, this.car.pos, this.doorOf(this.car), 2.05, 1.02, 0.12); this.idleYaw = null; }
  doorOf(car, out = {}) { const s = Math.sin(car.yaw), c = Math.cos(car.yaw); out.x = car.pos.x + c * 1.12 - s * 0.35; out.z = car.pos.z - s * 1.12 - c * 0.35; return out; }

  /** On the sofa: a drink once there is a bar, else the phone. Nobody taps their foot here. */
  lounge(dt) {
    const s = this.spot;
    if (s?.sit && !this.sitting) { if (Math.abs(angleDiff(this.yaw, s.yaw)) < 0.2) { this.sitting = true; this.ch.setSitting(true); } return; }
    if (s?.sit) { const k = damp(9, dt); this.pos.x += (s.x - this.pos.x) * k; this.pos.z += (s.z - this.pos.z) * k; this.yaw = s.yaw; this.group.rotation.y = s.yaw; }
    this.passT = (this.passT ?? rand(0.5, 2)) - dt;
    if (this.passT > 0) return;
    if (this.actName) { act(this, null); this.passT = rand(1, 3); return; }
    const list = has('vip_bar') ? ['sip', 'sip', 'readPhone', 'sip'] : ['readPhone', 'phone', 'readPhone'];
    act(this, list[Math.floor(Math.random() * list.length)]); this.passT = rand(6, 12);
  }
}

// ------------------------------------------------------------------ the facility
const roll = (table) => { let sum = 0; for (const k in table) sum += table[k].weight; let r = Math.random() * sum; for (const k in table) { r -= table[k].weight; if (r <= 0) return k; } return Object.keys(table)[0]; };

/** What a piece of the chain puts into the hall. from = where it was bought (null: from the save). */
function furnish(fac, u, from) {
  const { ctx } = fac, P = PLACES, S = pieceSolids(), put = (id, model, at, solids) => {
    model.position.set(at.x, 0, at.z); model.rotation.y = at.yaw || 0; ctx.root.add(model); fac.pieces[id] = model;
    if (from) popIn(model, 1, 0.5);
    for (const b of solids || []) fac.solids.push(ctx.solids.add({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ }));
  };
  switch (u.type) {
    case 'bar': put('bar', M.createVipBar(), P.bar, S.bar); fac.barista = new Barista(fac, from); return true;
    case 'tech': fac.staff.addMechanic(0, from); return true;
    case 'host': put('host', M.createHostStand(), P.hostStand, S.hostStand); fac.staff.addValet(from); return true;
    case 'detailer': put('kit', M.createPolishKit(), P.polishKit, S.polishKit); fac.detailer = new Detailer(fac, from); return true;
    case 'paparazzi': { const w = M.createPaparazziWall(); put('wall', w.group, P.photoWall, S.photoWall); fac.wall = w; if (from) w.setFlash(); return true; }
  }
  return false;
}

export const CLUB_DEF = {
  id: 'vip', property: 'vip', layout: { ...VIP, loungeSpots: VIP.loungeSpots.map((s) => ({ ...s, yaw: -R90, sit: true })) },
  stayText: "The guests' cars stay at the club", noFreeText: 'No free gold lift',
  initial: { stations: [KIT], bays: [0] },
  unlocks: townChain(VIP_UNLOCKS),
  classes: { Car: ClubCar, Bay: GoldLift, Owner: ClubOwner, Mechanic: MasterTech, Valet: Host },
  hooks: {
    rollLook: (fac, opts) => ({ ...lookOf(opts.type && VIP_CAR_TYPES[opts.type] ? opts.type : roll(VIP_CAR_TYPES)), vip: false }),
    rollJobs(fac, opts) {
      const [a, b] = VIP.jobs, n = opts.jobs || a + Math.floor(Math.random() * (b - a + 1)), types = unlockedPartTypes();
      return Array.from({ length: n }, () => types[Math.floor(Math.random() * types.length)]);
    },
    ownerLook: () => M.vipCustomerLook(),
    jobView: (fac, j) => ({ type: j.kind, gold: true, state: j.state }),
    patience: (fac) => VIP.patience * (has('vip_bar') ? VIP.barPatienceMult : 1) * fac.patienceMult(),
    spawnInterval: (fac) => VIP.spawnInterval * (has('vip_paparazzi') ? VIP.paparazziMult : 1) * fac.spawnMult(),
    onArrived(fac, car) {
      events.emit('car:arrived', { vip: true, facility: fac.id });
      fac.ctx.sfxAt('club-arrive', car.pos);
      fac.flash();
      fac.staff.valet?.greet(car);
    },
    bayModel: () => M.createGoldLift(),
    workTime: () => VIP.work,
    playerRate: () => upgradeValue('repair'),
    staffRate: () => ECONOMY.mechanicRate * upgradeValue('repair') * crewMult() * VIP.techPace,
    stationModel: () => M.createPremiumCabinet(),
    partType: () => KIT, stationIcon: () => KIT,
    restockTime: () => VIP.kitRestock * upgradeValue('supply'),
    stationMax: () => VIP.kitMax + proValue('stock'),
    payout(fac, car) {
      const s = car.stars, pay = vipPayout(car.kinds, { tier: car.tier, stars: [s.careful === true, s.fast === true, s.spotless === true], speedy: s.fast === true, sides: s.spotless === true ? 0 : car.done.filter((d) => d >= 1).length });
      return { ...pay, total: pay.total + car.tips };
    },
    /** The table asks for the car itself, when it is empty and somebody can sit at the wheel. */
    depart: () => true,
    mechanicLook: () => M.masterTechLook(),
    valetLook: () => M.hostLook(),
    applyUnlock(fac, u, from) { if (!furnish(fac, u, from)) DEFAULT_HOOKS.applyUnlock(fac, u, from); },
    previewModel(fac, u) {
      const P = PLACES, at = (obj, p) => ({ obj, x: p.x, z: p.z, yaw: p.yaw });
      switch (u.type) {
        case 'bar': return at(M.createVipBar(), P.bar);
        case 'paparazzi': return at(M.createPaparazziWall().group, P.photoWall);
        case 'bay': return at(previewObj(M.createGoldLift()), fac.L.bays[u.index]);
        case 'tech': return staffPreview(fac, M.masterTechLook(), fac.L.staffIdle[0]);
        case 'host': { const g = new THREE.Group(), who = staffPreview(fac, M.hostLook(), VIP.host).obj; who.position.set(VIP.host.x - P.hostStand.x, 0, VIP.host.z - P.hostStand.z); g.add(M.createHostStand(), who); return at(g, P.hostStand); }
        case 'detailer': return staffPreview(fac, M.detailerLook(), fac.L.staffIdle[1]);
      }
      return DEFAULT_HOOKS.previewModel(fac, u);
    },
  },
  /** Before the lifts and the pieces of the save: what they stand on and pay into. */
  prepare(fac) {
    const { ctx } = fac, T = VIP.tray;
    fac.pieces = {}; fac.solids = [ctx.solids.add({ minX: T.x - 0.2, maxX: T.x + 0.2, minZ: T.z - 0.2, maxZ: T.z + 0.2 })];
    const tray = createTray(); tray.position.set(T.x, 0, T.z); ctx.root.add(tray);
    fac.tray = new CashPile(ctx, T.x, TRAY_Y - 0.02, T.z, { scale: 0.42, radius: 1.45, cap: 14, cells: [{ x: -0.1, z: 0 }, { x: 0.1, z: 0 }] });
    fac.tray.fac = fac;                                                                  // away.js: coming home to this place
    fac.tray.reach = [{ x: 38.25, z: VIP.staffLaneZ }, { x: 38.25, z: -1.45 }, { x: 39.15, z: -1.25 }];      // manager.js: his way to it, between the lift and the rope
    const kept = Math.round(state.town.safes.tray || 0); if (kept > 0) fac.tray.add(kept);
    fac.flash = () => { if (fac.wall?.setFlash()) ctx.sfxAt('club-flash', fac.pieces.wall.position); };
    // only the first car of the lane is offered: nobody gets into the second one while they polish beside it
    const waits = fac.cars.isWaiting; fac.cars.isWaiting = (car) => car === fac.cars.lane[0] && waits(car);
    fac.owners.overflowSpot = (k) => ({ x: 39.4 + (k % 3) * 0.7, z: -3.6 + Math.floor(k / 3) * 0.7, yaw: 0 });
    fac.table = createTable(fac); fac.guide = createClubGuide(fac);
    /** away.js: the one thing that is worth coming over for: three sides shine, the last one is the boss's. */
    fac.wants = () => (fac.table.waits ? fac.table.car : null); fac.wantText = 'the last side is yours';
    queueMicrotask(debug);                                // (window.__game exists once the first world is up)
    const staff = fac.staff.update;
    fac.staff.update = (dt, t) => {
      staff(dt, t); fac.table.update(dt); fac.guide.update(dt); fac.detailer?.update(dt); fac.barista?.update(dt); fac.wall?.update(dt, 0);
      state.town.safes.tray = Math.round(fac.tray.amount + fac.tray.incoming);
    };
  },
  teardown(fac) { fac.table.dispose(); fac.guide.dispose(); for (const b of fac.solids) fac.ctx.solids.remove(b); },
};
registerFacility(CLUB_DEF);

/** The club is done with a car (club-table.js): what it brought besides the money. */
export function onGoodbye(fac, car, pay) {
  const S = state.town.stats, st = state.stats, stars = car.count, perfect = stars === 3;
  st.repaired++; st.jobsDone += car.kinds.length; st.vips++;
  S.vipServed = (S.vipServed | 0) + 1; if (perfect) S.vipPerfect = (S.vipPerfect | 0) + 1;
  if (car.stars.fast === true) setStreak(state.streak + 1);                            // (a slow car does not end the garage's streak: the club has no fail)
  const gems = perfect ? VIP.gemsPerfect : VIP.gems; addGems(gems);
  addFame(perfect ? 'vipPerfect' : 'vip', car.pos);
  events.emit('vip:done', { stars, total: pay.total, gems, perfect: S.vipPerfect, flow: !!car.flow, byHand: car.byHand, facility: fac.id, car });
  return gems;
}

// ------------------------------------------------------------------ offline income (TOWN.md 4.17)
// Counts once the club runs itself (host + master tech): their two stars, one car per arrival; in full with the club manager, else at 50 %.
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
addOfflineSource(() => {
  if (!owns('vip') || !has('vip_host') || !has('vip_tech')) return 0;
  const kinds = Object.values(VIP_CAR_TYPES), tier = kinds.reduce((a, k) => a + k.tier * k.weight, 0) / kinds.reduce((a, k) => a + k.weight, 0);
  const perCar = mean(unlockedPartTypes().map((k) => vipPayout([k], { tier, stars: 2 }).total)) * mean(VIP.jobs);
  return perCar / (VIP.spawnInterval * (has('vip_paparazzi') ? VIP.paparazziMult : 1)) * ECONOMY.offlineEfficiency * (hasManager('vip') ? 1 : 0.5);
});

// ------------------------------------------------------------------ debug helpers on window.__game
function debug() {
  const g = typeof window !== 'undefined' && window.__game;
  if (!g) return;
  const fac = () => g.world?.facilities?.vip || null;
  g.spawnVip = (o = {}) => fac()?.cars.spawn(o, true)?.id ?? null;
  g.club = () => { const f = fac(); return f && { cars: f.cars.list.map((c) => ({ id: c.id, type: c.look.type, mode: c.mode, stars: { ...c.stars }, sand: c.patienceOn ? +(c.patience / c.patienceMax).toFixed(2) : null, shine: +c.shine.toFixed(2), jobs: c.jobs.map((j) => `${j.kind}:${j.state}`), owner: c.owner?.state })), table: f.table.state(), doorman: f.table.doorman.state, tray: f.tray.amount }; };
}
