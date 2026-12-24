// What the restorable classics share: parts that only some restore stages show, and what time does to a car left outside.
//
//   stage(k, '0', () => ...)     everything added inside is only drawn at these stages: 0 wreck, 1 patched, 2 painted, 3 show
//                                car. A classic that was never given a stage counts as 3. It costs no draw call: the parts are
//                                index lists of the same skin ('body@0', see build.js). They follow the hood and the doors.
//   spec.restore                 { wear, gloss: a number per stage, wheels: per stage null (the type's own) or
//                                { rim, hub, white, odd: { wheel number: { rim, hub } } } }   wheels: 0 -x front, 1 +x front, 2 -x rear, 3 +x rear
//   palette(look, stage, bare)   a colour 'paint:door' is the car's paint, unless the palette gives that panel another colour:
//                                primer or a door from another car. bare turns false once the whole car has been resprayed.
import { role, lerp, rrect, ngon } from './kit-mesh.js';
import { blob } from './kit-skin.js';
import { COL } from './kit-parts.js';
import { mulberry32 } from '../voxel.js';

export const PRIMER = 0x9ba1a6, OXIDE = 0x9a5140, RUSTY = 0x75665a, LEATHER = 0xa85a34;
const OUTER = new Set(['body', 'hood', 'doorL', 'doorR']);

export function stage(k, digits, fn) {
  const from = k.tris.length;
  fn(k);
  for (let i = from; i < k.tris.length; i++) if (OUTER.has(k.tris[i].part)) k.tris[i].part += '@' + digits;
}

/** A bumper blade with a rounded back, bent along points [x, y, z]; h high, t thick. Its ends are closed. */
export function blade(k, pts, h, t, col = COL.chrome, surf = 'chrome') {
  const n = pts.length, prof = [[-0.5, 0], [-0.3, 0.85], [0, 1], [0.3, 0.85], [0.5, 0]];
  const ring = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
    return prof.map(([v, d]) => [p[0] + nx * t * d, p[1] + v * h, p[2] + nz * t * d]);
  });
  k.with({ surf }, () => {
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 4; j++) k.quad(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j], col);
    k.fan(ring[0], col); k.fan(ring[n - 1].slice().reverse(), col);
    for (let i = 0; i + 1 < n; i++) k.quad(ring[i][4], ring[i][0], ring[i + 1][0], ring[i + 1][4], col);
  });
}
/** Points for a blade that follows the nose or the tail at height y: X = half its length, out = how far in front, wrap:
 *  its ends turn back this far; drop: the end at -x (or +x, side = 1) hangs down by this much. */
export function around(on, dir, { y, X, out = 0.03, wrap = 0.1, n = 6, drop = 0, side = -1, at = y }) {
  const s = dir === 'front' ? 1 : -1, L = [];
  for (let i = 0; i <= n; i++) { const x = lerp(-X, X, i / n), h = on.hit(dir, x * 0.995, at); L.push([x, y, (h ? h.p[2] : 0) + s * out]); }
  const a = L[0], b = L[n];
  L.unshift([-X - 0.045, y, a[2] - s * wrap]); L.push([X + 0.045, y, b[2] - s * wrap]);
  if (dir === 'front') L.reverse();      // the outside lies to the left of the way
  return L.map(([x, v, z]) => { const f = Math.max(0, (X - side * -x) / (2 * X)); return [x, v - drop * Math.max(0, Math.min(1.05, 1 - f)), z]; });
}

