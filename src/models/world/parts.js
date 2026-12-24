// Small things people carry and pick up, made with the kit: spare part "tire", spare part "oil", the bundle of cash.
// One merged geometry each, cached; origin at the bottom centre. A part fills 0.5 x PART_H x 0.5, so a pile has no air in it.
import * as THREE from 'three';
import { PALETTE as P } from '../../config.js';
import { Sculpt, softMat } from './sculpt.js';
import { undersides } from './shade.js';
import { rectPts } from './outline.js';
import { TONE, darker, lighter } from './color.js';

const cache = new Map();
/** Shared, cached geometry built by draw(k). */
export function shape(key, draw) {
  let g = cache.get(key);
  if (!g) { const k = new Sculpt({ shades: [undersides()] }); draw(k); cache.set(key, g = k.geometry()); }
  return g;
}
export function solid(geo, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(geo, softMat); m.castShadow = cast; m.receiveShadow = receive; return m; }

/** Outline of an oil drop, tip up, centre at 0, 0, about 2.3 r tall. */
export const dropPts = (r, n = 7) => { const p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI * 1.17 + (i / n) * Math.PI * 1.34; p.push([Math.cos(a) * r, Math.sin(a) * r - r * 0.25]); } p.push([0, r * 1.35]); return p; };

function tire(k) {
  const R = 0.238, h = 0.25, dk = 0x2b3037, mid = 0x434a55, hole = 0x1b1f25;
  // two tread blocks with a groove between them, sidewall, rim with five spokes over a dark dish
  k.lathe([[R * 0.86, 0], [R, 0.04], [R, 0.102], [R * 0.94, 0.108], [R * 0.94, 0.142], [R, 0.148], [R, h - 0.04], [R * 0.86, h - 0.002], [R * 0.6, h - 0.012], [R * 0.56, h - 0.055]], mid, 0, 0, 0,
    { seg: 14, fade: 0, colors: (y, r) => (r > R * 0.985 ? dk : y > 0.104 && y < 0.146 ? hole : r < R * 0.58 ? hole : r > R * 0.8 ? 0x3a414b : mid) });
  k.lathe([[R * 0.57, h - 0.016], [R * 0.47, h - 0.018], [R * 0.42, h - 0.07], [0, h - 0.07]], TONE.steel, 0, 0, 0, { seg: 10, fade: 0, colors: (y, r) => (r > R * 0.45 ? 0xdfe5e8 : 0x59646f) });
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
    k.extrude(rectPts(0.17, 0.096, 0.014).map(([x, y, r]) => [x, y + 0.07, r]), 0.006, TONE.cream, 0, 0, D - 0.001, { bevel: 0, fade: 0 });
    k.extrude(dropPts(0.026, 6), 0.006, TONE.navy, 0, 0.066, D + 0.0045, { bevel: 0, fade: 0 });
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
const PARTS = { tire, oil };
export const isKitPart = (type) => type in PARTS;
export const kitPart = (type) => solid(shape('part-' + type, PARTS[type]));
export const createCashStack = () => solid(shape('cash', cash));
