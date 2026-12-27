// Pump & Go (TOWN.md 4.12). The till earns alone (business.js); cars stop under the canopy and attendants fill them, slowly and always; and there is one toy:
// THE EXACT FILL. Standing between pump and car takes the nozzle; the counter over the car, the ring round it and the dial on the giant pump climb, quick at
// first, slower towards the end. Walk off in the green part: "clack", a round number and a tip. Too early: the attendant tops it up. Too late: the nozzle
// clicks off by itself. Nothing spills, nothing fails. Three round numbers in a row light the globe on the roof.
// Its other gift: the garage gets more customers (spawnBonusPerLevel); now and then one that has been filled here drives on to its lane.
// While their car is filled some drivers fetch something from the hatch, and somebody off the pavement buys fruit: gas-shop.js.
//   ctx.gas   { live, cars, places, till, counts, row, globe, flow: { pos, fill, mine } while fuel runs (sound), now: { k, from, to } for bots }
import * as THREE from 'three';
import * as M from '../models/index.js';
import { BUSINESS, GAS, LAYOUT, PLAYER, TOWN } from '../config.js';
import { addCash, averagePayout } from '../core/state.js';
import { events } from '../core/events.js';
import { viewSize } from '../core/engine.js';
import { ui } from '../ui/index.js';
import { createTurnRing } from '../models/special/turn.js';
import { registerPropertySystem } from './registry.js';
import { createTill } from './business.js';
import { createGasShop } from './gas-shop.js';
import { shirtOf } from './getin.js';
import { Passer, crowdOf } from './crowd.js';
import { judge, passed, stretch } from './exact.js';
import { createPlaceGuide } from './place-guide.js';
import { ZONES } from './guide-steps.js';
import { hop } from './tween.js';
import { act } from './moods.js';
import { Tag, angleDiff, detach, fmt, rand } from './util.js';

const X = GAS.lane, SIDE = -55.95, OUT = [{ x: X, z: 9.3 }, { x: -53, z: TOWN.roads.harbor.lanes[0] }], GREEN = 0x43c98a, NO_FLAP_R = new Set(['hotrod', 'classic']);
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const look = () => { let l; do l = M.randomCarLook({ vip: false }); while (NO_FLAP_R.has(l.type)); return l; };

/** Takes the nozzle to a car, holds it, brings it back. */
class Attendant extends Passer {
  constructor(ctx, i) { super(ctx, M.createCharacter(M.attendantLook(i)), 1.7); this.i = i; this.state = 'home'; this.t = 0; this.stand = null; }
  /** From the north they come round the corner of the island, not along its edge. */
  goCar(v) { const { x, z } = v.spot, p = this.pos; this.setPath([...(p.z < z - 0.3 && p.x < x - 0.3 ? [{ x, z: Math.max(p.z, z - 0.8) }] : []), { x, z }]); this.idleYaw = v.yaw; this.goT = 0; }
  home(p) { this.idleYaw = p.yaw; this.setPath([{ x: p.x, z: p.z }]); this.state = 'home'; this.stand = null; act(this, null); }
}

