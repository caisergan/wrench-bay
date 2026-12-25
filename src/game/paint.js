// Paint shop "Spray Bay" (TOWN.md 4.8): a second facility on the facility machine (TOWN.md 6a), created when the
// 'paint' property is built. What makes it its own game:
//   - customers want ONE colour (never their car's own, never one you don't stock); the job bubble shows a canister
//     tile in that colour per canister (PAINT.cans by car type). Stripe jobs (after the stripe kit) add one canister
//     of a second colour, sprayed after the body;
//   - drive the car into a free booth through its south end; it is masked (paper over glass, lights, wheels);
//   - fetch canisters of exactly that colour from the paint tanks and load them into the booth's paint feed rack,
//     standing on its mat outside the booth's west glass wall (PAINT.feed / feedMat). Each canister stands in its
//     cradle (cradle i = job i) and a feed head clamps onto it. Wrong colours are useless: dump them in the waste drum
//     (PAINT.scrapBin);
//   - go in: through the booth's north end (its sliding doors open for anyone walking up) onto the work mat in front
//     of the nose; standing still there, in the paint suit, the painter sprays the loaded canisters (the rack feeds the
//     gun through the wall, the canister's lamp blinks; an empty canister is taken out). From the first canister the
//     booth's doors shut (bi-fold behind the car, sliding doors at the nose end whenever nobody walks through), the
//     painter holds a spray gun,
//     a mist in that colour comes out of the gun and a light haze fills the booth, and the new colour sweeps over
//     the body from nose to tail, one section per canister;
//   - cure: every canister sprayed -> the booth bakes for PAINT.cure s (IR lamps: cureIR) with its timer ring
//     counting. Nobody is needed for that: start the next car meanwhile;
//   - done: doors open, green beacon, masking off, a gloss, payout (resprayPayout) beside the booth, the car backs
//     out, picks up its owner at PAINT.pickupStop and leaves in its new colour.
// Staff: painters (mechanic logic: load at the rack, then spray from inside) and the prep tech (valet logic: drives
// waiting cars into booths).
// Shared with the garage: the speedy streak, repair-speed / capacity / supply / price upgrades.
// Debug: __game.spawnPaintCar({ color, stripe, type }), __game.paint.state().
import * as THREE from 'three';
import * as M from '../models/index.js';
import { scene } from '../core/engine.js';
import { PAINT, PAINT_COLORS, PAINT_UNLOCKS, ECONOMY } from '../config.js';
import {
  state, townUnlocked, setStreak, addFame, upgradeValue, resprayPayout, addOfflineSource, owns, hasManager,
  shopMult, fameMult, collectionMult, proValue, crewMult,
} from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { registerFacility } from './registry.js';
import { DEFAULT_HOOKS, townChain, previewObj, staffPreview } from './facility.js';
import { Car } from './cars.js';
import { Bay } from './lifts.js';
import { Station } from './stations.js';
import { Mechanic } from './staff.js';
import { tween, ease, popOut } from './tween.js';
import { Tag, detach, onMat } from './util.js';

const _v = new THREE.Vector3();
const _d = new THREE.Vector3();
const _q = new THREE.Quaternion();
const R90 = Math.PI / 2;

