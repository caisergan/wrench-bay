// What bites off the quay: nine fish that differ in shape (one golden and rare) and five odd things, and the board that keeps them. Every catch hangs from
// its mouth or edge at the origin, long side down (-y), its flat side towards +z. Look at them from above: outline first, one strong colour each.
import * as THREE from 'three';
import { vinylMat } from '../people/geometry.js';
import { Mesher } from '../people/mesher.js';
import { lathe } from './lathe.js';
import { damp } from '../people/util.js';
import { Sculpt, softMat } from '../world/sculpt.js';
import { rectPts } from '../world/outline.js';
import { FONT } from '../world/signs.js';
import { TONE, css, darker, lighter } from '../world/color.js';

export const CATCHES = [
  { id: 'sprat', name: 'Little Sprat' }, { id: 'perch', name: 'Stripy Perch' }, { id: 'flounder', name: 'Flat Flounder' }, { id: 'pike', name: 'Long Pike' }, { id: 'puffer', name: 'Grumpy Puffer' },
  { id: 'eel', name: 'Wiggly Eel' }, { id: 'moonfish', name: 'Moonfish' }, { id: 'catfish', name: 'Old Whiskers' }, { id: 'goldfish', name: 'Golden Koi', rare: true },
  { id: 'boot', name: 'Lost Boot', odd: true }, { id: 'hubcap', name: 'Hubcap', odd: true }, { id: 'bottle', name: 'Bottle with a Gem', odd: true }, { id: 'steering', name: 'Old Steering Wheel', odd: true }, { id: 'duck', name: 'Rubber Duck', odd: true },
];
const INK = 0x20242b, WHITE = 0xfaf6ec, WET = 0x3a2c26;

/** Body of a fish: rows [way from the mouth, half height back, half height belly, half thickness, side step]; back is +x. col(i, u): u = 1 back .. -1 belly. */
function body(m, rows, col, seg = 8) {
  m.grid(rows.map(([s, a, b, t, o = 0]) => Array.from({ length: seg }, (_, j) => { const q = (j / seg) * Math.PI * 2, c = Math.cos(q); return [o + c * (c > 0 ? a : b), -s, Math.sin(q) * t]; })), { wrap: true, col: (i, j) => col(i, Math.cos(((j + 0.5) / seg) * Math.PI * 2)) });
}
/** A fin: a wedge from its root line a-b out to its edge c-d, all [x, y]; z: beside the middle. */
function fin(m, a, b, c, d, hex, t = 0.012, z = 0) {
  const e = t * 0.4, ring = (p, q, w) => [[p[0], p[1], z + w], [q[0], q[1], z + w], [q[0], q[1], z - w], [p[0], p[1], z - w]], mid = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, z];
  m.grid([ring(a, b, t), ring(c, d, e), [mid, mid, mid, mid]], { wrap: true, col: hex, inside: [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, z] });
}
function eye(m, x, y, z, r = 0.022) { for (const s of [1, -1]) { m.tube([[x, y, s * (z - 0.014)], [x, y, s * z], [x, y, s * (z + 0.0045)]], [r, r, 0], WHITE, 0, { seg: 7, up: [0, 1, 0], shadow: false }); m.tube([[x, y, s * (z + 0.001)], [x, y, s * (z + 0.009)], [x, y, s * (z + 0.0105)]], [r * 0.55, r * 0.55, 0], INK, 0, { seg: 5, up: [0, 1, 0], shadow: false }); } }

