// The body of the garage cat: one skinned mesh, three coats. It faces +z, its own left is +x, paws on y = 0. About 0.65 m from nose to rump and
// 0.3 m high at the back: a vinyl toy like the people, so its head is big. Every bone rests unrotated and hangs directly on the mesh (flat):
// cat.js works out where each one is in the cat's own space, so legs can be placed by their paws without any inverse of a parent.
import * as THREE from 'three';
import { Mesher, table } from '../people/mesher.js';
import { lerp } from '../people/util.js';

export const TAIL = 7, TAIL_STEP = 0.066;
/** Rest places of the joints. */
export const J = {
  hips: [0, 0.21, -0.14], loin: [0, 0.215, -0.055], spine: [0, 0.215, 0.025], chest: [0, 0.21, 0.105], neck: [0, 0.245, 0.17], head: [0, 0.315, 0.215],
  earL: [0.092, 0.462, 0.262], earR: [-0.092, 0.462, 0.262], eyes: [0, 0.384, 0.4], lids: [0, 0.376, 0.4],
  ...Object.fromEntries(Array.from({ length: TAIL }, (_, i) => ['tail' + i, [0, 0.262, -0.222 - TAIL_STEP * i]])),
  ...legs(1), ...legs(-1),
};
function legs(s) {
  const n = s > 0 ? 'L' : 'R';
  return { ['armU' + n]: [s * 0.066, 0.2, 0.118], ['armF' + n]: [s * 0.068, 0.118, 0.106], ['pawF' + n]: [s * 0.068, 0.036, 0.122],
    ['thigh' + n]: [s * 0.07, 0.195, -0.14], ['shin' + n]: [s * 0.08, 0.122, -0.098], ['foot' + n]: [s * 0.075, 0.075, -0.178], ['pawH' + n]: [s * 0.075, 0.03, -0.148] };
}
export const BONES = Object.keys(J);
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

/** Coats: base colour, belly, marks, paws, tip of the tail, eyes, collar. pattern: 'tabby' stripes, 'tuxedo' bib and socks, 'calico' patches. */
export const COATS = {
  ginger: { pattern: 'tabby', fur: 0xee9440, dark: 0xb85a1e, light: 0xfbe9cf, eye: 0x7cc46a, collar: 0x2a9d8f, nose: 0xe88a86 },
  tuxedo: { pattern: 'tuxedo', fur: 0x3a414e, dark: 0x2a303b, light: 0xf8f3ea, eye: 0xf2c744, collar: 0xe5534f, nose: 0xe88a86 },
  calico: { pattern: 'calico', fur: 0xf6efe3, dark: 0x4a4550, light: 0xfffaf2, eye: 0x6bb5d8, collar: 0x3c6fb0, nose: 0xe88a86, spot: 0xe8924a },
};
const PINK = 0xe9a9a2, GOLD = 0xf2bb3c, INK = 0x22252c, GLINT = 0xffffff;

// weights along the trunk: between two joints the skin follows both
const TRUNK = [[-0.15, B.hips], [-0.055, B.loin], [0.025, B.spine], [0.105, B.chest], [0.178, B.neck]];
function trunk(p) {
  const z = p[2]; if (z > 0.186) { const k = Math.min(1, (z - 0.186) / 0.04); return k >= 1 ? B.head : [B.neck, 1 - k, B.head, k]; }
   if (z <= TRUNK[0][0]) return B.hips;
  for (let i = 1; i < TRUNK.length; i++) if (z <= TRUNK[i][0]) { const k = (z - TRUNK[i - 1][0]) / (TRUNK[i][0] - TRUNK[i - 1][0]), s = k * k * (3 - 2 * k); return [TRUNK[i - 1][1], 1 - s, TRUNK[i][1], s]; }
  return B.neck;
}
/** Skin of a leg: between the joints a and b (both by height in the rest pose) it goes from one bone to the next. */
const chain = (list) => (p) => {
  const y = p[1];
  for (let i = 0; i < list.length - 1; i++) { const [b, lo, hi] = list[i]; if (y >= hi) return b; if (y > lo) { const k = (y - lo) / (hi - lo); return [b, k, list[i + 1][0], 1 - k]; } }
  return list[list.length - 1][0];
};

