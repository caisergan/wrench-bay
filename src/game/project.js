// The project car (TOWN.md 4.11): one classic you find in the salvage yard, tow home, repair, drive, paint, polish and sell or keep.
// This file is its way: the record in the save, who has the model in his hands at each step, and the one sign that shows what comes next.
//   state.town.project = { uid, id (CLASSICS), hex (its old colour), at, lift?, jobs: [{ t, s }], runs, paint: { key, hex } | null, cans,
//                          gloss: [front, left, back, right] | null, done }
//   at: 'kerb'  in front of the yard, waits for the tow truck (also while it rolls out of the yard or hangs on the hook)
//       'lot'   a wreck on the marked place of the lot (also while it is pushed)     'lift' / 'booth'  in a bay (rec.lift = its index)
//       'car'   it runs: a player vehicle (vehicles.js), it stands where state.town.vehicles['classic<uid>'] says
// Every change of `at` is saved, so a reload finds it at the last of these places. No step has a clock.
// Hands: haul (rescue.js, the hook) -> car (ProjectCar: pushed, on a lift, in a booth) -> v (PlayerVehicle). The model is always the same.
// next() may add for the guide: icon, zone (ZONES), ring, up, to, quiet.
// ctx.project: rec, take(offer) (yard.js), can (a new one may be bought), next() -> { text, at }, holdBay(fac), wantsBay(bay), wantsTruck(), state().
import * as THREE from 'three';
import * as M from '../models/index.js';
import { PROJECT, CLASSICS, RESCUE, PLAYER, LAYOUT, TOWN } from '../config.js';
import { state, save, propLevel, placeWorks, isUnlocked } from '../core/state.js';
import { events } from '../core/events.js';
import { camera } from '../core/engine.js';
import { input } from '../core/input.js';
import { ui } from '../ui/index.js';
import { createProjectPlace } from '../models/special/yard.js';
import { createSmoke } from '../models/special/smoke.js';
import { registerSystem } from './registry.js';
import { ProjectSteps } from './project-steps.js';
import { projectCarClass, gateWay, cruiseStep, pushPose } from './project-car.js';
import { trackStep } from './roads.js';
import { hitchLocal } from './towing.js';
import { TOW_BOOM } from './rescue-scene.js';
import { tween } from './tween.js';
import { damp, detach } from './util.js';
import { gapTo } from './room.js';
import { ZONES, entryOf } from './guide-steps.js';

const _v = new THREE.Vector3();
const INNER = TOWN.roads.harbor.lanes[0], OUTER = TOWN.roads.main.lanes[1];
const LOT = PROJECT.lot, KERB = PROJECT.kerb, IN = LAYOUT.carEntry[1].x;       // IN: the driveway from Harbor Street
export const classicOf = (id) => CLASSICS.find((c) => c.id === id);
/** What the classic looks like at this point of its way. */
export const stageOf = (r) => (r.done ? (r.paint ? 3 : 1) : r.paint ? 2 : r.runs ? 1 : 0);
export function classicModel(r) {
  const model = M.createCar({ type: r.id, color: r.paint?.hex ?? r.hex });
  model.setRestore(stageOf(r));
  if (r.gloss || r.done) model.setGloss(r.done ? [1, 1, 1, 1] : r.gloss);
  model.update(0, 0);
  return model;
}
/** The parts it needs: only kinds the garage has a shelf for. */
function mechJobs() {
  const has = (t) => t === 'tire' || isUnlocked('station_' + t), ok = PROJECT.mechJobs.filter(has);
  return PROJECT.mechJobs.map((t) => (has(t) ? t : ok[0] || 'tire'));
}

registerSystem('project', (ctx) => createProject(ctx));

