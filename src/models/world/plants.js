// Plants: soft rounded clumps, lighter on top, darker inside and below. Every call with another seed looks different; use
// `variant(x, z)` for a seed that depends on the place. Free frame: the plant stands at x, y, z. k = a casting Sculpt.
import { mulberry32 } from '../voxel.js';
import { mix, darker, lighter, pick, TONE } from './color.js';
import { rectPts } from './outline.js';

export const variant = (x, z) => ((Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663)) >>> 0;
const SUNLIT = 0xe4f29a, GREENS = [0x52a862, 0x64b45f, 0x459c69, 0x7bbd5c], BLOOMS = [TONE.coral, TONE.mustard, 0xfff6e6, 0xe58bb5, 0x9b8fd4];
/** Lumpy surface so that a ball reads as foliage. */
const leafy = (s, k = 0.09) => (x, y, z) => k * (Math.sin(x * 4.7 + s) * Math.sin(y * 5.3 + s * 1.7) + Math.sin(z * 5.1 + s * 0.6) * 0.8);
function clump(k, x, y, z, r, c, s, { flat = 0.82, detail = 1, cut = -2 } = {}) {
  k.ball(r, r * flat, r, [darker(c, 0.34), mix(c, SUNLIT, 0.34)], x, y, z, { detail, bump: leafy(s), fade: 0, cut, ry: s });
}

