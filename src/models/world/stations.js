// The part stations of the pilot: the tyre rack with its balancer, the oil corner with barrel, tap and hand pump. Footprint
// 2.2 x 1.2, back to the wall at z = -0.6, the pick-up counter in front. Moving bits are meshes of their own, as before.
import * as THREE from 'three';
import { Sculpt } from './sculpt.js';
import { undersides, ground, under } from './shade.js';
import { rectPts } from './outline.js';
import { TONE, darker, lighter } from './color.js';
import { tyre, oilDrum, castBox, castRound } from './stuff.js';
import { shape, solid, dropPts } from './parts.js';

const R90 = Math.PI / 2;
/** Pick-up counter: the pile of parts stands on it (y = 0.72, z = 0.32); the slot in its front holds the progress bar. */
function counter(k, trim) {
  k.box(0.94, 0.1, 0.42, 0x1f2b35, 0, 0, 0.31, { r: 0.012, open: 'yY' });
  k.box(1.0, 0.57, 0.5, [darker(TONE.navy, 0.12), TONE.navy], 0, 0.07, 0.32, { r: 0.03, open: 'y', fade: 0.1 });
  for (const s of [-1, 1]) k.box(0.05, 0.5, 0.03, TONE.navySoft, s * 0.45, 0.1, 0.568, { r: 0.01, open: 'z', fade: 0.1 });
  k.box(0.86, 0.135, 0.02, 0x1b2731, 0, 0.3425, 0.567, { r: 0.008, open: 'z', fade: 0 });
  k.box(1.05, 0.04, 0.55, trim, 0, 0.625, 0.32, { r: 0.015, open: 'yY', fade: 0 });
  k.box(1.08, 0.06, 0.58, [0x9aa7b0, TONE.steel], 0, 0.66, 0.32, { r: 0.022, fade: 0 });
}
function tireStation(k) {
  counter(k, TONE.teal);
  // rack: four uprights, three levels of two rails; the tyres stand between the rails and show their faces
  const w = 2.1, z0 = -0.54, z1 = -0.17, levels = [0.1, 0.72, 1.33];
  for (const s of [-1, 1]) k.box(0.62, 0.34, 0.36, s < 0 ? 0xc99a66 : TONE.creamDeep, s * 0.68, 0.16, -0.36, { r: 0.02, open: 'y' });   // cartons with valves and weights
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [z0, z1]) k.box(0.075, 1.72, 0.075, TONE.teal, x, 0, z, { r: 0.018, open: 'y' });
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) k.box(0.05, 0.05, z1 - z0, TONE.tealDeep, x, 1.62, (z0 + z1) / 2, { r: 0.012, open: 'zZ' });
  levels.forEach((y) => { k.box(w - 0.1, 0.06, 0.05, TONE.tealDeep, 0, y, z0 + 0.02, { r: 0.014, open: 'xX' }); k.box(w - 0.02, 0.085, 0.05, TONE.mustard, 0, y - 0.01, z1 + 0.03, { r: 0.016 }); });
  const r = 0.262, zc = (z0 + z1) / 2 + 0.02, rims = [TONE.steel, 0xe4d3a4, TONE.steel, TONE.steel, 0x7f8c96, TONE.steel, TONE.steel, 0x7f8c96];
  const put = (x, y, i) => tyre(k, x, y + 0.03 + r, zc, { r, w: 0.2, axis: 'z', rim: rims[i], one: true, seg: 11 });
  k.shaded(under({ y: 1.33, h: 0.5, k: 0.3, maxZ: -0.1 }), () => { [-0.78, -0.26, 0.26, 0.78].forEach((x, i) => put(x, 0.72, i)); });
  [-0.78, -0.26, 0.26, 0.78].forEach((x, i) => put(x, 1.33, 3 + i));
  // a pile waiting on the left
  for (let i = 0; i < 3; i++) tyre(k, -0.81 + (i % 2) * 0.03, 0.09 + i * 0.18, 0.3 - (i % 2) * 0.02, { r: 0.245, w: 0.176, one: true, rim: i === 2 ? TONE.steel : null, seg: 12 });
  // wheel balancer on the right: cabinet, tilted screen, shaft towards the spinning wheel
  k.box(0.32, 0.6, 0.4, [TONE.coralDeep, TONE.coral], 0.92, 0, 0.3, { r: 0.04, open: 'y', fade: 0.12 }); k.box(0.36, 0.06, 0.44, 0x26313b, 0.92, 0, 0.3, { r: 0.018, open: 'y', fade: 0 });
  k.box(0.13, 0.36, 0.14, TONE.navySoft, 0.94, 0.58, 0.3, { r: 0.025, open: 'y' }); k.drum(0.03, 0.26, TONE.steel, 0.75, 0.95, 0.3, { seg: 8 }); k.drum(0.075, 0.12, TONE.navySoft, 0.885, 0.95, 0.3, { seg: 10 });
  k.at(0.95, 1.02, 0.24, 0, () => { k.box(0.24, 0.2, 0.05, TONE.navy, 0, 0, 0, { r: 0.02 }); k.box(0.18, 0.13, 0.012, 0xa5e6d2, 0, 0.035, 0.028, { r: 0.004, open: 'z', fade: 0 }); }, 1, -0.45);
}
function oilStation(k) {
  counter(k, TONE.mustard);
  // the barrel lying in its cradle, tap in front
  for (const s of [-1, 1]) {
    for (const z of [-0.56, -0.16]) k.tube([[s * 0.33, 0, z + (z < -0.3 ? -0.0 : 0.02)], [s * 0.33, 1.0, z < -0.3 ? -0.5 : -0.22]], 0.034, TONE.steelDark, 0, 0, 0, { sides: 6, caps: false });
    k.extrude([[-0.24, 0.96, 0.02], [0.24, 0.96, 0.02], [0.24, 1.14, 0.03], [0.12, 1.02, 0.08], [-0.12, 1.02, 0.08], [-0.24, 1.14, 0.03]], 0.07, TONE.steelDark, s * 0.33 - 0.035, 0, -0.36, { ry: R90, bevel: 0, back: true });
  }
  k.tube([[-0.33, 0.3, -0.18], [0.33, 0.3, -0.18]], 0.024, TONE.steelDark, 0, 0, 0, { sides: 5, caps: false });
  const Y = TONE.mustard, R = 0.31, e = 0.018, hl = 0.46;
  k.at(0, 1.33, -0.36, 0, () => k.lathe([[0, -hl + 0.03], [R - 0.04, -hl + 0.03], [R - 0.03, -hl], [R + e, -hl, 0.02], [R, -hl + 0.05], [R, -0.19], [R + e, -0.155, 0.03], [R, -0.12], [R, 0.12], [R + e, 0.155, 0.03], [R, 0.19], [R, hl - 0.05], [R + e, hl, 0.02], [R - 0.03, hl], [R - 0.04, hl - 0.03], [0, hl - 0.03]], Y, 0, 0, 0,
    { seg: 16, fade: 0, colors: (y, r) => (Math.abs(y) < 0.11 && r > R - 0.01 ? TONE.cream : r < R - 0.02 ? darker(Y, 0.14) : Y) }), 1, 0, -R90);
  k.extrude(dropPts(0.062), 0.02, TONE.navy, 0, 1.4, -0.075, { bevel: 0.004, rx: -0.42 });
  k.cyl(0.05, 0.05, 0.05, TONE.steel, 0, 1.63, -0.36, { seg: 8 });
  k.drum(0.034, 0.16, TONE.steel, -0.2, 1.1, -0.06, { axis: 'z', seg: 8 }); k.cyl(0.032, 0.026, 0.1, TONE.steel, -0.2, 1.03, 0.02, { seg: 8, r: 0 }); k.box(0.13, 0.035, 0.045, TONE.coral, -0.2, 1.145, 0.0, { r: 0.014 });
  // catch can under the tap, tray below everything
  k.box(0.72, 0.05, 0.44, 0x26313b, 0, 0, -0.34, { r: 0.015, open: 'y' });
  k.lathe([[0.1, 0.05], [0.13, 0.42, 0.012], [0.115, 0.42], [0.105, 0.36], [0, 0.36]], TONE.steel, -0.2, 0, -0.06, { seg: 11, fade: 0.2, colors: (y, r) => (r < 0.108 && y > 0.3 ? 0x3a2c1c : TONE.steel) });
  // drums left and right; the hand pump stands on the right one
  oilDrum(k, -0.78, -0.24, { c: 0x3b8f86, r: 0.285, h: 0.94, band: TONE.cream }); oilDrum(k, 0.78, -0.24, { c: TONE.mustardDeep, r: 0.285, h: 0.94, band: TONE.navy });
  k.cyl(0.028, 0.028, 0.5, TONE.steel, 0.78, 0.9, -0.24, { seg: 8, r: 0 }); k.cyl(0.07, 0.08, 0.05, TONE.navySoft, 0.78, 0.9, -0.24, { seg: 9 }); k.cyl(0.075, 0.075, 0.2, TONE.coral, 0.78, 1.36, -0.24, { seg: 10, r: 0.02, open: '' });
  k.tube([[0.8, 1.44, -0.24], [0.98, 1.44, -0.2], [1.0, 1.1, -0.12], [1.02, 0.62, 0.02]], 0.026, 0x2f3640, 0, 0, 0, { sides: 6, bend: 0.12 }); k.box(0.06, 0.16, 0.06, TONE.coral, 1.02, 0.5, 0.03, { r: 0.016 });
  // two jugs' worth of small cans on the left drum
  k.cyl(0.075, 0.075, 0.2, TONE.coral, -0.86, 0.91, -0.18, { seg: 9, r: 0.012 }); k.cyl(0.075, 0.075, 0.2, TONE.cream, -0.68, 0.91, -0.3, { seg: 9, r: 0.012 });
}
const balancerWheel = (k) => { tyre(k, 0, 0, 0, { r: 0.25, w: 0.17, axis: 'x', rim: TONE.steel, seg: 12 }); k.box(0.182, 0.05, 0.09, TONE.coral, 0, 0.09, 0, { r: 0.012, open: 'y', fade: 0 }); };
const pumpHandle = (k) => { k.tube([[0, 0, -0.03], [0, 0.02, 0.4]], 0.022, TONE.steelDark, 0, 0, 0, { sides: 6 }); k.ball(0.055, 0.055, 0.055, TONE.coral, 0, 0.02, 0.42, { detail: 1, fade: 0 }); };
const drip = (k) => k.ball(0.022, 0.034, 0.022, 0xd9a23a, 0, 0, 0, { detail: 0, fade: 0 });

