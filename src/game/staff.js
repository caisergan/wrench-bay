// Staff: mechanics (fetch parts for a bay's car, deliver, wrench) and the valet (drives waiting cars onto bays).
// One staff system per facility; a facility can subclass Mechanic / Valet (painter, prep tech, host ...).
import * as THREE from 'three';
import { createCharacter } from '../models/index.js';
import { ECONOMY, CAR } from '../config.js';
import { crewMult, isUnlocked } from '../core/state.js';
import { Walker } from './walker.js';
import { PartStack } from './stack.js';
import { popIn } from './tween.js';
import { getIn, getOut, postOf, DOOR } from './getin.js';
import { mechanicAt } from './repair.js';
import { act, hands, highFive, idleCrew, load } from './moods.js';
import { damp, lerpAngle } from './util.js';

/** Is this bay's car something a mechanic can work on right now? */
function workable(lift) {
  return !!lift && lift.isWorkable();
}

const VALET_SPEED = 3.85;       // (he gets out beside the lift now, further from his next car than before: this makes up for it)

export class Mechanic extends Walker {
  constructor(ctx, fac, index, from) {
    super(createCharacter(fac.h('mechanicLook', index)), ECONOMY.mechanicSpeed, 0);
    this.ctx = ctx; this.fac = fac; this.L = fac.L; this.index = index;
    const idle = fac.L.staffIdle;
    this.home = idle[index % idle.length];
    this.pos.set(from ? from.x : this.home.x, 0, from ? from.z : this.home.z);
    ctx.root.add(this.group);
    if (from) popIn(this.group, 1, 0.4);
    this.stack = new PartStack(this.ch.carryAnchor, ctx.root, { hopHeight: 0.6 });
    this.state = 'idle';
    this.timer = 0.2 + index * 0.15; this.waitT = 0;
    this.lift = null; this.claims = []; this.station = null;
    this.workingAt = null; this.carrying = false; this.workShown = false;
    this.target = null;
    this.goHome();
  }

  /** Walk via the staff lane between the parts wall and the lifts. */
  goTo(x, z) {
    const LANE_Z = this.L.staffLaneZ;
    const p = this.pos, path = [];
    if (Math.abs(p.z - LANE_Z) > 0.3 && Math.hypot(p.x - x, p.z - z) > 0.5) path.push({ x: p.x, z: LANE_Z });
    if (Math.abs(z - LANE_Z) > 0.3) path.push({ x, z: LANE_Z });
    path.push({ x, z });
    this.path = path;
    this.target = { x, z };
  }
  goHome() { this.goTo(this.home.x, this.home.z); this.idleYaw = Math.PI / 2; }

  releaseClaims() {
    for (const j of this.claims) if (j.claim === this) j.claim = null;
    this.claims.length = 0;
  }
  pruneClaims() {
    for (let i = this.claims.length - 1; i >= 0; i--) {
      const j = this.claims[i];
      if (j.claim !== this || j.state !== 'need' || j.incoming) { if (j.claim === this) j.claim = null; this.claims.splice(i, 1); }
    }
  }
  /** Claimed parts not yet in hand -> first missing type, or null. */
  missingType() {
    for (const j of this.claims) {
      let need = 0;
      for (const k of this.claims) if (k.type === j.type) need++;
      if (this.stack.countOf(j.type, true) < need) return j.type;
    }
    return null;
  }

  /** Where this mechanic stands at a lift (second mechanic mirrors to the other side). */
  spotAt(lift) {
    let k = 0;
    for (const m of this.fac.staff.mechanics) { if (m === this) break; if (m.lift === lift) k++; }
    const o = this.L.staffSpotOffset;
    return { x: lift.x + (k % 2 ? -o.x : o.x), z: lift.z + o.z };
  }

  /** Any carried part no car on a lift can use? */
  hasUseless() {
    for (const it of this.stack.items) {
      const t = it.userData.partType;
      let used = false;
      for (const l of this.fac.bays.list) if (workable(l) && l.car.findNeed(t, this, true)) { used = true; break; }
      if (!used) return true;
    }
    return false;
  }

