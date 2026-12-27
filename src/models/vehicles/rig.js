// What every town vehicle shares: one skinned body made with the car kit, separate rolling wheels, steering and springs
// (kit-motion.js), lamps, doors and a driver. A spec looks like a car type's (../cars/types/*.js) with these extras:
//   shape()            its surfaces, if not a plain Shape
//   lit: { name: (k, on, shape) }   lamps while they shine. They are index lists of the body, so a lit lamp costs no draw call
//   poses: { name: (k) }     parts of the body that are only there now and then; switched with lamp() like the lamps
//   wheels             [{ x, z, r, w, rim, hub, front }] when it has more or other wheels than a car
//   mixes: [[name, ...]]    which lamps and poses occur together, besides brake and reversing lamps
//   driver, inside, door            as for cars; without `door` nothing opens
// A vehicle is 1 draw call for the body plus 1 per wheel; an open door is one more while it is open.
import { stepwise } from '../cars/stepwise.js';
import * as THREE from 'three';
import { crowd } from '../crowd.js';
import { figure } from '../sleep.js';
import { Kit, shadowMesh } from '../cars/kit-mesh.js';
import { Shape } from '../cars/kit-body.js';
import { Sampler } from '../cars/kit-skin.js';
import { carMat } from '../cars/kit-mat.js';
import { wheelGeo } from '../cars/kit-wheel.js';
import { bust } from '../cars/kit-inside.js';
import { turnTo, turning } from '../cars/kit-door.js';
import { Motion } from '../cars/kit-motion.js';

const OUTER = new Set(['body', 'hood', 'doorL', 'doorR']);
const DOOR_TIME = 0.18, IDLE = 3;      // seconds a standing engine keeps the body trembling after the last metre
export const PEOPLE = { shirt: 0x5d7fb0, skin: 0xe0a87c, hair: 0x3b2a20 };

const kits = stepwise(function* (spec) {
  const k = new Kit(), shape = spec.shape ? spec.shape() : new Shape(spec);
  const tagged = (part, fn) => { const from = k.tris.length; fn(); for (let i = from; i < k.tris.length; i++) k.tris[i].part = part; };
  spec.build(k, shape); yield;
  const on = new Sampler(k.finish().tris, (x) => OUTER.has(x.part)); yield;
  spec.details?.(k, shape, on); yield;
  if (spec.driver) tagged('driver', () => spec.driver(k, on));
  if (spec.inside && spec.door) tagged('bust', () => { for (const x of bust(spec).tris) k.tris.push(x); });
  for (const n in spec.poses) tagged(n, () => spec.poses[n](k));
  for (const n in spec.lit) { const from = k.tris.length; tagged(n, () => spec.lit[n](k, on, shape)); for (let i = from; i < k.tris.length; i++) k.tris[i].surf = 'glow'; }
  yield; const whole = k.finish(); yield;
  return { spec, shape, skin: whole.setShadow(shape.shadowKit()), names: [...Object.keys(spec.poses ?? {}), ...Object.keys(spec.lit ?? {})] };
});
/** Shape and skin of one type, shared by all its vehicles. */
export const vehicleKit = kits.get;
/** One step of that work ahead of time (cars/stepwise.js); true when it is done. */
export const warmVehicle = kits.step;

const _roll = new THREE.Vector3();