const BUILD = {
  sprat(m) {
    body(m, [[0, 0, 0, 0], [0.025, 0.022, 0.024, 0.02], [0.09, 0.038, 0.044, 0.026], [0.17, 0.03, 0.034, 0.02], [0.235, 0.012, 0.013, 0.01], [0.24, 0, 0, 0]], (i, u) => (u > 0.2 ? 0x5f86a8 : 0xd9e4ea));
    fin(m, [0.012, -0.225], [-0.012, -0.225], [0.055, -0.31], [0.012, -0.275], 0x5f86a8); fin(m, [0.012, -0.225], [-0.012, -0.225], [-0.012, -0.275], [-0.055, -0.31], 0x5f86a8, 0.01); fin(m, [0.034, -0.1], [0.03, -0.15], [0.062, -0.15], [0.05, -0.17], 0x4f7594); eye(m, 0.004, -0.045, 0.024, 0.015);
  },
  perch(m) {
    body(m, [[0, 0, 0, 0], [0.03, 0.035, 0.034, 0.03], [0.09, 0.082, 0.066, 0.046], [0.13, 0.1, 0.078, 0.05], [0.18, 0.106, 0.08, 0.05], [0.23, 0.092, 0.07, 0.045], [0.28, 0.07, 0.056, 0.036], [0.33, 0.042, 0.034, 0.024], [0.37, 0.028, 0.024, 0.016], [0.375, 0, 0, 0]], (i, u) => (u < -0.6 ? 0xf0e6c0 : i === 2 || i === 4 || i === 6 ? 0x3e6b38 : 0x86ab4b));
    fin(m, [0.09, -0.12], [0.086, -0.27], [0.175, -0.17], [0.13, -0.3], 0x4f7f43); fin(m, [-0.07, -0.22], [-0.05, -0.29], [-0.125, -0.29], [-0.1, -0.33], 0xe8743a); fin(m, [0.03, -0.355], [-0.026, -0.355], [0.085, -0.46], [0.0, -0.425], 0xe8743a); fin(m, [0.03, -0.355], [-0.026, -0.355], [0.0, -0.425], [-0.08, -0.46], 0xe8743a, 0.01); eye(m, 0.026, -0.072, 0.04);
  },
  /** Flat as a plate and as wide as long, a fringe of fin all round, both eyes on this side. */
  flounder(m) {
    const F = [[0.0, 0.02], [0.05, 0.1], [0.12, 0.17], [0.2, 0.19], [0.28, 0.155], [0.34, 0.08], [0.38, 0.035]], n = F.length;
    m.grid([...F.map(([s, w]) => [-1, -0.62, 0, 0.62, 1].map((u) => [u * w, -s, 0.03 * (1 - u * u) + 0.006])), ...[...F].reverse().map(([s, w]) => [-1, -0.62, 0, 0.62, 1].map((u) => [u * w, -s, -0.018 * (1 - u * u) - 0.004]))], { col: (i, j) => (i >= n - 1 ? 0xf3ead6 : j === 0 || j === 3 ? 0xa9743f : 0xc48f55), inside: [0, -0.2, 0.0] });
    fin(m, [0.034, -0.365], [-0.034, -0.365], [0.075, -0.465], [-0.075, -0.465], 0xa9743f); for (const [x, y, r] of [[0.08, -0.17, 0.028], [-0.06, -0.24, 0.026], [0.05, -0.27, 0.022]]) m.tube([[x, y, 0.012], [x, y, 0.0365], [x, y, 0.038]], [r, r, 0], 0xf08a3c, 0, { seg: 6, up: [0, 1, 0], shadow: false });
    for (const x of [0.036, -0.03]) { m.tube([[x, -0.066, 0.02], [x, -0.066, 0.045], [x, -0.066, 0.052]], [0.026, 0.022, 0], WHITE, 0, { seg: 7, up: [0, 1, 0], shadow: false }); m.tube([[x, -0.062, 0.045], [x, -0.062, 0.057], [x, -0.062, 0.058]], [0.012, 0.012, 0], INK, 0, { seg: 5, up: [0, 1, 0], shadow: false }); }
  },
  pike(m) {
    body(m, [[0, 0, 0, 0], [0.006, 0.02, 0.024, 0.032], [0.09, 0.026, 0.032, 0.034], [0.16, 0.05, 0.05, 0.042], [0.28, 0.06, 0.062, 0.046], [0.42, 0.056, 0.058, 0.042], [0.53, 0.032, 0.034, 0.024], [0.58, 0.022, 0.024, 0.016], [0.585, 0, 0, 0]], (i, u) => (u < -0.55 ? 0xf0e6c0 : i === 4 ? 0x5f9a86 : 0x3c7a68));
    fin(m, [0.05, -0.42], [0.034, -0.51], [0.12, -0.47], [0.1, -0.54], 0xc9703a); fin(m, [-0.05, -0.42], [-0.034, -0.51], [-0.12, -0.47], [-0.1, -0.54], 0xc9703a); fin(m, [0.024, -0.565], [-0.024, -0.565], [0.09, -0.68], [0, -0.64], 0xc9703a); fin(m, [0.024, -0.565], [-0.024, -0.565], [0, -0.64], [-0.09, -0.68], 0xc9703a, 0.01); fin(m, [-0.046, -0.2], [-0.05, -0.25], [-0.105, -0.26], [-0.09, -0.29], 0xc9703a); eye(m, 0.022, -0.125, 0.036, 0.018);
  },
  /** Blown up like a ball and not amused about it. */
  puffer(m) {
    const R = 0.15, cy = -0.175; m.blob([0, cy, 0], R, R * 1.02, R * 0.92, 0xf6c83f, 0, { seg: 9, rings: 6, shadow: true }); m.blob([-0.045, cy + 0.0, 0], R * 0.82, R * 0.86, R * 0.84, WHITE, 0, { seg: 6, rings: 3 }); m.tube([[0, -0.0, 0], [0, -0.004, 0], [0, -0.05, 0]], [0.016, 0.03, 0.04], 0xe79a7c, 0, { seg: 7, up: [0, 0, 1], shadow: false });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.75 - (i / 8) * 1.5, r = Math.sqrt(1 - h * h), d = [Math.cos(a) * r, h, Math.sin(a) * r]; if (Math.abs(d[2]) > 0.75 && h > 0.2) continue; const p = d.map((v, k) => v * R * (k === 1 ? 1.02 : k === 2 ? 0.92 : 1) * 0.96), q = d.map((v) => v * (R + 0.045)); m.tube([[p[0], cy + p[1], p[2]], [q[0], cy + q[1], q[2]]], [0.014, 0], 0xb9822a, 0, { seg: 3, up: Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], shadow: false }); }
    fin(m, [0.02, -0.31], [-0.02, -0.31], [0.055, -0.4], [-0.055, -0.4], 0xe39a2e); eye(m, 0.03, cy + 0.07, 0.122, 0.034);
  },
  eel(m) {
    const n = 12, at = (i) => { const u = i / (n - 1); return [0.075 * Math.sin(u * 7.6) * Math.min(1, u * 4), -u * 0.62, 0]; };
    m.tube(Array.from({ length: n }, (_, i) => at(i)), Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return i === 0 || i === n - 1 ? 0 : 0.036 * Math.min(1, 0.72 + u * 3) * (1 - 0.62 * u ** 2); }), (i, j) => (j === 0 || j === 5 ? 0x6b5aa0 : 0x574886), 0, { seg: 6, up: [0, 0, 1] });
    for (let i = 3; i < 10; i += 2) { const a = at(i), b = at(i + 2); fin(m, [a[0] + 0.02, a[1]], [b[0] + 0.02, b[1]], [a[0] + 0.062, a[1] - 0.012], [b[0] + (i >= 9 ? 0.04 : 0.062), b[1] - 0.012], 0xe87fa0, 0.01); } eye(m, 0.008, -0.052, 0.03, 0.013);
  },
  /** High as it is long, with sweeping sails above and below. */
  moonfish(m) {
    body(m, [[0, 0, 0, 0], [0.025, 0.026, 0.026, 0.024], [0.08, 0.085, 0.085, 0.036], [0.15, 0.14, 0.14, 0.042], [0.21, 0.125, 0.125, 0.038], [0.26, 0.06, 0.06, 0.026], [0.285, 0.026, 0.026, 0.016], [0.29, 0, 0, 0]], (i, u) => (i === 2 || i === 4 ? 0x25507e : i === 3 ? 0xf7e9a6 : 0x4aa3d8));
    for (const s of [1, -1]) { fin(m, [s * 0.11, -0.12], [s * 0.1, -0.225], [s * 0.2, -0.2], [s * 0.2, -0.27], 0x25507e); fin(m, [s * 0.196, -0.202], [s * 0.196, -0.262], [s * 0.225, -0.36], [s * 0.215, -0.375], 0xf6c84a, 0.007); } fin(m, [0.026, -0.275], [-0.026, -0.275], [0.075, -0.36], [-0.075, -0.36], 0xf6c84a); eye(m, 0.012, -0.07, 0.03, 0.02);
  },
  catfish(m) {
    m.grid([[0, 0, 0, 0], [0.004, 0.05, 0.05, 0.03], [0.05, 0.1, 0.094, 0.062], [0.12, 0.112, 0.1, 0.07], [0.2, 0.082, 0.08, 0.052], [0.3, 0.052, 0.05, 0.032], [0.41, 0.03, 0.03, 0.018], [0.415, 0, 0, 0]].map(([s, a, b, t]) => Array.from({ length: 8 }, (_, j) => { const q = (j / 8) * Math.PI * 2, c = Math.cos(q); return [c * (c > 0 ? a : b), -s, Math.sin(q) * t]; })), { wrap: true, col: (i, j) => (i === 0 ? 0xd98a86 : j === 3 || j === 4 ? 0xcfc3b4 : 0x6f7884) });
    for (const [s, l] of [[1, 0.2], [-1, 0.2]]) for (const z of [0.035, -0.035]) m.tube([[s * 0.05, -0.012, z], [s * (0.05 + l * 0.5), 0.012, z * 1.7], [s * (0.05 + l * 0.85), -0.075, z * 2.1]], [0.012, 0.011, 0], 0x4a515b, 0, { seg: 3, up: [0, 0, 1], shadow: false });
    fin(m, [0.1, -0.16], [0.07, -0.23], [0.17, -0.24], [0.13, -0.27], 0x4a515b); fin(m, [-0.045, -0.25], [-0.03, -0.38], [-0.1, -0.3], [-0.075, -0.4], 0x4a515b); fin(m, [0.028, -0.395], [-0.028, -0.395], [0.09, -0.5], [-0.09, -0.5], 0x4a515b); eye(m, 0.055, -0.06, 0.052, 0.018);
  },
  /** The rare one: fat, all gold, fins like veils. */
  goldfish(m) {
    const G = 0xffc62e, D = 0xef9d1c, L = 0xffe58a; body(m, [[0, 0, 0, 0], [0.03, 0.044, 0.044, 0.036], [0.1, 0.112, 0.1, 0.07], [0.17, 0.128, 0.116, 0.078], [0.25, 0.092, 0.088, 0.056], [0.31, 0.04, 0.038, 0.026], [0.315, 0, 0, 0]], (i, u) => (u < -0.55 ? L : i === 3 ? D : G));
    fin(m, [0.104, -0.09], [0.08, -0.25], [0.205, -0.17], [0.17, -0.33], D); fin(m, [0.034, -0.295], [-0.034, -0.295], [0.18, -0.47], [0.02, -0.5], G); fin(m, [0.034, -0.295], [-0.034, -0.295], [-0.02, -0.5], [-0.18, -0.47], G, 0.009); fin(m, [-0.09, -0.15], [-0.08, -0.22], [-0.175, -0.26], [-0.14, -0.31], G);
    for (const s of [1, -1]) fin(m, [0.02, -0.16], [-0.02, -0.19], [0.02, -0.25], [-0.06, -0.26], L, 0.008, s * 0.082); eye(m, 0.03, -0.085, 0.06, 0.024);
  },
  boot(m) {
    const B = 0x8a5633, S = 0x5b3621; lathe(m, [[0, -0.05], [[0.056, 0.052], -0.049], [[0.076, 0.07], -0.022], [[0.076, 0.07], -0.075], [[0.07, 0.064], -0.08], [[0.066, 0.06], -0.22], [[0.07, 0.06], -0.3, 0.012], [[0.07, 0.058], -0.345, 0.02]], (i) => (i === 0 ? WET : i < 3 ? 0xd9b27a : B), { seg: 8, hard: [1, 2, 3, 4] });
    m.blob([0.105, -0.318, 0], 0.115, 0.056, 0.064, B, 0, { seg: 8, rings: 4, e: 2.5, shadow: true }); m.box([0.075, -0.372, 0], [0.31, 0.034, 0.142], S, 0, { shadow: true }); m.box([-0.04, -0.4, 0], [0.09, 0.03, 0.138], S); for (const y of [-0.17, -0.225]) m.box([0.062, y, 0], [0.026, 0.026, 0.09], 0xf0d9a8); fin(m, [-0.06, -0.03], [-0.03, -0.03], [-0.045, 0.0], [-0.02, 0.0], 0xd9b27a, 0.02);
  },
  hubcap(m) {
    const cy = -0.19, C = 0xcfd8de, D = 0x8b98a3; lathe(m, [[0, -0.012], [0.185, -0.0119], [0.19, 0.016], [0.165, 0.028], [0.15, 0.014], [0.075, 0.02], [0.055, 0.046], [0, 0.05]], (i) => (i < 3 ? C : i === 3 ? D : i === 4 ? 0xe9eef1 : 0xe8604f), { seg: 13, axis: 'z', at: [0, cy, 0], hard: [1, 3, 4, 5] });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.112, y = cy + Math.sin(a) * 0.112; m.tube([[x, y, 0.01], [x, y, 0.032], [x, y, 0.0325]], [0.024, 0.024, 0], 0x4b5661, 0, { seg: 6, up: [0, 1, 0], shadow: false }); }
  },
  /** An old bottle; the gem in it shines through the glass. */
  bottle(m) {
    const G = 0x7fcfae, L = 0xa9e2ca; m.tube([[0, 0, 0], [0, -0.004, 0], [0, -0.05, 0], [0, -0.052, 0], [0, -0.075, 0], [0, -0.078, 0], [0, -0.15, 0], [0, -0.2, 0], [0, -0.24, 0], [0, -0.42, 0], [0, -0.435, 0], [0, -0.436, 0]], [0, 0.022, 0.026, 0.04, 0.04, 0.03, 0.032, 0.062, 0.084, 0.086, 0.07, 0], (i) => (i < 2 ? 0xc99b6a : i === 7 ? L : G), 0, { seg: 8, up: [0, 0, 1], hard: [1, 2, 3, 4, 5, 9, 10] });
    for (const s of [1, -1]) m.tube([[0, -0.33, s * 0.06], [0, -0.33, s * 0.087], [0, -0.33, s * 0.108]], [0.062, 0.062, 0.03], 0xd8418c, 0, { seg: 6, up: [0, 1, 0], hard: [1], shadow: false }); for (const s of [1, -1]) m.tube([[0, -0.33, s * 0.106], [0, -0.33, s * 0.1125], [0, -0.33, s * 0.113]], [0.0295, 0.0295, 0], 0xf9a8d0, 0, { seg: 6, up: [0, 1, 0], shadow: false });
  },
  steering(m) {
    const R = 0.17, cy = -0.19, n = 14, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return Array.from({ length: 5 }, (_, j) => { const b = (j / 5) * Math.PI * 2, r = R + 0.024 * Math.cos(b); return [Math.cos(a) * r, cy + Math.sin(a) * r, 0.024 * Math.sin(b)]; }); });
    // a closed ring, laid as two halves so its skin faces outwards everywhere
    m.grid([...ring, ring[0]], { wrap: true, col: 0x7a4a2c, inside: [0, cy, 0] }); for (const a of [Math.PI / 2 + Math.PI, 0.35, Math.PI - 0.35]) { const c = Math.cos(a), s = Math.sin(a); m.tube([[c * 0.04, cy + s * 0.04, 0.012], [c * (R - 0.01), cy + s * (R - 0.01), 0]], [[0.022, 0.012], [0.017, 0.01]], 0xcfd8de, 0, { seg: 4, up: [0, 0, 1] }); }
    m.tube([[0, cy, -0.02], [0, cy, -0.0199], [0, cy, 0.03], [0, cy, 0.04]], [0, 0.058, 0.054, 0], (i) => (i < 2 ? 0x3a3f47 : 0xf3e7cf), 0, { seg: 9, up: [0, 1, 0], hard: [1, 2] });
  },
  duck(m) {
    const Y = 0xffcf33; m.blob([0, -0.09, 0], 0.092, 0.09, 0.086, Y, 0, { seg: 8, rings: 5, shadow: true }); m.blob([-0.035, -0.25, 0], 0.165, 0.1, 0.12, Y, 0, { seg: 8, rings: 4, e: 2.2, shadow: true }); m.tube([[-0.15, -0.23, 0], [-0.21, -0.18, 0], [-0.235, -0.13, 0]], [0.062, 0.036, 0], Y, 0, { seg: 6, up: [0, 0, 1] });
    m.tube([[0.07, -0.1, 0], [0.12, -0.104, 0], [0.165, -0.1, 0]], [[0.045, 0.026], [0.042, 0.018], [0.02, 0.006]], 0xf0803a, 0, { seg: 6, up: [0, 1, 0] }); for (const s of [1, -1]) m.blob([-0.05, -0.235, s * 0.11], 0.078, 0.05, 0.026, 0xf5b81f, 0, { seg: 6, rings: 2 }); eye(m, 0.04, -0.07, 0.076, 0.02);
  },
};
const cache = new Map();
export function catchGeometry(id) { let g = cache.get(id); if (!g) { const m = new Mesher({ skinned: false }); BUILD[id](m); cache.set(id, (g = m.build())); } return g; }

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
/**
 * createCatch(id): { group, hang(socket, facing), update(dt), length }. hang() puts it into a hand (sockets.handL of 'fishShow'); from then on update(dt)
 * keeps it hanging plumb whatever the hand does, its flat side towards `facing` (an Object3D, usually the person's group), swinging, a fish wriggling a little.
 */