  plan() {
    if (this.ctx.diner?.lunch.calls(this)) return;          // a lunch box is waiting for them on the crew table
    const lifts = this.fac.bays.list;
    let best = null, bestScore = -1e9;
    for (const l of lifts) {
      if (!workable(l)) continue;
      const car = l.car;
      let open = 0, ready = 0, carriedMatch = 0;
      for (const j of car.jobs) {
        if (j.state === 'ready') ready++;
        else if (j.state === 'need' && !j.incoming && (j.claim === null || j.claim === this) && this.fac.stations.get(j.type)) open++;
      }
      for (const it of this.stack.items) if (car.findNeed(it.userData.partType, this, false)) carriedMatch++;
      let others = 0;
      for (const m of this.fac.staff.mechanics) if (m !== this && m.lift === l) others++;
      if (!open && !carriedMatch && !(ready && others === 0)) continue;
      const wait = car.crewLast?.(this) || 0;               // a project car: only when no customer needs them, until it has waited too long
      const score = (l === this.lift ? 40 : 0) - others * 30 + open * 3 + ready * 2 + carriedMatch * 8 - Math.abs(l.x - this.pos.x) * 0.3 - wait;
      if (score > bestScore) { bestScore = score; best = l; }
    }
    if (!best) {
      this.releaseClaims();
      this.lift = null;
      if (this.stack.items.length && this.hasUseless()) { this.toScrap(); return; }
      const w = this.ctx.specials?.watchSpot?.(this) || this.fac.id === 'garage' && this.ctx.project?.watchSpot?.(this);       // the boss is on a special job, or a wreck is about to start: stand by, arms folded
      if (w) { if (this.state !== 'watch') { this.state = 'watch'; this.goTo(w.x, w.z); this.idleYaw = w.yaw; this.foldT = 0; } return; }
      if (this.state !== 'home') { this.state = 'home'; this.goHome(); }
      return;
    }
    this.lift = best;
    this.releaseClaims();
    const car = best.car;
    // claim jobs: first the ones our carried parts cover, then fetch more (mechanicCarry total)
    const cap = ECONOMY.mechanicCarry;
    const carried = this.stack.items.map((it) => it.userData.partType);
    for (const t of carried) {
      const j = car.jobs.find((x) => x.type === t && x.state === 'need' && !x.incoming && x.claim === null);
      if (j) { j.claim = this; this.claims.push(j); }
    }
    let useless = carried.length - this.claims.length;
    for (const j of car.jobs) {
      if (this.claims.length + useless >= cap) break;
      if (j.state === 'need' && !j.incoming && j.claim === null && this.fac.stations.get(j.type)) { j.claim = this; this.claims.push(j); }
    }
    if (useless > 0 && this.hasUseless() && this.claims.length + useless >= cap) { this.releaseClaims(); this.toScrap(); return; }
    this.startFetchOrGo();
  }

  startFetchOrGo() {
    const t = this.missingType();
    if (t) {
      this.station = this.fac.stations.get(t);
      this.goTo(this.station.zonePos.x, this.station.zonePos.z);
      this.idleYaw = Math.PI;
      this.state = 'fetch'; this.waitT = 0;
    } else this.goLift();
  }

  /** Walk to where the parts are handed over (garage: the spot at the car's nose, where the work is done too). */
  goLift() {
    const s = this.deliverSpot(this.lift);
    this.goTo(s.x, s.z);
    this.idleYaw = s.yaw ?? 0;   // default: face +z, towards the car's nose
    this.state = 'toLift';
  }
  /** Where parts are handed over at a bay ({ x, z, yaw? }); paint: the booth's feed rack. Default: the work spot. */
  deliverSpot(lift) { return this.spotAt(lift); }
  /** Where the work is done, facing the car's nose. */
  workSpot(lift) { return this.spotAt(lift); }
  /** Parts handed over: work right here, or walk to the work spot first. */
  goWork() {
    const s = this.workSpot(this.lift);
    if (Math.hypot(this.pos.x - s.x, this.pos.z - s.z) < 0.3) { this.idleYaw = 0; this.state = 'work'; return; }
    this.goTo(s.x, s.z);
    this.idleYaw = 0;
    this.state = 'toWork';
  }

  toScrap() {
    const b = this.fac.scrap;
    if (!b) { this.stack.clear(); this.state = 'idle'; this.timer = 0.3; return; }   // no bin: parts go back on the shelf
    this.goTo(b.x - 1.0, b.z);
    this.idleYaw = Math.PI / 2;
    this.state = 'toScrap';
  }

  /** Stop for a moment and clap, facing the player (honours.js). */
  applaud(seconds, at) {
    if (this.stack.count) return;
    this.clapT = seconds; this.clapYaw = Math.atan2(at.x - this.pos.x, at.z - this.pos.z);
    this.setWorkAnim(false); act(this, 'applaud');
  }

