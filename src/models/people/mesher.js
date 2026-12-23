// Mesher: collects smooth, vertex-coloured surfaces (grids of points) into one indexed BufferGeometry, with bone
// weights, and a second, coarser index of the same vertices for the shadow pass (geometry.userData.shadowIndex).
// Everything a person is made of is a grid: a loft (rows of rings, closed round) or a patch (rows of an open sheet).
import * as THREE from 'three';

const _c = new THREE.Color();
const EPS = 1e-7;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a); return l > EPS ? [a[0] / l, a[1] / l, a[2] / l] : null; };

export class Mesher {
  /** skinned: write bone indices and weights. origin: subtracted from every point (rigid props on a bone). */
  constructor({ skinned = true, origin = null } = {}) {
    this.skinned = skinned; this.origin = origin;
    this.pos = []; this.nor = []; this.col = []; this.si = []; this.sw = [];
    this.idx = []; this.sidx = [];
  }

  _vertex(p, n, hex, skin) {
    const o = this.origin, k = this.pos.length / 3;
    this.pos.push(p[0] - (o ? o[0] : 0), p[1] - (o ? o[1] : 0), p[2] - (o ? o[2] : 0));
    this.nor.push(n[0], n[1], n[2]);
    _c.set(hex);
    this.col.push(_c.r, _c.g, _c.b);
    if (this.skinned) {
      const s = typeof skin === 'function' ? skin(p) : skin;
      if (typeof s === 'number') { this.si.push(s, 0, 0, 0); this.sw.push(255, 0, 0, 0); }
      else {
        // [bone, weight, bone, weight ...], at most 4, weights sum to 1; bytes must sum to 255
        const b = [0, 0, 0, 0], w = [0, 0, 0, 0];
        let left = 255;
        const n2 = Math.min(4, s.length / 2);
        for (let i = 0; i < n2; i++) { b[i] = s[i * 2]; w[i] = i === n2 - 1 ? left : Math.min(left, Math.round(s[i * 2 + 1] * 255)); left -= w[i]; }
        this.si.push(...b); this.sw.push(...w);
      }
    }
    return k;
  }

  /**
   * rows: array of rows of points [x, y, z], every row the same length.
   *   wrap    the columns close round (a loft)
   *   col     hex, or fn(i, j) -> hex | null for the quad between rows i, i+1 and columns j, j+1 (null = hole)
   *   skin    bone index, [bone, w, bone, w ...] or fn(point) -> either
   *   hard    row indices with a crease (separate normals on each side)
   *   inside  a point on the inner side: normals point away from it (default: away from the rows' own centres)
   *   shadow  false: not in the shadow pass. Otherwise every second column / row of it is.
   */
  grid(rows, { wrap = false, col = 0xffffff, skin = 0, hard = null, inside = null, shadow = true } = {}) {
    const n = rows.length, J = rows[0].length, last = wrap ? J : J - 1;
    const isHard = (i) => !!hard && hard.includes(i);
    const pole = rows.map((r) => r.every((p) => len(sub(p, r[0])) < 1e-6));
    const nx = (j) => (wrap ? (j + 1) % J : Math.min(J - 1, j + 1)), pv = (j) => (wrap ? (j + J - 1) % J : Math.max(0, j - 1));
    const centre = rows.map((r) => { const c = [0, 0, 0]; for (const p of r) { c[0] += p[0] / J; c[1] += p[1] / J; c[2] += p[2] / J; } return c; });

    // normal of point (i, j) seen from band b (b = i above it, i - 1 below it)
    const raw = (i, j, b) => {
      if (pole[i]) {                                    // tip: average of the faces round it
        const k = b === i ? i + 1 : i - 1, s = [0, 0, 0];
        for (let q = 0; q < last; q++) {
          const f = k > i ? cross(sub(rows[k][nx(q)], rows[k][q]), sub(rows[k][q], rows[i][q])) : cross(sub(rows[k][nx(q)], rows[k][q]), sub(rows[i][q], rows[k][q]));
          s[0] += f[0]; s[1] += f[1]; s[2] += f[2];
        }
        return norm(s);
      }
      const h = isHard(i);
      const lo = h ? (b === i ? i : i - 1) : Math.max(0, i - 1), hi = h ? (b === i ? i + 1 : i) : Math.min(n - 1, i + 1);
      const du = sub(rows[i][nx(j)], rows[i][pv(j)]);
      let dv = sub(rows[hi][j], rows[lo][j]);
      if (len(dv) < EPS) dv = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      return norm(cross(du, dv));
    };
    // which way is out?
    let vote = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < J; j++) {
      const r = raw(i, j, i < n - 1 ? i : i - 1);
      if (r && !pole[i]) vote += dot(r, sub(rows[i][j], inside || centre[i]));      // (tucked-in rims count for little)
    }
    const s = vote < 0 ? -1 : 1;

