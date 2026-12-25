// The harbour front: rail and mooring posts along the quay, two timber piers and a floating one, the harbour master's hut, the bait stall, boats at
// their moorings, two small islands (one with a lighthouse). Boats, buoys, flag and vane move on the graphics card; the foam comes from the
// distance functions every thing in the water adds to `shores`. The end of the pier at x = 0 is kept free: somebody will fish there one day.
import { TOWN, RESCUE, rescueKeepRect } from '../../config.town.js';
import { TONE, darker, lighter, css } from './color.js';
import { SwaySculpt, sheet } from './town-kit.js';
import { WATER_Y, QUAY_Z } from './terrain.js';
import { Y, drain } from './streets.js';
import { solidAt } from './keep.js';
import { boat, fishBox } from './boats.js';
import { createWater, toBox, toDisc } from './water.js';
import { lamp, bench, crate, castBox, castRound } from './street-props.js';
import { rock, pine, bush, tuft } from './plants.js';
import { FONT } from './signs.js';

const HALF = Math.PI / 2, X0 = -63.4, X1 = TOWN.water[0].maxX, TOP = Y.walk, DECK = 0.09, ROPE = 0xc9ab74, IRON = 0x35424e, WOOD = 0xb98457, FP = TOWN.ferryPlaza;
/** Stretches of the quay (x from, to, what) that belong to somebody: rescued cars with triangle and truck, wrenches, the bus stop, crossings. */
export const QUAY_KEEP = [];
for (const s of RESCUE.spots) if (s.z > 15) { const q = rescueKeepRect(s); QUAY_KEEP.push([q.minX, q.maxX, 'spot'], [s.x - 2.0, s.x + 2.0, 'car']); }
for (const w of TOWN.wrenches) if (w.z > 15) QUAY_KEEP.push([w.x - 1.25, w.x + 1.25, 'wrench']);
for (const b of TOWN.busStops) if (b.z > 15) QUAY_KEEP.push([b.x - 4.6, b.x + 4.6, 'bus']);
QUAY_KEEP.push([-32.0, -28.4, 'zebra'], [1.7, 5.3, 'zebra'], [33.5, 37.1, 'zebra']);