  /** Work pose on / off (a painter overrides this with setSpraying). The movement is the one of the job in hand (repair.js). */
  setWorkAnim(on) {
    const name = on ? mechanicAt(this, this.workingAt, this.workingAt.car.firstReady(), this.workingAt.timeLeft()) : null;
    if (!on && this.job) { if (this.job.job && this.state === 'work') this.idleYaw = 0; this.job.job = null; }
    if (name) this.ch.setActivity(name, this.job.opts); else if (this.workShown) this.ch.setActivity(null);
    this.workShown = !!name; this.actName = null;
  }

  update(dt) {
    if (this.clapT > 0) {
      this.clapT -= dt; this.workingAt = null; this.setWorkAnim(false);
      this.yaw = lerpAngle(this.yaw, this.clapYaw, damp(9, dt)); this.group.rotation.y = this.yaw;
      this.ch.update(dt, 0);
      if (this.clapT <= 0) act(this, null);
      return;
    }
    this.speed = ECONOMY.mechanicSpeed * crewMult() * (this.pace || 1);
    if (this.meal) { this.workingAt = null; this.setWorkAnim(false); this.ctx.diner.lunch.eat(this, dt); return; }
    if (this.five && highFive(this, dt, this.ctx.player, () => this.step(dt))) return;
    const arrived = this.step(dt);
    this.stack.settle(dt);
    const c = this.stack.count > 0;
    if (c !== this.carrying) { this.carrying = c; }
    if (this.stack.count !== this.heavyN) { this.heavyN = this.stack.count; this.ch.setCarrying(c, load(this.heavyN)); }
    this.timer -= dt;
    this.workingAt = null;
    if (this.actName && this.state !== 'home' && this.state !== 'watch') act(this, null);
    let anim = false;
    switch (this.state) {
      case 'idle': case 'home': case 'watch':
        if (this.timer <= 0) { this.timer = 0.35; this.plan(); }
        if (this.path.length || this.stack.count) act(this, null); else if (this.state === 'watch') act(this, 'armsFolded'); else if (this.state === 'home' && arrived) idleCrew(this, dt, isUnlocked('coffee'));
        break;
      case 'fetch': {
        if (!workable(this.lift)) { this.state = 'idle'; this.timer = 0; break; }
        this.pruneClaims();
        const t = this.missingType();
        if (!t) {
          if (this.claims.length || this.stack.items.length) this.goLift(); else { this.state = 'idle'; this.timer = 0; }
          break;
        }
        if (!this.station || this.station.type !== t) { this.startFetchOrGo(); break; }
        if (!arrived) break;
        const st = this.station;
        if (this.timer <= 0 && st.stack.ready > 0 && this.stack.count < ECONOMY.mechanicCarry) {
          st.stack.transferTo(this.stack); hands(this.ch, 'pick', 0.85);
          this.timer = ECONOMY.pickupInterval; this.waitT = 0;
        } else {
          this.waitT += dt;
          // out of stock for a while: go with what we have, or give the claim back
          if (this.waitT > 5) {
            if (this.stack.items.length) this.goLift();
            else { this.releaseClaims(); this.state = 'idle'; this.timer = 0.5; }
          }
        }
        break;
      }
      case 'toLift':
        if (!workable(this.lift)) { this.state = 'idle'; this.timer = 0; break; }
        if (arrived) { this.state = 'deliver'; this.timer = 0; }
        break;
      case 'deliver': {
        const lift = this.lift;
        if (!workable(lift)) { this.state = 'idle'; this.timer = 0; break; }
        if (this.timer > 0) break;
        const items = this.stack.items;
        let sent = false;
        for (let i = items.length - 1; i >= 0; i--) {
          const job = lift.car.findNeed(items[i].userData.partType, this, true);
          if (!job) continue;
          const part = this.stack.takeAt(i);
          const k = this.claims.indexOf(job); if (k >= 0) this.claims.splice(k, 1);
          lift.deliverPart(part, job); hands(this.ch, 'handOver', 0.95);
          this.timer = ECONOMY.deliverInterval;
          sent = true;
          break;
        }
        if (!sent && this.stack.pending === 0) this.goWork();
        break;
      }
      case 'toWork':
        if (!workable(this.lift)) { this.state = 'idle'; this.timer = 0; break; }
        if (arrived) { this.state = 'work'; this.timer = 0; }
        break;
      case 'work': {
        const lift = this.lift;
        if (!workable(lift)) { this.releaseClaims(); this.state = 'idle'; this.timer = 0.3; break; }
        const car = lift.car;
        if (car.firstReady() && lift.phase === 'up') { this.workingAt = lift; anim = true; break; }
        // nothing to wrench: fetch the rest (if nobody else is on it), or wait for incoming parts
        let open = false;
        for (const j of car.jobs) if (j.state === 'need' && !j.incoming && (j.claim === null || j.claim === this)) open = true;
        let incoming = false;
        for (const j of car.jobs) if (j.incoming || (j.state === 'need' && j.claim && j.claim !== this)) incoming = true;
        if (open || this.stack.items.length) { if (this.timer <= 0) { this.timer = 0.2; this.plan(); } }
        else if (!incoming && this.timer <= 0) { this.timer = 0.3; this.plan(); }
        break;
      }
      case 'toScrap':
        if (arrived) {
          this.ch.play('throwBin');
          this.ctx.extras.dumpFrom(this.stack, this.group.position, this.fac.scrap);
          this.state = 'idle'; this.timer = 0.6;
        }
        break;
    }
    this.setWorkAnim(anim);
  }
}

