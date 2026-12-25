// Lab board of the guide (set `guide`, not used by the game): pin, zone and trail in the garage at the real camera, and the
// shapes and patterns that were compared (docs/asset-remake/img/guide-variants.jpg).
//   /src/models/lab.html?set=guide&id=drop&cam=game     shapes: drop, cone, sign     patterns: chevrons, darts, pills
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

const SHAPES = {
  drop: undefined,
  cone: `const float TIP = ${PIN_TIP.toFixed(2)};
    float shape(vec2 p, out float lr) { const float r2 = 0.1; float h = TIP - r2, b = (1.0 - r2) / h, a = sqrt(1.0 - b * b); p.x = abs(p.x); float k = dot(p, vec2(-b, a)); lr = mix(1.0, r2, clamp(p.y / h, 0.0, 1.0));
      return k < 0.0 ? length(p) - 1.0 : k > a * h ? length(p - vec2(0.0, h)) - r2 : dot(p, vec2(a, b)) - 1.0; }`,
  sign: `const float TIP = ${PIN_TIP.toFixed(2)};
    float shape(vec2 p, out float lr) { lr = 0.55; vec2 q = abs(p) - vec2(1.0) + 0.42; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.42;
      p.x = abs(p.x); float t = max(dot(p - vec2(0.0, TIP - 0.12), normalize(vec2(0.82, 0.62))) - 0.1, 0.4 - p.y); float h = clamp(0.5 + 0.5 * (t - d) / 0.18, 0.0, 1.0); return mix(t, d, h) - 0.18 * h * (1.0 - h); }`,
};
const PATTERNS = {
  chevrons: undefined,
  darts: 'float chevron(vec2 p) { p.x = abs(p.x); return max(dot(p - vec2(0.0, 0.17), normalize(vec2(0.74, 0.62))), -0.11 - p.y + 0.35 * p.x * 0.0) - 0.05; }',
  pills: 'float chevron(vec2 p) { p.y -= clamp(p.y, -0.09, 0.09); return length(p) - 0.085; }',
};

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

function scene(shape, pattern) {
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

  const pins = createGuidePins({ shape: SHAPES[shape] }), floor = createGuideFloor({ chevron: PATTERNS[pattern] });
  group.add(pins.mesh, floor.mesh);
  floor.trail(0, wayThrough([[-0.4, 2.6], [0, 0.4], [0, -5.6], [3.2, -5.7]]));
  floor.trails[0].end = 1e3;
  floor.trail(1, wayThrough([[-0.4, 2.6], [-0.6, 4], [0.2, 6]]));
  floor.zone(0, { x: cash.x, z: cash.z, w: 1.75, d: 1.35, r: 0.4 });
  floor.zone(1, { x: L.stations.oil.x, y: 0.055, z: L.stations.oil.z + L.stationPickupOffsetZ, w: 1.36, d: 1.01, r: 0.2 });
  L.lifts.forEach((q, i) => { if (i !== 1) floor.bay(i, { x: q.x, z: q.z, w: 3.0, d: 3.6, r: 0.3 }); });
  // needs the camera of the page: placed when the floor is drawn
  const v = new THREE.Vector3(), size = new THREE.Vector2(); let t = 0;
  const px = (cam, w, h, x, y, z) => { v.set(x, y, z).project(cam); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; };
  floor.mesh.onBeforeRender = (renderer, _s, cam) => {
    renderer.getSize(size);
    const w = size.x, h = size.y, hop = Math.max(0, Math.sin((t % 2.5) * 4.6)) * (t % 2.5 < 0.68 ? 1 : 0);
    const put = (p, icon, x, z, up, tilt = 0) => { const [ax, ay] = px(cam, w, h, x, up, z); p.r = 19; p.dir = Math.PI / 2 + tilt; p.icon = icon; p.alpha = 1; p.x = ax - Math.cos(p.dir) * PIN_TIP * p.r; p.y = ay - Math.sin(p.dir) * PIN_TIP * p.r; };
    put(pins.list[0], 'cash', cash.x, cash.z, 0.55 + 0.1 * Math.sin(t * 3.9) + hop * 0.35);
    put(pins.list[1], 'oil', L.stations.oil.x, L.stations.oil.z + L.stationPickupOffsetZ, 0.5);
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
export const GUIDE_BOARDS = typeof Image === 'undefined' ? {} : {
  ...Object.fromEntries(Object.keys(SHAPES).map((s) => [s, () => scene(s, 'chevrons')])),
  darts: () => scene('drop', 'darts'), pills: () => scene('drop', 'pills'),
};
export { GAP };
