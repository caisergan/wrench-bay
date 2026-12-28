// The battery, engine and paint stations (drawing, shadow shapes, moving bits); stations.js puts them together.
// Same frame as there: 2.2 x 1.2, back to the wall at z = -0.6, the counter with the pile of parts in front.
import * as THREE from 'three';
import { Sculpt } from './sculpt.js';
import { under } from './shade.js';
import { rectPts, ringPts } from './outline.js';
import { TONE, darker, lighter } from './color.js';
import { castBox, castRound, carton } from './stuff.js';
import { BLUE, LILAC, battery, boltPts, paintTin, shape, solid, kitPart } from './parts.js';

const DARK = 0x2b3037, plain = { r: 0, fade: 0 };
/** Pick-up counter: the pile of parts stands on it (y = 0.72, z = 0.32); the slot in its front holds the progress bar. */
export function counter(k, trim) {
  k.box(0.94, 0.1, 0.42, 0x1f2b35, 0, 0, 0.31, { r: 0.012, open: 'yY' });
  k.box(1.0, 0.57, 0.5, [darker(TONE.navy, 0.12), TONE.navy], 0, 0.07, 0.32, { r: 0.03, open: 'y', fade: 0.1 });
  for (const s of [-1, 1]) k.box(0.05, 0.5, 0.03, TONE.navySoft, s * 0.45, 0.1, 0.568, { r: 0.01, open: 'z', fade: 0.1 });
  k.box(0.86, 0.135, 0.02, 0x1b2731, 0, 0.3425, 0.567, { r: 0.008, open: 'z', fade: 0 });
  k.box(1.05, 0.04, 0.55, trim, 0, 0.625, 0.32, { r: 0.015, open: 'yY', fade: 0 });
  k.box(1.08, 0.06, 0.58, [0x9aa7b0, TONE.steel], 0, 0.66, 0.32, { r: 0.022, fade: 0 });
}
/** Base cabinet along the wall with a coloured lip and a worktop at y = 0.78. */
function backBench(k, lip, top) {
  k.box(2.08, 0.68, 0.44, [darker(TONE.navySoft, 0.35), TONE.navySoft], 0, 0, -0.345, { r: 0.025, open: 'yYz', fade: 0.15 });
  k.box(2.12, 0.045, 0.48, lip, 0, 0.67, -0.34, { r: 0.014, open: 'yYz', fade: 0 });
  k.box(2.16, 0.07, 0.52, [darker(top, 0.15), top], 0, 0.71, -0.335, { r: 0.022, open: 'y', fade: 0 });
}

