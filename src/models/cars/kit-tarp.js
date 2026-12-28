// A cloth thrown over a car: it lies on what stands up (roof, fins, boards, lamps), hangs taut in between and falls in folds
// to just above the floor. One geometry per type, about 1,100 triangles, made on first use.
import * as THREE from 'three';
import { Sampler } from './kit-skin.js';
import { typeKit } from './build.js';

const NX = 14, NZ = 24, GAP = 0.03, HEM = 0.09;
const cache = new Map();
const wave = (a, k) => Math.sin(a * k + 1.3) * 0.6 + Math.sin(a * (k * 1.7) + 4.1) * 0.4;

/** { geometry, width, length, height } for a spec of cars/types. The colour attribute only holds shading (white = lit), so
 *  the colour of the cloth is the material's: new MeshLambertMaterial({ color, vertexColors: true, side: DoubleSide }). */
export function tarp(spec) {
  let t = cache.get(spec.id);
  if (t) return t;
  const s = spec, T = typeKit(s), seen = (p) => { const [n, d] = p.split('@'); return ['body', 'hood', 'doorL', 'doorR', 'fold', 'tub'].includes(n) && (!d || d.includes('0')); };
  const on = new Sampler(T.skin.tris, (x) => seen(x.part)), rf = s.rf ?? s.r, wrf = s.wrf ?? s.wr;
  const tyre = (x, z) => { let y = 0; for (const [wx, az, r, w] of [[s.wxf ?? s.wx, s.ax, rf, wrf], [s.wx, s.axR, s.r, s.wr]]) { const d = Math.abs(z - az); if (Math.abs(Math.abs(x) - wx) < w / 2 && d < r) y = Math.max(y, r + Math.sqrt(r * r - d * d)); } return y; };
  const under = (x, z) => { let y = 0; for (const dx of [-0.045, 0, 0.045]) for (const dz of [-0.05, 0, 0.05]) y = Math.max(y, on.hit('top', x + dx, z + dz)?.p[1] ?? 0, tyre(x + dx, z + dz)); return y; };
  // the outline of the car on the floor, a rounded rectangle; the grid's corners are pulled in with it
  let W = 0, L0 = 0, L1 = 0;
  for (const x of on.tris) for (const p of x.p) { W = Math.max(W, Math.abs(p[0])); L0 = Math.min(L0, p[2]); L1 = Math.max(L1, p[2]); }
  W = Math.max(W, s.wx + s.wr / 2) + GAP; L0 -= GAP; L1 += GAP;
  const zm = (L0 + L1) / 2, zl = (L1 - L0) / 2;
  const at = (i, j) => { const u = i / NX * 2 - 1, v = j / NZ * 2 - 1; return [W * u * (1 - 0.05 * u * u * v ** 8), zm + zl * v * (1 - 0.02 * v * v * u ** 6)]; };
  const n = (i, j) => j * (NX + 1) + i, base = [], P = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const [x, z] = at(i, j), edge = i === 0 || i === NX || j === 0 || j === NZ, y = under(edge ? x * 0.97 : x, edge ? zm + (z - zm) * 0.98 : z); base.push(Math.max(0.34, y + GAP)); P.push([x, 0, z]); }
  let h = base.slice();
  for (let k = 0; k < 50; k++) {
    const g = h.slice();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const l = []; if (i) l.push(h[n(i - 1, j)]); if (i < NX) l.push(h[n(i + 1, j)]); if (j) l.push(h[n(i, j - 1)]); if (j < NZ) l.push(h[n(i, j + 1)]);
      const edge = i === 0 || i === NX || j === 0 || j === NZ;
      g[n(i, j)] = Math.max(base[n(i, j)], l.reduce((a, b) => a + b) / l.length - (edge ? 0.05 : 0.012));
    }
    h = g;
  }
  const pos = [], col = [], idx = [];
  P.forEach((p, i) => { pos.push(p[0], h[i], p[2]); col.push(1); });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = n(i, j), b = n(i + 1, j), c = n(i + 1, j + 1), d = n(i, j + 1); if (Math.abs(h[a] - h[c]) < Math.abs(h[b] - h[d])) idx.push(a, d, c, a, c, b); else idx.push(a, d, b, b, d, c); }
  // the skirt: down from the edge, wider and more folded towards the hem
  const rim = [];
  for (let i = 0; i <= NX; i++) rim.push(n(i, NZ));
  for (let j = NZ - 1; j >= 0; j--) rim.push(n(NX, j));
  for (let i = NX - 1; i >= 0; i--) rim.push(n(i, 0));
  for (let j = 1; j < NZ; j++) rim.push(n(0, j));
  let last = rim;
  for (const f of [0.35, 0.7, 1]) {
    const row = rim.map((v, k) => {
      const [x, , z] = P[v], y = h[v], a = k / rim.length * Math.PI * 2, fold = wave(a, 11), l = Math.hypot(x / W, (z - zm) / zl) || 1, nx = x / W / l, nz = (z - zm) / zl / l, out = 0.02 * f + 0.035 * f * (1 + fold);
      pos.push(x + nx * out, THREE.MathUtils.lerp(y, HEM + 0.025 * (1 + wave(a, 5)), f), z + nz * out); col.push(1 - 0.32 * f * (0.75 - 0.35 * fold));
      return pos.length / 3 - 1;
    });
    for (let k = 0; k < rim.length; k++) { const m = (k + 1) % rim.length; idx.push(last[k], row[k], row[m], last[k], row[m], last[m]); }
    last = row;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col.flatMap((c) => [c, c, c])), 3));
  g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  const b = g.boundingBox;
  cache.set(s.id, t = { geometry: g, width: b.max.x - b.min.x, length: b.max.z - b.min.z, height: b.max.y });
  return t;
}
