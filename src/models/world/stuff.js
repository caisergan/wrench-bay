// Workshop things that stand about: tyres, drums, boxes, shelves, benches. Free frame: they stand at x, y, z and face +z.
// k = a Sculpt. Nothing here blocks the way by itself: solids are the business of whoever places it.
import { mulberry32 } from '../voxel.js';
import { mix, darker, lighter, pick, TONE } from './color.js';
import { rectPts } from './outline.js';
import { wrench } from './fittings.js';

/** Cheap stand-ins for the casting layer: draw the real thing without shadows and hide one of these inside it. */
export const castRound = (k, x, z, r, h, y = 0) => k.cyl(r * 0.93, r * 0.93, h * 0.95, 0x2b3037, x, y, z, { seg: 8, r: 0 });
export const castBox = (k, x, z, w, h, d, y = 0) => k.box(w - 0.06, h - 0.04, d - 0.06, 0x2b3037, x, y, z, { r: 0, open: 'y' });

const RUB = [0x2b3037, 0x474e59];
/**
 * Tyre, centre at x, y, z. axis 'y' = lying, 'x' / 'z' = standing. rim = a colour, or null for a bare tyre with its hole.
 * one = true: only the +axis side is ever seen (a third fewer triangles).
 */
export function tyre(k, x, y, z, { r = 0.3, w = 0.2, axis = 'y', rim = null, seg = 14, one = false, hub = TONE.steelDark, tone = RUB } = {}) {
  const h = w / 2, rx = axis === 'z' ? Math.PI / 2 : 0, rz = axis === 'x' ? -Math.PI / 2 : 0;
  k.at(x, y, z, 0, () => {
    const out = [[r, -h, h * 0.5], [r, h, h * 0.5], [r * 0.6, h], [r * 0.56, h * 0.5]], low = [[r * 0.56, -h * 0.5], [r * 0.6, -h]];
    k.lathe(one ? out : [...low, ...out], tone[1], 0, 0, 0, { seg, fade: 0, colors: (py, q) => (q > r * 0.985 ? tone[0] : q < r * 0.57 ? 0x1b1f25 : tone[1]) });
    if (rim === null) { k.cyl(r * 0.57, r * 0.57, 0.004, 0x1b1f25, 0, -h * 0.4, 0, { seg: 8, fade: 0, r: 0 }); return; }
    for (const s of one ? [1] : [1, -1]) k.at(0, 0, 0, 0, () => k.lathe([[r * 0.57, h * 0.5], [r * 0.52, h * 0.88, 0.02], [r * 0.4, h * 0.5], [r * 0.18, h * 0.6], [r * 0.15, h * 0.92], [0, h * 0.92]], rim, 0, 0, 0, { seg: Math.max(9, seg - 3), fade: 0, colors: (py, q) => (q < r * 0.17 ? hub : q > r * 0.45 ? lighter(rim, 0.25) : darker(rim, 0.12)) }), 1, s < 0 ? Math.PI : 0);
  }, 1, rx, rz);
}
/** Pile of lying tyres, slightly askew. */
export function tyreStack(k, x, z, n, { r = 0.33, w = 0.2, y = 0, seed = 1, rims = false } = {}) {
  const rnd = mulberry32(seed + n * 31);
  for (let i = 0; i < n; i++) tyre(k, x + (rnd() - 0.5) * 0.05, y + w * (i + 0.5), z + (rnd() - 0.5) * 0.05, { r: r * (0.97 + rnd() * 0.05), w: w * 0.98, one: i < n - 1, rim: rims && i === n - 1 ? TONE.steel : null, seg: 13 });
}
/** 200 litre steel drum: rolling hoops, recessed lid, two bungs. */
export function oilDrum(k, x, z, { c = TONE.teal, r = 0.29, h = 0.88, y = 0, band = null, seg = 14 } = {}) {
  const e = 0.018, m = (t) => [[r, h * t - 0.035], [r + e, h * t, 0.03], [r, h * t + 0.035]];
  k.lathe([[r, 0], ...m(0.35), ...m(0.66), [r, h - 0.04], [r + e, h, 0.02], [r - 0.03, h], [r - 0.035, h - 0.035], [0, h - 0.035]], [darker(c, 0.2), c], x, y, z,
    { seg, fade: 0, colors: band === null ? null : (py) => (py > h * 0.4 && py < h * 0.6 ? band : py < h * 0.3 ? darker(c, 0.12) : c) });
  k.cyl(0.045, 0.045, 0.035, TONE.steel, x + r * 0.5, y + h - 0.04, z - r * 0.35, { seg: 7 });
  k.cyl(0.03, 0.03, 0.03, TONE.steel, x - r * 0.45, y + h - 0.04, z + r * 0.4, { seg: 6 });
}
/** Cardboard box with tape. */
export function carton(k, x, y, z, w, h, d, { c = 0xc99a66, ry = 0, tape = TONE.creamDeep, label = null } = {}) {
  k.at(x, y, z, ry, () => {
    k.box(w, h, d, c, 0, 0, 0, { r: 0.015, open: 'y', fade: 0.16 });
    k.box(0.06, 0.004, d - 0.03, tape, 0, h + 0.0005, 0, { r: 0, open: 'y', fade: 0 });
    if (label !== null) k.box(w * 0.5, h * 0.36, 0.006, label, 0, h * 0.3, d / 2 + 0.003, { r: 0, open: 'zy', fade: 0 });
  });
}
/** Wooden crate: panels in a frame. */
export function crate(k, x, y, z, { s = 0.55, c = TONE.woodLight, ry = 0 } = {}) {
  k.at(x, y, z, ry, () => {
    k.box(s - 0.05, s - 0.02, s - 0.05, darker(c, 0.22), 0, 0.01, 0, { r: 0.01, open: 'y' });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.08, s, 0.08, c, a * (s / 2 - 0.04), 0, b * (s / 2 - 0.04), { r: 0.014, open: 'y' });
    for (const q of [0, 1]) for (const v of [0, s - 0.08]) for (const a of [-1, 1]) k.box(q ? 0.076 : s - 0.15, 0.08, q ? s - 0.15 : 0.076, lighter(c, 0.08), q ? a * (s / 2 - 0.04) : 0, v, q ? 0 : a * (s / 2 - 0.04), { r: 0.012 });
  });
}
/** Rack along x with goods on every level; w x h x d, back at z = 0 (stands in front of a wall). */
export function shelfUnit(k, x, z, { w = 1.3, h = 1.65, d = 0.42, levels = 4, y = 0, c = TONE.steelDark, board = TONE.woodLight, seed = 5, goods = null, top = true } = {}) {
  const rnd = mulberry32(seed), step = (h - 0.08) / (levels - 1), cols = goods ?? [TONE.coral, TONE.mustard, TONE.teal, 0xe9e0cc, 0x6aa9d8, 0xc99a66];
  for (const a of [-1, 1]) for (const b of [0, 1]) k.box(0.06, h, 0.06, c, x + a * (w / 2 - 0.03), y, z + 0.03 + b * (d - 0.06), { r: 0.012, open: 'y' });
  for (let i = 0; i < levels; i++) {
    const ly = y + 0.05 + i * step;
    k.box(w - 0.02, 0.055, d - 0.02, board, x, ly, z + d / 2, { r: 0.014, fade: 0.2 });
    k.box(w - 0.13, 0.05, 0.03, lighter(c, 0.15), x, ly - 0.002, z + d - 0.005, { r: 0.01, open: 'z' });
    if (i === levels - 1 && !top) return;
    let q = x - w / 2 + 0.1;
    while (q < x + w / 2 - 0.22) {
      const gw = 0.2 + rnd() * 0.16, gh = Math.min(step - 0.14, 0.16 + rnd() * 0.22), t = pick(rnd, cols), room = x + w / 2 - 0.09 - q;
      if (gw > room) break;
      if (rnd() < 0.24) k.cyl(gw * 0.42, gw * 0.42, gh, t, q + gw / 2, ly + 0.055, z + d * 0.5, { seg: 9, r: 0.015 });
      else { k.box(gw, gh, d * 0.62, t, q + gw / 2, ly + 0.055, z + d * 0.5, { r: 0.018, open: 'y', fade: 0.2 }); if (rnd() < 0.5) k.box(gw * 0.6, gh * 0.4, 0.008, lighter(t, 0.55), q + gw / 2, ly + 0.055 + gh * 0.3, z + d * 0.81 + 0.003, { r: 0, open: 'z', fade: 0 }); }
      q += gw + 0.045;
    }
  }
}
/** Rolling tool cabinet: drawers with pull rails, a mat on top. Back at z = 0. */
export function toolChest(k, x, z, { w = 1.3, h = 0.98, d = 0.55, c = 0xd8584a, drawers = 4, y = 0, tools = true } = {}) {
  for (const a of [-1, 1]) k.box(0.1, 0.15, d - 0.1, TONE.rubber, x + a * (w / 2 - 0.14), y, z + d / 2, { r: 0.03, open: 'yY' });
  k.box(w, h - 0.13, d, c, x, y + 0.13, z + d / 2, { r: 0.035, fade: 0.3 });
  const dh = (h - 0.27) / drawers;
  for (let i = 0; i < drawers; i++) {
    const dy = y + 0.19 + i * dh;
    k.box(w - 0.14, dh - 0.05, 0.03, lighter(c, 0.1), x, dy, z + d + 0.008, { r: 0.012, open: 'z', fade: 0 });
    k.box(w - 0.5, 0.04, 0.035, TONE.steel, x, dy + dh - 0.105, z + d + 0.03, { r: 0.012, open: 'z', fade: 0 });
  }
  k.box(w + 0.04, 0.05, d + 0.03, TONE.iron, x, y + h, z + d / 2, { r: 0.02 });
  if (!tools) return;
  wrench(k, 0.5, 0.025, TONE.steel, x - 0.3, y + h + 0.05, z + d / 2 + 0.02, { flat: true, ry: 1.15, bevel: 0.008 });
  k.box(0.32, 0.12, 0.2, TONE.mustard, x + 0.34, y + h + 0.05, z + d / 2 - 0.03, { r: 0.025, ry: 0.15 });
  k.tube([[x + 0.24, y + h + 0.15, z + d / 2 - 0.02], [x + 0.24, y + h + 0.24, z + d / 2 - 0.02], [x + 0.44, y + h + 0.24, z + d / 2 - 0.05], [x + 0.44, y + h + 0.15, z + d / 2 - 0.05]], 0.016, TONE.iron, 0, 0, 0, { sides: 5 });
}
/** Work bench with a vice, a lower shelf and things on it. Back at z = 0. */
export function workBench(k, x, z, { w = 2, h = 0.88, d = 0.62, y = 0, c = TONE.steelDark, top = TONE.wood, seed = 2 } = {}) {
  for (const a of [-1, 1]) for (const b of [0.07, d - 0.09]) k.box(0.09, h - 0.08, 0.09, c, x + a * (w / 2 - 0.1), y, z + b, { r: 0.018, open: 'y' });
  k.box(w - 0.18, 0.05, d - 0.12, darker(top, 0.25), x, y + 0.26, z + d / 2, { r: 0.012 });
  k.box(w, 0.09, d, top, x, y + h - 0.09, z + d / 2, { r: 0.025, fade: 0.2 });
  k.box(w - 0.06, 0.012, 0.09, darker(top, 0.3), x, y + h - 0.001, z + 0.075, { r: 0, open: 'y' });
  carton(k, x - w * 0.24, y + 0.31, z + d / 2, 0.42, 0.26, 0.34, { ry: 0.1 }); carton(k, x + w * 0.16, y + 0.31, z + d / 2, 0.5, 0.2, 0.32, { c: 0xb98a58 });
  // vice at the front right
  const vx = x + w * 0.34;
  k.cyl(0.09, 0.11, 0.07, TONE.iron, vx, y + h, z + d * 0.6, { seg: 9 }); k.box(0.17, 0.15, 0.16, 0x4f86b5, vx, y + h + 0.06, z + d * 0.52, { r: 0.025 }); k.box(0.17, 0.15, 0.08, 0x4f86b5, vx, y + h + 0.06, z + d * 0.76, { r: 0.02 });
  k.tube([[vx, y + h + 0.11, z + d * 0.8], [vx, y + h + 0.11, z + d * 0.98]], 0.02, TONE.steel, 0, 0, 0, { sides: 6 }); k.tube([[vx - 0.11, y + h + 0.11, z + d * 0.97], [vx + 0.11, y + h + 0.11, z + d * 0.97]], 0.014, TONE.steel, 0, 0, 0, { sides: 5 });
  // tool box, tin, rag
  k.box(0.42, 0.2, 0.24, TONE.coral, x - w * 0.27, y + h, z + d * 0.45, { r: 0.03 }); k.box(0.2, 0.05, 0.05, TONE.steel, x - w * 0.27, y + h + 0.2, z + d * 0.45, { r: 0.015 });
  k.cyl(0.075, 0.075, 0.17, TONE.teal, x + 0.02, y + h, z + d * 0.32, { seg: 9 }); k.cyl(0.055, 0.055, 0.13, TONE.mustard, x + 0.2, y + h, z + d * 0.36, { seg: 9 });
  k.extrude(rectPts(0.3, 0.2, 0.05), 0.02, 0xd98a7c, x + 0.1, y + h + 0.002, z + d * 0.74, { flat: true, ry: 0.4, bevel: 0.008 });
}
/** Air-hose reel on the wall: wall frame, centre x, y. The hose end hangs down with a nozzle. */
export function hoseReel(k, { x, y, r = 0.3, c = TONE.mustard, hose = 0x2f3640, hang = 0.55 }) {
  k.box(0.16, r * 2.1, 0.05, TONE.steelDark, x, y - r * 1.05, 0.025, { r: 0.015, open: 'z' });
  k.drum(r * 0.86, 0.17, hose, x, y, 0.15, { axis: 'z', seg: 16, r: 0.05 });
  for (const z of [0.06, 0.24]) k.drum(r, 0.03, c, x, y, z, { axis: 'z', seg: 18, r: 0.012 });
  k.drum(r * 0.3, 0.05, TONE.steel, x, y, 0.27, { axis: 'z', seg: 10 });
  for (let i = 0; i < 3; i++) k.at(x, y, 0.258, 0, () => k.box(0.05, r * 0.72, 0.02, lighter(c, 0.25), 0, r * 0.2, 0, { r: 0.008, open: 'z', fade: 0 }), 1, 0, (i * Math.PI * 2) / 3);
  const hx = x + r * 0.8;
  k.tube([[hx, y - 0.05, 0.15], [hx + 0.03, y - r - hang * 0.6, 0.13], [hx, y - r - hang, 0.13]], 0.024, hose, 0, 0, 0, { sides: 6, bend: 0.2 });
  k.box(0.07, 0.16, 0.07, TONE.coral, hx, y - r - hang - 0.14, 0.13, { r: 0.018 });
}
/** Fire extinguisher on a red plate. Wall frame. */
export function extinguisher(k, { x, y = 0.45 }) {
  k.box(0.34, 0.72, 0.02, 0xf4ead6, x, y - 0.06, 0.012, { r: 0.008, open: 'z' });
  k.lathe([[0.09, 0], [0.1, 0.02, 0.02], [0.1, 0.4, 0.06, 2], [0.04, 0.48, 0.01], [0.035, 0.52]], [0xb8352f, 0xe04a40], x, y, 0.13, { seg: 11, fade: 0 });
  k.box(0.07, 0.07, 0.09, TONE.iron, x, y + 0.5, 0.13, { r: 0.015 }); k.tube([[x + 0.03, y + 0.54, 0.15], [x + 0.13, y + 0.44, 0.17], [x + 0.11, y + 0.16, 0.17]], 0.018, TONE.iron, 0, 0, 0, { sides: 5 });
}
/** Traffic cone. */
export function cone(k, x, z, { y = 0, s = 1 } = {}) {
  k.at(x, y, z, 0, () => {
    k.extrude(rectPts(0.4, 0.4, 0.05), 0.045, TONE.rubber, 0, 0, 0, { flat: true, bevel: 0.012 });
    k.lathe([[0.155, 0.04], [0.035, 0.56, 0.02], [0, 0.56]], 0xf2813a, 0, 0, 0, { seg: 12, fade: 0.1 });
    k.lathe([[0.118, 0.22], [0.088, 0.35]], 0xfbf6ea, 0, 0, 0.0, { seg: 12, fade: 0 });
  }, s);
}
/** Lying air tank with a pump on top; axis along z. */
export function compressor(k, x, z, { c = 0x3c9a6a, y = 0, len = 0.95 } = {}) {
  k.at(x, y, z, 0, () => {
    k.at(0, 0.36, 0, 0, () => k.lathe([[0, -len / 2], [0.23, -len / 2, 0.09, 2], [0.23, len / 2, 0.09, 2], [0, len / 2]], c, 0, 0, 0, { seg: 14, fade: 0 }), 1, Math.PI / 2);
    for (const s of [-1, 1]) k.box(0.3, 0.18, 0.06, TONE.iron, 0, 0, s * len * 0.3, { r: 0.015, open: 'y' });
    k.box(0.2, 0.2, 0.26, TONE.iron, 0, 0.56, 0.12, { r: 0.03 }); k.drum(0.12, 0.05, TONE.steelDark, 0.12, 0.66, 0.12, { axis: 'x', seg: 12 });
    k.cyl(0.05, 0.05, 0.14, TONE.steel, 0, 0.57, -0.2, { seg: 8 }); k.ball(0.055, 0.055, 0.03, TONE.cream, 0, 0.75, -0.18, { detail: 0 });
  });
}
/** Low timber pallet. */
export function pallet(k, x, z, { y = 0, ry = 0, w = 1.1, d = 0.85, c = TONE.woodLight } = {}) {
  k.at(x, y, z, ry, () => {
    for (const s of [-1, 0, 1]) k.box(w, 0.08, 0.1, darker(c, 0.2), 0, 0, s * (d / 2 - 0.05), { r: 0.012, open: 'y' });
    for (let i = 0; i < 5; i++) k.box(w / 5 - 0.045, 0.035, d, mix(c, darker(c, 0.3), (i % 3) * 0.3), -w / 2 + ((i + 0.5) * w) / 5, 0.08, 0, { r: 0.01 });
  });
}
/** Park bench along x, facing +z, back rest at the rear: slats on two iron frames. */
export function bench(k, x, z, { w = 1.6, y = 0, ry = 0, c = TONE.woodLight, iron = TONE.iron } = {}) {
  k.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) k.at(s * (w / 2 - 0.18), 0, 0, 0, () => {
      k.tube([[0, 0, 0.2], [0, 0.36, 0.18], [0, 0.36, -0.17], [0, 0, -0.24]], 0.034, iron, 0, 0, 0, { sides: 5, bend: 0.06, bendN: 1, caps: false });
      k.tube([[0, 0.36, -0.15], [0, 0.82, -0.27]], 0.03, iron, 0, 0, 0, { sides: 5 });
    });
    for (let i = 0; i < 3; i++) k.box(w, 0.05, 0.125, i % 2 ? darker(c, 0.08) : c, 0, 0.385, 0.15 - i * 0.155, { r: 0.018, fade: 0.25 });
    for (let i = 0; i < 2; i++) k.box(w, 0.14, 0.045, i ? c : darker(c, 0.08), 0, 0.5 + i * 0.17, -0.165 - i * 0.043, { r: 0.018, rx: -0.25, fade: 0.12 });
  });
}
/** Litter bin: ribbed tub, dark opening, domed lid on three posts. */
export function litterBin(k, x, z, { y = 0, c = TONE.teal, r = 0.24, h = 0.62, seg = 11 } = {}) {
  k.lathe([[r * 0.86, 0], [r, h * 0.16, 0.04], [r, h * 0.8, 0.02], [r * 1.08, h * 0.84, 0.015], [r * 1.08, h * 0.94, 0.02], [r * 0.9, h * 0.94], [r * 0.88, h * 0.7], [0, h * 0.7]], c, x, y, z, { seg, fade: 0.25, colors: (py, q) => (py > h * 0.8 ? lighter(c, 0.18) : py < h * 0.71 && q < r * 0.89 && py > h * 0.6 ? 0x1f2a33 : c) });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; k.cyl(0.018, 0.018, h * 0.3, TONE.iron, x + Math.sin(a) * r * 0.95, y + h * 0.9, z + Math.cos(a) * r * 0.95, { seg: 5, r: 0 }); }
  k.lathe([[0, h * 1.17], [r * 1.05, h * 1.17, 0.012], [r * 0.72, h * 1.34, 0.08], [0, h * 1.4]], darker(c, 0.3), x, y, z, { seg, fade: 0 });
}
/** Parasol table: striped fluted canopy, pole, round table; stools = [angle, ...]. top = height of the canopy's rim. */
export function parasolTable(k, x, z, { y = 0, r = 1.12, top = 1.5, c1 = TONE.coral, c2 = TONE.cream, stools = [], colors = [TONE.teal, TONE.mustard, TONE.coral], turn = 0.2 } = {}) {
  k.lathe([[0.26, 0], [0.26, 0.06, 0.02], [0.07, 0.1, 0.02], [0.05, 0.6]], TONE.iron, x, y, z, { seg: 10 });
  k.lathe([[0, 0.62], [0.4, 0.62, 0.012], [0.42, 0.67, 0.02], [0, 0.67]], TONE.cream, x, y, z, { seg: 14, fade: 0 });
  k.cyl(0.025, 0.025, top + 0.34, TONE.steel, x, y + 0.1, z, { seg: 7 });
  const n = 8, h = 0.42;
  for (let i = 0; i < n; i++) {                       // one gore each: ridge lines at the ribs, sagging in between, a short valance
    const c = i % 2 ? c2 : c1, a0 = turn + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n, am = (a0 + a1) / 2, sl = Math.atan2(h, r), ny = Math.cos(sl), nr = Math.sin(sl);
    k.begin(x, y + top, z, null, c, 1, 0);
    const at = (a, q, e, up = 1) => k.vert(Math.sin(a) * q, e, Math.cos(a) * q, Math.sin(am) * nr * up, ny * up, Math.cos(am) * nr * up);
    const rib = Math.cos(Math.PI / n) * r;
    for (const up of [1, -1]) {
      const d = up > 0 ? 0 : -0.02; if (up < 0) k.paint(darker(c, 0.45));
      const ids = [at(am, 0, h + d, up), at(a0, r, d, up), at(am, rib * 0.97, d + 0.012, up), at(a1, r, d, up)];
      for (const [p, q, s] of [[0, 1, 2], [0, 2, 3]]) if (up > 0) k.tri(ids[p], ids[q], ids[s]); else k.tri(ids[p], ids[s], ids[q]);
    }
    k.paint(darker(c, 0.1));
    const v = [[a0, r, 0], [am, rib * 0.97, 0.012], [a1, r, 0]].map(([a, q, e]) => [k.vert(Math.sin(a) * q, e - 0.13, Math.cos(a) * q, Math.sin(a), 0, Math.cos(a)), k.vert(Math.sin(a) * q, e, Math.cos(a) * q, Math.sin(a), 0, Math.cos(a))]);
    for (const j of [0, 1]) k.quad(v[j][0], v[j + 1][0], v[j + 1][1], v[j][1]);
  }
  k.ball(0.05, 0.06, 0.05, TONE.mustard, x, y + top + h + 0.03, z, { detail: 0 });
  stools.forEach((a, i) => { const sx = x + Math.cos(a) * 0.8, sz = z + Math.sin(a) * 0.8; k.lathe([[0.16, 0], [0.12, 0.2], [0.17, 0.4, 0.02], [0.18, 0.46, 0.03], [0, 0.46]], colors[i % colors.length], sx, y, sz, { seg: 11, fade: 0.25 }); });
}