export function createCatch(id) {
  const info = CATCHES.find((c) => c.id === id); if (!info) throw new Error('no catch ' + id); const group = new THREE.Group(), mesh = new THREE.Mesh(catchGeometry(id), vinylMat); mesh.castShadow = true; group.add(mesh); group.name = 'catch-' + id;
  let face = null, T = Math.random() * 9, swing = 0.5; const box = mesh.geometry.boundingBox;
  return {
    group, mesh, info, length: -box.min.y,
    hang(socket, facing = null) { socket.add(group); group.position.set(0.035, 0, 0.02); face = facing; swing = 1; this.update(0); },
    update(dt) {
      T += dt; swing += (0.12 - swing) * damp(0.9, dt); if (!group.parent) return; group.parent.updateWorldMatrix(true, false); group.parent.getWorldQuaternion(_p).invert(); let yaw = 0; if (face) { _v.set(0, 0, 1).transformDirection(face.matrixWorld); yaw = Math.atan2(_v.x, _v.z); }
      group.quaternion.copy(_p).multiply(_q.setFromAxisAngle(Y, yaw)); mesh.rotation.set(0.1 * swing * Math.sin(T * 4.1), info.odd ? 0.25 * swing * Math.sin(T * 1.7) : 0.4 * swing * Math.sin(T * 9), 0.34 * swing * Math.sin(T * 4.6));
    },
    dispose() { group.removeFromParent(); },
  };
}

