// What stands in the streets: few kinds, slim and quiet, all in the town's two layers. t = { S, N }: details go into N (no shadow), a plain
// shape hidden inside them goes into S and throws the shadow. Everything stands on the ground at x, z; ry turns it (0 = faces the camera, +z).
import { TONE, darker, lighter, mix } from './color.js';
import { rectPts } from './outline.js';
import { carton, cone, tyreStack, castBox, castRound } from './stuff.js';
import { bush, flowers, castPlant, variant } from './plants.js';
import { mulberry32 } from '../voxel.js';
import { sheet } from './town-kit.js';
import { css } from './color.js';
import { FONT } from './signs.js';

const HALF = Math.PI / 2, IRON = 0x35424e, POST = TONE.navy, OPAL = 0xfff0c9;
/** Runs fn with both layers moved to x, y, z and turned. */
export const both = (t, x, y, z, ry, fn) => { t.S.push(x, y, z, ry); t.N.push(x, y, z, ry); fn(t.S, t.N); t.S.pop(); t.N.pop(); };

/** Crate and pallet for the streets: the kit's look at a fifth of its triangles (there are dozens of them, and nobody comes close). */
export function crate(k, x, y, z, { s = 0.55, c = TONE.woodLight, ry = 0 } = {}) {
  k.at(x, y, z, ry, () => {
    const d = darker(c, 0.14), h = s / 2; k.box(s - 0.04, s - 0.02, s - 0.04, [darker(c, 0.2), c], 0, 0.01, 0, { r: 0, open: 'y' });
    for (const q of [0, s - 0.09]) k.box(s, 0.09, s, d, 0, q, 0, { r: 0, open: 'yY' }); for (const u of [-1, 0, 1]) k.box(s * 0.27, 0.012, s - 0.014, lighter(c, u ? 0.1 : 0.02), u * s * 0.33, s - 0.006, 0, { r: 0, open: 'y' });
    k.at(0, h, h - 0.012, 0, () => k.box(0.07, s * 1.05, 0.016, d, 0, -s * 0.52, 0, { r: 0, open: 'yYz' }), 1, 0, 0.72);
  });
}
export function pallet(k, x, z, { y = 0, ry = 0, w = 1.1, d = 0.85, c = TONE.woodLight } = {}) {
  k.at(x, y, z, ry, () => { for (let i = 0; i < 5; i++) k.box(w / 5 - 0.045, 0.03, d, i % 2 ? c : lighter(c, 0.09), -w / 2 + (i + 0.5) * (w / 5), 0.1, 0, { r: 0, open: 'y' }); for (const s of [-1, 0, 1]) k.box(w, 0.095, 0.09, darker(c, 0.3), 0, 0, s * (d / 2 - 0.05), { r: 0, open: 'yY' }); });
}
/** Steel drum with two hoops, 0.88 m. */
export function oilDrum(k, x, z, { c = TONE.teal, y = 0, h = 0.88, seg = 11 } = {}) { const r = 0.285; k.lathe([[r - 0.01, 0], [r - 0.01, h * 0.33], [r + 0.012, h * 0.35, 0.01], [r - 0.01, h * 0.38], [r - 0.01, h * 0.63], [r + 0.012, h * 0.65, 0.01], [r - 0.01, h * 0.68], [r, h, 0.012], [r - 0.03, h - 0.03], [0, h - 0.03]], [darker(c, 0.18), lighter(c, 0.06)], x, y, z, { seg, fade: 0, turn: x * 3 }); k.cyl(0.035, 0.035, 0.012, TONE.steel, x + 0.12, y + h - 0.03, z + 0.08, { seg: 5, r: 0 }); }
/** Street lamp: a slim post that bends over the road, an opal bowl under a small cap. The arm reaches towards +z of its own frame. */
export function lamp(t, x, z, ry = 0, { h = 3.7, out = 0.95 } = {}) {
  both(t, x, 0, z, ry, (S, N) => {
    S.tube([[0, 0.3, 0], [0, h, 0, 0.5], [0, h + 0.18, out]], 0.042, POST, 0, 0, 0, { sides: 5, bendN: 3, caps: false });
    N.lathe([[0.13, 0], [0.13, 0.07, 0.02], [0.075, 0.14, 0.03], [0.055, 0.62, 0.02], [0.042, 0.66]], [darker(POST, 0.2), POST], 0, 0, 0, { seg: 9 });
    S.lathe([[0.17, 0], [0.14, 0.07, 0.03], [0.04, 0.13, 0.02], [0, 0.13]], POST, 0, h + 0.15, out + 0.1, { seg: 10, fade: 0 });
    N.glow(() => N.ball(0.2, 0.1, 0.2, [OPAL, 0xffe3a0], 0, h + 0.1, out + 0.1, { detail: 1, fade: 0 }));
  });
}
/** Old-town lantern for Main Street and the park: two opal globes, and in summer a basket of flowers. */
export function lantern(t, x, z, ry = 0, { basket = false, h = 2.55 } = {}) {
  both(t, x, 0, z, ry, (S, N) => {
    N.lathe([[0.15, 0], [0.15, 0.1, 0.02], [0.085, 0.2, 0.04], [0.06, 0.72, 0.02], [0.045, 0.78]], [darker(POST, 0.2), POST], 0, 0, 0, { seg: 7 });
    S.cyl(0.036, 0.046, h - 0.5, POST, 0, 0.6, 0, { seg: 6, r: 0 });
    for (const s of [-1, 1]) {
      S.tube([[0, h - 0.24, 0], [s * 0.36, h - 0.24, 0, 0.14], [s * 0.36, h - 0.02, 0]], 0.024, POST, 0, 0, 0, { sides: 4, caps: false });
      N.glow(() => N.ball(0.15, 0.15, 0.15, [0xffe2a0, OPAL], s * 0.36, h + 0.1, 0, { detail: 1, fade: 0 }));
      N.lathe([[0.075, 0], [0.05, 0.05, 0.02], [0, 0.07]], POST, s * 0.36, h + 0.225, 0, { seg: 8, fade: 0 }); S.ball(0.12, 0.12, 0.12, POST, s * 0.36, h + 0.1, 0, { detail: 0, fade: 0 });
    }
    N.lathe([[0.05, 0], [0.02, 0.12, 0.02], [0, 0.18]], POST, 0, h + 0.06, 0, { seg: 6, fade: 0 });
    if (basket) for (const s of [-1, 1]) { N.lathe([[0.03, 0], [0.13, 0.12, 0.03], [0.13, 0.15]], TONE.woodDark, 0, h - 0.86, s * 0.17, { seg: 7, fade: 0 }); N.ball(0.17, 0.13, 0.16, [0x3f8659, 0x8cc774], 0, h - 0.62, s * 0.17, { detail: 0, fade: 0 }); for (let i = 0; i < 4; i++) N.ball(0.055, 0.045, 0.055, s > 0 ? 0xf6a8b8 : TONE.coral, Math.sin(i * 1.57 + s) * 0.11, h - 0.55 - (i % 2) * 0.03, s * 0.17 + Math.cos(i * 1.57 + s) * 0.1, { detail: 0, fade: 0 }); }
  });
}
/** Bench on two iron frames; faces +z of its frame. */
export function bench(t, x, z, ry = 0, w = 1.5) {
  both(t, x, 0, z, ry, (S, N) => {
    const c = TONE.woodLight, b = (y, q, h, d, rx, col) => N.at(0, y, q, 0, () => N.box(w, h, d, [darker(col, 0.16), col], 0, 0, 0, { r: 0, open: 'y' }), 1, rx); for (let i = 0; i < 4; i++) b(0.42, 0.2 - i * 0.115, 0.035, 0.09, 0, i % 2 ? c : lighter(c, 0.08)); for (let i = 0; i < 2; i++) b(0.56 + i * 0.15, -0.21 - i * 0.03, 0.1, 0.035, -0.18, i ? lighter(c, 0.08) : c);
    for (const s of [-1, 1]) { N.box(0.05, 0.42, 0.42, IRON, s * (w / 2 - 0.16), 0, 0.02, { r: 0, open: 'yY' }); N.box(0.05, 0.42, 0.05, IRON, s * (w / 2 - 0.16), 0.4, -0.24, { r: 0, open: 'y', rx: -0.18 }); }
    S.box(w - 0.1, 0.05, 0.34, 0x5a4030, 0, 0.36, 0.02, { r: 0 }); S.box(w - 0.1, 0.24, 0.02, 0x5a4030, 0, 0.55, -0.235, { r: 0 });
  });
}
export function bin(t, x, z, c = 0x3f6f74) { t.N.lathe([[0.17, 0], [0.2, 0.5], [0.23, 0.52, 0.015], [0.23, 0.6, 0.015], [0.17, 0.6], [0.15, 0.44], [0, 0.44]], [darker(c, 0.2), c], x, 0, z, { seg: 11, fade: 0, colors: (y, r) => (r < 0.165 && y < 0.59 && y > 0.3 ? 0x1f2a30 : y > 0.51 ? lighter(c, 0.18) : c) }); castRound(t.S, x, z, 0.17, 0.42); }
export function hydrant(t, x, z, c = 0xdf6353) {
  const { S, N } = t;
  N.lathe([[0.15, 0], [0.15, 0.05, 0.015], [0.1, 0.07], [0.095, 0.4], [0.135, 0.42], [0.135, 0.46, 0.012], [0.11, 0.47], [0.09, 0.56, 0.05], [0, 0.6]], [darker(c, 0.2), c], x, 0, z, { seg: 8 });
  N.drum(0.05, 0.36, lighter(c, 0.1), x, 0.32, z, { axis: 'x', seg: 7, r: 0.012 }); N.cyl(0.03, 0.03, 0.05, TONE.mustard, x, 0.59, z, { seg: 6, r: 0.008 }); castRound(S, x, z, 0.08, 0.5);
}
/** Letter box: a rounded pillar with a slot under a small hood. */
export function postBox(t, x, z, ry = 0, c = 0x2f6fa5) {
  both(t, x, 0, z, ry, (S, N) => {
    N.box(0.5, 0.06, 0.4, darker(c, 0.35), 0, 0, 0, { r: 0.02, open: 'y' });
    N.extrude([[-0.23, 0, 0.02], [0.23, 0, 0.02], [0.23, 0.98, 0.2], [-0.23, 0.98, 0.2]], 0.36, [darker(c, 0.12), lighter(c, 0.08)], 0, 0.06, -0.18, { n: 3, bevel: 0.03, back: true });
    N.box(0.3, 0.045, 0.03, darker(c, 0.6), 0, 0.72, 0.185, { r: 0, open: 'z' }); N.box(0.34, 0.03, 0.06, lighter(c, 0.15), 0, 0.775, 0.2, { r: 0.01, open: 'z' }); N.box(0.24, 0.16, 0.012, TONE.cream, 0, 0.42, 0.18, { r: 0, open: 'z' });
    castBox(S, 0, 0, 0.42, 0.95, 0.34);
  });
}
/** Grey-green electric cabinet with two doors. */
export function cabinet(t, x, z, ry = 0) {
  both(t, x, 0, z, ry, (S, N) => {
    const c = 0x8fa396;
    N.box(0.8, 0.08, 0.4, TONE.concrete, 0, 0, 0, { r: 0.01, open: 'y' }); N.box(0.74, 0.92, 0.34, [darker(c, 0.1), c], 0, 0.08, 0, { r: 0.02, open: 'y' }); N.box(0.8, 0.05, 0.42, lighter(c, 0.12), 0, 1.0, 0, { r: 0.015 });
    for (const s of [-1, 1]) { N.box(0.33, 0.76, 0.014, lighter(c, 0.07), s * 0.175, 0.15, 0.175, { r: 0, open: 'z' }); N.box(0.2, 0.1, 0.008, darker(c, 0.3), s * 0.175, 0.72, 0.19, { r: 0, open: 'z' }); }
    castBox(S, 0, 0, 0.74, 1.0, 0.36);
  });
}
/** Steel skip with two lids on wheels, 1.7 x 1.05. */
export function dumpster(t, x, z, ry = 0, c = 0x3f7f6a) {
  both(t, x, 0, z, ry, (S, N) => {
    const lid = darker(c, 0.28);
    for (const a of [-1, 1]) for (const b of [-1, 1]) N.drum(0.07, 0.06, TONE.rubber, a * 0.62, 0.07, b * 0.34, { axis: 'x', seg: 6, r: 0 });
    N.box(1.62, 0.82, 0.98, [darker(c, 0.14), c], 0, 0.12, 0, { r: 0, open: 'yY' }); N.box(1.7, 0.07, 1.06, lighter(c, 0.08), 0, 0.9, 0, { r: 0, open: 'y' });
    for (const s of [-1, 1]) { N.box(0.8, 0.07, 0.96, lid, s * 0.415, 0.975, -0.02, { r: 0.03, rx: 0.07 }); N.box(0.24, 0.05, 0.05, TONE.steelDark, s * 0.415, 0.985, 0.5, { r: 0, open: 'yz' }); N.box(0.12, 0.62, 0.05, darker(c, 0.1), s * 0.5, 0.2, 0.5, { r: 0, open: 'yz' }); N.box(0.08, 0.14, 0.5, darker(c, 0.2), s * 0.85, 0.55, 0, { r: 0, open: s > 0 ? 'x' : 'X' }); }
    castBox(S, 0, 0, 1.6, 0.98, 0.98);
  });
}
/** Wheelie bins side by side, one colour of lid per kind of waste. */
export function wheelies(t, x, z, ry = 0, lids = [0x3f7fb8, TONE.mustard, 0x4f9f68]) {
  both(t, x, 0, z, ry, (S, N) => {
    lids.forEach((l, i) => {
      const u = (i - (lids.length - 1) / 2) * 0.63, a = Math.sin(i * 2.3 + x) * 0.07, B = 0x5b6771;
      N.at(u, 0, 0, a, () => {
        N.box(0.5, 0.8, 0.52, [darker(B, 0.2), B], 0, 0.06, 0, { r: 0, taper: 1.12, open: 'yY' }); N.box(0.6, 0.09, 0.63, [darker(l, 0.1), l], 0, 0.86, 0.01, { r: 0.045 }); N.box(0.42, 0.035, 0.05, darker(l, 0.25), 0, 0.93, -0.33, { r: 0, open: 'y' });
        for (const s of [-1, 1]) N.drum(0.09, 0.05, TONE.rubber, s * 0.24, 0.09, -0.24, { axis: 'x', seg: 6, r: 0 });
      });
      S.box(0.44, 0.84, 0.46, 0x2b3037, u, 0.03, 0, { r: 0, ry: a, open: 'y' });
    });
  });
}
/** Pallets with goods strapped on: kind 'crates', 'cartons' or 'sacks'. 1.2 x 1.1. */
export function goods(t, x, z, ry = 0, { n = 1, kind = 'crates', seed = variant(x, z) } = {}) {
  const rnd = mulberry32(seed);
  both(t, x, 0, z, ry, (S, N) => {
    for (let i = 0; i < n; i++) pallet(N, 0, 0, { y: i * 0.135, ry: i ? (rnd() - 0.5) * 0.08 : 0 });
    const y = n * 0.135 + 0.002;
    if (kind === 'crates') { crate(N, -0.26, y, -0.02, { s: 0.48, ry: 0.06 }); crate(N, 0.27, y, 0.03, { s: 0.46, ry: -0.1, c: 0xc08a58 }); if (rnd() < 0.6) crate(N, -0.02, y + 0.485, 0, { s: 0.42, ry: 0.25 }); }
    else if (kind === 'cartons') { carton(N, -0.25, y, 0, 0.48, 0.42, 0.7); carton(N, 0.27, y, -0.12, 0.46, 0.34, 0.44, { c: 0xd6ab78 }); carton(N, 0.25, y, 0.26, 0.4, 0.24, 0.28); carton(N, -0.2, y + 0.42, -0.06, 0.42, 0.3, 0.42, { ry: 0.12, c: 0xd6ab78 }); }
    else for (let i = 0; i < 5; i++) N.box(0.5, 0.17, 0.34, [0xb9a686, 0xdccaa6], (i % 2 ? 0.26 : -0.26) * (i < 4 ? 1 : 0.2), y + Math.floor(i / 2) * 0.165, i < 4 ? (i < 2 ? -0.02 : 0.03) : 0, { r: 0.07, ry: (rnd() - 0.5) * 0.14, open: 'y' });
    for (const q of [-1, 1]) S.box(0.26, 0.17 + (q < 0 ? 0.1 : 0), 0.22, 0xa87d50, q * 0.26, y - 0.01, kind === 'cartons' && q > 0 ? -0.12 : 0, { r: 0, open: 'y' }); S.box(0.9, y - 0.03, 0.7, 0x5a4636, 0, 0, 0, { r: 0, open: 'y' });
  });
}
/** Two or three drums. */
export function drums(t, x, z, list, ry = 0) { both(t, x, 0, z, ry, (S, N) => list.forEach((c, i) => { const u = (i - (Math.min(list.length, 3) - 1) / 2) * 0.62, q = list.length === 3 && i === 1 ? -0.5 : list.length > 3 && i > 1 ? 0.62 : 0, a = list.length > 3 ? ((i % 2) - 0.5) * 0.62 : u; oilDrum(N, a, q, { c, band: null, seg: 12 }); castRound(S, a, q, 0.29, 0.86); })); }
/** Three hoops with bicycles of these colours leaning on them (null = an empty hoop). Hoops 0.7 m apart along x. */
export function bikes(t, x, z, ry, list) {
  both(t, x, 0, z, ry, (S) => list.forEach((c, i) => {
    const N = S, u = (i - (list.length - 1) / 2) * 0.68;
    S.tube([[u, 0, -0.3], [u, 0.72, -0.3, 0.2], [u, 0.72, 0.3, 0.2], [u, 0, 0.3]], 0.026, TONE.steelMid, 0, 0, 0, { sides: 5, bendN: 3, caps: false });
    if (c === null) return;
    N.at(u + 0.13, 0, 0.06, 0, () => {
      const wheel = (z0) => { N.at(0, 0.31, z0, HALF, () => N.tube(Array.from({ length: 12 }, (_, k) => [Math.cos((k / 12) * 6.283) * 0.29, Math.sin((k / 12) * 6.283) * 0.29, 0, 0]), 0.026, TONE.rubber, 0, 0, 0, { sides: 4, closed: true, bend: 0 })); N.drum(0.05, 0.05, TONE.steel, 0, 0.31, z0, { axis: 'x', seg: 6, r: 0 }); };
      wheel(-0.5); wheel(0.5);
      const bar = (a, b, q = 0.024, col = c) => N.tube([a, b], q, col, 0, 0, 0, { sides: 4, caps: false });
      bar([0, 0.31, -0.5], [0, 0.34, -0.06]); bar([0, 0.31, -0.5], [0, 0.68, -0.18]); bar([0, 0.34, -0.06], [0, 0.78, -0.22]); bar([0, 0.34, -0.06], [0, 0.72, 0.34], 0.03); bar([0, 0.69, -0.18], [0, 0.75, 0.33], 0.03); bar([0, 0.31, 0.5], [0, 0.92, 0.29], 0.026);
      bar([-0.25, 0.94, 0.25], [0.25, 0.94, 0.25], 0.02, TONE.steelDark); N.box(0.13, 0.05, 0.25, TONE.woodDark, 0, 0.78, -0.25, { r: 0.02 });
    });
  }));
}
/** Young street tree: a flush iron grate, a low round guard, a narrow crown that stays off the road. */
export function streetTree(t, x, z, { s = 1, seed = variant(x, z) } = {}) {
  const { S, N } = t, rnd = mulberry32(seed), g = [0x5fae5f, 0x6dbb62, 0x7bbd5c][(rnd() * 3) | 0], y = 0.03;
  N.patch(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.06, 0x6f7a80, y + 0.005); N.patch(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0.05, 0x4b555c, y + 0.0095);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; N.at(x, y + 0.014, z, a, () => N.area(0.17, 0.35, -0.02, 0.02, 0, 0x7d888e)); }
  N.lathe([[0.17, 0], [0.12, 0.02], [0, 0.03]], TONE.soil, x, y + 0.012, z, { seg: 9, fade: 0 });
  N.at(x, 0, z, 0.4, () => { for (let i = 0; i < 4; i++) { const a = i * HALF; N.cyl(0.016, 0.016, 0.46, IRON, Math.sin(a) * 0.25, 0.03, Math.cos(a) * 0.25, { seg: 4, r: 0 }); } for (const h of [0.2, 0.48]) N.tube(Array.from({ length: 10 }, (_, k) => [Math.cos((k / 10) * 6.283) * 0.25, h, Math.sin((k / 10) * 6.283) * 0.25, 0]), 0.018, IRON, 0, 0, 0, { sides: 4, closed: true, bend: 0 }); });
  const h = 1.25 * s, leaf = (dx, dy, dz, r, c, cut) => N.ball(r, r * 0.95, r, [darker(c, 0.32), mix(c, 0xe4f29a, 0.32)], x + dx, h + dy, z + dz, { detail: r > 0.4 ? 1 : 0, bump: (a, b, d) => 0.09 * (Math.sin(a * 4.7 + seed) * Math.sin(b * 5.3) + Math.sin(d * 5.1 + seed) * 0.8), fade: 0, cut });
  N.tube([[x, 0, z], [x + 0.02, h * 0.6, z], [x, h + 0.35, z]], (q) => 0.062 - q * 0.02, TONE.woodDark, 0, 0, 0, { sides: 6, caps: false });
  leaf(0, 0.55 * s, 0, 0.52 * s, g, -0.9); for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd(); leaf(Math.sin(a) * 0.24 * s, (0.32 + rnd() * 0.12) * s, Math.cos(a) * 0.24 * s, 0.36 * s, mix(g, 0x52a862, 0.4), -0.7); } leaf(0.03, 1.02 * s, 0, 0.36 * s, lighter(g, 0.05), -0.3);
  S.cyl(0.05, 0.06, h + 0.2, TONE.woodDark, x, 0, z, { seg: 4, r: 0 }); S.ball(0.37 * s, 0.5 * s, 0.37 * s, 0x4f8f56, x, h + 0.58 * s, z, { detail: 1, fade: 0 });
}
/** Long flower box in stone. */
export function flowerBox(t, x, z, w = 1.4, d = 0.4, ry = 0, c = 0xd9d0bf) {
  both(t, x, 0, z, ry, (S, N) => { N.extrude(rectPts(w, d, 0.07), 0.34, [darker(c, 0.14), c], 0, 0, 0, { flat: true, bevel: 0.02, holes: [rectPts(w - 0.13, d - 0.13, 0.04).reverse()], fade: 0.12 }); N.box(w - 0.1, 0.02, d - 0.1, TONE.soil, 0, 0.27, 0, { r: 0 }); flowers(N, 0, 0.29, 0, w - 0.2, d - 0.16, { n: Math.round(w * 9), h: 0.13 }); castBox(S, 0, 0, w, 0.36, d); });
}
/** Boards of a street corner: the street's name and which way it runs. blades = [[text, 'e' | 'w' | 'n' | 's'], ...] from the top. */
export function namePost(t, x, z, blades) {
  const { S, N } = t; S.cyl(0.032, 0.038, 2.5, TONE.steelDark, x, 0, z, { seg: 6, r: 0 }); N.ball(0.06, 0.06, 0.06, TONE.coral, x, 2.55, z, { detail: 0 });
  blades.forEach(([text, d], i) => {
    const y = 2.28 - i * 0.31, name = 'street:' + text + d;
    sheet.cell(name, 250, 52, (g, w, h) => {
      g.fillStyle = css(TONE.navy); g.fillRect(0, 0, w, h); g.fillStyle = css(TONE.cream); g.font = `600 31px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, 14, h / 2 + 2);
      g.translate(w - 27, h / 2); g.rotate({ e: 0, s: HALF, w: Math.PI, n: -HALF }[d]); g.strokeStyle = css(TONE.mustard); g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(3, -9); g.lineTo(12, 0); g.lineTo(3, 9); g.stroke();
    });
    S.box(1.3, 0.27, 0.035, darker(TONE.navy, 0.12), x + 0.5, y - 0.135, z + 0.045, { r: 0.012 }); N.face(name, 1.25, 0.24, x + 0.5, y, z + 0.069, { bright: 1.1 });
  });
}
export { cone, carton, tyreStack, castBox, castRound, castPlant };
