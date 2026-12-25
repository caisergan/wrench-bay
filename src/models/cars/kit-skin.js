// The surface sampler: finds points on a finished body and cuts shapes out of its skin. Everything that lies ON a curved
// body uses it (badges and handles, scratches and primer, mud, foam, stripes, masking paper, gloss), so nothing floats
// and nothing sinks in: a decal is made of the body's own triangles, clipped to the shape and lifted by a few mm.
// Every piece keeps the part it came from (hood, door ...), so overlays move with the panel they lie on.
//
// Directions: 'top' looks down (u, v = x, z), 'left' / 'right' at the car's own left (+x) / right (-x) side
// (u, v = z, y), 'front' / 'rear' (u, v = x, y).
import { clamp } from './kit-mesh.js';

const DIR = {
  top: { a: 0, b: 2, n: 1, s: 1 }, left: { a: 2, b: 1, n: 0, s: 1 }, right: { a: 2, b: 1, n: 0, s: -1 },
  front: { a: 0, b: 1, n: 2, s: 1 }, rear: { a: 0, b: 1, n: 2, s: -1 },
};

const CELL = 0.06;
/** A decal cut on the left side inside kit.mirror also makes its twin on the right: there it belongs to the right door. */
const partOf = (kit, t) => (!kit.flip ? t.part : t.part === 'doorL' ? 'doorR' : t.part === 'doorR' ? 'doorL' : t.part);

