// The people of the Platinum Club. The doorman is there from the first day: he bows to who walks in and drives the repaired cars from the lift onto the
// turntable, so no car moves empty. Hired one by one (VIP_UNLOCKS): the host parks the cars and never bumps one, the master tech repairs, the detailer
// polishes. The detailer leaves the last side to the boss when the car has its other two stars: the third one only comes by the player's own hand.
import * as M from '../models/index.js';
import { VIP } from '../config.js';
import { crewMult } from '../core/state.js';
import { PLACES } from '../models/world/vip-places.js';
import { BARISTA } from '../models/world/vip-bar.js';
import { doormanLook } from '../models/special/club.js';
import { Walker } from './walker.js';
import { Mechanic, Valet } from './staff.js';
import { getIn, getOut, postOf, DOOR } from './getin.js';
import { spotAt } from './polish.js';
import { act } from './moods.js';
import { popIn } from './tween.js';
import { angleDiff, damp } from './util.js';

const R90 = Math.PI / 2, AISLE = -1.1;            // z of the way behind the lifts, clear of a car's tail
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

/** Somebody of the club on foot: home, a gesture now and then, waits for cars. */
class Member extends Walker {
  constructor(fac, look, home, yaw, from, speed = 2.7) {
    super(M.createCharacter(look), speed, yaw);
    this.fac = fac; this.ctx = fac.ctx; this.home = home; this.homeYaw = yaw;
    this.pos.set(from ? from.x : home.x, 0, from ? from.z : home.z);
    fac.ctx.root.add(this.group);
    if (from) { popIn(this.group, 1, 0.4); this.path = [{ x: home.x, z: home.z }]; }
    this.idleYaw = yaw; this.state = 'home'; this.t = 0;
  }
  /** Walks on; false while a car goes first. */
  go(dt) {
    if (this.giveWay(dt, this.ctx.allCars)) { this.cur = 0; this.ch.update(dt, 0); return false; }
    return this.step(dt);
  }
  look(at, dt) { this.targetYaw = Math.atan2(at.x - this.pos.x, at.z - this.pos.z); this.yaw += angleDiff(this.yaw, this.targetYaw) * damp(8, dt); this.group.rotation.y = this.yaw; }
}

// ------------------------------------------------------------------ the doorman
export class Doorman extends Member {
  constructor(fac) { super(fac, doormanLook(), VIP.doorman, R90, null, 3.1); this.car = null; this.greeted = new WeakSet(); }
  get free() { return !this.car; }
  /** Go to this car's door and drive it onto the turntable as soon as it is down. */
  fetch(car) {
    this.car = car; act(this, null);
    const x = car.lift.x;
    this.path = [{ x: 38.8, z: AISLE }, { x: x - 1.55, z: AISLE }, { x: x - 1.34, z: car.lift.z + 0.8 }];
    if (this.pos.z > 0) this.path.shift();                    // (still on his way back from the last one)
    this.idleYaw = R90 + 0.5; this.state = 'toCar';
  }
  /** At the wheel the car is his place. */
  update(dt) {
    const table = this.fac.table, car = this.car;
    if (this.state === 'drive') { this.pos.set(car.pos.x, 0, car.pos.z); return; }
    if (this.state === 'in' || this.state === 'out') { this.ch.update(dt, 0); return; }
    this.speed = 3.1 * crewMult();
    if (this.bowT > 0) { this.bowT -= dt; if (this.guest) this.look(this.guest.pos, dt); this.ch.update(dt, 0); return; }
    const arrived = this.go(dt);
    if (this.state === 'toCar') {
      const bay = car.lift;
      if (car.mode === 'gone' || !bay) { this.car = null; this.goHome(); return; }
      if (!arrived || bay.phase !== 'done' || car.mode !== 'ready' || !table.open || this.ctx.allCars.some((c) => c.fac === this.fac && c.mode === 'valet')) return;
      this.state = 'in'; table.expect(car);
      getIn(this, car.model, { side: 'L', time: DOOR.staff, post: postOf(bay), onDone: () => { this.state = 'drive'; this.group.visible = false; table.back(car, bay); } });
      return;
    }
    if (this.state !== 'home') return;
    if (!arrived) return;
    act(this, 'attention');
    for (const o of this.fac.owners.list) if (o.state === 'toLounge' && !this.greeted.has(o) && near(o.pos, this.pos, 2.6)) { this.greeted.add(o); this.guest = o; act(this, null); this.bowT = this.ch.play('bow') || 1; break; }
  }
  /** The car stands on the turntable: out by its door and back to his place. */
  alight(car) {
    this.group.visible = true; this.state = 'out';
    getOut(this, car.model, { side: 'L', time: DOOR.staffOut, onDone: () => { this.car = null; this.goHome(); } });
  }
  goHome() {
    const p = this.pos; this.state = 'home'; this.idleYaw = this.homeYaw;
    this.path = p.z > 1 ? [{ x: Math.min(p.x, 33.3), z: 1.75 }, { x: 34.2, z: 0.4 }, { x: 38.6, z: -0.7 }, { ...this.home }] : [{ x: p.x, z: AISLE }, { x: 38.8, z: AISLE }, { ...this.home }];
  }
  applaud() { if (this.state === 'home' && !this.path.length) { act(this, null); this.guest = this.fac.table.car; this.bowT = 2.2; act(this, 'applaud'); } }
}