/** Leaf tree: a tapering trunk with two limbs and a crown of 5 to 7 clumps. s = size (1 = about 3 m tall). */
export function tree(k, x, z, { s = 1, y = 0, seed = variant(x, z), c = null, trunk = TONE.woodDark, blossom = null, far = false } = {}) {
  const rnd = mulberry32(seed), g = c ?? pick(rnd, GREENS), lean = (rnd() - 0.5) * 0.18, turn = rnd() * 6.28;
  if (far) {                                              // on the hills: about 90 triangles, seen from 40 m and more
    k.at(x, y, z, turn, () => {
      k.cyl(0.09, 0.15, 1.5, trunk, 0, 0, 0, { seg: 4, r: 0, open: 'yY' });
      clump(k, 0, 2.35, 0, 0.86, lighter(g, 0.04), rnd() * 9, { flat: 0.8, detail: 0 });
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd() * 0.5; clump(k, Math.sin(a) * 0.52, 1.75 + rnd() * 0.3, Math.cos(a) * 0.52, 0.66 + rnd() * 0.12, mix(g, pick(rnd, GREENS), 0.4), rnd() * 9, { detail: 0 }); }
    }, s);
    return;
  }
  k.at(x, y, z, turn, () => {
    k.tube([[0, -0.02, 0], [lean * 0.4, 0.7, 0], [lean, 1.55, 0.02]], (t) => 0.15 - t * 0.06, trunk, 0, 0, 0, { sides: 7, bend: 0.3, caps: false });
    k.lathe([[0.27, 0], [0.16, 0.16, 0.08]], darker(trunk, 0.15), 0, -0.01, 0, { seg: 8 });
    k.tube([[lean * 0.7, 1.05, 0], [0.42, 1.65, 0.12]], 0.05, trunk, 0, 0, 0, { sides: 5, caps: false });
    clump(k, lean, 2.2, 0, 0.82, g, rnd() * 9, { flat: 0.86 });
    const n = 4 + ((rnd() * 2) | 0);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd() * 0.5, d = 0.56 + rnd() * 0.16; clump(k, lean + Math.sin(a) * d, 1.82 + rnd() * 0.34, Math.cos(a) * d, 0.5 + rnd() * 0.14, mix(g, pick(rnd, GREENS), 0.4), rnd() * 9, { cut: -0.75 }); }
    clump(k, lean + (rnd() - 0.5) * 0.3, 2.74, (rnd() - 0.5) * 0.3, 0.48, lighter(g, 0.06), rnd() * 9, { cut: -0.2 });
    if (blossom !== null) for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = 0.35 + rnd() * 0.6; k.ball(0.07, 0.06, 0.07, blossom, lean + Math.sin(a) * d, 2.85 - d * d * 0.5, Math.cos(a) * d, { detail: 0 }); }
  }, s);
}
/** Conifer: three soft skirts. */
export function pine(k, x, z, { s = 1, y = 0, seed = variant(x, z), c = 0x3f8f68, far = false } = {}) {
  const rnd = mulberry32(seed);
  k.at(x, y, z, rnd() * 6.28, () => {
    if (far) { for (const [r, y0, h, q] of [[0.8, 0.3, 1.2, 0], [0.55, 1.15, 1.35, 0.1]]) k.lathe([[r * 0.5, y0 + 0.06], [r, y0], [0, y0 + h]], [darker(c, 0.3), lighter(c, q)], 0, 0, 0, { seg: 7, fade: 0, turn: rnd() * 3 }); return; }
    k.cyl(0.09, 0.13, 0.5, TONE.woodDark, 0, 0, 0, { seg: 7 });
    for (const [r, y0, h, q] of [[0.78, 0.35, 1.05, 0], [0.6, 0.95, 0.95, 0.08], [0.4, 1.55, 0.95, 0.16]]) k.lathe([[r * 0.45, y0 + 0.08], [r, y0, 0.09, 2], [r * 0.28, y0 + h * 0.75, 0.2], [0, y0 + h]], [darker(c, 0.3), lighter(c, q)], 0, 0, 0, { seg: 11, fade: 0, turn: rnd() * 3 });
  }, s);
}
/** Low shrub of 3 or 4 clumps, optionally flowering. About 0.9 m wide at s = 1. */
export function bush(k, x, z, { s = 1, y = 0, seed = variant(x, z), c = null, flower = null } = {}) {
  const rnd = mulberry32(seed), g = c ?? pick(rnd, GREENS);
  k.at(x, y, z, rnd() * 6.28, () => {
    clump(k, 0, 0.27, 0, 0.36, g, rnd() * 9, { cut: -0.1 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd() * 0.6; clump(k, Math.sin(a) * 0.27, 0.19 + rnd() * 0.05, Math.cos(a) * 0.27, 0.23 + rnd() * 0.06, mix(g, pick(rnd, GREENS), 0.35), rnd() * 9, { cut: -0.3 }); }
    if (flower !== null) for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * 0.5, d = 0.12 + rnd() * 0.26; k.ball(0.062, 0.05, 0.062, flower, Math.sin(a) * d, 0.55 - d * 0.55, Math.cos(a) * d, { detail: 0, fade: 0 }); }
  }, s);
}
/** Clipped hedge between two corners, with a soft uneven top. */
export function hedge(k, x0, x1, z0, z1, { h = 0.62, y = 0, seed = variant(x0, z0), c = 0x4f9f68, flower = null } = {}) {
  const rnd = mulberry32(seed), w = x1 - x0, d = z1 - z0, along = w >= d, len = along ? w : d, n = Math.max(1, Math.round(len / 0.85)), q = len / n;
  for (let i = 0; i < n; i++) {
    const m = (along ? x0 : z0) + (i + 0.5) * q, t = mix(c, pick(rnd, GREENS), 0.3), hh = h * (0.97 + (i % 3) * 0.025);
    const e = (i % 2) * 0.03, o = q + 0.3;
    k.box(along ? o : w - e, hh, along ? d - e : o, [darker(t, 0.32), mix(t, SUNLIT, 0.25)], along ? m : (x0 + x1) / 2, y, along ? (z0 + z1) / 2 : m, { r: 0.13, n: 2, open: 'y', fade: 0 });
    if (flower !== null) for (let j = 0; j < 3; j++) k.ball(0.055, 0.045, 0.055, flower, (along ? m : (x0 + x1) / 2) + (rnd() - 0.5) * (along ? q : w) * 0.7, y + hh + 0.005, (along ? (z0 + z1) / 2 : m) + (rnd() - 0.5) * (along ? d : q) * 0.7, { detail: 0, fade: 0 });
  }
}
/** A handful of flowers in a w x d patch at height y. */
export function flowers(k, x, y, z, w, d, { n = 9, seed = variant(x, z), colors = BLOOMS, h = 0.16 } = {}) {
  const rnd = mulberry32(seed), at = [];
  for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
    const px = x + (rnd() - 0.5) * w, pz = z + (rnd() - 0.5) * d, hh = h * (0.75 + rnd() * 0.5);
    if (at.some(([a, b]) => Math.hypot(a - px, b - pz) < 0.125)) continue;     // heads never touch: they would flicker
    at.push([px, pz]); i++;
    k.ball(0.075, 0.06, 0.075, pick(rnd, GREENS), px, y + hh * 0.35, pz, { detail: 0 });
    k.ball(0.06, 0.05, 0.06, pick(rnd, colors), px, y + hh, pz, { detail: 0, fade: 0 });
  }
}
/** Planter with soil and a bush or flowers: round (d = null) or a box w x d. */
export function planter(k, x, z, { w = 0.6, d = null, h = 0.42, y = 0, c = TONE.teal, plant = 'bush', flower = TONE.mustard, seed = variant(x, z), ry = 0 } = {}) {
  k.at(x, y, z, ry, () => {
    if (d === null) {
      k.lathe([[w * 0.36, 0], [w * 0.5, h * 0.86, 0.03], [w * 0.56, h * 0.86, 0.02], [w * 0.56, h, 0.025], [w * 0.46, h, 0.01], [w * 0.44, h - 0.06]], [darker(c, 0.16), lighter(c, 0.06)], 0, 0, 0, { seg: 12 });
      k.cyl(w * 0.45, w * 0.45, 0.02, TONE.soil, 0, h - 0.08, 0, { seg: 8, r: 0 });
    } else {
      k.extrude(rectPts(w, d, 0.06), h, [darker(c, 0.16), lighter(c, 0.06)], 0, 0, 0, { flat: true, bevel: 0.02, holes: [rectPts(w - 0.14, d - 0.14, 0.03).reverse()], fade: 0.15 });
      k.box(w - 0.12, 0.02, d - 0.12, TONE.soil, 0, h - 0.07, 0, { r: 0 });
    }
    if (plant === 'bush') { if (d === null) bush(k, 0, 0, { s: w * 1.05, y: h - 0.1, seed, flower }); else for (let i = 0, n = Math.max(1, Math.round(Math.max(w, d) / 0.6)); i < n; i++) { const m = (i + 0.5) / n - 0.5; bush(k, w >= d ? m * w : 0, w >= d ? 0 : m * d, { s: Math.min(w, d) * 1.1, y: h - 0.1, seed: seed + i * 7, flower }); } }
    else if (plant === 'flowers') flowers(k, 0, h - 0.05, 0, w - 0.22, (d ?? w) - 0.22, { seed, n: Math.round((w * (d ?? w)) * 26 + 3) });
    else if (plant === 'tree') tree(k, 0, 0, { s: 0.6, y: h - 0.08, seed });
  });
}
/** Boulder: a few flattened, uneven stones with a soft light top. */
export function rock(k, x, z, { s = 1, y = 0, seed = variant(x, z), c = 0xb4b0a6, detail = 1 } = {}) {
  const rnd = mulberry32(seed), lump = (q) => (a, b, d) => 0.13 * (Math.sin(a * 3.1 + q) * Math.cos(d * 2.7 + q * 1.3) + 0.6 * Math.sin(b * 4 + q * 2));
  k.at(x, y, z, rnd() * 6.28, () => {
    k.ball(0.58, 0.42, 0.48, [darker(c, 0.3), lighter(c, 0.14)], 0, 0.14, 0, { detail, bump: lump(rnd() * 9), fade: 0, cut: -0.5 });
    k.ball(0.3, 0.24, 0.27, [darker(c, 0.32), lighter(c, 0.05)], 0.44 + rnd() * 0.12, 0.06, 0.22, { detail: 0, bump: lump(rnd() * 9), fade: 0 });
  }, s);
}
/** Grass tuft. */
export function tuft(k, x, z, { s = 1, y = 0, seed = variant(x, z), c = 0x6fb765 } = {}) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd(), t = 0.12 * s; k.cyl(0, 0.035 * s, (0.2 + rnd() * 0.12) * s, [darker(c, 0.25), lighter(c, 0.15)], x + Math.sin(a) * t * 0.5, y, z + Math.cos(a) * t * 0.5, { seg: 4, rx: Math.cos(a) * 0.4, rz: -Math.sin(a) * 0.4 }); }
}
/** Cheap shadow for a plant drawn in a layer that casts none: a few hidden balls. kind 'bush' or 'tree', same x, z, s, y. */
export function castPlant(k, x, z, { s = 1, y = 0, kind = 'bush' } = {}) {
  if (kind === 'bush') { k.ball(0.32 * s, 0.26 * s, 0.32 * s, TONE.leafDark, x, y + 0.27 * s, z, { detail: 0, fade: 0 }); k.ball(0.42 * s, 0.12 * s, 0.42 * s, TONE.leafDark, x, y + 0.18 * s, z, { detail: 0, fade: 0 }); return; }
  k.cyl(0.09 * s, 0.13 * s, 1.7 * s, TONE.woodDark, x, y, z, { seg: 5, r: 0 });
  k.ball(0.72 * s, 0.4 * s, 0.72 * s, TONE.leafDark, x, y + 1.95 * s, z, { detail: 1, fade: 0 }); k.ball(0.5 * s, 0.4 * s, 0.5 * s, TONE.leafDark, x, y + 2.35 * s, z, { detail: 0, fade: 0 });
}
