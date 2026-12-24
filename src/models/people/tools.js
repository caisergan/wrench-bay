// Things people hold. Each is one small merged mesh, built in the space of the right palm: -y = along the fingers,
// +z = the thumb side, +x = out of the palm.
import * as THREE from 'three';
import { memo } from '../voxel.js';
import { Mesher } from './mesher.js';
import { vinylMat } from './geometry.js';
import { CORAL, MUSTARD, shade } from './util.js';

const STEEL = 0xe3e8ea, STEEL_D = 0xaab4bb, GREY = 0x6b7580, DARK = 0x3d454c;
const cache = new Map();
const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

const BUILD = {
  /** Open-ended spanner, its jaw 0.2 m from the fist. */
  wrench(m) {
    m.tube([[0, 0, -0.075], [0, 0, -0.07], [0, 0, 0.055], [0, 0, 0.056]], [0, 0.026, 0.024, 0.016], CORAL, 0, { seg: 7, up: [0, 1, 0], hard: [1, 2] });
    m.box([0, 0, 0.105], [0.022, 0.036, 0.11], STEEL);
    m.box([0, 0, 0.168], [0.03, 0.098, 0.04], STEEL);
    for (const s of [1, -1]) m.box([0, s * 0.036, 0.208], [0.021, 0.03, 0.05], STEEL_D, 0, { rot: [s * -0.18, 0, 0] });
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
export function toolMesh(kind, hex) { const t = new THREE.Mesh(toolGeometry(kind, hex), vinylMat); t.name = kind; return t; }
export const NOZZLE = [0, -0.225, 0.078];
export { line };
