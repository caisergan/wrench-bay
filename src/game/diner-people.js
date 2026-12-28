// Who is at The Greasy Spoon (diner.js): Guest walks in from the street, sits, wants something, eats, pays, leaves an empty plate; Waitress brings one
// plate after the other, slowly and always, and clears the tables. Nobody ever gets angry or leaves without a meal.
import * as THREE from 'three';
import { createCharacter, createServingTray, DISH, waitressLook, pedestrianLook } from '../models/index.js';
import { DINER } from '../config.js';
import { Passer } from './crowd.js';
import { act } from './moods.js';
import { hop, popOut } from './tween.js';
import { Tag, angleDiff, detach, rand } from './util.js';

/** Ways: STREET = where guests walk along the pavement, DOOR = where they turn in; the terrace is reached beside the diner's door, between the wall and the first table.
 *  LINE = where couples wait for a table: beside each other at the kerb, out of the way of those who come and go (further east while a stranded car stands there). */
export const STREET = -25.5, DOOR = { x: 1.95, z: STREET }, LINE = { z: -24.85, x: 2.3, busy: 4.5, gap: 0.6 };
const LANE = -27.38, GATE = 2.7, EAST = 5.72, CROSS = -29.0;
const up = (p) => p.z < -28.15;                        // on the terrace
const _v = new THREE.Vector3();

function seatPath(s) {
  if (!up(s)) return [{ x: s.x, z: STREET }, { x: s.x, z: s.z }];
  const l = [{ x: DOOR.x, z: -27.3 }, { x: GATE, z: -28.0 }, { x: GATE, z: CROSS }];
  if (s.k) l.push({ x: EAST, z: CROSS }, { x: EAST, z: s.z }); else l.push({ x: GATE, z: s.z });
  l.push({ x: s.x, z: s.z }); return l;
}

let looks = 0;
export class Guest extends Passer {
  constructor(D) {
    super(D.ctx, createCharacter(pedestrianLook(looks++ * 7 + 4)), 1.95, 0);
    this.D = D; this.tag = new Tag({ text: '', kind: 'job' }, 1.72); this.tag.setVisible(false); this.off();
  }
  off() { this.state = 'off'; this.seat = this.mate = null; this.kind = null; this.t = 0; this.sitting = false; this.path = []; this.cur = 0; this.exit(); detach(this.group); act(this, null); this.ch.setSitting(false, { now: true }); this.want(null); }
  /** The bubble: the picture of the dish; gold rim while the player carries one of those. */
  want(kind, have = false) {
    const key = kind ? kind + have : ''; if (key === this.wish) return; this.wish = key;
    this.tag.setVisible(!!kind); if (kind) this.tag.setJobs([{ type: kind, state: have ? 'ready' : 'need' }]);
  }
  /** From the street, two together, to their place on the pavement before the door: `slot` counts the couples there, k = which of the two. */
  come(from, mate, slot, k) {
    this.mate = mate; this.slot = slot; this.k = k; this.state = 'in'; this.pos.set(from.x + (k ? 0.7 : 0) * Math.sign(from.x || 1), 0, from.z); this.yaw = this.targetYaw = Math.atan2(-from.x, 0); this.ctx.root.add(this.group); this.enter();
    const x = this.D.lineX() - (slot * 2 + k) * LINE.gap; this.setPath([{ x: this.pos.x, z: STREET }, { x: x + 0.5 * Math.sign(from.x || 1), z: STREET }, { x, z: LINE.z }]);
  }
  /** A table is free and clean. */
  sitAt(seat) { this.seat = seat; seat.guest = this; act(this, null); this.idleYaw = null; this.setPath(seatPath(seat)); this.state = 'toSeat'; }
  /** Somebody who already sits there when the player comes into view. phase: 'think' | 'eat' */
  seated(seat, phase, mate, t = 1) {
    this.mate = mate; this.seat = seat; seat.guest = this; this.pos.set(seat.x, 0, seat.z); this.yaw = this.targetYaw = seat.yaw; this.group.rotation.y = seat.yaw; this.ctx.root.add(this.group); this.enter();
    this.sitting = true; this.ch.setSitting(true, { now: true }); this.state = 'think'; this.t = t + rand(0, 0.4);
    if (phase === 'eat') { this.kind = this.D.pickKind(); this.D.lay(seat, this.kind); this.eat(t); }
  }
  get wants() { return this.state === 'wait' ? this.kind : null; }
  /** A dish is on its way to this guest: nobody else brings one. */
  take(by) { this.state = 'served'; this.by = by; this.claim = null; this.want(null); }
  eat(t = rand(...DINER.eat)) { this.state = 'eat'; this.t = t; act(this, this.kind === 'shake' ? 'sip' : 'eat', this.kind === 'burger' ? undefined : { prop: false }); }
  clap(t) { if (this.sitting) { this.clapT = t; act(this, null); act(this, 'applaud'); } }
  /** Happy with what the boss brought. */
  thanks() { this.ch.setMood?.('happy'); if (this.sitting) this.ch.play('nod'); this.hopT = 0.42; }

