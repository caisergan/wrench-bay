// Roads, kerbs, pavements, crossings, markings, the lanes behind the houses and the ground of every plot. Everything is flat and walked on; the
// numbers come from config.town.js. Kinds of place read by their ground: asphalt = traffic, slabs = people, stone setts = where vehicles
// cross the pavement and the lanes behind the houses, concrete = yards.
import { LAYOUT as L } from '../../config.js';
import { TOWN, PROPERTIES, SERVICES, LOUNGE } from '../../config.town.js';
import { TONE, darker, lighter, mix } from './color.js';
import { drift } from './shade.js';
import { wayPoints } from './town-kit.js';

const R = TOWN.roads, SW = TOWN.sidewalkWidth, A = TOWN.alleys, HB = TOWN.homeBlock;
/** Heights of the flat layers, at least 4 mm apart. */
export const Y = { ground: -0.04, base: 0.0, road: 0.004, lot: 0.006, mark: 0.012, walk: 0.03, kerb: 0.05, low: 0.011 };
/** Pavements and markings stop at the tunnel portals. */
export const EDGE = TOWN.edge.tunnelX - 0.5;
export const INK = { asphalt: 0x656a76, slab: 0xdcd5c8, kerb: 0xefe9dd, setts: 0xbab2a6, yard: 0xd8d1c4, paint: 0xece7da, blue: 0x3f7fb8, bus: 0xf2cf78, lawn: 0x7dbb72 };

/** The lines of the street plan every part of the town shares. */
export function streetGeo() {
  const h = R.harbor, m = R.main, w = R.west, e = R.east;
  return {
    hz0: h.z - h.halfWidth, hz1: h.z + h.halfWidth,               // 11.7 .. 15.5
    mz0: m.z - m.halfWidth, mz1: m.z + m.halfWidth,               // -23.9 .. -20.1
    wx0: w.x - w.halfWidth, wx1: w.x + w.halfWidth,               // -49.9 .. -46.1
    ex0: e.x - e.halfWidth, ex1: e.x + e.halfWidth,               // 46.1 .. 49.9
    quayZ: TOWN.water[0].minZ,                                     // 17.0: quay edge / water starts
    hbN: HB.maxZ,                                                  // 11.0: north pavement of Harbor St starts
  };
}
const G = streetGeo(), eX = L.carEntry[1].x, xX = L.carExit[0].x;
const bay = (id) => TOWN.parking.find((p) => p.id === id);
/** Where vehicles cross a pavement: ranges along it. */
export const CUTS = {
  harbor: [[-55.8, -51.6], [-43.5, -40.9], [-19.9, eX + 1.0], [xX - 1.0, xX + 1.0], [17.4, 21.6], [A.east.minX, 30.6], [42.4, 44.6], [52.0, 55.5], [57.6, 59.8]],
  mainS: [[A.west.minX, A.west.maxX], [A.east.minX, A.east.maxX]],
  mainN: [...['junkyard', 'depot', 'diner', 'academy', 'showroom'].map((id) => [bay(id).x - 1.9, bay(id).x + 1.9]), [-37, -33], [31, 37]],
  gas: [[-3.4, 0.5]],
};
/** Crossings: ranges along each road (the same as DRIVE.zebras). */
export const ZEBRAS = { harbor: [[-31.5, -28.9], [2.2, 4.8], [34.0, 36.6]], main: [[A.west.minX + 0.2, A.west.maxX - 0.2], [A.east.minX + 0.2, A.east.maxX - 0.2]], avenue: [[8.6, 10.6], [-17.6, -15.6]] };

const RAMP = 0.5, soft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
/** 0 = full kerb, 1 = dropped, along one coordinate. */
const dropAt = (list) => (v) => { let k = 0; for (const [a, b] of list) k = Math.max(k, soft((v - a + RAMP) / RAMP) * soft((b + RAMP - v) / RAMP)); return k; };
const breaks = (list) => list.flatMap(([a, b]) => [a - RAMP, a, b, b + RAMP]);