/** Timber pier from the quay out to z1: planks across, round piles with iron caps standing proud of the edge. */
function pier(S, N, shores, x, w, z1) {
  const z0 = QUAY_Z + 0.02;
  N.at(x, 0, 0, 0, () => N.kind('timber', () => { for (let z = z0; z < z1 - 0.01; z += 5) { const e = Math.min(z1, z + 5); N.begin(0, 0, (z + e) / 2, null, WOOD, 1, 0); const h = (e - z) / 2, v = (a, b, u, q) => { N.uv = [u, q, layerTimber(N)]; const i = N.vert(a, DECK, b, 0, 1, 0); N.uv = null; return i; }; N.quad(v(-w / 2, h, e / 4.8, 0), v(w / 2, h, e / 4.8, w / 4.8), v(w / 2, -h, z / 4.8, w / 4.8), v(-w / 2, -h, z / 4.8, 0)); } }));
  for (const s of [-1, 1]) { N.box(0.14, 0.2, z1 - z0, darker(WOOD, 0.25), x + s * (w / 2 + 0.03), DECK - 0.175, (z0 + z1) / 2, { r: 0.02, open: 'z' }); for (let z = z0 + 1.3; z <= z1 - 0.05; z += 2.55) pile(S, N, shores, x + s * (w / 2 + 0.05), z); }
  N.box(w + 0.2, 0.2, 0.14, darker(WOOD, 0.25), x, DECK - 0.175, z1, { r: 0.02 }); for (const s of [-1, 1]) pile(S, N, shores, x + s * (w / 2 + 0.05), z1 + 0.02);
  S.box(w - 0.1, 0.08, z1 - z0, 0x5a4636, x, DECK - 0.12, (z0 + z1) / 2, { r: 0 });
}
const layerTimber = (N) => N.layer;
function pile(S, N, shores, x, z, top = 0.42) { N.cyl(0.1, 0.12, top + 1.1, [darker(TONE.woodDark, 0.35), TONE.woodDark], x, -1.1, z, { seg: 8, r: 0 }); N.lathe([[0.125, 0], [0.125, 0.05, 0.015], [0.05, 0.1], [0, 0.1]], IRON, x, top, z, { seg: 8, fade: 0 }); shores.push(toDisc(x, z, 0.1)); }
/** Iron mooring post with a mustard ring. */
function bollard(S, N, x, z, y = TOP) { N.lathe([[0.17, 0], [0.13, 0.05, 0.02], [0.11, 0.24, 0.02], [0.19, 0.31, 0.03], [0.19, 0.37, 0.03], [0, 0.42]], [darker(IRON, 0.2), IRON], x, y, z, { seg: 11, fade: 0, colors: (q) => (q > 0.05 && q < 0.13 ? TONE.mustard : IRON) }); castRound(S, x, z, 0.12, 0.38, y); }
function lifeRing(S, N, x, z, y = TOP) {
  N.cyl(0.03, 0.035, 1.12, TONE.steelDark, x, y, z, { seg: 6, r: 0 }); N.box(0.6, 0.62, 0.04, TONE.cream, x, y + 0.62, z + 0.02, { r: 0.05 });
  N.tube(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * 6.283) * 0.19, y + 0.93 + Math.sin((i / 12) * 6.283) * 0.19, z + 0.1, 0]), 0.06, 0xfbf6ea, 0, 0, 0, { sides: 6, closed: true, bend: 0 });
  for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785, p = (d) => [x + Math.cos(a + d) * 0.19, y + 0.93 + Math.sin(a + d) * 0.19, z + 0.1, 0]; N.tube([p(-0.26), p(0), p(0.26)], 0.067, TONE.coral, 0, 0, 0, { sides: 6, bend: 0, caps: false }); }
  S.box(0.5, 0.5, 0.03, 0x7a7368, x, y + 0.67, z + 0.02, { r: 0 });
}
function ladder(N, x) { const z = QUAY_Z + 0.12, c = 0xd9a23a; for (const s of [-1, 1]) N.tube([[x + s * 0.2, WATER_Y - 0.4, z], [x + s * 0.2, 0.62, z, 0.14], [x + s * 0.2, 0.62, z - 0.42, 0.14], [x + s * 0.2, TOP, z - 0.42]], 0.024, c, 0, 0, 0, { sides: 5, caps: false }); for (let y = -0.62; y < 0.05; y += 0.22) N.drum(0.018, 0.38, c, x, y, z, { axis: 'x', seg: 5, r: 0 }); }
/** Rail along the quay, open where cars, wrenches, piers and ladders are: slim navy posts, a pale round hand rail, one bar below. */
function rail(S, N, gaps) {
  const z = QUAY_Z - 0.16, runs = []; let s = X0;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a > s) runs.push([s, a]); s = Math.max(s, b); } if (s < X1) runs.push([s, X1]);
  for (const [a, b] of runs) {
    if (b - a < 0.3) continue;
    for (let u = a; u < b - 0.01; u += 8) { const e = Math.min(b, u + 8), n = Math.max(1, Math.round((e - u) / 1.7));
      for (let i = 0; i <= n; i++) if (i < n || e === b) S.cyl(0.024, 0.03, 0.88, 0x4d6a82, u + ((e - u) * i) / n, TOP, z, { seg: 5, r: 0, open: 'yY' });
      S.drum(0.036, e - u, 0xf0e8d8, (u + e) / 2, 0.93, z, { axis: 'x', seg: 6, r: 0 }); N.drum(0.018, e - u, 0x4d6a82, (u + e) / 2, 0.5, z, { axis: 'x', seg: 4, r: 0 }); }
  }
}
/** Harbour master: a teal board hut under a shingle roof with a round window in the gable, chimney, wind vane. */
function hut(S, N, M, x, z) {
  const w = 1.5, d = 1.4, h = 1.75, C = 0x3f8f8a;
  N.at(x, DECK, z, 0, () => {
    N.box(w + 0.12, 0.1, d + 0.12, 0xcfc6b4, 0, 0, 0, { r: 0.02 }); N.box(w, h, d, [darker(C, 0.18), C], 0, 0.1, 0, { r: 0, open: 'yY' });
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) N.box(0.1, h, 0.1, TONE.cream, a * (w / 2 - 0.03), 0.1, b * (d / 2 - 0.03), { r: 0, open: 'yY' });
    N.box(0.72, 0.6, 0.04, TONE.cream, 0, 0.82, d / 2 + 0.01, { r: 0.02, open: 'z' }); for (const s of [-1, 1]) N.box(0.3, 0.48, 0.02, [0x5e9fb4, 0xb5e2ea], s * 0.17, 0.88, d / 2 + 0.035, { r: 0, open: 'z', fade: 0 });
    N.box(0.04, 1.35, 0.6, TONE.woodDark, w / 2 + 0.01, 0.1, 0.0, { r: 0.015, open: 'x' }); N.box(0.86, 0.1, 0.2, 0xcf6f5a, 0, 0.72, d / 2 + 0.09, { r: 0.02 }); for (let i = 0; i < 5; i++) N.ball(0.07, 0.06, 0.07, i % 2 ? 0xf6c453 : 0xfff6e6, -0.32 + i * 0.16, 0.85, d / 2 + 0.1, { detail: 0, fade: 0 });
    // four courses of shingles on a hipped roof
    const R = 0xd9695a, rw = w / 2 + 0.2, rd = d / 2 + 0.2; for (let i = 0; i < 5; i++) { const a = 1 - i * 0.2, b = 1 - (i + 1) * 0.2 - 0.03, y = h + 0.06 + i * 0.17, q = [[-rw * a, rd * a], [rw * a, rd * a], [rw * a, -rd * a], [-rw * a, -rd * a]], t = [[-rw * b, rd * b], [rw * b, rd * b], [rw * b, -rd * b], [-rw * b, -rd * b]]; for (let s = 0; s < 4; s++) { const m = (s + 1) % 4, nx = [0, 1, 0, -1][s] * 0.66, nz = [1, 0, -1, 0][s] * 0.66; N.begin(0, 0, 0, null, i % 2 ? lighter(R, 0.07) : R, 1, 0); const v = (p, yy, c) => { N.paint(c); return N.vert(p[0], yy, p[1], nx, 0.75, nz); }, hi = i % 2 ? lighter(R, 0.1) : lighter(R, 0.03); N.quad(v(q[s], y - 0.05, darker(R, 0.28)), v(q[m], y - 0.05, darker(R, 0.28)), v(q[m], y + 0.005, hi), v(q[s], y + 0.005, hi)); N.quad(v(q[s], y + 0.005, hi), v(q[m], y + 0.005, hi), v(t[m], y + 0.19, darker(R, 0.1)), v(t[s], y + 0.19, darker(R, 0.1))); } }
    N.box(0.24, 0.5, 0.24, 0xb8705c, -0.42, h + 0.32, -0.3, { r: 0.02 }); N.box(0.31, 0.07, 0.31, TONE.cream, -0.42, h + 0.82, -0.3, { r: 0.02 });
    sheet.cell('harbour-master', 300, 64, (g, q, r) => { g.fillStyle = css(TONE.navy); g.fillRect(0, 0, q, r); g.fillStyle = css(TONE.cream); g.font = `600 33px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HARBOR MASTER', q / 2, r / 2 + 2); });
    N.box(1.4, 0.32, 0.05, darker(TONE.navy, 0.1), 0, 1.5, d / 2 + 0.03, { r: 0.02 }); N.face('harbour-master', 1.32, 0.27, 0, 1.66, d / 2 + 0.062, { bright: 1.15 });
  });
  S.box(w - 0.1, h, d - 0.1, 0x2b3037, x, DECK + 0.05, z, { r: 0, open: 'y' }); S.lathe([[1.1, 0], [0, 0.72]], 0x2b3037, x, DECK + h + 0.02, z, { seg: 4, fade: 0, turn: Math.PI / 4 });
  M.move = [x, z, 1.4, -0.5]; M.at(x, DECK + h + 0.9, z, 0.6, () => { M.cyl(0.012, 0.016, 0.42, IRON, 0, 0, 0, { seg: 4, r: 0 }); M.box(0.42, 0.02, 0.02, IRON, 0, 0.36, 0, { r: 0 }); M.extrude([[0.18, -0.06], [0.34, 0], [0.18, 0.06]], 0.02, TONE.mustard, 0, 0.37, -0.01, { back: true, bevel: 0 }); M.extrude([[-0.3, 0.08], [-0.3, -0.08], [-0.14, 0]], 0.02, TONE.mustard, 0, 0.37, -0.01, { back: true, bevel: 0 }); }); M.move = [0, 0, 0, 0];
}
/** Pennant on a pole, swinging a little. */
function flag(S, N, M, x, z, y, h = 3.2, c = TONE.coral) {
  S.cyl(0.026, 0.036, h, 0xf0e8d8, x, y, z, { seg: 6, r: 0 }); N.ball(0.05, 0.05, 0.05, TONE.mustard, x, y + h + 0.03, z, { detail: 0 });
  M.move = [x, z, 0.4, -0.3]; const rows = []; M.begin(x, y + h - 0.12, z, null, c, 1, 0); for (const back of [0, 1]) { rows.length = 0; for (let i = 0; i <= 6; i++) { const u = i / 6, q = Math.sin(u * 5) * 0.09 * u, w = 0.44 - u * 0.2, s = back ? -1 : 1; M.paint(i > 1 && i < 5 ? TONE.cream : c); rows.push([M.vert(u * 0.95 + 0.03, -w - u * 0.06, q - 0.004 * back, -Math.cos(u * 5) * 0.3 * s, 0.3, s), M.vert(u * 0.95 + 0.03, -u * 0.06, q - 0.004 * back, -Math.cos(u * 5) * 0.3 * s, 0.5, s)]); } for (let i = 0; i < 6; i++) { const [a, b] = rows[i], [d, e] = rows[i + 1]; if (back) M.quad(d, a, b, e); else M.quad(a, d, e, b); } } M.move = [0, 0, 0, 0];
}
function buoy(M, shores, x, z, phase, c = 0xf2813a, mark = false) {
  M.move = [x, z, phase, 0.045];
  if (mark) { M.lathe([[0.18, -0.25], [0.28, -0.05, 0.05], [0.24, 0.2, 0.05], [0.09, 0.32], [0.05, 0.86], [0, 0.86]], c, x, WATER_Y, z, { seg: 10, fade: 0, colors: (y) => (y > 0.0 && y < 0.15 ? 0xfbf6ea : c) }); M.glow(() => M.ball(0.075, 0.08, 0.075, c === 0x4fae6a ? 0xc9f7c0 : 0xffc9b8, x, WATER_Y + 0.93, z, { detail: 0 })); }
  else { M.ball(0.25, 0.22, 0.25, [darker(c, 0.1), lighter(c, 0.1)], x, WATER_Y + 0.05, z, { detail: 1 }); M.lathe([[0.255, 0.02], [0.255, 0.09]], 0xfbf6ea, x, WATER_Y, z, { seg: 11, fade: 0 }); M.tube(Array.from({ length: 7 }, (_, i) => [x + Math.cos((i / 7) * 6.283) * 0.07, WATER_Y + 0.32 + Math.sin((i / 7) * 6.283) * 0.07, z, 0]), 0.016, IRON, 0, 0, 0, { sides: 4, closed: true, bend: 0 }); }
  M.move = [0, 0, 0, 0]; shores.push(toDisc(x, z, 0.22));
}
/** Small island: a low mound of sand and grass with rocks round it. */
function island(S, N, shores, x, z, rx, rz, seed) {
  N.ball(rx, 0.75, rz, 0xe9d8ae, x, WATER_Y - 0.28, z, { detail: 1, fade: 0, cut: -0.2, bump: (a, b, d) => 0.07 * Math.sin(a * 4 + seed) * Math.cos(d * 5 + seed) }); N.ball(rx * 0.74, 0.62, rz * 0.7, [0x6fb565, 0x94cc7a], x - 0.1, WATER_Y + 0.02, z - 0.05, { detail: 2, fade: 0, cut: -0.1, bump: (a, b, d) => 0.09 * Math.sin(a * 5 + seed * 2) * Math.cos(d * 4) });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed, q = 0.96 + (i % 2) * 0.08; rock(N, x + Math.cos(a) * rx * q, z + Math.sin(a) * rz * q, { s: 0.75 + (i % 3) * 0.28, y: WATER_Y - 0.05 }); shores.push(toDisc(x + Math.cos(a) * rx * q, z + Math.sin(a) * rz * q, 0.42 + (i % 3) * 0.1)); }
  shores.push(toDisc(x, z, rx * 0.93, rz / rx));
}
function lighthouse(S, N, x, z, y) {
  const C = 0xfbf6ea, D = TONE.coral, H = [0, 1.15, 1.17, 2.3, 2.32, 3.45, 3.47, 4.5], r = (q) => 0.78 - q * 0.075;
  N.lathe([[1.0, -0.3], [1.0, 0.12, 0.05], [0.8, 0.14]], 0xcfc6b4, x, y, z, { seg: 14 });
  N.lathe(H.map((q) => [r(q), q + 0.12]), C, x, y, z, { seg: 14, fade: 0.1, colors: (q) => (Math.floor((q - 0.12) / 1.16) % 2 ? D : C) });
  N.lathe([[0.42, 4.55], [0.68, 4.66, 0.03], [0.68, 4.74, 0.02], [0.3, 4.74]], IRON, x, y, z, { seg: 14, fade: 0 }); N.glow(() => N.lathe([[0.31, 4.74], [0.31, 5.2]], 0xfff0c0, x, y, z, { seg: 10, fade: 0 })); N.lathe([[0.43, 5.18], [0.4, 5.26, 0.03], [0.1, 5.62, 0.06], [0.05, 5.72], [0, 5.74]], D, x, y, z, { seg: 12, fade: 0 });
  N.tube(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * 6.283) * 0.64, y + 4.98, z + Math.sin((i / 12) * 6.283) * 0.64, 0]), 0.022, TONE.cream, 0, 0, 0, { sides: 4, closed: true, bend: 0 }); for (let i = 0; i < 6; i++) N.cyl(0.018, 0.018, 0.24, TONE.cream, x + Math.cos(i * 1.047) * 0.64, y + 4.74, z + Math.sin(i * 1.047) * 0.64, { seg: 4, r: 0 });
  N.box(0.42, 0.85, 0.1, TONE.navy, x, y + 0.12, z + 0.76, { r: 0.03 }); for (const q of [1.75, 3.1]) N.box(0.2, 0.3, 0.06, 0x5e9fb4, x, y + q, z + r(q) - 0.02, { r: 0.02 });
  S.cyl(0.42, 0.72, 4.6, 0x8d8778, x, y + 0.1, z, { seg: 9, r: 0 }); S.cyl(0.05, 0.36, 0.9, 0x8d8778, x, y + 4.72, z, { seg: 8, r: 0 });
}

export function buildHarbour({ S, N }, root) {
  const M = new SwaySculpt(), shores = [], taken = QUAY_KEEP.map((r) => r.slice()), gaps = QUAY_KEEP.filter((r) => r[2] === 'car' || r[2] === 'wrench').map((r) => [r[0], r[1]]);
  const free = (x, hw) => !taken.some(([a, b]) => x + hw > a && x - hw < b), own = (x, hw, open = 0) => { taken.push([x - hw, x + hw]); if (open) gaps.push([x - open, x + open]); };
  const put = (x, hw, fn) => { if (!free(x, hw)) return false; own(x, hw); fn(); return true; };
  shores.push(toBox(-200, X1 + 0.2, 0, QUAY_Z + 0.06), toBox(FP.minX - 0.42, 200, 0, FP.maxZ + 0.42), toBox(63.2, 200, 0, 60), toBox(-200, -63.2, 0, 60));
  // ---- piers
  const A = { x: 0, w: 1.7, z1: 26.4 }, B = { x: 29, w: 2.4, z1: 24.8 };
  for (const p of [A, B]) { own(p.x, p.w / 2 + 0.4, p.w / 2 + 0.2); pier(S, N, shores, p.x, p.w, p.z1); }
  lifeRing(S, N, A.x - 0.62, 19.6, DECK); fishBox(N, A.x + 0.5, DECK, 18.35, 1.4); N.lathe([[0.26, 0], [0.26, 0.08, 0.03], [0.1, 0.09], [0.1, 0]], ROPE, A.x + 0.5, DECK, 22.6, { seg: 11 });
  hut(S, N, M, B.x - 0.5, 18.75); flag(S, N, M, B.x + 0.92, 18.3, DECK); fishBox(N, B.x + 0.75, DECK, 21.5, 1.5); fishBox(N, B.x + 0.7, DECK, 22.1, 1.7, 0xf2813a); crate(N, B.x - 0.8, DECK, 23.6, { s: 0.46, ry: 0.4 }); castBox(S, B.x - 0.8, 23.6, 0.4, 0.44, 0.4, DECK); lifeRing(S, N, B.x + 0.9, 24.3, DECK);
  // ---- floating pontoon with its gangway
  { const P = { x0: -48.4, x1: -40.4, z0: 18.3, z1: 19.1, y: -0.1 }, gx = -46.2, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2; own(gx, 0.8, 0.62);
    for (let i = 0; i < 4; i++) N.box(1.6, 0.3, 0.72, 0x4f8fb0, P.x0 + 1 + i * 2, P.y - 0.36, cz, { r: 0.08 }); N.kind('timber', () => { N.at(cx, P.y, cz, 0, () => N.box(P.x1 - P.x0, 0.09, 0.8, WOOD, 0, -0.09, 0, { r: 0 })); });
    for (const x of [P.x0 + 0.3, P.x1 - 0.3]) pile(S, N, shores, x, P.z0 - 0.14, 0.7); shores.push(toBox(P.x0, P.x1, P.z0, P.z1)); S.box(7.8, 0.06, 0.7, 0x5a4636, cx, P.y - 0.09, cz, { r: 0 });
    N.at(gx, 0.02, (QUAY_Z + P.z0) / 2 + 0.1, 0, () => { N.box(0.86, 0.06, 1.62, lighter(WOOD, 0.08), 0, -0.05, 0, { r: 0.01, rx: 0.1 }); for (const s of [-1, 1]) N.tube([[s * 0.46, 0.16, -0.75], [s * 0.46, 0.82, -0.75, 0.1], [s * 0.46, 0.66, 0.75, 0.1], [s * 0.46, -0.1, 0.75]], 0.024, 0xf0e8d8, 0, 0, 0, { sides: 5, caps: false }); });
    const by = P.z1 + 0.14; shores.push(boat(M, S, 'sail', -45.1, by + 0.8, HALF, 2.1, { lines: [{ c: [0.6, 0.42, 1.2], to: [-43.0, -0.06, P.z1 - 0.1], slack: 0.05 }, { c: [0.6, 0.42, -1.5], to: [-47.2, -0.06, P.z1 - 0.1], slack: 0.05 }] }), boat(M, S, 'row', -41.4, by + 0.6, HALF, 2.9, { amp: 0.03, c: TONE.coral, lines: [{ c: [0.45, 0.34, 1.0], to: [-40.6, -0.06, P.z1 - 0.1], slack: 0.03 }] })); }
  // ---- along the quay: ladders, mooring posts, the tug
  for (const x of [-49.4, 11.4, 49.2]) if (free(x, 0.4)) { own(x, 0.4, 0.5); ladder(N, x); }
  const posts = [], post = (x) => { if (!posts.includes(x) && free(x, 0.3)) { own(x, 0.3); posts.push(x); } return [x, TOP + 0.24, 16.62]; };
  { const x = -30.4, z = QUAY_Z + 1.42; shores.push(boat(M, S, 'tug', x, z, HALF, 0.3, { amp: 0.03, lines: [{ c: [0.7, 0.72, 1.7], to: post(x + 2.6), slack: 0.05 }, { c: [0.7, 0.66, -2.0], to: post(x - 2.4), slack: 0.05 }] })); }
  { const e = A.w / 2; shores.push(boat(M, S, 'sail', -e - 1.05, 21.9, 0, 0.8, { lines: [{ c: [0.7, 0.45, 1.0], to: [-e, 0.3, 23.2], slack: 0.03 }, { c: [0.7, 0.42, -1.5], to: [-e, 0.3, 20.6], slack: 0.03 }] }), boat(M, S, 'row', e + 0.82, 20.9, Math.PI, 3.6, { amp: 0.03, c: 0x3f8f8a, lines: [{ c: [0.45, 0.36, 1.0], to: [e, 0.3, 19.4], slack: 0.03 }] })); }
  { const e = B.x + B.w / 2; shores.push(boat(M, S, 'fishing', e + 1.32, 21.3, Math.PI, 5.1, { lines: [{ c: [-0.9, 0.6, 1.9], to: [e, 0.3, 19.4], slack: 0.04 }, { c: [-0.85, 0.56, -2.1], to: [e, 0.3, 23.3], slack: 0.04 }] }), boat(M, S, 'row', B.x - B.w / 2 - 0.86, 22.6, 0, 1.3, { amp: 0.03, lines: [{ c: [0.45, 0.36, 1.0], to: [B.x - B.w / 2, 0.3, 24.2], slack: 0.03 }] })); }
  for (const [x, z, a, p, o] of [[-17.5, 21.3, -0.12, 1.7, {}], [38.2, 21.2, 0.2, 3.3, {}], [9.2, 21.6, 0.1, 4.2, {}]]) { const bx = x + Math.sin(a) * 3.2, bz = z + Math.cos(a) * 3.2; buoy(M, shores, bx, bz, p + 1); shores.push(boat(M, S, 'sail', x, z, a, p, { amp: 0.04, ...o, lines: [{ c: [0, 0.5, 2.0], to: [bx, WATER_Y + 0.3, bz], slack: 0.02 }] })); }
  buoy(M, shores, -9.2, 25.2, 4.0, 0xe0604f, true); buoy(M, shores, 44.5, 25.0, 5.4, 0x4fae6a, true); buoy(M, shores, -36.6, 24.6, 0.5, 0x4fae6a, true);
  // ---- the bait stall and what the boats brought in (solid)
  own(25.9, 1.1, 1.0); stall(S, N, 25.9, 16.68); solidAt(25.9, 16.68, 1.8, 0.6);
  own(12.6, 0.75); crate(N, 12.28, TOP, 16.72, { s: 0.48, ry: 0.1 }); crate(N, 12.92, TOP, 16.72, { s: 0.46, ry: -0.12, c: 0xc08a58 }); crate(N, 12.58, TOP + 0.485, 16.72, { s: 0.4, ry: 0.35 }); castBox(S, 12.6, 16.72, 1.0, 0.5, 0.4, TOP); solidAt(12.6, 16.72, 1.3, 0.5);
  own(10.15, 0.7); fishBox(N, 9.86, TOP, 16.7, 0.05); fishBox(N, 9.84, TOP + 0.19, 16.7, -0.06, 0xf2813a); fishBox(N, 10.48, TOP, 16.7, -0.05, TONE.cream); castBox(S, 10.15, 16.7, 1.1, 0.24, 0.34, TOP); solidAt(10.15, 16.7, 1.3, 0.55);
  for (const [x, c] of [[-39.6, 0x6fa38c], [-59.6, 0x5f97a8]]) put(x, 0.55, () => { N.ball(0.44, 0.24, 0.3, [darker(c, 0.3), c], x, TOP + 0.05, 16.66, { detail: 1, bump: (a, b, d) => 0.12 * Math.sin(a * 6) * Math.cos(d * 7 + b * 4), cut: -0.2, fade: 0 }); for (let i = 0; i < 4; i++) N.ball(0.065, 0.065, 0.065, i % 2 ? 0xf2813a : TONE.cream, x - 0.24 + i * 0.16, TOP + 0.27 - Math.abs(i - 1.5) * 0.03, 16.7 + (i % 2) * 0.08, { detail: 0 }); });
  for (const x of [-42.6, -23.4, 21.2, 32.2]) put(x, 0.85, () => bench(t0(S, N), x, 16.45, Math.PI * 0));
  for (const x of [-24.6, 6.0, 38.0]) put(x, 0.35, () => lifeRing(S, N, x, 16.72));
  for (let x = -58; x < X1 - 0.5; x += 9.6) put(x, 0.55, () => lamp(t0(S, N), x, 15.82, Math.PI, { h: 3.5, out: 0.85 }));
  for (let x = X0 + 2.4; x < X1; x += 7.3) post(x);
  for (const x of posts) bollard(S, N, x, 16.62);
  rail(S, N, gaps);
  // ---- the ferry square: mooring posts along the water, two drains
  const near = (x, z) => TOWN.wrenches.some((w) => Math.hypot(w.x - x, w.z - z) < 1.6);
  for (let z = FP.minZ + 2.4; z < FP.maxZ - 0.5; z += 2.5) if (!near(FP.minX + 0.35, z)) bollard(S, N, FP.minX + 0.35, z, Y.lot); for (let x = FP.minX + 1.6; x < FP.maxX - 0.3; x += 2.5) if (!near(x, FP.maxZ - 0.35)) bollard(S, N, x, FP.maxZ - 0.35, Y.lot);
  for (const [x, z] of [[FP.minX + 1.4, 20.4], [58.0, FP.maxZ - 1.2]]) drain(N, x, z, Y.lot, 0, 0xcfc4ae);
  // ---- two islands before the open sea
  island(S, N, shores, -53.4, 25.4, 2.7, 1.7, 1); lighthouse(S, N, -53.7, 25.2, 0.12); bush(N, -52.0, 25.7, { s: 0.8, y: 0.0, flower: 0xfff6e6 }); tuft(N, -52.5, 24.6, { y: 0.1 });
  island(S, N, shores, 20.6, 26.2, 2.3, 1.3, 2); pine(N, 20.0, 26.0, { s: 0.95, y: 0.1 }); pine(N, 21.3, 26.3, { s: 0.7, y: 0.0 }); for (const [x, z, s] of [[20.0, 26.0, 0.95], [21.3, 26.3, 0.7]]) S.cyl(0.05, 0.5 * s, 1.7 * s, 0x2f6b50, x, 0.4 * s, z, { seg: 6, r: 0 });
  root.add(createWater(shores));
  return M;
}
const t0 = (S, N) => ({ S, N });
/** Fishmonger's counter: boxes of fish on ice, a striped cloth, the sign on two thin posts so that nobody behind it is hidden. */
function stall(S, N, x, z) {
  N.box(1.7, 0.74, 0.46, [darker(WOOD, 0.2), WOOD], x, TOP, z, { r: 0.02, open: 'y' }); N.box(1.82, 0.06, 0.58, lighter(WOOD, 0.2), x, TOP + 0.74, z, { r: 0.02 }); for (let i = 0; i < 6; i++) N.box(0.29, 0.26, 0.03, i % 2 ? TONE.cream : TONE.coral, x - 0.725 + i * 0.29, TOP + 0.5, z + 0.245, { r: 0, open: 'z' });
  fishBox(N, x - 0.5, TOP + 0.802, z, 0.06); fishBox(N, x + 0.18, TOP + 0.802, z, -0.05, TONE.cream); N.lathe([[0.1, 0], [0.13, 0.19, 0.01], [0.11, 0.19], [0.1, 0.14], [0, 0.14]], 0x5f97a8, x + 0.7, TOP + 0.802, z + 0.02, { seg: 9 });
  for (const s of [-1, 1]) S.cyl(0.02, 0.02, 0.62, TONE.woodDark, x + s * 0.72, TOP + 0.8, z - 0.2, { seg: 5, r: 0 });
  sheet.cell('bait', 300, 76, (g, w, h) => { g.fillStyle = css(TONE.cream); g.fillRect(0, 0, w, h); g.fillStyle = css(TONE.navy); g.font = `600 42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FRESH BAIT', w / 2, h / 2 + 3); });
  S.box(1.56, 0.38, 0.04, TONE.navy, x, TOP + 1.38, z - 0.2, { r: 0.03 }); N.face('bait', 1.48, 0.31, x, TOP + 1.57, z - 0.174, { bright: 1.1 }); N.face('bait', 1.48, 0.31, x, TOP + 1.57, z - 0.226, { ry: Math.PI, bright: 1.1 }); S.box(1.6, 0.7, 0.4, 0x5a4636, x, TOP, z, { r: 0, open: 'y' });
}