// ------------------------------------------------------------------ battery: four on charge, the charger between them
const SLOTS = [-0.84, -0.47, 0.47, 0.84];
function batteryStation(k) {
  counter(k, BLUE); backBench(k, BLUE, TONE.steel);
  for (const x of SLOTS) k.at(x, 0.782, -0.3, 0, () => battery(k, 0.31, 0.24, 0.25));
  // charger: cream cabinet, blue hood, slanted front with a big gauge
  k.box(0.56, 0.62, 0.32, [darker(TONE.cream, 0.14), TONE.cream], 0, 0.78, -0.41, { r: 0.04, open: 'yz', fade: 0 });
  k.box(0.6, 0.12, 0.36, BLUE, 0, 1.38, -0.4, { r: 0.045, open: 'y', fade: 0 });
  k.at(0, 1.13, -0.215, 0, () => {
    k.box(0.44, 0.32, 0.1, TONE.navyDeep, 0, -0.16, 0, { r: 0.025, open: 'z', fade: 0 });
    k.drum(0.115, 0.03, TONE.paint, 0, 0.02, 0.055, { axis: 'z', seg: 12, r: 0 });
    k.extrude([[-0.016, 0], [0.016, 0], [0.004, 0.09], [-0.004, 0.09]], 0.008, TONE.coral, 0, -0.01, 0.071, { bevel: 0, rz: -0.6, fade: 0 });
  }, 1, -0.5);
  // clamps: red to plus, black to minus, one pair on each side, bridges to the outer batteries
  for (const s of [-1, 1]) for (const p of [0, 1]) {
    const c = p ? 0x2b323b : 0xe2564c, z = -0.38 + p * 0.09, x = s * 0.47 + (p ? 0.096 : -0.096);
    k.tube([[s * 0.27, 1.2 - p * 0.08, z], [s * 0.38, 1.24 - p * 0.05, z], [x, 1.2, -0.34], [x, 1.06, -0.34]], 0.018, c, 0, 0, 0, { sides: 4, bend: 0.07, bendN: 1, caps: false });
    k.box(0.05, 0.07, 0.07, c, x, 1.03, -0.34, { r: 0, open: 'y', fade: 0 });
  }
  for (const s of [-1, 1]) k.tube([[s * 0.566, 1.04, -0.335], [s * 0.6, 1.1, -0.335], [s * 0.71, 1.1, -0.335], [s * 0.744, 1.04, -0.335]], 0.016, 0xe2564c, 0, 0, 0, { sides: 4, bend: 0.03, bendN: 1, caps: false });
  // the bolt sign on its hood, leaning back so that it shows from above (and stays below the lamp on the wall)
  k.at(0, 1.72, -0.4, 0, () => {
    k.extrude(rectPts(0.5, 0.46, 0.09), 0.06, darker(BLUE, 0.2), 0, 0, -0.03, { bevel: 0.014, n: 2, fade: 0 });
    k.extrude(boltPts(0.38), 0.03, TONE.mustard, 0, 0, 0.034, { bevel: 0.01, fade: 0 });
  }, 1, -0.45);
  // on the floor: a jump starter on its trolley, a flat battery waiting for the charger
  k.at(0.86, 0, 0.3, 0, () => {
    k.box(0.32, 0.06, 0.32, TONE.iron, 0, 0.05, 0, { r: 0 }); for (const s of [-1, 1]) k.drum(0.075, 0.05, TONE.rubber, s * 0.19, 0.075, -0.08, { seg: 9, r: 0 });
    k.box(0.3, 0.3, 0.26, [TONE.coralDeep, TONE.coral], 0, 0.11, 0.01, { r: 0.035, open: 'y', fade: 0 }); k.box(0.2, 0.012, 0.1, TONE.navyDeep, 0, 0.405, 0.04, { r: 0.004, open: 'y', fade: 0 });
    k.tube([[-0.14, 0.1, -0.16], [-0.14, 0.72, -0.2], [0.14, 0.72, -0.2], [0.14, 0.1, -0.16]], 0.018, TONE.steel, 0, 0, 0, { sides: 4, bend: 0.05, bendN: 1, caps: false });
  });
  k.at(-0.84, 0, 0.3, 0.25, () => battery(k, 0.36, 0.28, 0.27, { c: 0x6d7f8d }));
}
const LEDS = [...[0, 1, 2, 3].map((i) => [-0.135 + i * 0.09, 1.022, -0.112, 0.055, 0.04, 0.03]), ...SLOTS.map((x) => [x, 1.026, -0.23, 0.06, 0.03, 0.05])];
const LED = { off: 0x35505c, green: 0x7dffa0, red: 0xff5a4a, amber: 0xffc24a };