/** Kerb stones along a way [[x, z, radius?], ...] with the road on its right: rounded, lowered inside the boxes `low` [[x0, x1, z0, z1], ...]. */
function kerb(N, way, low = [], closed = false) {
  const pts = wayPoints(way, { n: 6, closed }), all = closed ? [...pts, pts[0]] : pts, out = [];
  const drop = (x, z) => { let k = 0; for (const [a, b, c, d] of low) k = Math.max(k, Math.min(soft((x - a + RAMP) / RAMP), soft((b + RAMP - x) / RAMP), soft((z - c + RAMP) / RAMP), soft((d + RAMP - z) / RAMP))); return k; };
  for (let i = 0; i < all.length - 1; i++) {
    const p = all[i], q = all[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), ts = new Set([0, 1]);
    for (const [a, b, c, d] of low) for (const [v, from, step] of [[a - RAMP, p.x, dx], [a, p.x, dx], [b, p.x, dx], [b + RAMP, p.x, dx], [c - RAMP, p.z, dz], [c, p.z, dz], [d, p.z, dz], [d + RAMP, p.z, dz]]) if (Math.abs(step) > 1e-6) { const t = (v - from) / step; if (t > 1e-4 && t < 1 - 1e-4) ts.add(t); }
    for (let t = 7.5 / l; t < 1; t += 7.5 / l) ts.add(t);
    for (const t of [...ts].sort((a, b) => a - b)) if (t < 1 || i === all.length - 2) { const k = t; out.push({ x: p.x + dx * t, z: p.z + dz * t, nx: k < 0.5 ? p.nx : q.nx, nz: k < 0.5 ? p.nz : q.nz }); }
  }
  // pieces of at most 12 m, so that each lies in one square
  for (let i = 0, e; i < out.length - 1; i = e) {
    for (e = i + 1; e < out.length - 1 && e - i < 12 && Math.hypot(out[e + 1].x - out[i].x, out[e + 1].z - out[i].z) < 12;) e++;
    const run = out.slice(i, e + 1), c = run[run.length >> 1];
    N.begin(c.x, 0, c.z, null, INK.kerb, 1, 0);
    let prev = null;
    for (const p of run) {
      const k = drop(p.x, p.z), h = Y.kerb + (Y.low + 0.006 - Y.kerb) * k, back = Y.walk + (Y.low - Y.walk) * k * 0.86, X = p.x - c.x, Z = p.z - c.z;
      const v = (o, y, ny, tone) => N.toned(tone, X + p.nx * o, y, Z + p.nz * o, p.nx * Math.sqrt(1 - ny * ny), ny, p.nz * Math.sqrt(1 - ny * ny));
      const row = [v(0.004, 0, 0.2, 0.62), v(0.004, h - 0.022, 0.35, 0.9), v(-0.03, h, 1, 1.02), v(-0.15, h, 1, 1), v(-0.162, back, 0.8, 0.66)];
      if (prev) N.strip(row, prev);
      prev = row;
    }
  }
}
/** Pavement between a kerb and the houses, along x or z. at = kerb line, deep = signed width towards the houses. */
function pavement(N, axis, at, deep, from, to, { cuts = [], cross = [] } = {}) {
  const drop = dropAt([...cuts, ...cross]), k0 = at + Math.sign(deep) * 0.155, back = at + deep, lo = Math.min(k0, back), hi = Math.max(k0, back);
  const H = (u, v) => Y.walk + (Y.low - Y.walk) * drop(u) * soft(1 - Math.abs(v - k0) / Math.abs(back - k0)), tone = (u, v) => 1 - 0.07 * soft(1 - Math.abs(v - back) / 0.5);
  const lay = (a, b, c, d, y, col, kind, o = {}) => (axis === 'x' ? N.area(a, b, c, d, (x, z) => H(x, z) + y, col, { kind, step: 5, tone: (x, z) => tone(x, z), xs: o.brk, ox: 0, oz: back }) : N.area(c, d, a, b, (x, z) => H(z, x) + y, col, { kind, step: 5, tone: (x, z) => tone(z, x), zs: o.brk, ox: back, oz: 0 }));
  const ends = [from, to, ...cuts.flat()].filter((v) => v >= from && v <= to).sort((a, b) => a - b), brk = breaks([...cuts, ...cross]);
  for (let i = 0; i < ends.length - 1; i++) {
    const a = ends[i], b = ends[i + 1]; if (b - a < 1e-6) continue;
    const isCut = cuts.some(([u, v]) => a >= u - 1e-6 && b <= v + 1e-6), inner = brk.filter((v) => v > a + 1e-6 && v < b - 1e-6);
    lay(a, b, lo, hi, 0, isCut ? INK.setts : INK.slab, isCut ? 'setts' : 'slabs', { brk: inner });
  }
  // knobbly slabs at the crossings: warm and quiet
  const deepT = Math.min(0.6, hi - lo - 0.02), t0 = deep > 0 ? k0 : k0 - deepT;
  for (const [a, b] of cross) lay(a, b, t0, t0 + deepT, 0.005, 0xe2c790, 'tactile');
}
/** The rounded corner of a block: kerb lines meet at x, z; sx, sz point into the block. */
const ROUND = 1.1;
function corner(N, x, z, sx, sz) {
  N.area(Math.min(x, x + sx * SW), Math.max(x, x + sx * SW), Math.min(z, z + sz * SW), Math.max(z, z + sz * SW), Y.road, INK.asphalt, { kind: 'asphalt', tone: () => 0.93 });
  const o = 0.155, p = [[o, SW], [o, o, ROUND - o], [SW, o], [SW, SW]].map(([a, b, r]) => [sx * (a - SW / 2), sz * (b - SW / 2), r]);
  if (sx * sz > 0) p.reverse();
  N.kind('slabs', () => N.flat(p, INK.slab, x + sx * SW / 2, Y.walk, z + sz * SW / 2, { n: 6 }), { ox: x + sx * SW, oz: z + sz * SW });
}

