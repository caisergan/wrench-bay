// Wall systems. Every function draws one stretch of wall in a WALL FRAME: x runs along the wall, y is up, the outer face
// is z = 0 and looks to +z. Move the frame with k.at(x, y, z, ry, () => ...). The relief stands 2 to 7 cm proud.
// k = a Sculpt. These faces need not cast shadows: put a plain box behind them in the casting layer (`core`).
import { mulberry32 } from '../voxel.js';
import { mix, darker, lighter, TONE } from './color.js';

/** Heights that carry the usual gradients: dense near the ground and under the top. */
export const heights = (y0, y1, extra = []) => {
  const h = y1 - y0, l = [y0, y0 + Math.min(0.35, h * 0.2), y0 + Math.min(0.9, h * 0.45), y1 - Math.min(0.5, h * 0.25), y1, ...extra.filter((y) => y > y0 && y < y1)];
  return [...new Set(l.map((y) => +y.toFixed(3)))].sort((a, b) => a - b);
};
const cuts = (x0, x1, step) => { const n = Math.max(1, Math.round((x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n); };

/** The solid behind a wall face (2 cm inside both faces, so nothing fights): a plain box, for the shadow-casting layer. */
export const core = (k, { x0, x1, y0 = 0, y1, t = 0.3, c }) => k.box(x1 - x0, y1 - y0, t - 0.04, c, (x0 + x1) / 2, y0, -t / 2, { r: 0, open: 'y' });

/** Smooth render. */
export function plasterWall(k, { x0, x1, y0 = 0, y1, c = TONE.plaster, step = 1.2, ys }) {
  k.curtain(cuts(x0, x1, step).map((x) => [x, 0]), ys ?? heights(y0, y1), c);
}
/** Corrugated or ribbed metal: wide soft ribs, dark in the valleys. 8 triangles per rib and row: the edges share one normal. */
export function ribbedWall(k, { x0, x1, y0 = 0, y1, c = TONE.navy, pitch = 0.5, depth = 0.05, valley = 0.2, ys }) {
  const n = Math.max(1, Math.round((x1 - x0) / pitch)), w = (x1 - x0) / n, a = Math.atan2(depth, w * 0.13) * 0.55, s = Math.sin(a), u = Math.cos(a), line = [];
  const put = (x, z, side) => line.push({ x, y: -z, nx: side * s, ny: -u });
  put(x0, 0, 0);
  for (let i = 0; i < n; i++) { const q = x0 + i * w; put(q + w * 0.19, 0, -1); put(q + w * 0.32, depth, -1); put(q + w * 0.68, depth, 1); put(q + w * 0.81, 0, 1); }
  put(x1, 0, 0);
  k.curtain(line, ys ?? heights(y0, y1), c, 0, 0, 0, { raw: true, tone: (x, z) => 1 - valley * (1 - z / depth) });
}
/** Horizontal boards, each lapping over the one below. */
export function boardWall(k, { x0, x1, y0 = 0, y1, c = TONE.wood, board = 0.3, lap = 0.035, step = 1.4, seed = 1 }) {
  const rnd = mulberry32(seed), n = Math.max(1, Math.round((y1 - y0) / board)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * h, t = mix(c, rnd() < 0.5 ? darker(c, 0.3) : lighter(c, 0.3), rnd() * 0.35);
    k.mould([[x0, 0], [x1, 0]], [[0, a], [lap + 0.012, a, 0.012], [0.012, a + h]], [darker(t, 0.12), t], 0, 0, 0, { step });
  }
}
/** Vertical boards with cover strips. */
export function battenWall(k, { x0, x1, y0 = 0, y1, c = TONE.wood, pitch = 0.5, depth = 0.04, ys }) {
  const n = Math.max(1, Math.round((x1 - x0) / pitch)), w = (x1 - x0) / n, line = [[x0, 0]];
  for (let i = 0; i < n; i++) { const m = x0 + (i + 0.5) * w; line.push([m - 0.055, 0], [m - 0.055, depth, 0.012], [m + 0.055, depth, 0.012], [m + 0.055, 0]); }
  line.push([x1, 0]);
  k.curtain(line, ys ?? heights(y0, y1), c, 0, 0, 0, { tone: (x, z) => (z > depth / 2 ? 1.08 : 1) });
}
/**
 * Brick or tile courses: big toy bricks over a mortar face, every one a slightly different tone, a few standing proud.
 * bond 0.5 = brickwork, 0 = stacked tiles. gap at least 0.035 (thinner lines shimmer on the phone).
 */
export function brickWall(k, { x0, x1, y0 = 0, y1, c = TONE.brick, mortar = null, bw = 0.52, bh = 0.24, gap = 0.04, bond = 0.5, vary = 0.22, proud = 0.12, seed = 7 }) {
  const rnd = mulberry32(seed), rows = Math.max(1, Math.round((y1 - y0) / bh)), h = (y1 - y0) / rows, n = Math.max(1, Math.round((x1 - x0) / bw)), w = (x1 - x0) / n;
  plasterWall(k, { x0, x1, y0, y1, c: mortar ?? mix(c, 0xf1e6d2, 0.42), step: 1.6 });
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * bond * w;
    for (let i = off ? -1 : 0; i < n; i++) {
      const a = Math.max(x0, x0 + i * w + off) + gap / 2, b = Math.min(x1, x0 + (i + 1) * w + off) - gap / 2;
      if (b - a < 0.08) continue;
      const t = mix(c, rnd() < 0.5 ? darker(c, 0.45) : lighter(c, 0.35), rnd() * vary * 2), y = y0 + j * h + gap / 2, bhh = h - gap;
      if (rnd() < proud) k.box(b - a, bhh, 0.03, t, (a + b) / 2, y, 0.015, { r: 0.012, open: 'z', fade: 0.08 });
      else k.curtain([[a, 0.012], [b, 0.012]], [y, y + bhh], t);
    }
  }
}
/** Glazed wainscot: stacked tiles, calm. */
export const tileWall = (k, o) => brickWall(k, { c: TONE.cream, bw: 0.4, bh: 0.32, bond: 0, vary: 0.05, proud: 0, ...o });

// ------------------------------------------------------------------ trims (all along x, or along a floor path with corners)
/** Skirting / plinth at the foot of a wall. */
export const plinth = (k, path, c = TONE.steelDark, { h = 0.3, out = 0.07, y = 0, ...o } = {}) => k.mould(path, [[out, y], [out, y + h, 0.03], [0, y + h]], c, 0, 0, 0, { fade: 0.2, ...o });
/** A rail across a wall. On ribbed walls pass `back` (just more than the rib depth): a straight upstand hides their feet. */
export const band = (k, path, c = TONE.coral, { y = 1, h = 0.12, out = 0.06, back = 0, ...o } = {}) =>
  k.mould(path, back ? [[0, y], [out, y, 0.02], [out, y + h * 0.65, 0.025], [back, y + h * 0.65], [back, y + h, 0.012], [0, y + h]] : [[0, y], [out, y, 0.02], [out, y + h, 0.025], [0, y + h]], c, 0, 0, 0, o);
/** Cap that lies on top of a wall or parapet of thickness t (the path is its outer face). */
export const coping = (k, path, c = TONE.coral, { y, t = 0.3, h = 0.14, over = 0.07, r = 0.05, n = 1, ...o }) =>
  k.mould(path, [[-t - over, y], [over, y, 0.015], [over, y + h, r, n], [-t - over, y + h, r, n]], c, 0, 0, 0, { shut: true, ...o });
/** Stepped cornice under an eave or parapet. */
export const cornice = (k, path, c = TONE.cream, { y, h = 0.26, out = 0.16, ...o }) => k.mould(path, [[0, y], [out * 0.4, y, 0.02], [out * 0.4, y + h * 0.45, 0.02], [out, y + h * 0.55, 0.03], [out, y + h, 0.02], [0, y + h]], c, 0, 0, 0, o);
/** Flat pillar on a wall. */
export function pilaster(k, { x, y0 = 0, y1, w = 0.34, out = 0.09, c = TONE.navySoft, cap = null }) {
  k.box(w, y1 - y0, out + 0.02, c, x, y0, out / 2 - 0.01, { r: 0.03, open: 'yz', fade: 0.25 });
  if (cap !== null) { k.box(w + 0.08, 0.1, out + 0.06, cap, x, y1 - 0.1, out / 2 + 0.01, { r: 0.025, open: 'z' }); k.box(w + 0.08, 0.16, out + 0.06, cap, x, y0, out / 2 + 0.01, { r: 0.025, open: 'yz' }); }
}
/** Corner stones, alternating long and short, for the corner at x (dir = +1: the wall lies to the right of it). */
export function quoins(k, { x, dir = 1, y0 = 0, y1, c = TONE.cream, h = 0.3, long = 0.46, short = 0.3 }) {
  const n = Math.round((y1 - y0) / h), q = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? short : long; k.box(w, q - 0.035, 0.05, c, x + (dir * w) / 2, y0 + i * q, 0.02, { r: 0.018, open: 'z' }); }
}
