// Home-block buildings (TOWN.md section 7): tow shed, car wash, lounge annex, paint shop, VIP club and their
// equipment. Same way of working as props.js / environment.js: one merged vertex-coloured mesh per rigid piece
// (voxel.js Builder via geo()), cached per look; moving bits are separate small meshes sharing materials.
// Placement (TOWN.md 7 + lead's rule): property buildings (tow shed, wash arches, lounge annex, paint hall, VIP hall)
// are built in WORLD coordinates from the config and carry group.userData.world = true (gameplay adds them at 0,0,0).
// Equipment (booth, tank, gold lift, cabinet, turntable, carpet, bar, paparazzi wall, host stand, kiosk) is built at
// the origin, front facing +z, and placed by gameplay.
import * as THREE from 'three';
import { LOUNGE, PAINT, VIP, WASH, PROPERTIES, RESCUE, PAINT_COLORS, TOWN, PALETTE as P } from '../config.js';
import { Builder, litMat, glowMat, mesh, memo, polygon } from './voxel.js';
import { createPart } from './props.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  TC, PI, R90, FONT, css, geo, solidGroup, canvasTex, face, faceMat, decal, signTex, roofSign, glassMat, glassTintMat, glassPane,
  flat, mixHex, floorPlane, floorTex, hallShell, wallWindow, plant, tireFlat, tireUp,
} from './props-town.js';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const noop = () => {};
const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));
const plotCentre = (p) => ({ x: (p.minX + p.maxX) / 2, z: (p.minZ + p.maxZ) / 2 });
const geo2Cache = new Map();
/** Two cached merged geometries from one build: [lit (litMat), glow (glowMat) | null]. */
function geo2(key, fn) {
  return memo(geo2Cache, key, () => {
    const b = new Builder(), g = new Builder();
    fn(b, g);
    return [b.build(), g.geos.length ? g.build() : null];
  });
}
function addGeo2(group, pair, { cast = true, receive = true } = {}) {
  group.add(mesh(pair[0], litMat, { cast, receive }));
  if (pair[1]) group.add(mesh(pair[1], glowMat, { cast: false }));
}
/** Solid boxes of a hall with an open south front (inner faces W.minX/maxX/minZ, walls outside, thickness t). */
function hallSolids(W, t = W.thickness ?? 0.3) {
  return [
    { minX: W.minX - t, maxX: W.maxX + t, minZ: W.minZ - t, maxZ: W.minZ },
    { minX: W.minX - t, maxX: W.minX, minZ: W.minZ - t, maxZ: W.maxZ },
    { minX: W.maxX, maxX: W.maxX + t, minZ: W.minZ - t, maxZ: W.maxZ },
  ];
}
/** Unlit lamp materials, shared. */
const LAMP = {
  off: new THREE.MeshLambertMaterial({ color: 0x4a5560 }),
  warm: new THREE.MeshBasicMaterial({ color: 0xfff1b8 }),
  amber: new THREE.MeshBasicMaterial({ color: 0xffb21e }),
  amberDim: new THREE.MeshLambertMaterial({ color: 0x9a6a1a }),
  green: new THREE.MeshBasicMaterial({ color: 0x6dff8a }),
  red: new THREE.MeshBasicMaterial({ color: 0xff5a4a }),
  heat: new THREE.MeshBasicMaterial({ color: 0xff7a3a }),
  heatDim: new THREE.MeshLambertMaterial({ color: 0x8a4a30 }),
  blue: new THREE.MeshBasicMaterial({ color: 0x9fe6ff }),
  gold: new THREE.MeshBasicMaterial({ color: 0xffd76a }),
};