// ---- the catch board
const COLS = 7, CELL = 0.42, W = COLS * CELL + 0.16, H = 2 * CELL + 0.42, PX = 190;
/** The catch drawn flat from its own triangles, far ones first: [[x, y] x 3, colour] in metres. */
const flat = new Map();
function picture(id) {
  let F = flat.get(id); if (F) return F; const g = catchGeometry(id), p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal, ix = g.index, col = new THREE.Color(); F = [];
  for (let i = 0; i < ix.count; i += 3) { const v = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], P = v.map((k) => [p.getX(k), p.getY(k)]), a = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (a <= 0) continue; const nz = (n.getZ(v[0]) + n.getZ(v[1]) + n.getZ(v[2])) / 3, nx = (n.getX(v[0]) + n.getX(v[1]) + n.getX(v[2])) / 3, l = 0.72 + 0.26 * nz + 0.1 * nx; F.push({ P, z: Math.max(...v.map((k) => p.getZ(k))), c: '#' + col.setRGB(c.getX(v[0]) * l, c.getY(v[0]) * l, c.getZ(v[0]) * l).getHexString() }); }
  F.sort((a, b) => a.z - b.z); flat.set(id, F); return F;
}
/**
 * The board for the lounge wall: 14 places, a grey shape until caught. createCatchBoard() -> { group, set(ids), flash(id), update(dt) }; 3.1 x 1.26 m, its foot on y = 0,
 * back on z = 0. Drawn from the catches themselves, only when something changes.
 */