// ------------------------------------------------------------------ paint
/** Arrow on the road, tip towards ry (0 = up the screen); turn 'l' = left only, 'sl' = straight and left. */
function arrow(N, x, z, ry, turn = null, c = INK.paint, y = Y.mark, s = 1) {
  N.at(x, y, z, ry, () => {
    const tri = (px, pz, a) => N.at(px, 0, pz, a, () => N.flat([[-0.27, 0.2], [0.27, 0.2], [0, -0.34]], c, 0, 0, 0, { r: 0.03, n: 2 })), w = 0.13;
    const bar = (pts, dy = 0) => N.line(pts, w, c, dy, { n: 5 });
    if (turn !== 'l') { bar([[0, 0.95], [0, -0.5]]); tri(0, -0.62, 0); }
    if (turn === 'l') { bar([[0, 0.95], [0, -0.2, 0.34], [-0.42, -0.2]]); tri(-0.52, -0.2, Math.PI / 2); }
    if (turn === 'sl') { bar([[0, 0.62], [0, 0.12, 0.26], [-0.36, 0.12]], 0.0015); tri(-0.44, 0.12, Math.PI / 2); }
  }, s);
}
const HEAD = { '+x': -Math.PI / 2, '-x': Math.PI / 2, '+z': Math.PI, '-z': 0 };
/** Crossing: bars along the traffic, evenly from kerb to kerb. */
function zebra(N, axis, a, b, c0, c1) {
  const n = 5, w = 0.42, q = (c1 - c0 - 0.24) / n;
  for (let i = 0; i < n; i++) { const m = c0 + 0.12 + (i + 0.5) * q; if (axis === 'x') N.area(a, b, m - w / 2, m + w / 2, Y.mark, INK.paint); else N.area(m - w / 2, m + w / 2, a, b, Y.mark, INK.paint); }
}
/** Row of small triangles where a road has to give way; they point at the driver. dir = where the driver comes from (+1 south, -1 north). */
function giveWay(N, x0, x1, z, dir) {
  const n = 7, q = (x1 - x0 - 0.3) / n;
  for (let i = 0; i < n; i++) { const x = x0 + 0.15 + (i + 0.5) * q; N.at(x, Y.mark, z, dir > 0 ? Math.PI : 0, () => N.flat([[-0.17, 0.15], [0.17, 0.15], [0, -0.2]], INK.paint, 0, 0, 0, { r: 0.02, n: 1 })); }
}
/** Parking bay for the player's vehicles: a thin blue frame and a P on a blue tile. Long side along the heading. */
export function bayMark(N, x, z, yaw, y, len = 3.6, wid = 2.0) {
  const al = Math.abs(Math.sin(yaw)) > 0.5, hx = (al ? len : wid) / 2, hz = (al ? wid : len) / 2;
  N.frame(x - hx + 0.05, x + hx - 0.05, z - hz + 0.05, z + hz - 0.05, 0.24, 0.075, INK.blue, y);
  N.patch(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.13, INK.blue, y);
  N.letters('P', x + 0.02, z, 0.5, 0xffffff, y + 0.005, { w: 0.17 });
}
export function manhole(N, x, z, y = Y.road, r = 0.34, c = INK.asphalt) {
  N.lathe([[r + 0.05, 0], [r + 0.05, 0.005]], darker(c, 0.22), x, y, z, { seg: 18, fade: 0 }); disc(N, x, z, r + 0.05, y + 0.005, darker(c, 0.3)); disc(N, x, z, r, y + 0.0095, darker(c, 0.06)); disc(N, x, z, r * 0.62, y + 0.0135, darker(c, 0.2)); disc(N, x, z, r * 0.52, y + 0.0175, darker(c, 0.06));
}
export const disc = (N, x, z, r, y, c, n = 18, sq = 1) => N.flat(Array.from({ length: n }, (_, i) => { const a = (-i / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * sq]; }), c, x, y, z);
export function drain(N, x, z, y = Y.road, ry = 0, c = INK.asphalt) {
  N.at(x, y, z, ry, () => { N.patch(-0.29, 0.29, -0.17, 0.17, 0.04, darker(c, 0.34), 0.005); for (let i = -2; i <= 2; i++) N.area(i * 0.1 - 0.022, i * 0.1 + 0.022, -0.12, 0.12, 0.0095, darker(c, 0.75)); });
}
/** Low stone edging round a piece of ground. */
export function rim(N, b, sides = 'nsew', c = 0xcfc8ba, { w = 0.12, h = 0.024, y = Y.lot } = {}) {
  const s = (x0, x1, z0, z1) => { const l = Math.max(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l / 12)); for (let i = 0; i < n; i++) { const a = (v0, v1) => [v0 + ((v1 - v0) * i) / n, v0 + ((v1 - v0) * (i + 1)) / n]; const [p, q] = x1 - x0 > z1 - z0 ? a(x0, x1) : [x0, x1], [t, u] = x1 - x0 > z1 - z0 ? [z0, z1] : a(z0, z1); N.box(q - p, h, u - t, c, (p + q) / 2, y, (t + u) / 2, { r: 0.012, open: x1 - x0 > z1 - z0 ? 'yxX' : 'yzZ', fade: 0.3 }); } };
  if (sides.includes('n')) s(b.minX, b.maxX, b.minZ, b.minZ + w);
  if (sides.includes('s')) s(b.minX, b.maxX, b.maxZ - w, b.maxZ);
  if (sides.includes('w')) s(b.minX, b.minX + w, b.minZ + w, b.maxZ - w);
  if (sides.includes('e')) s(b.maxX - w, b.maxX, b.minZ + w, b.maxZ - w);
}