/** A lamp in its own pod standing on a fender, looking forward. lamp: 'good' | 'dull' | 'lost' (an empty bowl, its lens hangs on the wire). */
export function lampPod(k, [x, y, z], r, { len = 0.2, col = 'paint', lamp = 'good', rim = COL.chrome, seg = 11 } = {}) {
  k.lathe([[0, -len], [r * 0.62, -len * 0.75], [r, -len * 0.08], [r, 0.014]], col, x, y, z, 'z', seg);
  k.with({ surf: lamp === 'lost' ? 'matte' : 'chrome' }, () => k.lathe([[r, 0.0], [r * 1.09, 0.024], [r * 0.9, 0.045]], lamp === 'good' ? rim : 0x7d6f62, x, y, z, 'z', seg));
  lens(k, x, y, z + 0.043, r * 0.9, lamp, seg);
}
/** The glass of a round lamp in the plane z, looking forward. */
export function lens(k, x, y, z, r, lamp = 'good', seg = 12, deep = r * 0.4) {
  if (lamp !== 'lost') { k.with({ surf: 'lens' }, () => k.lathe([[r, 0], [r * 0.7, r * 0.16], [0, r * 0.24]], lamp === 'good' ? COL.head : 0x9c9270, x, y, z, 'z', seg)); return; }
  k.with({ surf: 'matte' }, () => k.lathe([[r, 0], [r * 0.5, -deep * 0.9], [0, -deep]], 0x17191c, x, y, z, 'z', seg));
  k.tube([[x, y, z - deep * 0.75], [x + 0.012, y - r * 0.6, z + 0.03], [x, y - r * 1.5, z + 0.035]], 0.009, 0x8a3b2c, 3);
  k.with({ surf: 'lens' }, () => k.lathe([[0, -0.012], [r * 0.5, 0], [r * 0.4, 0.014], [0, 0.02]], 0xb5ab86, x, y - r * 1.6, z + 0.035, 'z', 8));
}

/** A round lamp flat in the body: chrome ring and lens in the state `lamp` (see lampPod). */
export function lens2(k, h, r, lamp = 'good', seg = 10) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: lamp === 'good' ? 'chrome' : 'matte' }, () => k.lathe([[r * 1.2, -0.012], [r * 1.18, 0.02], [r, 0.028]], lamp === 'good' ? COL.chrome : 0x7d6f62, 0, 0, 0, 'z', seg));
    lens(k, 0, 0, 0.028, r, lamp, seg, 0.018);
  });
}

