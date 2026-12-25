// Empty lots: what stands on a plot until it is bought. One group per plot (two meshes), so it can disappear the moment the plot is sold. Every lot is
// tidy and says in one glance what was there or what will come; all of it is low, so the for-sale sign and the pad read first.
//   setPlotCleared(id, cleared)  hide / show          plotSolids(id)  its walk-blocking boxes while it is vacant (town.js adds them)
import * as THREE from 'three';
import { TOWN, PROPERTIES, SERVICES, RESCUE, rescueKeepRect } from '../../config.town.js';
import { mulberry32 } from '../voxel.js';
import { TONE, darker, lighter, mix } from './color.js';
import { outdoors } from './shade.js';
import { rectPts } from './outline.js';
import { TownSculpt, townMat } from './town-kit.js';
import { Y, INK, disc, rim } from './streets.js';
import { tyre, tyreStack, castBox, castRound, cone } from './stuff.js';
import { tree, bush, flowers, tuft, castPlant, rock } from './plants.js';
import { goods, bench, crate, pallet, oilDrum } from './street-props.js';

const dress = new Map(), HALF = Math.PI / 2, L0 = Y.lot, GR = L0 + 0.005, PAINT = L0 + 0.01;
export function setPlotCleared(id, cleared) { const d = dress.get(id); if (d) d.group.visible = !cleared; }
export const plotSolids = (id) => (dress.get(id)?.solids ?? []).map((b) => ({ ...b }));
export const plotIds = () => [...dress.keys()];

/** Pads with the way to them, sale signs, bays, rescue kerbs, wrenches: nothing solid and no plant there. */
function clearZones() {
  const z = [], r = (x, q, hw, hd) => z.push({ minX: x - hw, maxX: x + hw, minZ: q - hd, maxZ: q + hd });
  for (const id in PROPERTIES) { const p = PROPERTIES[id]; r(p.pad.x, p.pad.z, 1.2, 1.2); if (p.upgradePad) r(p.upgradePad.x, p.upgradePad.z, 1.2, 1.2); if (id === 'tow') r((p.plot.minX + p.plot.maxX) / 2, p.plot.maxZ - 0.9, 0.7, 0.7); else r(p.pad.x + 1.35, p.pad.z - 0.95, 0.7, 0.7); z.push({ minX: p.pad.x - 0.9, maxX: p.pad.x + 0.9, minZ: Math.min(p.pad.z, p.plot.maxZ), maxZ: Math.max(p.pad.z, p.plot.maxZ) }); }
  for (const id in SERVICES) { const s = SERVICES[id]; r(s.pad.x, s.pad.z, 1.2, 1.2); if (s.managerPad) r(s.managerPad.x, s.managerPad.z, 1.2, 1.2); }
  for (const p of TOWN.parking) { const al = Math.abs(Math.sin(p.yaw)) > 0.5; r(p.x, p.z, al ? 2.1 : 1.3, al ? 1.3 : 2.1); }
  for (const s of RESCUE.spots) z.push(rescueKeepRect(s, 1.3)); for (const w of TOWN.wrenches) r(w.x, w.z, 0.9, 0.9);
  return z;
}