// ------------------------------------------------------------------ the build
export function buildStreets(N) {
  const { hz0, hz1, mz0, mz1, wx0, wx1, ex0, ex1, quayZ, hbN } = G, P = PROPERTIES, tint = drift({ k: 0.035, size: 9, seed: 2 });
  N.shaded(tint, () => {
    grounds(N, quayZ);
    // ---- roads: a little darker along the kerbs, where the dust lies
    const across = (c0, c1) => (v) => { const d = Math.min(v - c0, c1 - v); return 0.86 + 0.14 * Math.min(1, d / 0.55); };
    const road = (axis, c0, c1, a, b) => { const t = across(c0, c1), z = [c0, c0 + 0.55, c1 - 0.55, c1]; if (axis === 'x') N.area(a, b, c0, c1, Y.road, INK.asphalt, { kind: 'asphalt', step: 7, zs: z, tone: (x, q) => t(q) }); else N.area(c0, c1, a, b, Y.road, INK.asphalt, { kind: 'asphalt', step: 7, xs: z, tone: (q) => t(q) }); };
    road('x', hz0, hz1, -110, 110); road('x', mz0, mz1, -110, 110); road('z', wx0, wx1, mz1, hz0); road('z', ex0, ex1, mz1, hz0);
    pavements(N);
  });
  marks(N);
  // ---- iron in the road: few, in the wheel-free middle of a lane or right at the kerb
  for (const [x, z] of [[-37, R.harbor.lanes[0]], [-9.8, R.harbor.lanes[1]], [25.4, R.harbor.lanes[0]], [-27.5, R.main.lanes[1]], [12.6, R.main.lanes[0]], [38.6, R.main.lanes[1]], [R.west.lanes[1], -6.5], [R.east.lanes[1], -1.5]]) manhole(N, x, z);
  for (const x of [-56, -36, -13.5, 11, 24, 44, 58]) drain(N, x, hz1 - 0.24);
  for (const x of [-52, -23, -4, 14.5, 30, 52]) drain(N, x, mz0 + 0.24);
  for (const x of [wx0 + 0.24, ex1 - 0.24]) for (const z of [-11, 4.5]) drain(N, x, z, Y.road, Math.PI / 2);
}

