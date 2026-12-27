// The player: walks with a mixed part carry stack, hops into waiting cars and drives them onto bays, and drives
// the player's own vehicles (tow truck ...) around town.
// Modes: foot | entering (into a car / vehicle, by its door) | driving (a customer car) | exiting (out again) | vehicle
import * as THREE from 'three';
import { createCharacter, playerLook } from '../models/index.js';
import { follow } from '../core/engine.js';
import { input } from '../core/input.js';
import { events } from '../core/events.js';
import { LAYOUT as L, PLAYER, ECONOMY, CAR } from '../config.js';
import { upgradeValue, speedBoostActive, townOpen } from '../core/state.js';
import { ui } from '../ui/index.js';
import { PartStack } from './stack.js';
import { resolveCircle } from './collision.js';
import { stepBody, stepDrawn, shapeOf, WayOut } from './room.js';
import { getIn, getOut, postOf, nearDoor, beside, shirtOf, DOOR } from './getin.js';
import { load } from './moods.js';
import { Tag, damp, lerpAngle, angleDiff, clamp } from './util.js';

/** Out of a car on a bay (its nose points at the work mat): `to` = first steps, clear of the lift's post, way = the corners of the run to the
 *  mat; [metres to the car's left, metres ahead]. A little faster than usual for a moment, so the mat is reached as soon as ever. */
const TIGHT = 5, REST = 10;      // s: nobody at the stick (as AWAY in cars.js)
export const EASE = 1.6, INCH = 1.7;      // m/s: out of somebody who came too close; between the others when shut in
const OUT = { lift: { to: [1.74, -0.3], way: [[1.74, 0.75]] }, booth: { to: null, way: [[1.17, 1.35]] }, burst: 1.4, burstTime: 1.3 };

const _from = { x: 0, z: 0 };
/**
 * One step of joystick driving (customer cars and player vehicles share the handling).
 * st = { dSpeed, vYaw } (persistent), body = { pos, yaw } (yaw is written back), collide(pos, from) resolves the
 * position (from = where it was); body.turn(yaw): it turns itself, as far as there is room. Returns the real speed moved.
 */
export function joystickDrive(dt, st, maxS, body, collide) {
  const inp = input.vector;
  let target = 0;
  if (inp.mag > 0) {
    const tYaw = Math.atan2(inp.x, inp.z);
    if (st.dSpeed < 0.8) st.vYaw = lerpAngle(st.vYaw, tYaw, damp(12, dt));       // nearly stopped: pivot
    else {
      const turn = (3.6 + 2.2 * Math.min(1, 2.5 / st.dSpeed)) * dt;
      st.vYaw += clamp(angleDiff(st.vYaw, tYaw), -turn, turn);
    }
    const diff = Math.abs(angleDiff(st.vYaw, tYaw));
    target = maxS * inp.mag * (diff > 1.9 ? 0.3 : 1 - 0.45 * (diff / 1.9));
  }
  st.dSpeed += (target - st.dSpeed) * damp(target > st.dSpeed ? 2.8 : 4.8, dt);
  if (st.dSpeed < 0.01) st.dSpeed = 0;
  const px = body.pos.x, pz = body.pos.z;
  body.pos.x += Math.sin(st.vYaw) * st.dSpeed * dt;
  body.pos.z += Math.cos(st.vYaw) * st.dSpeed * dt;
  _from.x = px; _from.z = pz; collide(body.pos, _from);
  const real = Math.hypot(body.pos.x - px, body.pos.z - pz) / dt;
  if (real < st.dSpeed && !st.inch) st.dSpeed = Math.max(real, st.dSpeed - 14 * dt);   // walls eat speed instead of storing it
  if (st.dSpeed > 0.15) { const yaw = lerpAngle(body.yaw, st.vYaw, damp(11, dt)); if (body.turn) body.turn(yaw); else body.yaw = yaw; }
  return real;
}