export class Valet extends Walker {
  constructor(ctx, fac, from) {
    super(createCharacter(fac.h('valetLook')), VALET_SPEED, 0);
    this.ctx = ctx; this.fac = fac; this.L = fac.L;
    const s = fac.L.valetStand;
    this.home = { x: s.x - 0.75, z: s.z + 0.15 };
    this.pos.set(from ? from.x : this.home.x, 0, from ? from.z : this.home.z);
    ctx.root.add(this.group);
    if (from) popIn(this.group, 1, 0.4);
    this.path = [{ x: this.home.x, z: this.home.z }];
    this.idleYaw = 0;
    this.state = 'idle'; this.timer = 0.5; this.car = null; this.lift = null;
    this.hidden = false;
  }

  /** Clap for the player, only while waiting at the stand. */
  applaud(seconds = 2.4) { if (this.state === 'idle') this.clapT = seconds; }

  /** May the car set off now? (The club: not while another one backs off a lift.) */
  wayFree() { return true; }
  door(car, out) { out.x = car.pos.x - 0.35; out.z = car.pos.z + this.L.queuePickupOffsetZ + 0.35; return out; }

  pickCar() {
    const cars = this.fac.cars;
    if (cars.clearWay) return null;
    for (const car of cars.lane) {             // front-most first
      if (!cars.isWaiting(car)) continue;
      if (car.enterT > 0 || car.queuedT < ECONOMY.valetDelay) return null;
      return car;
    }
    return null;
  }
  pickLift(car) {
    const lifts = this.fac.bays;
    const pl = this.ctx.player;
    // leave one free bay for the player while they are driving one of this facility's cars
    const need = (pl.driving && pl.car && pl.car.fac === this.fac && !pl.car.ownWay) || this.ctx.project?.holdBay(this.fac) || this.ctx.specials?.holdBay?.(this.fac) ? 2 : 1;
    if (lifts.capturableCount() < need) return null;
    let best = null, bd = 1e9;
    for (const l of lifts.list) {
      if (!l || !l.canCapture) continue;
      const d = Math.abs(l.x - car.pos.x);
      if (d < bd) { bd = d; best = l; }
    }
    return best;
  }

  update(dt) {
    this.timer -= dt;
    if (this.hidden) {
      if (this.car) this.pos.set(this.car.pos.x, 0, this.car.pos.z);
      return;
    }
    this.speed = VALET_SPEED * crewMult() * (this.pace || 1);
    if (this.meal) { this.ctx.diner.lunch.eat(this, dt); return; }
    if (this.state === 'return' && this.giveWay(dt, this.ctx.allCars)) { this.cur = 0; this.ch.update(dt, 0); return; }
    const arrived = this.step(dt);
    if (this.clapT > 0) this.clapT -= dt;
    act(this, this.state === 'idle' && arrived ? (this.clapT > 0 ? 'applaud' : 'attention') : null);
    switch (this.state) {
      case 'idle': case 'return': {
        if (this.state === 'return' && arrived) { this.state = 'idle'; this.idleYaw = 0; }
        if (this.timer > 0) break;
        this.timer = 0.25;
        if (this.ctx.diner?.lunch.calls(this)) break;          // his lunch box
        const car = this.pickCar();
        if (!car) break;
        const lift = this.pickLift(car);
        if (!lift) break;
        this.car = car; this.lift = lift;
        car.claim = 'valet';
        lift.reserved = car;
        const d = this.door(car, { x: 0, z: 0 });
        this.path = this.wayTo({ x: d.x, z: d.z });
        this.idleYaw = null;
        this.state = 'toCar';
        break;
      }
      case 'toCar': {
        const car = this.car;
        if (car.mode !== 'queued') { this.abort(); break; }
        if (this.timer <= 0) {
          this.timer = 0.25;
          const d = this.door(car, { x: 0, z: 0 });
          const last = this.path[this.path.length - 1];
          if (!last || Math.hypot(last.x - d.x, last.z - d.z) > 0.3) this.path = this.wayTo(d);
        }
        if (arrived && !car.path.length && car.speed < 0.05 && car.owner?.state !== 'inCar' && car.owner?.state !== 'hopOut' && this.wayFree()) this.board();
        break;
      }
    }
  }