function pavements(N) {
  const { hz0, hz1, mz0, mz1, wx0, wx1, ex0, ex1, hbN } = G, F = PROPERTIES.ferry.plot, z = ZEBRAS, along = (list, a, b) => list.filter(([u, v]) => v > a && u < b);
  const ex = (list) => list.map(([a, b]) => [a + 0.05, b - 0.05]);
  // home block: a closed ring of kerb, slabs behind it
  const lowX = (list, c) => list.map(([a, b]) => [a, b, c - 0.6, c + 0.6]), lowZ = (list, c) => list.map(([a, b]) => [c - 0.6, c + 0.6, a, b]);
  const aveZ = ex(z.avenue), mainS = CUTS.mainS;
  kerb(N, [[wx1, hz0, ROUND], [ex0, hz0, ROUND], [ex0, mz1, ROUND], [wx1, mz1, ROUND]], [...lowX(CUTS.harbor, hz0), ...lowX(ex(z.harbor), hz0), ...lowX(mainS, mz1), ...lowZ(aveZ, wx1), ...lowZ(aveZ, ex0)], true);
  for (const [x, s] of [[wx1, 1], [ex0, -1]]) { corner(N, x, hz0, s, -1); corner(N, x, mz1, s, 1); pavement(N, 'z', x, s * SW, mz1 + SW, hz0 - SW, { cross: aveZ }); }
  pavement(N, 'x', hz0, hbN - hz0, wx1 + SW, ex0 - SW, { cuts: along(CUTS.harbor, wx1, ex0), cross: ex(z.harbor) });
  pavement(N, 'x', mz1, SW, wx1 + SW, ex0 - SW, { cuts: mainS });
  // the blocks west and east of the avenues
  for (const [x, s, far] of [[wx0, -1, -EDGE], [ex1, 1, EDGE]]) {
    const way = [[far, hz0], [x, hz0, ROUND], [x, mz1, ROUND], [far, mz1]], gas = s < 0 ? CUTS.gas : [];
    kerb(N, s < 0 ? way : way.reverse(), [...lowX(CUTS.harbor, hz0), ...lowZ([...aveZ, ...gas], x)]);
    corner(N, x, hz0, s, -1); corner(N, x, mz1, s, 1);
    pavement(N, 'z', x, s * SW, mz1 + SW, hz0 - SW, { cross: aveZ, cuts: gas });
    const [a, b] = s < 0 ? [far, x - SW] : [x + SW, far];
    pavement(N, 'x', hz0, hbN - hz0, a, b, { cuts: along(CUTS.harbor, a, b) }); pavement(N, 'x', mz1, SW, a, b);
  }
  // north side of Main St, quay side of Harbor St (the ferry square has its own paving behind a low kerb)
  kerb(N, [[EDGE, mz0], [-EDGE, mz0]].reverse(), [...lowX(CUTS.mainN, mz0), ...lowX(ex(z.main), mz0)]);
  pavement(N, 'x', mz0, -SW, -EDGE, EDGE, { cuts: CUTS.mainN, cross: ex(z.main) });
  kerb(N, [[EDGE, hz1], [-EDGE, hz1]], [...lowX(ex(z.harbor), hz1), [F.minX + 1.2, F.maxX - 1.2, hz1 - 0.6, hz1 + 0.6]]);
  pavement(N, 'x', hz1, SW, -EDGE, F.minX, { cross: ex(z.harbor) }); pavement(N, 'x', hz1, SW, F.maxX, EDGE);
}