/** Moss: soft cushions on the skin round (u, v), seen from `dir`. */
export function moss(k, on, dir, u, v, r, { seed = 3, n = 4, puffs = 2, face = 0.6, col = [0x5f7d34, 0x78963f, 0x4c6a2d], ...o } = {}) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, d = i ? r * (0.45 + rnd() * 0.6) : 0, q = r * (i ? 0.3 + rnd() * 0.25 : 0.62);
    on.decal(k, dir, blob(u + Math.cos(a) * d, v + Math.sin(a) * d * 0.8, q, q * 0.85, rnd, 9, 0.3), { col: col[i % 3], surf: 'matte', off: 0.009 + 0.0065 * i, face, ...o });
  }
  for (let i = 0; i < puffs; i++) {
    const a = i * 3.1 + rnd(), d = r * (0.25 + 0.3 * rnd()), h = on.hit(dir, u + Math.cos(a) * d, v + Math.sin(a) * d);
    if (h) k.onto(h.p, h.n, () => k.with({ surf: 'matte' }, () => { const q = r * (0.2 + rnd() * 0.14); const t = Math.max(0.032, q * 0.42); k.lathe([[q, -0.004], [q * 0.8, t], [0, t + q * 0.2]], col[1], 0, 0, 0, 'z', 7); }));
  }
}
/** A bird's nest with its eggs: a ring of twigs, a soft bowl. */
export function nest(k, x, y, z, r = 0.13, eggs = 3, egg = 0xbfe0e2) {
  k.with({ surf: 'matte' }, () => {
    k.lathe([[r * 0.72, 0], [r * 1.02, r * 0.22], [r * 0.98, r * 0.55], [r * 0.72, r * 0.62], [0, r * 0.26]], 0x7a5a36, x, y, z, 'y', 10, { colAt: (i, j) => (j > 2 ? 0x5d432a : i % 2 ? 0x8a6840 : 0x6e5030) });
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3, b = a + 1.1; k.tube([[x + Math.cos(a) * r * 1.1, y + r * (0.35 + (i % 3) * 0.12), z + Math.sin(a) * r * 1.1], [x + Math.cos(b) * r * 1.12, y + r * (0.6 - (i % 2) * 0.2), z + Math.sin(b) * r * 1.12]], 0.011, i % 2 ? 0x9b7a4c : 0x5f4529, 3); }
  });
  k.with({ surf: 'satin' }, () => { for (let i = 0; i < eggs; i++) { const a = i / eggs * 6.28 + 0.5, q = eggs > 1 ? r * 0.27 : 0; k.lathe([[0, -0.038], [0.03, -0.004], [0.02, 0.03], [0, 0.042]].map(([p, h]) => [p * r / 0.13, h * r / 0.13]), egg, x + Math.cos(a) * q, y + r * 0.5, z + Math.sin(a) * q, 'y', 6); } });
}
/** Cracked glass: a star of thin bright lines round (u, v). */
export function crack(k, on, dir, u, v, r, { seed = 5, rays = 6, face = 0.05 } = {}) {
  const rnd = mulberry32(seed), o = { col: 0xdfeaec, surf: 'matte', off: 0.0085, face, filter: (t) => t.surf === 'glass' };
  on.decal(k, dir, blob(u, v, 0.028, 0.024, rnd, 6), { ...o, off: 0.0128, col: 0x20303a });
  for (let i = 0; i < rays; i++) {
    const a = (i + rnd() * 0.6) / rays * 6.28, l = r * (0.6 + rnd() * 0.5), b = a + (rnd() - 0.5) * 0.5;
    on.ribbon(k, dir, [[u, v], [u + Math.cos(a) * l * 0.5, v + Math.sin(a) * l * 0.5], [u + Math.cos(b) * l, v + Math.sin(b) * l]], [0.016, 0.012, 0.005], o);
  }
}
/** Crossed or straight strips of tape on the skin: pts pairs of [u, v]. */
export function tape(k, on, dir, strips, { col = 0xd9c48e, w = 0.045, off = 0.008, ...o } = {}) {
  strips.forEach((s, i) => on.ribbon(k, dir, s, w, { col: role(col, i % 2 ? 0.92 : 1), surf: 'matte', off: off + i * 0.004, ...o }));
}
/** A small suitcase lying flat at (x, y of its bottom, z): w x h x d, two straps, a handle at its front. */
export function suitcase(k, x, y, z, w, h, d, col, { strap = 0x6b3b22, turn = 0, corner = 0xe9d9bd } = {}) {
  k.at(x, y + h / 2, z, 0, turn, 0, () => {
    k.with({ surf: 'plastic' }, () => k.box(w, h, d, col, 0, 0, 0, 0.022));
    k.with({ surf: 'matte' }, () => {
      for (const e of [-1, 1]) k.box(0.035, h + 0.012, d + 0.012, strap, e * w * 0.27, 0, 0);
      if (corner != null) for (const e of [-1, 1]) for (const f of [-1, 1]) k.box(0.05, h * 0.5, 0.05, corner, e * (w / 2 - 0.018), h * 0.27, f * (d / 2 - 0.018));
      k.box(0.1, 0.025, 0.03, strap, 0, 0, d / 2 + 0.016);
    });
  });
}
/** Grass and leaves: one leaf at a hit, r long, turned by `roll`. */
export function leaf(k, h, r, col, roll = 0, lift = 0.012) {
  if (!h) return;
  k.onto(h.p, h.n, () => k.with({ surf: 'matte' }, () => { k.fan([[0, -r, lift], [r * 0.62, -r * 0.1, lift + r * 0.3], [0, r, lift], [-r * 0.62, -r * 0.1, lift + r * 0.12]], col); }), roll);
}
/** A creeper on the skin along points [u, v] seen from `dir`, with leaves on both sides. */
export function vine(k, on, dir, pts, { seed = 4, r = 0.05, step = 0.07, col = [0x4f7f35, 0x6b9a3f, 0x3f6a2f], stem = 0x5b4a2c } = {}) {
  const rnd = mulberry32(seed), line = [];
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / step)); for (let j = 0; j < n; j++) line.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); }
  line.push(pts[pts.length - 1]);
  const H = line.map(([u, v]) => on.hit(dir, u, v)).filter(Boolean);
  k.with({ surf: 'matte' }, () => k.tube(H.map((h) => h.p.map((e, i) => e + h.n[i] * 0.01)), 0.01, stem, 3));
  line.forEach(([u, v], i) => { for (const s of [-1, 1]) { const q = r * (0.8 + rnd() * 0.6), a = rnd() * 6.28; leaf(k, on.hit(dir, u + Math.cos(a) * r * 0.9, v + s * Math.abs(Math.sin(a)) * r * 0.9), q, col[(i + (s > 0 ? 1 : 0)) % col.length], a, 0.012 + rnd() * 0.012); } });
}
/** The other half of a lamp story, a hub cap or a sign lying on the skin. */
export const patchOf = (k, h, w, ht, col, { depth = 0.012, roll = 0, r = 0.02 } = {}) => h && k.onto(h.p, h.n, () => k.with({ surf: 'matte' }, () => k.puck(rrect(w, ht, r, 1), depth, col, { z: -0.002 })), roll);
/** Loose straw on the skin round (u, v) seen from above. */
export function straw(k, on, u, v, r, { n = 16, seed = 5, col = [0xd9b44e, 0xe9cd74, 0xb98f38], min } = {}) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, d = r * Math.sqrt(rnd()), h = on.hit('top', u + Math.cos(a) * d, v + Math.sin(a) * d), l = 0.05 + rnd() * 0.05;
    if (h && (min === undefined || h.p[1] > min)) k.onto(h.p, h.n, () => k.with({ surf: 'matte' }, () => k.quad([-l, -0.011, 0.012 + i * 0.0046], [l, -0.011, 0.02 + i * 0.0046], [l, 0.011, 0.02 + i * 0.0046], [-l, 0.011, 0.012 + i * 0.0046], col[i % 3])), rnd() * 6.28);
  }
}
/** A cat walked over the car: paw prints along [u, v] points seen from above. */
export function paws(k, on, pts, { col = 0x3a332b, r = 0.026 } = {}) {
  pts.forEach(([u, v], i) => {
    const [p, q] = i + 1 < pts.length ? [pts[i], pts[i + 1]] : [pts[i - 1], pts[i]], a = Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(a), s = Math.sin(a), side = i % 2 ? 0.035 : -0.035, at = (f, g) => [u + c * f - s * (g + side), v + s * f + c * (g + side)];
    const dot = ([x, z], q) => on.decal(k, 'top', ngon(q, 6).map(([e, f]) => [x + e, z + f]), { col, surf: 'matte', off: 0.005, face: 0.4 });
    dot(at(0, 0), r); for (const g of [-1, 0, 1]) dot(at(r * 1.5 - Math.abs(g) * r * 0.4, g * r * 0.95), r * 0.42);
  });
}
/** A hit moved d out of the surface: a handle on top of a trim. */
export const lift = (h, d) => ({ ...h, p: h.p.map((v, i) => v + h.n[i] * d) });
export { ngon, blob };
/** A toadstool standing at a hit on the skin (or at { p, n }): r = radius of its cap. */
export function toadstool(k, h, r, { cap = 0xc8402f, tilt = 0 } = {}) {
  if (!h) return;
  k.at(h.p[0], h.p[1], h.p[2], tilt, 0, tilt * 0.6, () => k.with({ surf: 'matte' }, () => {
    k.lathe([[r * 0.34, -0.01], [r * 0.24, r * 1.05]], 0xeadfc6, 0, 0, 0, 'y', 5);
    k.lathe([[r * 0.24, r * 0.9], [r, r * 0.98], [r * 0.78, r * 1.4], [0, r * 1.62]], cap, 0, 0, 0, 'y', 7, { colAt: (i, j) => (j ? cap : 0xd9c8a4) });
    for (const [a, d] of [[0.4, 0.5], [2.4, 0.56], [4.5, 0.48]]) k.onto([Math.cos(a) * r * d, r * 1.47, Math.sin(a) * r * d], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], () => k.fan(ngon(r * 0.17, 5).map(([x, y]) => [x, y, 0.012]), 0xf6efdf));
  }));
}
/** A tuft of grass: n blades standing on a hit. */
export function tuft(k, h, r, { n = 6, col = [0x6f8f38, 0x8bab4a, 0x557a2e] } = {}) {
  if (!h) return;
  k.with({ surf: 'matte' }, () => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * (0.25 + 0.12 * (i % 3)), b = [h.p[0] + Math.cos(a) * r * 0.2, h.p[1] - 0.004, h.p[2] + Math.sin(a) * r * 0.2], w = r * 0.17, t = [b[0] + Math.cos(a) * d * 1.6, b[1] + r * (0.9 + 0.3 * (i % 2)), b[2] + Math.sin(a) * d * 1.6], l = [b[0] - Math.sin(a) * w, b[1], b[2] + Math.cos(a) * w], q = [b[0] + Math.sin(a) * w, b[1], b[2] - Math.cos(a) * w]; k.tri(l, q, t, col[i % 3]); k.tri(q, l, t, col[i % 3]); } });
}