export function createPlayer(ctx) {
  const ch = createCharacter(playerLook(), { outfits: true });   // changes into the paint suit (paint.js)
  const group = ch.group;
  group.position.set(L.playerStart.x, 0, L.playerStart.z);
  ctx.root.add(group);
  follow(group);
  ui.seeThrough(group);   // bubbles go see-through while they cover the character

  const stack = new PartStack(ch.carryAnchor, ctx.root, { hopHeight: 0.8 });
  const maxTag = new Tag({ text: 'MAX', kind: 'max' }, 2.45);
  maxTag.setVisible(false);
  const stayTag = new Tag({ text: '', kind: 'info' }, 1.7);
  stayTag.setVisible(false);
  let stayT = 0;

  const vel = new THREE.Vector3();       // intended velocity (smoothed input)
  const prev = new THREE.Vector3();
  const sway = { x: 0, z: 0, vx: 0, vz: 0 };
  let yaw = Math.PI, held = 0, grip = null, maxShown = false, workingShown = false;
  let realX = 0, realZ = 0;
  let workingTask = false, bayFree = true;      // bayFree: is there a bay for the car we drive
  let lastMode = 'foot'; const stood = { x: 1e9, z: 1e9 };
  let run = null, fresh = 0;             // on the way round to the mat by themselves: places still to go; seconds of extra speed after getting out
  // driving state
  const drv = { dSpeed: 0, vYaw: 0 };
  const way = new WayOut(), solidFoot = { boxes: null, bounds: null, capsules: null }, solidCar = { boxes: null, bounds: null, capsules: null };      // nobody is held for good (room.js)
  const freeLift = (x, z) => { const c = player.car; _at.x = x; _at.z = z; return !!c && !c.ownWay && c.fac.bays.list.some((l) => l?.canCapture && l.inCapture(_at)); }, _at = { x: 0, z: 0 };

  const player = {
    group, pos: group.position, stack, ch,
    mode: 'foot', car: null, vehicle: null,
    workLift: null, working: false,
    face: null,         // { x, z }: look there while the stick rests (set every frame by whoever wants it)
    pace: 0,            // m/s: not faster than this now (a cloth in the hand); set every frame, 0 = as fast as ever
    hold: null,         // { x, z, yaw }: the hands are busy here for a moment: they stand exactly there, whatever the stick says; same
    drift: null,        // { x, z } m/s: a small step of their own while the stick rests (up to a panel, out of the way); same
    pickTimer: 0, dropTimer: 0,
    speed: 0,           // how fast the character really moved last frame on foot (m/s; 0 off foot)
    stillT: 0,          // seconds on foot below PLAYER.stillSpeed
    restT: 0,           // seconds at a wheel with the stick at rest
    standT: 0,          // seconds at a wheel without getting on, whatever the stick says (half a metre)
    get onFoot() { return player.mode === 'foot'; },
    /** In or getting into a customer car (staff logic treats both as "the player is driving"). */
    get driving() { return (player.mode === 'entering' || player.mode === 'driving') && !!player.car; },
    /** In or getting into a player vehicle. */
    get inVehicle() { return !!player.vehicle; },
    capacity: () => Math.round(PLAYER.carryBase + upgradeValue('capacity')),

    teleport(x, z) {
      if (player.mode !== 'foot') return;
      run = null; stack.rideOn(null);
      group.position.set(x, 0, z); vel.set(0, 0, 0);
      resolveCircle(group.position, PLAYER.radius, ctx.obstacles, ctx.bounds, ctx.capsules);
    },

    /** Seconds beside a car's door before the player gets in. Whoever stops there or walks straight at the car means it: they start sooner, so with
     *  the time at the door they drive off PLAYER.enterCarDelay + 0.3 s after stepping up, as ever. Passing by takes the full time. */
    enterDelay(p) {
      if (ctx.project?.pushing?.()) return PLAYER.enterCarDelay;      // on the way to the wreck behind the lane: not into somebody's car by accident
      const v = input.vector, dx = p.x - group.position.x, dz = p.z - group.position.z;
      return v.mag < 0.1 || v.x * dx + v.z * dz > 0.87 * Math.hypot(v.x, v.z) * Math.hypot(dx, dz) ? PLAYER.enterCarDelay - (DOOR.player - 0.3) : PLAYER.enterCarDelay;
    },

    /** Get into a waiting customer car (cars.js decides when). bay: it stands on this one, mind its posts. */
    enterCar(car, bay = null) {
      if (player.mode !== 'foot') return false;
      if (car.pushStart) return grab(car);
      player.mode = 'entering';
      player.car = car;
      car.claim = 'player';
      car.sys.leaveLane(car);
      car.mode = 'boarding';
      vel.set(0, 0, 0);
      setWorking(false);
      ui.sfx('pickup');
      getIn(player, car.model, {
        side: nearDoor(group.position, car.pos, car.yaw), time: DOOR.player, post: postOf(bay),
        onSeated: () => {
          player.mode = 'driving';
          car.mode = 'driven';
          drv.dSpeed = 0; drv.vYaw = car.yaw;
          follow(car.group);
          ui.sfx('engine');
          bayFree = car.fac.bays.freeCount() > 0;
          events.emit('drive:start', { facility: car.fac.id, own: !!car.ownWay, free: bayFree });
        },
      });
      return true;
    },

    /** The bay takes our car (it rolls its last few centimetres): out by the driver's door. With the stick at rest the player then runs
     *  round to the work mat by themselves, any touch of the stick takes over. */
    exitCar(bay) {
      const car = player.car, post = postOf(bay), at = { x: bay.x, z: bay.z }, mat = bay.exitSpot(new THREE.Vector3());
      const out = post ? OUT.lift : OUT.booth, way = out.way.map(([side, ahead]) => beside(at, Math.PI, side, ahead));
      way.push({ x: mat.x, z: mat.z });
      player.car = null;
      stayTag.setVisible(false);
      follow(group);
      events.emit('drive:end', { facility: car.fac.id });
      if (car.pushStart) { player.mode = 'foot'; runTo([beside(at, Math.PI, out.way[0][0], -1.6), ...way]); return; }     // on their feet already
      player.mode = 'exiting';
      getOut(player, car.model, { side: 'L', time: DOOR.playerOut, post, to: out.to && beside(at, Math.PI, ...out.to), onDone: () => { landed(); runTo(way); } });
    },

    /** Out of a car that stands somewhere without a bay (special jobs): by the door on `side`; onOut: on their feet beside it. */
    stepOut(side = 'L', onOut = null) {
      const car = player.car;
      if (!car || player.mode !== 'driving') return false;
      player.car = null; player.mode = 'exiting';
      stayTag.setVisible(false); ctx.cam?.lead(0, 0, 1);
      follow(group);
      events.emit('drive:end', { facility: car.fac.id });
      getOut(player, car.model, { side, time: DOOR.playerOut, onDone: () => { landed(); onOut?.(); } });
      return true;
    },

    /** Get into a player vehicle (vehicles.js decides when). */
    enterVehicle(v) {
      if (player.mode !== 'foot') return false;
      player.mode = 'entering';
      player.vehicle = v;
      vel.set(0, 0, 0);
      setWorking(false);
      ui.sfx('pickup');
      if (stack.count && v.model.deck) stack.rideOn(v.model.deck);          // what one carries stands on the truck's deck meanwhile
      getIn(player, v.model, {
        side: v.doorAt?.() ?? nearDoor(group.position, v.pos, v.yaw), time: DOOR.player,
        onSeated: () => {
          player.mode = 'vehicle';
          drv.dSpeed = 0; drv.vYaw = v.yaw;
          follow(v.group);
          ui.sfx('engine');
          v.onPlayerIn();
          events.emit('vehicle:enter', { id: v.id });
        },
      });
      return true;
    },

    /** Leave the vehicle (parked in a bay) by its door; onOut: standing beside it. */
    exitVehicle(onOut) {
      const v = player.vehicle;
      player.vehicle = null;
      player.mode = 'exiting';
      follow(group);
      getOut(player, v.model, { side: v.doorAt?.() ?? 'L', time: DOOR.truck, onDone: () => { landed(); stack.rideOn(null); onOut?.(); } });
      events.emit('vehicle:exit', { id: v.id });
    },

    /** Joystick driving state of the current car / vehicle ({ dSpeed, vYaw }). */
    drive: drv,
    /** Is the player shut in, and does the body they steer inch out right now? (room.js) */
    wayOut: way,

    /** Let go of the car you push (it stays where it is). */
    letGo() {
      const car = player.car;
      if (!car?.pushStart || player.mode !== 'driving') return;
      player.car = null; player.mode = 'foot'; vel.set(0, 0, 0);
      follow(group);
    },
    /** From the seat of a vehicle into the same car as a facility's car (a booth or a lift takes it over). */
    vehicleToCar(car) { player.vehicle = null; player.car = car; player.mode = 'driving'; car.claim = 'player'; car.mode = 'driven'; },
    /** ... and back: the bay is done and the player gets in by the door, then sits at the wheel (seat). */
    board(v, bay) {
      player.mode = 'entering'; player.vehicle = v; run = null;
      vel.set(0, 0, 0); setWorking(false);
      getIn(player, v.model, { side: 'L', time: DOOR.player, post: postOf(bay), onDone: () => player.seat(v) });
    },
    seat(v) {
      player.car = null; player.vehicle = v; player.mode = 'vehicle'; group.visible = false; group.scale.setScalar(1);
      v.model?.setDriver?.(shirtOf(ch.look));
      drv.dSpeed = 0; drv.vYaw = v.yaw; vel.set(0, 0, 0); setWorking(false);
      follow(v.group);
      events.emit('vehicle:enter', { id: v.id });
    },

    update(dt) {
      if (!(dt > 0)) return;
      player.pickTimer -= dt; player.dropTimer -= dt;
      if (player.mode !== 'foot') { player.speed = 0; player.stillT = 0; }
      if (player.mode !== lastMode) { lastMode = player.mode; way.clear(); }
      player.restT = (player.mode === 'driving' || player.mode === 'vehicle') && !(input.vector.mag > 0.1) ? player.restT + dt : 0;
      const at = player.mode === 'driving' ? player.car?.pos : player.mode === 'vehicle' ? player.vehicle.pos : null;
      if (!at || Math.hypot(at.x - stood.x, at.z - stood.z) > 0.5) { player.standT = 0; if (at) { stood.x = at.x; stood.z = at.z; } } else player.standT += dt;
      if (player.mode === 'driving') updateDriving(dt);
      else if (player.mode === 'vehicle') { player.vehicle.drivePlayer(dt, drv); follows(player.vehicle.pos, dt); }
      else if (player.mode === 'foot') updateFoot(dt);
      else ch.update(dt, 0);

      const c = stack.count > 0 && !stack.deck;
      const n = c ? stack.count : 0;
      if (n !== held || stack.grip !== grip) { held = n; grip = stack.grip; ch.setCarrying(c, grip || load(held)); }
      // spring-based sway of the carried stack, lagging behind movement (carry anchor's local frame)
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const lx = realX * cos - realZ * sin, lz = realX * sin + realZ * cos;
      const tgx = -lx * 0.0055, tgz = -lz * 0.0055;
      sway.vx += ((tgx - sway.x) * 140 - sway.vx * 13) * dt;
      sway.vz += ((tgz - sway.z) * 140 - sway.vz * 13) * dt;
      sway.x += sway.vx * dt; sway.z += sway.vz * dt;
      stack.settle(dt, sway.x, sway.z);

      const full = player.onFoot && stack.count >= player.capacity();
      if (full !== maxShown) { maxShown = full; maxTag.setVisible(full); }
      if (full) maxTag.place(group.position.x, group.position.y, group.position.z);
      if (stayT > 0) { stayT -= dt; if (stayT <= 0) stayTag.setVisible(false); }
    },
    dispose() {
      maxTag.remove(); stayTag.remove();
      ui.seeThrough(null);
      if (player.car && (player.mode === 'driving' || player.mode === 'entering')) events.emit('drive:end', {});
    },
  };

  /** Hands on the car (a wreck does not drive): the player walks behind it and pushes, project-car.js moves both. */
  function grab(car) {
    player.mode = 'driving'; player.car = car;
    car.claim = 'player'; car.mode = 'driven';
    vel.set(0, 0, 0); setWorking(false);
    drv.dSpeed = 0; drv.vYaw = car.yaw;
    follow(car.group);
    car.pushStart(ch);                 // (no drive:start: that is the hint line for cars that drive)
    return true;
  }

  /** Out of a car: on foot again, clear of everything solid. */
  function landed() {
    yaw = group.rotation.y;
    vel.set(0, 0, 0); realX = realZ = 0;
    player.mode = 'foot';
    fresh = OUT.burstTime;
  }
  /** At the wheel. The last moment of getting in (the door falls shut) is still the body's own. */
  function follows(p, dt) {
    if (ch.boarding) ch.update(dt, 0); else group.position.set(p.x, 0, p.z);
    realX = realZ = 0;
  }
  function runTo(places) { run = { places, t: 0 }; }
  /** Velocity of the run round to the mat, null when it is over (there, stuck, or it took too long). */
  function running(dt) {
    if (!run) return null;
    const p = run.places[0], dx = p.x - group.position.x, dz = p.z - group.position.z, d = Math.hypot(dx, dz), last = run.places.length === 1;
    run.t += dt;
    if (run.t > 2.5) { run = null; return null; }
    if (d < (last ? 0.12 : 0.35)) { run.places.shift(); if (!run.places.length) { run = null; return null; } return running(0); }
    const v = Math.min(PLAYER.speed * upgradeValue('speed') * (speedBoostActive() ? 1.5 : 1) * OUT.burst, last ? 1.5 + d * 9 : 99);
    return { x: dx / d * v, z: dz / d * v };
  }

  function setWorking(on) {
    // at a car it is the movement of that job (repair.js sets task every frame), else the wrench
    const T = on && player.task?.on ? player.task : null;
    if (T) ch.setActivity(T.name, T); else if (workingTask) ch.setActivity(null);
    if (!on && player.task) player.task.on = false;
    workingTask = !!T;
    if (on === workingShown) return;
    workingShown = on;
    ch.setWorking(on && !T);
  }

  function updateFoot(dt) {
    const inp = input.vector;
    if (fresh > 0) fresh -= dt;
    const fastest = PLAYER.speed * upgradeValue('speed') * (speedBoostActive() ? 1.5 : 1) * (fresh > 0 ? OUT.burst : 1);
    const max = player.pace ? Math.min(fastest, player.pace) : fastest; player.pace = 0;
    const at = player.hold, hd = at ? Math.hypot(at.x - group.position.x, at.z - group.position.z) : 0, hv = at ? Math.min(3.2, hd * 12) / Math.max(1e-4, hd) : 0; player.hold = null;
    const own = at ? { x: (at.x - group.position.x) * hv, z: (at.z - group.position.z) * hv } : inp.mag > 0 ? null : player.drift ?? running(dt); player.drift = null;
    if (inp.mag > 0 || at) run = null;
    const tx = own ? own.x : inp.x * inp.mag * max, tz = own ? own.z : inp.z * inp.mag * max;
    const accelerating = tx * tx + tz * tz > vel.x * vel.x + vel.z * vel.z;
    const k = damp(accelerating ? 14 : 18, dt);
    vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;

    prev.copy(group.position);
    group.position.x += vel.x * dt; group.position.z += vel.z * dt;
    group.position.y = 0;
    solidFoot.boxes = ctx.obstacles; solidFoot.bounds = ctx.bounds; solidFoot.capsules = ctx.capsules;
    stepBody(solidFoot, group.position, prev, null, PLAYER.radius, null, 6 * dt, way.soft);      // (a car that comes on pushes them aside)
    way.look(dt, { w: solidFoot, pos: group.position, r: PLAYER.radius, skip: null, pushed: inp.mag > 0.3 && !at, v: Math.hypot(group.position.x - prev.x, group.position.z - prev.z) / dt });
    realX = (group.position.x - prev.x) / dt; realZ = (group.position.z - prev.z) / dt;
    const speed = Math.hypot(realX, realZ);
    player.speed = speed;
    player.stillT = speed < PLAYER.stillSpeed ? player.stillT + dt : 0;

    const wl = player.workLift;
    if (at) yaw = lerpAngle(yaw, at.yaw, damp(20, dt));
    else if (run && speed > 0.5) yaw = lerpAngle(yaw, Math.atan2(vel.x, vel.z), damp(16, dt));
    else if (inp.mag > 0) yaw = lerpAngle(yaw, Math.atan2(inp.x, inp.z), damp(16, dt));
    else if (workingTask) yaw = lerpAngle(yaw, player.task.yaw, damp(10, dt));
    else if (wl && wl.car) yaw = lerpAngle(yaw, Math.atan2(wl.car.pos.x - group.position.x, wl.car.pos.z - group.position.z), damp(8, dt));
    else if (player.face) yaw = lerpAngle(yaw, Math.atan2(player.face.x - group.position.x, player.face.z - group.position.z), damp(9, dt));
    player.face = null;
    group.rotation.y = yaw;

    setWorking(player.working);   // bays only let the player work after standing still for PLAYER.stillTime
    ch.update(dt, Math.min(1.2, speed / PLAYER.speed));
  }

  /** The customer's car at the wheel: walls meet a circle, other cars what is drawn. */
  const atWheel = { offs: null, r: CAR.radius, skip: null, shapes: null, soft: false, shoved: false }, wheelBody = { pos: null, yaw: 0, turn: null }, _was = { x: 0, z: 0 }, tight = { x: 1e9, z: 0, t: 0 };      // tight.t: pushes, and in so many seconds has not got three metres away
  function asBody(car, dt) {
    if (atWheel.skip !== car) { const d = car.model.dims; atWheel.skip = car; atWheel.shapes = [shapeOf(car.group, 1.3, d.length)]; const q = atWheel.shapes[0]; q.hw = Math.min(0.72, q.hw); q.round = 0.36; q.front -= 0.04; q.back -= 0.04; }      // (its doors may stand open: not wider than a car is; a hand's breadth rounder than drawn, so that it slides along others on the narrow lot)
    if (Math.hypot(car.pos.x - tight.x, car.pos.z - tight.z) > 3) { tight.x = car.pos.x; tight.z = car.pos.z; tight.t = 0; } else if (input.vector.mag > 0.3) tight.t += dt;
    atWheel.soft = way.soft; const b = wheelBody; b.pos = car.pos; b.yaw = car.yaw;
    b.turn = tight.t > TIGHT ? null : (yaw) => { _was.x = car.pos.x; _was.z = car.pos.z; car.yaw = b.yaw = stepDrawn(solidCar, car.pos, _was, atWheel, car.yaw, yaw, dt, 0); }; return b;
  }

  function updateDriving(dt) {
    const car = player.car;
    const area = car.ownWay?.area?.() || car.fac.L.driveArea;
    if (car.pushStep) {
      car.pushStep(dt, input.vector, group);
      yaw = group.rotation.y; realX = realZ = 0;
      ch.update(dt, Math.min(1, Math.abs(car.speed) / 2.4));
      car.fac.bays.tryCapture(car);
      return;
    }
    // it moves by itself for a moment (off a lift, through the wash): the player sits in it, the stick rests
    if (car.ownWay?.rides) { way.clear(); drv.dSpeed = car.speed; drv.vYaw = car.yaw; follows(car.pos, dt); ctx.cam?.lead(0, 0, 1.15); return; }
    const maxS = ECONOMY.driveSpeed * (1 + (upgradeValue('speed') - 1) * 0.5) * (speedBoostActive() ? 1.25 : 1);
    let push = 0;
    solidCar.boxes = ctx.carObstacles; solidCar.bounds = area; solidCar.capsules = ctx.capsules;
    if (drv.inch = way.soft) drv.dSpeed = Math.min(drv.dSpeed, INCH);
    const x0 = car.pos.x, z0 = car.pos.z, real = joystickDrive(dt, drv, way.soft ? INCH : maxS, asBody(car, dt), (p, from) => {
      const out = player.restT > REST ? 0 : EASE; if (tight.t > TIGHT) push = stepBody(solidCar, p, from, null, CAR.radius, car, out * dt, way.soft) / dt; else { stepDrawn(solidCar, p, from, atWheel, car.yaw, car.yaw, dt, out); push = stepDrawn.pushed / dt; }      // (nose to nose with somebody in the alley: past them as a circle, or both stand there for good)
    });      // (left standing: the brake is on)
    way.look(dt, { w: solidCar, pos: car.pos, r: CAR.radius, skip: car, box: tight.t <= TIGHT, pushed: input.vector.mag > 0.3, v: real, where: freeLift });
    car.wheelSpeed = drv.dSpeed;
    car.speed = car.ownWay ? drv.dSpeed : Math.min(drv.dSpeed, real);      // (against a wall it stands, whatever the stick says: people and cars look at this)
    car.vx = (car.pos.x - x0) / dt; car.vz = (car.pos.z - z0) / dt;
    follows(car.pos, dt);
    if (push > 0) car.onPush?.(push);              // (a guest's car: club.js)
    // a special job on the road (specials.js): no lift takes it, the job looks after it; push = m/s something solid pushed back
    if (car.ownWay) { ctx.cam?.lead(Math.sin(drv.vYaw) * drv.dSpeed * 0.5, Math.cos(drv.vYaw) * drv.dSpeed * 0.5, 1.15); car.ownWay.driven(dt, push); return; }
    const free = car.fac.bays.freeCount() > 0;
    if (free !== bayFree) { bayFree = free; events.emit('drive:bays', { facility: car.fac.id, free }); }
    // pushing against the edge of the facility's drive area once the town is open: explain why
    if (townOpen()) {
      const r = CAR.radius + 0.03, inp = input.vector;
      const atEdge = (car.pos.x <= area.minX + r && inp.x < -0.3) || (car.pos.x >= area.maxX - r && inp.x > 0.3)
        || (car.pos.z <= area.minZ + r && inp.z < -0.3) || (car.pos.z >= area.maxZ - r && inp.z > 0.3);
      if (atEdge) {
        if (stayT <= 0) { stayTag.setText(car.fac.stayText); stayTag.setVisible(true); ui.sfx('error'); }
        stayT = 1.6;
        stayTag.place(car.pos.x, 0, car.pos.z);
      }
    }
    car.fac.bays.tryCapture(car);
  }

  return player;
}
