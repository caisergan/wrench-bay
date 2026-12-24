// Roofs: seen from 29 m up they are the real facades. Functions draw in a building's own frame: footprint centred on
// x = 0, z = 0 (front = +z), y = the height where the roof starts. k = a Sculpt.
import { mulberry32 } from '../voxel.js';
import { mix, darker, lighter, TONE } from './color.js';
import { coping } from './walls.js';

const rectPath = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];

/** Flat roof with a raised rim (the building's walls go up to y + rim): membrane, soft gradient along the parapet, coping, two drains. */
export function flatRoof(k, { w, d, y, rim = 0.35, t = 0.24, c = 0xb9b4a8, cap = TONE.coral, wall = TONE.cream, seams = true }) {
  const iw = w - t * 2, id = d - t * 2, nx = Math.max(3, Math.round(iw / 0.9)), nz = Math.max(3, Math.round(id / 0.9));
  const edge = (v) => { if (v.ny < 0.9) return; const [x, z] = toLocal(k, v), q = Math.min(iw / 2 - Math.abs(x), id / 2 - Math.abs(z)); if (q < 0.9) { const f = 1 - 0.24 * (1 - Math.max(0, q) / 0.9) ** 2; v.r *= f; v.g *= f; v.b *= f; } };
  k.shaded(edge, () => k.sheet(iw, id, c, 0, y, 0, { nx, nz }));
  if (seams) for (let i = 1, n = Math.round(iw / 2.2); i < n; i++) k.box(0.07, 0.02, id - 0.1, darker(c, 0.12), -iw / 2 + (i * iw) / n, y + 0.004, 0, { r: 0.008, open: 'y', fade: 0 });
  // inner faces of the parapet, then the cap
  k.mould([...rectPath(iw, id)].reverse(), [[0, y], [0, y + rim]], [darker(wall, 0.3), wall], 0, 0, 0, { closed: true });
  coping(k, rectPath(w, d), cap, { y: y + rim, t, closed: true });
  for (const s of [-1, 1]) k.cyl(0.11, 0.13, 0.05, TONE.iron, s * iw * 0.42, y, id * 0.4, { seg: 8 });
}
function toLocal(k, v) { const e = k.mat.elements, x = v.x - e[12], z = v.z - e[14], s = e[0] * e[0] + e[2] * e[2]; return [(x * e[0] + z * e[2]) / s, (x * e[8] + z * e[10]) / s]; }

