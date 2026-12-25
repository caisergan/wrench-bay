// Small things people carry and pick up, made with the kit: spare part "tire", spare part "oil", the bundle of cash.
// One merged geometry each, cached; origin at the bottom centre. A part fills 0.5 x PART_H x 0.5, so a pile has no air in it.
import * as THREE from 'three';
import { PALETTE as P, PAINT_COLORS } from '../../config.js';
import { Sculpt, softMat } from './sculpt.js';
import { crowd } from '../crowd.js';
import { undersides, ground } from './shade.js';
import { rectPts, ringPts } from './outline.js';
import { TONE, darker, lighter } from './color.js';

const cache = new Map();
/** Shared, cached geometry built by draw(k). */
export function shape(key, draw, shades = [undersides()]) {
  let g = cache.get(key);
  if (!g) { const k = new Sculpt({ shades }); draw(k); cache.set(key, g = k.geometry()); }
  return g;
}
export function solid(geo, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(geo, softMat); m.castShadow = cast; m.receiveShadow = receive; return crowd(m); }

/** A free-standing prop: Group with one mesh, plus plain hidden shapes that throw its shadow (cast(k)) when it has many triangles. */
export function prop(key, draw, cast = null, { h = 0.6, k = 0.2 } = {}) {
  const g = new THREE.Group(); g.add(solid(shape(key, draw, [undersides(), ground({ h, k })]), { cast: !cast }));
  if (cast) g.add(solid(shape(key + '|cast', cast), { receive: false }));
  return g;
}

/** Outline of an oil drop, tip up, centre at 0, 0, about 2.3 r tall. */
export const dropPts = (r, n = 7) => { const p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI * 1.17 + (i / n) * Math.PI * 1.34; p.push([Math.cos(a) * r, Math.sin(a) * r - r * 0.25]); } p.push([0, r * 1.35]); return p; };

