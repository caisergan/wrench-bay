// Lab board of the guide (set `guide`, not used by the game): pin, zone and trail in the garage at the real camera, and the
// shapes and patterns that were compared (docs/asset-remake/img/guide-variants.jpg).
//   /src/models/lab.html?set=guide&id=A&cam=game     looks A B C D, A-large ..., floor-teal ...: colours of the trail
import * as THREE from 'three';
import { LAYOUT as L } from '../../config.js';
import { buildGarage } from './garage.js';
import { createLift } from './lift.js';
import { createCashStack } from './parts.js';
import { kitStation } from './stations.js';
import { createFloorMat } from '../mats.js';
import { createCharacter, playerLook } from '../characters.js';
import { createCar } from '../cars.js';
import { createGuidePins, PIN_TIP } from './guide-pin.js';
import { createGuideFloor, GAP } from './guide-floor.js';

/** Trail, line, glow of the zone: what was compared for the light floor of the hall. */
const INKS = { teal: { trail: 0x2a9d8f, line: 0xfffdf8, glow: 0x2a9d8f }, white: { trail: 0xfffdf8, line: 0xfffdf8, glow: 0xf6c453 }, mustard: { trail: 0xf0b63c, line: 0xf6c453, glow: 0xf6c453 }, navy: { trail: 0x3d5b6d, line: 0xfffdf8, glow: 0x3d5b6d } };

/** A way through points with round corners, as game/guide-way.js makes them. */
export function wayThrough(pts, r = 0.9) {
  const x = [], z = [];
  const put = (a, b) => { x.push(a); z.push(b); };
  put(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], [cx, cz] = pts[i + 1], l1 = Math.hypot(ax - bx, az - bz), l2 = Math.hypot(cx - bx, cz - bz), k = Math.min(r, l1 / 2, l2 / 2);
    for (let j = 0; j <= 8; j++) { const t = j / 8, p = [bx + ((ax - bx) / l1) * k, bz + ((az - bz) / l1) * k], q = [bx + ((cx - bx) / l2) * k, bz + ((cz - bz) / l2) * k]; put((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * bx + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * bz + t * t * q[1]); }
  }
  put(...pts.at(-1));
  const n = x.length, s = [0], yaw = [];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let y = Math.atan2(x[b] - x[a], z[b] - z[a]); if (i) y = yaw[i - 1] + Math.atan2(Math.sin(y - yaw[i - 1]), Math.cos(y - yaw[i - 1])); yaw.push(y); }
  return { n, x, z, s, yaw, length: s[n - 1] };
}

