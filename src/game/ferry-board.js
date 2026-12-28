// Going aboard for good (TOWN.md 4.15). He has the ticket and said "Set sail!": the ferry comes at once, people of his own bring what comes along through the waiting lane onto the deck (a
// finished classic, then his tow truck with the cat on it) and line up along the quay; then the deck is open for him, on foot or at the wheel of his truck. As soon as he is on it the barrier
// closes, the ramp comes up, he may walk about, and with the horn the voyage begins (ferry-voyage.js). Until that moment nothing has happened yet: whoever walks away keeps ticket and truck.
//   createBoarding(ctx, F) -> { stage: 'come' | 'load' | 'open' | 'aboard', update(dt), height(x, z), start(), cancel() }      F: what ferry.js lends (ship, slots, lane, ramp ...)
import * as THREE from 'three';
import * as M from '../models/index.js';
import { CLASSICS, FERRY, LANES, RESCUE, TOWN } from '../config.js';
import { propLevel, state } from '../core/state.js';
import * as engine from '../core/engine.js';
import { ui } from '../ui/index.js';
import { setSail } from './ferry-voyage.js';
import { chainLengths } from './town.js';
import { shirtOf } from './getin.js';
import { angleDiff, clamp, damp, detach, lerpAngle } from './util.js';

const D = M.FERRY_DOCK, H1 = LANES.harbor[1], at = (x, z) => ({ x, z }), DECK = 0.3, TRUCK_AT = [-0.98, DECK, -3.35], CAT_AT = [0.42, DECK, -4.45], SIDE = 2.12;
/** The deck he may walk on, the ramp (world, with the ship at its berth). */
const FLOOR = { minX: 42.55, maxX: 49.45, minZ: D.z - 2.36, maxZ: D.z + 2.36 }, RAMP = { minX: 49.4, maxX: 50.95, minZ: D.z - 1.75, maxZ: D.z + 1.75 };
/** People of his who wave: who they work for (null: always there), look, place. Their places lie along the rail, two on the pier, some on the square. */
const CREW = [['tow', () => M.towDriverLook(), 51.45, 17.5], ['garage', () => M.mechanicLook(0), 52.6, 22.9], ['diner', () => M.waitressLook(0), 54.1, 22.95], ['paint', () => M.painterLook(0), 46.6, 16.35], ['garage', () => M.valetLook(), 44.9, 16.4], ['vip', () => M.hostLook(), 41.3, 16.35],
  ['garage', () => M.mechanicLook(1), 38.6, 16.4], ['diner', () => M.cookLook(), 35.2, 16.4], ['quickfit', () => M.pitCrewLook(0), 33.4, 16.35], ['gas', () => M.attendantLook(), 29.6, 23.9], ['garage', () => M.mechanicLook(2), 28.3, 23.7]];
/** Where the voyage looks later, in narrow strips: [place, look at]. */
const VIEWS = [[42, 24, 58, 8], [38, 27, 46, -6], [37, 32, 35, -10], [38, 36, 22, -12], [40, 40, 8, -14], [43, 43, -6, -12], [47, 48, -24, -8], [52, 52, -46, -8]];
/** What is left of a box when a rectangle is cut out of it. */
function cut(b, r) {
  if (r.maxX <= b.minX || r.minX >= b.maxX || r.maxZ <= b.minZ || r.minZ >= b.maxZ) return [b]; const out = [], x0 = Math.max(b.minX, r.minX), x1 = Math.min(b.maxX, r.maxX);
  if (r.minX > b.minX) out.push({ ...b, maxX: r.minX }); if (r.maxX < b.maxX) out.push({ ...b, minX: r.maxX }); if (r.minZ > b.minZ) out.push({ ...b, minX: x0, maxX: x1, maxZ: r.minZ }); if (r.maxZ < b.maxZ) out.push({ ...b, minX: x0, maxX: x1, minZ: r.maxZ }); return out;
}
/** Somebody of the crew: walks to their place, looks at the ship, waves when it leaves. */
class Friend {
  constructor(look, x, z, from, root) { this.ch = M.createCharacter(look); this.g = this.ch.group; this.way = from ? [[x, from[1]], [x, z]] : []; this.g.position.set(from ? from[0] : x, z > 23.5 ? 0.12 : 0, from ? from[1] : z); this.yaw = Math.PI / 2; this.wait = 0.2 + Math.random() * 1.1; root.add(this.g); }
  update(dt, ship, wave = true) {
    const p = this.g.position, w = this.way[0]; let v = 0, yaw = Math.atan2(ship.x - p.x, ship.z - p.z);
    if (w) { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), s = 2.3 * dt; if (d <= s) { p.x = w[0]; p.z = w[1]; this.way.shift(); } else { p.x += (dx / d) * s; p.z += (dz / d) * s; } yaw = Math.atan2(dx, dz); v = 0.85; }
    else if (wave && (this.wait -= dt) < 0 && !this.on) { this.on = true; this.ch.setWaving(true); }
    this.yaw = lerpAngle(this.yaw, yaw, damp(7, dt)); this.g.rotation.y = this.yaw; this.ch.update(dt, v);
  }
}