/** One slope: x along the ridge, from the ridge (y = rise at z = 0) down to the eave (y = 0 at z = run). fn(length) draws on it. */
function slope(k, { y, rise, run, back = false }, fn) {
  const len = Math.hypot(run, rise);
  k.at(0, y + rise, 0, back ? Math.PI : 0, () => k.at(0, 0, 0, 0, () => fn(len), 1, Math.atan2(rise, run)));
}
/** Rows of pantiles, each row lapping over the next, waves wide enough to read from the sky. */
export function tileSlope(k, { w, len, c = 0xb8573e, row = 0.46, tile = 0.42, seed = 3 }) {
  const rnd = mulberry32(seed), rows = Math.max(2, Math.round(len / row)), n = Math.max(2, Math.round(w / tile)), rl = len / rows, tw = w / n, lift = 0.05;
  for (let j = 0; j < rows; j++) {
    const z0 = j * rl - 0.02, z1 = (j + 1) * rl + 0.03, t = mix(c, rnd() < 0.5 ? darker(c, 0.35) : lighter(c, 0.3), rnd() * 0.35);
    k.begin(0, 0, 0, null, t, 1, 0);
    const up = [], low = [], lip = [], foot = [];
    for (let i = 0; i <= n * 2; i++) {
      const x = -w / 2 + (i * tw) / 2, crest = i % 2, h = crest ? 0.06 : 0, nx = i === 0 || i === n * 2 ? 0 : 0, f = crest ? 1.05 : 0.86;
      up.push(k.toned(f * 0.86, x, h + 0.004, z0, nx, 1, 0)); low.push(k.toned(f, x, h + lift, z1, nx, 0.95, 0.3));
      lip.push(k.toned(f * 0.8, x, h + lift, z1, 0, 0.3, 0.95)); foot.push(k.toned(f * 0.55, x, 0, z1, 0, 0, 1));
    }
    k.strip(low, up); k.strip(foot, lip);
  }
}
/** Gable roof with tiles. axis 'x' = the ridge runs left to right. */
export function tileRoof(k, { w, d, y, rise = 1, over = 0.25, c = 0xb8573e, ridge = null, seed = 3, axis = 'x', gable = null }) {
  if (axis === 'z') return k.at(0, 0, 0, Math.PI / 2, () => tileRoof(k, { w: d, d: w, y, rise, over, c, ridge, seed, gable }));
  const run = d / 2 + over, drop = (rise * over) / (d / 2);
  for (const back of [false, true]) slope(k, { y: y - drop, rise: rise + drop, run, back }, (len) => { tileSlope(k, { w: w + over * 2, len, c, seed: seed + (back ? 9 : 0) }); });
  const n = Math.round((w + over * 2) / 0.5), q = (w + over * 2) / n;
  for (let i = 0; i < n; i++) k.drum(0.12, q - 0.02, ridge ?? lighter(c, 0.12), -w / 2 - over + (i + 0.5) * q, y + rise + 0.02, 0, { seg: 8, r: 0.02, axis: 'x' });
  for (const s of [-1, 1]) { // barge boards and gable walls
    const g = [[-d / 2 - over, y - drop], [0, y + rise], [d / 2 + over, y - drop]];
    k.at(s * (w / 2 + over), 0, 0, (s * Math.PI) / 2, () => k.extrude([[g[0][0], g[0][1] - 0.02], [0, g[1][1] - 0.02], [g[2][0], g[2][1] - 0.02], [g[2][0], g[2][1] + 0.12], [0, g[1][1] + 0.12], [g[0][0], g[0][1] + 0.12]], 0.06, ridge ?? TONE.cream, 0, 0, -0.03, { back: true, bevel: 0.015, fade: 0 }));
    if (gable !== null) k.at(s * (w / 2), 0, 0, (s * Math.PI) / 2, () => k.extrude([[-d / 2, y], [d / 2, y], [0, y + rise]], 0.02, gable, 0, 0, 0, { bevel: 0 }));
  }
}
/** Standing seam sheet metal on one slope (len) or lying flat (slope 0): broad pans, raised seams. */
export function seamSheet(k, { w, len, c = TONE.teal, pitch = 0.6, seam = 0.05 }) {
  const n = Math.max(1, Math.round(w / pitch)), q = w / n;
  k.sheet(w, len, c, 0, 0, len / 2, { nx: 1, nz: 3 });
  for (let i = 0; i <= n; i++) k.box(0.06, seam, len, lighter(c, 0.12), Math.max(-w / 2 + 0.03, Math.min(w / 2 - 0.03, -w / 2 + i * q)), 0, len / 2, { r: 0.018, open: 'y', fade: 0 });
}
export function seamRoof(k, { w, d, y, rise = 0.8, over = 0.2, c = TONE.teal, mono = false, trim = TONE.cream }) {
  if (mono) { // one slope from the back edge down to the front
    k.at(0, 0, -d / 2 - over, 0, () => slope(k, { y, rise, run: d + over * 2 }, (len) => { seamSheet(k, { w: w + over * 2, len, c }); k.box(w + over * 2 + 0.06, 0.16, 0.08, trim, 0, -0.1, len, { r: 0.02 }); }));
    return;
  }
  for (const back of [false, true]) slope(k, { y, rise, run: d / 2 + over, back }, (len) => { seamSheet(k, { w: w + over * 2, len, c }); k.box(w + over * 2 + 0.06, 0.16, 0.08, trim, 0, -0.1, len, { r: 0.02 }); });
  k.box(w + over * 2 + 0.04, 0.1, 0.26, lighter(c, 0.18), 0, y + rise - 0.03, 0, { r: 0.04, open: 'y' });
}