// ================================================================ turntable (VIP detailing + showroom)
// Round deck r 2.0 flush in a steel pit ring (top at 0.06, a car drives on and off), gold rim, LED ring on the
// fixed base that chases while setGlow(true). `platform` turns with setAngle; a car parked on it can be a child.
const TT_R = 2.0, TT_H = 0.06;
const ttBaseGeo = () => geo('tt|base', (b) => {
  b.cyl(TT_R + 0.36, TT_R + 0.4, 0.04, 0x2b3038, 0, 0, 0, 32);               // steel pit ring (top 0.04)
  for (let i = 0; i < 4; i++) {                                             // little service hatches on the ring
    const a = i * R90 + PI / 4;
    b.box(0.22, 0.008, 0.12, TC.STEEL_D, Math.cos(a) * (TT_R + 0.29), 0.04, Math.sin(a) * (TT_R + 0.29), 0, -a);
  }
});
const ttDeckGeo = () => geo('tt|deck', (b) => {
  b.cyl(TT_R, TT_R, 0.03, 0x3a4049, 0, -0.03, 0, 32);                       // deck (top = platform y)
  b.cyl(TT_R + 0.08, TT_R + 0.08, 0.024, TC.GOLD, 0, -0.03, 0, 32);           // polished rim band around it
  // radial tread plates (show the turning from the camera)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    b.box(TT_R * 0.78, 0.006, 0.05, i % 4 ? 0x50575f : TC.GOLD_D, Math.cos(a) * TT_R * 0.55, 0, Math.sin(a) * TT_R * 0.55, 0, -a);
  }
  b.cyl(0.42, 0.42, 0.008, TC.GOLD, 0, 0, 0, 16);                           // hub medallion
  b.cyl(0.3, 0.3, 0.01, 0x2b3038, 0, 0.002, 0, 16);
  // two wheel guide strips (where a car's tyres sit, along local z)
  for (const x of [-0.62, 0.62]) b.box(0.3, 0.006, 2.9, 0x2f343b, x, 0.001, 0);
});
const ttLedGeo = (odd) => geo(`tt|led|${odd}`, (b) => {
  const n = 32;
  for (let i = odd; i < n; i += 2) {
    const a = (i / n) * PI * 2;
    b.box(0.12, 0.02, 0.07, 0xffffff, Math.cos(a) * (TT_R + 0.22), 0.04, Math.sin(a) * (TT_R + 0.22), 0, -a);
  }
});
export function createTurntable() {
  const group = new THREE.Group();
  group.add(mesh(ttBaseGeo(), litMat, { cast: false, receive: true }));
  const leds = [0, 1].map((o) => { const m = new THREE.Mesh(ttLedGeo(o), LAMP.off); group.add(m); return m; });
  const platform = new THREE.Group();
  platform.position.y = TT_H;
  platform.add(mesh(ttDeckGeo(), litMat, { cast: false, receive: true }));
  group.add(platform);
  let glow = false, t = 0;
  function setAngle(a) { platform.rotation.y = a || 0; }
  function setGlow(on) {
    glow = !!on;
    if (!glow) for (const m of leds) m.material = LAMP.off;
  }
  function update(dt = 0.016) {
    t += dt;
    if (glow) {
      const k = Math.floor(t * 5) % 2;
      leds[0].material = k ? LAMP.gold : LAMP.warm;
      leds[1].material = k ? LAMP.warm : LAMP.gold;
    }
  }
  return { group, platform, setAngle, setGlow, update };
}

// ================================================================ shared bits for the buildings below
/** Corrugated steel sheet wall along local x (length len, height h, thickness t), ribs on the +z face ('in'),
 *  the -z face ('out') or both. Bottom centre at the current Builder origin. */
