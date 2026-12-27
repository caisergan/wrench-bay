// The market at Pump & Go (TOWN.md 4.12): who buys something there. Only to look at: the money is the till's (business.js), a buyer just pays some of it in.
//   A driver   while an attendant fills the car: out of the door, behind the last car over to the hatch, a bag, back again, in, and only then the car goes.
//   A shopper  (level 5) somebody who strolls by on the pavement: looks at the fruit, takes one, puts it on the hatch, pays, walks home with a bag.
// Both stand in the same line at the hatch. Everybody is a Passer (crowd.js): nobody walks through anybody; drivers are seen by the cars as well (ctx.movers).
//   const shop = createGasShop(ctx, { till, cars() -> gas.js' list })
//   shop.offer(v)   the car has stopped: does its driver get out?      shop.away(v)   they are not back yet: the car waits      shop.drop(v)   the car is taken away
//   shop.level(l)  shop.update(dt, live, watched)  shop.sleep()  shop.dispose()  shop.seen() -> somebody is in the picture  shop.people, shop.counts
import * as THREE from 'three';
import * as M from '../models/index.js';
import { toolMesh } from '../models/people/tools.js';
import { GAS, PEDESTRIANS } from '../config.js';
import { Passer, crowdOf } from './crowd.js';
import { DOOR, getIn, getOut, shirtOf } from './getin.js';
import { hop } from './tween.js';
import { act } from './moods.js';
import { angleDiff, detach, rand } from './util.js';

const S = GAS.shop, X = GAS.lane, _v = new THREE.Vector3();
/** At the wheel, now on foot. */
class Driver extends Passer { constructor(ctx, v) { super(ctx, M.createCharacter(v.look), S.pace); this.v = v; this.state = 'out'; this.t = 0; this.hose = [0, 0]; this.mover = { pos: this.pos, radius: 0.34, ped: true, hidden: false, owner: this }; }
  among(x, z) { return x > -56.5 && x < X && z > this.hose[0] && z < this.hose[1]; }
  /** Bending round somebody: not into a car, and not in between car and pump, where the hose is. */
  cost(vx, vz, others) {
    let c = super.cost(vx, vz, others); const v = Math.hypot(vx, vz); if (v < 0.05) return c; const x = this.pos.x + (vx / v) * 0.35, z = this.pos.z + (vz / v) * 0.35; if (this.among(x, z) && !this.among(this.pos.x, this.pos.z)) c += 4;
    for (const o of this.ctx.traffic.cars) if (Math.abs(o.pos.x - x) < 3 && Math.abs(o.pos.z - z) < 3) { const a = Math.sin(o.yaw), k = Math.cos(o.yaw), dx = x - o.pos.x, dz = z - o.pos.z; if (Math.abs(dx * k - dz * a) < o.width / 2 + 0.2 && Math.abs(dx * a + dz * k) < o.half + 0.2) c += 3; }
    return c;
  }
}