  update(dt) {
    if (this.state === 'off') return;
    const D = this.D, s = this.seat;
    if (this.clapT > 0) { this.clapT -= dt; if (this.clapT <= 0) { act(this, null); if (this.state === 'eat') this.eat(this.t); } }
    if (this.hopT > 0) { this.hopT = Math.max(0, this.hopT - dt); this.group.position.y = Math.abs(Math.sin((this.hopT / 0.21) * Math.PI)) * 0.09; if (!this.hopT) this.group.position.y = 0; }
    const there = this.step(dt);
    this.t -= dt;
    switch (this.state) {
      case 'in': if (!there) { act(this, null); break; } this.idleYaw = Math.PI; act(this, 'wait'); if (!this.k) { const t = D.freeTable(this); if (t) { this.sitAt(t.seats[0]); this.mate.sitAt(t.seats[1]); } } break;
      case 'toSeat':
        act(this, null); if (!there) break;
        this.idleYaw = s.yaw;
        if (Math.abs(angleDiff(this.yaw, s.yaw)) < 0.15) { this.sitting = true; this.ch.setSitting(true); this.group.rotation.y = this.yaw = s.yaw; this.state = 'think'; this.t = rand(...DINER.think); if (this.mate?.state === 'think') this.t = this.mate.t + 0.25; }
        break;
      case 'think': if (this.t <= 0) { this.kind = D.pickKind(); this.state = 'wait'; D.order(this.kind); act(this, null); this.ch.play('pointAt', { yaw: 0 }); } break;
      case 'wait': if (!(this.clapT > 0) && this.t < -6) { this.t = rand(-2, 3); act(this, this.actName ? null : 'readPhone'); } break;
      case 'served': break;                                     // (the dish still flies: landed() goes on)
      case 'eat': if (this.t <= 0) {
        s.dish?.setEaten(true); act(this, null); this.state = 'done'; this.t = 0;
      } break;
      case 'done':                                              // they came together and leave together; one of them pays
        if (this.mate && !['done', 'pay', 'up', 'out', 'off'].includes(this.mate.state)) { if (this.t < -1.2) act(this, 'readPhone'); break; }
        act(this, null); this.state = 'pay'; this.t = 0.55 + s.k * 0.25; this.ch.play('nod'); if (this.mate?.state !== 'pay') D.paid(this);
        break;
      case 'pay': if (this.t <= 0) { this.sitting = false; this.ch.setSitting(false); this.state = 'up'; this.t = 0.35; } break;
      case 'up': if (this.t <= 0) {
        this.idleYaw = null; s.guest = null; s.ready = false; s.dirty = !!s.dish;
        const w = seatPath(s).reverse(); w.shift(); this.end = this.mate?.state === 'out' && this.mate.end || D.offscreen();
        this.setPath([...w, { ...DOOR }, { x: this.end.x, z: STREET }]); this.state = 'out';
      } break;
      case 'out': if (there || (Math.abs(this.pos.x - DOOR.x) > 9 && !this.ctx.near(this.pos, 1.5))) D.gone(this); break;
    }
    if (this.wish && s) this.tag.place(this.pos.x + (s.k ? 0.26 : -0.26), 0, this.pos.z);
  }
  landed() { if (this.by === 'player') this.thanks(); this.eat(); }
  dispose() { this.exit(); this.tag.remove(); detach(this.group); }
}

export class Waitress extends Passer {
  constructor(D, i, pop) {
    super(D.ctx, createCharacter(waitressLook(i)), 2.15, 0);
    this.D = D; this.home = [{ x: 0.62, z: -27.32 }, { x: 1.57, z: -27.32 }, { x: 1.1, z: -26.6 }][i % 3]; this.pos.set(this.home.x, 0, this.home.z); this.tray = createServingTray(); this.off(); this.on(pop);
  }
  on() { this.ctx.root.add(this.group); this.enter(); }
  off() { this.state = 'home'; this.t = 0.4; this.job = null; this.dish && detach(this.dish); this.dish = null; this.hold(false); this.path = []; this.pos.set(this.home.x, 0, this.home.z); this.exit(); detach(this.group); act(this, null); for (const d of this.empties || []) detach(d); this.empties = []; }
  hold(on) { if (on === this.holds) return; this.holds = on; this.ch.setCarrying(on, on ? { grip: 'tray' } : undefined); if (on) { this.tray.arrange(0, true); this.tray.arrange(1); this.ch.carryAnchor.add(this.tray.group); } else detach(this.tray.group); }
  /** Along the lane before the hatch and the aisles of the terrace: never through a table. */
  go(to) {
    const a = this.pos, l = [];
    if (up(a) && up(to)) { if (Math.abs(a.z - to.z) > 0.2) l.push({ x: GATE, z: a.z }, { x: GATE, z: to.z }); }
    else if (up(a)) l.push({ x: GATE, z: a.z }, { x: GATE, z: LANE }, { x: to.x, z: LANE });
    else if (up(to)) l.push({ x: a.x, z: LANE }, { x: GATE, z: LANE }, { x: GATE, z: to.z });
    else l.push({ x: a.x, z: LANE }, { x: to.x, z: LANE });
    l.push({ x: to.x, z: to.z }); this.setPath(l); this.idleYaw = to.yaw;
  }
  /** Where she stands at a table: between two of them, or on the hatch's side of those on the pavement. */
  spot(s) { return up(s.table) ? { x: s.table.x + (s.k ? 0.22 : -0.22), z: s.table.z + 0.86, yaw: Math.PI } : { x: s.table.x + (s.k ? 0.3 : -0.3), z: LANE + 0.16, yaw: 0 }; }