function corrugated(b, len, h, t, c1, c2, ribs = 'in') {
  b.box(len, h, t, c1, 0, 0, 0);
  const n = Math.max(1, Math.floor(len / 0.2));
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * (len / n);
    if (ribs !== 'out') b.box(0.07, h - 0.04, 0.03, c2, x, 0.02, t / 2 + 0.015);
    if (ribs !== 'in') b.box(0.07, h - 0.04, 0.03, c2, x, 0.02, -t / 2 - 0.015);
  }
}
/** Traffic cone. */
function cone(b, x, z, s = 1) {
  b.box(0.3 * s, 0.04 * s, 0.3 * s, 0xe8622c, x, 0, z);
  b.cyl(0.035 * s, 0.13 * s, 0.42 * s, 0xf2813a, x, 0.04 * s, z, 8);
  b.cyl(0.085 * s, 0.1 * s, 0.07 * s, TC.WHITE, x, 0.18 * s, z, 8);
}
/** Red jerry can (0.3 wide x 0.42 tall x 0.14 deep). */
function jerryCan(b, x, z, ry = 0, c = 0xc93b30) {
  b.push(x, 0, z, ry);
  b.box(0.3, 0.38, 0.14, c, 0, 0, 0);
  b.box(0.22, 0.04, 0.12, mixHex(c, 0x000000, 0.2), 0, 0.38, 0);
  b.box(0.06, 0.08, 0.06, TC.STEEL_DD, 0.1, 0.38, 0);
  b.box(0.12, 0.06, 0.03, mixHex(c, 0x000000, 0.25), -0.05, 0.4, 0);
  b.pop();
}
/** Hanging chain: n links straight down from (x, y, z) on a wall face (+z out of the wall). */
function chain(b, x, y, z, n, c = TC.STEEL_D) {
  b.box(0.06, 0.06, 0.12, TC.STEEL_DD, x, y, z - 0.04);                   // hook
  for (let i = 0; i < n; i++) b.box(i % 2 ? 0.025 : 0.07, 0.1, i % 2 ? 0.07 : 0.025, i % 2 ? c : mixHex(c, 0xffffff, 0.2), x, y - 0.1 - i * 0.085, z);
}
/** Coiled strap / cable hanging on a wall: a short fat cylinder facing +z. */
function coil(b, x, y, z, r, c) {
  b.cyl(r, r, 0.1, c, x, y, z - 0.05, 12, R90);
  b.cyl(r * 0.55, r * 0.55, 0.11, mixHex(c, 0x000000, 0.45), x, y, z - 0.055, 12, R90);
  b.box(0.05, 0.08, 0.1, TC.STEEL_DD, x, y + r - 0.02, z - 0.05);
}
const polyMat = new THREE.MeshLambertMaterial({ color: 0xe6f4fa, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });

// ================================================================ tow shed (levels 1..3), WORLD coordinates
// A steel carport over the truck's home spot (RESCUE.truck.home): corrugated back wall and east wall (the garage
// hall stands right behind it), open west side towards the alley so the cab door can be reached, clear
// polycarbonate roof on a steel frame (the camera sees the truck through it), sign on top of the back wall.
// Level 2 (heavy wrecker): amber beacons on the front posts, gantry hoist, winch-cable reel, wheel dollies.
// Level 3 (dispatcher): dispatch desk with radio + screens, radio mast with a blinking light, satellite dish.
// Returns a Group (also has .group / .update for callers that expect the { group, update } shape).
function towShedGeo(level) {
  return geo(`towShed|${level}`, (b) => {
    const PL = PROPERTIES.tow.plot, H = 2.6, T = 0.25, RY = 2.62;
    const x0 = PL.minX, x1 = PL.maxX, z0 = PL.minZ, z1 = PL.maxZ, cx = (x0 + x1) / 2;
    const home = RESCUE.truck.home;
    const WALL = 0x7d8f99, RIB = 0x93a4ad, FRAME = TC.NAVY_D;
    // floor slab, bay box, front hazard edge, oil stains
    b.box(x1 - x0, 0.04, z1 - z0, 0xbcb6aa, cx, 0, (z0 + z1) / 2);
    const bx0 = home.x - 1.08, bx1 = home.x + 1.08, bz0 = home.z - 2.05;
    b.box(0.08, 0.006, z1 - 0.15 - bz0, TC.MUSTARD, bx0, 0.04, (bz0 + z1 - 0.15) / 2);
    b.box(0.08, 0.006, z1 - 0.15 - bz0, TC.MUSTARD, bx1, 0.04, (bz0 + z1 - 0.15) / 2);
    b.box(bx1 - bx0 + 0.08, 0.006, 0.08, TC.MUSTARD, home.x, 0.04, bz0);
    for (let i = 0, n = 11; i < n; i++) b.box((x1 - x0) / n, 0.006, 0.18, i % 2 ? P.hazardB : P.hazardA, x0 + (i + 0.5) * (x1 - x0) / n, 0.04, z1 - 0.1);
    for (const [x, z, r] of [[home.x + 0.2, home.z + 0.9, 0.32], [home.x - 0.3, home.z - 0.6, 0.22], [home.x + 0.5, home.z - 1.5, 0.18]]) b.cyl(r, r, 0.004, 0x8d877c, x, 0.04, z, 9);
    // back wall (inner ribs, hazard band at the foot, mustard cap) + east wall
    b.push(cx, 0.04, z0 + T / 2, 0); corrugated(b, x1 - x0, H - 0.04, T, WALL, RIB, 'in'); b.pop();
    for (let i = 0, n = 12; i < n; i++) b.box((x1 - x0) / n, 0.42, 0.03, i % 2 ? P.hazardB : P.hazardA, x0 + (i + 0.5) * (x1 - x0) / n, 0.04, z0 + T + 0.02);
    const ez0 = z0 + T, ez1 = z1 - 0.1;
    b.push(x1 - T / 2, 0.04, (ez0 + ez1) / 2, -R90); corrugated(b, ez1 - ez0, H - 0.04, T, WALL, RIB, 'in'); b.pop();
    b.box(0.03, 0.42, ez1 - ez0, P.hazardA, x1 - T - 0.015, 0.04, (ez0 + ez1) / 2);
    b.box(x1 - x0 + 0.1, 0.1, T + 0.1, TC.MUSTARD, cx, H, z0 + T / 2);
    b.box(T + 0.1, 0.1, ez1 - ez0, TC.MUSTARD, x1 - T / 2, H, (ez0 + ez1) / 2);
    // posts: three along the open west side, one at the east front corner
    const postZ = [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1];
    for (const z of postZ) { b.box(0.26, 0.04, 0.26, TC.STEEL_DD, x0 + 0.1, 0.04, z); b.box(0.14, RY - 0.04, 0.14, FRAME, x0 + 0.1, 0.04, z); }
    b.box(0.26, 0.04, 0.26, TC.STEEL_DD, x1 - 0.12, 0.04, z1 - 0.1); b.box(0.16, RY - 0.04, 0.16, FRAME, x1 - 0.12, 0.04, z1 - 0.1);
    for (const z of postZ) for (let k = 0; k < 3; k++) b.box(0.15, 0.12, 0.15, k % 2 ? P.hazardB : P.hazardA, x0 + 0.1, 0.1 + k * 0.12, z);   // bump guards
    // roof frame (the clear sheets are a separate transparent mesh)
    b.box(x1 - x0 + 0.1, 0.22, 0.12, TC.MUSTARD, cx, RY - 0.06, z1 - 0.04);                  // front fascia
    b.box(x1 - x0 + 0.1, 0.12, 0.12, FRAME, cx, RY, z0 + 0.06);
    for (const x of [x0 + 0.06, x1 - 0.06]) b.box(0.12, 0.14, z1 - z0, FRAME, x, RY, (z0 + z1) / 2);
    for (let z = z0 + 1.1; z < z1 - 0.5; z += 1.1) b.box(x1 - x0, 0.04, 0.05, TC.STEEL, cx, RY + 0.1, z);   // purlins
    // back wall kit: tyre stack + cones in the west corner, chains, straps, lamp
    const bz = z0 + T + 0.35;
    for (let i = 0; i < 3; i++) tireFlat(b, x0 + 0.45, 0.04 + i * 0.2, bz, 0.3, 0.2);
    for (let i = 0; i < 3; i++) { b.push(0, 0.04 + i * 0.08, 0); cone(b, x0 + 1.05, bz - 0.05); b.pop(); }   // stacked cones
    chain(b, cx - 0.35, 1.95, z0 + T + 0.03, 9); chain(b, cx - 0.1, 1.95, z0 + T + 0.03, 7);
    coil(b, cx + 0.35, 1.5, z0 + T + 0.08, 0.2, TC.MUSTARD);
    coil(b, cx + 0.8, 1.55, z0 + T + 0.08, 0.17, 0xe8622c);
    b.box(0.08, 0.08, 0.6, TC.STEEL_DD, cx, 2.25, z0 + T + 0.3);                              // lamp bracket
    b.cyl(0.07, 0.3, 0.2, TC.MUSTARD, cx, 2.05, z0 + T + 0.55, 8);
    // east wall kit: tool board + extinguisher (+ jerry cans unless the reel takes the corner)
    // (east wall frame: local x = world z, local +z points into the shed)
    b.push(x1 - T, 0.04, 0, -R90);
    b.box(1.1, 0.8, 0.04, TC.WOOD_D, -2.6, 1.15, 0.02);
    for (const [lx, ly, c, w, h] of [[-2.95, 1.35, TC.CORAL, 0.06, 0.4], [-2.8, 1.4, TC.STEEL, 0.05, 0.36], [-2.62, 1.3, TC.MUSTARD, 0.08, 0.3], [-2.4, 1.6, TC.STEEL_D, 0.18, 0.06], [-2.25, 1.25, TC.TEAL, 0.07, 0.34]]) b.box(w, h, 0.04, c, lx, ly, 0.06);
    b.box(0.12, 0.05, 0.16, TC.STEEL_DD, -3.9, 0.7, 0.08);                                     // extinguisher on a bracket
    b.cyl(0.09, 0.09, 0.42, 0xd8403a, -3.9, 0.75, 0.13, 8); b.box(0.08, 0.1, 0.1, TC.RUBBER, -3.9, 1.17, 0.13);
    b.pop();
    if (level < 2) { jerryCan(b, x1 - T - 0.3, bz - 0.05, 0.1); jerryCan(b, x1 - T - 0.62, bz - 0.08, -0.15, 0x3f8f5a); }
    if (level >= 2) {
      // gantry I-beam across the back with a chain block, supported by the mid post and the east wall
      const gz = home.z - 1.55;
      b.box(x1 - x0 - 0.2, 0.16, 0.1, TC.CORAL, cx, 2.35, gz);
      b.box(x1 - x0 - 0.2, 0.03, 0.22, TC.CORAL_D, cx, 2.33, gz); b.box(x1 - x0 - 0.2, 0.03, 0.22, TC.CORAL_D, cx, 2.5, gz);
      b.box(0.26, 0.2, 0.22, TC.MUSTARD, home.x + 0.4, 2.13, gz);                          // chain block
      for (let i = 0; i < 6; i++) b.box(0.03, 0.08, i % 2 ? 0.05 : 0.02, TC.STEEL_D, home.x + 0.4, 2.05 - i * 0.07, gz);
      b.box(0.08, 0.1, 0.05, TC.STEEL_DD, home.x + 0.4, 1.6, gz);
      // big winch-cable reel on a stand (east back corner)
      const rx = x1 - T - 0.42, rz = bz;
      for (const s of [-1, 1]) b.box(0.06, 0.6, 0.5, TC.STEEL_DD, rx + s * 0.26, 0.04, rz);
      b.cyl(0.36, 0.36, 0.06, TC.CORAL, rx - 0.22, 0.6, rz, 14, 0, 0, R90);
      b.cyl(0.36, 0.36, 0.06, TC.CORAL, rx + 0.16, 0.6, rz, 14, 0, 0, R90);
      b.cyl(0.27, 0.27, 0.38, 0x3a3f46, rx - 0.19, 0.6, rz, 14, 0, 0, R90);
      // wheel dollies stacked along the east wall + jerry cans further forward
      for (let i = 0; i < 2; i++) {
        const dz = home.z + 0.2 + i * 0.75;
        b.box(0.36, 0.06, 0.62, TC.MUSTARD, x1 - T - 0.24, 0.04, dz);
        for (const s of [-1, 1]) b.cyl(0.06, 0.06, 0.05, TC.RUBBER, x1 - T - 0.24 + s * 0.13, 0.04, dz + s * 0.22, 6);
        b.box(0.36, 0.06, 0.62, TC.MUSTARD_D, x1 - T - 0.24, 0.16, dz);
      }
      jerryCan(b, x1 - T - 0.16, home.z + 1.85, R90); jerryCan(b, x1 - T - 0.16, home.z + 2.2, R90, 0x3f8f5a);
    }
    if (level >= 3) {
      // dispatch desk in the back middle (dispatcher sits facing the back wall, screens + radio on the desk)
      const dx = cx - 0.05, dz = z0 + T + 0.3;
      b.box(1.1, 0.06, 0.5, TC.WOOD_L, dx, 0.74, dz);
      for (const s of [-1, 1]) b.box(0.06, 0.7, 0.44, TC.STEEL_DD, dx + s * 0.5, 0.04, dz);
      b.box(0.3, 0.2, 0.22, TC.DARK, dx - 0.3, 0.8, dz - 0.05); b.box(0.24, 0.05, 0.02, 0x5fbf6a, dx - 0.3, 0.92, dz + 0.065);
      b.box(0.02, 0.4, 0.02, TC.STEEL, dx - 0.4, 1.0, dz - 0.1);                                 // radio antenna
      for (const s of [-1, 1]) { b.box(0.38, 0.28, 0.04, TC.DARK, dx + 0.12 + s * 0.2, 0.96, dz - 0.15, -0.1, s * -0.2); b.box(0.04, 0.16, 0.04, TC.STEEL_DD, dx + 0.12 + s * 0.2, 0.8, dz - 0.15); }
      b.box(0.36, 0.05, 0.36, TC.CORAL, dx, 0.46, dz + 0.5); b.box(0.06, 0.42, 0.06, TC.STEEL_DD, dx, 0.04, dz + 0.5);   // stool
      b.box(0.36, 0.3, 0.05, TC.CORAL, dx, 0.5, dz + 0.68);
      // radio mast on the back-west corner (lattice, tapering) + satellite dish on the back wall
      const mx = x0 + 0.3, mz = z0 + T / 2, mh = 4.2;
      for (let y = 0; y < mh; y += 0.5) {
        const w0 = 0.34 - (y / mh) * 0.2;
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.04, 0.5, 0.04, y % 1 < 0.25 ? TC.RED : TC.WHITE, mx + sx * w0 / 2, H + y, mz + sz * w0 / 2);
        b.box(w0, 0.03, 0.03, TC.STEEL, mx, H + y + 0.25, mz - w0 / 2); b.box(0.03, 0.03, w0, TC.STEEL, mx - w0 / 2, H + y + 0.25, mz);
      }
      b.box(0.03, 0.9, 0.03, TC.STEEL, mx, H + mh, mz);
      for (const y of [0.6, 1.4]) b.box(0.5, 0.03, 0.03, TC.STEEL, mx, H + mh - y, mz);
      b.push(x1 - 0.7, H + 0.1, z0 + 0.15, -0.5);
      b.box(0.08, 0.35, 0.08, TC.STEEL_DD, 0, 0, 0);
      b.cyl(0.38, 0.18, 0.12, TC.WHITE, 0, 0.42, 0.05, 12, -1.0);
      b.box(0.03, 0.3, 0.03, TC.STEEL_DD, 0, 0.5, 0.25, -0.6);
      b.pop();
    }
  });
}
function towSignTex(level) {
  return signTex('TOW & RESCUE', { bg: TC.MUSTARD, fg: TC.NAVY, shadow: TC.CREAM_L, border: TC.NAVY, size: 0.46,
    sub: level >= 3 ? '24/7 DISPATCH' : level >= 2 ? 'HEAVY DUTY' : null, subColor: TC.CORAL_D });
}
export function createTowShed(level = 1) {
  level = Math.max(1, Math.min(3, level | 0 || 1));
  const PL = PROPERTIES.tow.plot, cx = (PL.minX + PL.maxX) / 2;
  const group = new THREE.Group();
  group.userData.world = true;
  group.userData.centre = plotCentre(PL);
  group.add(mesh(towShedGeo(level), litMat, { cast: true, receive: true }));
  // solids (world boxes): back wall + kit in front of it, east wall, the posts of the open west side
  const T = 0.25, cxx = cx, home = RESCUE.truck.home;
  group.userData.solids = [
    { minX: PL.minX, maxX: PL.maxX, minZ: PL.minZ, maxZ: PL.minZ + T + 0.05 },
    { minX: PL.minX, maxX: PL.minX + 1.3, minZ: PL.minZ, maxZ: PL.minZ + T + 0.65 },
    { minX: PL.maxX - T, maxX: PL.maxX, minZ: PL.minZ, maxZ: PL.maxZ - 0.02 },
    { minX: PL.minX, maxX: PL.minX + 0.2, minZ: (PL.minZ + PL.maxZ) / 2 - 0.1, maxZ: (PL.minZ + PL.maxZ) / 2 + 0.1 },
    { minX: PL.minX, maxX: PL.minX + 0.2, minZ: PL.maxZ - 0.2, maxZ: PL.maxZ },
  ];
  if (level >= 2) group.userData.solids.push({ minX: PL.maxX - T - 0.75, maxX: PL.maxX, minZ: PL.minZ, maxZ: PL.minZ + T + 0.6 });
  if (level >= 3) group.userData.solids.push({ minX: cxx - 0.62, maxX: cxx + 0.52, minZ: PL.minZ, maxZ: Math.min(home.z - 1.85, PL.minZ + T + 0.6) });
  // clear polycarbonate roof sheets
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(PL.maxX - PL.minX - 0.1, PL.maxZ - PL.minZ - 0.1), polyMat);
  roof.rotation.x = -R90; roof.position.set(cx, 2.86, (PL.minZ + PL.maxZ) / 2); roof.renderOrder = 3;
  group.add(roof);
  const sign = roofSign(towSignTex(level), 3.0, 0.75, { board: TC.NAVY, bulbs: level >= 2, tilt: -0.2 });
  sign.position.set(cx, 2.72, PL.minZ + 0.12);
  group.add(sign);
  // lamp glow under the back-wall shade
  const lamp = new THREE.Mesh(unitBox, LAMP.warm);
  lamp.scale.set(0.3, 0.03, 0.3); lamp.position.set(cx, 2.04, PL.minZ + 0.25 + 0.55);
  group.add(lamp);
  const anim = [];
  let t = Math.random() * 3;
  if (level >= 2) {
    // amber beacons on the two front posts, rotating flash
    for (const x of [PL.minX + 0.1, PL.maxX - 0.12]) {
      const bcn = new THREE.Mesh(unitBox, LAMP.amberDim);
      bcn.scale.set(0.16, 0.14, 0.16); bcn.position.set(x, 2.95, PL.maxZ - 0.1);
      group.add(bcn);
      anim.push((tt) => { const on = (tt * 2.4 + x) % 1 < 0.45; bcn.material = on ? LAMP.amber : LAMP.amberDim; bcn.rotation.y = tt * 5; });
    }
  }
  if (level >= 3) {
    const red = new THREE.Mesh(unitBox, LAMP.red);
    red.scale.set(0.12, 0.12, 0.12); red.position.set(PL.minX + 0.3, 2.6 + 4.2 + 0.95, PL.minZ + 0.12);
    group.add(red);
    anim.push((tt) => { red.visible = tt % 1.6 < 0.5; });
    // dispatch screens glow (map + call list)
    const scr = canvasTex('towScreens', 128, 64, (g) => {
      g.fillStyle = '#16323a'; g.fillRect(0, 0, 128, 64);
      g.strokeStyle = '#4fd1a5'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 50); g.lineTo(30, 20); g.lineTo(52, 40); g.stroke();
      g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(30, 20, 5, 0, 7); g.fill();
      g.fillStyle = '#f6c453'; for (let i = 0; i < 4; i++) g.fillRect(72, 10 + i * 12, 44 - i * 6, 6);
    });
    const sf = face(scr, 0.72, 0.22);
    sf.position.set(cx - 0.05 + 0.12, 1.08, PL.minZ + 0.25 + 0.3 - 0.12);
    sf.rotation.x = -0.1;
    group.add(sf);
  }
  function update(dt = 0.016) { t += dt; for (const a of anim) a(t); }
  update(0);
  group.update = update;
  group.group = group;
  return group;
}