    const made = new Map(), first = new Map();
    const vert = (i, j, hex, b) => {
      if (pole[i]) j = 0;
      const key = `${i},${j},${hex},${isHard(i) ? (b === i ? 1 : 0) : 0}`;
      let k = made.get(key);
      if (k === undefined) {
        let q = raw(i, j, b) || raw(i, j, i > 0 ? i - 1 : 0) || norm(sub(rows[i][j], inside || centre[i])) || [0, 1, 0];
        if (s < 0) q = [-q[0], -q[1], -q[2]];
        k = this._vertex(rows[i][j], q, hex, skin);
        made.set(key, k);
        if (!first.has(i * 1000 + j)) first.set(i * 1000 + j, k);
      }
      return k;
    };
    const tri = (list, a, b, c, pa, pb, pc) => {
      if (len(cross(sub(pb, pa), sub(pc, pa))) < 1e-9) return;
      if (s > 0) list.push(a, b, c); else list.push(a, c, b);
    };
    const quad = (list, get, i0, i1, j0, j1) => {
      const A = rows[i0][j0], B = rows[i0][j1], C = rows[i1][j1], D = rows[i1][j0];
      if (pole[i0]) return tri(list, get(i0, j0), get(i1, j1), get(i1, j0), A, C, D);
      if (pole[i1]) return tri(list, get(i0, j0), get(i0, j1), get(i1, j0), A, B, D);
      if (len(sub(C, A)) <= len(sub(D, B))) { tri(list, get(i0, j0), get(i0, j1), get(i1, j1), A, B, C); tri(list, get(i0, j0), get(i1, j1), get(i1, j0), A, C, D); }
      else { tri(list, get(i0, j0), get(i0, j1), get(i1, j0), A, B, D); tri(list, get(i0, j1), get(i1, j1), get(i1, j0), B, C, D); }
    };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < last; j++) {
      const hex = typeof col === 'function' ? col(i, j) : col;
      if (hex == null) continue;
      quad(this.idx, (a, b) => vert(a, b, hex, i), i, i + 1, j, nx(j));
    }
    if (shadow) {
      const rs = [];
      const step = n > 4 ? 2 : 1;
      for (let i = 0; i < n - 1; i += step) rs.push(i);
      rs.push(n - 1);
      const cs = wrap && J >= 8 && J % 2 === 0 ? 2 : 1;
      for (let a = 0; a < rs.length - 1; a++) for (let j = 0; j < last; j += cs) {
        const j1 = wrap ? (j + cs) % J : Math.min(J - 1, j + cs);
        const get = (i, q) => first.get(i * 1000 + (pole[i] ? 0 : q));
        if ([[rs[a], j], [rs[a], j1], [rs[a + 1], j], [rs[a + 1], j1]].some(([i, q]) => get(i, q) === undefined)) continue;
        quad(this.sidx, get, rs[a], rs[a + 1], j, j1);
      }
    }
    return this;
  }

  /** Ellipsoid (or a softly boxy one with e > 2) round a centre; rot: a THREE.Euler-like [x, y, z]. */
  blob(c, rx, ry, rz, hex, skin, { seg = 8, rings = 4, e = 2, rot = null, shadow = false } = {}) {
    const rows = [], m = rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null, v = new THREE.Vector3();
    for (let i = 0; i <= rings; i++) {
      const a = -Math.PI / 2 + Math.PI * i / rings, r = Math.cos(a) < 1e-6 ? 0 : Math.cos(a) ** (2 / e), y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / e), row = [];
      for (let j = 0; j < seg; j++) {
        const t = Math.PI * 2 * j / seg;
        v.set(r * rx * se(Math.cos(t), e), y * ry, r * rz * se(Math.sin(t), e));
        if (m) v.applyMatrix4(m);
        row.push([c[0] + v.x, c[1] + v.y, c[2] + v.z]);
      }
      rows.push(row);
    }
    return this.grid(rows, { wrap: true, col: hex, skin, shadow });
  }

  /** A tube along a list of centres with radii r (number or [across, thick]); pointed / rounded ends via radius 0. */
  tube(path, radii, hex, skin, { seg = 6, shadow = true, up = [0, 0, 1], hard = null } = {}) {
    const rows = path.map((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const d = norm(sub(b, a)) || [0, 1, 0];
      let u = norm(cross(d, up)) || [1, 0, 0];
      const w = cross(u, d), r = radii[i], ru = Array.isArray(r) ? r[0] : r, rw = Array.isArray(r) ? r[1] : r, row = [];
      for (let j = 0; j < seg; j++) {
        const t = Math.PI * 2 * j / seg, x = Math.cos(t) * ru, y = Math.sin(t) * rw;
        row.push([p[0] + u[0] * x + w[0] * y, p[1] + u[1] * x + w[1] * y, p[2] + u[2] * x + w[2] * y]);
      }
      return row;
    });
    return this.grid(rows, { wrap: true, col: hex, skin, shadow, hard });
  }

  /** Box with crisp edges, centre c, full size s, optional rotation (used for small hard props). */
  box(c, s, hex, skin = 0, { rot = null, shadow = false } = {}) {
    const m = rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null, v = new THREE.Vector3();
    const P = (x, y, z) => { v.set(x * s[0] / 2, y * s[1] / 2, z * s[2] / 2); if (m) v.applyMatrix4(m); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; };
    const F = [[[-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, 1], [1, 1, -1]],
      [[-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1]], [[-1, 1, 1], [1, 1, 1], [-1, 1, -1], [1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [-1, -1, 1], [1, -1, 1]]];
    for (const f of F) this.grid([[P(...f[0]), P(...f[1])], [P(...f[2]), P(...f[3])]], { col: hex, skin, inside: c, shadow });
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.skinned) {
      g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(this.sw, 4, true));
    }
    g.setIndex(new THREE.Uint16BufferAttribute(this.idx, 1));
    if (this.sidx.length) g.userData.shadowIndex = new THREE.Uint16BufferAttribute(this.sidx, 1);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** Signed power: turns cos / sin into a superellipse (e = 2 round, 4 boxy). */
export const se = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e);
/** Linear interpolation in a table of rows [key, a, b, ...] sorted by key; smooth (monotone cubic-ish) between rows. */
export function table(T, x, k) {
  if (x <= T[0][0]) return T[0][k];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) {
    const a = T[i - 1], b = T[i], h = b[0] - a[0], u = (x - a[0]) / h;
    const s = (p, q) => (q[k] - p[k]) / (q[0] - p[0] || 1);
    const d = s(a, b), m0 = i > 1 ? slope(s(T[i - 2], a), d) : d, m1 = i < T.length - 1 ? slope(d, s(b, T[i + 1])) : d;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1;
  }
  return T[T.length - 1][k];
}
const slope = (a, b) => (a * b <= 0 ? 0 : 2 * a * b / (a + b));