export function createRig(spec, { pal = {} } = {}) {
  const s = spec, T = vehicleKit(s), M = new Motion(s);
  let colours = { ...s.palette, ...PEOPLE, ...pal };
  const group = figure(new THREE.Group(), 8), chassis = new THREE.Group();
  group.add(chassis);
  const add = (parent, geo, cast = false) => { const m = new THREE.Mesh(geo, carMat); m.castShadow = cast; parent.add(m); return m; };
  const body = shadowMesh(add(chassis, T.skin.geometry(colours, ['body']), true));
  body.receiveShadow = true;

  // ---- wheels: pivot (place, steers) > spin
  const wheels = (s.wheels ?? [1, -1].flatMap((sx) => [{ x: sx * (s.wxf ?? s.wx), z: s.ax, front: true }, { x: sx * s.wx, z: s.axR }])).map((w) => {
    const r = w.r ?? s.r, pivot = new THREE.Group(), side = w.x < 0 ? -1 : 1;
    pivot.position.set(w.x, r, w.z); group.add(pivot);
    const spin = crowd(add(pivot, w.geo ?? wheelGeo(r, w.w ?? s.wr, w.rim ?? s.rim, w.hub ?? s.hub, side, { white: s.white })));
    return { pivot, spin, r, front: !!w.front };
  });

  // ---- doors and what the body mesh draws right now
  const doors = {};
  if (s.door) for (const [n, q] of [['doorL', 1], ['doorR', -1]]) {
    const pivot = new THREE.Group(); pivot.position.set(q * s.door.hinge[0], 0, s.door.hinge[1]); chassis.add(pivot);
    doors[n] = { pivot, q, open: 0, goal: 0, from: 0, k: 1, moving: false, mesh: null };
  }
  const lit = {}, running = { brake: false, reverse: false };
  let driver = !!s.alwaysDriven;
  function compose() {
    const parts = ['body', 'hood'], ajar = doors.doorL?.moving || doors.doorR?.moving;
    for (const n of ['doorL', 'doorR']) if (!doors[n]?.moving) parts.push(n);
    if (ajar) parts.push('cabin', doors.doorL.moving ? 'frameL' : 'trimL', doors.doorR.moving ? 'frameR' : 'trimR');
    if (driver) parts.push(ajar ? 'bust' : 'driver');
    for (const n of T.names) if (lit[n]) parts.push(n);
    body.geometry = T.skin.geometry(colours, parts);
    for (const n in doors) {
      const d = doors[n];
      if (d.moving && !d.mesh) { d.mesh = add(d.pivot, body.geometry, true); d.mesh.position.set(-d.pivot.position.x, 0, -d.pivot.position.z); }
      if (d.mesh) { d.mesh.visible = d.moving; if (d.moving) d.mesh.geometry = T.skin.geometry(colours, [n, n + 'X']); }
    }
  }
  /** Switch groups of spec.lit or spec.poses, all in one go: { name: on, ... }. */
  function lamps(o) { let changed = false; for (const n in o) { const on = !!o[n]; if ((lit[n] ?? false) !== on) { lit[n] = on; changed = true; } } if (changed) compose(); }

  function setDoor(side, open = true) { const d = doors[side === 'R' ? 'doorR' : 'doorL']; if (d) turnTo(d, open); }      // open: true | false | a share 0..1 of the full angle
  function doorSpot(side = 'L', out = new THREE.Vector3()) {
    group.updateWorldMatrix(true, false);
    out.set((side === 'R' ? -1 : 1) * s.door.stand[0], 0, s.door.stand[1]).applyMatrix4(group.matrixWorld);
    out.y = 0;
    return out;
  }
  function seatSpot(out = new THREE.Vector3()) { chassis.updateWorldMatrix(true, false); return out.set(...s.inside.seat).applyMatrix4(chassis.matrixWorld); }
  function setDriver(color = null) {
    driver = color != null;
    if (driver) colours = { ...colours, shirt: color };
    compose();
  }

  // ---- per frame
  const rollY = ((s.sill ?? 0.25) + 2 * s.r) / 2, base = s.ax - s.axR;
  let t = Math.random() * 10, still = IDLE, load = 0, vLoad = 0;
  const rig = {
    group, chassis, body, wheels, motion: M, lamps, setDoor, doorSpot, seatSpot, setDriver, add, compose,
    get driven() { return driver; },
    engine: null,         // true / false: the engine runs or not; null: worked out from the driving
    loadGoal: 0,          // metres the rear axle's springs are pressed down (tow truck)
    drop: (z) => load * Math.max(0, (s.ax - z) / base),      // how much lower the body hangs at z for that
    update(dt = 0.016, speed = 0) {
      const v = Number.isFinite(speed) ? speed : 0, av = Math.abs(v);
      t += dt;
      still = av > 0.05 ? 0 : still + dt;
      M.update(dt, v, group.position, group.rotation.y);
      for (const w of wheels) {
        if (w.front) w.pivot.rotation.y = M.steer * (s.steerK ?? 1);
        w.spin.rotation.x += v * dt / w.r;
      }
      if (load !== rig.loadGoal || vLoad) {      // springs, stepped finely enough for long frames
        for (let n = Math.ceil(Math.min(dt, 0.1) / 0.02), h = Math.min(dt, 0.1) / Math.max(1, n); n > 0; n--) { vLoad += ((rig.loadGoal - load) * 90 - 11 * vLoad) * h; load += vLoad * h; }
        if (Math.abs(load - rig.loadGoal) + Math.abs(vLoad) < 1e-4) { load = rig.loadGoal; vLoad = 0; }
      }
      const runs = rig.engine ?? still < IDLE, sag = -load / base;
      chassis.rotation.set(M.pitch + sag, 0, M.roll);
      _roll.set(0, rollY, 0).applyEuler(chassis.rotation);
      chassis.position.set(-_roll.x, rollY - _roll.y + M.lift + sag * s.ax + (runs ? Math.sin(t * 43) * 0.0022 : 0) + Math.sin(t * 17) * 0.004 * Math.min(1, av / 4), -_roll.z);
      let changed = false;
      for (const n in doors) {
        const d = doors[n];
        if (!turning(d, dt / DOOR_TIME)) continue;
        const e = d.open, moving = e > 0.002;
        d.pivot.rotation.y = -d.q * s.door.open * (moving ? e : 0);
        if (moving !== d.moving) { d.moving = moving; changed = true; }
      }
      if (changed) compose();
      running.brake = M.brake; running.reverse = M.reverse;
      if (s.lit) lamps(running);
    },
  };
  if (!T.warm) {      // the index lists for every mix of lamps are made once, so nothing has to be built while driving
    T.warm = true;
    const has = new Set(T.names), ends = [[], ['brake'], ['reverse'], ['brake', 'reverse']].filter((l) => l.every((n) => has.has(n)));
    const drivers = s.alwaysDriven ? [['driver']] : s.driver ? [[], ['driver']] : [[]];
    for (const d of drivers) for (const m of s.mixes ?? [[]]) for (const e of ends) T.skin.geometry(colours, ['body', 'hood', 'doorL', 'doorR', ...d, ...T.names.filter((n) => m.includes(n) || e.includes(n))]);
  }
  compose();
  return rig;
}