  think() {
    const D = this.D, p = D.duePlate();
    const g = p && D.waiting(p.kind, true), d = D.dirtySeat();
    if (g && !(d && D.here)) { p.claim = this; g.claim = this; this.job = { plate: p, g }; this.state = 'toHatch'; this.go({ x: p.x, z: -27.18, yaw: Math.PI }); return; }
    if (d) { d.claim = this; this.job = { seat: d }; this.state = 'toDirty'; this.go(this.spot(d)); return; }
    if (this.state !== 'home') { this.state = 'home'; this.go({ ...this.home, yaw: 0 }); }
  }
  update(dt) {
    const D = this.D, there = this.step(dt), j = this.job; this.t -= dt; this.tray.update(dt);
    switch (this.state) {
      case 'home': case 'idle': if (this.t <= 0) { this.t = 0.3; this.think(); } if (this.state === 'home') act(this, there && !(this.clapT > 0) ? 'wait' : null); break;
      case 'toHatch': if (there) { this.hold(true); this.ch.play?.('pick', { height: 1.1 }); this.dish = D.lift(j.plate, this.tray.slots[0]); this.state = 'pickUp'; this.t = 0.5; } break;
      case 'pickUp': if (this.t <= 0) { this.state = 'carry'; this.go(this.spot(j.g.seat)); } break;
      case 'carry': {
        if (!j.g || j.g.wants !== this.dish.kind || (j.g.claim && j.g.claim !== this)) {                   // the boss was quicker there: somebody else has ordered the same
          const g = D.waiting(this.dish.kind, true);
          if (g) { g.claim = this; j.g = g; this.go(this.spot(g.seat)); } else if (!D.wantedLater(this.dish.kind)) { this.state = 'back'; this.go({ x: -0.95, z: -27.2, yaw: Math.PI }); } else { this.path = []; this.idleYaw = 0; }
          break;
        }
        if (there) { this.ch.play('serve', { height: 0.68 }); j.g.take('staff'); D.put(this.dish, j.g, 0.16); this.dish = null; this.state = 'serve'; this.t = 0.72; }
        break;
      }
      case 'serve': if (this.t <= 0) { this.hold(false); this.job = null; this.state = 'idle'; this.t = 0.1; } break;
      case 'toDirty': if (there) { act(this, 'wipeTable', { height: 0.68 }); this.state = 'wipe'; this.t = 1.7; } break;
      case 'wipe': if (this.t <= 0) {
        act(this, null); const s = j.seat, n = this.empties.length; this.hold(true); this.tray.arrange(n + 1); D.onTray(s.dish, this.tray.slots[n]); this.empties.push(s.dish); s.dish = null; s.dirty = false; s.ready = true; s.claim = null;
        const more = n < 5 && D.dirtySeat(s);
        if (more) { more.claim = this; j.seat = more; if (more.table !== s.table) { this.state = 'toDirty'; this.go(this.spot(more)); } else { this.t = 0.7; act(this, 'wipeTable', { height: 0.68 }); } } else { this.state = 'back'; this.go({ x: -0.95, z: -27.2, yaw: Math.PI }); }
      } break;
      case 'back': if (there) { for (const d of this.empties) D.clear(d); if (this.dish) D.refuse(this.dish); if (this.dish || this.empties.length) this.ch.play('handOver', { height: 1.05 }); this.empties = []; this.dish = null; this.state = 'serve'; this.t = 0.45; } break;
    }
    if (this.clapT > 0) { this.clapT -= dt; if (this.state === 'home') act(this, 'applaud'); if (this.clapT <= 0) act(this, null); }
  }
  dispose() { this.exit(); this.dish && detach(this.dish); for (const d of this.empties) detach(d); detach(this.group); }
}

/** A dish flies onto a tray slot and stays on it. */
export function toSlot(root, d, slot, t = 0.32) {
  d.updateWorldMatrix(true, false); d.getWorldPosition(_v); const from = _v.clone(); root.add(d); d.position.copy(from); d.rotation.set(0, 0, 0);
  hop(d, from, (out) => { slot.updateWorldMatrix(true, false); return slot.getWorldPosition(out); }, { duration: t, height: 0.35, onComplete: () => { if (d.dropped) return; slot.add(d); d.position.set(0, 0, 0); } });
}
export { DISH, popOut };