// ------------------------------------------------------------------ things on lots. c = { S, N, sol, rnd, free }
const block = (c, a, b, d, e) => c.sol.push({ minX: a, maxX: b, minZ: d, maxZ: e });
/** Low open fence along x or z with gaps [[from, to], ...] measured along it. kind: 'wood' (two boards), 'tube' (two round bars), 'hoop' (park railing). */
function fence(c, x0, z0, x1, z1, { h = 0.86, kind = 'wood', gaps = [], col = null, thick = 0.08, end = true } = {}) {
  const { S, N } = c, len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, ry = Math.atan2(-uz, ux), C = col ?? (kind === 'wood' ? 0xc9a074 : 0x7d98a6); let s = 0; const parts = [];
  for (const [a, b] of gaps) { if (a > s) parts.push([s, a]); s = b; } if (s < len) parts.push([s, len]);
  for (const [a, b] of parts) {
    const ax = x0 + ux * a, az = z0 + uz * a, n = Math.max(1, Math.round((b - a) / (kind === 'wood' ? 1.9 : 2.1)));
    N.at(ax, 0, az, ry, () => { for (let i = 0; i <= n - (end || b < len - 1e-6 ? 0 : 1); i++) { const u = ((b - a) * i) / n; if (kind === 'wood') N.box(0.1, h + 0.06, 0.1, darker(C, 0.14), u, 0, 0, { r: 0.02, open: 'y' }); else N.cyl(0.03, 0.035, h + 0.04, darker(C, 0.18), u, 0, 0, { seg: 6, r: 0.01 }); }
      if (kind === 'hoop') for (let u = 0.2; u < b - a - 0.1; u += 0.34) N.box(0.022, h - 0.16, 0.022, C, u, 0.1, 0, { r: 0, open: 'yY' }); });
    S.at(ax, 0, az, ry, () => { const m = (b - a) / 2; for (const y of [h * 0.42, h - 0.08]) if (kind === 'wood') S.box(b - a - 0.1, 0.11, 0.045, C, m, y - 0.05, 0.055, { r: 0.015, open: 'xX' }); else S.drum(0.024, b - a - 0.04, C, m, kind === 'hoop' && y < h * 0.5 ? 0.12 : y, 0, { axis: 'x', seg: 5, r: 0 }); });
    const cx = x0 + ux * b, cz = z0 + uz * b; block(c, Math.min(ax, cx) - thick, Math.max(ax, cx) + thick, Math.min(az, cz) - thick, Math.max(az, cz) + thick);
  }
}
/** Flatbed trailer, 4 m, on two axles, drawbar on a block. */
function trailer(c, x, z, ry, col = 0xb9604a, load = null) {
  for (const k of [c.S, c.N]) k.push(x, 0, z, ry); const { S, N } = c;
  for (const a of [-0.4, 0.4]) for (const s of [-1, 1]) tyre(N, a, 0.29, s * 0.98, { r: 0.29, w: 0.2, axis: 'x', rim: TONE.cream, seg: 11, one: true });
  N.at(0, 0, 0, 0, () => { N.box(4.0, 0.13, 1.72, darker(col, 0.3), 0, 0.46, 0, { r: 0.02 }); for (let i = 0; i < 6; i++) N.box(3.9, 0.05, 0.285, i % 2 ? 0xc9a274 : 0xb98f62, 0, 0.6, -0.74 + i * 0.296, { r: 0.008, open: 'y' }); for (const s of [-1, 1]) { N.box(4.0, 0.17, 0.06, col, 0, 0.6, s * 0.92, { r: 0.02 }); N.box(0.06, 0.17, 1.86, col, s * 2.0, 0.6, 0, { r: 0.02 }); N.box(1.4, 0.09, 0.09, darker(col, 0.3), 2.6, 0.42, s * 0.28, { r: 0.015, ry: s * 0.36 }); N.box(0.03, 0.09, 0.26, TONE.coral, -2.04, 0.63, s * 0.7, { r: 0 }); } N.box(0.34, 0.4, 0.34, TONE.concrete, 3.22, 0, 0, { r: 0.03 }); });
  load?.(N, S); S.box(3.8, 0.12, 1.7, 0x4a3c34, 0, 0.47, 0, { r: 0 }); S.box(1.2, 0.36, 1.5, 0x23272d, 0, 0.06, 0, { r: 0 }); S.pop(); N.pop();
}
/** Builder's skip, 2.7 x 1.5, half full of clean rubble. */
function skip(c, x, z, ry, col = TONE.mustard) {
  for (const k of [c.S, c.N]) k.push(x, 0, z, ry); const { S, N } = c, p = [[-0.95, 0.05], [0.95, 0.05], [1.35, 0.92], [-1.35, 0.92]];
  N.at(0, 0, -0.72, 0, () => N.extrude(p, 1.44, [darker(col, 0.15), col], 0, 0, 0, { bevel: 0.02, back: true })); N.mould([[1.4, -0.74], [1.4, 0.74], [-1.4, 0.74], [-1.4, -0.74]].reverse(), [[-0.02, 0.88], [0.06, 0.88, 0.02], [0.06, 1.0, 0.02], [-0.02, 1.0]], lighter(col, 0.12), 0, 0, 0, { closed: true });
  N.box(2.6, 0.02, 1.38, 0x9c8f7e, 0, 0.93, 0, { r: 0, open: 'y' }); for (let i = 0; i < 9; i++) N.box(0.3 + (i % 3) * 0.1, 0.16, 0.24, [0xc9705a, 0xd6cdbd, 0xb5aa99][i % 3], -1.0 + (i % 5) * 0.5, 0.9, (i < 5 ? -0.32 : 0.28) + (i % 2) * 0.12, { r: 0.03, ry: i * 1.3 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) N.box(0.14, 0.2, 0.06, darker(col, 0.3), s * 0.7, 0.5, q * 0.74, { r: 0.015 }); S.box(2.1, 0.84, 1.3, 0x6b5a2c, 0, 0.04, 0, { r: 0 }); S.pop(); N.pop();
}
const tyres = (c, x, z, n, r = 0.33) => { tyreStack(c.N, x, z, n, { r, seed: Math.round(x * 7 + z) }); castRound(c.S, x, z, r, n * 0.2); };
const coneShade = (S, x, z) => S.cyl(0.01, 0.1, 0.44, 0xc96a3a, x, 0.02, z, { seg: 6, r: 0 });
const drum = (c, x, z, col) => { oilDrum(c.N, x, z, { c: col, seg: 12 }); castRound(c.S, x, z, 0.29, 0.86); };
const heap = (c, x, z, r, col, seed = 1) => { c.N.ball(r, r * 0.42, r * 0.85, [darker(col, 0.22), lighter(col, 0.12)], x, 0, z, { detail: 2, cut: -0.15, fade: 0, bump: (a, b, d) => 0.07 * Math.sin(a * 5 + seed) * Math.cos(d * 6 + seed) }); c.S.ball(r * 0.8, r * 0.34, r * 0.68, col, x, -0.03, z, { detail: 1, cut: -0.1, fade: 0 }); };
/** Low brick wall from x0 to x1 (or along z), its top stepping down to one end. */
function stub(c, x0, z0, x1, z1, h) { const al = x1 - x0 > z1 - z0, n = 4, l = al ? x1 - x0 : z1 - z0; for (let i = 0; i < n; i++) { const m = ((i + 0.5) * l) / n, hh = h * (1 - (i / n) * 0.66); c.S.kind('brick', () => c.S.box(al ? l / n : 0.26, hh, al ? 0.26 : l / n, 0xc77b64, x0 + (al ? m : 0), 0, z0 + (al ? 0 : m), { r: 0, open: 'y' })); } }
/** Tiled floor, s metres a tile; a few tiles are gone along the edge. */
function tiles(c, x0, x1, z0, z1, s, a, b) { const nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s); c.N.area(x0 - 0.12, x1 + 0.12, z0 - 0.12, z1 + 0.12, GR, 0xcfc6b6, { kind: 'concrete', step: 5 }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const edge = Math.min(i, nx - 1 - i, j, nz - 1 - j); if (edge < 1 && c.rnd() < 0.3) continue; c.N.area(x0 + i * s + 0.012, x0 + (i + 1) * s - 0.012, z0 + j * s + 0.012, z0 + (j + 1) * s - 0.012, PAINT, (i + j) % 2 ? a : b); } }
const oval = (N, x, z, rx, rz, c, y = GR) => disc(N, x, z, rx, y, c, 26, rz / rx);
/** Plants scattered where nothing needs the ground. */
function green(c, x0, x1, z0, z1, n, what) { for (let i = 0, k = 0; i < n * 6 && k < n; i++) { const x = x0 + c.rnd() * (x1 - x0), z = z0 + c.rnd() * (z1 - z0); if (!c.free(x, z, 0.35)) continue; k++; what(x, z, k); } }
const grass = (c) => (x, z) => tuft(c.N, x, z, { s: 0.8 + c.rnd() * 0.5, y: L0 }), blooms = (c, cols) => (x, z) => flowers(c.N, x, L0, z, 0.8, 0.6, { n: 5, h: 0.2, ...(cols && { colors: cols }) });
const sapling = (c, x, z, s, blossom = null) => { tree(c.N, x, z, { s, blossom }); castPlant(c.S, x, z, { s, kind: 'tree' }); c.N.lathe([[0.42, 0], [0.4, 0.05], [0, 0.07]], TONE.soil, x, L0, z, { seg: 11, fade: 0 }); };
const shrub = (c, x, z, s, flower = null) => { bush(c.N, x, z, { s, flower }); castPlant(c.S, x, z, { s }); };