/** A flat dome on the skin: middle c, direction n, half sizes rx (sideways) and ry (upwards), h high. */
function dome(m, c, n, rx, ry, h, hex, bone, seg = 9, sink = 0.012) {
  const N = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(0, 1, 0).cross(N).normalize(), V = N.clone().cross(U), row = (k, d) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; return [c[0] + U.x * x + V.x * y + N.x * d, c[1] + U.y * x + V.y * y + N.y * d, c[2] + U.z * x + V.z * y + N.z * d];
  });
  m.grid([row(1, -sink), row(0.82, h * 0.55), row(0, h)], { wrap: true, col: hex, skin: bone, inside: [c[0] - N.x * 0.05, c[1] - N.y * 0.05, c[2] - N.z * 0.05], shadow: false });
}

/** A flat round face just above the skin (iris, slit, glint): no rim, so few triangles. */
function disc(m, c, n, rx, ry, hex, bone, seg, k = 3.4) {
  const N = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(0, 1, 0).cross(N).normalize(), V = N.clone().cross(U), row = (k) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; const d = -k * (x * x + y * y); return [c[0] + U.x * x + V.x * y + N.x * d, c[1] + U.y * x + V.y * y + N.y * d, c[2] + U.z * x + V.z * y + N.z * d]; });
  m.grid([row(1), row(0)], { wrap: true, col: hex, skin: bone, inside: [c[0] - N.x, c[1] - N.y, c[2] - N.z], shadow: false });
}