// ------------------------------------------------------------------ hired: host, master tech, detailer, barista
/** Valet logic with care: bows, takes only the first car, round everything, and lets the boss have it when they come for it. */
export class Host extends Valet {
  constructor(ctx, fac, from) { super(ctx, fac, from); this.home = { ...VIP.host }; if (!from) this.pos.set(this.home.x, 0, this.home.z); this.path = [{ ...this.home }]; this.idleYaw = this.yaw = -2.2; }
  pickCar() {
    const car = super.pickCar(), pl = this.ctx.player;
    if (!car || car.queuedT < VIP.hostDelay) return null;
    if (pl.onFoot && near(pl.pos, car.pos, 3.2) && car.queuedT < VIP.hostDelay + 6) return null;                // the boss stands there: after you
    return this.ctx.allCars.some((c) => c.fac === this.fac && c.mode === 'backing') ? null : car;
  }
  wayTo(d) { return this.pos.z > 7 ? [{ x: 41.75, z: 7.2 }, d] : [d]; }                                              // round the car's nose
  wayHome(lift) { return [{ x: lift.x - 1.15, z: 0.6 }, { x: 38.6, z: 0.9 }, { x: 41.9, z: 5.4 }, { x: 41.9, z: 8.2 }, { ...this.home }]; }
  pathToBay(car, lift, sx) {
    return [{ x: sx + 0.7, z: 5.4 }, { x: sx - 0.1, z: 1.9 }, { x: Math.min(sx - 1.6, lift.x + 1.7), z: 0.75 }, { x: lift.x, z: lift.z + 3.0 }];
  }
  greet(car) { if (this.state === 'idle' && !this.path.length) { this.idleYaw = Math.atan2(car.pos.x - this.pos.x, car.pos.z - 1 - this.pos.z); act(this, null); this.ch.play('bow'); } }
}

/** Mechanic logic at a calm pace (VIP.techPace): a few faults he does in time, four of them only with a bar or with the boss's help. */
export class MasterTech extends Mechanic {}