// ================================================================ car wash: see world/wash.js, world/wash-kiosk.js
export { createWashArches } from './world/wash.js';
export { createWashKiosk } from './world/wash-kiosk.js';

// ================================================================ lounge annex: see world/lounge.js
export { createLoungeAnnex } from './world/lounge.js';

// ================================================================ paint shop: see world/paint-hall.js, paint-tank.js, booth.js, paint-feed.js
export { createPaintTank } from './world/paint-tank.js';
export { createSprayBooth } from './world/booth.js';
export { createPaintFeed } from './world/paint-feed.js';

export { createPaintHall } from './world/paint-hall.js';

// ================================================================ STUBS (replaced one by one below this line)
const stubMat = new THREE.MeshLambertMaterial({ color: 0xbbbbbb });
function slab(w, h, d, x = 0, z = 0) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stubMat); m.position.set(x, h / 2, z); m.castShadow = true; g.add(m); return g; }
function station(w, d) { const group = slab(w, 1.6, d); const partAnchor = new THREE.Object3D(); partAnchor.position.set(0, 0.9, d / 2 + 0.05); group.add(partAnchor); return { group, partAnchor, setProgress: noop, update: noop }; }
export function createVipHall() { return { group: new THREE.Group(), update: noop }; }
export function createVipBar() { return slab(2, 1.1, 0.8); }
export function createGoldLift() { const group = slab(1.9, 0.02, 3.2); const platform = new THREE.Object3D(); group.add(platform); return { group, platform, setHeight: noop, setLight: noop, update: noop }; }
export function createPremiumCabinet() { return station(2.2, 1.2); }
export function createRedCarpet() { return slab(1.2, 0.02, 5.4); }
export function createPaparazziWall() { return slab(3, 2.2, 0.2); }
export function createHostStand() { return slab(0.6, 1.1, 0.5); }
