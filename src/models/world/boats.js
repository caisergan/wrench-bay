// Boats of the harbour: a tug, a fishing boat, a small sailing boat (its sail is stowed: they are all moored) and a rowing boat. Local frame: bow
// at +z, waterline y = 0. k = the layer that bobs (it throws no shadow), S = the plain hull hidden inside that does.
import { TONE, darker, lighter, mix } from './color.js';
import { tyre } from './stuff.js';
import { crate } from './street-props.js';
import { sheet } from './town-kit.js';
import { css } from './color.js';
import { FONT } from './signs.js';

const ROPE = 0xc9ab74, GLASS = [0x4f8ea3, 0x9fd6e2], HALF = Math.PI / 2;
const beam = (u) => (u < 0.42 ? 0.8 + 0.2 * Math.sin((u / 0.42) * HALF) : Math.pow(Math.max(0, Math.cos(Math.pow((Math.min(1, u) - 0.42) / 0.58, 1.7) * HALF)), 0.75));
/** Lofted hull: bottom paint, painted side, rubbing strake, a rounded gunwale and the deck (or, open, the inside). Returns the sheer: height of the rail at z. */
function hull(k, L, W, { free = 0.5, rise = 0.4, top, under, strake, deck, floor = 0.8, rail = TONE.woodLight } = {}) {
  const n = 9, us = Array.from({ length: n + 1 }, (_, i) => i / n), sheer = (u) => free * (1 + rise * Math.pow(Math.max(0, (u - 0.3) / 0.7), 2) + 0.12 * Math.pow(Math.max(0, (0.25 - u) / 0.25), 2));
  const ring = [...us.map((u) => [1, u]), ...us.slice(0, -1).reverse().map((u) => [-1, u])].map(([s, u]) => ({ x: s * Math.max(0.0, beam(u)) * W / 2, z: -L / 2 + u * L, u, s }));
  k.begin(0, 0, 0, null, top, 1, 0);
  const row = (y, w, c, q = 0.15) => { k.paint(c); return ring.map((p) => { const nx = p.s * (0.55 + 0.45 * (1 - p.u)), nz = Math.max(0, p.u - 0.35) * 1.3 - (p.u < 0.05 ? 0.8 : 0), l = Math.hypot(nx, nz, q); return k.vert(p.x * w, y(p.u), p.z * (0.94 + 0.06 * w), nx / l, q / l, nz / l); }); };
  const S = (f) => (u) => sheer(u) * f, at = (v) => () => v, rows = [];
  for (const [y, w, c, q] of [[at(-0.3), 0.8, darker(under, 0.2), -0.2], [at(0.05), 0.93, under], [at(0.055), 0.93, darker(top, 0.12)], [S(0.72), 0.985, top], [S(0.725), 1.03, strake, 0.3], [S(0.86), 1.03, lighter(strake, 0.1), 0.6], [S(0.865), 0.99, lighter(top, 0.15)], [S(1), 1.0, rail, 0.9], [S(1.0), 0.9, rail, 1], [S(floor), 0.88, darker(deck, 0.3), 0.2]]) rows.push(row(y, w, c, q));
  for (let i = 1; i < rows.length; i++) k.strip(rows[i], rows[i - 1], true);
  // transom, then the deck
  k.paint(deck); const d = ring.map((p) => k.vert(p.x * 0.88, sheer(p.u) * floor, p.z * 0.993, 0, 1, 0)), N = d.length;
  for (let i = 0; i < n; i++) { const a = d[i], b = d[i + 1], c = d[(N - 1 - i) % N], e = d[(N - i) % N]; if (i === n - 1) k.tri(a, e, b); else { k.tri(a, e, c); k.tri(a, c, b); } }
  return (z) => sheer((z + L / 2) / L);
}
const fender = (k, x, z, h = 0.34) => { k.lathe([[0, 0], [0.07, 0.03, 0.03], [0.07, h - 0.05, 0.03], [0, h]], [0xe8e4da, TONE.cream], x, 0.14, z, { seg: 7, fade: 0 }); };
const name = (k, text, w, x, y, z, ry, bg, fg = '#fff6e6') => { const id = 'boat:' + text; sheet.cell(id, 190, 40, (g, q, h) => { g.fillStyle = css(bg); g.fillRect(0, 0, q, h); g.fillStyle = fg; g.font = `600 27px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, q / 2, h / 2 + 2); }); k.face(id, w, w * 0.21, x, y, z, { ry, bright: 1.15 }); };
/** Wheelhouse with windows all round and an overhanging rounded roof. */
function cabin(k, w, h, d, z, y, c, roof, { win = 0.36 } = {}) {
  k.box(w, h, d, [darker(c, 0.12), c], 0, y, z, { r: 0.07, open: 'y' }); k.box(w + 0.2, 0.1, d + 0.26, [darker(roof, 0.12), roof], 0, y + h, z + 0.03, { r: 0.05, n: 2 });
  const u = y + h - win - 0.14;
  for (const s of [-1, 1]) { k.box(w * 0.37, win, 0.02, GLASS, s * w * 0.23, u, z + d / 2 + 0.006, { r: 0, open: 'z', fade: 0 }); k.box(w * 0.37, win, 0.02, GLASS, s * w * 0.23, u, z - d / 2 - 0.006, { r: 0, open: 'Z', fade: 0 }); k.box(0.02, win, d * 0.62, GLASS, s * (w / 2 + 0.006), u, z, { r: 0, open: s > 0 ? 'x' : 'X', fade: 0 }); }
}
const KINDS = {
  tug(k, S) {
    const L = 5.2, W = 2.3, RED = 0xd9594a, y = hull(k, L, W, { free: 0.62, rise: 0.75, top: 0x2f4858, under: 0x9a3f35, strake: 0x22272d, deck: 0xb98a5e, floor: 0.82, rail: 0xf0e6d2 });
    k.box(1.5, 0.5, 2.1, [0xe5dac3, 0xfbf3e2], 0, 0.5, -0.1, { r: 0.09, open: 'y' }); cabin(k, 1.1, 0.85, 1.0, 0.45, 0.98, RED, 0xfbf3e2);
    // funnel with a band and a dark mouth, mast with a lamp, towing hook on the aft deck
    k.lathe([[0.27, 0], [0.24, 0.9, 0.03], [0.17, 0.9], [0.16, 0.6]], 0xf6c453, 0, 0.98, -0.6, { seg: 13, squash: 1.25, fade: 0.1, colors: (q) => (q > 0.56 && q < 0.92 ? 0x2f4858 : 0xf6c453) }); k.cyl(0.19, 0.19, 0.02, 0x1c2127, 0, 1.7, -0.6, { seg: 10, r: 0 });
    k.tube([[0, 1.9, 0.2], [0, 2.75, 0.12]], 0.03, 0xfbf3e2, 0, 0, 0, { sides: 5 }); k.box(0.5, 0.03, 0.03, 0xfbf3e2, 0, 2.5, 0.14, { r: 0 }); k.glow(() => k.ball(0.06, 0.06, 0.06, 0xfff1c0, 0, 2.8, 0.12, { detail: 0 }));
    k.tube([[-0.3, 0.5, -1.75], [-0.3, 0.82, -1.75, 0.1], [0.3, 0.82, -1.75, 0.1], [0.3, 0.5, -1.75]], 0.05, TONE.iron, 0, 0, 0, { sides: 6, caps: false }); k.lathe([[0.3, 0], [0.3, 0.07, 0.03], [0.12, 0.09], [0.12, 0]], ROPE, 0.0, 0.52, -1.35, { seg: 11 });
    // old tyres all round as fenders, a thick one on the nose
    for (const s of [-1, 1]) for (const z of [-1.7, -0.75, 0.2, 1.1]) tyre(k, s * (W / 2 * beam((z + L / 2) / L) + 0.08), 0.36, z, { r: 0.22, w: 0.14, axis: 'x', seg: 9 });
    k.tube([[-0.62, 0.72, 1.98], [-0.3, 0.84, 2.42, 0.3], [0, 0.88, 2.66, 0.2], [0.3, 0.84, 2.42, 0.3], [0.62, 0.72, 1.98]], 0.12, 0x343a42, 0, 0, 0, { sides: 7 });
    for (const s of [-1, 1]) k.lathe([[0.05, 0], [0.05, 0.16], [0.08, 0.18, 0.01], [0, 0.2]], TONE.iron, s * 0.5, y(1.5) - 0.12, 1.5, { seg: 7 });
    name(k, 'BRUTUS', 0.8, 0, 0.8, -2.625, Math.PI, 0x2f4858);
    S.box(1.6, 0.32, 3.6, 0x2b3037, 0, 0.12, -0.35, { r: 0 }); S.box(1.3, 0.45, 1.9, 0x2b3037, 0, 0.45, -0.1, { r: 0 }); S.box(0.9, 0.75, 0.8, 0x2b3037, 0, 0.98, 0.45, { r: 0 }); S.cyl(0.15, 0.18, 0.62, 0x2b3037, 0, 0.98, -0.6, { seg: 7, r: 0 });
  },
  fishing(k, S) {
    const L = 5.2, W = 2.0, y = hull(k, L, W, { free: 0.55, rise: 0.6, top: 0x3f8f8a, under: 0x8c3f33, strake: 0xfbf3e2, deck: 0xc99a68, floor: 0.72, rail: 0x5fa8a2 });
    cabin(k, 1.15, 1.0, 1.15, -1.25, 0.42, 0xfbf3e2, TONE.coral); k.box(0.44, 0.78, 0.03, TONE.woodDark, 0, 0.42, -0.655, { r: 0, open: 'z' });
    k.tube([[0, 0.4, 0.35], [0, 2.7, 0.35]], 0.045, 0xe9dcc2, 0, 0, 0, { sides: 6 }); k.tube([[0, 1.0, 0.4], [0.05, 2.0, 1.85]], 0.032, 0xe9dcc2, 0, 0, 0, { sides: 5 }); k.tube([[0, 2.62, 0.38], [0.05, 2.02, 1.83]], 0.012, 0x5a636b, 0, 0, 0, { sides: 3, caps: false }); k.glow(() => k.ball(0.06, 0.06, 0.06, 0xfff1c0, 0, 2.75, 0.35, { detail: 0 }));
    // net drum with floats, boxes of fish, a crate
    k.drum(0.27, 0.95, [0x5d8f7c, 0x7fb09a], 0, 0.72, -0.18, { axis: 'x', seg: 11 }); for (const s of [-1, 1]) k.drum(0.36, 0.05, TONE.steelMid, s * 0.5, 0.72, -0.18, { axis: 'x', seg: 12 }); for (let i = 0; i < 4; i++) k.ball(0.075, 0.075, 0.075, i % 2 ? 0xf2813a : TONE.cream, -0.33 + i * 0.22, 0.98 - (i % 2) * 0.06, -0.12 + (i % 2) * 0.1, { detail: 0 });
    fishBox(k, -0.42, 0.42, 0.95, 0.1); fishBox(k, 0.4, 0.42, 0.85, -0.15, 0xf2813a); crate(k, 0.35, 0.42, 1.35, { s: 0.36, ry: 0.4 }); k.lathe([[0.24, 0], [0.24, 0.07, 0.03], [0.1, 0.08], [0.1, 0]], ROPE, -0.25, 0.44, 1.55, { seg: 10 });
    for (const s of [-1, 1]) for (const z of [-1.4, 0.1, 1.2]) fender(k, s * (W / 2 * beam((z + L / 2) / L) + 0.07), z);
    name(k, 'MARIETTA', 0.86, 0, 0.32, -2.63, Math.PI, 0x3f8f8a);
    S.box(1.5, 0.3, 3.7, 0x2b3037, 0, 0.08, -0.35, { r: 0 }); S.box(0.95, 0.9, 0.95, 0x2b3037, 0, 0.42, -1.25, { r: 0 }); S.cyl(0.03, 0.03, 2.1, 0x2b3037, 0, 0.42, 0.35, { seg: 4, r: 0 });
  },
  sail(k, S) {
    const L = 4.3, W = 1.55; hull(k, L, W, { free: 0.42, rise: 0.4, top: 0xfbf6ea, under: 0x2f6f86, strake: 0xf26b5b, deck: 0xd9ae7a, floor: 0.86, rail: 0xffffff });
    k.box(0.86, 0.26, 1.5, [0xe9e1d0, 0xffffff], 0, 0.36, 0.25, { r: 0.09, n: 2, open: 'y' }); for (const s of [-1, 1]) k.box(0.02, 0.1, 0.9, GLASS, s * 0.436, 0.44, 0.25, { r: 0, open: s > 0 ? 'x' : 'X', fade: 0 }); k.box(0.42, 0.03, 0.42, TONE.woodDark, 0, 0.62, -0.05, { r: 0.012 });
    k.box(0.8, 0.02, 1.0, 0xb98a5e, 0, 0.365, -1.15, { r: 0 }); for (const s of [-1, 1]) k.box(0.2, 0.12, 1.05, 0xd9ae7a, s * 0.44, 0.36, -1.15, { r: 0.03 }); k.tube([[0, 0.45, -1.95], [0, 0.55, -1.25]], 0.025, TONE.woodDark, 0, 0, 0, { sides: 5 });
    // mast, stays, the sail rolled up under its cover on the boom, the jib rolled round the forestay
    k.tube([[0, 0.4, 0.62], [0, 4.3, 0.55]], (t) => 0.045 - t * 0.012, 0xe6dcc6, 0, 0, 0, { sides: 6 }); k.tube([[0, 1.18, 0.56], [0, 1.12, -1.55]], 0.03, 0xe6dcc6, 0, 0, 0, { sides: 5 }); k.tube([[0, 1.3, 0.48], [0, 1.29, -0.5], [0, 1.22, -1.5]], (t) => 0.125 - t * 0.05, 0x3c7fa5, 0, 0, 0, { sides: 8 });
    for (const z of [0.1, -0.5, -1.1]) k.tube([[0.12, 1.22, z], [0.0, 1.43 - (0.1 - z) * 0.03, z], [-0.12, 1.22, z]], 0.014, TONE.cream, 0, 0, 0, { sides: 3, bend: 0, caps: false });
    k.tube([[0, 4.1, 0.57], [0, 0.62, 2.02]], 0.035, 0xf5efe0, 0, 0, 0, { sides: 5 }); for (const s of [-1, 1]) k.tube([[0, 3.4, 0.57], [s * 0.7, 0.42, 0.35]], 0.01, 0x7b858d, 0, 0, 0, { sides: 3, caps: false }); k.tube([[0, 4.25, 0.55], [0, 0.5, -2.05]], 0.01, 0x7b858d, 0, 0, 0, { sides: 3, caps: false });
    for (const s of [-1, 1]) fender(k, s * 0.8, 0.0, 0.3);
    S.box(1.15, 0.22, 3.0, 0x2b3037, 0, 0.06, -0.35, { r: 0 }); S.cyl(0.02, 0.03, 3.6, 0x2b3037, 0, 0.4, 0.6, { seg: 4, r: 0 }); S.box(0.1, 0.1, 1.9, 0x2b3037, 0, 1.22, -0.5, { r: 0 });
  },
  row(k, S, { c = 0xf6c453 } = {}) {
    const L = 2.7, W = 1.15; hull(k, L, W, { free: 0.34, rise: 0.45, top: c, under: 0x7a4f32, strake: 0xfbf3e2, deck: 0xb98a5e, floor: 0.3, rail: lighter(c, 0.12) });
    for (const [z, w] of [[-0.75, 0.86], [-0.05, 0.98], [0.62, 0.84]]) k.box(w, 0.045, 0.22, 0xd9ae7a, 0, 0.24, z, { r: 0.015 });
    for (const s of [-1, 1]) { k.tube([[s * 0.2, 0.31, -1.0], [s * 0.26, 0.33, 0.75]], 0.022, 0xe6c79a, 0, 0, 0, { sides: 5 }); k.box(0.13, 0.02, 0.42, 0xfbf3e2, s * 0.275, 0.33, 0.93, { r: 0.008, ry: s * 0.03 }); }
    k.lathe([[0.13, 0], [0.13, 0.05, 0.02], [0.05, 0.06], [0.05, 0]], ROPE, 0, 0.13, 0.98, { seg: 8 });
    S.box(0.8, 0.12, 1.7, 0x2b3037, 0, -0.08, -0.15, { r: 0 });
  },
};
/** Shallow box with ice and three fish. y = where it stands. */
export function fishBox(k, x, y, z, ry = 0, c = 0x4f9fc0, full = true) {
  k.at(x, y, z, ry, () => {
    k.box(0.56, 0.03, 0.36, darker(c, 0.2), 0, 0, 0, { r: 0 }); for (const s of [-1, 1]) { k.box(0.56, 0.19, 0.035, [darker(c, 0.12), c], 0, 0, s * 0.165, { r: 0.01, open: 'y' }); k.box(0.035, 0.19, 0.3, [darker(c, 0.12), c], s * 0.262, 0, 0, { r: 0.01, open: 'y' }); }
    k.box(0.49, 0.11, 0.3, full ? 0xeef7fa : darker(c, 0.35), 0, 0.02, 0, { r: 0, open: 'y' });
    if (full) for (let i = 0; i < 3; i++) { k.ball(0.15, 0.035, 0.045, [0x7fa6b8, 0xc9dde4], -0.02 + (i % 2) * 0.05, 0.15, -0.09 + i * 0.09, { detail: 0, fade: 0, ry: 0.15 - i * 0.12 }); k.flat([[-0.05, 0], [0.03, 0.045], [0.03, -0.045]], 0x8fb3c2, 0.17 + (i % 2) * 0.05, 0.158, -0.09 + i * 0.09); }
  });
}
/** Puts a boat at x, z heading yaw. lines: [{ c: [x, y, z] on the boat, to: [x, y, z] in the world }]. Returns its distance function for the foam. */
export function boat(k, S, kind, x, z, yaw, phase, { amp = 0.035, lines = [], y0 = -0.4, ...o } = {}) {
  const sn = Math.sin(yaw), cs = Math.cos(yaw), [L, W] = { tug: [5.2, 2.3], fishing: [5.2, 2.0], sail: [4.3, 1.55], row: [2.7, 1.15] }[kind];
  k.move = [x, z, phase, amp]; k.push(x, y0, z, yaw); S.push(x, y0, z, yaw); KINDS[kind](k, S, o); k.pop(); S.pop();
  for (const l of lines) {
    const a = [x + l.c[0] * cs + l.c[2] * sn, y0 + l.c[1], z - l.c[0] * sn + l.c[2] * cs], b = l.to, d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    k.move = [x, z, phase, amp, (px, pz) => Math.max(0, Math.min(1, Math.hypot(px - b[0], pz - b[2]) / d))];
    k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (l.slack ?? 0.12), (a[2] + b[2]) / 2, 0.5], b], 0.024, ROPE, 0, 0, 0, { sides: 4, bendN: 3, caps: false });
  }
  k.move = [0, 0, 0, 0];
  return (px, pz) => { const u = (px - x) * sn + (pz - z) * cs, v = Math.abs((px - x) * cs - (pz - z) * sn), t = Math.max(0, Math.min(1, u / L + 0.5)), hw = (W / 2) * beam(t) * 0.95; return Math.hypot(Math.max(0, v - hw), Math.max(0, Math.abs(u) - L / 2)); };
}
export { mix };