// What throws the shadows: plain shapes hidden inside, the shadow pass costs more than the picture.
const DARK = 0x2b3037, plain = { r: 0, fade: 0 };
const CAST = {
  tire(k) {
    castBox(k, 0, 0.32, 0.96, 0.64, 0.46, 0.08); castRound(k, -0.81, 0.3, 0.24, 0.54); castBox(k, 0.92, 0.3, 0.32, 0.62, 0.4); k.box(0.2, 0.16, 0.03, DARK, 0.95, 1.04, 0.24, { ...plain, rx: -0.45 });
    for (const y of [1.012, 1.622]) for (const x of [-0.78, -0.26, 0.26, 0.78]) k.drum(0.245, 0.14, DARK, x, y, -0.335, { axis: 'z', seg: 8, r: 0 });
    for (const s of [-1, 1]) for (const z of [-0.54, -0.17]) k.box(0.06, 1.7, 0.06, DARK, s * 1.02, 0, z, { r: 0, open: 'y' });
    for (const y of [0.735, 1.345]) k.box(2, 0.05, 0.03, DARK, 0, y, -0.14, plain);
  },
  oil(k) {
    castBox(k, 0, 0.32, 0.96, 0.64, 0.46, 0.08); for (const s of [-1, 1]) castRound(k, s * 0.78, -0.24, 0.28, 0.92);
    k.drum(0.295, 0.84, DARK, 0, 1.33, -0.36, { seg: 10, r: 0 }); for (const s of [-1, 1]) k.box(0.05, 1.0, 0.3, DARK, s * 0.33, 0, -0.36, plain);
    k.box(0.09, 0.62, 0.09, DARK, 0.78, 0.92, -0.24, plain);
  },
};
const DRAW = { tire: tireStation, oil: oilStation }, bodies = new Map();
function body(type) {
  let g = bodies.get(type);
  if (!g) { const k = new Sculpt({ shades: [undersides(), ground({ h: 0.55, k: 0.2 })] }); DRAW[type](k); bodies.set(type, g = k.geometry()); }
  return g;
}
export const isKitStation = (type) => type in DRAW;
const barGeo = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), barMat = new THREE.MeshBasicMaterial({ color: 0xffd34d });

