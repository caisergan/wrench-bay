// The second half of the way of a project car (project.js): 5. colour in a spray booth, 6. polish by hand, 7. sell at the yard or keep it.
//   booth   drive into a free booth; the first can that is brought decides the colour (rec.jobs 'spray:any' -> 'spray:<key>'). Until then
//           it is the player's alone, afterwards painters help like mechanics do. Nobody touches it while customers wait: it is parked outside.
//   polish  on a free turntable, or on the marked place of the lot without one. The side you stand at goes from dull to mirror, faster while
//           you walk along it. rec.gloss = the four sides. Then its moment: it turns (turntable), glints, the bonus for ever.
//   sell    a finished car that stops at the yard's kerb for 1.5 s is bought at once. The turntables are showroom.js.
import * as THREE from 'three';
import { PROJECT, PAINT, PAINT_COLORS, CLASSICS, PLAYER } from '../config.js';
import { state, addCash, addGems, addFame, fameMult, shopMult } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createPolishBars } from '../models/special/yard.js';
import { projectCarClass, cruiseStep } from './project-car.js';
import { ease } from './tween.js';
import { Tag, clamp, fmt } from './util.js';
import { ZONES, entryOf } from './guide-steps.js';

const _v = new THREE.Vector3();
const LOT = PROJECT.lot, KERB = PROJECT.kerb, PO = PROJECT.polish;
export const LOT_BAY = { id: 'lot', x: LOT.x, z: LOT.z, yaw: LOT.yaw, along: LOT.along, lat: LOT.side };
const ANY = 'spray:any';
const DULL = [PO.dull, PO.dull, PO.dull, PO.dull];
export const nameOf = (id) => CLASSICS.find((c) => c.id === id)?.name || id;
/** What the yard pays for a finished classic, at once. The showroom pays PROJECT.showroomMult times that. */
export const saleValue = (r) => { const c = CLASSICS.find((k) => k.id === r.id); return Math.round(shopMult() * Math.max(c.value * fameMult() * (r.paint ? 1 : PROJECT.noPaint), c.price * PROJECT.minSale)); };

export class ProjectSteps {
  constructor(sys) {
    this.sys = sys; this.ctx = sys.ctx;
    this.ready = null; this.bars = null; this.t = 0; this.side = -1; this.sellT = 0; this.sellTag = null; this.sfxT = 0; this.moment = null; this.out = []; this.glints = []; this.cloth = false;
  }
  get paint() { return this.ctx.facilities.paint || null; }
  get show() { return this.ctx.showroom || null; }
  needsColour() { const r = this.sys.rec; return !!r && r.runs && !r.paint && !r.done && !!this.paint && !(r.gloss && r.gloss.some((g) => g >= 1)); }
  needsPolish() { const r = this.sys.rec; return !!r && r.runs && !r.done && !this.needsColour(); }
  /** Where it is polished: a free turntable, else its place on the lot. */
  polishBays() { const tt = this.show?.freeBays() || []; return tt.length ? tt : [LOT_BAY]; }
  /** Where it can be left, besides the blue P bays. */
  bays() { return this.needsColour() ? [LOT_BAY] : [LOT_BAY, ...(this.show?.freeBays() || [])]; }
  wantsBay(bay) { const v = this.sys.v; return bay.fac.id === 'paint' && !!v && v.driver === 'player' && this.needsColour(); }
  holdBooth(fac) { const v = this.sys.v; return fac === this.paint && !!v && v.driver === 'player' && this.needsColour(); }
  wantsPlace() { const v = this.sys.v; return !!v && v.driver === 'player' && this.needsPolish() && this.polishBays()[0] === LOT_BAY; }
  jobDone() {}
  state() { return { ready: !!this.ready, side: this.side, moment: !!this.moment, sell: +this.sellT.toFixed(1) }; }