function createProject(ctx) {
  const T = () => state.town, garage = ctx.facilities.garage;
  const Car = projectCarClass(garage.classes.Car);
  let model = null, haul = null, car = null, v = null, roll = null, start = null, truck = null, wait = 0, dirty = false, saveT = 0, uiT = 0, t = 0, glow = 0;
  let mine = null;                           // the record `model` belongs to
  let ptr = null, chipKey = '', place = null, pushing = false, look = null;
  const at = new THREE.Vector3();

  const sys = {
    get rec() { return T().project; },
    get model() { return model; }, get car() { return car; }, get v() { return v; }, get haul() { return haul; },
    /** May a new wreck be bought? One project at a time; a finished car has to be sold or stand in the showroom first. */
    get can() { return !T().project; },
    stick: () => input.vector,
    ctx, save: keep,

    /** Bought at the yard: offer = { id, hex, model, x, z } (yard.js, the tarp is off). The yard man rolls it to the gate. */
    take({ id, hex, model: m, x, z }) {
      const Y = T().yard ||= { stands: [], t: 0 };
      Y.uid = (Y.uid | 0) + 1;
      T().project = { uid: Y.uid, id, hex, at: 'kerb', jobs: mechJobs().map((k) => ({ t: k, s: 0 })), runs: false, paint: null, cans: 0, gloss: null, done: false };
      model = m; mine = T().project;
      keep();
      const body = { pos: m.group.position, yaw: m.group.rotation.y, speed: 0, wheelSpeed: 0 };
      const man = ctx.yard?.man || null;
      roll = { body, wait: 0.2, man, step: trackStep(gateWay({ x, z }), { dir: -1, axle: 0, vmax: KERB.speed, accel: 1.1, blocked: someone }) };
      roll.cap = { ax: x, az: z, bx: x, bz: z, r: m.dims.width / 2, owner: roll };
      rollCap();
      if (man) man.busy = true;
      return T().project;
    },
    /** A lift has to stay free: the player stands at the wreck and wants to push it (the valet leaves one),
     *  or a booth while the player drives it over for its colour. */
    holdBay: (fac) => (fac === garage ? !!car && !car.lift && car.mode === 'parked' && !!car.beside : steps.holdBooth(fac)),
/** A wreck stands on the lot and waits to be pushed. */
    pushing: () => !!car && car.mode === 'parked' && !car.lift && !!car.pushStart,
    wantsBay: (bay) => steps.wantsBay(bay),
    /** The tow driver leaves the truck alone while your wreck waits for it, for the first minute. */
    wantsTruck: () => !!haul && haul.state === 'waiting' && wait < 60,
    next, watchSpot,
    jobDone(c, j) { dirty = true; const i = c.jobs.indexOf(j); if (c === car && sys.rec) steps.jobDone(c, j, i); },
    onPush(c, on) { pushing = on; if (!on) keep(); uiT = 0; },
    vehicleId: (r) => 'classic' + r.uid,
    toCar, letGo, toLot, putInBay, backOut,
    state: () => ({ rec: sys.rec && JSON.parse(JSON.stringify(sys.rec)), haul: haul?.state || null, car: car ? { mode: car.mode, x: +car.pos.x.toFixed(2), z: +car.pos.z.toFixed(2), yaw: +car.yaw.toFixed(2), lift: car.lift?.index ?? null, untouched: +car.untouched.toFixed(1) } : null, v: v ? { mode: v.mode, bay: v.bay, x: +v.pos.x.toFixed(2), z: +v.pos.z.toFixed(2) } : null, rolling: !!roll, start: start ? +start.t.toFixed(1) : null, truck: truck?.phase || null, next: next()?.text || null, ...steps.state?.() }),
    update, dispose,
  };
  const steps = new ProjectSteps(sys);

  /** The wreck on the hook comes over its place: the truck goes gently there, so that a late thumb still stops in time. */
  let careful = null;
  function updateCare() {
    const tow = haul?.state === 'towing' && haul.tow, tv = tow && haul.truck, on = tow && tv?.driver === 'player' && Math.abs(Math.sin(tow.h - LOT.yaw)) < 0.75 && Math.abs(tow.pos.z - LOT.z) < LOT.side + 0.5 && Math.abs(tow.pos.x - LOT.x) < 5.5;
    if (careful && careful !== (on ? tv : null)) { careful.slowK = 1; careful = null; }
    if (on) { careful = tv; tv.slowK = LOT.care; }
  }

  // ------------------------------------------------------------ the big moments, a little closer
  let close = null;                          // { p, t }: the camera is on p; walking away ends it at once
  sys.closeUp = (p, sec = 3, zoom = 0.72) => {
    const pl = ctx.player;
    if (!pl.onFoot || Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) > 5) return;
    close = { x: p.x, z: p.z, t: sec }; ctx.cam?.lead?.(0, 0, zoom); ctx.cam?.focus?.(p);
  };
  sys.wide = () => { if (close) { close = null; ctx.cam?.reset?.(); } };
  /** The player is glad about it too, when they stand there with nothing in their hands. */
  sys.react = (name, p) => {
    const pl = ctx.player;
    if (pl.onFoot && !pl.stack.count && input.vector.mag < 0.05 && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 6) { pl.ch.play?.(name); shown = true; }
  };
  let shown = false;
  function updateClose(dt) {
    const pl = ctx.player, moves = input.vector.mag > 0.05;
    if (shown && moves) { shown = false; pl.ch.play?.(null); }
    if (!close) return;
    close.t -= dt;
    if (close.t <= 0 || !pl.onFoot || Math.hypot(pl.pos.x - close.x, pl.pos.z - close.z) > (moves ? 4.4 : 6)) sys.wide();
  }

  function keep() {
    const r = T().project;
    if (r && car) {
      r.jobs = r.runs && car.fac === garage ? [] : car.jobs.map((j) => ({ t: j.type, s: j.state === 'done' ? 2 : j.state === 'ready' ? 1 : 0 }));
      if (car.lift) { r.at = car.fac === garage ? 'lift' : 'booth'; r.lift = car.lift.index; }
    }
    dirty = false; saveT = 0;
    save();
    events.emit('project:changed', { rec: r });
  }
  /** Somebody stands behind the wreck the yard man rolls out. */
  function someone(x, z) {
    const pl = ctx.player;
    if (pl.onFoot && !(roll?.nudge > 0) && Math.hypot(pl.pos.x - x, pl.pos.z - z) < 1.0) { roll.near = true; return true; }
    for (const o of ctx.vehicles.list) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 1.9) return true;
    for (const m of ctx.movers) if (!m.hidden && Math.hypot(m.pos.x - x, m.pos.z - z) < 1.0 + (m.radius ?? 1)) return true;
    return false;
  }

  // ------------------------------------------------------------ 2. the hook
  function atKerb() {
    model.group.position.set(KERB.x, 0, KERB.z); model.group.rotation.y = KERB.yaw;
    wait = 0;
    haul = ctx.rescue.addHaul({
      model, ...KERB,
      dropOk: (T, tow) => { const h = Math.abs(((tow.h - LOT.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return Math.abs(tow.pos.x - LOT.x) < LOT.along && Math.abs(tow.pos.z - LOT.z) < LOT.side && Math.min(h, Math.PI - h) < LOT.angle; },      // from either end
      onHooked: () => { uiT = 0; },
      onDropped: (p) => { haul = null; toLot(p); ctx.fx.dust?.(_v.set(p.x, 0.1, p.z)); },
    });
  }
  /** Your truck, or null. When the hired driver is out with it for long, the yard's truck comes instead (alone counts the seconds). */
  const myTruck = () => (propLevel('tow') > 0 ? ctx.vehicles.get('tow') : null);
  let alone = 0;
  /** No truck of your own: the yard's comes along Main Street, hooks it, and brings it the way every car comes. */
  function yardTruck() {
    let x = KERB.x + 24; while (x < 64 && ctx.near({ x, z: OUTER }, 5)) x += 6;
    const W = RESCUE.truck, tv = ctx.vehicles.add({ id: 'yardtruck', model: M.createTowTruck(1), width: W.width, length: W.length, at: { x, z: OUTER, yaw: -Math.PI / 2 }, bay: null, bays: () => [] });
    tv.driver = { yard: true };
    truck = { v: tv, phase: 'come' };
    const go = (pts, o) => { tv.mode = 'auto'; tv.script = [cruiseStep(ctx, pts, o)]; };
    const S = ctx.rescue.hookPose(haul);
    const leave = () => { truck.phase = 'leave'; tv.model.setBeacon?.(false); go([{ x: 5.4, z: LOT.truckZ }, { x: 7.5, z: 10.9 }, { x: 10, z: INNER }, { x: 68, z: INNER }], { speed: 8, onDone: () => { ctx.vehicles.remove(tv); truck = null; } }); };
    const bring = () => {
      truck.phase = 'bring';
      const tow = haul.tow, hz = hitchLocal(tv.model, TOW_BOOM).z;
      tv.pos.set(-68, 0, INNER); tv.yaw = Math.PI / 2;
      tow.place(-68 + hz - tow.ax, INNER, Math.PI / 2); tow.update(0);
      const sx = LOT.x + tow.ax - hz;
      go([{ x: IN - 2.6, z: INNER }, { x: IN, z: 10.9 }, { x: IN + 2.6, z: LOT.truckZ }, { x: sx, z: LOT.truckZ }], { speed: 8, restYaw: Math.PI / 2, onDone: () => { if (!ctx.rescue.drop(tv, { onDone: leave })) leave(); } });
    };
    go([{ x: KERB.x + 8, z: OUTER }, { x: S.x + 2.2, z: -23.6 }, { x: S.x, z: S.z }], {
      speed: 8, restYaw: S.yaw,
      onDone: () => { truck.phase = 'hook'; ctx.rescue.hook(tv, haul, { onDone: () => { truck.phase = 'go'; go([{ x: tv.pos.x - 5, z: OUTER }, { x: -68, z: OUTER }], { speed: 8, onDone: bring }); } }); },
    });
  }

  // ------------------------------------------------------------ 3. on the lot and on a lift
  /** The wreck stands on the marked place (put down there: it is eased straight into the frame). */
  function toLot(from = null) {
    const r = sys.rec;
    car = new Car(garage.cars, { model, project: sys, types: r.jobs.map((j) => j.t), states: r.jobs.map((j) => ['need', 'ready', 'done'][j.s]) });
    hookUp(car);
    const p = from || LOT, dy = from ? ((from.yaw - LOT.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI : 0, c = car, flip = Math.abs(dy) > Math.PI / 2 ? Math.sign(dy) * Math.PI : 0;       // flip: it came in from the east
    c.pos.set(p.x, 0, p.z); c.yaw = LOT.yaw + dy;
    garage.cars.add(c);
    r.at = 'lot';
    if (from) settle = { c, p, dy, flip };
    keep();
  }
  /** The last bit onto its place, once the truck that set it down (or any other) is out of the way. */
  let settle = null;
  function settles() {
    const { c, p, dy, flip } = settle; if (c.mode !== 'parked') { settle = null; return; } const e = c.capsule;
    for (const v of ctx.vehicles.list) { const k = v.capsule; for (const x of [e.ax, e.bx, LOT.x - 0.65, LOT.x + 0.65]) if (gapTo(x, p.z, k) < e.r + 0.05 || gapTo(x, LOT.z, k) < e.r + 0.05) return; }
    settle = null; tween({ duration: 0.55 + 0.3 * Math.abs(p.x - LOT.x), onUpdate: (e) => { if (c.mode !== 'parked') return; const x = p.x + (LOT.x - p.x) * e; c.wheelSpeed = (x - c.pos.x) * 60 * Math.sin(c.yaw); c.pos.x = x; if (e >= 1) c.wheelSpeed = 0; c.pos.z = p.z + (LOT.z - p.z) * e; c.yaw = LOT.yaw + flip + (dy - flip) * (1 - e); } });
  }
  function hookUp(c) {
    c.onLift = () => { pushing = false; keep(); uiT = 0; };
    c.onBayDone = (bay) => { if (c.fac === garage) mechDone(bay); else steps.sprayed(bay); bay.lowerAndRelease(c); };
  }
  /** Straight into a bay without anybody driving it there (after a reload). */
  function putInBay(c, bay) {
    c.pos.set(bay.x, 0, bay.z); c.yaw = Math.PI; c.group.rotation.y = Math.PI;
    bay.capture(c, 'crew');
  }

  /** Every part is in: down it comes, and then the moment it starts. */
  function mechDone(bay) {
    const r = sys.rec;
    r.runs = true; r.jobs = [];
    car.tag.setVisible(false);
    start = { bay, t: 0, i: 0, down: false, in: 0 };
    car.onReady = () => { start.down = true; };
    ctx.sfxAt('done', car.pos, bay.playerInZone());
    keep();
  }
  // ---- its engine: smoke out of the pipe, and the body that shakes with it
  const smoke = createSmoke(); ctx.root.add(smoke.group);
  /** A puff out of the back of the car, down at the pipe. */
  function puff(o) {
    const g = model.group, h = model.dims.length / 2, fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), w = model.dims.width * 0.22;
    smoke.puff(_v.set(g.position.x - fx * h + fz * w, 0.24, g.position.z - fz * h - fx * w), { x: -fx, z: -fz }, o);
  }
  // Two tries, the starter labours; a bang, the car jumps, a black cloud; a breath of nothing; and it runs. [time, what]
  const RUNS = 3.35, FREE = 4.7;
  const BEATS = [
    [0.1, () => { sys.closeUp({ x: car.pos.x, z: car.pos.z + 0.7 }, 7); everybody('look'); }],
    [0.55, () => { ctx.sfxAt('classic-crank', car.pos); start.crank = 0.75; }],
    [1.0, () => puff({ n: 2, color: 0xb0b4b6, size: 0.1, life: 0.6 })],
    [1.75, () => { ctx.sfxAt('classic-crank', car.pos); start.crank = 0.95; }],
    [2.1, () => puff({ n: 3, color: 0x9aa0a6, size: 0.13, life: 0.7 })],
    [2.5, () => puff({ n: 3, color: 0x7d848a, size: 0.14, life: 0.7 })],
    [2.8, () => { ctx.sfxAt('classic-bang', car.pos, true); start.hop = 0; start.crank = 0; puff({ n: 14, color: 0x3a3f45, size: 0.17, life: 1.7, speed: 4.4 }); puff({ n: 10, color: 0x666e75, size: 0.14, life: 1.5, speed: 2.4 }); everybody('start'); }],
    [RUNS, () => {
      model.setRestore(1); model.setHazard?.(true); start.run = true;
      ctx.sfxAt('classic-runs', car.pos, true); ctx.sfxAt('engine', car.pos);
      ctx.fx.poof(_v.set(car.pos.x, 0.7, car.pos.z), 0xf6c453); ctx.fx.confetti({ x: car.pos.x, y: 0.5, z: car.pos.z });
      ui.floatText(_v.set(car.pos.x, 2.4, car.pos.z), 'It runs!', 'good');
      everybody('cheer'); sys.react('cheer', car.pos);
    }],
    [FREE, () => model.setHazard?.(false)],
    [6.6, () => everybody(null)],
  ];
  /** Everybody near: 'look' = heads turn to the car, 'start' = the bang turns them round, 'cheer', null = back to work. */
  function everybody(how) {
    if (!how) { for (const p of look || []) p.ch.lookAt?.(null); look = null; return; }
    look ||= [];
    const at = car.pos.clone().setY(0.8), near = (p, r) => p?.ch && Math.hypot(p.pos.x - car.pos.x, p.pos.z - car.pos.z) < r, r = how === 'look' ? 7 : 13;
    for (const m of [...garage.staff.mechanics, garage.staff.valet, ...garage.owners.list]) {
      if (!near(m, r)) continue;
      m.ch.lookAt?.(at); if (!look.includes(m)) look.push(m);
      if (how !== 'cheer') continue;
      const idle = !m.path?.length && !m.stack?.count;
      if (m.emote) { m.emote('star', 2); if (idle && !m.sitting) m.ch.play?.('cheer'); } else if (idle) m.applaud?.(2.6, car.pos);
    }
  }
  /** The body on its springs: the starter rocks it, the bang throws it up, the running engine trembles. */
  function shake(dt) {
    const g = model.group, T = start.t;
    start.crank = Math.max(0, (start.crank || 0) - dt);
    const c = start.crank > 0 ? Math.min(1, start.crank * 5) : 0, chug = Math.max(0, Math.sin(T * 24)), run = start.run ? 0.55 + 0.45 * Math.sin(T * 5) : 0;
    let y = c * chug * 0.045, rx = -c * chug * 0.035, rz = c * Math.sin(T * 24) * 0.035, sq = 1;
    if (start.hop !== undefined && start.hop < 0.62) {
      const u = (start.hop += dt) / 0.3;
      if (u < 1) { y += 0.26 * 4 * u * (1 - u); rx += 0.12 * (1 - u); sq = 1 + 0.08 * Math.sin(u * Math.PI); } else sq = 1 - 0.13 * Math.sin(Math.min(1, (u - 1) / 1.05) * Math.PI);
    }
    y += run * Math.abs(Math.sin(T * 31)) * 0.018; rz += run * Math.sin(T * 43) * 0.016;
    g.position.y = y; g.rotation.x = rx; g.rotation.z = rz; g.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
  }
  function still() { const g = model.group; g.position.y = 0; g.rotation.x = g.rotation.z = 0; g.scale.set(1, 1, 1); model.setHazard?.(false); }
  function updateStart(dt) {
    if (!start.down || !car) return;
    start.t += dt;
    while (start.i < BEATS.length && start.t >= BEATS[start.i][0]) BEATS[start.i++][1]();
    shake(dt);
    if (start.run && (start.puffT = (start.puffT || 0) - dt) <= 0) { start.puffT = 0.34; puff({ n: 2, color: 0xaeb3b6, size: 0.12, life: 0.75, speed: 1.2 }); }
    if (start.t < FREE) return;
    // get in: standing at the car is enough; nobody does: the crew parks it
    const pl = ctx.player, near = pl.onFoot && Math.abs(pl.pos.x - car.pos.x) < 1.9 && Math.abs(pl.pos.z - car.pos.z) < 3.1;
    start.in = near && pl.speed < 1.6 ? start.in + dt : 0;
    const go = (mine) => { if (backOut(start.bay, mine, { z: 3.2, pts: [{ x: Math.max(-8.6, start.bay.x - 2.2), z: 4.7 }, { x: -9.4, z: 5.2 }, { x: -10.2, z: 7.8 }, { x: -8.2, z: 9.7 }, { x: LOT.x - 2, z: LOT.z }, { x: LOT.x, z: LOT.z }], yaw: LOT.yaw, bay: 'lot' })) { start = null; events.emit('project:runs', { id: sys.rec.id }); } };
    if (start.in >= PLAYER.enterCarDelay) go(true);
    else if (start.t > FREE + PROJECT.hopIn) go(false);
  }
  /** The last part goes in, or it is being started: up to two mechanics with nothing to do come over to see it. */
  const watchers = [];
  function watchSpot(m) {
    const bay = start ? start.bay : car?.fac === garage && car.lift, last = bay && (start ? start.t < 7 : car.jobs.filter((j) => j.state !== 'done').length === 1);
    if (!last) { watchers.length = 0; return null; }
    let i = watchers.indexOf(m);
    if (i < 0) { if (watchers.length >= 2 || Math.abs(m.pos.x - bay.x) > 13) return null; i = watchers.push(m) - 1; }
    const side = i ? 1 : -1, x = bay.x + side * 1.75, z = bay.z - 2.35;
    return { x, z, yaw: Math.atan2(bay.x - x, bay.z - z) };
  }
  /** Until it has its colour the old engine smokes a little on the road. */
  let trail = 0;
  function updateTrail(dt) {
    smoke.update(dt);
    if (!v || !sys.rec || stageOf(sys.rec) !== 1 || !(Math.abs(v.speed) > 1) || !ctx.near(v.pos, 2) || (trail -= dt) > 0) return;
    trail = 0.16; puff({ n: 1, color: 0xaeb3b6, size: 0.13, life: 0.7, speed: 0.4 });
  }
  /**
   * Out of a bay: backwards to its exit lane; with the player in it from there on theirs, else the crew parks it: to = { z: the exit
   * lane, pts: the way from there, yaw, bay: name of the place }. false = somebody passes behind it, try again.
   */
  function backOut(bay, mine, to) {
    for (const c of ctx.allCars) if (c !== car && c.mode !== 'gone' && c.mode !== 'lift' && Math.abs(c.pos.x - bay.x) < 1.9 && c.pos.z > bay.z + 1.8 && c.pos.z < to.z + 1.8) return false;
    if (look) everybody(null);
    still(); sys.wide();
    const veh = toCar({ x: bay.x, z: bay.z, yaw: Math.PI }), out = [{ x: bay.x, z: to.z }];
    T().vehicles[sys.vehicleId(sys.rec)] = { bay: to.bay, x: to.pts[to.pts.length - 1].x, z: to.pts[to.pts.length - 1].z, yaw: to.yaw };       // a reload finds it there
    veh.mode = 'auto';
    if (mine) {
      veh.driver = 'player';
      ctx.player.board(veh, bay); ui.sfx('pickup');
      veh.script = [{ kind: 'fn', fn: () => ctx.player.mode === 'vehicle' }, cruiseStep(ctx, out, { reverse: true, speed: 3.2, restYaw: Math.PI, onDone: () => { if (veh.driver === 'player') veh.onPlayerIn(); } })];
    } else {
      veh.driver = { crew: true };
      veh.script = [cruiseStep(ctx, out, { reverse: true, speed: 3.2 }), cruiseStep(ctx, to.pts, { speed: 4.2, restYaw: to.yaw, onDone: () => { veh.driver = null; veh.bay = to.bay; veh.mode = 'parked'; veh.saveSpot(); } })];
    }
    keep();
    return true;
  }

  // ------------------------------------------------------------ 4. it is a car now
  /** The model becomes a player vehicle at a place (default: where it was parked last, else on the lot). */
  function toCar(p = null, bay = null) {
    const r = sys.rec, id = sys.vehicleId(r), s = T().vehicles[id];
    if (car) { car.hand(); car = null; }
    if (!p) { p = s && Number.isFinite(s.x) ? s : LOT; bay = s?.bay || 'lot'; }
    v = ctx.vehicles.add({ id, model, width: Math.max(1.1, model.dims.width), length: model.dims.length, speed: () => PROJECT.speed, at: { x: p.x, z: p.z, yaw: p.yaw }, bay, bays: () => steps.bays(), hint: null, ownPointer: true });
    if (!s) T().vehicles[id] = { bay: 'lot', x: LOT.x, z: LOT.z, yaw: LOT.yaw };       // a reload finds it on the lot
    for (const e of ['parked', 'enter', 'exit']) v.on(e, () => { uiT = 0; dirty = true; });
    r.at = 'car';
    keep();
    return v;
  }
  /** Take the model out of everybody's hands (it stays where it is): a booth, a turntable or a buyer gets it. */
  function letGo() {
    if (car) { car.hand(); car = null; }
    if (v) { const g = v.group; ctx.vehicles.remove(v); v = null; ctx.root.add(g); }
    return model;
  }
  sys.setCar = (c) => { car = c; if (c) hookUp(c); };
  /** The project is over (sold, or it stands in the showroom): its place is free for the next one. */
  sys.end = (gone = true) => {
    letGo();
    if (gone) { detach(model?.group); delete T().vehicles[sys.vehicleId(sys.rec)]; }
    const m = model; model = null; T().project = null; keep(); uiT = 0;
    return m;
  };

  /** The showroom has the car now, vehicle and all: only the record of the project ends. */
  sys.moveOut = () => { v = null; model = null; T().project = null; keep(); uiT = 0; };
  sys.busyKerb = () => !!roll;
  sys.steps = steps; ctx.guide.toys.push(() => steps.side >= 0);

  // ------------------------------------------------------------ through the drop-off lane
  let way = null, wayT = 0;                  // { i, x }: the drivers have backed up for you, x = the middle of the gap
  /** You push north and customers wait in the way: they let you through, where it is nearest to you and to the lift. */
  function updateWay(dt) {
    const C = garage.cars, c = car, on = pushing && c?.fac === garage && !c.lift;
    if (way) {
      wayT = on ? 0 : wayT + dt;
      if (!c || c.lift || c.pos.z < C.laneZ - 1.7 || (wayT > 3 && c.pos.z > C.laneZ + 1.6) || wayT > 20) { way = null; C.makeWay(null); uiT = 0; }
      return;
    }
    if (!on || c.pos.z < C.laneZ + 0.6 || !(input.vector.z < -0.3) || !C.lane.length) return;
    if (!C.lane.some((o) => Math.abs(o.pos.x - c.pos.x) < 1.6 + c.radius)) return;
    const n = next(); let best = null, bs = 1e9;
    for (let i = 0; i <= C.lane.length; i++) { const x = C.gapAt(i), s = Math.abs(x - c.pos.x) + 0.4 * Math.abs(x - (n?.x ?? x)); if (s < bs) { bs = s; best = { i, x }; } }
    way = best; wayT = 0; C.makeWay(best.i); uiT = 0;
  }

  // ------------------------------------------------------------ what comes next
  /** The one next step: { text, x, z, up? } (no x: nothing to walk to). null = no project. */
  function next() {
    const r = sys.rec, pl = ctx.player;
    if (!r || !model) return null;
    if (roll) return { text: 'The yard rolls it out' };
    if (haul) {
      const own = myTruck();
      if (truck || !own) return { text: 'The yard brings it to you', x: LOT.x, z: LOT.z, quiet: true };
      if (haul.state !== 'waiting') return { text: 'Tow it home', x: LOT.x, z: LOT.z, icon: 'flag', zone: { w: LOT.w, d: LOT.d, r: 0.3 } };
      if (pl.vehicle === own) return { text: 'Hook up your wreck', x: KERB.x - 3.6, z: KERB.z, icon: 'tow', zone: ZONES.hook };
      return { text: 'Fetch it with the truck', ...entryOf(own), icon: 'steer', quiet: own.mode !== 'parked' };
    }
    if (start) return start.t > FREE ? { text: 'Hop in!', x: car.pos.x, z: car.pos.z, icon: 'steer', up: 0.9, zone: ZONES.body, yaw: car.yaw } : { text: 'Will it start?' };
    if (car && car.fac === garage) {
      if (car.lift) { const n = car.jobs.filter((j) => j.state !== 'done').length; return { text: n === 1 ? 'Repair it: last part' : `Repair it: ${n} parts to go`, x: car.lift.workPos.x, z: car.lift.workPos.z, icon: 'wrench', zone: ZONES.work, quiet: car.lift.playerHere }; }
      if (!pushing) return { text: 'Push it onto a lift', x: car.pos.x, z: car.pos.z, up: 0.9, icon: 'lift', zone: ZONES.body, yaw: car.yaw, quiet: car.beside };
      let best = null, bd = 1e9;
      for (const l of garage.bays.list) if (l?.canCapture) { const d = Math.hypot(l.x - car.pos.x, l.z - car.pos.z); if (d < bd) { bd = d; best = l; } }
      if (way && car.pos.z > garage.cars.laneZ + 0.2) return { text: 'They let you through', x: way.x, z: garage.cars.laneZ, icon: 'flag' };
      return best ? { text: 'Onto a free lift', x: best.x, z: best.z, quiet: true } : { text: 'Wait for a free lift', x: garage.bays.list[0].x, z: garage.bays.list[0].z, quiet: true };
    }
    return steps.next();
  }
  function updateUI(dt) {
    uiT -= dt;
    if (uiT <= 0) {
      uiT = 0.25;
      let n = sys.rec ? next() : null;
      for (const c of ctx.rescue.calls) if (c.claimedBy === 'player' && (c.state === 'hooking' || c.state === 'towing' || c.state === 'dropping')) n = null;       // one thing at a time
      sys.shown = n;
      const key = n ? n.text : '';
      if (key !== chipKey) { chipKey = key; ui.chip?.('project', n ? { icon: 'junk', text: n.text } : null); }
      if (n && n.x !== undefined) {
        at.set(n.x, 0, n.z);
        ptr ||= ctx.pointers.add({ kind: 'goal', icon: 'junk', worldPos: at });
        ptr.setPos(at).setVisible(true);
      } else ptr?.setVisible(false);
      // the guide leads there (guide.js); quiet = the player is at it already, or on the way to a bay (the guide knows those itself)
      if (n && n.x !== undefined && !n.quiet) ctx.guide?.show('project', { pos: at, icon: n.icon || 'junk', up: n.up || 0, zone: n.zone, yaw: n.yaw, ring: n.ring, to: n.to, key: n.icon, kind: 'project-' + (n.icon || 'go') });
      else ctx.guide?.hide('project', !!n);
    }
  }

  // ------------------------------------------------------------ per frame
  function update(dt) {
    t += dt; if (settle) settles();
    const r = sys.rec;
    if (!place && placeWorks('junkyard')) { place = createProjectPlace(LOT.w, LOT.d); place.group.position.set(LOT.x, 0, LOT.z); ctx.root.add(place.group); }
    if (r && !model && placeWorks('junkyard')) restore();
    if (place) {
      const want = haul && haul.state === 'towing' || steps.wantsPlace();
      glow += ((want ? 0.55 + 0.45 * Math.sin(t * 5) : 0) - glow) * damp(8, dt);
      place.set(glow);
    }
    steps.always(dt);
    if (r && model) {
      if (roll) updateRoll(dt);
      else if (haul) { if (haul.state === 'waiting' && ctx.game.started) { wait += dt; const own = myTruck(); alone = own && own.driver !== 'player' && own.mode !== 'parked' ? alone + dt : own ? 0 : wait; if (!truck && alone > PROJECT.yardTruck - 14) yardTruck(); } }
      if (car && car.mode === 'parked' && !car.lift && car.wantsGrab(dt)) ctx.player.enterCar(car);
      if (start) updateStart(dt);
      steps.update(dt);
    }
    updateCare(); updateWay(dt); updateTrail(dt); updateClose(dt); updateUI(dt);
    if (dirty) { saveT += dt; if (saveT > 1) keep(); }
  }
  function rollCap() {
    const g = model.group, h = model.dims.length / 2, f0 = Math.sin(g.rotation.y), f1 = Math.cos(g.rotation.y), c = roll.cap;
    c.ax = g.position.x - f0 * (h - c.r); c.az = g.position.z - f1 * (h - c.r); c.bx = g.position.x + f0 * (h - c.r); c.bz = g.position.z + f1 * (h - c.r);
  }
  function updateRoll(dt) {
    const g = model.group, man = roll.man;
    if (ctx.yard?.unveiling) { model.update(dt, 0); return; }
    if (man && !roll.sent) { roll.sent = true; const n = model.dims.length / 2 + 0.44, s = man.pos.x > g.position.x ? 1 : -1; man.path = [{ x: g.position.x + s * (model.dims.width / 2 + 0.5), z: g.position.z - n * 0.8 }, { x: g.position.x + s * 0.3, z: g.position.z - n - 0.12 }, { x: g.position.x, z: g.position.z - n }]; }
    if (roll.wait > 0) { roll.wait -= dt; model.update(dt, 0); return; }
    if (man && !man.push) { if (!man.arrived && (roll.late = (roll.late || 0) + dt) < 5) { model.update(dt, 0); return; } man.push = true; man.path.length = 0; pushPose(man.ch, true); }
    // somebody stands in the way: a call, a moment to step aside, then the slow car moves them along (its capsule does)
    roll.near = false; roll.nudge = (roll.nudge || 0) - dt;
    const done = roll.step.fn(dt, roll.body);
    if (roll.near) { if (!roll.held) ui.floatText(_v.set(man ? man.pos.x : g.position.x, 2.2, man ? man.pos.z : g.position.z), 'Mind your back!'); if ((roll.held = (roll.held || 0) + dt) > 1.3) { roll.nudge = 2.5; roll.held = 0.01; } }
    g.rotation.y = roll.body.yaw; model.update(dt, roll.body.wheelSpeed);
    rollCap();
    const h = model.dims.length / 2, f0 = Math.sin(g.rotation.y), f1 = Math.cos(g.rotation.y);
    if (man) { man.pos.set(g.position.x + f0 * (h + 0.44), 0, g.position.z + f1 * (h + 0.44)); man.yaw = man.targetYaw = g.rotation.y + Math.PI; man.group.rotation.y = man.yaw; man.ch.update(dt, Math.min(1, Math.abs(roll.body.speed) / 2.4)); }
    if (done) { if (man) { man.push = man.busy = false; pushPose(man.ch, false); } roll = null; atKerb(); keep(); uiT = 0; }
  }

  /** After loading (or in a new town once the yard is yours): it stands where the save says. */
  function restore() {
    const r = sys.rec;
    if (!classicOf(r.id)) { T().project = null; return; }
    if (!ctx.rescue) return;
    model = classicModel(r); mine = r;
    ctx.root.add(model.group);
    if (r.at === 'kerb') return atKerb();
    if (r.runs && (r.at !== 'booth' || r.paint)) return void toCar();
    if (r.at === 'booth') return steps.restoreBooth();
    const lift = r.at === 'lift' ? garage.bays.list[r.lift] : null;
    toLot();
    if (lift?.canCapture) putInBay(car, lift);
  }
  const pushCaps = (out) => { if (roll) out.push(roll.cap); };
  ctx.capsuleSources.push(pushCaps);

  function dispose() {
    const i = ctx.capsuleSources.indexOf(pushCaps); if (i >= 0) ctx.capsuleSources.splice(i, 1);
    if (sys.rec && sys.rec === mine && car) keep();          // (a save that was swapped under us keeps its own car)
    ptr?.remove(); ctx.guide?.hide('project'); place?.dispose(); smoke.dispose(); garage.cars.makeWay?.(null); sys.wide(); steps.dispose?.();
    ui.chip?.('project', null);
    detach(model?.group);
    if (live === sys) live = null;
  }
  live = sys;
  queueMicrotask(debug);
  return sys;
}

let live = null;
/** Dev: __game.project() -> how it goes; __game.projectSys the system itself. */
function debug() {
  const g = typeof window !== 'undefined' && window.__game;
  if (!g) return;
  g.project = () => live?.state() ?? null;
  Object.defineProperty(g, 'projectSys', { get: () => live, configurable: true });
}