function marks(N) {
  const { hz0, hz1, mz0, mz1, wx0, wx1, ex0, ex1 } = G, c = INK.paint, y = Y.mark, Z = ZEBRAS;
  const free = (a, b, gaps) => { const out = []; let s = a; for (const [u, v] of [...gaps].sort((p, q) => p[0] - q[0])) { if (u > s) out.push([s, u]); s = Math.max(s, v); } if (b > s) out.push([s, b]); return out; };
  const pad = (list, d) => list.map(([a, b]) => [a - d, b + d]);
  // ---- lane lines, broken at the junctions and before the crossings
  const jw = [wx0 - 1.2, wx1 + 1.2], je = [ex0 - 1.2, ex1 + 1.2], lane = { dash: [1.5, 2.4] }, bus = (road) => TOWN.busStops.filter((b) => b.road === road).map((b) => [b.x - 2.9, b.x + 2.9]);
  for (const [a, b] of free(-EDGE, EDGE, [jw, je, ...pad(Z.harbor, 1.35), ...bus('harbor')])) if (b - a > 2) N.line([[a, R.harbor.z], [b, R.harbor.z]], 0.11, c, y, lane);
  for (const [a, b] of free(-EDGE, EDGE, [jw, je, ...pad(Z.main, 1.35), ...bus('main')])) if (b - a > 2) N.line([[a, R.main.z], [b, R.main.z]], 0.11, c, y, lane);
  for (const x of [R.west.x, R.east.x]) for (const [a, b] of free(mz1 + 1, hz0 - 1, pad(Z.avenue, 1.35))) if (b - a > 2) N.line([[x, a], [x, b]], 0.11, c, y, lane);
  // ---- crossings, each with a stop line on the side the cars come from (Harbor St east, East Ave north, Main St west, West Ave south)
  const stop = (x0, x1, z0, z1) => N.area(x0, x1, z0, z1, y, c);
  for (const [a, b] of Z.harbor) { zebra(N, 'x', a, b, hz0, hz1); stop(a - 0.95, a - 0.7, hz0 + 0.22, hz1 - 0.22); }
  for (const [a, b] of Z.main) { zebra(N, 'x', a, b, mz0, mz1); stop(b + 0.7, b + 0.95, mz0 + 0.22, mz1 - 0.22); }
  for (const [a, b] of Z.avenue) { zebra(N, 'z', a, b, wx0, wx1); zebra(N, 'z', a, b, ex0, ex1); stop(wx0 + 0.22, wx1 - 0.22, a - 0.95, a - 0.7); stop(ex0 + 0.22, ex1 - 0.22, b + 0.7, b + 0.95); }
  // the avenues give way where they meet the streets
  giveWay(N, wx0, wx1, hz0 - 0.42, -1); giveWay(N, ex0, ex1, mz1 + 0.42, 1);
  // ---- lane arrows: which way the street runs, and before a junction where each lane may go
  const [h0, h1] = R.harbor.lanes, [m0, m1] = R.main.lanes, two = (x, lanes, d) => { for (const z of lanes) arrow(N, x, z, HEAD[d], null); };
  two(-40.5, [h0, h1], '+x'); two(21.5, [h0, h1], '+x'); two(56.5, [h0, h1], '+x'); two(-59.5, [h0, h1], '+x');
  two(40.5, [m0, m1], '-x'); two(-3, [m0, m1], '-x'); two(-56.5, [m0, m1], '-x'); two(59.5, [m0, m1], '-x');
  arrow(N, 42.6, h0, HEAD['+x'], 'sl'); arrow(N, 42.6, h1, HEAD['+x']); arrow(N, -42.6, m0, HEAD['-x'], 'sl'); arrow(N, -42.6, m1, HEAD['-x']);
  for (const x of R.west.lanes) { arrow(N, x, -11.5, HEAD['+z']); arrow(N, x, 5.2, HEAD['+z'], 'l'); }
  for (const x of R.east.lanes) { arrow(N, x, 5.0, HEAD['-z']); arrow(N, x, -11.6, HEAD['-z'], 'l'); }
  // ---- bus stops: a broken box in the kerb lane where the bus stops
  for (const b of TOWN.busStops) {
    const s = b.road === 'harbor' ? 1 : -1, x0 = b.x - 2.6, x1 = b.x + 2.6, B = INK.bus, mid = R[b.road].z, near = b.lane + s * 0.72;
    N.line([[x0, mid], [x1, mid]], 0.09, B, y, { dash: [0.7, 0.4] }); for (const x of [x0, x1]) N.line([[x, mid + s * 0.4], [x, near]], 0.09, B, y, { dash: [0.4, 0.3] });
    N.letters('BUS', b.x, b.lane, 0.62, B, y, { w: 0.15 });
  }
  // ---- the lounge crossing over the garage's exit lane (bars along the lane)
  { const q = LOUNGE.crossing, n = 4, u = (q.maxZ - q.minZ) / n; for (let i = 0; i < n; i++) N.patch(q.minX, q.maxX, q.minZ + (i + 0.18) * u, q.minZ + (i + 0.82) * u, 0.03, c, 0.021); }
  // ---- bays for the player's vehicles
  for (const p of TOWN.parking) bayMark(N, p.x, p.z, p.yaw, p.id === 'home' ? 0.022 : Y.mark + 0.004);
}