function scene(look, ink) {
  const group = new THREE.Group(), garage = buildGarage();
  group.add(garage.group);
  L.lifts.forEach((q) => { const l = createLift(); l.group.position.set(q.x, 0, q.z); group.add(l.group); });
  for (const t in L.stations) {
    const q = L.stations[t], s = kitStation(t), m = createFloorMat(L.stationMat.w, L.stationMat.d, { icon: t });
    s.group.position.set(q.x, 0, q.z); m.group.position.set(q.x, 0, q.z + L.stationPickupOffsetZ); group.add(s.group, m.group);
  }
  const cash = { x: L.lifts[1].x + L.liftCashOffset.x, z: L.lifts[1].z + L.liftCashOffset.z };
  for (let i = 0; i < 8; i++) { const b = createCashStack(); b.position.set(cash.x + (i % 3 - 1) * 0.42, 0, cash.z + (Math.floor(i / 3) - 1) * 0.26); group.add(b); }
  const man = createCharacter(playerLook()); man.group.position.set(-0.4, 0, 2.6); man.group.rotation.y = Math.PI; group.add(man.group);
  const car = createCar({ type: 'sedan', color: 0x5aa9e6 }); car.group.position.set(L.queueSlots[1].x, 0, L.queueLaneZ); car.group.rotation.y = Math.PI / 2; group.add(car.group);

  const pins = createGuidePins({ look }), floor = createGuideFloor({ inks: INKS[ink] });
  group.add(pins.mesh, floor.mesh);
  floor.trail(0, wayThrough([[-0.4, 2.6], [0, 0.4], [0, -5.6], [3.2, -5.7]]));
  floor.trails[0].end = 1e3;
  floor.trail(1, wayThrough([[-0.4, 2.6], [-0.6, 4], [0.2, 6]]));
  floor.zone(0, { x: cash.x, z: cash.z, w: 1.75, d: 1.35, r: 0.4 });
  floor.zone(1, { x: L.stations.oil.x, y: 0.055, z: L.stations.oil.z + L.stationPickupOffsetZ, w: 1.36, d: 1.01, r: 0.2 });
  L.lifts.forEach((q, i) => { if (i !== 1) floor.bay(i, { x: q.x, z: q.z - 0.615, w: 3.2, d: 4.77, r: 0.37 }); });
  // needs the camera of the page: placed when the floor is drawn
  const size = new THREE.Vector2(); let t = 0;
  floor.mesh.onBeforeRender = (renderer, _s, cam) => {
    renderer.getSize(size);
    const w = size.x, h = size.y;
    const put = (p, icon, x, z, up, tilt = 0) => { p.r = 1; p.dir = Math.PI / 2 + tilt; p.icon = icon; p.alpha = 1; p.x = x; p.y = up; p.z = z; p.ox = -Math.cos(p.dir) * PIN_TIP; p.oy = -Math.sin(p.dir) * PIN_TIP; };
    put(pins.list[0], 'cash', cash.x, cash.z, 0.5);
    put(pins.list[1], 'oil', L.stations.oil.x, L.stations.oil.z + L.stationPickupOffsetZ - 0.42, 0.25);
    pins.sync(w, h);
  };
  pins.mesh.visible = true;
  return { group, man, update(dt) {
    t += dt; man.update(dt, 0); garage.update?.(dt);
    const p = t % 2.5;
    floor.trails[0].alpha = 1; floor.trails[1].alpha = 0.33; floor.trails[1].end = 1e3;
    for (const [i, z] of floor.zones.entries()) { z.alpha = 1; z.pulse = 0.5 + 0.5 * Math.sin(t * 3.9); z.ripple = i ? 0 : p > 0.62 && p < 1.5 ? (p - 0.62) / 0.88 : 0; }
    floor.spot(0, cash.x, 0.17, cash.z, 0.42, 0.9); floor.spot(1, L.stations.oil.x, 0.06, L.stations.oil.z + L.stationPickupOffsetZ, 0.42, 0.9);
    floor.bays.alpha = 0.75; floor.bays.pulse = 0.4 + 0.4 * Math.sin(t * 2.4);
    floor.sync(t * 1.15);
  } };
}
/** The pins large, on the colour of the hall floor: scale 3.2 of the real size. */
function large(look) {
  const group = new THREE.Group(), names = ['cash', 'oil', 'tire', 'steer', 'wrench', 'arrowUp', 'battery', 'tow', 'flag'], pins = createGuidePins({ look, count: names.length }), size = new THREE.Vector2();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: 0xb9bdba, toneMapped: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; group.add(floor, pins.mesh); pins.mesh.visible = true;
  floor.onBeforeRender = (r) => { r.getSize(size); names.forEach((n, i) => Object.assign(pins.list[i], { edge: 1, ex: 75 + (i % 3) * 140, ey: 200 + Math.floor(i / 3) * 210, r: 3.2, icon: n, alpha: 1 })); pins.sync(size.x, size.y); };
  return { group, update() {} };
}
export const GUIDE_BOARDS = typeof Image === 'undefined' ? {} : {
  ...Object.fromEntries(['A', 'B', 'C', 'D'].flatMap((l) => [[l, () => scene(l, 'teal')], [l + '-large', () => large(l)]])),
  ...Object.fromEntries(Object.keys(INKS).map((i) => ['floor-' + i, () => scene('A', i)])),
};
export { GAP };