registerPropertySystem('gas', (ctx, prop) => {
  const till = createTill(ctx, 'gas'), root = ctx.root, pl = ctx.player, MID = GAS.mid, ring = createTurnRing({ size: 1.08, tone: GREEN, wide: 4.6 }), count = new Tag({ text: '', kind: 'fill' }, 0);
  root.add(ring.group); count.setVisible(false);
  let level = prop.level, G = null, live = false, stands = [], cars = [], staff = [], n = 0, comeT = 0, row = 0, lit = 0, play = null, stillT = 0, fullT = 0, shut = 0, served = 0, handT = 0;      // handT: the player fills (or stands at a car): the attendants leave it to them; whoever only watches sees them work
  const shop = createGasShop(ctx, { till, cars: () => cars });
  const riders = [], counts = { cars: 0, hand: 0, hits: 0, early: 0, late: 0, tips: 0, toGarage: 0 };

  // ---------------------------------------------------------------- the places at the pumps
  /** One place: z of the car's middle, its pump, its hose. They change with the level; a car that still stands at an old one is finished there. */
  function plan() {
    G = prop.building; G.setGlobe(lit > 0); const old = stands; stands = GAS.places[level - 1].map((z) => old.find((s) => s.z === z) || { z, hose: null, v: null, by: null, at: 'rest', user: null });
    for (const s of old) if (!stands.includes(s)) { if (s.v) s.v.last = true; else drop(s); }
    for (const s of [...stands, ...old]) { s.pump = G.pumps.reduce((a, b) => (Math.abs(b.z - s.z + 0.4) < Math.abs(a.z - s.z + 0.4) ? b : a)); if (s.at !== 'rest') s.pump.take(true); }
    const more = []; while (staff.length < stands.length) { const a = new Attendant(ctx, staff.length); staff.push(a); more.push(a); }
    staff.forEach((a, i) => { const s = stands[i], north = stands.length < 2 || i > 0; a.stand0 = s; a.rest = north ? { x: -56.75, z: Math.min(s.z - 2.2, 0.7), yaw: 0.5 } : { x: -56.1, z: 7.2, yaw: 2.4 }; if (!a.stand) a.home(a.rest); }); if (live) more.forEach(enter);
    if (level >= 4 && !riders.length) [1.25, 5.55].forEach((z, i) => { const m = M.createTrafficVehicle('scooter', i); m.group.position.set(-59.35, 0, z); m.group.rotation.y = -Math.PI / 2; riders.push(m.group); root.add(m.group); });
  }
  shop.level(level);
  const drop = (s) => { s.hose?.dispose(); s.hose = null; s.pump?.take(false); s.at = 'rest'; };
  function enter(a) { root.add(a.group); a.pos.set(a.rest.x, 0, a.rest.z); a.enter(); a.home(a.rest); }

  // ---------------------------------------------------------------- the nozzle: rest -> hand -> flap -> rest, the hose always from the pump to where it is
  function takeNozzle(s, ch) {
    s.hose ||= M.createFuelHose(); s.hose.reset(); root.add(s.hose.mesh); s.pump.take(true); s.at = 'fly'; const z = s.hose.nozzle; G.updateWorldMatrix?.(true, true);
    s.pump.rest.getWorldPosition(_v); root.add(z); z.position.copy(_v); z.rotation.set(0, -Math.PI / 2, 0); z.scale.setScalar(1); ctx.sfxAt('pump-nozzle', _v, ch === pl.ch);
    hop(z, _v.clone(), (o) => ch.sockets.handR.getWorldPosition(o), { duration: 0.24, height: 0.12, onComplete: () => { if (s.at !== 'fly') return; s.at = 'hand'; ch.sockets.handR.add(z); z.position.set(0, 0, 0); z.rotation.set(0, 0, 0); } });
  }
  /** Out of the hand into the flap, where it stays (the attendant goes on), or back to the pump. */
  function hang(s, v) { if (!s.hose || !v.flap) return; const z = s.hose.nozzle; s.at = 'flap'; v.flap.seat.add(z); z.position.set(0, 0, 0); z.rotation.set(0, 0, 0); }
  function giveBack(s, mine) {
    if (s.at === 'rest' || !s.hose) return; const z = s.hose.nozzle; z.updateWorldMatrix(true, false); z.getWorldPosition(_v); root.add(z); z.position.copy(_v); z.rotation.set(0, -Math.PI / 2, 0); s.at = 'back'; const p = s.pump;
    hop(z, _v.clone(), (o) => p.rest.getWorldPosition(o), { duration: 0.34, height: 0.2, onComplete: () => { if (s.at !== 'back') return; ctx.sfxAt('pump-nozzle', p.rest.getWorldPosition(_w), mine); drop(s); if (s.gone) s.gone(); } });
  }

  // ---------------------------------------------------------------- cars
  function come(there = null) {
    const s = there || stands[n % stands.length], v = { s, k: 0, t: 0, state: 'come', flap: null, tried: false, by: null, n: n };
    v.car = ctx.traffic?.visit('gas', { look: look(), there: !!there, inn: [...(there ? [] : [{ x: TOWN.roads.west.lanes[1], z: -2.8 }, { x: X, z: -0.2 }]), ...(there ? [{ x: X, z: s.z - 3.4 }] : []), { x: X, z: s.z }], away: [{ pts: [{ x: X, z: s.z }, ...OUT] }], onStop: () => stop(v), onGone: () => { cars = cars.filter((q) => q !== v); } });
    if (!v.car) return false; v.look = M.randomCustomerLook(); v.car.model.setDriver?.(shirtOf(v.look)); n++; cars.push(v); return true;
  }
  /** The car at the front pump is a long one: this one cannot get to its mark. Half a metre short of it is as good (else it would stand there unserved until the front one has gone). */
  function near(v, dt) {
    const c = v.car, short = v.s.z - c.pos.z; v.shortT = c.speed < 0.05 && short > 0.04 && short < 0.8 && Math.abs(c.pos.x - X) < 0.1 && cars.some((q) => q !== v && q.state !== 'come' && q.car.stopped && q.car.pos.z > c.pos.z && q.car.pos.z < c.pos.z + 5) ? (v.shortT || 0) + dt : 0;
    if (v.shortT > 0.4) { c.end = c.s; const l = c.legs[c.leg + 1]; if (l) l.from = 0.01 - short; }      // (it sets off again from where it stands)
  }
  function stop(v) { if (v.state !== 'come') return; v.state = 'open'; v.t = 0; v.car.hold = false; v.s.v = v; v.round = GAS.round[Math.floor(Math.random() * GAS.round.length)]; v.flap = M.createFlap(v.car.model, 'R'); v.flap.open(true); v.flap.spot(v.spot = new THREE.Vector3()); v.yaw = v.spot.yaw; }
  /** Full: the driver pays; the hose goes home, then the car. */
  function full(v, mine = false) {
    if (v.state === 'full') return; v.state = 'full'; v.t = 0; v.k = 1; counts.cars++; served++; v.flap.open(false); const s = v.s;
    s.gone = () => { s.gone = null; if (s.v === v) s.v = null; if (v.last) drop(s); v.state = 'leave'; v.t = 0; }; if (s.at === 'rest') s.gone(); else giveBack(s, mine);
    if (shop.away(v)) v.owes = true; else pays(v);
  }
  const pays = (v) => { v.owes = false; till.pay(new THREE.Vector3(X + 0.8, 1.1, v.s.z + 0.3)); };      // (a driver who is at the kiosk pays when they are back)
  /** Out on Harbor Street this one turns out to be the garage's next customer: the same car, at the same place. */
  function toGarage(v) {
    const c = v.car, g = ctx.facilities.garage; if (!v.slot) v.slot = c.pos.x < -34 && g.cars.reserveSlot(); if (!v.slot) return; if (c.gone || c.pos.x > -30) { v.garage = v.slot = false; g.cars.releaseSlot(); return; } if (c.yields || c.by || c.pos.x < -48 || Math.abs(c.pos.z - TOWN.roads.harbor.lanes[0]) > 0.15) return;
    v.garage = v.slot = false; const e = LAYOUT.carEntry, q = g.cars.arrive({ reserved: true, look: c.look, type: c.look.type, at: { x: c.pos.x, z: c.pos.z, yaw: c.yaw }, path: [{ x: c.pos.x + 7, z: e[0].z }, ...e.map((p) => ({ ...p }))] });
    if (q) { q.ownerLook = v.look; q.model.setDriver?.(shirtOf(v.look)); q.speed = c.speed; counts.toGarage++; c.remove(); cars = cars.filter((o) => o !== v); }
  }

  // ---------------------------------------------------------------- the toy
  function begin(v) {
    const hard = row >= GAS.row, size = hard ? GAS.narrow : GAS.arc, slow = GAS.speed * (GAS.fast - GAS.slow * 0.85);
    v.zone = stretch(Math.max(size, GAS.least * slow), { from: GAS.from, end: GAS.end, late: GAS.grace * slow }, hard); v.by = 'player'; v.tried = true; v.state = 'fill'; v.k = 0; v.t = 0; play = v;
    counts.hand++; takeNozzle(v.s, pl.ch); act(pl, 'nozzle'); ring.open(v.zone, Math.min(3, row)); G.setZone(v.zone.from, v.zone.to); G.setDial(0); events.emit('gas:fill', { by: 'player' });
  }
  /** $ on the counter: in the middle of the green part it is exactly the round number. */
  const money = (v) => (v.round * v.k) / ((v.zone.from + v.zone.to) / 2);
  const show = (v, text) => { count.setText(text ?? '$' + money(v).toFixed(2)); };
  /** Hands off: how = 'hit' | 'early' | 'late' | null (walked off before it had begun). */
  function end(how) {
    const v = play; play = null; act(pl, null); G.setZone(null); shut = 0.9; v.by = null;
    if (how === 'hit') {
      row++; counts.hits++; ring.burst(); const p = v.car.pos, glow = row >= GAS.row; show(v, `$${v.round}.00`); G.setDial((v.zone.from + v.zone.to) / 2); shut = 1.3; ctx.sfxAt('pump-perfect', pl.pos, true, { row });
      if (glow) { if (lit <= 0) ctx.sfxAt('globe-on', G.position.clone().set(-58, 0, -4), true); lit = GAS.globe; G.setGlobe(true); }
      const tip = Math.max(1, Math.round(averagePayout() * (glow ? GAS.tipRow : GAS.tip))), b = M.createCashStack(), from = _v.set(X, 1.2, p.z).clone(); counts.tips += tip; root.add(b); b.position.copy(from); ctx.fx.sparkle(from);
      hop(b, from, (o) => { o.copy(pl.pos); o.y += 1; return o; }, { duration: 0.36, height: 0.7, scaleFrom: 0.8, scaleTo: 0.35, onComplete: () => { detach(b); const q = pl.pos.clone(); q.y += 1.8; addCash(tip, q); ui.floatText(q, '+$' + fmt(tip), 'cash'); } });
      events.emit('gas:exact', { row, tip }); full(v, true); return;
    }
    ring.close(); ctx.sfxAt('pump-stop', pl.pos, true);
    if (how === 'late') { counts.late++; row = 0; show(v); full(v, true); return; }
    if (how) { counts.early++; row = 0; } hang(v.s, v); v.state = 'open'; v.t = how ? GAS.leave - GAS.topUp : 0; v.tried = !!how || v.k > 0.12;
  }
  /** Which car could the player fill where they stand? */
  const within = (v, r) => Math.hypot(pl.pos.x - v.spot.x, pl.pos.z - v.spot.z) < r;
  function hand(dt) {
    handT = play || (pl.onFoot && cars.some((v) => v.state === 'open' && !v.tried && within(v, 1.7))) ? 14 : handT - dt;
    if (play) {
      const v = play, s = v.s; v.t += dt;
      if (!pl.onFoot || !within(v, 2.2)) { end(judge(v.zone, v.k) === 'hit' ? 'hit' : 'early'); return; }
      const moved = pl.speed >= PLAYER.stillSpeed && v.t > 0.1, off = Math.hypot(v.spot.x - pl.pos.x, v.spot.z - pl.pos.z);
      if (moved) { end(judge(v.zone, v.k)); return; }
      pl.face = { x: pl.pos.x + Math.sin(v.yaw), z: pl.pos.z + Math.cos(v.yaw) }; if (off > 0.03) { const q = Math.min(0.45, off * 5) / off; pl.drift = { x: (v.spot.x - pl.pos.x) * q, z: (v.spot.z - pl.pos.z) * q }; }
      if (s.at === 'hand' && off < 0.12) act(pl, 'fuel', { height: v.flap.height });
      if (v.t < 0.34) return;
      v.k = Math.min(1, v.k + dt * GAS.speed * (GAS.fast - GAS.slow * v.k)); G.setDial(v.k); ring.set(v.k, v.zone); show(v); ctx.sfxAt('pump-flow', v.spot, true, { fill: v.k });
      if (passed(v.zone, v.k) && !v.zone.lost) v.zone.lost = true;
      if (v.k >= 1) end('late');
      return;
    }
    const v = pl.onFoot ? cars.find((q) => q.state === 'open' && !q.tried && !q.by && within(q, GAS.reach)) : null;
    stillT = v && pl.speed < PLAYER.stillSpeed ? stillT + dt : 0; if (stillT < GAS.still) { if (!v) fullT = 0; return; }
    if (pl.stack.count) { if ((fullT += dt) > 0.5 && fullT < 9) { fullT = 9; ui.floatText({ x: pl.pos.x, y: 2, z: pl.pos.z }, 'Hands full', 'good'); } return; }
    begin(v);
  }

  // ---------------------------------------------------------------- the attendants
  const here = () => pl.onFoot && Math.hypot(pl.pos.x - MID.x, pl.pos.z - MID.z) < GAS.near;
  function work(a, dt) {
    const v = a.stand?.v || null, there = a.step(dt); a.t -= dt;
    switch (a.state) {
      case 'home': {
        if (there) act(a, 'wait'); if (a.t > 0) break; a.t = 0.25;
        const s = [a.stand0, ...stands, ...cars.map((v) => v.s)].find((q) => q?.v && q.v.state === 'open' && !q.v.by && !staff.some((o) => o !== a && (o.stand === q || (o.stand0 === q && q !== a.stand0 && o.state === 'home'))) && q.v.t > (handT > 0 && here() ? GAS.leave : 0.8)); if (!s) break;
        a.stand = s; s.v.by = 'staff'; act(a, null); if (s.at === 'flap') { a.state = 'toCar'; a.goCar(s.v); } else { a.state = 'toPump'; a.setPath([{ x: SIDE, z: s.pump.z + 0.1 }]); a.idleYaw = -Math.PI / 2; } break;
      }
      case 'toPump': if (!v) { a.home(a.rest); break; } if (there) { takeNozzle(a.stand, a.ch); act(a, 'nozzle'); a.state = 'grab'; a.t = 0.4; } break;
      case 'grab': if (a.t <= 0) { a.state = 'toCar'; a.goCar(v); } break;
      case 'toCar': if (there && Math.abs(angleDiff(a.yaw, v.yaw)) < 0.2) { act(a, null); act(a, 'fuel', { height: v.flap.height }); if (a.stand.at === 'flap') { const z = a.stand.hose.nozzle; a.stand.at = 'hand'; a.ch.sockets.handR.add(z); z.position.set(0, 0, 0); } a.state = 'fuel'; v.state = 'fill'; }
        // (the boss stands in the gap between car and island and waits for the next car: the other way round the pumps then, unless somebody works in there)
        else if ((a.goT += dt) > 2.5 && pl.onFoot && a.pos.z < v.spot.z - 0.3 && a.pos.x < SIDE - 0.3 && a.path.length && Math.hypot(pl.pos.x - a.pos.x, pl.pos.z - a.pos.z) < 1.5 && !staff.some((o) => o !== a && o.pos.x > -56.5 && o.pos.z > 1.5 && o.pos.z < 7)) { a.goT = -20; a.setPath([{ x: -58.0, z: 0.6 }, { x: -58.15, z: 7.4 }, { x: -56.2, z: 7.4 }, { x: SIDE, z: 6.4 }, { x: v.spot.x, z: v.spot.z }]); } break;
      case 'fuel': v.k = Math.min(1, v.k + dt / GAS.fill[level - 1]); ctx.sfxAt('pump-flow', a.pos, false, { fill: v.k }); if (v.k >= 1) { act(a, null); ctx.sfxAt('pump-stop', a.pos); full(v); a.state = 'done'; a.t = 0.7; a.ch.play('nod'); } break;
      case 'done': if (a.t <= 0) { a.home(a.rest); a.t = 0.5; } break;
    }
  }

  // ---------------------------------------------------------------- there or not
  function start() { live = true; comeT = rand(0.5, 2); for (const a of staff) enter(a); for (const r of riders) root.add(r); if (!ctx.near(_v.set(MID.x, 0, MID.z), 3) && !cars.length) { for (const s of stands) { come(s); const v = cars[cars.length - 1]; if (v?.state === 'open' && Math.random() < 0.6) v.k = rand(0.1, 0.6); } } }
  function clear(v) { shop.drop(v); const s = v.s; if (s.v === v) { s.v = null; s.gone = null; } v.flap?.remove(); v.car.remove(); }
  function sleep() {
    live = false; till.flush(); if (play) end(null); for (const v of cars) if (v.state !== 'leave' || shop.away(v)) clear(v); cars = cars.filter((v) => v.state === 'leave' && !v.car.gone); shop.sleep();
    for (const s of stands) drop(s); for (const a of staff) { a.exit(); detach(a.group); a.stand = null; a.state = 'home'; act(a, null); } for (const r of riders) detach(r); ring.close(); count.setVisible(false);
  }
  const bonus = () => { ctx.facilities.garage.mods.spawn.gas = 1 / (1 + BUSINESS.gas.spawnBonusPerLevel * level); };
  plan(); bonus();
  const flapZone = { ...ZONES.spot }, first = () => cars.find((v) => v.state === 'open' && !v.tried && !v.by);
  const guide = createPlaceGuide(ctx, { id: 'gas', mid: MID, busy: () => !!play, steps: [
    { key: 'fill', say: 'Fill it to the round number: walk off while the ring is in the green', done: () => counts.hand > 0, at: () => { const v = !pl.stack.count && first(); return v ? { x: v.spot.x, z: v.spot.z, zone: flapZone, icon: 'pump' } : null; } }] });

  const sys = {
    till, counts, staff, shop, get live() { return live; }, get cars() { return cars; }, get places() { return stands; }, get row() { return row; }, get globe() { return lit > 0; },
    get now() { return play && play.t >= 0.34 ? { k: play.k, from: play.zone.from, to: play.zone.to, lost: play.zone.lost } : null; }, get playing() { return play; },
    get flow() { if (play && play.t >= 0.34) return { pos: play.spot, fill: play.k, mine: true }; const a = staff.find((q) => q.state === 'fuel'); return a ? { pos: a.pos, fill: a.stand.v.k, mine: false } : null; },
    onLevel(l) { level = l; plan(); shop.level(l); bonus(); for (const a of staff) if (live && a.crowd.hits(a.pos.x, a.pos.z)) a.pos.x = SIDE; },
    update(dt, t) {
      const at = (pl.vehicle || pl.car || pl).pos, d = Math.hypot(at.x - MID.x, at.z - MID.z);
      if (!live && d < GAS.live && ctx.traffic) start(); else if (live && d > GAS.live + 4 && !ctx.near(_v.set(MID.x, 0, MID.z), 6) && !cars.some((v) => (v.state !== 'leave' || shop.away(v)) && ctx.near(v.car.pos, 3)) && !shop.seen()) sleep();
      for (const v of cars) {
        v.t += dt; v.flap?.update(dt); if (v.state === 'come') { v.car.hold = shop.holds(v); near(v, dt); }
        if (v.state === 'open' && !v.asked && v.t > 0.55) { v.asked = true; if ((1 - v.k) * GAS.fill[level - 1] > 8 && (!here() || (handT <= 0 && Math.hypot(pl.pos.x - v.car.pos.x, pl.pos.z - v.car.pos.z) > 3))) shop.offer(v); }      // (not when it is nearly full already, not while the boss fills one after the other or stands at this car: one they have filled goes at once)
        if (v.owes && !shop.away(v)) pays(v);
        if (v.state === 'leave' && !v.went && v.t > 0.45 && !shop.away(v)) { v.went = v.car.go(); v.garage = served % GAS.toGarage === 0; v.flap?.remove(); v.flap = null; }
        if (v.garage && v.went) toGarage(v);
      }
      shop.update(dt, live);
      if (live) {
        crowdOf(ctx).player(dt, t);
        const inside = cars.filter((v) => v.state !== 'leave' || v.car.pos.z < 9.5).length; if ((comeT -= dt) <= 0) { comeT = 0.4; const kerb = ctx.rescue?.calls?.some((c) => c.spot?.id === 'h6'); if (inside < stands.length + (here() ? 1 : 0) && !kerb && come()) comeT = rand(1.5, 3); }
        for (const a of staff) work(a, dt); hand(dt);
        for (const s of stands) if (s.hose && s.at !== 'rest') s.hose.set(s.pump.outlet, s.hose.nozzle.hoseEnd, dt); for (const v of cars) if (v.last && v.s.hose && v.s.at !== 'rest') v.s.hose.set(v.s.pump.outlet, v.s.hose.nozzle.hoseEnd, dt);
        if (lit > 0 && (lit -= dt) <= 0) G.setGlobe(false); G.update(dt);
        // the ring and the counter stand over the car that is being filled
        if (shut > 0 && !play) shut -= dt; const on = play || shut > 0; if (play) { ring.group.position.set(X + 0.2, 1.3, play.car.pos.z - 0.2); count.place(X + 0.2, 1.02, play.car.pos.z - 0.2); } count.setVisible(!!on && (!play || play.t >= 0.3)); ring.update(dt, viewSize.w, viewSize.h);
      }
      till.update(dt, live); guide.update(dt);
    },
    dispose() { if (play) end(null); live = false; till.dispose(); guide.dispose(); ring.dispose(); count.remove(); for (const s of stands) drop(s); for (const v of cars) clear(v); shop.dispose(); for (const a of staff) { a.exit(); detach(a.group); } delete ctx.facilities.garage?.mods.spawn.gas; },
  };
  ctx.gas = sys; ctx.guide.toys.push(() => !!play);
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.gas = () => ({ live, row, globe: lit > 0, ...counts, till: till.amount, cars: cars.map((v) => [v.state, v.by, +v.k.toFixed(2), +v.car.pos.x.toFixed(1), +v.car.pos.z.toFixed(1)]), staff: staff.map((a) => a.state), shop: shop.state(), now: sys.now }); });
  return sys;
});
