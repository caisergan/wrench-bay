// Car owners on foot: out of their car in the drop-off lane -> lounge spot -> curb -> back in by the door.
// car.ownerLook is made with the car: the driver behind the glass is the customer who gets out.
// Whoever is not first in the lane stays at the wheel until the car stands at the front, or somebody comes to take it (inCar): no car rolls up empty.
// States: inCar | hopOut | toLounge | lounge | toCurb | toCar | boarding | leaving | gone
// One system per facility. Routes come from overridable methods (loungePath, curbPath, leavePath) so add-ons
// (the lounge annex) or other facilities can send owners elsewhere without copying this file.
import { createCharacter, randomCustomerLook } from '../models/index.js';
import { LAYOUT } from '../config.js';
import { Walker } from './walker.js';
import { getIn, getOut, nearDoor, beside, postOf, shirtOf, DOOR } from './getin.js';
import { Emote, rand, detach } from './util.js';
import { act, passTime } from './moods.js';
import { isUnlocked } from '../core/state.js';

const _d = { x: 0, z: 0 };
export const rollOwnerLook = (fac, car) => (fac.hooks.ownerLook ? fac.h('ownerLook', car) : randomCustomerLook());
/** A customer's car rolls in: who sits at the wheel is who gets out later. */
export function seatOwner(car) { car.ownerLook ??= rollOwnerLook(car.fac, car); car.model.setDriver?.(shirtOf(car.ownerLook)); }

export class Owner extends Walker {
  constructor(sys, car) {
    // car.ownerStart = { look, model?, side?, driver? }: the owner arrives some other way (rescue: gets out of the tow
    // truck's passenger door instead of out of the car)
    const st = car.ownerStart || null;
    super(createCharacter(st?.look || car.ownerLook || rollOwnerLook(sys.fac, car)), 2.5 * rand(0.92, 1.1), Math.PI);
    this.sys = sys; this.car = car; this.fac = sys.fac; this.L = sys.fac.L;
    this.emo = new Emote();
    this.spot = sys.takeSpot();
    this.curbIdx = -2;
    this.pendingReady = false;
    sys.ctx.root.add(this.group);
    if (!st && car.sys.lane.indexOf(car) > 0) { this.state = 'inCar'; this.group.visible = false; this.sitIn(); } else this.comeOut();
  }

  /** Still at the wheel: they are where the car is. Out when it stands at the front, or when the player or the valet comes for it. */
  sitIn() {
    const c = this.car, stands = !c.path.length && c.speed < 0.05;
    this.pos.set(c.pos.x, 0, c.pos.z);
    if (c.mode !== 'queued' && c.mode !== 'arriving') this.comeOut(DOOR.called);
    else if (stands && (c.claim || c.called)) this.comeOut(DOOR.called);
    else if (stands && c.sys.lane[0] === c) this.comeOut(c.fac.bays.freeCount() > 0 ? DOOR.called : DOOR.customer);      // a bay is free: it is their turn
  }
  comeOut(time = DOOR.customer) {
    const car = this.car, st = car.ownerStart || null;
    this.state = 'hopOut'; this.group.visible = true;
    getOut(this, st?.model ?? car.model, {
      side: st?.side ?? 'L', time, driver: st?.driver,
      onDone: () => {
        const door = { x: this.pos.x, z: this.pos.z };
        if (this.state !== 'hopOut') return;
        if (this.pendingReady) { this.goCurb(); return; }
        this.state = 'toLounge';
        this.path = this.loungePath(door, this.spot);
        this.idleYaw = this.spot.yaw ?? Math.PI;
      },
    });
  }

