// The land round the town: soft green hills, rock walls at both ends with the street tunnels in them, the quay wall and the ferry square's edge.
// The town lies in a cove: cliffs along x = +-TOWN.edge.tunnelX, a hill rising north of the back row, headlands running out into the sea.
import { TOWN } from '../../config.town.js';
import { mulberry32 } from '../voxel.js';
import { TONE, darker, lighter, mix } from './color.js';
import { Y, INK } from './streets.js';
import { tree, pine, bush, rock } from './plants.js';

const R = TOWN.roads, HALF = Math.PI / 2, PLAZA = TOWN.ferryPlaza;
export const CLIFF_X = TOWN.edge.tunnelX, WATER_Y = -0.4, QUAY_Z = TOWN.water[0].minZ;
const NORTH_Z = -50, BACK = CLIFF_X + 0.4, TUNNELS = [R.harbor.z, R.main.z];

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Large soft waves instead of noise: hills that look moulded. */
const wave = (x, z) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13 - 0.4) * 0.6 + Math.sin(x * 0.051 - z * 0.083 + 2.1) * 0.4;
/** Height of the rock wall: high over the tunnels, lower between them, falling towards the tips of the headlands. */
export function cliffTop(z) {
  const k = Math.max(...TUNNELS.map((c) => smooth(1 - (Math.abs(z - c) - 4.5) / 6))), south = z > QUAY_Z + 5 ? Math.max(0.3, 1 - (z - QUAY_Z - 5) / 26) : 1;
  return (4.3 + k * 2.7 + Math.sin(z * 0.37) * 0.35) * south;
}
/** Height of the land outside the town, null where there is none. */
export function landH(x, z) {
  let h = null;
  const d = Math.abs(x) - BACK, n = NORTH_Z - z;
  if (d >= -1e-6 && z <= 48) {
    const f = z > QUAY_Z ? Math.max(0, 1 - (z - QUAY_Z) / 30) : 1;
    h = cliffTop(Math.min(z, 46)) + (9 + 6 * f) * (1 - Math.exp(-d / 11)) * f + wave(x, z) * 1.7 * Math.min(1, d / 6);
    if (z > 36) h -= (z - 36) * 0.32;
  }
  if (n >= -1e-6) { const q = 14 * (1 - Math.exp(-n / 13)) + wave(x + 40, z) * 1.8 * Math.min(1, n / 7); h = h === null ? q : Math.max(h, q); }
  return h;
}

/** Smooth surface over a net of points: at(i, j) -> [x, y, z], color(i, j, p, n) -> 0xrrggbb. Faces the side (di x dj). Cut into blocks of `cut` rows. */
export function net(k, ni, nj, at, color, { cut = 12, flip = false } = {}) {
  const P = [], N = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let j = 0; j <= nj; j++) { P.push([]); for (let i = 0; i <= ni; i++) P[j].push(at(i, j)); }
  for (let j = 0; j <= nj; j++) { N.push([]); for (let i = 0; i <= ni; i++) {
    const a = sub(P[j][Math.min(ni, i + 1)], P[j][Math.max(0, i - 1)]), b = sub(P[Math.min(nj, j + 1)][i], P[Math.max(0, j - 1)][i]), s = flip ? -1 : 1;
    const n = [(a[1] * b[2] - a[2] * b[1]) * s, (a[2] * b[0] - a[0] * b[2]) * s, (a[0] * b[1] - a[1] * b[0]) * s], l = Math.hypot(...n) || 1; N[j].push(n.map((v) => v / l));
  } }
  for (let j0 = 0; j0 < nj; j0 += cut) for (let i0 = 0; i0 < ni; i0 += cut) {
    const j1 = Math.min(nj, j0 + cut), i1 = Math.min(ni, i0 + cut), c = P[(j0 + j1) >> 1][(i0 + i1) >> 1], rows = [];
    k.begin(c[0], c[1], c[2], null, 0xffffff, 1, 0);
    for (let j = j0; j <= j1; j++) { const row = []; for (let i = i0; i <= i1; i++) { const p = P[j][i], n = N[j][i]; k.paint(color(i, j, p, n)); row.push(k.vert(p[0] - c[0], p[1] - c[1], p[2] - c[2], ...n)); } rows.push(row); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) { const a = rows[j][i], b = rows[j][i + 1], d = rows[j + 1][i + 1], e = rows[j + 1][i]; if (flip) k.quad(a, e, d, b); else k.quad(a, b, d, e); }
  }
}
const GRASS = [0x86c47a, 0x6fb56e, 0x5aa56a], SAND = 0xe4d3a8, ROCKS = [0xb8aa97, 0xc9bca8, 0xa89a88];
const grass = (h, x, z) => { const v = wave(x * 2.1, z * 2.3) * 0.5 + 0.5; return mix(mix(GRASS[0], GRASS[1], v), GRASS[2], Math.min(0.75, Math.max(0, (h - 3) / 16))); };