export function createGasShop(ctx, { till, cars }) {
  const root = ctx.root, crowd = crowdOf(ctx), drivers = [], shoppers = [], line = [], bags = [], counts = { drivers: 0, shoppers: 0, bags: 0, round: 0 };
  let at = null, lvl = 1, live = false, nextT = rand(...S.first), n = 0;
  const bag = toolMesh('bag'); bag.rotation.x = -Math.PI / 2;

  // ---------------------------------------------------------------- walking: a driver is ours, a shopper is one of the town's strollers
  const go = (p, pts, yaw = null) => { if (p.follow) { p.follow(pts, null, yaw); if (p.bag) act(p, 'bag'); } else { p.setPath(pts.map((q) => ({ x: q.x, z: q.z }))); p.idleYaw = yaw; } };
  const there = (p) => !p.path.length && !p.away && !p.back, faces = (p, yaw) => Math.abs(angleDiff(p.yaw, yaw)) < 0.25 || !ctx.near(p.pos, 2);      // (whoever nobody sees only slides along)

  // ---------------------------------------------------------------- the hatch: one after the other
  function place() { line.forEach((p, i) => { if (p.slot === i) return; const q = at.line[Math.min(i, at.line.length - 1)], b = at.line[Math.max(0, i - 1)], pts = p.slot === undefined ? p.via || [] : []; p.slot = i; p.sell = 0; p.st = 0; go(p, [...pts, q], i ? Math.atan2(b.x - q.x, b.z - q.z) : Math.PI); }); }
  function join(p, via = []) { p.via = via; p.slot = undefined; if (!p.follow) p.state = 'line'; line.push(p); place(); }
  function leaveLine(p) { const i = line.indexOf(p); if (i < 0) return; line.splice(i, 1); p.asideT = p.pressT = 0; if (!i) detach(bag); p.slot = undefined; place(); }
  const onShelf = (x, y) => new THREE.Vector3(at.hatch.x + x, at.hatch.y + y, at.hatch.z + 0.24);
  /** From the hand onto the shelf. */
  function lay(p, m, to, scale = 1) { p.ch.sockets.handR.getWorldPosition(_v); detach(m); root.add(m); m.position.copy(_v); m.visible = true; hop(m, _v.clone(), to, { duration: 0.16, height: 0.06, scaleFrom: scale, scaleTo: scale }); }
  /** The boss presses against somebody in the line, with the wall or a crate behind them: a few steps aside, and back when he has moved on. */
  function shoved(dt) {
    const b = ctx.player; if (!b.onFoot) return; for (const p of line) {
      if (p.asideT > 0) { if ((p.asideT -= dt) <= 0) { p.slot = -1; place(); } continue; }
      p.pressT = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 0.4 ? (p.pressT || 0) + dt : 0; if (p.pressT < 0.3) continue;
      p.pressT = 0; p.asideT = 1.4; const q = [{ x: at.hatch.x + 1.3, z: at.hatch.z + 1.5 }, { x: at.hatch.x - 0.9, z: at.hatch.z + 1.9 }].sort((u, v) => Math.hypot(v.x - b.pos.x, v.z - b.pos.z) - Math.hypot(u.x - b.pos.x, u.z - b.pos.z))[0]; go(p, [q], Math.PI);
    }
  }
  function serve(dt) {
    const p = line[0]; if (!p || p.asideT > 0 || !there(p) || !faces(p, Math.PI)) return; const t = (p.st += dt), step = (k) => { p.sell = k; p.st = 0; };
    switch (p.sell) {
      case 0: if (t < 0.25) break; if (!p.fruit) { p.ch.play('nod'); step(2); break; } p.ch.play('handOver', { height: at.hatch.y }); step(1); break;
      case 1: if (t > 0.28 && p.fruit) { lay(p, p.fruit, onShelf(-0.2, 0.09)); p.laid = p.fruit; p.fruit = null; } if (t > 0.75) step(2); break;
      case 2: if (t < 0.35) break; p.ch.play('handOver', { height: at.hatch.y }); step(3); break;
      // the money is on the shelf: what the place has earned since the last one goes onto the heap
      case 3: if (t < 0.28) break; { const c = M.createCashStack(); c.scale.setScalar(0.45); lay(p, c, onShelf(0.22, 0.02), 0.45); const back = onShelf(0.22, 0.02); back.z = at.hatch.z - 0.3; hop(c, onShelf(0.22, 0.02), back, { delay: 0.5, duration: 0.3, height: 0, scaleFrom: 0.45, scaleTo: 0.45, onComplete: () => detach(c) }); till.pay(onShelf(0, 0.3)); } step(4); break;
      case 4: if (p.laid && t > 0.45) { const f = p.laid, a = f.position.clone(), b = a.clone(); b.z = at.hatch.z - 0.3; p.laid = null; hop(f, a, b, { duration: 0.3, height: 0, onComplete: () => detach(f) }); } if (t < 1.05) break;
        { const b = onShelf(0, 0.15), a = b.clone(); a.z = at.hatch.z - 0.25; root.add(bag); bag.position.copy(a); bag.scale.setScalar(1); hop(bag, a, b, { duration: 0.35, height: 0 }); ctx.sfxAt('lunch-open', b); } step(5); break;
      case 5: if (t < 0.5) break; p.ch.play('pick', { height: at.hatch.y + 0.12 }); step(6); break;
      case 6: if (t > 0.25 && !p.bag) { detach(bag); p.bag = true; act(p, 'bag'); counts.bags++; } if (t < 0.62) break; leaveLine(p); p.bought(); break;
    }
  }

  // ---------------------------------------------------------------- drivers
  const EAST = X + 1.38, WEST = X - 1.35, usual = () => Math.min(...GAS.places[lvl - 1]) - 1.95;
  /** Behind the last car at the pumps: z of its tail. */
  const tail = () => { let z = usual() + 0.5; for (const { car: c } of cars()) if (c.pos.z > 0.3 && c.pos.z < 7) z = Math.min(z, c.pos.z - c.half); return z; };
  const BEND = -5.8, noseOf = (c) => c.pos.z + c.half * Math.cos(c.yaw) + (c.width / 2) * Math.abs(Math.sin(c.yaw));
  /** z of the tail of the last one before this car, once they all stand (those on their way in counted where they will stop). 99 = nobody. */
  function ahead(v) {
    let z = 99; const l = cars().filter((q) => q !== v && q.car.pos.z < 7.5 && (q.state !== 'come' || (q.car.pos.x < v.car.pos.x - 0.5 && (v.car.pos.x > -49.2 || q.car.pos.z > v.car.pos.z)))).sort((a, b) => b.car.pos.z - a.car.pos.z);
    for (const { state, s, car: c } of l) z = (state === 'come' ? Math.min(s.z, z - 0.75 - c.half) : c.pos.z) - c.half; return z;
  }
  /** Where a car waits that has no place at the pumps yet: a step back from the last one, so people walk through between the two; and with a tail too long for that (it would stand
   *  across the pavement) still on the avenue, before the bend. */
  function holds(v) {
    const c = v.car, z = c.pos.z > 0.3 ? 99 : ahead(v), brake = (c.speed * c.speed) / 6 + 0.05; v.out = false; if (v.state !== 'come' || Math.min(v.s.z, z - 0.75 - c.half) - c.half > usual() + 0.2) return false;
    if (c.pos.x > -49.2) { const left = BEND - c.pos.z; v.out = left > -0.4 && z - 0.92 < (c.half - 1.4) * 0.9; return v.out && left < brake; }
    const left = z - 0.92 - noseOf(c); v.out = left > -0.6; return v.out && left < brake;
  }
  /** Where the lane can be crossed right now: behind the last car or any other, before the next one, and nobody about to come through. null = wait (t: for so long already). */
  function gap(t = 0) {
    const z0 = Math.min(usual(), tail() - 0.5), list = []; for (let i = 0; i < 15; i++) list.push(z0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.12); for (const { car: c } of cars()) list.push(c.pos.z - c.half - 0.38);
    return list.find((z) => z > -0.8 && z < (lvl < 3 ? 2.6 : 1.4) && open(z, t > 2 ? 0.15 : 0.24) && !boss(z)) ?? null;
  }
  /** The boss stands right there. */
  const boss = (z) => { const p = ctx.player; return p.onFoot && p.speed < 0.5 && Math.abs(p.pos.z - z) < 0.6 && p.pos.x > WEST - 0.3 && p.pos.x < EAST + 0.3; };
  /** The other way, when the lane stays shut: before the first car, round the pumps' far side to the hatch. */
  const round = () => { const z = Math.max(...GAS.places[lvl - 1]) + 2.1; return [{ x: EAST, z }, { x: X - 1.85, z }, { x: -58.15, z: Math.min(z, 7.35) }, { x: -58.0, z: 0.6 }]; };
  const open = (z, air) => cars().every((v) => clear(v.car, z, v.state === 'come' && !v.out, air));      // (out: it has no place yet and stops before the way across)
  function clear(c, z, comes, air) {
    if (c.gone || c.pos.z > z + 5 || c.pos.z < z - 9 || c.pos.x < X - 3) return true; const a = Math.sin(c.yaw), k = Math.cos(c.yaw);
    for (let x = WEST + 0.1; x < EAST; x += 0.3) { const dx = x - c.pos.x, dz = z - c.pos.z; if (Math.abs(dx * k - dz * a) < c.width / 2 + air && Math.abs(dx * a + dz * k) < c.half + air) return false; }
    const v = c.hold || c.blockT > 1 ? c.speed : Math.max(c.speed, 1.6);      // (one that stands and is free to go sets off any moment)
    return !(comes && v > 0.3 && c.pos.z - c.half < z && Math.hypot(X - c.pos.x, z - c.pos.z) - c.half < 0.4 + v * 2.2);
  }
  function offer(v) {
    if (v.trip || !live || drivers.length >= S.out || line.length || Math.random() > S.chance) return false;
    const d = v.trip = new Driver(ctx, v); drivers.push(d); root.add(d.group); d.enter(); ctx.movers.push(d.mover); counts.drivers++; d.bought = () => { d.state = 'west'; d.t = 0; send(d); };
    getOut(d, v.car.model, { side: 'L', time: DOOR.customer, onDone: () => { if (d.state !== 'out') return; d.state = 'east'; d.t = 0; send(d); } });
    return true;
  }
  /** On the way of the state they are in (again after the place has been rebuilt). */
  function send(d) {
    const z = d.z, side = usual() + 0.75, door = { x: EAST - 0.05, z: d.v.car.pos.z - 0.5 };
    if (d.state === 'east') go(d, [door, { x: EAST, z: side }], -Math.PI / 2); else if (d.round) go(d, d.state === 'over' ? round() : round().reverse(), d.state === 'over' ? Math.PI : 0); else if (d.state === 'over') go(d, [{ x: X + 1.25, z }, { x: WEST, z }], -Math.PI / 2);
    else if (d.state === 'west') go(d, [{ x: WEST - 0.1, z: Math.min(usual(), tail() - 0.4) }], Math.PI / 2); else if (d.state === 'back') go(d, [{ x: WEST, z }, { x: X + 1.25, z }], Math.PI / 2); else if (d.state === 'home') go(d, [{ x: EAST, z: Math.min(z + 0.5, door.z) }, door], 0);
  }
  function walkDriver(d, dt) {
    if (d.state === 'out' || d.state === 'in') { d.ch.update(dt, 0); if (d.bag && (d.t += dt) > 0.2) throwIn(d); return; }
    const v = d.v, idle = d.step(dt); d.t += dt; d.hose[0] = tail() + 0.1; d.hose[1] = Math.max(...GAS.places[lvl - 1]) + 1.5; d.hurry = v.k >= 1 || v.by === 'player' ? S.hurry : 1;
    if ((d.state === 'east' || d.state === 'west') && idle) { d.lookT = (d.lookT || 0) + dt; const z = d.lookT > 0.2 ? gap(d.lookT) : null; if (z !== null || d.lookT > 4) { if ((d.round = z === null)) counts.round++; d.z = z ?? usual(); d.lookT = 0; d.state = d.state === 'east' ? 'over' : 'back'; d.t = 0; send(d); } }
    else if ((d.state === 'over' || d.state === 'back') && idle) { d.t = 0; const r = d.round; d.round = false; if (d.state === 'over') join(d); else { d.state = 'home'; if (r) go(d, [{ x: EAST - 0.05, z: d.v.car.pos.z - 0.5 }], 0); else send(d); } }
    // (stuck half-way across: the boss stands there. Back, and round the other way)
    else if ((d.state === 'over' || d.state === 'back') && !d.round && d.t > 4.5) { d.round = true; d.t = 0; counts.round++; const back = d.state === 'over' ? EAST : WEST; send(d); d.path.unshift({ x: back, z: d.pos.z }); }
    // (a car came after all, before they were on the lane: they look again)
    else if ((d.state === 'over' || d.state === 'back') && !d.round && (d.pos.x - X) * (d.state === 'over' ? 1 : -1) > 0.95 && (!open(d.z, 0.15) || boss(d.z))) { d.state = d.state === 'over' ? 'east' : 'west'; go(d, [], d.idleYaw); }
    else if (d.state === 'home' && idle) {
      d.state = 'in'; d.t = 0;
      getIn(d, v.car.model, { side: 'L', time: 0.55, driver: shirtOf(v.look), onDone: () => { if (d.state === 'in') release(d); } });
    }
  }
  /** The bag goes in first, onto the other seat. */
  function throwIn(d) {
    const b = toolMesh('bag'), m = d.v.car.model; d.bag = false; act(d, null); d.ch.sockets.handR.getWorldPosition(_v); root.add(b); b.rotation.x = -Math.PI / 2; b.position.copy(_v);
    hop(b, _v.clone(), (o) => { if (m.seatSpot) m.seatSpot(o); else o.copy(d.v.car.pos); o.x -= 0.25; return o; }, { duration: 0.3, height: 0.1, scaleFrom: 1, scaleTo: 0.6, onComplete: () => detach(b) });
  }
  function release(d) { const i = drivers.indexOf(d), m = ctx.movers.indexOf(d.mover); if (i >= 0) drivers.splice(i, 1); if (m >= 0) ctx.movers.splice(m, 1); d.state = 'gone'; leaveLine(d); d.exit(); detach(d.group); if (d.v.trip === d) d.v.trip = null; }

  // ---------------------------------------------------------------- shoppers (level 5)
  const lane = PEDESTRIANS.lines.map((l) => (u) => (l[0] === 'x' ? { x: l[2] + (l[3] - l[2]) * u, z: l[1] } : { x: l[1], z: l[2] + (l[3] - l[2]) * u }));
  /** Somebody who strolls by anyway; else one more, from where nobody looks. */
  function call() {
    const wk = ctx.walkers; if (!wk) return; let w = wk.nearest(GAS.mid, S.far, (o) => (o.state === 'walk' || o.state === 'stay') && !o.sitting && !o.bag && !o.cone && !o.called && !o.spot?.bus && !shoppers.some((q) => q.w === o));
    for (let i = 0; !w && i < 12; i++) { const q = lane[Math.floor(Math.random() * lane.length)](Math.random()); if (Math.hypot(q.x - GAS.mid.x, q.z - GAS.mid.z) > S.far || ctx.near(q, 4) || !crowd.free(q.x, q.z)) continue; w = wk.person(q); if (!w) return; w.free(); }
    if (!w) return; const goal = { ...S.gate, yaw: Math.PI }; if (!w.goTo(goal)) return; shoppers.push({ w, goal, step: 'come', t: 0, looks: Math.random() < 0.5 ? 2 : 1, i: -1 });
  }
  function shopper(q, dt) {
    const w = q.w; q.t += dt; if (w.state === 'off') { lose(q); return; }
    // (a way out of a jam may lead through between pumps and cars: not there, they wait instead)
    if (q.way && (w.path.some(alley) || alley(w.pos))) { let i = 0; q.way.forEach((p, k) => { if (Math.hypot(p.x - w.pos.x, p.z - w.pos.z) < Math.hypot(q.way[i].x - w.pos.x, q.way[i].z - w.pos.z)) i = k; }); go(w, q.way.slice(i), w.idleYaw); }
    switch (q.step) {
      case 'come': if (w.spot !== q.goal) { lose(q); break; } if (w.state !== 'stay') break; w.cost = (vx, vz, l) => { const v = Math.hypot(vx, vz) || 1; return Passer.prototype.cost.call(w, vx, vz, l) + (alley({ x: w.pos.x + (vx / v) * 0.4, z: w.pos.z + (vz / v) * 0.4 }) ? 4 : 0); }; q.step = 'crate'; toCrate(q, S.inn); break;      // (somebody else has called them, or they gave up at the kerb)
      case 'crate': if (!there(w) || !faces(w, Math.PI)) { q.t = 0; break; } if (!q.closer) { q.closer = true; w.ch.play('lookCloser', { height: 0.5 }); } if (q.t < 2.3) break; q.looks--; q.t = 0; if (q.looks > 0) { toCrate(q, []); break; } q.step = 'take'; w.ch.play('pick', { height: 0.62 }); break;
      case 'take': if (q.t > 0.25 && !w.fruit && !q.took) { q.took = true; w.fruit = M.createFruit(q.i); w.ch.sockets.handR.add(w.fruit); w.fruit.position.set(0.03, -0.05, 0.02); } if (q.t < 0.8) break; q.step = 'line'; q.way = null; w.bought = () => { q.step = 'home'; go(w, (q.way = S.off), 0); }; join(w); break;
      case 'home': if (!there(w)) break; delete w.cost; bags.push(w); w.stops = 1; w.state = 'walk'; w.wander(); counts.shoppers++; shoppers.splice(shoppers.indexOf(q), 1); break;
    }
  }
  const alley = (p) => p.x > -56.6 && p.x < X && p.z > 1 && p.z < 6.95;
  function toCrate(q, via) { const free = at.crates.map((c, i) => i).filter((i) => i !== q.i && !shoppers.some((o) => o !== q && o.i === i)); q.i = free.length ? free[Math.floor(Math.random() * free.length)] : q.i < 0 ? 0 : q.i; q.closer = false; q.t = 0; go(q.w, (q.way = [...via, at.crates[q.i]]), Math.PI); }
  function lose(q) { const i = shoppers.indexOf(q); if (i >= 0) shoppers.splice(i, 1); const w = q.w; delete w.cost; leaveLine(w); if (w.fruit) { detach(w.fruit); w.fruit = null; } if (w.laid) { detach(w.laid); w.laid = null; } }
  /** They carry it home: whatever else they do on the way, the bag stays in the hand. */
  function carry() { for (let i = bags.length - 1; i >= 0; i--) { const w = bags[i]; if (w.state === 'off') { w.bag = false; bags.splice(i, 1); } else { w.actT = 9; if (w.actName !== 'bag' && !(w.waving > 0)) act(w, 'bag'); } } }

  const sys = {
    counts, drivers, shoppers, line, get people() { return [...drivers, ...shoppers.map((q) => q.w)]; }, offer, holds, away: (v) => !!v.trip,
    drop(v) { if (v.trip) release(v.trip); },
    seen: () => sys.people.some((p) => p.state !== 'walk' && p.state !== 'stay' && ctx.near(p.pos, 2)),
    level(l) {
      lvl = l; at = M.gasShop(l); const list = drivers.filter((d) => d.state !== 'out' && d.state !== 'in');
      for (const p of [...list, ...shoppers.map((q) => q.w)]) if (p.pos.z < at.hatch.z + 0.7 && p.pos.x < at.hatch.x + 2 && crowd.hits(p.pos.x, p.pos.z)) p.pos.z = at.line[0].z;      // (the new front stands further out)
      for (const d of list) if (d.state !== 'line') send(d); line.forEach((p) => { p.slot = -1; }); place();
    },
    update(dt, on) {
      live = on; carry(); for (const d of drivers.slice()) walkDriver(d, dt); for (const q of shoppers.slice()) shopper(q, dt); shoved(dt); serve(dt);
      if (live && lvl >= 5 && (nextT -= dt) <= 0) { nextT = rand(...S.every); if (shoppers.length < S.shoppers && line.length < 3) call(); }
    },
    sleep() { live = false; for (const d of drivers.slice()) release(d); for (const q of shoppers.slice()) { const w = q.w, busy = w.state === 'script'; lose(q); if (busy) { if (ctx.near(w.pos, 1)) w.free(); else ctx.walkers.gone(w); } } line.length = 0; },
    dispose() { for (const d of drivers.slice()) release(d); for (const q of shoppers.slice()) lose(q); line.length = bags.length = 0; detach(bag); },
    state: () => ({ ...counts, out: drivers.map((d) => [d.state, +d.pos.x.toFixed(1), +d.pos.z.toFixed(1)]), shoppers: shoppers.map((q) => [q.step, +q.w.pos.x.toFixed(1), +q.w.pos.z.toFixed(1)]), line: line.length }),
  };
  return sys;
}