  /** Door of the car -> waiting spot (garage: along ownerWalkZ). */
  loungePath(door, s) {
    const z = this.L.ownerWalkZ;
    return [{ x: door.x, z }, { x: s.x, z }, { x: s.x, z: s.z }];
  }
  /** Where to wait for the car at the curb (i = place in the curb queue). */
  curbPath(i) { return [{ x: this.L.ownerCurb.x - 0.3 - i * 0.8, z: this.L.ownerCurb.z }]; }      // the first one stands right at the car's front door
  /** Car left without us: walk off along the Harbor St sidewalk. */
  leavePath() {
    const sx = this.L.ownerCurb.x + 1.9, sz = LAYOUT.street.sidewalkZ;
    return [{ x: sx, z: this.pos.z }, { x: sx, z: sz }, { x: sx + 7.8, z: sz }];
  }

  emote(kind, t) { this.emo.show(kind, t); }

  /** The car is repaired: walk to the curb (also fine while still walking to the lounge). */
  carReady(speedy, vip) {
    if (this.state === 'inCar') this.comeOut(DOOR.called);
    this.emote(speedy ? (vip ? 'star' : 'happy') : 'angry', 2.4);
    this.ch.setMood(speedy ? 'happy' : 'angry'); this.glad = speedy;
    if (this.state === 'hopOut') { this.pendingReady = true; return; }
    if (this.state === 'toLounge' || this.state === 'lounge') this.goCurb();
  }

  goCurb() {
    this.sys.freeSpot(this.spot); this.spot = null;
    this.state = 'toCurb';
    this.sys.curb.push(this);
    act(this, null);
    // time for a little joy while the car comes down (board() ends it)
    this.joyT = this.sitting || !this.glad || this.sys.curb.length > 1 ? 0 : (this.ch.play('delighted') || 0) * 0.8;
    this.curbIdx = -2;
    this.idleYaw = Math.PI;
  }

  /** The car stopped at pickupStop: walk over and hop in. */
  board(car) {
    if (this.state === 'boarding' || this.state === 'leaving' || this.state === 'gone') return;
    if (this.spot) { this.sys.freeSpot(this.spot); this.spot = null; }
    this.sys.leaveCurb(this);
    this.joyT = 0; act(this, null);
    if (this.state === 'hopOut') { this.pendingReady = true; }
    this.state = 'toCar';
    this.path = [this.doorOf(car)];
    this.idleYaw = Math.PI;
  }

  /** Beside the front door on our side of the car (from the kerb side they slide over to the wheel). */
  doorOf(car, out = {}) { return beside(car.pos, car.yaw, nearDoor(this.pos, car.pos, car.yaw) === 'L' ? 1.12 : -1.12, -0.35, out); }
  hopIn() {
    const car = this.car;
    this.state = 'boarding';
    this.emo.remove();
    getIn(this, car.model, {
      side: nearDoor(this.pos, car.pos, car.yaw), time: DOOR.leave, post: postOf(car.lift),
      onDone: () => { car.ownerIn = true; this.sys.remove(this); },
    });
  }

  /** The car left without us (timeout / world change): walk off down the street. */
  abandon() {
    if (this.state === 'inCar') this.comeOut(DOOR.called);
    if (this.state === 'boarding' || this.state === 'gone' || this.state === 'leaving') return;
    if (this.spot) { this.sys.freeSpot(this.spot); this.spot = null; }
    this.sys.leaveCurb(this);
    this.state = 'leaving'; act(this, null);
    this.car = null;
    this.idleYaw = null;
    this.path = this.leavePath();
  }