function hills(N) {
  const lay = (x0, x1, z0, z1, s) => { const ni = Math.round((x1 - x0) / s), nj = Math.round((z1 - z0) / s); N.kind('lawn', () => net(N, ni, nj, (i, j) => { const x = x0 + ((x1 - x0) * i) / ni, z = z0 + ((z1 - z0) * j) / nj; return [x, landH(x, z) ?? 0, z]; }, (i, j, [x, h, z], n) => (h < 0.7 && z > QUAY_Z ? SAND : n[1] < 0.55 ? ROCKS[0] : grass(h, x, z)), { cut: 8, flip: true }), { k: 2 }); };
  lay(-BACK, BACK, -98, NORTH_Z, 3.4);
  for (const s of [-1, 1]) lay(s < 0 ? -124.4 : BACK, s < 0 ? -BACK : 124.4, -98, 48, 3.6);
}

// ------------------------------------------------------------------ rock walls and tunnels
const T = { half: 2.2, spring: 2.4, wall: 4.4, h: 7.1, deep: 1.1, tube: 34 };
/** Rock in broad rounded layers between z0 and z1 at side s, with a lip of grass hanging over the edge. */
function cliff(N, S, s, z0, z1, seed) {
  const nj = Math.max(2, Math.round((z1 - z0) / 1.1)), steps = [[0, 0], [0.02, 0.22], [0.16, 0.27], [0.2, 0.5], [0.38, 0.56], [0.42, 0.8], [0.5, 0.86], [0.46, 0.95], [0.62, 1.0], [1.05, 1.03], [1.7, 1.0]], ni = steps.length - 1;
  const bulge = (z, i) => 0.3 * Math.sin(z * 0.9 + i * 0.4 + seed) + 0.17 * Math.sin(z * 2.1 + i * 1.7 + seed * 2);
  const at = (i, j) => { const z = z0 + ((z1 - z0) * j) / nj, top = cliffTop(z) + 0.28, wet = z > QUAY_Z - 1, y0 = wet ? -1.1 : -0.1, [o, h] = steps[i], end = Math.min(1, Math.min(j, nj - j) / 1.5); return [s * (CLIFF_X - 0.72 + o + (i < 8 ? bulge(z, i >> 1) * 0.75 * end : 0)), y0 + (top - y0) * h, z]; };
  net(N, ni, nj, at, (i, j, p, n) => { if (i >= 8) return lighter(grass(p[1], p[0], p[2]), 0.08); if (i === 7) return darker(GRASS[1], 0.12); if (p[1] < WATER_Y + 0.35 && p[2] > QUAY_Z - 0.6) return 0x7d7a68; const c = ROCKS[(i >> 1) % 3]; return i % 2 ? darker(c, 0.05) : i ? lighter(c, 0.12) : darker(c, 0.25); }, { cut: 10, flip: s > 0 });
  for (let z = z0 + 0.5; z < z1 - 0.4; z += 3) S.box(1.0, cliffTop(z) - 0.4, 3.0, 0x8f8576, s * (CLIFF_X + 0.75), 0, z + 1.2 > z1 - 1.6 ? z1 - 1.6 : z + 1.2, { r: 0, open: 'y' });
}
/** Portal in dressed stone with a round arch, the dark tube behind it, two rows of warm lamps, and grass right up to its coping. */
function tunnel(S, N, s, c) {
  const arch = (hw, y0, n = 10) => { const p = [[hw, y0], [hw, T.spring]]; for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * hw, T.spring + Math.sin(a) * hw]); } p.push([-hw, T.spring], [-hw, y0]); return p; };
  const STONE = 0xddd2bf, x0 = CLIFF_X - 0.85;
  for (const k of [N]) k.at(s * x0, 0, c, -s * HALF, () => {
    k.kind('stone', () => { for (const q of [-1, 1]) k.box(T.wall - T.half - 0.4, T.h, 0.5, STONE, q * (T.wall + T.half + 0.4) / 2, 0, -0.3, { r: 0, open: 'yz' }); });
    // the arch: spandrel over the opening, a ring of voussoirs standing proud, a keystone
    const top = arch(T.half + 0.42, 0).slice(1, -1), sp = [[-T.half - 0.42, T.h], ...[...top].reverse(), [T.half + 0.42, T.h]]; k.kind('stone', () => k.extrude(sp, 0.25, STONE, 0, 0, -0.05, { bevel: 0 }));
    k.extrude([...arch(T.half + 0.46, 0), ...arch(T.half, 0).reverse()], 0.42, [darker(STONE, 0.12), lighter(STONE, 0.25)], 0, 0, -0.06, { bevel: 0.05 });
    k.box(0.44, 0.72, 0.2, lighter(STONE, 0.35), 0, T.spring + T.half - 0.06, 0.24, { r: 0.05 });
    k.box(T.wall * 2 + 0.3, 0.3, 1.5, lighter(STONE, 0.3), 0, T.h, -0.35, { r: 0.07, open: 'y' }); k.box(T.wall * 2 + 0.16, 0.45, 0.6, darker(STONE, 0.14), 0, -0.02, 0.0, { r: 0.05, open: 'yz' });
    // inside: a vault that gets darker, kerbs along both walls
    for (let q = 0; q < 6; q++) { const z0 = -0.3 - (q * T.tube) / 6, z1 = z0 - T.tube / 6, col = darker(0x7c756b, [0.3, 0.55, 0.72, 0.8, 0.84, 0.86][q]), A = arch(T.half, 0), row = (z) => A.map(([x, y]) => k.vert(x, y, z, -x / T.half, y > T.spring ? -0.6 : 0, 0)); k.begin(0, 0, 0, null, col, 1, 0); k.strip(row(z1), row(z0)); }
    for (let q = 0; q < 7; q++) for (const e of [-1, 1]) k.glow(() => k.box(0.07, 0.13, 0.5, q < 2 ? 0xffe0a0 : 0xe9b56a, e * (T.half - 0.05), T.spring + 0.2, -1.6 - q * 4.4, { r: 0, open: e > 0 ? 'X' : 'x' }));
    k.area(-T.half, T.half, -T.tube, -0.4, 0.016, 0x3a3e46, { step: 12 });
  });
  // a rounded shoulder of grass behind the coping closes the gap to the hill
  net(N, 4, 6, (i, j) => { const z = c - T.wall - 0.5 + ((T.wall * 2 + 1) * j) / 6, u = i / 4; return [s * (CLIFF_X - 0.5 + u * 1.7), T.h + 0.12 + Math.sin(u * 3) * 0.24 - u * (T.h + 0.12 - cliffTop(z)) * smooth(u), z]; }, (i, j, p) => lighter(grass(p[1], p[0], p[2]), 0.05), { flip: s > 0 });
  S.box(0.8, T.h, T.wall - T.half, 0x8f8576, s * (CLIFF_X - 0.3), 0, c + (T.wall + T.half) / 2, { r: 0, open: 'y' }); S.box(0.8, T.h, T.wall - T.half, 0x8f8576, s * (CLIFF_X - 0.3), 0, c - (T.wall + T.half) / 2, { r: 0, open: 'y' }); S.box(0.8, T.h - T.spring - T.half, T.half * 2, 0x8f8576, s * (CLIFF_X - 0.3), T.spring + T.half + 0.1, c, { r: 0 });
}
function plants(S, N) {
  const rnd = mulberry32(42), HILL = [0x63ab63, 0x74b765, 0x539c68], put = (x, z) => {
    const y = landH(x, z); if (y === null || y < 0.8) return; const r = rnd(), s = 0.85 + rnd() * 0.45;
    if (r < 0.4) pine(N, x, z, { s: s * 1.15, y: y - 0.12, far: true }); else if (r < 0.88) tree(N, x, z, { s, y: y - 0.12, far: true, c: HILL[(rnd() * 3) | 0] }); else rock(N, x, z, { s: s * 1.2, y: y - 0.05, detail: 0 });
  };
  // groves instead of an even carpet: dense where the slow waves are high. The first rows belong to the back row's gardens
  for (let z = -54; z > -76; z -= 3) for (let x = -62; x < 62; x += 3) { const px = x + (rnd() - 0.5) * 2.2, pz = z + (rnd() - 0.5) * 2.2; if (Math.sin(px * 0.23 + 1) + Math.cos(pz * 0.31 + px * 0.07) + rnd() * 0.9 > 0.75) put(px, pz); }
  for (const s of [-1, 1]) for (let z = -66; z < 34; z += 2.9) for (const d of [66.4, 69.4, 72.6]) if (Math.sin(z * 0.33 + d + s) + rnd() * 1.5 > 0.55) put(s * (d + rnd() * 1.4), z + (rnd() - 0.5) * 1.8);
  // foot of the rock: stones and shrubs on the strip between the last plot and the wall
  for (const s of [-1, 1]) for (let z = -36; z < QUAY_Z - 0.8; z += 1.9) {
    if (TUNNELS.some((c) => Math.abs(z - c) < 4.6)) continue;
    const x = s * (TOWN.bounds.maxX + 0.9 + rnd() * 1.0), q = rnd();
    if (q < 0.5) bush(N, x, z, { s: 0.75 + rnd() * 0.4, flower: rnd() > 0.7 ? 0xfff6e6 : null }); else if (q < 0.8) rock(N, x, z, { s: 0.6 + rnd() * 0.5 });
  }
}