// ------------------------------------------------------------------ engine: hoist over the bench, a block on the stand
function engineStation(k) {
  const G = TONE.mustard, C = TONE.coral;
  counter(k, C); backBench(k, C, TONE.wood);
  // the block being rebuilt: open bores with bright pistons, sump and pulley
  k.at(-0.58, 0.78, -0.33, 0, () => {
    k.box(0.5, 0.07, 0.26, TONE.iron, 0, 0, 0, { r: 0.015, open: 'yY', fade: 0 });
    k.box(0.62, 0.27, 0.34, [darker(C, 0.22), C], 0, 0.06, 0, { r: 0.035, open: 'y', fade: 0 }); k.box(0.54, 0.02, 0.26, TONE.steel, 0, 0.326, 0, { r: 0.006, open: 'y', fade: 0 });
    for (let i = 0; i < 3; i++) { k.cyl(0.074, 0.074, 0.005, TONE.navyDeep, -0.17 + i * 0.17, 0.346, 0, { seg: 9, r: 0, fade: 0 }); k.cyl(0.055, 0.055, [0.05, 0.025, 0.09][i], 0xe3e9ec, -0.17 + i * 0.17, 0.35, 0, { seg: 8, r: 0, fade: 0 }); }
    for (let i = 0; i < 3; i++) k.box(0.075, 0.07, 0.05, TONE.steelDark, -0.17 + i * 0.17, 0.165, 0.185, { r: 0, open: 'z', fade: 0 });
  });
  // vice and a tin of bolts on the right of the bench
  k.box(0.2, 0.13, 0.18, 0x4f86b5, 0.72, 0.78, -0.34, { r: 0.025, open: 'y' }); k.box(0.2, 0.13, 0.07, 0x4f86b5, 0.72, 0.78, -0.17, { r: 0.018, open: 'y' }); k.tube([[0.72, 0.85, -0.14], [0.72, 0.85, -0.03]], 0.02, TONE.steel, 0, 0, 0, { sides: 5 });
  k.cyl(0.075, 0.07, 0.1, TONE.teal, 0.42, 0.78, -0.42, { seg: 8, r: 0 }); k.cyl(0.06, 0.06, 0.006, 0x8b979f, 0.42, 0.88, -0.42, { seg: 6, r: 0, fade: 0 });
  // hoist: two A-frames, a beam, the trolley
  for (const s of [-1, 1]) {
    for (const [z, rx] of [[-0.52, 0.11], [-0.1, -0.11]]) k.box(0.09, 1.93, 0.09, [darker(G, 0.12), G], s * (z < -0.3 ? 1.03 : 1.022), 0.03, z, { r: 0.02, open: 'yY', rx, fade: 0 });
    k.box(0.15, 0.06, 0.62, TONE.iron, s * 1.03, 0, -0.29, { r: 0.018, open: 'y' }); k.box(0.05, 0.06, 0.3, darker(G, 0.12), s * 1.026, 0.92, -0.31, { r: 0, open: 'zZ', fade: 0 });
  }
  k.box(2.2, 0.15, 0.15, [darker(G, 0.12), G], 0, 1.93, -0.31, { r: 0.03, fade: 0 });
  k.box(0.22, 0.15, 0.24, TONE.navySoft, 0.3, 1.845, -0.31, { r: 0.025, fade: 0 });
  // floor: gears in a wash tub, a carton of gaskets
  k.lathe([[0.17, 0], [0.225, 0.26], [0.19, 0.26], [0.18, 0.19]], TONE.teal, -0.84, 0, 0.3, { seg: 11, fade: 0.2 }); k.lathe([[0.183, 0.19], [0, 0.19]], 0x2c4a57, -0.84, 0, 0.3, { seg: 11, fade: 0 });
  k.extrude(ringPts(8, 0.14, { inner: 0.105 }), 0.06, TONE.steel, -0.86, 0.2, 0.29, { flat: true, rx: 0.3, bevel: 0.01 }); k.cyl(0.05, 0.05, 0.03, C, -0.86, 0.262, 0.312, { seg: 7, r: 0, rx: 0.3 });
  carton(k, 0.84, 0, 0.3, 0.38, 0.26, 0.34, { ry: -0.15, label: C });
}
/** Chain and hook with an engine hanging from it; the origin is where the chain leaves the trolley. */
function hoist(k) {
  for (let i = 0; i < 3; i++) k.box(i % 2 ? 0.018 : 0.045, 0.085, i % 2 ? 0.045 : 0.018, i % 2 ? TONE.steelDark : TONE.steel, 0, -0.08 - i * 0.075, 0, plain);
  k.box(0.09, 0.09, 0.06, TONE.coral, 0, -0.31, 0, { r: 0.018, fade: 0 });
  for (const s of [-1, 1]) k.tube([[0, -0.3, 0], [s * 0.17, -0.53, 0]], 0.012, TONE.iron, 0, 0, 0, { sides: 4, caps: false });
}