  // ------------------------------------------------------------ 5. colour
  boothCar() {
    const { sys, paint } = this, r = sys.rec;
    if (!r.jobs.length) r.jobs = Array.from({ length: PROJECT.paintCans }, () => ({ t: ANY, s: 0 }));
    this.Booth ||= boothCarClass(paint.classes.Car);
    const c = new this.Booth(paint.cars, { model: sys.letGo(), project: sys, types: r.jobs.map((j) => j.t), states: r.jobs.map((j) => ['need', 'ready', 'done'][j.s]) });
    c.bossOnly = r.jobs[0].t === ANY;
    if (c.bossOnly) c.tag.setBonus('Any colour');
    sys.setCar(c);
    c.onReady = () => { this.ready = { bay: c.lift, t: 0, in: 0, wet: !!sys.rec.paint }; };
    paint.cars.add(c);
    return c;
  }
  enterBooth(bay) {
    const { sys, ctx } = this, v = sys.v, p = { x: v.pos.x, z: v.pos.z, yaw: v.yaw }, c = this.boothCar();
    c.pos.set(p.x, 0, p.z); c.yaw = p.yaw;
    ctx.cam?.reset?.(); ui.hint?.(null);
    ctx.player.vehicleToCar(c);
    bay.capture(c, 'player');
    sys.save();                                          // from here on a reload finds it in the booth
  }
  restoreBooth() {
    const { sys } = this, bay = this.paint?.bays.list[sys.rec.lift];
    if (!this.paint || !bay?.canCapture) { sys.toCar(); return; }
    const c = this.boothCar();
    sys.putInBay(c, bay);
  }
  /** Dry. The new colour is under the masks since the last can; it comes out dull and wants a cloth. */
  sprayed() {
    const { sys, ctx } = this, r = sys.rec, key = r.jobs[0].t.slice(6);
    r.paint = { key, hex: PAINT_COLORS[key]?.hex ?? 0xcccccc }; r.jobs = []; r.gloss = null;
    const c = sys.car; c.jobs = []; c.tag.setVisible(false);
    ctx.fx.confetti({ x: c.pos.x, y: 0.4, z: c.pos.z });
    ctx.sfxAt('done', c.pos, true);
    sys.save();
  }
  /** The booth is open again: get in, or somebody parks it outside. Also when nobody came with a colour while customers wait. */
  updateReady(dt) {
    const R = this.ready, { sys, ctx } = this, c = sys.car, pl = ctx.player;
    if (!c) { this.ready = null; return; }
    if (R.wet && !R.shown) { R.shown = true; c.model.setRestore(2); c.model.setGloss(DULL); }
    R.t += dt;
    const near = pl.onFoot && Math.abs(pl.pos.x - c.pos.x) < 2 && Math.abs(pl.pos.z - c.pos.z) < 3.4 && !R.crew;
    R.in = near && pl.speed < 1.6 ? R.in + dt : 0;
    const mine = R.in >= PLAYER.enterCarDelay;
    if (!mine && R.t < PROJECT.hopIn && !R.crew) return;
    const P = this.outside();
    if (sys.backOut(R.bay, mine, { z: PAINT.exitLaneZ + 0.2, pts: [{ x: P.x + 1.7, z: 4.6 }, { x: P.x, z: P.z }], yaw: P.yaw, bay: P.id })) this.ready = null;
  }
  /** A place on the Spray Bay's forecourt: its P bay, or beside it when something stands there. */
  outside() {
    const free = (x, z) => !this.ctx.vehicles.list.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < 3);
    return free(-38.5, 4.7) ? { id: 'paint', x: -38.5, z: 4.7, yaw: -Math.PI / 2 } : { id: 'paint2', x: -41.8, z: 4.7, yaw: -Math.PI / 2 };
  }

  // ------------------------------------------------------------ 6. polish
  /** The bay it stands in is a place to polish. */
  polishing() { const { v } = this.sys; return v && v.mode === 'parked' && this.needsPolish() && (v.bay === 'lot' ? this.polishBays()[0] === LOT_BAY || !!this.sys.rec.gloss : String(v.bay).startsWith('tt')); }
  updatePolish(dt) {
    const { sys, ctx } = this, v = sys.v, on = this.polishing(), pl = ctx.player, r = sys.rec;
    if (v) { v.doorSide = v.bay === 'lot' ? -1 : 1; v.noRing = !!on && !((r.gloss?.[v.doorSide > 0 ? 1 : 3] || 0) >= 1); v.enterStill = !!on; }
    if (!on) { this.stopPolish(); return; }
    if (!r.gloss) { r.gloss = DULL.slice(); sys.model.setGloss(r.gloss); }
    const D = sys.model.dims;
    if (!this.bars) { this.bars = createPolishBars(D.width, D.length); ctx.root.add(this.bars.group); }
    this.bars.group.position.set(v.pos.x, v.baseY || 0, v.pos.z); this.bars.group.rotation.y = v.yaw;
    const dx = pl.pos.x - v.pos.x, dz = pl.pos.z - v.pos.z, s = Math.sin(v.yaw), c = Math.cos(v.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
    const ox = Math.abs(lx) - D.width / 2, oz = Math.abs(lz) - D.length / 2;
    let side = pl.onFoot && Math.max(ox, oz) < PO.reach ? (oz > ox ? (lz > 0 ? 0 : 2) : lx > 0 ? 1 : 3) : -1;
    if (side >= 0 && r.gloss[side] >= 1) side = -1;
    if (side !== this.side) { this.side = side; }
    this.wipe(side >= 0 && !pl.stack.count);
    // the stick rests: they step up to the panel and look at it, so the cloth is on the paint
    if (side >= 0) {
      const nx = side === 1 ? 1 : side === 3 ? -1 : 0, nz = side === 0 ? 1 : side === 2 ? -1 : 0, far = (side % 2 ? ox : oz) - PO.arm, q = clamp(-far * 5, -0.9, 0.9);
      const ax = side % 2 ? 0 : clamp(lx, -D.width * 0.4, D.width * 0.4) - lx, az = side % 2 ? clamp(lz, -D.length * 0.44, D.length * 0.44) - lz : 0;      // not past the corner
      const mx = nx * q + clamp(ax * 5, -0.9, 0.9), mz = nz * q + clamp(az * 5, -0.9, 0.9);
      if (Math.abs(far) > 0.04 || ax || az) pl.drift = { x: mx * c + mz * s, z: -mx * s + mz * c };
      pl.face = { x: pl.pos.x - (nx * c + nz * s), z: pl.pos.z - (-nx * s + nz * c) };
    }
    for (let i = 0; i < 4; i++) this.bars.set(i, (r.gloss[i] - PO.dull) / (1 - PO.dull), i === side, this.t);
    if (side < 0) return;
    const k0 = r.gloss[side], rate = (1 - PO.dull) / PO.time * (pl.speed > 0.7 ? PO.walk : 1);
    r.gloss[side] = Math.min(1, k0 + rate * dt);
    sys.model.setGloss(r.gloss);
    this.sfxT -= dt;
    if (this.sfxT <= 0) {
      this.sfxT = 0.28; ctx.sfxAt('polish', v.pos, true);
      pl.ch.workPoint?.(_v); ctx.fx.sparkle(_v.set(_v.x, _v.y + 0.1, _v.z));
    }
    if (r.gloss[side] < 1) return;
    ctx.sfxAt('polish-side', v.pos, true);
    this.glint(v, side);
    ui.floatText(_v.set(v.pos.x, 2, v.pos.z), ['One side!', 'Two sides!', 'Three sides!', 'Mirror finish!'][r.gloss.filter((g) => g >= 1).length - 1], 'good');
    if (r.gloss.every((g) => g >= 1)) this.finish(); else sys.save();
  }
  /** The cloth in the player's hand, at the height of the doors. */
  wipe(on) { if (on === !!this.cloth) return; this.cloth = on; this.ctx.player.ch.setActivity(on ? 'polish' : null, on ? { height: 0.8 } : undefined); }
  /** A side is done: the light runs along it from one end to the other. */
  glint(v, side) {
    const D = this.sys.model.dims, s = Math.sin(v.yaw), c = Math.cos(v.yaw), n = side % 2 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 0.9, q = side % 2 ? [(side === 1 ? 1 : -1) * D.width * 0.5, -u * D.length] : [u * D.width, (side === 0 ? 1 : -1) * D.length * 0.5];
      this.glints.push({ t: i * 0.055, x: v.pos.x + q[0] * c + q[1] * s, y: 0.85, z: v.pos.z - q[0] * s + q[1] * c });
    }
  }
  updateGlints(dt) { for (let i = this.glints.length - 1; i >= 0; i--) { const g = this.glints[i]; if ((g.t -= dt) > 0) continue; this.glints.splice(i, 1); this.ctx.fx.sparkle(_v.set(g.x, g.y, g.z)); } }
  stopPolish() {
    this.side = -1;
    this.wipe(false);
    if (this.bars) { this.bars.dispose(); this.bars = null; }
  }

  /** All four sides shine: it is finished. The bonus is written down first, the show comes after it. */
  finish() {
    const { sys, ctx } = this, r = sys.rec, v = sys.v, T = state.town, fresh = !T.classics.includes(r.id);
    this.stopPolish();
    r.done = true; r.gloss = null;
    T.stats.restored = (T.stats.restored | 0) + 1;
    if (fresh) T.classics.push(r.id);
    addFame('restore', _v.set(v.pos.x, 1.5, v.pos.z));
    const all = fresh && T.classics.length >= CLASSICS.length;
    if (all) addGems(PROJECT.collectionGems);
    if (r.paint) sys.model.setRestore(3);
    sys.model.setGloss([1, 1, 1, 1]);
    v.noRing = v.enterStill = false;
    this.moment = { t: 0, i: 0, v, yaw: v.yaw, turn: String(v.bay).startsWith('tt'), model: sys.model };
    v.driver = { moment: true };                       // nobody gets in while it turns
    sys.save();
    ctx.sfxAt('classic-done', v.pos, true);
    sys.closeUp(v.pos, 4.6, 0.68);
    events.emit('classic:restored', { id: r.id, fresh, all });
    events.emit('progress:changed');
    ui.banner?.(fresh ? `${nameOf(r.id)}: +${Math.round(PROJECT.collectionBonus * 100)}% on every payout, for ever!` : `${nameOf(r.id)} is ready!`, 3.6);
    if (all) ui.toast(`All ${CLASSICS.length} classics! +${PROJECT.collectionGems} gems`);
    this.show?.wall();
  }
  updateMoment(dt) {
    const M = this.moment, { ctx } = this, v = M.v, p = v.pos, pl = ctx.player, T0 = 0.55, T1 = 3.4;
    M.t += dt;
    // a step back, there is room for it to turn; then all eyes on it
    const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, d = Math.hypot(dx, dz) || 1, room = M.turn ? M.model.dims.length / 2 + 0.55 : M.model.dims.width / 2 + 1;
    if (pl.onFoot && d < 5) { pl.face = { x: p.x, z: p.z }; if (d < room) pl.drift = { x: dx / d * 2.6, z: dz / d * 2.6 }; }
    while ((M.revs | 0) < 2 && M.t > 0.9 + (M.revs | 0) * 1.5) { M.revs = (M.revs | 0) + 1; if (M.model.rev?.()) ctx.sfxAt('flame-rev', p); }      // the hot rod breathes fire
    if (!M.cheer && M.t > 0.75) { M.cheer = true; this.sys.react('cheer', p); }
    const k = clamp((M.t - T0) / (T1 - T0), 0, 1);
    if (M.turn) { const a = ease.inOutQuad(k) * Math.PI * 2; v.yaw = M.yaw + a; this.show?.turn(v.bay, a); }
    else M.model.setHazard?.(M.t < 2.2);                // on the lot nothing turns it: it winks with its lights
    while (M.i < 18 && M.t > 0.2 + M.i * 0.17) { const a = M.i * 0.9 + v.yaw; ctx.fx.sparkle(_v.set(p.x + Math.sin(a) * 1.1, 0.7 + (M.i % 3) * 0.35, p.z + Math.cos(a) * 1.4)); if (M.i === 0 || M.i === 6 || M.i === 12) ctx.fx.confetti({ x: p.x + [-0.9, 0.9, 0][M.i / 6], y: 0.4, z: p.z }); M.i++; }
    if (M.t < T1 + 0.2) return;
    v.yaw = M.yaw; M.model.setHazard?.(false); v.driver = null;
    this.moment = null;
    this.show?.take(this.sys);                          // it stands on a turntable: from now on it is one of the showroom's cars
    this.sys.save();
  }

  // ------------------------------------------------------------ 7. the yard buys it
  /** Any finished classic the player drives (the project's or one out of the showroom): stop at the yard's kerb. */
  updateSale(dt) {
    const { sys, ctx } = this, v = ctx.player.vehicle, r = v?.classic || (v && v === sys.v ? sys.rec : null);
    const at = !!r?.done && v.mode === 'driven' && !sys.haul && !sys.busyKerb() && Math.abs(v.pos.x - KERB.x) < 2.3 && Math.abs(v.pos.z - KERB.z) < 1.6;
    const near = !!r?.done && v.mode === 'driven' && Math.hypot(v.pos.x - KERB.x, v.pos.z - KERB.z) < 9;
    this.sellT = at && v.speed < 0.6 ? this.sellT + dt : Math.max(0, this.sellT - dt * 3);
    if (near) {
      this.sellTag ||= new Tag({ kind: 'info', text: '' }, 1.9);
      this.sellTag.setText(at ? (this.sellT > 0 ? 'Sold in a moment ...' : 'Stop here to sell') : `Sell here: $${fmt(saleValue(r))}`);
      this.sellTag.setVisible(true).place(KERB.x, 0, KERB.z);
      ctx.yard?.meet?.();                                // the yard man comes to the gate
    } else this.sellTag?.setVisible(false);
    if (this.sellT >= 1.5) { this.sellT = 0; this.sellAtYard(r, v); }
  }
  sellAtYard(r, v) {
    const { sys, ctx } = this, value = saleValue(r), own = v === sys.v;
    this.sellTag?.setVisible(false);
    // out you hop, the money is yours, the yard man gets in and drives it off by the west tunnel
    v.mode = 'auto'; v.speed = 0; v.driver = { buyer: true };
    ui.hint?.(null); ctx.cam?.reset?.();
    ctx.player.exitVehicle();
    addCash(value, _v.set(v.pos.x, 2.2, v.pos.z));
    ctx.sfxAt('classic-sold', v.pos, true); ctx.fx.confetti({ x: v.pos.x, y: 0.4, z: v.pos.z });
    ui.floatText(_v.set(v.pos.x, 2.6, v.pos.z), '+$' + fmt(value), 'cash');
    const model = own ? sys.model : v.model;
    if (own) sys.end(); else this.show?.forget(r);
    const out = this.driveOff(model, 9);                  // 9 s: only if he never gets there
    ctx.yard?.fetch?.(model, () => { out.wait = 0.3; sys.react('goodbye', out.ghost.pos); });
    events.emit('classic:sold', { id: r.id, value, showroom: false });
  }
  /** A sold car leaves town (its record is gone already: nothing of this is saved). */
  driveOff(model, wait = 0) {
    const { ctx } = this, ghost = { pos: model.group.position, yaw: model.group.rotation.y, speed: 0, wheelSpeed: 0, vx: 0, vz: 0, length: model.dims.length, width: model.dims.width };
    ctx.root.add(model.group);
    const z = ghost.pos.z, pts = z < -26 ? [{ x: Math.min(36.4, Math.max(31.6, ghost.pos.x)), z: -27.4 }, { x: ghost.pos.x - 1.5, z: -23.6 }] : [];
    ghost.mover = { pos: ghost.pos, radius: model.dims.length / 2, hidden: false, owner: ghost };
    ctx.movers.push(ghost.mover);
    const o = { ghost, model, wait, step: cruiseStep(ctx, [...pts, { x: Math.max(-66, ghost.pos.x - 6), z: -22.8 }, { x: -68, z: -22.8 }], { speed: 7.5 }) };
    this.out.push(o);
    return o;
  }
  updateOut(dt) {
    for (let i = this.out.length - 1; i >= 0; i--) {
      const o = this.out[i];
      if ((o.wait -= dt) > 0) { o.model.update(dt, 0); continue; }
      if (!o.go) { o.go = true; this.ctx.sfxAt('engine', o.ghost.pos); }
      const done = o.step.fn(dt, o.ghost);
      o.model.group.rotation.y = o.ghost.yaw; o.model.group.position.y *= 0.9;
      o.model.update(dt, o.ghost.wheelSpeed);
      if (done) { this.out.splice(i, 1); o.model.group.removeFromParent(); const k = this.ctx.movers.indexOf(o.ghost.mover); if (k >= 0) this.ctx.movers.splice(k, 1); }
    }
  }

  // ------------------------------------------------------------ what comes next
  next() {
    const { sys, ctx } = this, r = sys.rec, { v, car } = sys, pl = ctx.player;
    if (car) {                                              // in a booth
      const bay = car.lift;
      if (this.ready) return { text: 'Hop in!', x: car.pos.x, z: car.pos.z, icon: 'steer', up: 0.9, zone: ZONES.body, yaw: car.yaw };
      if (!bay || bay.phase === 'snap') return { text: 'Into the booth' };
      if (bay.phase === 'cure' || r.paint) return { text: 'Let it dry' };
      const need = car.jobs.filter((j) => j.state === 'need').length, left = car.jobs.filter((j) => j.state !== 'done').length;
      if (car.jobs[0].type === ANY) return pl.stack?.items.some((it) => String(it.userData.partType).startsWith('spray:')) ? { text: 'Load it into the rack', x: bay.feedPos.x, z: bay.feedPos.z, icon: 'spray', zone: ZONES.feed } : { text: 'Pick any colour you like', x: PAINT.stations[Object.keys(PAINT.stations)[0]].x, z: -8.6, quiet: true };
      if (need) return { text: need === 1 ? 'One more can' : `${need} more cans`, x: bay.feedPos.x, z: bay.feedPos.z, quiet: true };
      return { text: left ? 'Spray it' : 'Let it dry', x: bay.workPos.x, z: bay.workPos.z, icon: 'sprayGun', zone: ZONES.work, quiet: bay.playerHere };
    }
    if (!v) return null;
    if (this.moment) return { text: nameOf(r.id) };
    const drives = v.driver === 'player', walk = (text) => ({ text, ...entryOf(v), icon: 'steer', quiet: v.mode !== 'parked' });
    if (this.needsColour()) {
      if (!drives) return walk('Drive it to the Spray Bay');
      let best = null, bd = 1e9;
      for (const b of this.paint.bays.list) if (b?.canCapture) { const d = Math.hypot(b.x - v.pos.x, b.z - v.pos.z); if (d < bd) { bd = d; best = b; } }
      return best ? { text: 'Into a free spray booth', x: best.x, z: best.z, quiet: true } : { text: 'Wait for a free booth', x: PAINT.bays[0].x, z: 1.5, quiet: true };
    }
    if (this.needsPolish()) {
      if (this.polishing()) return { text: 'Polish all four sides', x: v.pos.x, z: v.pos.z, up: 0.9, icon: 'sparkle', zone: ZONES.body, yaw: v.yaw, quiet: this.side >= 0 };
      const b = this.polishBays()[0], tt = b !== LOT_BAY;
      if (!drives) return walk(tt ? 'Drive it to Bay Classics' : 'Bring it to its place');
      return { text: tt ? 'Onto a turntable' : 'Park it on its place', x: b.x, z: b.z, icon: tt ? 'showroom' : 'flag', zone: tt ? ZONES.deck : ZONES.spot };
    }
    const free = this.show?.freeBays()[0];
    if (!drives) return walk(free ? 'Show it or sell it' : 'Sell it, or just drive');
    return free ? { text: 'Onto a turntable, or sell', x: free.x, z: free.z, icon: 'showroom', zone: ZONES.deck } : { text: 'Sell it at the yard', x: KERB.x, z: KERB.z, icon: 'cash' };
  }

  update(dt) {
    const { sys } = this, v = sys.v, r = sys.rec;
    if (this.ready) this.updateReady(dt);
    if (v && v.driver === 'player' && v.mode === 'driven' && this.needsColour()) {
      for (const b of this.paint.bays.list) if (b?.canCapture && b.inCapture(v.pos)) { this.enterBooth(b); return; }
    }
    // a booth is never kept from customers for long
    const c = sys.car;
    if (c && c.lift && c.fac === this.paint && !this.ready && !r.paint && c.untouched > PROJECT.crewAfter && (c.bossOnly || !this.paint.staff.mechanics.length) && c.lift.phase === 'up') { c.model.setMasked?.(false); c.lift.setLamp('done'); this.ready = { bay: c.lift, t: 0, in: 0, crew: true }; }
    if (this.moment) this.updateMoment(dt); else this.updatePolish(dt);
    if (r.done && !this.moment && v?.mode === 'parked' && String(v.bay).startsWith('tt')) this.show?.take(sys);
  }
  /** Also without a project: cars out of the showroom are sold here too, sold cars drive off. */
  always(dt) { this.t += dt; if (this.glints.length) this.updateGlints(dt); this.updateSale(dt); this.updateOut(dt); }
  dispose() {
    this.stopPolish(); this.sellTag?.remove();
    for (const o of this.out) o.model.group.removeFromParent();
  }
}

function boothCarClass(Base) {
  return class BoothCar extends projectCarClass(Base) {
    constructor(sys, opts) { super(sys, opts); this.pushStart = this.pushStep = null; }       // it runs: nobody pushes it any more
    /** No colour yet: any can will do. */
    findNeed(type, who = null, others = true) {
      if (this.jobs[0]?.type !== ANY) return super.findNeed(type, who, others);
      return typeof type === 'string' && type.startsWith('spray:') ? this.jobs.find((j) => j.state === 'need' && !j.incoming) || null : null;
    }
    choose(type, bay) {
      if (this.jobs[0]?.type !== ANY) return;
      for (const j of this.jobs) j.type = type;
      this.types = this.jobs.map((j) => j.type); this.remaining = this.types.slice();
      const key = type.slice(6);
      this.paint = { body: key, stripe: null, premium: !!PAINT_COLORS[key]?.premium, bodyCans: this.jobs.length };
      this.bossOnly = false; this.tag.setBonus(null); this.jobsDirty = true;
      bay.makeFeedMat('#' + (PAINT_COLORS[key]?.hex ?? 0xcccccc).toString(16).padStart(6, '0')); bay.setWorkMat(true);
      this.project.save();
    }
  };
}