/** A print on an upright face: the outline alone, no edge (x right, y up, facing +z). */
const print = (k, pts, c, x, y, z) => k.at(x, y, z, 0, () => k.flat(pts.map(([a, b, r]) => [a, -b, r]), c, 0, 0, 0, { n: 1 }), 1, Math.PI / 2);
function tire(k) {
  const R = 0.238, h = 0.25, dk = 0x2b3037, mid = 0x434a55, hole = 0x1b1f25;
  // two tread blocks with a groove between them, sidewall, rim with five spokes over a dark dish
  k.lathe([[R * 0.86, 0], [R, 0.04], [R, 0.1], [R * 0.93, 0.124], [R, 0.148], [R, h - 0.04], [R * 0.86, h - 0.002], [R * 0.58, h - 0.014]], mid, 0, 0, 0,
    { seg: 12, fade: 0, colors: (y, r) => (r > R * 0.985 ? dk : y > 0.104 && y < 0.146 ? hole : r > R * 0.8 ? 0x3a414b : mid) });
  k.lathe([[R * 0.57, h - 0.016], [R * 0.47, h - 0.018], [R * 0.42, h - 0.07], [0, h - 0.07]], TONE.steel, 0, 0, 0, { seg: 9, fade: 0, colors: (y, r) => (r > R * 0.45 ? 0xdfe5e8 : 0x59646f) });
  for (let i = 0; i < 5; i++) k.box(0.044, 0.03, R * 0.44, 0xc3ccd2, Math.sin(i * 1.2566) * R * 0.25, h - 0.058, Math.cos(i * 1.2566) * R * 0.25, { ry: i * 1.2566, r: 0, open: 'yzZ', fade: 0 });
  k.cyl(0.034, 0.034, 0.045, 0x3a434d, 0, h - 0.06, 0, { seg: 6, r: 0 });
}
function oil(k) {
  const Y = P.accent, D = 0.066;
  // the jug as two mirrored halves: shoulder rising to the neck on the right, carry handle with its opening on the left
  const body = (m) => { const q = [[-0.108, 0.004, 0.02], [0.108, 0.004, 0.02], [0.108, 0.14, 0.05], [0.07, 0.19, 0.02], [0.016, 0.19, 0.012], [0.006, 0.222, 0.014], [-0.108, 0.222, 0.03]].map(([x, y, r]) => [x * m, y, r]); return m > 0 ? q : q.reverse(); };
  const hole = (m) => { const q = [[-0.082, 0.142, 0.012], [-0.082, 0.194, 0.012], [-0.02, 0.194, 0.01], [-0.012, 0.142, 0.012]].map(([x, y, r]) => [x * m, y, r]); return m > 0 ? q : q.reverse(); };
  for (const m of [1, -1]) k.at(0, 0, 0, m > 0 ? 0 : Math.PI, () => {
    k.extrude(body(m), D, [darker(Y, 0.12), lighter(Y, 0.05)], 0, 0, 0, { bevel: 0.009, holes: [hole(m)], fade: 0.12 });
    print(k, rectPts(0.17, 0.096, 0.014), TONE.cream, 0, 0.07, D + 0.005);
    print(k, dropPts(0.026, 6), TONE.navy, 0, 0.066, D + 0.0105);
  });
  k.cyl(0.03, 0.032, 0.03, darker(Y, 0.15), 0.046, 0.183, 0, { seg: 9, r: 0 }); k.cyl(0.037, 0.04, 0.044, TONE.coral, 0.046, 0.206, 0, { seg: 9, r: 0.01 });
}
function cash(k) {
  const w = 0.42, d = 0.26, h = 0.09;                                      // = CASH_H
  k.box(w, h, d, [darker(P.cashDark, 0.12), P.cash], 0, 0, 0, { r: 0.014, open: 'y', fade: 0 });
  k.flat(rectPts(w - 0.07, d - 0.07, 0.025), lighter(P.cash, 0.42), 0, h + 0.004, 0, { n: 1 });
  k.box(0.105, h + 0.011, d + 0.014, 0xf4ecd2, 0, 0, 0, { r: 0.01, open: 'y', fade: 0.12 });
  for (const s of [-1, 1]) k.flat(rectPts(0.075, 0.1, 0.034), P.cashDark, s * 0.118, h + 0.008, 0, { n: 2 });
}
/** Lightning bolt, centre at 0, 0, h tall. */
export const boltPts = (h) => [[0.1, 0.5], [-0.27, -0.06], [-0.03, -0.06], [-0.12, -0.5], [0.27, 0.1], [0.03, 0.1]].map(([x, y]) => [x * h, y * h]);
export const BLUE = 0x4f9bd9, LILAC = 0x9b8fd4;