export function createBoarding(ctx, F) {
  const pl = ctx.player, folk = [], root = new THREE.Group(), convoy = []; ctx.root.add(root);
  let stage = 'come', t = 0, made = 0, madeT = 1, real = null, was = null, cat = null, solids = null, closed = false, hadT = 0, told = '', body = null, hero = null, views = 0, viewT = 0, late = false, catDown = false, askT = 0, held = false, own1 = null, driven = null, evening = null, called = false, over = false, truckDone = false, truckT = 0, lampsRead = false, shaders = 1, shadeT = 0, dry = 0, sheets = true, fences = chainLengths();
  const say = (text) => { if (text !== told) { told = text; ui.hint?.(text || null); } };

  // ---------------------------------------------------------------- what comes along
  /** The dearest classic in his showroom (the others follow with the next one). */
  function classic() {
    const worth = (k) => CLASSICS.find((q) => q.id === k.id)?.value || 0, c = (state.town.show?.cars || []).slice().sort((a, b) => worth(b) - worth(a))[0]; if (!c) return null;
    try { const m = M.createCar({ type: c.id, color: c.paint?.hex ?? c.hex }); m.setProblems?.([]); return m; } catch { return null; }
  }
  /** His own truck stands somewhere: it is taken from there. Not while somebody drives it. */
  function fetchTruck() {
    const v = ctx.vehicles.get?.('tow'); if (!v || v.mode !== 'parked' || real) return false; const seen = ctx.near(v.pos, 3), bay = v.bay === 'ferry' || v.bay === 'quickfit'; if ((seen && !bay) || (seen && v.bay === 'quickfit' && Math.sin(v.yaw) < 0)) return false;      // (the two places in view of the square; nose to the west at Quick-Fit it would stand in the visitors' way: then it follows with the next one)
    const north = Math.abs(angleDiff(v.yaw, Math.PI)) < 0.6, B = TOWN.parking.find((b) => b.id === v.bay), L = FERRY.lane, half = RESCUE.truck.length / 2, nose = L.nose + half + (convoy[0] ? convoy[0].half * 2 + L.gap : 0), into = [at(L.inn, H1), at(L.inn, L.z), at(nose, L.z)], pts = seen ? null : wayIn(into); if (!seen && !pts) return false;
    was = { x: v.pos.x, z: v.pos.z, yaw: v.yaw, bay: v.bay }; real = v; v.mode = 'away'; v.group.visible = false; v.pos.set(0, 0, -300); v.setPointer?.(false);
    const m = body; m.setDriver?.(shirtOf(M.towDriverLook()));
    if (cat) { cat.group.position.set(0, 0.92, -1.0); m.group.add(cat.group); }
    const legs = !seen ? null : B.id === 'quickfit' ? [{ pts: [at(B.x, B.z), at(52.4, B.z)], back: true }, { pts: [at(52.4, B.z), at(55.6, B.z), at(55.6, H1), ...into], radius: L.radius }] : north ? [{ pts: [at(B.x, B.z), at(B.x, H1), ...into], radius: L.radius }] : [{ pts: [at(B.x, B.z), at(B.x, H1), at(50.4, H1)], back: true, radius: 2.6 }, { pts: [at(50.4, H1), ...into], radius: L.radius }];
    send(m, { width: RESCUE.truck.width, length: RESCUE.truck.length }, pts, legs, 2); return true;
  }
  /** The real truck stands again where it stood. */
  function bringBack() { if (!real) return; real.pos.set(was.x, 0, was.z); real.yaw = was.yaw; real.bay = was.bay; real.mode = 'parked'; real.group.visible = true; real.syncTransform?.(); real = null; }
  /** The way into the waiting lane from where nobody looks, or from the tunnel; null while somebody drives or stands where it would begin (asked twice a second; both cars begin at the same place, so the classic stays in front). */
  function wayIn(into) {
    if (t < askT) return null; askT = t + 0.5; const all = [at(TOWN.edge.westX, H1), ...into], busy = (p) => ctx.traffic.cars.some((c) => !c.gone && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 8) || ctx.allCars.some((c) => Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 8) || ctx.vehicles.list.some((v) => v.group.visible && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 8);
    const w = ctx.traffic.unseen(all) || all; held = busy(w[0]); return held ? null : w;
  }
  /** Into the waiting lane: pts from wayIn(), or legs from the place where it stands. */
  function send(m, dims, pts, legs, slot) {
    const own = { model: m, dims, lamps: null };
    const c = ctx.traffic.drive({ kind: 'delivery', own, speed: 6, legs: legs || [{ pts, radius: FERRY.lane.radius }], onStop: (q, i) => { if (i + 1 < q.legs.length && !q.sailing) { q.go(); return; } if (q.legs.length > 1) { q.legs = [q.legs.at(-1)]; q.leg = 0; } q.waits1 = true; } });
    c.keep = c.polite = true; c.ferry = 'mine'; c.slotFor = slot; c.sailing = !legs || legs.length < 2; convoy.push(c); return c;
  }
  function fetchClassic() {
    if (!F.room()) return true; const L = FERRY.lane; own1 ||= classic(); if (!own1) return true; const d = own1.dims, pts = wayIn([at(L.inn, H1), at(L.inn, L.z), at(L.nose + d.length / 2, L.z)]); if (!pts) return false;
    own1.setDriver?.(shirtOf(M.valetLook())); send(own1, d, pts, null, 0); return true;
  }

  // ---------------------------------------------------------------- the deck as ground
  function openDeck(ramp = true) {
    closeDeck(); solids = { out: [], put: [] }; const O = ctx.obstacles;
    for (const b of O.slice()) { let l = [b]; for (const r of ramp ? [FLOOR, RAMP] : [FLOOR]) l = l.flatMap((q) => cut(q, r)); if (l.length === 1 && l[0] === b) continue; solids.out.push(b); ctx.solids.remove(b); for (const q of l) solids.put.push(ctx.solids.add(q)); }
    for (const c of F.aboard.cars) { const [x, z] = FERRY.slots[c.slot], h = (c.own.dims?.length || 2.8) / 2, w = (c.own.dims?.width || 1.5) / 2; solids.put.push(ctx.solids.add({ minX: x - h, maxX: x + h, minZ: z - w, maxZ: z + w })); }
    solids.put.push(ctx.solids.add({ minX: 48.3, maxX: 49.4, minZ: D.z + 1.95, maxZ: FLOOR.maxZ }));      // (the deckhand and his bollard)
  }
  function closeDeck() { if (!solids) return; for (const b of solids.put) ctx.solids.remove(b); for (const b of solids.out) ctx.solids.add(b); solids = null; }
  const on = (p, x1 = FLOOR.maxX) => p.x > FLOOR.minX - 0.4 && p.x < x1 && p.z > FLOOR.minZ - 0.4 && p.z < FLOOR.maxZ + 0.4;

  ctx.guide?.toys?.push?.(() => !over && stage === 'aboard');
  const B = {
    get stage() { return stage; }, get convoy() { return convoy; }, get aboard() { return stage === 'aboard'; }, folk,
    /** The convoy still has something to bring onto the ship. */ get loading() { const w = pl.vehicle?.id === 'tow'; return convoy.some((c) => !c.landed && !c.gone && (c.rolls || !w || c.pos.x < pl.vehicle.pos.x)); },      // (he sits in his truck in the lane himself: who stands behind him does not hold him up)
    cat: () => cat, evening: () => evening,
    /** Next in the lane that may roll on now, or null. */ next() { if (stage === 'open' || stage === 'aboard') return null; const c = convoy.find((q) => !q.rolls); return c?.waits1 ? c : null; },
    landed(c) { c.landed = true; c.model.setDriver?.(null); },
    update(dt) {
      t += dt; const p = pl.pos, ship = F.ship().group.position;
      // everything new is made one thing a frame, with pauses: his crew, the evening
      if ((madeT -= dt) < 0 && made <= CREW.length + 3) {
        madeT = 0.25; const n = made - 2; if (made === 1) hero = M.createCharacter(M.playerLook({ goldCap: !!state.goldCap })); else if (n === CREW.length) body = M.createTowTruck(Math.max(1, Math.min(2, propLevel('tow')))); else if (n > CREW.length) { if (state.cat?.stage >= 4) { cat = M.createCat(state.cat.coat || 'ginger'); cat.setState('sit', { now: true }); } } else if (made === 0) { evening = M.createEvening(); F.warm(evening.group); } else { const [id, look, x, z] = CREW[made - 2]; if (id === 'garage' || propLevel(id) > 0) { let from = null; const pier = z > 23; if (ctx.near(at(x, z), 1.5)) for (let u = Math.min(x, 47) - 6; u > -30; u -= 3) if (!ctx.near(at(u, 15.75), 1.5)) { from = [u, x > 50 && z > 20 ? 15.75 : 15.75]; break; } void pier; const f = new Friend(look(), x, z, from, root); if (from && x > 50) f.way = z < 20 ? [[50.4, 15.75], [x, z]] : [[52.4, 15.75], [52.4, 19.6], [x, z]]; folk.push(f); } } made++;
      }
      if (!truckDone && (truckT = (truckT + 1) % 4) === 0) truckDone = M.warmTow(Math.max(1, Math.min(2, propLevel('tow'))));      // (the shape of the truck that comes along, in steps)
      if (!lampsRead && made > 1) lampsRead = !!M.townLamps(ctx.root.parent || F.ship().group, 6000);
      if (made > CREW.length + 3 && (shadeT -= dt) < 0) {      // shaders and pictures of what he will see; then the chains round the next town's lot
        shadeT = 0.1; if (dry < VIEWS.length) F.look(...VIEWS[dry++], 300, true); else if (shaders) { try { shaders = engine.warmShaders?.(2) || 0; } catch { shaders = 0; } } else if (sheets) { shadeT = 0.05; try { sheets = !!engine.warmTexture?.(); } catch { sheets = false; } } else if (fences.length) M.createChainBarrier(fences.pop());
      }
      if (made > CREW.length + 3 && !fences.length && views < VIEWS.length * 3 && (viewT -= dt) < 0) { viewT = 0.2; F.look(...VIEWS[Math.floor(views / 3)], [46, 62, 300][views % 3]); views++; }      // (what the voyage will see first is on the graphics card before it sees it)
      for (const f of folk) f.update(dt, ship, false); if (cat?.group.parent) cat.update(dt, 0);
      if (!called && t > 0.4) called = fetchClassic();
      if (!real && !late && !driven && stage !== 'aboard' && pl.vehicle?.id !== 'tow' && made > CREW.length + 3 && called && convoy.length < 2) fetchTruck();
      // somebody stands in its way and does not move for half a minute: then the ship does not wait for it any longer
      for (const c of convoy) if (!c.waits1 && !c.rolls && !c.gone && c.by !== pl) { c.stood = c.speed < 0.05 ? (c.stood || 0) + dt : 0; if (c.stood > 30) { c.release(); if (c.slotFor === 2) { late = true; if (cat) { detach(cat.group); catDown = true; } bringBack(); } } }
      if (cat && !catDown && convoy.some((c) => c.slotFor === 2 && c.landed)) { catDown = true; F.ship().deck.attach(cat.group); cat.jump(new THREE.Vector3(...CAT_AT), { yaw: Math.PI }); }
      const ready = !(held && t < 50) && F.phase() === 'quay' && F.step() === 'on' && F.ramp() === 1 && !F.moving.length && !B.loading && F.quiet();
      if (stage === 'come' && F.phase() === 'quay') stage = 'load';
      if (stage === 'load' && ready) { stage = 'open'; openDeck(); }
      if (stage === 'open' && !ready && !on(p, RAMP.maxX)) { stage = 'load'; closeDeck(); }
      const w = pl.vehicle?.id === 'tow' ? pl.vehicle : null;
      say(stage === 'aboard' ? null : stage === 'open' ? (w ? 'Drive aboard' : 'Go aboard') : w ? 'The ferry is coming: drive aboard' : 'The ferry is coming for you');
      const g = ctx.guide; if (stage === 'open' && !w) g?.show?.('sail', { pos: at(50.4, D.z - 0.3), icon: 'ferry', zone: { w: 1.7, d: 2.6, r: 0.3 }, rank: g.RANK?.bay, key: 'sail' }); else if (stage === 'aboard') g?.show?.('sail', { pos: at(p.x, p.z), icon: 'ferry', zone: { w: 1, d: 1, r: 0.3 }, rank: g.RANK?.bay, key: 'sail' }); else g?.hide?.('sail', true);      // (aboard: nothing to say, and no way from the ship to anywhere is looked for)
      // he is on it
      if (stage === 'open') {
        if (w && on(w.pos, 48.2) && Math.abs(w.speed) < 0.8) hadT += dt; else if (pl.onFoot && on(p, 48.95)) hadT += dt; else hadT = 0;
        if (hadT > 0.3) { stage = 'aboard'; openDeck(false); if (w) parkOnDeck(w); }
      }
      if (driven && !driven.out) { const v = driven.v; driven.t += dt; const k = clamp(driven.t / 0.7, 0, 1), e = k * k * (3 - 2 * k), [x, z] = FERRY.slots[2]; v.pos.x = driven.x + (x - driven.x) * e; v.pos.z = driven.z + (z - driven.z) * e; v.yaw = driven.yaw + angleDiff(driven.yaw, driven.to) * e; if (k >= 1) { driven.out = true; pl.exitVehicle(); } }
    },
    /** How high he, or his truck, stands: after the world has moved them. */
    lift() {
      const v = pl.vehicle?.id === 'tow' ? pl.vehicle : driven?.v; if (v && v.pos.x < RAMP.maxX + 2 && v.pos.x > 40 && v.pos.z > 18 && v.pos.z < 22.8) F.ride({ pos: v.pos, yaw: v.yaw, axle: 1.1, group: v.group }); else if (v) v.group.rotation.x = 0;
      if (solids && pl.mode === 'foot') pl.group.position.y = on(pl.pos, RAMP.maxX) ? F.height(pl.pos.x, pl.pos.z) : 0;
    },
    /** The horn has gone: everything that is on the deck belongs to the voyage from now on. */
    start() {
      ctx.guide?.hide?.('sail', true); say(null); closeDeck(); over = true; const S = F.ship(), q = new THREE.Vector3().copy(pl.pos); hero ||= M.createCharacter(M.playerLook({ goldCap: !!state.goldCap })); S.group.updateMatrixWorld(true); S.deck.worldToLocal(q); hero.group.position.set(clamp(q.x, -SIDE, SIDE), DECK, clamp(q.z, -5, 1.2)); hero.group.rotation.y = pl.group.rotation.y - S.group.rotation.y; S.deck.add(hero.group);
      let truck = F.aboard.cars.find((c) => c.slot === 2)?.own.model || null; if (!truck && driven) { truck = M.createTowTruck(Math.max(1, Math.min(2, propLevel('tow')))); driven.v.group.visible = false; truck.group.position.set(...TRUCK_AT); truck.group.rotation.set(0, 0, 0); S.deck.add(truck.group); }
      if (!cat && state.cat?.stage >= 4) cat = M.createCat(state.cat.coat || 'ginger'); if (cat && !cat.group.parent) { cat.group.position.set(...CAT_AT); cat.group.rotation.y = Math.PI; cat.setState('sit', { now: true }); S.deck.add(cat.group); }
      return setSail(ctx, { ship: S, wake: F.wake(), truck, classic: F.aboard.cars.find((c) => c.slot === 0 && c.mine)?.own.model || null, cat, folk, hand: F.hand(), sky: evening, hero: { who: hero, yaw: hero.group.rotation.y } });
    },
    /** He has walked away, or the ferry sleeps: as if nothing had been said. */
    cancel() {
      if (over) return; over = true; say(null); closeDeck(); ctx.guide?.hide?.('sail', true); for (const c of convoy) if (!c.gone) { c.release(); } convoy.length = 0; if (cat) cat.dispose?.(); detach(root); evening?.dispose(); bringBack();
    },
  };
  function parkOnDeck(v) { const to = Math.abs(angleDiff(v.yaw, -Math.PI / 2)) < Math.PI / 2 ? -Math.PI / 2 : Math.PI / 2; pl.drive.dSpeed = 0; v.speed = 0; v.mode = 'aboard'; ctx.cam?.lead(0, 0, 1); driven = { v, x: v.pos.x, z: v.pos.z, yaw: v.yaw, to, t: 0, out: false }; }
  return B;
}