const cache = new Map();
export function catGeometry(coat) {
  const hit = cache.get(coat); if (hit) return hit;
  const C = COATS[coat], P = C.pattern, m = new Mesher();
  // ---- trunk: rings from the rump to the neck: z, middle y, half width, half height
  const T = [[-0.238, 0.222, 0, 0], [-0.226, 0.221, 0.052, 0.05], [-0.196, 0.212, 0.09, 0.08], [-0.152, 0.205, 0.114, 0.096], [-0.106, 0.2, 0.121, 0.1], [-0.06, 0.198, 0.12, 0.1], [-0.014, 0.198, 0.116, 0.099], [0.032, 0.2, 0.113, 0.099], [0.078, 0.205, 0.112, 0.1], [0.122, 0.213, 0.105, 0.099], [0.158, 0.23, 0.09, 0.089], [0.19, 0.26, 0.076, 0.076], [0.222, 0.3, 0.07, 0.068], [0.238, 0.338, 0.06, 0.05]], N = 12;
  const ring = (z, y, w, h, tilt = 0) => Array.from({ length: N }, (_, j) => { const a = (j / N) * Math.PI * 2, s = Math.sin(a), q = s > 0 ? Math.cos(a) : Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85; return [q * w, y + s * h, z - s * tilt]; });
  const up = (j) => Math.sin(((j + 0.5) / N) * Math.PI * 2), side = (j) => Math.cos(((j + 0.5) / N) * Math.PI * 2);
  m.grid(T.map(([z, y, w, h]) => ring(z, y, w, h, z > 0.14 ? (z - 0.14) * 0.5 : 0)), { wrap: true, skin: trunk, col: (i, j) => {
    const u = up(j), x = side(j);
    if (P === 'tabby') return u < -0.8 ? C.light : i >= 9 && u < 0 ? C.light : i % 2 === 1 && i < 10 && u > 0.2 ? C.dark : C.fur;
    if (P === 'tuxedo') return i >= 8 && u < 0.1 ? C.light : u < -0.9 && i > 3 ? C.light : C.fur;
    if (i <= 1 || (i >= 2 && i <= 4 && x > -0.3 && u > -0.3) || (i >= 9 && i <= 10 && x < 0.1 && u > 0)) return C.dark;
    if (i >= 5 && i <= 8 && x < 0.3 && u > -0.5) return C.spot;
    return C.fur;
  } });
  // ---- head: rings round the nose axis: z, half width, top, bottom, height of the widest place
  const H = [[0.424, 0, -0.028, -0.028], [0.415, 0.056, 0.022, -0.068], [0.394, 0.1, 0.072, -0.09], [0.352, 0.14, 0.111, -0.106], [0.302, 0.157, 0.128, -0.112], [0.252, 0.153, 0.126, -0.106], [0.204, 0.13, 0.108, -0.088], [0.166, 0.088, 0.074, -0.058], [0.146, 0, 0.01, 0.01]], hy = 0.385, M = 14;
  m.grid(H.map(([z, w, t, b]) => Array.from({ length: M }, (_, j) => { const a = (j / M) * Math.PI * 2 + Math.PI / 2, s = Math.sin(a), c = Math.cos(a), k = Math.sign(c) * Math.abs(c) ** 0.86, mid = w ? -0.018 : (t + b) / 2; return [k * w * (s > 0 ? 1 - 0.1 * s : 1), hy + mid + (s > 0 ? (t - mid) * s : (mid - b) * s), z]; })), { wrap: true, skin: (p) => (p[2] < 0.2 && p[1] < 0.36 ? [B.head, 0.7, B.neck, 0.3] : B.head), col: (i, j) => {
    const a = ((j + 0.5) / M) * Math.PI * 2 + Math.PI / 2, u = Math.sin(a), x = Math.cos(a);
    if (P === 'tabby') return i < 3 && u < -0.1 ? C.light : i < 5 && u < -0.7 ? C.light : i >= 4 && i <= 5 && Math.abs(x) > 0.8 && u > -0.2 ? C.dark : C.fur;
    if (P === 'tuxedo') return i < 3 && u < 0.2 ? C.light : i < 4 && u < -0.5 ? C.light : i < 3 && Math.abs(x) < 0.23 ? C.light : C.fur;
    return u > -0.2 && i >= 2 ? (x > 0.2 ? C.spot : x < -0.25 && i >= 2 ? C.dark : C.fur) : C.fur;
  } });
  // where the skin of the face is at (x, y), and the way it looks
  const inside = (x, y, z) => { for (let i = 1; i < H.length; i++) if (z <= H[i - 1][0] && z >= H[i][0]) { const q = (H[i - 1][0] - z) / (H[i - 1][0] - H[i][0]), a = H[i - 1], b = H[i], w = lerp(a[1], b[1], q), t = lerp(a[2], b[2], q) + 0.018, d = -0.018 - lerp(a[3], b[3], q), v = y - hy + 0.018, u = v > 0 ? v / t : -v / d; return w > 0 && u < 1 && Math.abs(x) < w * Math.sqrt(1 - u * u) ** 0.86 * (v > 0 ? 1 - 0.1 * u : 1); } return false; };
  const skinZ = (x, y) => { for (let z = 0.424; z > 0.25; z -= 0.0015) if (inside(x, y, z)) return z; return 0.25; };
  const faceAt = (x, y) => { const e = 0.02; return { c: [x, y, (skinZ(x, y) * 2 + skinZ(x + e, y) + skinZ(x - e, y)) / 4], n: [(skinZ(x - e, y) - skinZ(x + e, y)) / (2 * e), (skinZ(x, y - e) - skinZ(x, y + e)) / (2 * e), 1] }; };
  // a tabby's forehead: three soft stripes running back between the ears
  if (P === 'tabby') for (const s of [0, 1, -1]) {
    const topY = (x, z) => { let y = hy; while (y < hy + 0.2 && inside(x, y, z)) y += 0.002; return y; }, rows = (s ? [[0.372, 0.006], [0.345, 0.016], [0.3, 0.016], [0.262, 0.006]] : [[0.39, 0.007], [0.36, 0.018], [0.3, 0.02], [0.225, 0.008]]).map(([z, w]) => { const x = s * (0.05 + (0.38 - z) * 0.12); return [-1, 1].map((e) => [x + e * w, topY(x + e * w, z) + 0.0045, z]); });
    m.grid(rows, { col: C.dark, skin: B.head, inside: [0, hy, 0.3], shadow: false });
  }
  // muzzle: two soft pads, a small nose
  for (const s of [1, -1]) dome(m, [s * 0.027, hy - 0.05, 0.409], [s * 0.35, -0.15, 1], 0.036, 0.029, 0.02, C.light, B.head, 8);
  dome(m, [0, hy - 0.026, 0.424], [0, 0.35, 1], 0.017, 0.012, 0.012, C.nose, B.head, 6, 0.01);
  // eyes: iris, slit, glint; the lids (a dark curved line) stand in their place when the cat shuts them
  for (const s of [1, -1]) {
    const f = faceAt(s * 0.072, hy + 0.012), n = f.n, c = off(f.c, n, 0.003);
    disc(m, off(c, n, 0.005), n, 0.043, 0.048, INK, B.eyes, 11); disc(m, off(c, n, 0.0088), n, 0.0355, 0.0405, C.eye, B.eyes, 11); disc(m, off(c, n, 0.0126), n, 0.016, 0.034, INK, B.eyes, 7); disc(m, off([c[0] + 0.011, c[1] + 0.016, c[2]], n, 0.0168), n, 0.0105, 0.0115, GLINT, B.eyes, 5);
    const F = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(0, 1, 0).cross(F).normalize(), V = F.clone().cross(U), arc = Array.from({ length: 5 }, (_, i) => { const a = (i / 4) * 2 - 1, x = a * 0.041, y = -0.014 + 0.018 * a * a, d = 0.006 - 0.008 * a * a; return [c[0] + U.x * x + V.x * y + F.x * d, c[1] + U.y * x + V.y * y + F.y * d, c[2] + U.z * x + V.z * y + F.z * d]; });
    m.tube(arc, [0.006, 0.01, 0.0115, 0.01, 0.006], P === 'tuxedo' ? 0x11141a : INK, B.lids, { seg: 5, shadow: false, up: [F.x, F.y, F.z] });
  }
  // ---- ears: big soft triangles, open to the front
  for (const s of [1, -1]) {
    const b = s > 0 ? B.earL : B.earR, fur = P === 'calico' ? (s > 0 ? C.spot : C.dark) : P === 'tabby' ? C.dark : C.fur, at = (x, y, z) => [s * (0.092 + x), 0.462 + y, 0.262 + z];
    const rim = (k, y, d) => [at(-0.052 * k + 0.03 * (1 - k), y - 0.004, 0.012 * k + d), at(0.0 * k + 0.03 * (1 - k), y + 0.002, -0.026 * k + d), at(0.054 * k + 0.03 * (1 - k), y - 0.03 * k, 0.006 * k + d), at(0.0 * k + 0.03 * (1 - k), y - 0.004, 0.026 * k + d)];
    m.grid([rim(1, -0.012, 0), rim(0.74, 0.042, -0.002), rim(0.36, 0.09, -0.006), rim(0, 0.13, -0.01)], { wrap: true, skin: b, col: fur, inside: at(0.01, 0.03, 0) });
    const q = (k, y) => [at(-0.036 * k + 0.028 * (1 - k), y, 0.028 * k + 0.004), at(0.036 * k + 0.028 * (1 - k), y - 0.014 * k, 0.024 * k + 0.004)];
    m.grid([q(1, 0.006), q(0.6, 0.05), [at(0.028, 0.092, 0.005), at(0.028, 0.092, 0.005)]], { skin: b, col: PINK, inside: at(0.01, 0.03, -0.1), shadow: false });
  }
  // ---- collar with its tag under the chin
  const band = (z, d) => { let i = 1; while (T[i][0] < z) i++; const q = (z - T[i - 1][0]) / (T[i][0] - T[i - 1][0]), [y, w, h] = [1, 2, 3].map((c) => lerp(T[i - 1][c], T[i][c], q)); return ring(z, y, w + d, h + d, (z - 0.14) * 0.5 + 0.006); };
  m.grid([band(0.15, 0.001), band(0.151, 0.01), band(0.184, 0.01), band(0.185, 0.001)], { wrap: true, col: C.collar, skin: [B.neck, 0.6, B.chest, 0.4], hard: [1, 2], shadow: false });
  dome(m, [0, 0.148, 0.184], [0, -0.12, 1], 0.031, 0.031, 0.012, GOLD, [B.neck, 0.6, B.chest, 0.4], 8, 0.02);
  // ---- tail: thick and soft, rounded at its end
  const Z = J.tail0[2], L = TAIL * TAIL_STEP, tr = [[-0.05, 0.03], [0.02, 0.036], [0.14, 0.036], [0.3, 0.037], [0.4, 0.035], [L, 0.024]], rows = 10;
  const tz = Array.from({ length: rows }, (_, i) => -0.05 + (i / (rows - 1)) * (L + 0.05));
  m.tube([...tz.map((z) => [0, 0.262, Z - z]), [0, 0.262, Z - L - 0.018]], [...tz.map((z) => table(tr, z, 1)), 0], (i) => (P === 'tabby' ? (i % 2 ? C.dark : C.fur) : P === 'tuxedo' ? (i >= 8 ? C.light : C.fur) : i < 4 ? C.dark : i < 7 ? C.spot : C.dark), (p) => {
    const f = (Z - p[2]) / TAIL_STEP; if (f <= 0) return [B.tail0, 0.55, B.hips, 0.45]; const i = Math.min(TAIL - 1, Math.floor(f)), k = f - i;
    return k < 0.5 && i > 0 ? [B['tail' + i], 0.5 + k, B['tail' + (i - 1)], 0.5 - k] : k >= 0.5 && i < TAIL - 1 ? [B['tail' + i], 1.5 - k, B['tail' + (i + 1)], k - 0.5] : B['tail' + i];
  }, { seg: 6, up: [0, 1, 0] });
  // ---- legs: a stout tube through the joints, a round paw with its toes ahead
  const sock = P === 'tuxedo' || P === 'tabby' ? C.light : C.fur;
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', x = s * 0.068, hx = s * 0.075;
    m.tube([[s * 0.058, 0.232, 0.116], [s * 0.064, 0.2, 0.116], [x, 0.155, 0.11], [x, 0.112, 0.107], [x, 0.066, 0.113], [x, 0.036, 0.12]], [0, 0.05, 0.045, 0.037, 0.033, 0.033], (i) => (i >= 4 ? sock : P === 'calico' && s < 0 && i < 3 ? C.spot : P === 'tabby' && i === 3 ? C.dark : C.fur),
      chain([[B['armU' + n], 0.1, 0.136], [B['armF' + n], 0.03, 0.056], [B['pawF' + n]]]), { seg: 7, up: [0, 0, 1] });
    m.blob([x, 0.028, 0.137], 0.041, 0.028, 0.05, sock, B['pawF' + n], { seg: 8, rings: 3, e: 2.6 });
    m.tube([[s * 0.05, 0.268, -0.14], [s * 0.07, 0.238, -0.136], [s * 0.083, 0.186, -0.126], [s * 0.084, 0.135, -0.118], [s * 0.078, 0.1, -0.146], [hx, 0.07, -0.17], [hx, 0.034, -0.158]], [0, [0.07, 0.046], [0.085, 0.052], [0.062, 0.042], [0.037, 0.034], [0.03, 0.031], [0.031, 0.031]], (i) => (i >= 5 ? sock : P === 'calico' && s > 0 && i < 4 ? C.dark : P === 'tabby' && i === 2 ? C.dark : C.fur),
      chain([[B['thigh' + n], 0.104, 0.15], [B['shin' + n], 0.066, 0.09], [B['foot' + n], 0.022, 0.05], [B['pawH' + n]]]), { seg: 7, up: [s, 0, 0] });
    m.blob([hx, 0.027, -0.128], 0.041, 0.027, 0.054, sock, B['pawH' + n], { seg: 8, rings: 3, e: 2.6 });
  }
  const g = m.build(); cache.set(coat, g); return g;
}
function off(c, n, d) { const l = Math.hypot(...n); return [c[0] + (n[0] / l) * d, c[1] + (n[1] / l) * d, c[2] + (n[2] / l) * d]; }

let inverses = null;
export function catSkeleton() {
  inverses ??= BONES.map((n) => new THREE.Matrix4().makeTranslation(-J[n][0], -J[n][1], -J[n][2]));
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; b.position.set(...J[n]); return b; });
  return { bones, skeleton: new THREE.Skeleton(bones, inverses) };
}