// ------------------------------------------------------------------ paint: two shelves and an open top full of tins
const PAINTS = [TONE.coral, TONE.teal, TONE.mustard, 0x5aa9e6, 0x8fd1b0, 0xee8c3a, 0xe98fb0, TONE.cream, 0x7c70b8];
function paintStation(k) {
  counter(k, LILAC);
  const w = 2.14, z0 = -0.55, z1 = -0.15, zc = -0.35, levels = [0.09, 0.71, 1.33], P = darker(LILAC, 0.18);
  for (const s of [-1, 1]) for (const z of [z0, z1]) k.box(0.075, 1.4, 0.075, P, s * (w / 2 - 0.04), 0, z, { r: 0.018, open: 'y' });
  for (const y of levels) { k.box(w - 0.04, 0.05, 0.42, P, 0, y, zc, { r: 0.012, open: y < 0.5 ? 'yz' : 'z' }); k.box(w + 0.02, 0.085, 0.04, LILAC, 0, y - 0.01, z1 + 0.03, { r: 0.014, open: 'z', fade: 0 }); }
  k.box(w - 0.1, 0.56, 0.03, darker(LILAC, 0.45), 0, 0.76, -0.56, { r: 0, open: 'yYz', fade: 0 });
  let n = 0; const tin = (x, y, o) => paintTin(k, x, y + 0.052, zc + 0.02, 0.135, 0.27, PAINTS[n++ % PAINTS.length], { seg: 7, ...o });
  for (const s of [-1, 1]) tin(s * 0.84, levels[0], { plain: true });
  k.shaded(under({ y: 1.33, h: 0.55, k: 0.35, maxZ: -0.05 }), () => { for (let i = 0; i < 6; i++) tin(-0.85 + i * 0.34, levels[1], { plain: true }); });
  // the open top: tins with their lids, one open pot, brushes in a jar
  for (const x of [-0.85, -0.53, 0.18, 0.5, 0.82]) tin(x, levels[2], { lid: x !== 0.5 });
  k.lathe([[0.08, 0], [0.095, 0.2], [0.08, 0.2], [0.075, 0.12], [0, 0.12]], TONE.steel, -0.17, 1.382, -0.33, { seg: 9 });
  for (const [x, z, rz, rx, c] of [[-0.21, -0.35, 0.32, -0.1, TONE.coral], [-0.13, -0.32, -0.28, 0.1, TONE.mustard], [-0.17, -0.38, 0.02, -0.3, 0x5aa9e6]]) k.at(x, 1.46, z, 0, () => { k.box(0.035, 0.3, 0.025, TONE.woodLight, 0, 0, 0, { r: 0, open: 'yY' }); k.box(0.1, 0.06, 0.04, TONE.steel, 0, 0.29, 0, { r: 0, fade: 0 }); k.box(0.094, 0.13, 0.034, [c, c], 0, 0.345, 0, { r: 0.014, open: 'y', taper: 0.8, fade: 0 }); }, 1, rx, rz);
  // shaker: a navy cabinet with an open clamp on top, the tin in it is the moving part
  k.box(0.38, 0.56, 0.4, [TONE.navyDeep, TONE.navy], 0.86, 0, 0.29, { r: 0.035, open: 'y', fade: 0 }); k.box(0.4, 0.045, 0.42, LILAC, 0.86, 0.555, 0.29, { r: 0.015, fade: 0 });
  for (const s of [-1, 1]) k.box(0.045, 0.44, 0.07, TONE.steel, 0.86 + s * 0.165, 0.59, 0.24, { r: 0.012, open: 'y', fade: 0 });
  k.box(0.2, 0.1, 0.012, 0x1b2731, 0.86, 0.38, 0.492, { r: 0, open: 'z', fade: 0 }); for (const s of [-1, 1]) k.box(0.05, 0.05, 0.02, s < 0 ? 0x7ddb9a : TONE.coral, 0.86 + s * 0.05, 0.405, 0.502, { r: 0, open: 'z', fade: 0 });
  // drop cloth with an open pot and a roller
  k.extrude([[-0.23, -0.2, 0.06], [0.2, -0.24, 0.07], [0.24, 0.17, 0.06], [-0.19, 0.22, 0.08]], 0.014, 0xeadfc8, -0.84, 0, 0.32, { flat: true, bevel: 0, n: 2 });
  for (const [x, z, r, c] of [[-0.98, 0.42, 0.05, TONE.coral], [-0.72, 0.18, 0.045, TONE.teal], [-0.68, 0.45, 0.035, TONE.mustard]]) k.cyl(r, r, 0.006, c, x, 0.014, z, { seg: 7, r: 0, fade: 0 });
  paintTin(k, -0.89, 0.014, 0.26, 0.12, 0.22, 0x5aa9e6, { lid: false });
  k.drum(0.036, 0.17, 0x5aa9e6, -0.72, 0.05, 0.33, { seg: 8 }); k.tube([[-0.72, 0.05, 0.34], [-0.72, 0.05, 0.56]], 0.014, TONE.coral, 0, 0, 0, { sides: 4 });
}
/** The shaking tin between its two clamp plates; origin = centre of the tin. */
function shaker(k) {
  paintTin(k, 0, -0.12, 0, 0.115, 0.23, LILAC, { seg: 10 });
  k.box(0.27, 0.03, 0.12, TONE.steelDark, 0, -0.152, 0, plain); k.box(0.27, 0.035, 0.1, TONE.iron, 0, 0.115, 0, { r: 0.01, fade: 0 }); k.cyl(0.03, 0.03, 0.05, TONE.coral, 0, 0.15, 0, { seg: 6, r: 0 });
}