export function kitStation(type) {
  const group = new THREE.Group(), partAnchor = new THREE.Object3D(), bar = new THREE.Mesh(barGeo, barMat);
  partAnchor.position.set(0, 0.72, 0.32);
  bar.position.set(-0.4, 0.41, 0.582); bar.scale.set(0.001, 0.085, 0.02); bar.visible = false;
  group.add(solid(body(type), { cast: false }), solid(shape('st-cast-' + type, CAST[type]), { receive: false }), partAnchor, bar);
  let t = Math.random() * 10, move;
  if (type === 'tire') {
    const wheel = solid(shape('st-wheel', balancerWheel)); wheel.position.set(0.655, 0.95, 0.3); group.add(wheel);
    move = (dt) => { wheel.rotation.x += dt * (4 + Math.sin(t * 0.7) * 3); };
  } else {
    const handle = solid(shape('st-pump', pumpHandle)), drop = solid(shape('st-drip', drip), { cast: false }); handle.position.set(0.78, 1.55, -0.24); group.add(handle, drop);
    move = () => { handle.rotation.x = -0.25 + Math.sin(t * 3.2) * 0.35; const k = (t * 0.9) % 1; drop.visible = k > 0.2; drop.position.set(-0.2, 1.0 - k * k * 0.62, 0.02); };
  }
  function setProgress(p) { const v = Math.max(0, Math.min(1, p || 0)); bar.visible = v > 0.004; bar.scale.x = Math.max(0.001, v * 0.8); }
  function update(dt = 0.016) { t += dt; move(dt); }
  update(0);
  return { group, partAnchor, setProgress, update };
}