// ------------------------------------------------------------------ things on roofs
/** Raised skylight with sloping panes. */
export function skylight(k, { x = 0, y, z = 0, w = 1.4, d = 1, h = 0.36, ry = 0, frame = TONE.cream, bars = 2, glass = [TONE.glassDeep, TONE.glass] }) {
  k.at(x, y, z, ry, () => {
    k.box(w, 0.16, d, darker(frame, 0.15), 0, 0, 0, { r: 0.03, open: 'y' });
    const a = Math.atan2(h - 0.12, d / 2);
    for (const back of [0, Math.PI]) k.at(0, 0.15, 0, back, () => k.at(0, h - 0.12, 0, 0, () => {
      const l = Math.hypot(h - 0.12, d / 2);
      k.begin(0, 0, 0, null, glass[1], 1, 0);
      const A = [-w / 2 + 0.06, w / 2 - 0.06].map((px) => k.vert(px, 0, 0.02, 0, 1, 0)); k.paint(glass[0]); const B = [-w / 2 + 0.06, w / 2 - 0.06].map((px) => k.vert(px, 0, l, 0, 1, 0));
      k.quad(B[0], B[1], A[1], A[0]);
      for (let i = 0; i <= bars + 1; i++) k.box(0.06, 0.05, l, frame, -w / 2 + 0.05 + (i * (w - 0.1)) / (bars + 1), 0, l / 2, { r: 0.015, open: 'y', fade: 0 });
    }, 1, a));
    k.box(w, 0.07, 0.1, frame, 0, h + 0.02, 0, { r: 0.03 });
  });
}
/** Mushroom vent. */
export function roofVent(k, { x, y, z, r = 0.2, h = 0.36, c = TONE.steel }) {
  k.cyl(r * 0.62, r * 0.7, h * 0.65, darker(c, 0.25), x, y, z, { seg: 10 });
  k.lathe([[r * 0.55, 0], [r * 1.15, 0.02, 0.03], [r * 0.95, h * 0.28, 0.05], [0, h * 0.42]], c, x, y + h * 0.58, z, { seg: 12 });
}
/** Turning ventilator look: a fluted ball on a neck. */
export function whirlyVent(k, { x, y, z, r = 0.22, c = TONE.steel }) {
  k.cyl(r * 0.7, r * 0.8, r * 0.9, darker(c, 0.3), x, y, z, { seg: 10 });
  k.lathe([[r * 0.7, 0], [r * 1.1, r * 0.45, 0.1, 2], [r * 0.7, r * 1.1, 0.06], [0, r * 1.25]], c, x, y + r * 0.8, z, { seg: 14 });
}
/** Air-conditioning box with a round fan. */
export function acUnit(k, { x, y, z, ry = 0, w = 0.95, d = 0.7, h = 0.55, c = 0xd8dcd8 }) {
  k.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) k.box(0.12, 0.1, d * 0.9, TONE.iron, s * w * 0.32, 0, 0, { r: 0.02, open: 'y' });
    k.box(w, h, d, c, 0, 0.08, 0, { r: 0.05 });
    const r = Math.min(w, d) * 0.36;
    k.cyl(r, r, 0.03, TONE.iron, 0, h + 0.078, 0, { seg: 14 });
    for (let i = 0; i < 4; i++) k.at(0, h + 0.116, 0, (i * Math.PI) / 2 + 0.4, () => k.flat([[0.03, -0.02], [r * 0.85, -0.09], [r * 0.85, 0.09], [0.03, 0.05]].reverse(), lighter(c, 0.1)));
    k.cyl(0.07, 0.07, 0.05, c, 0, h + 0.1, 0, { seg: 8 });
    for (let i = 0; i < 3; i++) k.box(w * 0.74, 0.05, 0.02, darker(c, 0.3), 0, 0.18 + i * 0.12, d / 2, { r: 0.008, open: 'z' });
  });
}
/** Access hatch. */
export const hatch = (k, { x, y, z, ry = 0, c = TONE.teal }) => k.at(x, y, z, ry, () => { k.box(0.9, 0.22, 0.9, TONE.steelDark, 0, 0, 0, { r: 0.03, open: 'y' }); k.box(1, 0.08, 1, c, 0, 0.2, 0, { r: 0.035 }); k.box(0.3, 0.05, 0.05, TONE.iron, 0, 0.27, 0.3, { r: 0.015 }); });
/** Brick chimney with a pot. */
export function chimney(k, { x, y, z, w = 0.5, h = 0.9, c = TONE.brick }) {
  k.box(w, h, w, [darker(c, 0.2), c], x, y, z, { r: 0.03, open: 'y' });
  k.box(w + 0.12, 0.12, w + 0.12, TONE.cream, x, y + h - 0.02, z, { r: 0.03 });
  k.cyl(0.1, 0.13, 0.26, 0xa85a42, x, y + h + 0.1, z, { seg: 10 });
}