// ------------------------------------------------------------------ quay and ferry square
/** Wall of dressed stone from the water to a rounded coping. axis 'x' faces +z, 'z' faces -x (the west side of the square). */
function quayWall(S, N, x0, z0, x1, z1) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 14), COPE = 0xe9e1d1;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, p = [[x0 + (x1 - x0) * a, z0 + (z1 - z0) * a], [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]], c = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], q = p.map(([x, z]) => [x - c[0], z - c[1]]);
    N.kind('stone', () => N.curtain(q, [-1.5, WATER_Y - 0.02, WATER_Y + 0.12, WATER_Y + 0.2, -0.08], 0xc4b8a4, c[0], 0, c[1], { tone: (x, z, y) => (y < WATER_Y + 0.14 ? 0.52 : y < WATER_Y + 0.21 ? 0.86 : 1) }), { k: 0.8 });
    N.mould(q, [[0, -0.1], [0.07, -0.08, 0.02], [0.07, 0.06, 0.035], [-0.36, 0.06, 0.012], [-0.37, 0.028]], COPE, c[0], 0, c[1], { fade: 0.18, step: 7 });
  }
}
function quay(S, N) {
  const pX = PLAZA.minX - 0.35, pZ = PLAZA.maxZ + 0.35, east = CLIFF_X - 0.4, west = -CLIFF_X + 0.4;
  quayWall(S, N, west, QUAY_Z, pX, QUAY_Z); quayWall(S, N, pX, QUAY_Z - 0.4, pX, pZ); quayWall(S, N, pX, pZ, east, pZ);
  N.area(pX + 0.3, PLAZA.minX, 15.6, pZ - 0.3, Y.lot, 0xe6dcc6, { kind: 'paving' }); N.area(PLAZA.minX, east, PLAZA.maxZ, pZ - 0.3, Y.lot, 0xe6dcc6, { kind: 'paving' });
  N.area(PLAZA.maxX, east, PLAZA.minZ + 1.2, PLAZA.maxZ, Y.lot, 0xe6dcc6, { kind: 'paving' });
}

export function buildTerrain({ S, N }) {
  hills(N);
  for (const s of [-1, 1]) {
    for (const c of TUNNELS) tunnel(S, N, s, c);
    let z = -56; for (const c of [...TUNNELS].sort((a, b) => a - b)) { cliff(N, S, s, z, c - T.wall + 0.15, z); z = c + T.wall - 0.15; } cliff(N, S, s, z, 47, z);
  }
  quay(S, N); plants(S, N);
}