export class Detailer extends Member {
  constructor(fac, from) { super(fac, M.detailerLook(), VIP.detailer, R90, from, 2.6); this.side = -1; }
  update(dt) {
    const T = this.fac.table, car = T.phase === 'polish' ? T.car : null, pl = this.ctx.player;
    this.speed = 2.6 * crewMult();
    // the boss has the cloth: she steps back and watches
    const boss = car && T.bossT < 2.2;
    const side = !car || boss ? -1 : T.sideFor(this);
    if (side !== this.side) { this.side = side; this.wiping = false; act(this, null); if (side >= 0) this.toSide(car, side); }
    if (side < 0) {
      if (car && !boss && T.waits) { if (this.state !== 'offer') { this.state = 'offer'; this.toSide(car, T.left, 0.95, 0.8); } }        // three sides shine: the last one is the boss's
      else if (this.state !== 'home') { this.state = 'home'; this.path = this.round(car || { pos: VIP.turntable }, this.home); this.idleYaw = this.homeYaw; act(this, null); }
    }
    const arrived = this.go(dt);
    if (this.state === 'offer' && arrived) {
      if (pl.onFoot && near(pl.pos, car.pos, 4.6) && !this.shown) { this.shown = car; act(this, null); this.ch.play('pointWay', { at: { x: car.pos.x, y: 0.8, z: car.pos.z } }); } else if (!this.ch.playing) act(this, 'attention');
    }
    if (this.shown && this.shown !== car) this.shown = null;
    if (this.state === 'home' && arrived) act(this, 'attention');
    if (this.state === 'side' && arrived && car) { if (!this.wiping) { this.wiping = true; act(this, 'polish', { height: 0.8 }); } T.wipe(side, dt / (VIP.polishTime * VIP.detailerPace) * crewMult(), null); }
  }
  toSide(car, side, off = 0.45, along = 0) {
    const s = spotAt(car.pos, car.yaw, car.model.dims, side, off, along);
    this.path = this.round(car, s); this.idleYaw = s.yaw; if (this.state !== 'offer') this.state = 'side';
  }
  /** Round the car, never through it: over the corners of a box about it. */
  round(car, to) {
    const c = car.pos, X = 1.5, Z = 2.15, P = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(([x, z]) => ({ x: c.x + x, z: c.z + z })), at = this.pos, hit = (a, b) => { for (let i = 1; i < 12; i++) { const k = i / 12; if (Math.abs(a.x + (b.x - a.x) * k - c.x) < X - 0.12 && Math.abs(a.z + (b.z - a.z) * k - c.z) < Z - 0.12) return true; } return false; };
    if (!hit(at, to)) return [{ x: to.x, z: to.z }];
    let best = null, bd = 1e9;
    for (let i = 0; i < 4; i++) for (const d of [1, -1]) for (let n = 0; n < 4; n++) {
      const pts = Array.from({ length: n + 1 }, (_, q) => P[(i + d * q + 8) % 4]); if (hit(at, pts[0]) || hit(pts[n], to)) continue;
      let len = 0, p = at; for (const q of [...pts, to]) { len += Math.hypot(q.x - p.x, q.z - p.z); p = q; }
      if (len < bd) { bd = len; best = pts; }
    }
    return [...(best || []), { x: to.x, z: to.z }].map((p) => ({ x: p.x, z: p.z }));
  }
}

/** Behind the bar as soon as it is there. */
export class Barista {
  constructor(fac, from) {
    const B = PLACES.bar, s = Math.sin(B.yaw), c = Math.cos(B.yaw);
    this.fac = fac; this.ch = M.createCharacter({ ...M.baristaLook(), outfitColor: 0x24394d, hatColor: 0x24394d }); this.group = this.ch.group;
    this.pos = this.group.position; this.pos.set(B.x + c * BARISTA.x + s * BARISTA.z, 0, B.z - s * BARISTA.x + c * BARISTA.z); this.group.rotation.y = B.yaw;
    fac.ctx.root.add(this.group); if (from) popIn(this.group, 1, 0.4);
    this.t = 1;
  }
  update(dt) {
    if (!this.fac.ctx.near(this.pos, 2)) return;
    this.t -= dt;
    if (this.t <= 0) { const seated = this.fac.owners.list.some((o) => o.sitting); this.t = 3 + Math.random() * 4; if (!this.ch.playing) this.ch.play(seated ? 'handOver' : 'lookAround', seated ? { height: 1.05 } : undefined); }
    this.ch.update(dt, 0);
  }
}