/** Lanes behind the houses, yards and the ground of every plot (a finished building brings its own floor). */
function grounds(N) {
  const P = PROPERTIES, pp = P.paint.plot, vp = P.vip.plot, wp = P.wash.plot, gd = TOWN.garden, B = A.back;
  const lot = (kind, c, b, z0 = b.minZ, z1 = b.maxZ, y = Y.lot) => N.area(b.minX, b.maxX, z0, z1, y, c, { kind, step: 4 });
  // grass under whatever nothing else covers: beside the outer pavements, round the houses, up to the cliffs and the garden wall
  for (const [a, b, c, d] of [[-EDGE - 2, -51.1, G.mz1 + SW, HB.maxZ], [51.1, EDGE + 2, G.mz1 + SW, HB.maxZ], [-EDGE - 2, EDGE + 2, -38, G.mz0 - SW]]) N.area(a, b, c, d, -0.02, INK.lawn, { kind: 'lawn', step: 7 });
  // home block: old concrete under everything
  N.area(HB.minX, HB.maxX, B.maxZ, HB.maxZ, -0.014, INK.yard, { kind: 'concrete', step: 8 });
  // service lanes: stone setts with a channel in the middle, stone edges
  const shy = (c0, c1) => (v) => 0.9 + 0.1 * Math.min(1, Math.min(v - c0, c1 - v) / 0.7);
  { const t = shy(B.minZ, B.maxZ); N.area(B.minX, B.maxX, B.minZ, B.maxZ, Y.road, INK.setts, { kind: 'setts', step: 6, zs: [B.minZ + 0.7, B.maxZ - 0.7], tone: (x, z) => t(z) }); }
  for (const al of [A.west, A.east]) { const t = shy(al.minX, al.maxX); N.area(al.minX, al.maxX, B.maxZ, HB.maxZ, Y.road, INK.setts, { kind: 'setts', step: 6, xs: [al.minX + 0.7, al.maxX - 0.7], tone: (x) => t(x) }); }
  // tow yard between the west alley and the forecourt
  N.area(A.west.maxX, L.forecourt.minX, TOWN.towApron.minZ, HB.maxZ, Y.road, INK.yard, { kind: 'concrete', step: 4, ox: A.west.maxX, oz: HB.maxZ });
  const mid = (B.minZ + B.maxZ) / 2 + 0.2, dark = darker(INK.setts, 0.2);
  for (let x = B.minX; x < B.maxX - 0.1; x += 14.97) N.area(x, x + 14.97, mid - 0.15, mid + 0.15, Y.road + 0.005, dark, { step: 30 });
  for (const x of [-31, -8, 9, 32]) drain(N, x, mid, Y.road + 0.005, 0, INK.setts);
  for (const al of [A.west, A.east]) { const m = (al.minX + al.maxX) / 2; N.area(m - 0.15, m + 0.15, B.maxZ, al.maxZ, Y.road + 0.005, dark, { step: 30 }); drain(N, m, -7, Y.road + 0.005, Math.PI / 2, INK.setts); drain(N, m, 7.6, Y.road + 0.005, Math.PI / 2, INK.setts); }
  // ---- plots
  lot('concrete', INK.yard, P.tow.plot); lot('gravel', 0xd2c5a8, P.lounge.plot);
  lot('gravel', 0xd2c5a8, pp, pp.minZ, 1.2); lot('concrete', INK.yard, pp, 1.2, pp.maxZ);
  lot('lawn', INK.lawn, vp, vp.minZ, vp.maxZ);
  N.area(L.forecourt.maxX, wp.minX, P.lounge.plot.maxZ, wp.maxZ, Y.lot, INK.yard, { kind: 'concrete' });
  N.area(L.forecourt.maxX, gd.minX, wp.maxZ, HB.maxZ, Y.lot, INK.yard, { kind: 'concrete' });
  lot('asphalt', lighter(INK.asphalt, 0.18), wp);
  for (const b of [P.gas.plot, P.quickfit.plot]) lot('concrete', INK.yard, b);
  lot('paving', 0xe6dcc6, P.ferry.plot);
  lot('gravel', 0xc9bda3, P.junkyard.plot); lot('gravel', 0xd2c5a8, P.diner.plot); lot('lawn', INK.lawn, P.showroom.plot);
  for (const b of [SERVICES.depot.plot, SERVICES.academy.plot]) lot('concrete', INK.yard, b);
  N.area(gd.minX, gd.maxX, wp.maxZ, gd.maxZ, Y.lot, INK.lawn, { kind: 'lawn' });
  N.area(HB.minX, pp.minX, B.maxZ, HB.maxZ, Y.lot, INK.lawn, { kind: 'lawn' });                          // verge along West Ave
  { const p = bay('garden'); N.area(p.x - 2.0, p.x + 2.0, p.z - 1.1, HB.maxZ, Y.lot + 0.005, INK.yard, { kind: 'concrete', ox: p.x, oz: HB.maxZ }); }
  for (const f of TOWN.fillers.filter((q) => q.maxZ < G.mz0)) N.area(f.minX, f.maxX, f.maxZ - 2.2, f.maxZ, Y.lot, 0xe6dcc6, { kind: 'paving', oz: f.maxZ });
  for (const b of [P.lounge.plot, P.junkyard.plot, P.diner.plot, P.showroom.plot, vp, P.gas.plot, P.quickfit.plot, SERVICES.depot.plot, SERVICES.academy.plot, { ...pp, maxZ: 1.2 }]) rim(N, b);
  rim(N, { minX: gd.minX, maxX: gd.maxX, minZ: wp.maxZ, maxZ: gd.maxZ }); rim(N, { minX: HB.minX, maxX: pp.minX, minZ: B.maxZ, maxZ: HB.maxZ }, 'ne');
}