/** Car battery w x h x d: lid with a rim, two terminals. mark: + and - on the lid. */
export function battery(k, w, h, d, { c = BLUE, mark = false } = {}) {
  const hl = h * 0.2, t = Math.min(w, d) * 0.13, x = w * 0.31, y = h * 0.8;
  k.box(w - 0.02, h - hl + 0.01, d - 0.02, [darker(c, 0.2), c], 0, 0, 0, { r: 0.02, open: 'yY', fade: 0 });
  k.box(w, hl, d, lighter(c, 0.24), 0, h - hl, 0, { r: 0.018, open: 'y', fade: 0 });
  for (const s of [-1, 1]) k.cyl(t, t * 1.15, h * 0.2, s < 0 ? 0xe2564c : 0x2b323b, s * x, h - 0.002, -d * 0.16, { seg: 6, r: 0 });
  if (!mark) return;
  for (const s of [-1, 1]) k.box(0.075, 0.006, 0.022, TONE.paint, s * x, h - 0.001, d * 0.22, { r: 0, open: 'y', fade: 0 });
  for (const s of [-1, 1]) k.box(0.022, 0.006, 0.0265, TONE.paint, -x, h - 0.001, d * 0.22 + s * 0.02425, { r: 0, open: 'y', fade: 0 });
  print(k, rectPts(w * 0.62, y * 0.62, 0.02), TONE.cream, 0, y * 0.5, d / 2 - 0.004);
  print(k, boltPts(y * 0.56), TONE.mustardDeep, 0, y * 0.5, d / 2 + 0.001);
}
/** Toy V8 as on the job icon: coral block, sump, two valve covers, a round air filter on top; about 0.46 x 0.25 x 0.36. */
function engine(k) {
  const C = TONE.coral;
  k.box(0.34, 0.05, 0.2, TONE.iron, 0, 0, 0, { r: 0.015, open: 'yY', fade: 0 });
  k.box(0.42, 0.125, 0.28, [darker(C, 0.2), C], 0, 0.04, 0, { r: 0.03, open: 'y', fade: 0 });
  for (const s of [-1, 1]) {
    k.at(0, 0.135, s * 0.115, 0, () => k.box(0.36, 0.055, 0.12, [darker(C, 0.3), lighter(C, 0.16)], 0, 0, 0, { r: 0.022, open: 'y', fade: 0 }), 1, s * 0.42);
    for (const x of [-0.13, 0, 0.13]) k.box(0.05, 0.05, 0.04, TONE.steelDark, x, 0.06, s * 0.155, { r: 0, open: s > 0 ? 'z' : 'Z', fade: 0 });
  }
  k.drum(0.075, 0.035, TONE.rubber, 0.217, 0.095, 0, { seg: 9, r: 0 });
  k.cyl(0.05, 0.05, 0.05, TONE.iron, 0, 0.16, 0, { seg: 6, r: 0, open: 'yY' });
  k.lathe([[0.1, 0.2], [0.106, 0.238, 0.012], [0, 0.238]], TONE.cream, 0, 0, 0, { seg: 10, fade: 0.25 }); k.cyl(0.036, 0.04, 0.012, C, 0, 0.238, 0, { seg: 7, r: 0, fade: 0 });
}
/** Tin of paint r x h with a rolled rim. lid: closed, with a lid in its colour; else open: you look at the paint. */
export function paintTin(k, x, y, z, r, h, c, { seg = 9, metal = 0xc6d0d6, lid = true, plain = false } = {}) {
  const q = lid ? h - 0.01 : h - 0.035;
  k.lathe([[r * 0.97, 0], [r * 0.97, h * 0.88]], [darker(c, 0.18), c], x, y, z, { seg, fade: 0 });
  if (plain) { k.lathe([[r * 1.03, h * 0.84], [r * 1.03, h], [0, h]], metal, x, y, z, { seg, fade: 0 }); return; }                         // in the shade of a shelf
  k.lathe([[r * 1.03, h * 0.84], [r * 1.03, h], [r * 0.84, h], [r * 0.82, q]], metal, x, y, z, { seg, fade: 0 });
  k.lathe([[r * 0.83, q], [0, q]], lid ? c : lighter(c, 0.14), x, y, z, { seg, fade: 0 });
}
function paint(k) {
  const r = 0.178, h = 0.235;
  paintTin(k, 0, 0, 0, r, h, LILAC, { seg: 12 }); k.lathe([[r * 1.03, 0], [r * 1.03, 0.03]], 0x98a5ae, 0, 0, 0, { seg: 12, fade: 0 });
  // the drip from the last pour, the label, the wire handle hanging in front
  k.extrude([[-0.045, 0.02, 0.02], [-0.012, 0, 0.012], [0.012, 0.05, 0.01], [0.03, 0.045, 0.01], [0.045, 0.1], [-0.045, 0.1]], 0.012, darker(LILAC, 0.22), 0.085, h - 0.1, r * 0.89, { ry: 0.46, bevel: 0.004, fade: 0 });
  k.tube([[-r - 0.012, h - 0.05, 0], [-r * 0.8, 0.1, r * 0.78], [0, 0.055, r + 0.018], [r * 0.8, 0.1, r * 0.78], [r + 0.012, h - 0.05, 0]], 0.009, TONE.steelDark, 0, 0, 0, { sides: 3, bend: 0.1, bendN: 1, caps: false });
}
const lum = (hex) => ((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11;
/** Spray-paint canister on its side, cap towards +x: seen from above it is one long strip of the colour. */
function spray(k, hex) {
  const R = 0.118, ink = lum(hex) > 215 ? TONE.navy : lum(hex) < 70 ? 0xe9eef0 : TONE.cream;
  k.at(0.06, R + 0.004, 0, 0, () => {
    const seg = 11, o = { seg, fade: 0, turn: Math.PI / 11 };
    k.lathe([[0, -0.25], [R * 0.8, -0.25], [R, -0.245, 0.01], [R, -0.205]], darker(hex, 0.32), 0, 0, 0, o);
    k.lathe([[R - 0.004, -0.21], [R - 0.004, 0.1]], hex, 0, 0, 0, o);
    for (const y of [-0.15, 0.03]) k.lathe([[R, y], [R, y + 0.045]], ink, 0, 0, 0, o);
    k.lathe([[R, 0.09], [R, 0.105, 0.01], [R * 0.66, 0.155, 0.02], [R * 0.6, 0.17]], [0x9aa7b0, 0xdbe2e6], 0, 0, 0, o);
    k.lathe([[R * 0.72, 0.165], [R * 0.68, 0.268, 0.025], [0, 0.268]], hex, 0, 0, 0, o);
  }, 1, 0, -Math.PI / 2);
}
/** Gold service case: two shells with a dark seam, corner caps, handle, a star on the lid. */
function premium(k) {
  const G = 0xe8b923, K = 0x2b2f36;
  k.box(0.46, 0.1, 0.33, [darker(G, 0.3), darker(G, 0.08)], 0, 0, 0, { r: 0.022, open: 'yY', fade: 0 });
  k.box(0.44, 0.02, 0.31, K, 0, 0.096, 0, { r: 0, open: 'yY', fade: 0 });
  k.box(0.46, 0.1, 0.33, [G, lighter(G, 0.12)], 0, 0.112, 0, { r: 0.028, open: 'y', fade: 0 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.065, 0.105, 0.065, darker(G, 0.24), x * 0.205, 0.112, z * 0.14, { r: 0.02, open: 'y', fade: 0 });
  k.extrude(ringPts(5, 0.085, { inner: 0.038, turn: Math.PI / 2 }), 0.012, 0xfff3c4, 0, 0.21, 0.055, { flat: true, bevel: 0.004 });
  k.tube([[-0.09, 0.205, -0.075], [-0.085, 0.243, -0.075], [0.085, 0.243, -0.075], [0.09, 0.205, -0.075]], 0.015, K, 0, 0, 0, { sides: 5, bend: 0.03, bendN: 1, caps: false });
  for (const x of [-1, 1]) k.box(0.055, 0.075, 0.014, K, x * 0.12, 0.07, 0.169, { r: 0.006, open: 'z', fade: 0 });
}
/** Tin lunch box: red, cream band, domed lid, handle, silver latches. */
function lunch(k) {
  const R = 0xe5484d;
  k.box(0.4, 0.1, 0.26, [darker(R, 0.3), R], 0, 0, 0, { r: 0.025, open: 'yY', fade: 0 });
  k.box(0.41, 0.05, 0.27, TONE.cream, 0, 0.09, 0, { r: 0.02, open: 'yY', fade: 0 });
  k.box(0.4, 0.09, 0.26, [R, lighter(R, 0.1)], 0, 0.13, 0, { r: 0.05, n: 2, open: 'y', fade: 0 });
  k.tube([[-0.09, 0.214, 0], [-0.085, 0.252, 0], [0.085, 0.252, 0], [0.09, 0.214, 0]], 0.014, TONE.steelDark, 0, 0, 0, { sides: 5, bend: 0.03, bendN: 1, caps: false });
  for (const x of [-1, 1]) k.box(0.05, 0.075, 0.014, 0xd7dde0, x * 0.11, 0.09, 0.139, { r: 0.006, open: 'z', fade: 0 });
}
const PARTS = { tire, oil, battery: (k) => battery(k, 0.42, 0.215, 0.28, { mark: true }), engine, paint, premium, lunch, other: (k) => k.box(0.4, 0.22, 0.4, TONE.paint, 0, 0, 0, { r: 0.03 }) };
export function kitPart(type) {
  if (type.startsWith('spray:')) return solid(shape('part-' + type, (k) => spray(k, PAINT_COLORS[type.slice(6)]?.hex ?? 0xcccccc)));
  const t = PARTS[type] ? type : 'other';
  return solid(shape('part-' + t, PARTS[t]));
}
export const createCashStack = () => solid(shape('cash', cash));
