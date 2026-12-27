// createTowTruck: the body (tow-shape.js) plus what moves on it: the wheel-lift at the tail and the beacons.
//
// The wheel-lift is a hydraulic arm with a cross-bar and two L-shaped cradles that slide under the front tyres of the car to
// tow. setBoom(0) stows it against the tail, setBoom(1) lays the cradles on the ground, TOW_BOOM holds a car's front
// tyres at TOW_LIFT. `hitch` sits on the cradle trays: the towed car's front axle goes right above it. Its path is what
// gameplay measures and tows by, so it hangs on the group and never moves with the springs; the arm between it and the
// sinking body is worked out from both ends.
import * as THREE from 'three';
import { TOW_LIFT } from '../cars.js';
import { Kit } from '../cars/kit-mesh.js';
import { COL } from '../cars/kit-parts.js';
import { carMat } from '../cars/kit-mat.js';
import { wheelGeo } from '../cars/kit-wheel.js';
import { createRig, warmVehicle } from './rig.js';
import { truckSpec, hazard, STEEL, STEEL_D, HAZ } from './tow-shape.js';

const cache = new Map();
const memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, v = fn()); return v; };
const part = (key, fn) => memo(key, () => { const k = new Kit(); k.surf = 'satin'; fn(k); return k.finish().geometry({}, ['body']); });
const lerp = (a, b, k) => a + (b - a) * k, clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const NAVY = 0x34506a;

// boom value 0..1 -> hitch height (tray top): stowed up at the tail .. on the ground
const HITCH_Y0 = 0.95, HITCH_Y1 = 0.065;
/** `setBoom` value at which the cradles hold a car's front tyres at TOW_LIFT (the towing pose). */
export const TOW_BOOM = (HITCH_Y0 - TOW_LIFT) / (HITCH_Y0 - HITCH_Y1);
export { TOW_LIFT };
const SINK = [0.024, 0.017];      // how far the rear springs go down under a car, light and heavy truck

// ---- pieces of the lift (arm frame: +z along the arm, origin at the pivot)
const armGeo = (hv) => part(`arm|${hv}`, (k) => {
  const w = hv ? 0.26 : 0.2, h = hv ? 0.2 : 0.16;
  k.box(w, h, 0.62, hv ? NAVY : STEEL_D, 0, 0, 0.31, 0.02);
  k.with({ surf: 'plastic' }, () => { for (let i = 0; i < 3; i++) k.box(w + 0.014, h + 0.014, 0.055, i % 2 ? COL.dark : HAZ, 0, 0, 0.36 + i * 0.055); });
  k.cyl(0.095, 0.095, w + 0.1, STEEL, 0, 0, 0, 'x', 12);
});
const innerGeo = (hv) => part(`inner|${hv}`, (k) => {
  const w = hv ? 0.19 : 0.14, h = hv ? 0.15 : 0.11;
  k.with({ surf: 'chrome' }, () => k.box(w, h, 0.5, COL.chrome, 0, 0, 0.25, 0.012));
  k.box(w + 0.1, h + 0.08, 0.1, STEEL_D, 0, 0, 0.5);
});
/** Cradle frame: origin = the middle of the cross-bar; the trays' tops are at y = -0.06, their middles at z = -0.36. */
const cradleGeo = (hv) => part(`cradle|${hv}`, (k) => {
  const bar = hv ? NAVY : STEEL_D;
  k.box(1.58, 0.15, 0.12, bar, 0, -0.04, 0, 0.02);
  k.with({ surf: 'plastic' }, () => k.mirror(() => hazard(k, 0.4, 0.164, 0.134, 4, 0.46, -0.04, 0)));
  k.mirror(() => {
    const x = 0.62;
    k.box(0.36, 0.045, 0.7, STEEL_D, x, -0.0885, -0.38);                                               // tray, its rubber mat on top at -0.06
    k.with({ surf: 'matte' }, () => k.box(0.27, 0.01, 0.52, COL.dark, x, -0.065, -0.37));
    k.with({ surf: 'chrome' }, () => k.cyl(0.055, 0.055, 0.4, STEEL, x, -0.045, -0.725, 'x', 9));     // the roller behind the tyre
    for (const [d, h] of [[-0.19, 0.11], [0.19, 0.09]]) k.box(0.04, h, 0.74, bar, x + d, -0.115 + h / 2, -0.38);
    k.with({ surf: 'plastic' }, () => k.box(0.05, 0.1, 0.09, HAZ, x + 0.19, -0.03, -0.725));
  });
});
const barrelGeo = () => part('barrel', (k) => k.cyl(0.055, 0.055, 1, STEEL_D, 0, 0, 0.5, 'z', 10));
const rodGeo = () => part('rod', (k) => k.with({ surf: 'chrome' }, () => k.cyl(0.032, 0.032, 1, COL.chrome, 0, 0, 0.5, 'z', 8)));
/** The turning beacon on the rack: an amber dome; lit, a bright lamp shows on one side of it. */
const beaconSkin = () => memo('beacon', () => {
  const k = new Kit();
  k.with({ surf: 'plastic' }, () => k.cyl(0.085, 0.075, 0.05, COL.trim, 0, 0.025, 0, 'y', 10));
  k.with({ surf: 'lens' }, () => k.lathe([[0.066, 0.05], [0.064, 0.12], [0.04, 0.155], [0, 0.165]], 0xc87a1e, 0, 0, 0, 'y', 10));
  k.with({ surf: 'glow', part: 'lamp' }, () => k.lathe([[0.076, 0.056], [0.074, 0.124], [0.047, 0.163], [0, 0.174]], 0xffc247, 0, 0, 0, 'y', 5, { from: 0, to: Math.PI }));
  return k.finish();
});
/** The inner tyre of a double wheel: hardly seen, so it is plain. */
const innerTyre = (r, w) => part(`twin|${r}`, (k) => { k.surf = 'rubber'; k.lathe([[r * 0.55, -w / 2], [r, -w * 0.4], [r, w * 0.4], [r * 0.93, w / 2]], 0x2b2f35, 0, 0, 0, 'x', 12, { colAt: (i, j) => (j === 1 && i % 2 ? 0x34383f : 0x26292e) }); });