const LOTS = {
  // Spray Bay to be: the yard of a colour merchant. A fan of colours painted across the concrete, drums to match, pallets of tins
  paint(c, p) {
    const F = { kind: 'tube', col: 0x8aa3b0 }, { N } = c;
    fence(c, p.minX + 2.9, 10.72, p.minX + 10.8, 10.72, F); fence(c, p.minX + 15.2, 10.72, -20.3, 10.72, F); fence(c, p.minX + 0.15, p.minZ + 0.15, p.minX + 0.15, 10.72, F); fence(c, p.minX + 0.15, p.minZ + 0.15, p.maxX - 0.15, p.minZ + 0.15, F); fence(c, p.maxX - 0.15, p.minZ + 0.15, p.maxX - 0.15, 9.6, F);
    const cols = [0xe9907f, 0xf0c87a, 0x8fc6a2, 0x86b9d6, 0xb9a3cf], fx = -23.0, fz = 6.9; cols.forEach((q, i) => { const a = Array.from({ length: 13 }, (_, k) => -1.25 + (k / 12) * 2.5), r0 = 1.3 + i * 0.62, r1 = r0 + 0.54; N.flat([...a.map((t) => [Math.sin(t) * r1, -Math.cos(t) * r1]), ...[...a].reverse().map((t) => [Math.sin(t) * r0, -Math.cos(t) * r0])].reverse(), mix(q, INK.yard, 0.25), fx, PAINT, fz); });
    trailer(c, -37.6, -6.4, 0.12, 0x4f8fa8, (n) => { [[-1.4, 0xf26b5b], [-0.7, 0xf6c453], [0, 0x2a9d8f], [0.7, 0x3f7fb8]].forEach(([x, q], i) => oilDrum(n, x, (i % 2 ? 0.25 : -0.25), { y: 0.65, c: q, seg: 11, h: 0.62 })); }); block(c, -40.0, -34.0, -7.6, -5.2);
    skip(c, -23.2, -3.4, -0.08); block(c, -24.7, -21.7, -4.3, -2.5);
    for (const [x, z, n] of [[-27.6, -10.6, 5], [-26.2, -10.7, 3], [-26.9, -9.3, 2]]) { for (let i = 0; i < n; i++) pallet(N, x, z, { y: i * 0.135, ry: (i % 2) * 0.05 }); castBox(c.S, x, z, 1.0, n * 0.13, 0.75); } block(c, -28.3, -25.5, -11.4, -8.6);
    tyres(c, -41.6, -10.6, 4); tyres(c, -40.8, -10.9, 3); tyres(c, -41.0, -9.8, 2); block(c, -42.1, -40.1, -11.3, -9.1);
    goods({ S: c.S, N }, -33.2, -10.7, 0, { kind: 'cartons' }); block(c, -33.9, -32.5, -11.4, -10.0); [[-19.9, -10.8, 0xf26b5b], [-19.2, -10.4, 0xf6c453], [-19.7, -9.8, 0x2a9d8f]].forEach((q) => drum(c, ...q)); block(c, -20.4, -18.7, -11.3, -9.4);
    heap(c, -31.4, -9.7, 1.45, 0xdccfae); block(c, -32.9, -29.9, -11.2, -8.2); shrub(c, -42.4, -0.8, 1.1, 0xfff6e6); shrub(c, -42.5, -3.4, 0.9); shrub(c, -36.0, -11.7, 0.9); shrub(c, -18.6, -7.4, 0.9, 0xf6a8b8);
    green(c, p.minX + 0.6, p.maxX - 0.6, p.minZ + 0.6, 0.8, 16, grass(c));
  },
  // Platinum Club to be: an old garden. Blossoming young trees in long grass, stepping stones across, a bench in the shade
  vip(c, p) {
    const { N } = c, F = { h: 0.74, thick: 0.07 }; fence(c, p.minX + 0.15, 10.8, p.maxX - 0.15, 10.8, { ...F, gaps: [[2.0, 4.2], [7.0, 9.6]] }); fence(c, p.maxX - 0.15, p.minZ + 0.2, p.maxX - 0.15, 10.8, { ...F, end: false }); fence(c, p.minX + 0.15, p.minZ + 0.2, p.maxX - 0.15, p.minZ + 0.2, { ...F, gaps: [[13.6, 15.6]], end: false });
    for (const [x, z, a, b] of [[31.5, -6, 3.0, 2.0], [40, -7, 3.2, 2.2], [32.5, 2, 2.6, 1.8], [41, 6.5, 2.6, 1.7]]) oval(N, x, z, a, b, 0x8cc77e, L0 + 0.004);
    const way = [[30.7, 10.6], [32.6, 8.6], [35.2, 6.4], [36.6, 4.0], [38.6, 0.0], [40.6, -5.0], [42.2, -9.6], [42.5, -12.2]]; let carry = 0; for (let i = 0; i < way.length - 1; i++) { const [a, b] = [way[i], way[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = carry; s < l; s += 0.82) { const t = s / l; oval(N, a[0] + (b[0] - a[0]) * t + ((i + Math.round(s)) % 2 ? 0.09 : -0.09), a[1] + (b[1] - a[1]) * t, 0.34, 0.27, (Math.round(s * 3) % 2) ? 0xe2d8c6 : 0xd3c8b4, L0 + 0.012); carry = s + 0.82 - l; } }
    for (const [x, z, s, b] of [[30.0, -2.0, 0.86, 0xfbdbe4], [33.2, -8.6, 0.95, 0xffffff], [40.8, 3.5, 0.84, 0xfbdbe4], [43.2, -1.2, 0.86, 0xffffff], [29.6, 5.6, 0.78, 0xffffff], [37.4, -10.2, 0.9, 0xfbdbe4]]) sapling(c, x, z, s, b);
    bench({ S: c.S, N }, 35.2, -7.4, 0.3); green(c, p.minX + 0.6, p.maxX - 0.6, p.minZ + 0.6, p.maxZ - 0.6, 13, blooms(c)); green(c, p.minX + 0.5, p.maxX - 0.5, p.minZ + 0.5, p.maxZ - 0.5, 26, grass(c)); shrub(c, 28.4, -11.3, 1.1, 0xf6a8b8); shrub(c, 44.0, -8.6, 0.9);
  },
  // Harbor Lounge to be: the floor of an old tea room, teal and cream, its low walls, a neat pile of saved bricks
  lounge(c) {
    const { S, N } = c, x0 = 12.0, x1 = 22.8, z0 = -9.3, z1 = -3.0; for (const [a, b, d, e] of [[x0, x1, z0 - 0.15, z0 + 0.15], [x0, x1, z1 - 0.15, z1 + 0.15]]) N.box(b - a + 0.3, 0.1, e - d, 0xd6cbb8, (a + b) / 2, 0, (d + e) / 2, { r: 0.02, open: 'y' }); for (const x of [x0, 17.6, x1]) N.box(0.28, 0.095, z1 - z0 - 0.3, 0xd6cbb8, x, 0, (z0 + z1) / 2, { r: 0.02, open: 'yzZ' });
    tiles(c, 12.3, 17.34, -9.0, -3.24, 0.42, 0x6fb3a8, 0xf4ead4); N.area(17.8, 22.6, -9.1, -3.2, GR, 0xc79a6a, { kind: 'timber' });
    stub(c, x0 + 0.05, z0, x0 + 2.85, z0, 0.95); stub(c, x0, z0 + 0.13, x0, z0 + 1.85, 0.62); block(c, x0 - 0.15, x0 + 2.85, z0 - 0.15, z0 + 0.15); block(c, x0 - 0.15, x0 + 0.15, z0, z0 + 1.9);
    for (let i = 0; i < 2; i++) { const x = 19.95 + i * 1.15; pallet(N, x, -8.0, {}); S.kind('brick', () => S.box(0.96, 0.5 + i * 0.16, 0.76, 0xc77b64, x, 0.14, -8.0, { r: 0, open: 'y' })); } block(c, 19.3, 21.7, -9.1, -6.9); skip(c, 20.6, -4.5, 0, 0x4f9aa0); block(c, 19.2, 22.0, -5.3, -3.7);
    shrub(c, 22.9, -9.4, 0.8, TONE.coral); green(c, 11.7, 23.1, -2.6, 0.3, 9, grass(c)); green(c, 11.7, 23.1, -2.6, 0.2, 3, blooms(c));
  },
  // Suds & Shine to be: a pocket car park behind park railings, three bays, a puddle that never dries
  wash(c, p) {
    const { N } = c, F = { kind: 'hoop', h: 0.9, col: 0x6f9ab0 }; fence(c, p.minX + 0.1, p.maxZ - 0.1, p.maxX - 0.1, p.maxZ - 0.1, F); fence(c, p.minX + 0.1, p.minZ + 0.1, p.maxX - 0.1, p.minZ + 0.1, F); fence(c, p.maxX - 0.1, p.minZ + 0.1, p.maxX - 0.1, p.maxZ - 0.1, F); fence(c, p.minX + 0.1, p.minZ + 0.1, p.minX + 0.1, p.maxZ - 0.1, { ...F, gaps: [[0.9, 2.9]] });
    for (const s of [0, 1]) N.at(p.minX + 0.1, 0, p.minZ + 1.12 + s * 0.88, -HALF, () => { N.frame; for (let u = 0.06; u < 0.8; u += 0.17) N.box(0.022, 0.68, 0.022, TONE.mustard, u, 0.1, 0, { r: 0, open: 'yY' }); for (const y of [0.1, 0.78]) N.drum(0.022, 0.84, TONE.mustard, 0.42, y, 0, { axis: 'x', seg: 5, r: 0 }); }); block(c, p.minX, p.minX + 0.2, p.minZ + 0.9, p.minZ + 3.1);
    for (const x of [15.9, 18.1, 20.3, 22.5]) N.line([[x, 2.4], [x, 5.0]], 0.09, 0xe9e6dc, PAINT); for (const x of [17.0, 19.2, 21.4]) N.box(1.3, 0.1, 0.18, 0xe2dccf, x, L0, 2.36, { r: 0.03 });
    oval(N, 18.9, 4.1, 0.95, 0.5, 0x7ba4b8, PAINT + 0.0045); oval(N, 19.55, 3.8, 0.55, 0.3, 0x7ba4b8, PAINT + 0.009); oval(N, 18.75, 4.0, 0.5, 0.2, 0xa9cfdd, PAINT + 0.0135); cone(N, 22.9, 2.6); coneShade(c.S, 22.9, 2.6);
  },
  // the tow shed's corner: something with a cab and a boom sleeps under a tarpaulin
  tow(c) {
    const { S, N } = c, T = 0x4f86ad, sheetOver = (w, h, d, x, y, z, r) => N.box(w, h, d, [darker(T, 0.22), lighter(T, 0.08)], x, y, z, { r, n: 3, open: 'y' });
    sheetOver(1.85, 0.62, 3.4, -11.75, 0.1, -3.45, 0.2); sheetOver(1.7, 0.95, 1.25, -11.75, 0.25, -2.55, 0.26); sheetOver(0.7, 0.55, 1.7, -11.75, 0.4, -4.2, 0.2); for (const z of [-4.4, -3.2, -2.2]) { N.box(1.9, 0.04, 0.045, 0xe6d3a4, -11.75, z > -3 ? 1.19 : 0.72, z, { r: 0.01 }); } for (const s of [-1, 1]) for (const z of [-4.5, -2.5]) tyre(N, -11.75 + s * 0.82, 0.26, z, { r: 0.27, w: 0.2, axis: 'x', seg: 10, one: false });
    S.box(1.6, 0.62, 3.1, 0x2f4a5f, -11.75, 0.02, -3.45, { r: 0 }); S.box(1.4, 0.45, 0.9, 0x2f4a5f, -11.75, 0.66, -2.55, { r: 0 }); tyres(c, -10.5, -5.15, 3, 0.29); tyres(c, -12.95, -5.2, 2, 0.29); cone(N, -10.45, -1.7); coneShade(S, -10.45, -1.7); block(c, -13.3, -10.15, -5.55, -1.35);
  },
  // Pump & Go to be: a petrol station long gone. Its two pump islands are flower beds now, the tank lids still show their colours
  gas(c, p) {
    const { S, N } = c; N.line([[-59.4, 3.5], [-52.6, 3.5], [-52.6, -4.1], [-59.4, -4.1]], 0.1, 0xb9c4c2, PAINT, { closed: true, r: 0.5 }); for (const x of [-57.6, -54.4]) { N.extrude(rectPts(0.95, 4.2, 0.42), 0.2, [0xbdb4a4, 0xe6dfd1], x, 0, -0.3, { flat: true, bevel: 0.03, n: 4, holes: [rectPts(0.68, 3.9, 0.3).reverse()], fade: 0 }); N.extrude(rectPts(0.7, 3.94, 0.3), 0.14, TONE.soil, x, 0, -0.3, { flat: true, bevel: 0, n: 3 }); flowers(N, x, 0.14, -0.3, 0.5, 3.5, { n: 26, h: 0.18, colors: x < -56 ? [TONE.coral, 0xfff6e6, 0xf6a8b8] : [TONE.mustard, 0xfff6e6, 0x9b8fd4] }); S.box(0.7, 0.12, 3.9, 0x6b5a48, x, 0, -0.3, { r: 0 }); for (const z of [-2.65, 2.05]) { N.lathe([[0.085, 0], [0.085, 0.6, 0.04], [0, 0.66]], TONE.mustard, x, 0, z, { seg: 9, fade: 0, colors: (y) => (y > 0.38 && y < 0.5 ? 0x35424e : TONE.mustard) }); castRound(S, x, z, 0.08, 0.6); } }
    for (const [i, q] of [[0, 0x5f9e76], [1, 0xd9705c], [2, 0xe6b451]]) { oval(N, -60.0, 3.6 + i * 0.85, 0.34, 0.34, q, PAINT); oval(N, -60.0, 3.6 + i * 0.85, 0.24, 0.24, 0x7b868c, PAINT + 0.005); }
    drum(c, -60.3, -6.2, 0xc9705a); drum(c, -59.6, -6.4, 0x4f8fa8); drum(c, -60.0, -5.6, 0xe0b04a); block(c, -60.7, -59.2, -6.8, -5.1); for (const [x, z] of [[-57.6, -2.65], [-57.6, 2.05], [-54.4, -2.65], [-54.4, 2.05]]) block(c, x - 0.12, x + 0.12, z - 0.12, z + 0.12); shrub(c, -52.0, -6.4, 0.9, 0xfff6e6); shrub(c, -60.5, 6.6, 0.9); green(c, p.minX + 0.5, p.maxX - 0.5, p.minZ + 0.5, 6.2, 8, grass(c));
  },
  // Quick-Fit to be: a tyre yard in good order, towers by size, a trailer with the last load
  quickfit(c, p) {
    const F = { kind: 'tube', h: 0.95, col: 0xd9a23a }; fence(c, p.minX + 0.6, p.minZ + 0.15, p.maxX - 0.15, p.minZ + 0.15, F); fence(c, p.maxX - 0.15, p.minZ + 0.15, p.maxX - 0.15, 5.6, F);
    for (const [x, z, n, r] of [[52.35, -6.05, 5, 0.36], [53.2, -6.05, 4, 0.36], [54.05, -6.05, 3, 0.36], [53.0, -5.25, 2, 0.3], [55.6, -5.95, 4, 0.31], [56.4, -5.95, 3, 0.31], [60.0, -3.6, 3, 0.36], [60.0, -2.75, 4, 0.36], [60.0, -1.9, 5, 0.36], [57.3, -3.4, 2, 0.31], [57.95, -3.4, 1, 0.31]]) tyres(c, x, z, n, r); block(c, 51.9, 54.5, -6.6, -4.85); block(c, 55.1, 56.9, -6.5, -5.4); block(c, 59.4, 60.6, -4.1, -1.4); block(c, 56.9, 58.3, -4.0, -2.8);
    trailer(c, 55.6, 1.0, Math.PI + 0.05, 0xd9a23a, (n) => { for (let i = 0; i < 5; i++) tyre(n, -1.55 + i * 0.76, 0.76, (i % 2) * 0.12 - 0.06, { r: 0.34, w: 0.2, seg: 12, rim: i % 2 ? TONE.steel : null }); }); block(c, 51.7, 57.8, -0.2, 2.2);
    for (const x of [52.0, 55.0, 58.0]) c.N.frame(x + 0.12, x + 2.88, 2.9, 6.3, 0.26, 0.09, 0xe6c88a, PAINT); green(c, p.minX + 0.5, p.maxX - 0.6, p.minZ + 0.6, 2.6, 8, grass(c));
  },
  // Rust & Gold to be: a meadow where an old car has turned into a flower bed
  junkyard(c, p) {
    const { S, N } = c; N.area(p.minX + 0.14, p.maxX - 0.14, p.minZ + 0.14, p.maxZ - 0.14, L0 + 0.004, 0x9cc278, { kind: 'lawn', step: 5 }); fence(c, p.minX + 0.3, p.minZ + 0.3, p.maxX - 0.3, p.minZ + 0.3, { gaps: [[6.0, 8.4]] });
    for (const [x, z, a, b] of [[-38.7, -32.9, 3.6, 2.3], [-30, -31, 2.4, 1.6]]) oval(N, x, z, a, b, 0xb9cf86, L0 + 0.009);
    // the car: rusty shell without wheels, bonnet and boot full of flowers, a bush where the seats were
    const R = 0xc27a5c; N.push(-38.75, 0, -33.15, 0.3); S.push(-38.75, 0, -33.15, 0.3); N.extrude(rectPts(4.1, 1.75, 0.4), 0.62, [darker(R, 0.25), R], 0, 0.1, 0, { flat: true, bevel: 0.07, n: 3, holes: [rectPts(1.0, 1.35, 0.15).map(([x, y, r]) => [x + 1.35, y, r]).reverse(), rectPts(1.7, 1.42, 0.15).map(([x, y, r]) => [x - 0.35, y, r]).reverse(), rectPts(0.55, 1.3, 0.12).map(([x, y, r]) => [x - 1.62, y, r]).reverse()], fade: 0 });
    N.box(3.7, 0.4, 1.5, TONE.soil, -0.05, 0.12, 0, { r: 0 }); for (const q of [-1, 1]) { N.tube([[0.5, 0.7, q * 0.76], [0.12, 1.2, q * 0.62, 0.1], [-0.95, 1.2, q * 0.62, 0.1], [-1.28, 0.7, q * 0.76]], 0.045, darker(R, 0.08), 0, 0, 0, { sides: 5, caps: false }); N.lathe([[0.15, 0], [0.13, 0.04, 0.02], [0, 0.03]], 0xf2e8cf, 2.05, 0.46, q * 0.6, { seg: 9, rz: -HALF }); N.box(0.7, 0.12, 0.05, darker(R, 0.35), 1.1, 0.14, q * 0.87, { r: 0.02 }); } N.box(0.09, 0.14, 1.7, TONE.steel, 2.1, 0.22, 0, { r: 0.03 });
    flowers(N, 1.35, 0.5, 0, 0.85, 1.2, { n: 14, h: 0.2 }); flowers(N, -1.62, 0.5, 0, 0.42, 1.1, { n: 7, h: 0.2, colors: [TONE.mustard, 0xfff6e6] }); bush(N, -0.4, 0, { s: 1.25, y: 0.45, flower: 0xfff6e6 }); S.box(3.8, 0.5, 1.5, 0x5a3f33, 0, 0.1, 0, { r: 0 }); N.pop(); S.pop(); block(c, -41.6, -35.9, -34.9, -31.4);
    tyres(c, -30.6, -35.7, 3); tyres(c, -29.75, -35.9, 2); block(c, -31.4, -29.0, -36.8, -34.9); for (let i = 0; i < 4; i++) N.box(1.3, 0.05, 0.85, [0x8fa3aa, 0xc08a6a, 0xa8b4b6, 0xb87a5e][i], -34.6 + (i % 2) * 0.12, L0 + i * 0.055, -36.3, { r: 0.012, ry: (i - 1.5) * 0.12 }); block(c, -35.5, -33.7, -36.9, -35.7);
    shrub(c, -42.4, -30.4, 1.1, TONE.coral); shrub(c, -27.0, -36.4, 1.1); shrub(c, -43.8, -36.2, 1.0, 0xfff6e6); green(c, p.minX + 0.6, p.maxX - 0.6, p.minZ + 0.7, p.maxZ - 0.5, 24, grass(c)); green(c, p.minX + 0.6, p.maxX - 0.6, p.minZ + 0.7, p.maxZ - 0.6, 11, blooms(c));
  },
  // The Greasy Spoon to be: what is left of the last diner, a chequered floor, the counter with its red stools, a corner booth
  diner(c) {
    const { S, N } = c, x0 = -6.6, x1 = 5.6, z0 = -36.6, z1 = -29.4; for (const z of [z0, z1]) N.box(x1 - x0 + 0.3, 0.1, 0.3, 0xd6cbb8, (x0 + x1) / 2, 0, z, { r: 0.02, open: 'y' }); for (const x of [x0, x1]) N.box(0.3, 0.095, z1 - z0 - 0.3, 0xd6cbb8, x, 0, (z0 + z1) / 2, { r: 0.02, open: 'yzZ' });
    tiles(c, -6.3, 5.22, -36.3, -29.7, 0.72, 0x55616d, 0xf6efdf); stub(c, 2.6, z0, x1, z0, 1.0); stub(c, x1, z0 + 0.13, x1, z0 + 2.65, 0.7); block(c, 2.45, x1 + 0.15, z0 - 0.15, z0 + 0.15); block(c, x1 - 0.15, x1 + 0.15, z0, z0 + 2.7);
    N.box(2.8, 0.9, 0.5, [0x9fb0b6, 0xdfe7e6], -3.4, 0, -35.55, { r: 0.05, open: 'y' }); N.box(2.95, 0.08, 0.66, TONE.coral, -3.4, 0.9, -35.55, { r: 0.035 }); S.box(2.6, 0.86, 0.4, 0x6b7478, -3.4, 0, -35.55, { r: 0 }); for (let i = 0; i < 4; i++) { const x = -4.45 + i * 0.7; N.lathe([[0.15, 0], [0.05, 0.05, 0.02], [0.045, 0.5], [0.2, 0.52, 0.02], [0.2, 0.62, 0.035], [0, 0.63]], TONE.steel, x, L0, -34.65, { seg: 11, fade: 0, colors: (y) => (y > 0.515 ? TONE.coral : TONE.steel) }); S.cyl(0.17, 0.05, 0.12, 0x8a4038, x, 0.44, -34.65, { seg: 7, r: 0 }); } block(c, -4.9, -1.9, -35.9, -34.1);
    N.at(2.8, 0, -33.0, 0, () => { for (const s of [-1, 1]) { N.box(0.55, 0.42, 1.6, [0xb04a40, 0xe2705f], s * 0.95, L0, 0, { r: 0.08, open: 'y' }); N.box(0.2, 0.86, 1.6, [0xb04a40, 0xe2705f], s * 1.25, L0, 0, { r: 0.08, open: 'y' }); } N.lathe([[0.2, 0], [0.05, 0.06, 0.03], [0.05, 0.6], [0.02, 0.62]], TONE.steel, 0, L0, 0, { seg: 9 }); N.extrude(rectPts(0.85, 1.3, 0.12), 0.06, TONE.cream, 0, 0.62, 0, { flat: true, bevel: 0.02, n: 2 }); }); for (const s of [-1, 1]) S.box(0.4, 0.4, 1.4, 0x6b3a34, 2.8 + s * 1.02, 0, -33, { r: 0 }); S.box(0.7, 0.04, 1.1, 0x6b7478, 2.8, 0.62, -33, { r: 0 }); block(c, 1.4, 4.2, -34.3, -31.7);
    green(c, -7.1, 6.1, -28.9, -25.6, 9, grass(c)); green(c, -7.1, 6.1, -28.9, -25.8, 3, blooms(c));
  },
  // Bay Classics to be: the old fairground car park, a row of white bays round a painted compass star, grass all round
  showroom(c, p) {
    const { N } = c, t0 = 24.8, t1 = 43.2, z0 = -36.0, z1 = -29.6; N.area(t0, t1, z0, z1, GR, lighter(INK.asphalt, 0.16), { kind: 'asphalt', step: 5 }); rim(N, { minX: t0 - 0.12, maxX: t1 + 0.12, minZ: z0 - 0.12, maxZ: z1 + 0.12 });
    for (let i = 0; i <= 7; i++) N.line([[25.4 + i * 2.457, -35.6], [25.4 + i * 2.457, -33.0]], 0.09, 0xe9e6dc, L0 + 0.012); for (let i = 0; i < 7; i++) N.box(1.4, 0.1, 0.18, 0xe2dccf, 26.63 + i * 2.457, L0 + 0.004, -35.5, { r: 0.03 });
    const S8 = (r, q, col, y, a) => N.at(34, y, -31.3, a, () => N.flat(Array.from({ length: 8 }, (_, i) => { const t = (-i / 8) * 6.2832, d = i % 2 ? q : r; return [Math.sin(t) * d * -1, Math.cos(t) * d * -1]; }).reverse(), col)); oval(N, 34, -31.3, 1.62, 1.62, 0xe9dfca, L0 + 0.012); oval(N, 34, -31.3, 1.42, 1.42, 0x8fb3bd, L0 + 0.017); S8(1.1, 0.36, 0xf3eee2, L0 + 0.022, 0.785); S8(1.42, 0.34, 0xe58a78, L0 + 0.027, 0); oval(N, 34, -31.3, 0.2, 0.2, 0xf3eee2, L0 + 0.032);
    for (const [x, z, s, b] of [[24.3, -28.0, 0.8, 0xffffff], [43.8, -28.2, 0.8, 0xfbdbe4]]) if (c.free(x, z, 0.6)) sapling(c, x, z, s, b); for (const x of [29.2, 38.8]) shrub(c, x, -36.9, 0.9, TONE.coral); green(c, p.minX + 0.6, p.maxX - 0.6, z1 + 0.5, p.maxZ - 0.5, 12, blooms(c)); green(c, p.minX + 0.5, p.maxX - 0.5, z1 + 0.5, p.maxZ - 0.4, 20, grass(c));
  },
  // the parts depot before it opens: goods on pallets in straight rows
  depot(c) {
    const t = { S: c.S, N: c.N }; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) goods(t, -22.2 + i * 1.32, -36.4 + j * 1.25, 0, { kind: (i + j) % 2 ? 'cartons' : 'sacks', seed: i * 3 + j }); block(c, -22.9, -17.6, -37.1, -34.5); goods(t, -14.4, -35.9, 0, { n: 3 }); goods(t, -12.9, -35.9, 0, { n: 2, kind: 'cartons' }); goods(t, -11.3, -35.9, 0, { n: 1, kind: 'sacks' }); block(c, -15.2, -10.4, -36.6, -35.2);
    tyres(c, -15.9, -33.55, 4); tyres(c, -15.1, -33.55, 3); tyres(c, -14.3, -33.55, 2); block(c, -16.5, -13.7, -34.2, -32.9); skip(c, -20.6, -31.4, 0, 0x4f9aa0); block(c, -22.25, -18.95, -32.6, -30.2);
  },
  // the school before it is built: its outline pegged out with ribbon, materials waiting
  academy(c) {
    const { S, N } = c, a = 10.2, b = 19.6, z0 = -34.6, z1 = -29.6; for (const [x, z] of [[a, z0], [b, z0], [b, z1], [a, z1]]) { N.box(0.07, 0.6, 0.07, 0xd9b98a, x, 0, z, { r: 0.012, open: 'y' }); N.box(0.085, 0.09, 0.085, TONE.coral, x, 0.6, z, { r: 0.02 }); } for (const z of [z0, z1]) N.box(b - a, 0.045, 0.012, TONE.coral, (a + b) / 2, 0.48, z, { r: 0 }); for (const x of [a, b]) N.box(0.012, 0.045, z1 - z0, TONE.coral, x, 0.48, (z0 + z1) / 2, { r: 0 });
    heap(c, 11.2, -36.2, 1.25, 0xa87d58, 3); block(c, 9.8, 12.6, -37.4, -35.0); goods({ S, N }, 16.3, -36.2, 0, { n: 2, kind: 'sacks' }); goods({ S, N }, 17.75, -36.2, 0, { n: 1 }); block(c, 15.35, 18.65, -37.4, -35.0); goods({ S, N }, 19.6, -36.4, 0, { kind: 'cartons' }); block(c, 19.0, 20.2, -37.0, -35.8); crate(N, 13.6, 0, -32.6, { s: 0.8 }); castBox(S, 13.6, -32.6, 0.8, 0.8, 0.8); block(c, 12.9, 14.3, -33.2, -32.0); green(c, 8.9, 21.1, -29.2, -27.4, 8, grass(c));
  },
};

export function buildLots(root) {
  dress.clear(); const zones = clearZones(); let i = 0;
  for (const id in LOTS) {
    const p = (PROPERTIES[id] ?? SERVICES[id]).plot, group = new THREE.Group(), sh = outdoors({ h: 0.5, k: 0.2 }), S = new TownSculpt({ chunk: 0, shades: sh }), N = new TownSculpt({ chunk: 0, shades: sh }), sol = []; group.name = 'plot:' + id;
    const c = { S, N, sol, rnd: mulberry32(501 + i++), free: (x, z, r) => !zones.some((q) => x + r > q.minX && x - r < q.maxX && z + r > q.minZ && z - r < q.maxZ) && !sol.some((q) => x + r > q.minX && x - r < q.maxX && z + r > q.minZ && z - r < q.maxZ) };
    LOTS[id](c, p); S.build(group, townMat, { cast: true }); N.build(group, townMat, { cast: false }); root.add(group); dress.set(id, { group, solids: sol });
  }
}