  update(dt) {
    if (this.state === 'inCar') { this.sitIn(); this.emo.update(dt, this.group); return; }
    if (this.state === 'hopOut' || this.state === 'boarding') { this.ch.update(dt, 0); this.emo.update(dt, this.group); return; }
    if (this.joyT > 0) { this.joyT -= dt; this.ch.update(dt, 0); this.emo.update(dt, this.group); return; }
    if (this.state !== 'lounge' && this.state !== 'toCar' && this.giveWay(dt, this.sys.ctx.allCars, this.state === 'toLounge' ? this.L.queueLaneZ : null)) { this.cur = 0; this.ch.update(dt, 0); this.emo.update(dt, this.group); return; }
    const idle = this.step(dt);
    switch (this.state) {
      case 'toLounge': if (idle) this.state = 'lounge'; break;
      case 'lounge': if (idle) passTime(this, dt, this.spot?.lounge || (this.fac.id === 'garage' && isUnlocked('coffee'))); break;
      case 'toCurb': {
        const i = this.sys.curb.indexOf(this);
        if (i !== this.curbIdx) {
          this.curbIdx = i;
          this.path = this.curbPath(i); const e = this.path[this.path.length - 1]; this.place = e ? { x: e.x, z: e.z } : null;
        } else if (idle && this.place && Math.hypot(this.pos.x - this.place.x, this.pos.z - this.place.z) > 0.35) this.path = [{ ...this.place }];      // (the player's car pushed them aside: back to where they wait, not in the way of the car before theirs)
        else if (idle && this.glad) { this.glad = false; this.ch.play('goodbye'); }
        break;
      }
      case 'toCar': {
        const car = this.car;
        if (!car || car.mode !== 'waitOwner') break;
        const d = this.doorOf(car, _d);
        if (idle || Math.hypot(this.pos.x - d.x, this.pos.z - d.z) < 0.6) this.hopIn();
        break;
      }
      case 'leaving': if (idle) this.sys.remove(this); break;
    }
    this.emo.update(dt, this.group);
  }
}

export function createOwners(ctx, fac) {
  const L = fac.L;
  const list = [];
  const spots = L.loungeSpots.map((s, i) => ({ x: s.x, z: s.z, yaw: s.yaw, sit: !!s.sit, i, taken: false }));
  const curb = [];
  let pending = 0;
  let overflow = 0;

  const sys = {
    ctx, fac, list, curb, spots,
    freeSpots() { let n = 0; for (const s of spots) if (!s.taken) n++; return n; },
    /** Room for one more customer (a spot that is neither taken nor promised to a car on its way). */
    canReserve() { return sys.freeSpots() - pending > 0; },
    reserve() { pending++; },
    unreserve() { if (pending > 0) pending--; },
    takeSpot() {
      if (pending > 0) pending--;
      const free = spots.filter((s) => !s.taken);
      if (free.length) {
        const s = free[Math.floor(Math.random() * free.length)];
        s.taken = true;
        return s;
      }
      // debug spawns can exceed the lounge: stand on the walkway next to it (an add-on may say where: overflowSpot)
      const k = overflow++ % 6;
      if (sys.overflowSpot) return { ...sys.overflowSpot(k), overflow: true };
      const s0 = L.loungeSpots[0];
      return { x: s0.x - 0.9 - k * 0.6, z: s0.z, overflow: true };
    },
    freeSpot(s) { if (s && !s.overflow) s.taken = false; },
    leaveCurb(o) { const i = curb.indexOf(o); if (i >= 0) curb.splice(i, 1); },
    spawnFor(car) {
      const o = new fac.classes.Owner(sys, car);
      car.owner = o;
      list.push(o);
      return o;
    },
    remove(o) {
      if (o.state === 'gone') return;
      if (o.spot) { sys.freeSpot(o.spot); o.spot = null; }
      sys.leaveCurb(o);
      o.state = 'gone';
      o.emo.remove();
      detach(o.group);
      const i = list.indexOf(o); if (i >= 0) list.splice(i, 1);
    },
    update(dt) { for (let i = list.length - 1; i >= 0; i--) list[i].update(dt); },
    /** Swap the waiting spots (e.g. the lounge annex adds seats). Taken spots of walking owners stay valid.
     *  Extra keys of a spot (sit, lounge ...) are kept for the Owner class's routes. */
    setSpots(newSpots) { spots.length = 0; newSpots.forEach((s, i) => spots.push({ ...s, i, taken: false })); },
    dispose() { for (const o of list) o.emo.remove(); list.length = 0; },
  };
  return sys;
}