// ---------------------------------------------------------------- colours
const hexOf = (key) => PAINT_COLORS[key]?.hex ?? 0xcccccc;
const cssOf = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');
const colorOf = (type) => (typeof type === 'string' && type.startsWith('spray:') ? type.slice(6) : null);
const can = (key) => 'spray:' + key;
/** Would a respray from `a` to `b` be visible at all? (cherry -> signal red is not) */
function sameColor(a, b) {
  const dr = ((a >> 16) & 255) - ((b >> 16) & 255), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = (a & 255) - (b & 255);
  return Math.hypot(dr, dg, db) < PAINT.sameColorDist;
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---------------------------------------------------------------- booth status chip
// Once all the paint is in the rack, the car's bubble (it tells you what to bring) leaves the car so it can be watched
// while it is painted; a chip on the floor in front of the booth's mouth shows the progress (SprayBooth.updateStatusUI).
const CURE_TINT = '#f0a42b';
/** Ring colour for a paint: very light paints are darkened so the ring shows on the cream chip. */
function ringCss(hex) {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  if (r * 0.3 + g * 0.59 + b * 0.11 < 200) return cssOf(hex);
  const m = (c, n) => Math.round(c * 0.6 + n * 0.4);
  return cssOf((m(r, 0x2f) << 16) | (m(g, 0x48) << 8) | m(b, 0x58));
}

// ---------------------------------------------------------------- the customer car
/** car.paint = { body, stripe, premium, bodyCans }: derived from the job types (so debug spawns work too). */
class PaintCar extends Car {
  constructor(sys, opts) {
    super(sys, opts);
    const body = colorOf(this.types[0]) || 'red';
    const last = colorOf(this.types[this.types.length - 1]);
    this.paint = {
      body,
      stripe: last && last !== body ? last : null,
      premium: !!PAINT_COLORS[body]?.premium,
      bodyCans: this.types.filter((t) => t === can(body)).length,
    };
  }
  /** Canisters are sprayed in order (body nose to tail, then the stripe): only the next one can be worked on. */
  firstReady() {
    for (const j of this.jobs) { if (j.state === 'done') continue; return j.state === 'ready' ? j : null; }
    return null;
  }
  /** Every canister is in the booth's feed rack (or already sprayed): nothing left to bring. */
  allLoaded() {
    if (this.mode !== 'lift') return false;
    for (const j of this.jobs) if (j.state === 'need' || j.incoming) return false;
    return true;
  }
  /** Bubble: canister tiles while paint still has to be brought. Once it is all in the feed rack the booth docks the
   *  status into its chip (SprayBooth.updateStatusUI) and the bubble leaves the car, so the new colour can be watched. */
  updateTag() {
    if (this.docked) { if (this.tag.visible) { this.tag.setVisible(false); this.dockHid = true; } return; }
    if (this.dockHid) { this.dockHid = false; if (this.mode === 'lift') { this.tag.setVisible(true); this.jobsDirty = true; } }
    super.updateTag();
  }
}

/** A car of another facility is painted here (star customer): it works like a customer's car of the shop until `back()`. */
export function lendToPaint(car, paint, key, cans) {
  const was = { sys: car.sys, fac: car.fac, types: car.types, jobs: car.jobs, remaining: car.remaining }, move = (a, b) => { const i = a.list.indexOf(car); if (i >= 0) a.list.splice(i, 1); b.list.push(car); };
  move(car.sys, paint.cars);
  car.sys = paint.cars; car.fac = paint; car.types = Array.from({ length: cans }, () => can(key)); car.remaining = car.types.slice();
  car.jobs = car.types.map((type) => ({ type, state: 'need', progress: 0, claim: null, incoming: false }));
  car.paint = { body: key, stripe: null, premium: !!PAINT_COLORS[key]?.premium, bodyCans: cans };
  for (const f of ['firstReady', 'allLoaded', 'updateTag']) car[f] = PaintCar.prototype[f];
  car.markJobsDirty();
  return function back() {
    move(paint.cars, was.sys); Object.assign(car, was); car.docked = car.dockHid = false;
    for (const f of ['firstReady', 'allLoaded', 'updateTag']) delete car[f];
    car.markJobsDirty();
  };
}

// ---------------------------------------------------------------- spray booth (bay)
// Phases: empty -> snap -> up (masked; deliver + spray) -> cure -> lower (done: doors folding open) -> done -> empty
class SprayBooth extends Bay {
  get repairs() { return false; }
  constructor(sys, index, animate) {
    super(sys, index, animate);
    this.lamp = 'idle';
    this.sprayHex = null;          // colour being sprayed right now (haze, mist), null when nobody sprays
    this.sprayT = 0;               // how long the current spraying has gone on (mist waits for the gun to come up)
    this.mistT = 0; this.hissT = 0;
    this.cureT = 0; this.cureTime = PAINT.cure;
    this.model.setIR?.(townUnlocked('irlamps'));
    // status chip on the floor in front of the booth's mouth (clear of the car's tail): spray progress, then the cure
    this.timer = new Tag({ kind: 'timer', text: '' }, 1.3);
    this.timer.setIcon('clock');
    this.timer.place(this.x, PAINT.chip.y - this.timer.dy, PAINT.boothZ[1] + PAINT.chip.dz);
    this.timer.setVisible(false);
    // paint feed rack against the booth's west glass wall (part of the booth model group), its mat outside the booth
    this.feed = M.createPaintFeed ? M.createPaintFeed() : null;
    this.feedSolids = [];
    if (this.feed) {
      const fx = this.x + PAINT.feed.x, fz = this.z + PAINT.feed.z;
      this.feed.group.position.set(PAINT.feed.x, 0, PAINT.feed.z);
      this.model.group.add(this.feed.group);
      for (const b of this.feed.group.userData.obstacles) this.feedSolids.push(this.ctx.solids.add({ minX: b.minX + fx, maxX: b.maxX + fx, minZ: b.minZ + fz, maxZ: b.maxZ + fz }));
    }
    this.feedPos = new THREE.Vector3(this.x + PAINT.feedMat.x, 0, this.z + PAINT.feedMat.z);
    this.feedMat = null; this.feedTint = null;
    this.makeFeedMat(null);
    this.cans = [];                // canister standing in feed cradle i (= job i) or null
    this.playerLoading = false;
    // doors: shut while the booth sprays and cures (updateDoors); their solids follow the leaves
    this.doorsShut = { south: false, north: false };
    this.northHold = 0;
    this.doorSolids = [];
    this.seen = new Map();          // walker -> last position + speed (the north door's sensor)
    this.people = [];
    this.model.setDoors?.(false, false);
    this.applyDoorSolids();
  }

  /** The feed mat shows a spray can in the colour the car on the booth wants (rebuilt when that colour changes). */
  makeFeedMat(tint) {
    if (this.feedMat && this.feedTint === tint) return;
    const vis = !!this.feedMat?.group.visible;
    this.feedMat?.dispose();
    this.feedTint = tint;
    const fm = PAINT.feedMat;
    this.feedMat = M.createFloorMat(fm.w, fm.d, { icon: 'spray', tint, kind: 'station' });
    this.feedMat.group.position.copy(this.feedPos);
    this.feedMat.group.visible = vis;
    this.ctx.root.add(this.feedMat.group);
  }

  update(dt) {
    this.playerLoading = false;
    super.update(dt);
    this.updateStatusUI();
    this.updateDoors(dt);
    if (!this.feed) return;
    if (this.ctx.near(this.feedPos, 3)) this.feed.update(dt); else this.feed.settle();
  }

  /** Status chip: once all the paint is in the rack (car.docked) a ring in the paint colour around a spray gun fills
   *  over the whole respray (a stripe job turns it to the stripe colour), the owner's mood is a face on its corner; the
   *  cure turns it into the amber clock. The control column's ring fills with the spray progress too. */
  updateStatusUI() {
    const car = this.car, t = this.timer;
    if (!car) return;
    const mood = car.patienceOn ? car.patience / car.patienceMax : -1;
    if (this.phase === 'cure') { car.docked = true; t.call('setTint', CURE_TINT); t.call('setMood', mood); return; }
    if (this.phase !== 'up') return;
    car.docked = car.allLoaded();
    if (!car.docked) { t.setVisible(false); this.model.setTimer?.(0); return; }
    let done = 0, cur = null;
    for (const j of car.jobs) { if (j.state === 'done') done++; else if (!cur) cur = j; }
    const k = (done + (cur ? cur.progress : 0)) / Math.max(1, car.jobs.length);
    this.model.setTimer?.(k);
    t.setIcon('sprayGun');
    t.call('setTint', ringCss(hexOf(colorOf((cur || car.jobs[car.jobs.length - 1]).type))));
    t.setProgress(k);
    t.call('setMood', mood);
    t.setVisible(true);
  }

  setWorkMat(on) {
    super.setWorkMat(on);
    if (this.feedMat) this.feedMat.group.visible = on;
  }

  /** Player on foot on the feed rack's mat? */
  playerOnFeed() { const pl = this.ctx.player; return pl.onFoot && onMat(pl.pos, this.feedPos, PAINT.feedMat); }

  /** Canisters go into the feed rack (cradle = the job's index), not into the car. They fly over, turning upright. */
  deliverPart(part, job, from, mine = false) {
    const car = this.car, i = car.jobs.indexOf(job), anchor = this.feed?.slotAnchor(i);
    car.choose?.(part.userData.partType, this);       // a project car takes the colour of the first can
    if (!anchor || this.cans[i]) { super.deliverPart(part, job, from, mine); return; }
    job.incoming = true; job.claim = null;
    this.cans[i] = part;
    const start = (from || part.position).clone(), r0 = part.rotation.z, s0 = part.scale.x;
    tween({
      duration: 0.36, ease: ease.inOutQuad,
      onUpdate: (e, k) => {
        anchor.getWorldPosition(_v);
        part.position.lerpVectors(start, _v, e);
        part.position.y += 0.75 * 4 * k * (1 - k);
        part.rotation.set(0, 0, r0 + (R90 - r0) * e);
        part.scale.setScalar(s0 + (1 - s0) * e);
      },
      onComplete: () => {
        job.incoming = false;
        if (this.car !== car || this.cans[i] !== part) { detach(part); return; }
        anchor.add(part);
        part.position.set(0, 0, 0); part.rotation.set(0, 0, 0); part.scale.setScalar(1);
        if (job.state === 'need') job.state = 'ready';
        car.markJobsDirty();
        this.feed.setSlot(i, 'loaded');
        this.ctx.sfxAt('drop', this.feedPos, mine);
      },
    });
  }

  /** A sprayed canister is empty: the feed head lets go and it is lifted out of the rack. */
  emptyCan(i) {
    const part = this.cans[i];
    this.cans[i] = null;
    this.feed?.setSlot(i, 'empty');
    if (!part) return;
    part.getWorldPosition(_v);
    this.ctx.root.add(part);
    part.position.copy(_v); part.rotation.set(0, 0, R90);
    const y0 = _v.y;
    tween({ duration: 0.3, delay: 0.12, onUpdate: (e) => { part.position.y = y0 + 0.35 * e; } });
    tween({ duration: 0.01, delay: 0.2, onComplete: () => popOut(part, 0.22, () => detach(part)) });
  }

  /** Feed rack lamps: green = loaded, blinking amber = feeding the gun right now. */
  syncFeed(sprayIndex) {
    if (!this.feed) return;
    for (let i = 0; i < this.feed.slotCount; i++) this.feed.setSlot(i, !this.cans[i] ? 'empty' : i === sprayIndex ? 'feeding' : 'loaded');
  }

  clearFeed() {
    for (let i = 0; i < this.cans.length; i++) { const p = this.cans[i]; if (p) detach(p); this.feed?.setSlot(i, 'empty'); }
    this.cans.length = 0;
  }

  /** Mats: the feed mat is green while the player loads, yellow (pulsing) while they carry a canister this car still
   *  needs; the work mat inside is green while they spray, yellow once a canister is loaded and nothing is left to load
   *  from their hands. */
  updateWorkMat() {
    const pl = this.ctx.player, car = this.car;
    let has = false;
    if (car && pl.onFoot) for (const it of pl.stack.items) if (car.findNeed(it.userData.partType, null, true)) { has = true; break; }
    const pulse = 0.1 + 0.1 * Math.sin(this.t * 6.5);
    const load = has && !this.playerLoading;
    this.feedMat.set(this.playerLoading ? 'on' : load ? 'want' : 'idle');
    this.feedMat.glow(load ? pulse : 0);
    const go = !!car && !!car.firstReady() && !has && !this.playerHere && pl.onFoot;
    this.workMat.set(this.playerHere ? 'on' : go ? 'want' : 'idle');
    this.workMat.glow(go ? pulse : 0);
  }

  /** Doors: shut while the booth sprays and cures. The south (vehicle) doors fold shut once nobody stands in their
   *  swing and fold open when the paint is cured. The north (personnel) doors slide open for anyone at the doorway or
   *  walking up to it, and shut again PAINT.doors.hold s after the last one went through. */
  updateDoors(dt) {
    const people = this.sensePeople(dt);
    const sealed = this.lamp === 'spray' || this.lamp === 'cure';
    const south = sealed && (this.doorsShut.south || !this.inSouthSwing(people));
    if (sealed && this.atNorthDoor(people)) this.northHold = PAINT.doors.hold;
    else this.northHold = Math.max(0, this.northHold - dt);
    const north = sealed && this.northHold <= 0;
    if (south === this.doorsShut.south && north === this.doorsShut.north) return;
    this.ctx.sfxAt(south !== this.doorsShut.south ? (south ? 'boothShut' : 'boothOpen') : 'slideDoor', this.workPos);
    this.doorsShut.south = south; this.doorsShut.north = north;
    this.model.setDoors?.(south, north);
    this.applyDoorSolids();
  }

  /** Player, painters and the prep tech with their speed over the last frame: [{ x, z, vx, vz, foot }]. */
  sensePeople(dt) {
    const out = this.people, pl = this.ctx.player;
    out.length = 0;
    const add = (key, pos, foot) => {
      let s = this.seen.get(key);
      if (!s) { s = { x: pos.x, z: pos.z, vx: 0, vz: 0, foot }; this.seen.set(key, s); }
      if (dt > 0) { s.vx = (pos.x - s.x) / dt; s.vz = (pos.z - s.z) / dt; }
      s.x = pos.x; s.z = pos.z; s.foot = foot;
      out.push(s);
    };
    if (pl?.pos) add(pl, pl.pos, !!pl.onFoot);
    for (const m of this.fac.staff.mechanics) add(m, m.pos, true);
    const v = this.fac.staff.valet;
    if (v && !v.hidden) add(v, v.pos, true);
    return out;
  }

  /** Anyone where the south leaves swing (in the mouth, or in front of it where they fold out)? A car: wider margin. */
  inSouthSwing(people) {
    const z1 = PAINT.boothZ[1], hw = PAINT.boothHalfW;
    for (const s of people) {
      const m = s.foot ? 0 : 1.2;
      if (Math.abs(s.x - this.x) < hw + 0.4 + m && s.z > z1 - 1.2 - m && s.z < z1 + 1.45 + m) return true;
    }
    return false;
  }

  /** Anyone on foot in the north doorway, or walking up to it (from either side) fast enough to reach it before the
   *  leaves could slide apart? Walkers passing along the staff lane stay outside the band. */
  atNorthDoor(people) {
    const D = PAINT.doors, hw = PAINT.boothHalfW, zP = PAINT.boothZ[0] - 0.11;   // between the two leaf planes
    for (const s of people) {
      if (!s.foot) continue;
      const dx = Math.abs(s.x - this.x), d = s.z - zP;             // d < 0: north of the doors (outside)
      if (dx > hw + 1.5) continue;
      if (dx < hw + 0.2 && d > -D.bandOut && d < D.bandIn) return true;
      const toward = d < 0 ? s.vz : -s.vz;
      if (toward < 0.3) continue;
      const t = (Math.abs(d) - (d < 0 ? D.bandOut : D.bandIn)) / toward;
      if (t < D.lead && Math.abs(s.x + s.vx * Math.max(0, t) - this.x) < hw + 0.2) return true;
    }
    return false;
  }

  /** Swap the door solids for the doors' state: folded stacks / shut south doors, parked sliding leaves. */
  applyDoorSolids() {
    const ds = this.model.group.userData.doorSolids;
    for (const b of this.doorSolids) this.ctx.solids.remove(b);
    this.doorSolids.length = 0;
    if (!ds) return;
    const sets = [this.doorsShut.south ? ds.southShut : ds.southOpen, this.doorsShut.north ? ds.northShut : ds.northOpen];
    for (const set of sets) {
      for (const b of set) this.doorSolids.push(this.ctx.solids.add({ minX: b.minX + this.x, maxX: b.maxX + this.x, minZ: b.minZ + this.z, maxZ: b.maxZ + this.z }));
    }
  }

  setLamp(s) { if (s !== this.lamp) { this.lamp = s; this.model.setLamp?.(s); } }

  isWorkable() { return !!this.car && this.phase === 'up' && !this.car.finished && !this.car.bossOnly; }
  /** The next canister to spray (first job not done). */
  activeJob() { if (this.car) for (const j of this.car.jobs) if (j.state !== 'done') return j; return null; }
  /** Colour of the next canister (painters fill their gun cup with it). */
  jobHex() { const j = this.activeJob(); return j ? hexOf(colorOf(j.type)) : null; }

  /** The car stands in the booth: masked at once; the doors stay open until the first canister is sprayed. */
  onSnapped(car) {
    this.phase = 'up';
    car.model.setMasked?.(true);
    this.makeFeedMat(cssOf(hexOf(car.paint.body)));
    this.setWorkMat(true);
    this.setLamp('idle');
  }

  updateActive(dt) {
    const car = this.car, pl = this.ctx.player;
    if (this.phase === 'up') {
      // load: canisters go into the feed rack from its mat outside the booth; spray: from the work mat inside
      if (this.playerOnFeed()) { this.playerLoading = true; this.deliverFromPlayer(); }
      const inZone = this.playerInZone();
      // on the mat the player pulls on the paint suit (syncPlayerSuit) and only sprays once it is on
      if (inZone) { this.playerHere = true; pl.workLift = this; this.fac.suitWanted = true; }
      const suited = !pl.ch?.setSuit || pl.ch.suited;
      const job = car.firstReady();
      const works = !!job && suited && this.playerCanWork(inZone);   // spraying only in the suit, standing still on the mat
      car.tag.setSolid(works);
      let hex = null;
      if (job) {
        const rate = (works ? this.fac.h('playerRate') : 0) + this.mechanicRate();
        if (rate > 0) {
          hex = hexOf(colorOf(job.type));
          if (works) this.fac.playerSpray = hex;
          job.progress = Math.min(1, job.progress + (rate * dt) / this.fac.h('workTime', job));
          this.paintCar(car, job);
          if (job.progress >= 1) {
            const stripe = car.paint.stripe && job.type === can(car.paint.stripe);
            this.emptyCan(car.jobs.indexOf(job));
            car.jobDone(job);
            if (stripe) car.model.setStripe?.(hexOf(car.paint.stripe));
            this.ctx.sfxAt('fix', car.pos, works);
          }
        }
      }
      this.setSpraying(hex, dt);
      this.syncFeed(hex != null && job && job.state !== 'done' ? car.jobs.indexOf(job) : -1);
      if (car.finished) this.startCure();
    } else if (this.phase === 'cure') {
      this.cureT += dt;
      const k = Math.min(1, this.cureT / this.cureTime);
      this.model.setTimer?.(k);
      this.timer.setProgress(k);
      this.timer.setText(String(Math.max(1, Math.ceil(this.cureTime - this.cureT))));
      if (k >= 1) this.finish();
    }
  }

  /** The body colour sweeps from nose to tail: k = canisters sprayed (+ the share of the current one) / body cans. */
  paintCar(car, job) {
    const p = car.paint;
    if (job.type !== can(p.body)) return;
    let done = 0;
    for (const j of car.jobs) if (j.state === 'done' && j.type === job.type) done++;
    car.model.setColor?.(hexOf(p.body), (done + job.progress) / Math.max(1, p.bodyCans));
  }

  /** Spraying on / off this frame: lamps (and so the doors), haze, gun mist, hiss. */
  setSpraying(hex, dt) {
    if (hex !== this.sprayHex) {
      this.sprayHex = hex;
      this.sprayT = 0;
      this.model.setHaze?.(hex);
      // the doors shut with the first canister (the car is standing still by now): updateDoors reads the lamp
      if (hex != null) this.setLamp('spray');
    }
    if (hex == null) return;
    this.sprayT += dt;
    this.hissT -= dt;
    if (this.hissT <= 0) { this.hissT = 0.34; this.ctx.sfxAt('spray', this.workPos); }
    if (!this.ctx.near(this.workPos, 2)) return;
    this.mistT -= dt;
    if (this.mistT > 0 || this.sprayT < 0.3) return;   // the gun comes up first
    this.mistT = 0.08;
    const pl = this.ctx.player;
    if (this.fac.playerSpray != null && this.playerHere) this.mistFrom(pl.ch, hex);
    for (const m of this.fac.staff.mechanics) if (m.workingAt === this) this.mistFrom(m.ch, hex);
  }

  /** A puff of paint out of a character's spray gun, along the direction the gun points. */
  mistFrom(ch, hex) {
    const tip = ch?.sprayTip;
    if (!tip || !M.mist) return;
    tip.getWorldPosition(_v);
    tip.getWorldQuaternion(_q);
    _d.set(0, 0, 1).applyQuaternion(_q);
    _d.y = Math.min(_d.y, 0.1);
    M.mist(scene, _v, hex, _d);
  }

  startCure() {
    this.phase = 'cure';
    this.setSpraying(null, 0);
    this.setWorkMat(false);
    this.car?.tag.setSolid(false);
    this.cureT = 0;
    this.cureTime = townUnlocked('irlamps') ? PAINT.cureIR : PAINT.cure;
    this.setLamp('cure');
    this.model.setTimer?.(0);
    this.timer.setIcon('clock');
    this.timer.setProgress(0);
    this.timer.setText(String(Math.ceil(this.cureTime)));
    this.timer.setVisible(true);
    this.ctx.sfxAt('cure', this.workPos);
  }

  /** After the payout (Bay.finish): doors open, masking off, gloss; the car may back out once the doors are open. */
  lowerAndRelease(car) {
    this.timer.setVisible(false);
    this.setLamp('done');
    car.model.setMasked?.(false);
    car.model.setGloss?.([0.95, 0.95, 0.95, 0.95]);
    tween({
      duration: 0.01, delay: PAINT.doors.release,
      onComplete: () => {
        if (this.car !== car) return;
        this.phase = 'done';
        this.fac.cars.setReady(car);
      },
    });
  }

  release(car) {
    if (this.car !== car) return;
    super.release(car);
    car.docked = false;
    this.clearFeed();
    this.setSpraying(null, 0);
    this.setLamp('idle');
    this.timer.setVisible(false);
  }

  dispose() {
    super.dispose();
    this.timer.remove();
    this.clearFeed();
    this.feedMat?.dispose();
    for (const b of this.feedSolids) this.ctx.solids.remove(b);
    this.feedSolids.length = 0;
    for (const b of this.doorSolids) this.ctx.solids.remove(b);
    this.doorSolids.length = 0;
  }
}

// ---------------------------------------------------------------- paint tank (station)
class PaintTank extends Station {
  constructor(ctx, fac, key, animate) {
    super(ctx, fac, key, animate);
    // the tank's label shows a canister in the tank's colour
    this.tag.label.el?.style.setProperty('--c', cssOf(hexOf(key)));
  }
  /** The mat's spray can is printed in the tank's colour too. */
  matTint() { return cssOf(hexOf(this.key)); }
}

// ---------------------------------------------------------------- painter (mechanic logic, spray pose)
class Painter extends Mechanic {
  /** Canisters are loaded into the booth's feed rack: stand on its mat, facing the rack (a second painter beside). */
  deliverSpot(lift) {
    if (!lift.feedPos) return super.deliverSpot(lift);
    let k = 0;
    for (const m of this.fac.staff.mechanics) { if (m === this) break; if (m.lift === lift) k++; }
    return { x: lift.feedPos.x - 0.2, z: lift.feedPos.z + (k % 2 ? 0.3 : -0.2), yaw: Math.PI / 2 };   // clear of the parked sliding leaves
  }
  /** Nothing in hand to load (the player filled the rack): go straight in to spray. */
  goLift() {
    if (this.stack.count === 0) { this.goWork(); return; }
    super.goLift();
  }
  /** The waste drum stands against the west wall: walk up to its east side and face it. */
  toScrap() {
    const b = this.fac.scrap;
    if (!b) { super.toScrap(); return; }
    this.goTo(b.x + 0.95, b.z);
    this.idleYaw = -Math.PI / 2;
    this.state = 'toScrap';
  }
  setWorkAnim(on) {
    if (on) {
      const hex = this.lift?.jobHex?.();
      if (hex != null && hex !== this.cupHex) { this.cupHex = hex; this.ch.setSprayColor?.(hex); }
    }
    if (on !== this.workShown) { this.workShown = on; (this.ch.setSpraying || this.ch.setWorking)(on); }
  }
}

// ---------------------------------------------------------------- the player's spray pose
/** Bays flag fac.playerSpray (colour) while the player sprays; show the gun only then. */
function syncPlayerSpray(fac) {
  const ch = fac.ctx.player?.ch;
  if (!ch?.setSpraying) return;
  const hex = fac.playerSpray;
  if (hex != null && hex !== fac.cupShown) { fac.cupShown = hex; ch.setSprayColor?.(hex); }
  const on = hex != null;
  if (on !== fac.sprayShown) { fac.sprayShown = on; ch.setSpraying(on); }
}

// ---------------------------------------------------------------- the player's paint suit
/** On a booth's work mat with a car to paint (fac.suitWanted, set by the booth) the player pulls on the white paint
 *  suit; it stays on inside the hall (fetching more paint, the next car) and comes off when they walk out. Changes
 *  while driving or off screen happen at once. */
function syncPlayerSuit(fac) {
  const pl = fac.ctx.player, ch = pl?.ch;
  if (!ch?.setSuit) return;
  if (fac.suitCh !== ch) { fac.suitCh = ch; fac.suitOn = false; }
  const W = PAINT.walls, p = pl.pos, m = 0.6;
  const inHall = p.x > W.minX - m && p.x < W.maxX + m && p.z > W.minZ - m && p.z < W.maxZ + m;
  const on = fac.suitWanted || (fac.suitOn && inHall);
  if (on === fac.suitOn) return;
  fac.suitOn = on;
  const animate = !!pl.onFoot && fac.ctx.near(p, 2);
  ch.setSuit(on, M.paintSuitLook?.(ch.look), animate);
  if (animate) ui.sfx(on ? 'suitUp' : 'suitOff');
}

// ---------------------------------------------------------------- facility
/** The colour lab's sliding door (the upgrade board is inside): open while the player is on foot at the doorway or
 *  walking up to it (either side), shut 0.6 s after they left; a solid fills the doorway only while it is shut. */
function syncLabDoor(fac, dt) {
  const ctx = fac.ctx, hall = ctx.town?.building?.('paint');
  if (!hall?.setLabDoor) return;
  const LB = PAINT.decor.colourLab, pl = ctx.player, p = pl?.pos;
  const at = !!p && pl.onFoot && Math.abs(p.x - LB.minX) < 1.35 && Math.abs(p.z - LB.doorZ) < LB.doorW / 2 + 0.55;
  fac.labHold = at ? 0.6 : Math.max(0, fac.labHold - dt);
  const open = fac.labHold > 0;
  if (open === fac.labOpen) return;
  const first = fac.labOpen === null;
  fac.labOpen = open;
  hall.setLabDoor(open);
  if (!first && ctx.near({ x: LB.minX, z: LB.doorZ }, 1)) ui.sfx('slideDoor');
  if (open) {
    if (fac.labSolid) { ctx.solids.remove(fac.labSolid); fac.labSolid = null; }
  } else if (!fac.labSolid) {
    const box = hall.group.userData.labDoorSolid;
    if (box) fac.labSolid = ctx.solids.add({ ...box });
  }
}

export const PAINT_DEF = {
  id: 'paint',
  property: 'paint',
  layout: PAINT,
  stayText: 'Paint customers stay at the Spray Bay',
  noFreeText: 'No free booth!',
  /** Upgrade board (board.js) on the floor of the colour lab ("the office"); its door slides open (setup). */
  board: { at: PAINT.board, name: 'Spray Bay', icon: 'paintShop', carry: 'cans', staff: 'painters', job: 'respray', refill: 'tank refills' },
  initial: { stations: ['red', 'blue', 'white'], bays: [0] },
  unlocks: townChain(PAINT_UNLOCKS),
  classes: { Car: PaintCar, Bay: SprayBooth, Station: PaintTank, Mechanic: Painter },
  hooks: {
    // ---- customers: any unlocked car class, never a VIP (VIPs belong to the garage and the club)
    rollLook(fac, opts) { return DEFAULT_HOOKS.rollLook(fac, { ...opts, vip: false }); },
    /** n canisters of one stocked colour the car is not already (+ one stripe canister with the stripe kit). */
    rollJobs(fac, opts, look) {
      const stocked = Object.keys(fac.stations.map);
      let pool = stocked.filter((k) => !sameColor(hexOf(k), look.color));
      if (!pool.length) pool = stocked;
      const body = pick(pool);
      const n = PAINT.cans[look.type] ?? PAINT.cans.default;
      const out = Array.from({ length: n }, () => can(body));
      if (townUnlocked('stripes') && Math.random() < PAINT.stripeChance) {
        const sp = stocked.filter((k) => k !== body && !sameColor(hexOf(k), hexOf(body)));
        if (sp.length) out.push(can(pick(sp)));
      }
      return out;
    },
    /** Job tile = a canister in the colour (premium colours on a gold tile). */
    jobView(fac, job) {
      const key = colorOf(job.type);
      return { type: 'spray', color: cssOf(hexOf(key)), state: job.state, gold: !!PAINT_COLORS[key]?.premium };
    },
    patience(fac) { return PAINT.patience * fac.patienceMult(); },
    spawnInterval(fac) {
      const booths = fac.bays.active.length;
      const colours = fac.stations.list.length;
      const base = Math.max(4, PAINT.spawnInterval - PAINT.spawnIntervalPerBay * (booths - 1));
      return base * Math.max(0.6, 1 - PAINT.spawnPerColor * Math.max(0, colours - 3)) * fac.spawnMult();
    },

    // ---- booths
    bayModel(fac, index) {
      const m = M.createSprayBooth ? M.createSprayBooth(index) : M.createLift();
      (fac.boothModels ||= [])[index] = m;
      return m;
    },
    /** The booth's own obstacles (glass side walls + control column), local -> world. */
    bayObstacles(fac, cfg) {
      const m = fac.boothModels?.[fac.L.bays.indexOf(cfg)];
      const local = m?.group.userData.obstacles;
      if (!local) return DEFAULT_HOOKS.bayObstacles(fac, cfg);
      return local.map((b) => ({ minX: b.minX + cfg.x, maxX: b.maxX + cfg.x, minZ: b.minZ + cfg.z, maxZ: b.maxZ + cfg.z }));
    },
    workTime() { return PAINT.work; },
    playerRate() { return upgradeValue('repair'); },
    staffRate() { return ECONOMY.mechanicRate * upgradeValue('repair') * crewMult(); },
    payout(fac, car) {
      const p = car.paint;
      return resprayPayout(car.types.length, { tier: car.tier, premium: p.premium, stripe: !!p.stripe, speedy: car.patience > 0 });
    },
    onFinished(fac, car, pay) {
      setStreak(pay.speedy ? state.streak + 1 : 0);   // one streak, shared with the garage
      const st = state.town.stats;
      st.resprays = (st.resprays | 0) + 1;
      addFame('respray', car.pos);
      events.emit('respray:done', { total: st.resprays, speedy: pay.speedy, cash: pay.total, color: car.paint.body, facility: fac.id });
    },

    // ---- paint tanks
    stationModel(fac, key) { return M.createPaintTank ? M.createPaintTank(key) : M.createPartStation('paint'); },
    partType(fac, key) { return can(key); },
    stationIcon() { return 'spray'; },
    restockTime() { return PAINT.restock * upgradeValue('supply'); },
    stationMax() { return PAINT.stationMax + proValue('stock'); },

    // ---- staff
    mechanicLook(fac, i) { return M.painterLook(i); },
    valetLook() { return M.prepTechLook(); },

    // ---- unlock chain
    applyUnlock(fac, u, from) {
      switch (u.type) {
        case 'painter': fac.staff.addMechanic(u.index, from); break;
        case 'preptech': fac.staff.addValet(from); break;
        case 'irlamps': for (const b of fac.bays.active) b.model.setIR?.(true); break;
        case 'stripes': break;                         // rollJobs reads townUnlocked('stripes')
        default: DEFAULT_HOOKS.applyUnlock(fac, u, from);   // tank -> station, bay -> booth
      }
    },
    /** Pad previews: a booth straight from the model (with its feed rack), painters by their lockers, the prep
     *  tech at the podium. Tanks use the default (stationModel); IR lamps and the stripe kit have no single spot. */
    previewModel(fac, u) {
      const L = fac.L;
      switch (u.type) {
        case 'bay': {
          const b = L.bays[u.index];
          if (!b || !M.createSprayBooth) return null;
          const obj = previewObj(M.createSprayBooth(u.index));
          if (M.createPaintFeed) {                                  // with its paint feed rack
            const fd = M.createPaintFeed();
            fd.group.position.set(PAINT.feed.x, 0, PAINT.feed.z);
            obj.add(fd.group);
          }
          return { obj, x: b.x, z: b.z };
        }
        case 'painter': return staffPreview(fac, fac.h('mechanicLook', u.index), L.staffIdle[u.index % L.staffIdle.length]);
        case 'preptech': return staffPreview(fac, fac.h('valetLook'), { x: L.valetStand.x - 0.75, z: L.valetStand.z + 0.15 });
      }
      return DEFAULT_HOOKS.previewModel(fac, u);
    },
  },
  setup(fac) {
    fac.playerSpray = null; fac.sprayShown = false; fac.cupShown = null;
    fac.suitWanted = false; fac.suitOn = false; fac.suitCh = null;
    fac.labOpen = null; fac.labHold = 0; fac.labSolid = null;
    syncLabDoor(fac, 0);
    const update = fac.bays.update;
    fac.bays.update = (dt, t) => {
      fac.playerSpray = null; fac.suitWanted = false;
      update(dt, t);
      syncPlayerSuit(fac); syncPlayerSpray(fac);
      syncLabDoor(fac, dt);
    };
  },
  teardown(fac) {
    if (fac.labSolid) { fac.ctx.solids.remove(fac.labSolid); fac.labSolid = null; }
    fac.playerSpray = null;
    syncPlayerSpray(fac);
    if (fac.suitOn) fac.ctx.player?.ch?.setSuit?.(false, null, false);
    fac.suitOn = false;
  },
};
registerFacility(PAINT_DEF);

// ---------------------------------------------------------------- offline income (TOWN.md 4.17)
// Counts once the shop runs itself (a painter + the prep tech); in full with the paint manager, else at 50%.
addOfflineSource(() => {
  if (!owns('paint') || !townUnlocked('preptech')) return 0;
  const painters = (townUnlocked('painter0') ? 1 : 0) + (townUnlocked('painter1') ? 1 : 0);
  const crews = Math.min(painters, townUnlocked('paint_bay1') ? 2 : 1);
  if (!crews) return 0;
  const avgCans = 2.5;
  const perCar = avgCans * PAINT.pricePerCan * upgradeValue('price') * shopMult() * fameMult() * collectionMult();
  return (crews * perCar / PAINT.offlineCarTime) * ECONOMY.offlineEfficiency * (hasManager('paint') ? 1 : 0.5);
});

// ---------------------------------------------------------------- debug helpers on window.__game
function installDebug() {
  if (typeof window === 'undefined') return;
  const g = window.__game;
  if (!g) { setTimeout(installDebug, 250); return; }
  if (g.spawnPaintCar) return;
  const fac = () => g.world?.facilities?.paint || null;
  /** opts: { color: 'gold', stripe: 'white', type: 'van' } (any omitted part is rolled as usual). */
  g.spawnPaintCar = (opts = {}) => {
    const f = fac();
    if (!f) return null;
    const o = { type: opts.type };
    if (opts.color) {
      const n = PAINT.cans[opts.type] ?? PAINT.cans.default;
      o.problems = Array.from({ length: n }, () => can(opts.color));
      if (opts.stripe) o.problems.push(can(opts.stripe));
    }
    return f.cars.spawn(o, true)?.id ?? null;
  };
  Object.defineProperty(g, 'paint', {
    configurable: true,
    get() {
      const f = fac();
      if (!f) return null;
      return {
        fac: f,
        state: () => ({
          booths: f.bays.active.map((b) => ({ i: b.index, phase: b.phase, lamp: b.lamp, doors: { ...b.doorsShut }, shut: b.model.doorState?.(), feed: b.cans.map((p) => (p ? colorOf(p.userData.partType) : null)), car: b.car?.id ?? null, jobs: b.car?.jobs.map((j) => `${colorOf(j.type)}:${j.state}`) })),
          lane: f.cars.lane.map((c) => ({ id: c.id, mode: c.mode, wants: c.paint, x: +c.pos.x.toFixed(1) })),
          cars: f.cars.list.map((c) => ({ id: c.id, mode: c.mode })),
          stock: f.stations.list.map((s) => `${s.key}:${s.stack.ready}`),
          staff: f.staff.mechanics.map((m) => m.state).concat(f.staff.valet ? ['prep:' + f.staff.valet.state] : []),
        }),
      };
    },
  });
}
installDebug();