export class Sampler {
  /** tris: Skin.tris (with normals). filter(t): which triangles count (default: all). */
  constructor(tris, filter = null) {
    this.tris = tris.filter(filter ?? (() => true));   // a copy: the kit may go on growing
    for (const t of this.tris) {
      if (t.box) continue;
      const b = t.box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const p of t.p) for (let i = 0; i < 3; i++) { if (p[i] < b[i]) b[i] = p[i]; if (p[i] > b[i + 3]) b[i + 3] = p[i]; }
    }
  }
  /** The triangles whose outline seen along axis n covers the 6 cm square of (u, v), in their original order. */
  _near(a, b, n, u, v) {
    const g = this.grid ??= [];
    if (!g[n]) {
      g[n] = new Map();
      for (const t of this.tris) {
        const x = t.box;
        for (let i = Math.floor((x[a] - 1e-6) / CELL); i <= Math.floor((x[a + 3] + 1e-6) / CELL); i++) for (let j = Math.floor((x[b] - 1e-6) / CELL); j <= Math.floor((x[b + 3] + 1e-6) / CELL); j++) {
          const k = i * 1000 + j, l = g[n].get(k);
          if (l) l.push(t); else g[n].set(k, [t]);
        }
      }
    }
    return g[n].get(Math.floor(u / CELL) * 1000 + Math.floor(v / CELL)) ?? [];
  }
  /** The outermost point of the skin at (u, v) seen from `dir`: { p, n, part, surf } or null. */
  hit(dir, u, v, filter = null) {
    const { a, b, n, s } = DIR[dir];
    let best = null, bd = -Infinity;
    for (const t of this._near(a, b, n, u, v)) {
      const x = t.box;
      if (u < x[a] - 1e-6 || u > x[a + 3] + 1e-6 || v < x[b] - 1e-6 || v > x[b + 3] + 1e-6 || t.fn[n] * s < 0.02 || (filter && !filter(t))) continue;
      const [A, B, C] = t.p, d = (B[b] - C[b]) * (A[a] - C[a]) + (C[a] - B[a]) * (A[b] - C[b]);
      if (Math.abs(d) < 1e-12) continue;
      const i = ((B[b] - C[b]) * (u - C[a]) + (C[a] - B[a]) * (v - C[b])) / d, j = ((C[b] - A[b]) * (u - C[a]) + (A[a] - C[a]) * (v - C[b])) / d, k = 1 - i - j;
      if (i < -1e-5 || j < -1e-5 || k < -1e-5) continue;
      const h = (A[n] * i + B[n] * j + C[n] * k) * s;
      if (h > bd) { bd = h; best = { t, i, j, k }; }
    }
    if (!best) return null;
    const { t, i, j, k } = best, mix = (q) => [0, 1, 2].map((e) => q[0][e] * i + q[1][e] * j + q[2][e] * k);
    const nn = mix(t.n), l = Math.hypot(...nn) || 1;
    return { p: mix(t.p), n: nn.map((e) => e / l), part: t.part, surf: t.surf };
  }

  /**
   * Cut a convex outline [[u, v], ...] out of the skin as seen from `dir` and add it to `kit`, lifted by `off`.
   * o: { col, surf, off, filter(t), face (how squarely the skin must face dir, default 0.25), min / max (range along the
   * direction, to reach only the hood or only the roof), bend(p, n, u, v) -> new normal (dents) }. col: a colour, or f(point) -> colour.
   */
  decal(kit, dir, poly, o = {}) {
    const { a, b, n, s } = DIR[dir], face = o.face ?? 0.25, off = o.off ?? 0.004;
    let area = 0, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      area += p[0] * q[1] - q[0] * p[1];
      u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]);
    }
    if (area < 0) poly = poly.slice().reverse();
    for (const t of this.tris) {
      const x = t.box;
      if (x[a] > u1 || x[a + 3] < u0 || x[b] > v1 || x[b + 3] < v0 || t.fn[n] * s < face || (o.filter && !o.filter(t))) continue;
      if (o.min !== undefined && x[n + 3] < o.min) continue;
      if (o.max !== undefined && x[n] > o.max) continue;
      let pts = [0, 1, 2].map((i) => ({ p: t.p[i], n: t.n[i] }));
      for (let i = 0; i < poly.length && pts.length > 2; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1];
        const side = (w) => ex * (w.p[b] - p[1]) - ey * (w.p[a] - p[0]);
        const out = [];
        for (let k = 0; k < pts.length; k++) {
          const A = pts[k], B = pts[(k + 1) % pts.length], da = side(A), db = side(B);
          if (da >= 0) out.push(A);
          if (da * db < 0) {
            const f = da / (da - db);
            out.push({ p: A.p.map((e, m) => e + (B.p[m] - e) * f), n: A.n.map((e, m) => e + (B.n[m] - e) * f) });
          }
        }
        pts = out;
      }
      if (pts.length < 3) continue;
      const V = pts.map((w) => {
        const l = Math.hypot(...w.n) || 1, nn = w.n.map((e) => e / l), p = w.p.map((e, m) => e + nn[m] * off);
        return { p, n: o.bend ? o.bend(p, nn, w.p[a], w.p[b]) : nn };
      });
      kit.with({ part: partOf(kit, t), surf: o.surf ?? 'paint', lay: true }, () => {
        for (let i = 1; i + 1 < V.length; i++) kit.tri(V[0].p, V[i].p, V[i + 1].p, typeof o.col === 'function' ? [V[0], V[i], V[i + 1]].map((w) => o.col(w.p)) : o.col, [V[0].n, V[i].n, V[i + 1].n]);
      });
    }
    return this;
  }
  /** A lifted copy of every triangle that passes filter(t): dust, gloss and water films, foam sheets, paper on glass.
   *  col may be a function (t, corner) -> colour. */
  shell(kit, { filter, off = 0.004, col, surf = 'paint' }) {
    for (const t of this.tris) {
      if (filter && !filter(t)) continue;
      const P = t.p.map((p, i) => p.map((e, m) => e + t.n[i][m] * off));
      kit.with({ part: partOf(kit, t), surf, lay: true }, () => kit.tri(P[0], P[1], P[2], typeof col === 'function' ? [0, 1, 2].map((i) => col(t, i)) : col, t.n));
    }
    return this;
  }
  /** A band of width w along a line of points [u, v] on the skin (stripes, seams, trims). */
  ribbon(kit, dir, pts, w, o = {}) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      const W0 = (Array.isArray(w) ? w[i] : w) / 2, W1 = (Array.isArray(w) ? w[i + 1] : w) / 2, nx = -dy / l, ny = dx / l;
      this.decal(kit, dir, [[p[0] - nx * W0, p[1] - ny * W0], [q[0] - nx * W1, q[1] - ny * W1], [q[0] + nx * W1, q[1] + ny * W1], [p[0] + nx * W0, p[1] + ny * W0]], o);
    }
    return this;
  }
}
/** An irregular convex blob outline round (u, v): splashes, chips, patches. rnd: seeded random. */
export function blob(u, v, ru, rv, rnd, n = 8, rough = 0.22) {
  const out = [], t0 = rnd() * 6;
  for (let i = 0; i < n; i++) { const a = t0 + i / n * Math.PI * 2, k = 1 - rnd() * rough; out.push([u + Math.cos(a) * ru * k, v + Math.sin(a) * rv * k]); }
  return convex(out);
}
function convex(pts) {   // Andrew's monotone chain
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
export { clamp };