/** Places on the deck: beside the boom, three a side behind the winch, then a second layer (metres from the boom's foot). */
const DECK = { x: 0.43, y: 0.26, z0: -0.38, dz: 0.4, crate: 0.12 };
const specs = new Map();
function specFor(level) {
  const lv = level >= 3 ? 3 : level >= 2 ? 2 : 1, hv = lv > 1;
  let spec = specs.get(lv);
  if (!spec) {
    specs.set(lv, spec = truckSpec(lv));
    const { S } = spec, outer = (sx, z, front) => ({ x: sx * S.wx, z, front });
    spec.wheels = [1, -1].flatMap((sx) => [outer(sx, S.ax, true), outer(sx, S.axR), ...(hv ? [{ x: sx * (S.wx - S.wr - 0.012), z: S.axR, geo: innerTyre(S.r, S.wr) }] : [])]);
  }
  return spec;
}
/** One step of the work the first truck of this level needs; true when it is done. */
export const warmTow = (level) => warmVehicle(specFor(level));
export function createTowTruck(level = 1) {
  const lv = level >= 3 ? 3 : level >= 2 ? 2 : 1, hv = lv > 1, spec = specFor(level);
  const S = spec.S, rig = createRig(spec), { group } = rig;
  const mesh = (geo, parent = group) => { const m = new THREE.Mesh(geo, carMat); m.castShadow = true; parent.add(m); return m; };

  // ---- turning beacon
  const spinner = mesh(beaconSkin().geometry({}, ['body']), rig.chassis);
  spinner.castShadow = false;
  spinner.position.set(0, S.rackY + 0.02, S.gap - 0.075);

  // ---- wheel-lift: arm (pivot) > inner sleeve, cradle, hydraulic cylinder from the frame to a lug under the arm
  const pivot = new THREE.Group();
  group.add(pivot);
  mesh(armGeo(hv), pivot);
  const inner = mesh(innerGeo(hv), pivot), cradle = mesh(cradleGeo(hv)), barrel = mesh(barrelGeo()), rod = mesh(rodGeo());
  const hitch = new THREE.Object3D();
  group.add(hitch);
  // what the driver carries rides on the deck, along its sides, the boom between them: deck.slot(i, out) in the frame of deck.anchor
  const bed = new THREE.Object3D(); bed.position.set(0, S.bed, S.boom.foot); group.add(bed);
  const deck = { anchor: bed, slot: (i, out) => out.set(i % 2 ? -DECK.x : DECK.x, Math.floor(i / 6) * DECK.y + (i % 2 ? DECK.crate : 0.01), DECK.z0 - (Math.floor(i / 2) % 3) * DECK.dz) };
  let boomK = -1, barY = 0, barZ = 0, dropAt = -1;
  function setBoom(k = 0) {
    k = clamp01(k);
    if (k === boomK) return;
    boomK = k;
    const len = lerp(hv ? 0.55 : 0.5, hv ? 0.95 : 0.84, k), hY = lerp(HITCH_Y0, HITCH_Y1, k);
    const sinP = Math.max(-0.95, Math.min(0.9, (S.pivotY - hY - 0.06) / len)), cosP = Math.cos(Math.asin(sinP));
    barZ = S.pivotZ - len * cosP; barY = S.pivotY - len * sinP;           // middle of the cross-bar
    const psi = (-Math.PI / 2) * (1 - smooth(0.08, 0.5, k)), cs = Math.cos(psi), sn = Math.sin(psi);
    cradle.position.set(0, barY, barZ); cradle.rotation.x = psi;
    hitch.position.set(0, barY + cs * -0.06 - sn * -0.36, barZ + sn * -0.06 + cs * -0.36);
    hitch.rotation.x = psi;
    poseArm(rig.drop(S.pivotZ));
  }
  /** Arm and cylinder between the body, which hangs `drop` lower than unloaded, and the cross-bar. */
  function poseArm(drop) {
    dropAt = drop;
    const py = S.pivotY - drop, dy = barY - py, dz = barZ - S.pivotZ, len = Math.hypot(dy, dz), ux = dy / len, uz = dz / len;
    pivot.position.set(0, py, S.pivotZ);
    pivot.rotation.x = -Math.atan2(dy, dz);
    inner.position.z = len - 0.5;
    const ay = py - 0.22, az = S.pivotZ + 0.55, under = hv ? 0.13 : 0.11;      // under the arm: its down side
    const by = py + ux * 0.32 - Math.abs(uz) * under, bz = S.pivotZ + uz * 0.32 - ux * under;
    const ey = by - ay, ez = bz - az, L = Math.hypot(ey, ez), th = -Math.atan2(ey, ez);
    barrel.position.set(0, ay, az); barrel.rotation.x = th; barrel.scale.set(1, 1, L * 0.55);
    rod.position.set(0, ay + ey * 0.5, az + ez * 0.5); rod.rotation.x = th; rod.scale.set(1, 1, L * 0.5);
  }
  setBoom(0);

  let beacon = false, bt = 0, load = null;
  function bars(a, b) { rig.lamps({ barA: a, barB: b, work: beacon }); }
  function setBeacon(on) {
    beacon = !!on; bt = 0;
    spinner.geometry = beaconSkin().geometry({}, beacon ? ['body', 'lamp'] : ['body']);
    bars(beacon, false);
  }
  /** How heavily the tail hangs, 0..1 (null = worked out: a wheel-lift resting at TOW_BOOM carries a car). */
  function setLoad(k = null) { load = k == null ? null : clamp01(k); }
  function update(dt = 0.016, speed = 0) {
    rig.loadGoal = SINK[hv ? 1 : 0] * (load ?? (Math.abs(boomK - TOW_BOOM) < 0.004 ? 1 : 0));
    rig.update(dt, speed);
    const d = rig.drop(S.pivotZ);
    if (d !== dropAt) poseArm(d);
    if (beacon) {
      bt += dt;
      const ph = bt % 0.57 < 0.285;
      bars(ph, !ph);
      spinner.rotation.y = bt * 9;
    }
  }
  update(0, 0);
  return {
    group, hitch, deck, setBoom, setBeacon, update, level: hv ? 2 : 1, setLoad,
    setDoor: rig.setDoor, doorSpot: rig.doorSpot, seatSpot: rig.seatSpot, setDriver: rig.setDriver,
    /** width: like a car's, the hull without 7 cm of flare on each side (enterCar measures the way in from it). */
    dims: { ax: S.ax, axR: S.axR, length: 3.6, width: (S.half - 0.075) * 2, wheelR: S.r, wheelRF: S.r, tyreW: S.wr, tyreWF: S.wr },
  };
}