export function createCatchBoard() {
  const group = new THREE.Group(), k = new Sculpt(), canvas = document.createElement('canvas'), cw = (canvas.width = Math.round(W * PX)), ch = (canvas.height = Math.round(H * PX)), g = canvas.getContext('2d');
  k.extrude(rectPts(W + 0.2, H + 0.2, 0.18, true), 0.12, TONE.navy, 0, 0, -0.1, { bevel: 0.03, n: 3, back: true, fade: 0 }); k.extrude(rectPts(W + 0.12, H + 0.12, 0.15, true), 0.03, TONE.cream, 0, 0.04, 0.012, { bevel: 0.01, n: 3, fade: 0 }); k.build(group, softMat, { still: false });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, H / 2 + 0.1, 0.048); group.add(face);
  let got = new Set(), hop = 0, hot = null, key = null, draws = 0;
  const shape = (id, cx, cy, on) => {
    const F = picture(id), b = catchGeometry(id).boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, s = Math.min((CELL * 0.8 * PX) / w, (CELL * 0.8 * PX) / h, 0.95 * PX * 1.35), ox = cx - ((b.min.x + b.max.x) / 2) * s, oy = cy + ((b.min.y + b.max.y) / 2) * s;
    const path = () => { g.beginPath(); for (const t of F) { t.P.forEach(([x, y], i) => (i ? g.lineTo(ox + x * s, oy - y * s) : g.moveTo(ox + x * s, oy - y * s))); g.closePath(); } }; g.lineJoin = 'round';
    if (!on) { path(); g.lineWidth = 7; g.strokeStyle = '#7d8b96'; g.stroke(); path(); g.lineWidth = 1.5; g.fillStyle = g.strokeStyle = '#33485a'; g.fill('nonzero'); g.stroke(); return; }
    path(); g.lineWidth = 8; g.strokeStyle = '#fffaf0'; g.stroke(); g.lineWidth = 1.2; for (const t of F) { g.beginPath(); t.P.forEach(([x, y], i) => (i ? g.lineTo(ox + x * s, oy - y * s) : g.moveTo(ox + x * s, oy - y * s))); g.closePath(); g.fillStyle = g.strokeStyle = t.c; g.fill(); g.stroke(); }
  };
  function draw() {
    const blink = hop > 0 && Math.floor(hop * 8) % 2 === 0, n = [...got].sort().join() + '|' + (hop > 0 ? hot + blink : ''); if (n === key) return; key = n; draws++; g.fillStyle = css(TONE.navyDeep); g.fillRect(0, 0, cw, ch);
    // header: a hook, how many of them
    const hy = 0.2 * PX; g.fillStyle = css(TONE.mustard); g.font = `700 ${Math.round(0.2 * PX)}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('CATCH OF THE DAY', 0.14 * PX, hy + 2, cw * 0.72); g.textAlign = 'right'; g.fillStyle = '#fff6e6'; g.fillText(`${got.size}/${CATCHES.length}`, cw - 0.14 * PX, hy + 2);
    CATCHES.forEach((c, i) => {
      const x = (0.08 + (i % COLS) * CELL) * PX, y = (0.36 + Math.floor(i / COLS) * CELL) * PX, q = CELL * PX, on = got.has(c.id); g.beginPath(); g.roundRect(x + 4, y + 4, q - 8, q - 8, 12);
      g.fillStyle = on ? (blink && hot === c.id ? '#fffaf0' : c.rare ? css(TONE.coral) : c.odd ? css(darker(TONE.mustard, 0.25)) : css(lighter(TONE.teal, 0.1))) : '#1c3140'; g.fill(); if (!on && c.rare) { g.lineWidth = 4; g.strokeStyle = css(TONE.mustard); g.stroke(); } shape(c.id, x + q / 2, y + q / 2, on);
    }); tex.needsUpdate = true;
  }
  draw(); globalThis.document?.fonts?.load?.('700 40px Fredoka').then(() => { key = null; draw(); }, () => {});
  return {
    group, face, w: W + 0.2, h: H + 0.2, get draws() { return draws; }, /** ids: what has been caught, any list. */ set(ids) { got = new Set([...ids].filter((i) => BUILD[i])); draw(); }, /** Its place lights up (call after set). */ flash(id) { hot = id; hop = 1; draw(); },
    update(dt) { if (hop <= 0) return; hop = Math.max(0, hop - dt / 1.6); const s = 1 + 0.05 * Math.sin(hop * Math.PI * 4) * hop; group.scale.set(s, s, 1); draw(); }, dispose() { tex.dispose(); face.geometry.dispose(); face.material.dispose(); group.removeFromParent(); },
  };
}