export const DRAW_MORE = { battery: batteryStation, engine: engineStation, paint: paintStation };
export const CAST_MORE = {
  battery(k) {
    castBox(k, 0, 0.32, 0.96, 0.64, 0.46, 0.08); k.box(2.1, 0.7, 0.42, DARK, 0, 0, -0.35, { r: 0, open: 'yz' });
    for (const x of SLOTS) k.box(0.25, 0.2, 0.2, DARK, x, 0.785, -0.3, { r: 0, open: 'y' });
    k.box(0.5, 0.66, 0.28, DARK, 0, 0.8, -0.41, { r: 0, open: 'y' }); k.at(0, 1.72, -0.4, 0, () => k.box(0.42, 0.38, 0.02, DARK, 0, -0.19, 0, plain), 1, -0.45);
    k.box(0.26, 0.26, 0.22, DARK, 0.86, 0.12, 0.31, plain); k.box(0.28, 0.26, 0.2, DARK, -0.84, 0, 0.3, { ...plain, ry: 0.25 });
  },
  engine(k) {
    castBox(k, 0, 0.32, 0.96, 0.64, 0.46, 0.08); k.box(2.1, 0.7, 0.42, DARK, 0, 0, -0.35, { r: 0, open: 'yz' }); k.box(0.56, 0.28, 0.3, DARK, -0.58, 0.8, -0.33, { r: 0, open: 'y' });
    for (const s of [-1, 1]) for (const [z, rx] of [[-0.52, 0.11], [-0.1, -0.11]]) k.box(0.06, 1.9, 0.06, DARK, s * 1.026, 0.04, z, { r: 0, open: 'yY', rx });
    k.box(2.16, 0.11, 0.11, DARK, 0, 1.95, -0.31, plain); castRound(k, -0.84, 0.3, 0.19, 0.24); k.box(0.32, 0.22, 0.28, DARK, 0.84, 0, 0.3, { r: 0, open: 'y', ry: -0.15 });
  },
  paint(k) {
    castBox(k, 0, 0.32, 0.96, 0.64, 0.46, 0.08); k.box(2.0, 0.54, 0.014, DARK, 0, 0.77, -0.56, plain); for (const y of [0.09, 0.71, 1.33]) k.box(2.06, 0.036, 0.36, DARK, 0, y + 0.007, -0.35, plain);
    for (const x of [-0.85, -0.53, 0.18, 0.5, 0.82]) k.cyl(0.11, 0.11, 0.21, DARK, x, 1.385, -0.33, { seg: 6, r: 0 });
    k.box(0.33, 0.54, 0.35, DARK, 0.86, 0, 0.29, { r: 0, open: 'y' }); castRound(k, -0.89, 0.26, 0.11, 0.2);
  },
};

const ledGeo = new THREE.BoxGeometry(1, 1, 1), ledMat = new THREE.MeshBasicMaterial(), _m = new THREE.Matrix4(), LED_C = Object.fromEntries(Object.entries(LED).map(([k, v]) => [k, new THREE.Color(v)]));
/** Adds the moving bits to the station's group; returns move(t) or null. */
export const MOVE_MORE = {
  battery(group) {
    const leds = new THREE.InstancedMesh(ledGeo, ledMat, LEDS.length); let last = -1;
    LEDS.forEach(([x, y, z, w, h, d], i) => { leds.setMatrixAt(i, _m.makeScale(w, h, d).setPosition(x, y, z)); leds.setColorAt(i, LED_C.off); });
    leds.computeBoundingSphere(); group.add(leds);
    return (t) => {
      const step = Math.floor(t * 4); if (step === last) return; last = step;
      for (let i = 0; i < 4; i++) leds.setColorAt(i, step % 5 > i ? LED_C[i < 2 ? 'green' : i === 2 ? 'amber' : 'red'] : LED_C.off);
      for (let i = 0; i < 4; i++) leds.setColorAt(4 + i, Math.floor(step / 2 + i * 0.7) % 2 ? LED_C.green : LED_C.red);
      leds.instanceColor.needsUpdate = true;
    };
  },
  engine(group) {
    const chain = solid(shape('st-hoist', (k) => hoist(k))), load = kitPart('engine'); chain.position.set(0.3, 1.86, -0.31); load.position.y = -0.76; chain.add(load); group.add(chain);
    return (t) => { chain.rotation.x = Math.sin(t * 1.3) * 0.05; chain.rotation.z = Math.sin(t * 1.05 + 1) * 0.04; load.rotation.y = Math.sin(t * 0.8) * 0.3; };
  },
  paint(group) {
    const tin = solid(shape('st-shaker', shaker), { cast: false }); group.add(tin);
    return (t) => { const on = Math.sin(t * 0.9) > -0.3 ? 1 : 0; tin.position.set(0.86 + on * Math.sin(t * 38) * 0.012, 0.77 + on * Math.abs(Math.sin(t * 31)) * 0.015, 0.24); tin.rotation.z = on * Math.sin(t * 27) * 0.05; };
  },
};