  abort() {
    if (this.lift && this.lift.reserved === this.car) this.lift.reserved = null;
    if (this.car && this.car.claim === 'valet') this.car.claim = null;
    this.car = null; this.lift = null;
    this.state = 'return';
    this.path = [{ x: this.home.x, z: this.home.z }];
  }

  board() {
    const car = this.car, lift = this.lift;
    this.state = 'boarding';
    const cars = this.fac.cars;
    cars.leaveLane(car);
    car.mode = 'boarding';
    getIn(this, car.model, {
      side: 'L', time: DOOR.staff,
      onDone: () => {
        this.hidden = true;
        car.mode = 'valet';
        const sx = car.pos.x;
        car.setPath(this.pathToBay(car, lift, sx), { restYaw: Math.PI }); car.asks = this.L.exitLaneZ !== undefined;
        car.onArrive = () => lift.capture(car, 'valet', this);
        this.ctx.sfxAt('engine', car.pos);
      },
    });
  }

  /** On foot to a waiting car's door, and back to the stand from a bay (the club's host walks round things). */
  wayTo(d) { return [d]; }
  wayHome(lift) { return [{ x: lift.x - 1.15, z: lift.z + 5.6 }, { x: this.home.x, z: this.home.z }]; }

  /** Waypoints from the lane to the bay (the bay captures the car at the last one): between the two lanes to the lift, then straight over the exit lane. */
  pathToBay(car, lift, sx) {
    const L = this.L, b = L.bossSpot, z = L.exitLaneZ + 2.3, over = b && this.ctx.specials?.current && lift.x > b.x && sx < b.x - 3, last = { x: lift.x, z: lift.z + 3.2 };     // over: round the car on the boss spot
    if (Math.abs(L.pickupStop.x - lift.x) < CAR.length + 0.1) return [...(sx < lift.x - 3.5 ? [{ x: sx + 0.8, z: over ? z + 0.7 : z }, { x: lift.x - 2.9, z }] : [{ x: lift.x - 2.4, z: z - 0.7 }]), { x: lift.x - 0.6, z: L.exitLaneZ }, { x: lift.x, z: lift.z + 4.6 }, last];      // (behind whoever stands at the pick-up stop)
    const d = lift.x - sx; return [...(Math.abs(d) < 1.6 ? [{ x: sx + d * 0.5 + 0.1, z }] : [{ x: sx + (d > 0 ? 0.8 : 0.3), z: over ? z + 0.7 : z }, { x: lift.x, z }]), { x: lift.x, z: lift.z + 5.2 }, last];
  }

  /** The lift has our car: get out, behind its post, and walk back to the stand. */
  alight(lift) {
    const car = this.car;
    this.car = null; this.lift = null;
    this.hidden = false;
    this.state = 'alighting';
    getOut(this, car.model, {
      side: 'L', time: DOOR.staffOut, post: postOf(lift), yaw: 0,
      onDone: () => {
        this.state = 'return';
        this.path = this.wayHome(lift);
      },
    });
  }
}

export function createStaff(ctx, fac) {
  const mechanics = [];
  let valet = null;
  return {
    mechanics, fac,
    get valet() { return valet; },
    addMechanic(index, from) {
      if (mechanics.some((m) => m.index === index)) return;
      mechanics.push(new fac.classes.Mechanic(ctx, fac, index, from));
    },
    addValet(from) { if (!valet) valet = new fac.classes.Valet(ctx, fac, from); },
    update(dt) {
      for (const m of mechanics) m.update(dt);
      if (valet) valet.update(dt);
    },
    dispose() { for (const m of mechanics) { m.releaseClaims(); m.stack.clear(); } },
  };
}

