// Things people hold. Each is one small merged mesh, built in the space of the right palm: -y = along the fingers,
// +z = the thumb side, +x = out of the palm.
import * as THREE from 'three';
import { crowd } from '../crowd.js';
import { memo } from '../voxel.js';
import { Mesher } from './mesher.js';
import { vinylMat } from './geometry.js';
import { CORAL, MUSTARD, shade } from './util.js';

/** Length of the fishing rod ahead of the fist. */
export const ROD = 0.98;
const GOLD = 0xf6c453, GOLD_D = 0xd99a2b;
const STEEL = 0xe3e8ea, STEEL_D = 0xaab4bb, GREY = 0x6b7580, DARK = 0x3d454c;
const cache = new Map();
const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

const BUILD = {
  /** Open-ended spanner, its jaw 0.2 m from the fist. */
  wrench(m, gold) {
    const a = gold ? GOLD : STEEL, b = gold ? GOLD_D : STEEL_D;
    m.tube([[0, 0, -0.075], [0, 0, -0.07], [0, 0, 0.055], [0, 0, 0.056]], [0, 0.026, 0.024, 0.016], gold ? GOLD_D : CORAL, 0, { seg: 7, up: [0, 1, 0], hard: [1, 2] });
    m.box([0, 0, 0.105], [0.022, 0.036, 0.11], a);
    m.box([0, 0, 0.168], [0.03, 0.098, 0.04], a);
    for (const s of [1, -1]) m.box([0, s * 0.036, 0.208], [0.021, 0.03, 0.05], b, 0, { rot: [s * -0.18, 0, 0] });
  },
  /** Four-way wheel wrench, centre at 0, its four arms alike (a quarter turn looks the same), socket towards +z. */
  cross(m) {
    for (const [x, y] of [[1, 0], [0, 1]]) m.tube([[-0.19 * x, -0.19 * y, 0], [-0.189 * x, -0.189 * y, 0], [0.189 * x, 0.189 * y, 0], [0.19 * x, 0.19 * y, 0]], [0, 0.0175, 0.0175, 0], STEEL, 0, { seg: 6, up: [0, 0, 1], hard: [1, 2] });
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.tube([[0.16 * x, 0.16 * y, 0], [0.161 * x, 0.161 * y, 0], [0.202 * x, 0.202 * y, 0], [0.203 * x, 0.203 * y, 0]], [0, 0.027, 0.027, 0], CORAL, 0, { seg: 6, up: [0, 0, 1], hard: [1, 2] });
    m.tube([[0, 0, -0.02], [0, 0, -0.019], [0, 0, 0.095], [0, 0, 0.096]], [0, 0.03, 0.026, 0], STEEL_D, 0, { seg: 8, up: [0, 1, 0], hard: [1, 2] });
  },
  /** Oil can, upright when the thumb points up: the fist holds the bar at its back, the body is ahead of it, spout on top. */
  can(m) {
    m.tube([[0, 0, -0.075], [0, 0, -0.074], [0, 0, 0.075], [0, 0, 0.076]], [0, 0.021, 0.021, 0], DARK, 0, { seg: 6, up: [0, 1, 0], hard: [1, 2] });
    for (const z of [-0.066, 0.066]) m.box([0, -0.025, z], [0.028, 0.06, 0.024], DARK);
    m.tube([[0, -0.115, -0.125], [0, -0.115, -0.124], [0, -0.115, 0.07], [0, -0.115, 0.085], [0, -0.115, 0.086]], [0, [0.078, 0.062], [0.078, 0.062], [0.06, 0.046], 0], MUSTARD, 0, { seg: 10, up: [0, 1, 0], hard: [1, 3] });
    m.box([0, -0.115, -0.03], [0.163, 0.09, 0.075], 0x7a4f32);
    m.tube([[0, -0.13, 0.08], [0, -0.14, 0.11], [0, -0.175, 0.175], [0, -0.185, 0.19]], [0.03, 0.026, 0.016, 0], STEEL, 0, { seg: 6, up: [1, 0, 0] });
  },
  /** Jump lead clamp: jaws beyond the fingers, a stub of cable at the wrist. hex = red or black. */
  clamp(m, hex) {
    for (const s of [1, -1]) { m.box([0, -0.05, s * 0.022], [0.034, 0.12, 0.022], hex, 0, { rot: [s * 0.12, 0, 0] }); m.box([0, -0.125, s * 0.02], [0.026, 0.05, 0.014], 0xd9a441, 0, { rot: [s * -0.3, 0, 0] }); }
    m.tube([[0, 0.0, 0], [0.005, 0.05, 0.01], [0.02, 0.1, 0.05], [0.03, 0.09, 0.11], [0.032, 0.03, 0.15]], [0.013, 0.013, 0.013, 0.013, 0], hex, 0, { seg: 5, up: [1, 0, 0] });
  },
  /** Sanding block flat under the palm. */
  block(m) {
    m.box([0.036, -0.01, 0], [0.036, 0.09, 0.15], 0xb98a5a);
    m.box([0.06, -0.01, 0], [0.012, 0.094, 0.156], 0x7d3f36);
  },
  /** Fine brush, held like a pen. */
  brush(m) {
    m.tube([[0.03, -0.02, -0.09], [0.03, -0.02, -0.089], [0.03, -0.025, 0.05], [0.03, -0.025, 0.051]], [0, 0.0085, 0.012, 0], CORAL, 0, { seg: 5, up: [0, 1, 0], hard: [1, 2] });
    m.box([0.03, -0.025, 0.066], [0.022, 0.022, 0.034], STEEL);
    m.tube([[0.03, -0.025, 0.082], [0.03, -0.025, 0.1], [0.03, -0.025, 0.125]], [0.012, 0.014, 0], 0xe5484d, 0, { seg: 5, up: [0, 1, 0] });
  },
  /** Little open paint pot, upright when the thumb points up (for the left hand). */
  pot(m) { m.tube([[-0.05, 0, -0.045], [-0.05, 0, -0.044], [-0.05, 0, 0.045], [-0.05, 0, 0.044], [-0.05, 0, 0.03], [-0.05, 0, 0.029]], [0, 0.046, 0.05, 0.042, 0.04, 0], (i) => (i < 3 ? STEEL : 0xe5484d), 0, { seg: 9, up: [1, 0, 0], hard: [1, 2, 3, 4] }); },
  /** Paper cup with a lid and a sleeve, upright when the thumb points up. */
  cup(m) { m.tube([[0.055, 0, -0.085], [0.055, 0, -0.084], [0.055, 0, -0.04], [0.055, 0, 0.035], [0.055, 0, 0.075], [0.055, 0, 0.076], [0.055, 0, 0.098], [0.055, 0, 0.099]], [0, 0.044, 0.05, 0.057, 0.06, 0.066, 0.06, 0], (i) => (i === 2 ? 0xe5484d : i < 4 ? 0xf7f4ee : 0x59402f), 0, { seg: 9, up: [1, 0, 0], hard: [1, 2, 3, 4, 5, 6] }); },
  /** Ice cream in a cone, two scoops, upright when the thumb points up. */
  cone(m) {
    m.tube([[0.055, 0, -0.12], [0.055, 0, -0.119], [0.055, 0, 0.05], [0.055, 0, 0.051]], [0, 0.012, 0.062, 0], 0xe0a458, 0, { seg: 8, up: [1, 0, 0], hard: [2] });
    m.tube([[0.055, 0, 0.03], [0.055, 0, 0.045], [0.055, 0, 0.09], [0.055, 0, 0.13], [0.055, 0, 0.15]], [0, 0.062, 0.075, 0.05, 0.03], 0xf7a6bd, 0, { seg: 8, up: [1, 0, 0] });
    m.tube([[0.055, 0, 0.12], [0.055, 0, 0.135], [0.055, 0, 0.17], [0.055, 0, 0.205], [0.055, 0, 0.212]], [0, 0.05, 0.06, 0.032, 0], 0xfff1d6, 0, { seg: 8, up: [1, 0, 0] });
  },
  /** Paper bag from the kiosk with something green on top, held at the chest. */
  bag(m) {
    m.tube([[0.07, 0, -0.15], [0.07, 0, -0.149], [0.07, 0, 0.12], [0.07, 0, 0.121]], [0, 0.1, 0.11, 0], 0xd9b07c, 0, { seg: 4, up: [1, 0, 0], hard: [1, 2] });
    m.tube([[0.09, 0.02, 0.1], [0.09, 0.02, 0.13], [0.1, 0.03, 0.2], [0.1, 0.03, 0.22]], [0, 0.035, 0.045, 0], 0x7fb55a, 0, { seg: 5, up: [1, 0, 0] });
  },
  /** Suitcase: the handle in the fist, the case hangs below it (the thumb points forward). */
  case(m) {
    m.box([0.03, -0.21, 0], [0.16, 0.28, 0.42], 0x9a5a3c); for (const z of [-0.12, 0.12]) m.box([0.03, -0.21, z], [0.17, 0.29, 0.035], 0xe8c98a); m.box([0.026, -0.018, 0], [0.028, 0.028, 0.16], DARK); for (const z of [-0.066, 0.066]) m.box([0.028, -0.052, z], [0.022, 0.044, 0.024], DARK);
  },
  /** Spray can, upright when the thumb points up. */
  aerosol(m) { m.tube([[0.045, 0, -0.1], [0.045, 0, -0.099], [0.045, 0, 0.07], [0.045, 0, 0.09], [0.045, 0, 0.091], [0.045, 0, 0.125], [0.045, 0, 0.126]], [0, 0.05, 0.05, 0.032, 0.03, 0.03, 0], (i) => (i < 2 ? CORAL : i === 2 ? STEEL : 0xf7f4ee), 0, { seg: 8, up: [1, 0, 0], hard: [1, 2, 3, 4, 5] }); },
  /** Fishing rod along the thumb: cork grip, reel, a tip that gets thin. Its end is at z = ROD. */
  rod(m) {
    m.tube([[0, 0, -0.14], [0, 0, -0.139], [0, 0, 0.23], [0, 0, 0.231]], [0, 0.02, 0.018, 0.012], 0xc99b6a, 0, { seg: 6, up: [0, 1, 0], hard: [1, 2] });
    m.tube([[0, 0, 0.22], [0, 0, 0.6], [0, 0, ROD - 0.001], [0, 0, ROD]], [0.021, 0.019, 0.016, 0], 0xf7f4ee, 0, { seg: 5, up: [0, 1, 0] });
    m.box([0, 0, ROD - 0.012], [0.022, 0.022, 0.022], CORAL);
    m.tube([[0.028, -0.045, 0.1], [0.029, -0.045, 0.1], [0.06, -0.045, 0.1], [0.061, -0.045, 0.1]], [0, 0.036, 0.036, 0], STEEL_D, 0, { seg: 8, up: [0, 1, 0], hard: [1, 2] });
    m.box([0.012, -0.03, 0.1], [0.03, 0.04, 0.03], DARK);
  },
  /** Winner's cup: the foot sits in the fist, the bowl is above it (the thumb points up). */
  trophy(m) {
    m.tube([[0, 0, -0.085], [0, 0, -0.084], [0, 0, -0.04], [0, 0, -0.039], [0, 0, 0.055], [0, 0, 0.08], [0, 0, 0.14], [0, 0, 0.25], [0, 0, 0.285], [0, 0, 0.27], [0, 0, 0.18]],
      [0, 0.082, 0.07, 0.034, 0.028, 0.055, 0.115, 0.13, 0.142, 0.12, 0], (i) => (i < 2 ? 0x59402f : i > 8 ? GOLD_D : GOLD), 0, { seg: 10, up: [1, 0, 0], hard: [1, 2, 3, 8] });
    for (const s of [1, -1]) m.tube([[0, s * 0.115, 0.24], [0, s * 0.195, 0.24], [0, s * 0.205, 0.17], [0, s * 0.155, 0.115], [0, s * 0.09, 0.115]], [0.017, 0.018, 0.018, 0.017, 0.016], GOLD_D, 0, { seg: 5, up: [1, 0, 0] });
  },
  /** A bowl of cat food on the flat hand. */
  bowl(m) {
    m.tube([[0.02, -0.02, 0], [0.021, -0.02, 0], [0.055, -0.02, 0], [0.056, -0.02, 0], [0.04, -0.02, 0]], [0, 0.05, 0.075, 0.062, 0], (i) => (i < 3 ? 0x5aa9e6 : 0x9a5f3c), 0, { seg: 9, up: [0, 0, 1], hard: [1, 2, 3] });
  },
  /** Spray gun with its cup on top (the cup shows the paint). Nozzle at y = -0.225, z = 0.078. */
  gun(m, hex) {
    m.tube([[0, 0.012, -0.075], [0, 0.01, -0.07], [0, 0, 0.06]], [0, 0.027, 0.027], DARK, 0, { seg: 6, up: [0, 1, 0], hard: [1] });
    m.tube([[0, 0.055, 0.078], [0, 0.05, 0.078], [0, -0.14, 0.078], [0, -0.145, 0.078], [0, -0.195, 0.078], [0, -0.2, 0.078]], [0, 0.036, 0.034, 0.02, 0.02, 0], GREY, 0, { seg: 8, up: [0, 0, 1], hard: [1, 2, 3, 4] });
    m.tube([[0, -0.192, 0.078], [0, -0.193, 0.078], [0, -0.218, 0.078], [0, -0.22, 0.078]], [0, 0.032, 0.026, 0], STEEL, 0, { seg: 8, up: [0, 0, 1], hard: [1, 2] });
    m.tube([[0, -0.03, 0.1], [0, -0.03, 0.135], [0, -0.03, 0.137], [0, -0.03, 0.235], [0, -0.03, 0.24]], [0.02, 0.026, 0.056, 0.064, 0], hex, 0, { seg: 9, up: [0, 1, 0], hard: [1, 2, 3] });
    m.tube([[0, -0.03, 0.242], [0, -0.03, 0.243], [0, -0.03, 0.262], [0, -0.03, 0.264]], [0, 0.067, 0.06, 0], shade(hex, 0.7), 0, { seg: 9, up: [0, 1, 0], hard: [1, 2] });
  },
  /** Folded microfibre cloth under the palm, one loose corner. */
  cloth(m) {
    m.blob([0.04, -0.01, 0], 0.026, 0.105, 0.09, MUSTARD, 0, { seg: 8, rings: 4, e: 3 });
    m.blob([0.058, -0.012, 0.004], 0.014, 0.088, 0.075, 0xfbe08a, 0, { seg: 8, rings: 2, e: 3 });
    m.tube([[0.03, 0.05, 0.06], [0.02, 0.09, 0.1], [0.0, 0.12, 0.125]], [[0.03, 0.012], [0.035, 0.01], 0], MUSTARD, 0, { seg: 5, up: [1, 0, 0] });
  },
  /** A fat sandwich, built level round its own middle (placed between the hands). */
  food(m) {
    const disc = (y0, y1, r, hex, o = {}) => m.tube([[0, y0, 0], [0, y0 + 0.001, 0], [0, y1, 0], [0, y1 + (o.dome || 0.001), 0]], [0, r, r * (o.top || 1), 0], hex, 0, { seg: 9, up: [0, 0, 1], hard: o.dome ? [1] : [1, 2] });
    disc(-0.045, -0.018, 0.07, 0xdba65c);
    disc(-0.016, 0.0, 0.078, 0x7a4f32);
    disc(0.002, 0.012, 0.086, 0x7bbf5a);
    disc(0.014, 0.024, 0.074, 0xe5484d);
    disc(0.026, 0.05, 0.074, 0xe3b26a, { dome: 0.024, top: 0.8 });
  },
  phone(m) {
    m.box([0.03, -0.03, 0.004], [0.026, 0.21, 0.104], 0x2a9d8f);
    m.box([0.0465, -0.03, 0.004], [0.006, 0.18, 0.084], 0x23262c);
  },
  radio(m) {
    m.box([0.012, -0.01, 0.02], [0.05, 0.07, 0.15], 0x2b3036);
    m.box([0.0405, -0.01, 0.045], [0.005, 0.05, 0.05], 0x59636d);
    m.box([0.012, -0.01, 0.098], [0.042, 0.06, 0.008], CORAL);
    m.tube([[0.012, 0.012, 0.1], [0.012, 0.012, 0.21], [0.012, 0.012, 0.225]], [0.011, 0.009, 0], 0x2b3036, 0, { seg: 5, up: [0, 1, 0] });
  },
};
export function toolGeometry(kind, hex = 0) {
  return memo(cache, kind + hex, () => { const m = new Mesher({ skinned: false }); BUILD[kind](m, hex); return m.build(); });
}
/** The people's material once more: one material on figures with bones and on plain meshes makes three work its shader out at every change. */
const toolMat = vinylMat.clone();
export function toolMesh(kind, hex) { const t = new THREE.Mesh(toolGeometry(kind, hex), toolMat); t.name = kind; return crowd(t); }
export const NOZZLE = [0, -0.225, 0.078];
/** Where a tool in the hand ends (palm space), for lines, drops and sparks. */
export const TIPS = { rod: [0, 0, ROD], gun: NOZZLE, can: [0, -0.185, 0.19], brush: [0.03, -0.025, 0.125], wrench: [0, 0, 0.2] };
export { line };
