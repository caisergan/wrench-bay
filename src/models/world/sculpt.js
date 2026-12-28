// Sculpt: collects shapes into merged, smooth-shaded, vertex-coloured geometry (one mesh per layer and chunk).
// Every shape has its origin at its BOTTOM CENTRE, y up, and takes an options object `o` last:
//   ry rx rz   rotation about that origin           r, n    edge radius and segments (n = 1 already looks round)
//   open       faces to leave out: any of 'x' 'X' 'y' 'Y' 'z' 'Z' (small = the minus side; 'y' = bottom)
//   fade       darkens the shape towards its own bottom (0..1, default 0.1)
// `c` is a colour (0xrrggbb) or [bottom, top]. See README.md.
import * as THREE from 'three';
import { linear } from './color.js';
import { outline, roundPath } from './outline.js';

/** The shared material of everything built with the kit: matt, smooth, coloured per vertex. */
export const softMat = new THREE.MeshLambertMaterial({ vertexColors: true });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** What a shading function gets and changes: position, normal (both in the sculpt's own space) and the colour r g b. */
const V = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, r: 1, g: 1, b: 1 };
const HALF = Math.PI / 2;

class Bucket { constructor() { this.p = []; this.n = []; this.c = []; this.i = []; } }

export class Sculpt {
  /** chunk: split into world squares of this size (0 = one mesh). shades: shading functions for everything (shade.js). */
  constructor({ chunk = 0, shades = [] } = {}) {
    this.chunk = chunk; this.shades = [...shades]; this.buckets = new Map(); this.stack = [];
    this.mat = new THREE.Matrix4(); this.b = null; this.w = new THREE.Matrix4();
    this.y0 = 0; this.y1 = 1; this.fade = 0; this.lo = this.hi = null;
  }

  // ------------------------------------------------------------------ placing
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    this.stack.push(this.mat.clone());
    this.mat.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s)));
    return this;
  }
  pop() { this.mat = this.stack.pop(); return this; }
  /** Draw fn() in a moved frame. */
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { this.push(x, y, z, ry, s, rx, rz); fn(this); return this.pop(); }
  /** Draw fn() with extra shading functions on top (positions are in the sculpt's space, not the moved frame). */
  shaded(list, fn) { const n = this.shades.length; this.shades.push(...[].concat(list)); fn(this); this.shades.length = n; return this; }

  // ------------------------------------------------------------------ raw geometry (local coordinates of the shape)
  /** Start a shape at x, y, z. h = its height, used for two-tone colours and the fade. */
  begin(x, y, z, o, c, h = 1, fade = 0.1) {
    this.w.copy(this.mat);
    if (x || y || z || o?.rx || o?.ry || o?.rz) this.w.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o?.rx || 0, o?.ry || 0, o?.rz || 0)), _s.set(1, 1, 1)));
    const e = this.w.elements, key = this.chunk ? Math.floor(e[12] / this.chunk) + ',' + Math.floor(e[14] / this.chunk) : '';
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, b = new Bucket());
    this.b = b; this.h = h || 1; this.fade = o?.fade ?? fade;
    this.paint(c);
    this.sc = Math.hypot(e[0], e[1], e[2]) || 1;
    return this;
  }
  /** Change the colour of the vertices that follow. */
  paint(c) { if (Array.isArray(c)) { this.lo = linear(c[0]); this.hi = linear(c[1]); } else this.lo = this.hi = linear(c); return this; }
  vert(x, y, z, nx, ny, nz) {
    const e = this.w.elements, b = this.b, s = this.sc, t = Math.max(0, Math.min(1, y / this.h)), f = 1 - this.fade * (1 - t) * (1 - t);
    V.x = e[0] * x + e[4] * y + e[8] * z + e[12]; V.y = e[1] * x + e[5] * y + e[9] * z + e[13]; V.z = e[2] * x + e[6] * y + e[10] * z + e[14];
    V.nx = (e[0] * nx + e[4] * ny + e[8] * nz) / s; V.ny = (e[1] * nx + e[5] * ny + e[9] * nz) / s; V.nz = (e[2] * nx + e[6] * ny + e[10] * nz) / s;
    V.r = (this.lo[0] + (this.hi[0] - this.lo[0]) * t) * f; V.g = (this.lo[1] + (this.hi[1] - this.lo[1]) * t) * f; V.b = (this.lo[2] + (this.hi[2] - this.lo[2]) * t) * f;
    for (let i = 0; i < this.shades.length; i++) this.shades[i](V);
    b.p.push(V.x, V.y, V.z); b.n.push(V.nx, V.ny, V.nz); b.c.push(V.r, V.g, V.b);
    return b.p.length / 3 - 1;
  }
  tri(a, b, c) { this.b.i.push(a, b, c); }
  /** Corners counter-clockwise seen from outside. */
  quad(a, b, c, d) { this.b.i.push(a, b, c, a, c, d); }
  /** Join two rows of vertices with quads (row a below / left of row b); zero-length steps (hard edges) are skipped. */
  strip(a, b, closed = false) {
    const p = this.b.p, same = (i, j) => Math.abs(p[i * 3] - p[j * 3]) + Math.abs(p[i * 3 + 1] - p[j * 3 + 1]) + Math.abs(p[i * 3 + 2] - p[j * 3 + 2]) < 1e-6;
    for (let k = 0, n = a.length - (closed ? 0 : 1); k < n; k++) {
      const m = (k + 1) % a.length, lowSame = same(a[k], a[m]), topSame = same(b[k], b[m]);
      if (!lowSame && !(topSame && same(a[k], b[k]))) this.tri(a[k], a[m], topSame ? b[k] : b[m]);
      if (!topSame) { if (lowSame) this.tri(a[k], b[m], b[k]); else this.tri(a[k], b[m], b[k]); }
    }
  }

  // ------------------------------------------------------------------ shapes
  /** Rounded box w x h x d. 44 triangles closed, 30 without its bottom. o.taper = size of the top against the bottom. */
  box(w, h, d, c, x = 0, y = 0, z = 0, o = {}) {
    this.begin(x, y, z, o, c, h);
    const open = o.open ?? '', n = o.n ?? 1, r = Math.min(o.r ?? 0.03, w / 2.001, h / 2.001, d / 2.001), tp = o.taper ?? 1;
    const shut = [[!open.includes('x'), !open.includes('X')], [!open.includes('y'), !open.includes('Y')], [!open.includes('z'), !open.includes('Z')]];
    const half = [w / 2, h / 2, d / 2], sin = Array.from({ length: n + 1 }, (_, i) => Math.sin((i / n) * HALF));
    const ids = new Map();
    // corner s (three signs), step i j k (i + j + k = n) from the x face to the y face to the z face
    const at = (s, i, j, k) => {
      const key = (s[0] > 0) * 1 + (s[1] > 0) * 2 + (s[2] > 0) * 4 + i * 8 + j * 80 + k * 800;
      let v = ids.get(key);
      if (v !== undefined) return v;
      const q = [sin[i], sin[j], sin[k]], l = Math.hypot(...q);
      const N = q.map((a, ax) => (a / l) * s[ax]), P = N.map((a, ax) => (shut[ax][s[ax] > 0 ? 1 : 0] ? s[ax] * (half[ax] - r) + a * r : s[ax] * half[ax]));
      const t = tp === 1 ? 1 : 1 + (tp - 1) * ((P[1] + half[1]) / h);
      ids.set(key, v = this.vert(P[0] * t, P[1] + half[1], P[2] * t, N[0], N[1], N[2]));
      return v;
    };
    const step = (ax, v) => { const a = [0, 0, 0]; a[ax] = v; return a; };
    const flip = (s) => s[0] * s[1] * s[2] < 0;
    const face = (a, b, c2, d2, f) => (f ? this.quad(d2, c2, b, a) : this.quad(a, b, c2, d2));
    // six flat faces
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (!shut[ax][sg > 0 ? 1 : 0]) continue;
      const u = (ax + 1) % 3, v = (ax + 2) % 3, e = step(ax, n), g = (a, b) => { const s = [0, 0, 0]; s[ax] = sg; s[u] = a; s[v] = b; return at(s, ...e); };
      face(g(-1, -1), g(1, -1), g(1, 1), g(-1, 1), sg < 0);
    }
    if (r <= 0) return this;
    // twelve edges: between axes a and b, running along the third
    for (let ax = 0; ax < 3; ax++) {
      const a = (ax + 1) % 3, b = (ax + 2) % 3;
      for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
        if (!shut[a][sa > 0 ? 1 : 0] || !shut[b][sb > 0 ? 1 : 0]) continue;
        for (let k = 0; k < n; k++) {
          const g = (sx, q) => { const s = [0, 0, 0], e = [0, 0, 0]; s[ax] = sx; s[a] = sa; s[b] = sb; e[a] = n - q; e[b] = q; return at(s, ...e); };
          face(g(-1, k), g(1, k), g(1, k + 1), g(-1, k + 1), sa * sb > 0);
        }
      }
    }
    // eight corners
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      if (!shut[0][sx > 0 ? 1 : 0] || !shut[1][sy > 0 ? 1 : 0] || !shut[2][sz > 0 ? 1 : 0]) continue;
      const s = [sx, sy, sz], f = flip(s);
      const t = (A, B, C) => (f ? this.tri(A, C, B) : this.tri(A, B, C));
      for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) {
        const k = n - 1 - i - j;
        t(at(s, i + 1, j, k), at(s, i, j + 1, k), at(s, i, j, k + 1));
        if (k > 0) t(at(s, i + 1, j + 1, k - 1), at(s, i, j + 1, k), at(s, i + 1, j, k));
      }
    }
    return this;
  }

  /** Turned shape: profile [[radius, y, edgeRadius?], ...] from the bottom outside up to the top. */
  lathe(profile, c, x = 0, y = 0, z = 0, o = {}) {
    const h = Math.max(...profile.map((p) => p[1])), seg = o.seg ?? 12, pts = outline(profile, { closed: false, r: o.r ?? 0, n: o.n ?? 1 });
    this.begin(x, y, z, o, c, h);
    const sq = o.squash ?? 1, turn = o.turn ?? 0;
    let prev = null;
    for (const q of pts) {
      if (o.colors) this.paint(o.colors(q.y, q.x));
      const row = [];
      for (let k = 0; k < seg; k++) { const a = turn + (k / seg) * Math.PI * 2, s = Math.sin(a), u = Math.cos(a); row.push(this.vert(s * q.x, q.y, u * q.x * sq, s * q.nx, q.ny, u * q.nx)); }
      if (prev && Math.hypot(prev.q.x - q.x, prev.q.y - q.y) > 1e-6) this.strip(prev.row, row, true);
      prev = { row, q };
    }
    return this;
  }
  /** Cylinder with rounded rims, standing. o.open 'y' leaves the bottom out (default), '' closes it. */
  cyl(rTop, rBot, h, c, x = 0, y = 0, z = 0, o = {}) {
    const r = Math.min(o.r ?? 0.02, h / 2.01, rTop / 1.01 || 1), p = [];
    if (o.open !== undefined && !o.open.includes('y')) p.push([0, 0], [rBot, 0, r]); else p.push([rBot, 0]);
    if (o.open?.includes('Y')) p.push([rTop, h]); else if (rTop > 0) p.push([rTop, h, r], [0, h]); else p.push([0, h]);
    return this.lathe(p, c, x, y, z, o);
  }
  /** Lying cylinder / wheel: its axis along local x (axis 'x') or z ('z'), centre at x, y, z. */
  drum(r, len, c, x, y, z, o = {}) {
    const e = Math.min(o.r ?? 0.02, len / 2.01, r / 2), ax = o.axis ?? 'x';
    return this.at(x, y, z, 0, () => this.lathe([[0, -len / 2], [r, -len / 2, e], [r, len / 2, e], [0, len / 2]], c, 0, 0, 0, { fade: 0, ...o, rx: 0, rz: 0 }), 1, ax === 'z' ? HALF : 0, ax === 'x' ? -HALF : 0);
  }
  /** Ball, egg or pebble: radii rx, ry, rz, centre at x, y, z. detail 0 = 20, 1 = 80, 2 = 320 triangles. */
  ball(rx, ry, rz, c, x = 0, y = 0, z = 0, o = {}) {
    const g = icosphere(o.detail ?? 1), f = o.cut ?? -2, map = [];
    this.begin(x, y, z, o, c, 1, 0);
    const keep = new Uint8Array(g.p.length / 3);
    for (let i = 0; i < keep.length; i++) keep[i] = g.p[i * 3 + 1] >= f ? 1 : 0;
    const lo = this.lo, hi = this.hi, fade = o.fade ?? 0.16;
    this.fade = 0;
    for (let i = 0; i < keep.length; i++) {
      const a = g.p[i * 3], b = g.p[i * 3 + 1], d = g.p[i * 3 + 2], w = o.bump ? 1 + o.bump(a, b, d) : 1, l = Math.hypot(a / rx, b / ry, d / rz), t = b * 0.5 + 0.5, k = 1 - fade * (1 - t);
      if (lo !== hi || k !== 1) this.lo = this.hi = [0, 1, 2].map((q) => (lo[q] + (hi[q] - lo[q]) * t) * k);
      map.push(this.vert(a * rx * w, b * ry * w, d * rz * w, a / rx / l, b / ry / l, d / rz / l));
    }
    for (let i = 0; i < g.i.length; i += 3) if (keep[g.i[i]] || keep[g.i[i + 1]] || keep[g.i[i + 2]]) this.tri(map[g.i[i]], map[g.i[i + 1]], map[g.i[i + 2]]);
    return this;
  }
  /**
   * A 2D outline (counter-clockwise, x right, y up) pushed out from z = 0 to z = depth, with a rounded front edge.
   * o.back closes the back too, o.r = outline corners, o.bevel = front edge, o.holes = more outlines (clockwise),
   * o.flat = lie down: the outline's y becomes -z (up the screen) and the depth goes up.
   */
  extrude(pts, depth, c, x = 0, y = 0, z = 0, o = {}) {
    const flat = o.flat, bev = Math.min(o.bevel ?? 0.015, depth * 0.95), rings = [pts, ...(o.holes ?? [])].map((q) => outline(q, { r: o.r ?? 0, n: o.n ?? 1 }));
    const top = Math.max(...rings[0].map((q) => q.y));
    this.begin(x, y, z, o, c, flat ? depth : top || 1, flat ? 0 : 0.1);
    const put = (px, py, pz, a, b, d) => (flat ? this.vert(px, pz, -py, a, d, -b) : this.vert(px, py, pz, a, b, d));
    const caps = [];
    for (const ring of rings) {
      const inset = insetOf(ring, bev), wall = ring.map((q) => put(q.x, q.y, 0, q.nx, q.ny, 0)), edge = ring.map((q) => put(q.x, q.y, depth - bev, q.nx, q.ny, 0));
      this.strip(wall, edge, true);
      const cap = inset.map((q) => put(q[0], q[1], depth, 0, 0, 1));
      if (bev > 0) this.strip(edge, cap, true);
      caps.push({ cap, inset, ring });
    }
    const tri = (get, side) => {
      const uniq = caps.map((k) => dedupe(k, get)), f = THREE.ShapeUtils.triangulateShape(uniq[0].pts.map((q) => new THREE.Vector2(...q)), uniq.slice(1).map((u) => u.pts.map((q) => new THREE.Vector2(...q))));
      const all = uniq.flatMap((u) => u.ids);
      for (const [a, b, d] of f) if (side) this.tri(all[a], all[b], all[d]); else this.tri(all[a], all[d], all[b]);
    };
    tri((k) => ({ pts: k.inset, ids: k.cap }), true);
    if (o.back) { for (const k of caps) k.low = k.ring.map((q) => put(q.x, q.y, 0, 0, 0, -1)); tri((k) => ({ pts: k.ring.map((q) => [q.x, q.y]), ids: k.low }), false); }
    return this;
  }
  /** A round bar or hose along 3D points [x, y, z, bendRadius?]; o.sides (6), o.bend, o.bendN, o.closed, o.caps (true). */
  tube(path, r, c, x = 0, y = 0, z = 0, o = {}) {
    const pts = roundPath(path, o.bend ?? r * 2.5, o.bendN ?? 2, o.closed), sides = o.sides ?? 6, N = pts.length;
    this.begin(x, y, z, o, c, 1, 0);
    const T = [], v = (i) => pts[(i + N) % N], a = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion();
    for (let i = 0; i < N; i++) { const p = o.closed || i > 0 ? v(i - 1) : v(i), n = o.closed || i < N - 1 ? v(i + 1) : v(i); T.push(new THREE.Vector3(n[0] - p[0], n[1] - p[1], n[2] - p[2]).normalize()); }
    up.set(0, 1, 0); if (Math.abs(T[0].y) > 0.9) up.set(1, 0, 0);
    up.addScaledVector(T[0], -up.dot(T[0])).normalize();
    const rows = [];
    for (let i = 0; i < N; i++) {
      if (i) up.applyQuaternion(q.setFromUnitVectors(T[i - 1], T[i])).addScaledVector(T[i], -up.dot(T[i])).normalize();
      a.crossVectors(T[i], up);
      const row = [], [px, py, pz] = pts[i], rr = typeof r === 'function' ? r(i / (N - 1)) : r;
      for (let k = 0; k < sides; k++) { const g = (k / sides) * Math.PI * 2 + (o.turn ?? 0), s = Math.sin(g), u = Math.cos(g), nx = a.x * s + up.x * u, ny = a.y * s + up.y * u, nz = a.z * s + up.z * u; row.push(this.vert(px + nx * rr, py + ny * rr, pz + nz * rr, nx, ny, nz)); }
      if (i) this.strip(rows[i - 1], row, true);
      rows.push(row);
    }
    if (o.closed) this.strip(rows[N - 1], rows[0], true);
    else if (o.caps !== false) for (const [i, s] of [[0, -1], [N - 1, 1]]) {
      const ids = rows[i].map((k) => this.copy(k * 3, T[i].x * s, T[i].y * s, T[i].z * s));
      for (let k = 1; k < sides - 1; k++) if (s > 0) this.tri(ids[0], ids[k], ids[k + 1]); else this.tri(ids[0], ids[k + 1], ids[k]);
    }
    return this;
  }
  /** Copy a vertex (index * 3) with another normal given in the shape's space. */
  copy(w, nx, ny, nz) {
    const b = this.b, e = this.w.elements, s = this.sc;
    b.p.push(b.p[w], b.p[w + 1], b.p[w + 2]); b.c.push(b.c[w], b.c[w + 1], b.c[w + 2]);
    b.n.push((e[0] * nx + e[4] * ny + e[8] * nz) / s, (e[1] * nx + e[5] * ny + e[9] * nz) / s, (e[2] * nx + e[6] * ny + e[10] * nz) / s);
    return b.p.length / 3 - 1;
  }
  /**
   * Upright curtain: a line [[x, z, radius?], ...] on the floor, raised through the heights `ys`. Travelling towards +x it
   * faces +z; a closed line runs counter-clockwise seen from above. The base of ribbed and plain walls: a few heights
   * are enough to carry the baked gradients. o.tone(x, z, y) = factor on the colour (dark valleys between ribs).
   * o.raw: `line` is already an outline, [{ x, y: -z, nx, ny: -nz }].
   */
  curtain(line, ys, c, x = 0, y = 0, z = 0, o = {}) {
    const pts = o.raw ? line : outline(line.map((p) => [p[0], -p[1], ...p.slice(2)]), { closed: !!o.closed, r: o.r ?? 0, n: o.n ?? 1 });
    this.begin(x, y, z, o, c, ys[ys.length - 1], 0);
    let prev = null;
    for (const h of ys) {
      const row = pts.map((q) => this.toned(o.tone?.(q.x, -q.y, h) ?? 1, q.x, h, -q.y, q.nx, 0, -q.ny));
      if (prev) this.strip(prev, row, !!o.closed);
      prev = row;
    }
    return this;
  }
  toned(k, ...a) { const i = this.vert(...a) * 3, c = this.b.c; if (k !== 1) { c[i] *= k; c[i + 1] *= k; c[i + 2] *= k; } return i / 3; }
  /**
   * Moulding: a profile [[out, y, radius?], ...] (from bottom to top) swept along a floor path [[x, z], ...] with mitred
   * corners: cornices, copings, plinths, gutters, kerbs, boards. "Out" is +z when travelling towards +x.
   * o.shut = the profile is a closed ring (counter-clockwise), o.closed = the path is, o.step = cut long runs for shading.
   */
  mould(path, profile, c, x = 0, y = 0, z = 0, o = {}) {
    const prof = outline(profile, { closed: !!o.shut, r: o.r ?? 0, n: o.n ?? 1 }), N = path.length, segs = o.closed ? N : N - 1;
    const hi = Math.max(...profile.map((p) => p[1])), lo = Math.min(...profile.map((p) => p[1]));
    this.begin(x, y, z, o, c, Math.max(hi, hi - lo), o.fade ?? 0);
    const dirs = Array.from({ length: segs }, (_, i) => { const a = path[i], b = path[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; });
    // where the profile's "out" axis points at a path point: straight, or stretched along the mitre
    const mitre = (i, d) => {
      const p = o.closed || i > 0 ? dirs[(i + segs - 1) % segs] : d, q = o.closed || i < N - 1 ? dirs[i % segs] : d, a = [-p[1], p[0]], b = [-q[1], q[0]], k = 1 + a[0] * b[0] + a[1] * b[1];
      return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    };
    for (let i = 0; i < segs; i++) {
      const d = dirs[i], A = path[i], B = path[(i + 1) % N], ma = mitre(i, d), mb = mitre(o.closed ? (i + 1) % N : i + 1, d), cuts = Math.max(1, Math.round(d[2] / (o.step ?? 1e9)));
      let prev = null;
      for (let q = 0; q <= cuts; q++) {
        const t = q / cuts, row = prof.map((p) => {
          const px = (A[0] + ma[0] * p.x) * (1 - t) + (B[0] + mb[0] * p.x) * t, pz = (A[1] + ma[1] * p.x) * (1 - t) + (B[1] + mb[1] * p.x) * t;
          return this.vert(px, p.y, pz, -d[1] * p.nx, p.ny, d[0] * p.nx);
        });
        if (prev) this.strip(row, prev, !!o.shut);
        prev = row;
        const end = !o.closed && o.shut && o.caps !== false ? (i === 0 && q === 0 ? -1 : i === segs - 1 && q === cuts ? 1 : 0) : 0;
        if (end) {
          const u = dedupe({ prof, row }, () => ({ pts: prof.map((p) => [p.x, p.y]), ids: row })), ids = u.ids.map((k) => this.copy(k * 3, d[0] * end, 0, d[1] * end));
          for (const [e, f, g] of THREE.ShapeUtils.triangulateShape(u.pts.map((p) => new THREE.Vector2(...p)), [])) if (end > 0) this.tri(ids[e], ids[g], ids[f]); else this.tri(ids[e], ids[f], ids[g]);
        }
      }
    }
    return this;
  }
  /** Flat sheet w x d facing up, cut into nx x nz cells so that shading functions can draw soft gradients on it. */
  sheet(w, d, c, x = 0, y = 0, z = 0, o = {}) {
    const nx = o.nx ?? 1, nz = o.nz ?? 1;
    this.begin(x, y, z, o, c, 1, 0);
    let prev = null;
    for (let j = nz; j >= 0; j--) {
      const row = Array.from({ length: nx + 1 }, (_, i) => this.vert(-w / 2 + (i / nx) * w, 0, -d / 2 + (j / nz) * d, 0, 1, 0));
      if (prev) this.strip(prev, row);
      prev = row;
    }
    return this;
  }
  /** A flat outline on the ground, no sides (floor paint). pts as [x, z] with z down the screen. */
  flat(pts, c, x = 0, y = 0, z = 0, o = {}) {
    const ring = outline(pts.map((p) => [p[0], -p[1], ...p.slice(2)]), { r: o.r ?? 0, n: o.n ?? 3 }), u = dedupe({ ring }, (k) => ({ pts: k.ring.map((q) => [q.x, q.y]), ids: k.ring }));
    this.begin(x, y, z, o, c, 1, 0);
    const ids = u.pts.map(([a, b]) => this.vert(a, 0, -b, 0, 1, 0));
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(u.pts.map((q) => new THREE.Vector2(...q)), [])) this.tri(ids[a], ids[b], ids[d]);
    return this;
  }

  // ------------------------------------------------------------------ result
  get triangles() { let n = 0; for (const b of this.buckets.values()) n += b.i.length / 3; return n; }
  /** Geometries, one per chunk; empties the sculpt. */
  geometries() {
    const out = [];
    for (const b of this.buckets.values()) {
      if (!b.i.length) continue;
      const g = new THREE.BufferGeometry(), n = b.p.length / 3;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      out.push(g);
    }
    this.buckets.clear();
    return out;
  }
  /** One geometry (for cached props). */
  geometry() { return this.geometries()[0]; }
  /** Add the meshes to `parent`; returns how many. static = the world: matrices never change. */
  build(parent, mat = softMat, { cast = true, receive = true, still = true } = {}) {
    const gs = this.geometries();
    for (const g of gs) { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = receive; if (still) m.matrixAutoUpdate = false; parent.add(m); }
    return gs.length;
  }
}

/** Offsets of an outline moved inwards by b (one per point; points in one place move together). */
function insetOf(ring, b) {
  const N = ring.length, same = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 1e-6;
  return ring.map((q, i) => {
    const prev = ring[(i + N - 1) % N], next = ring[(i + 1) % N], o = same(q, prev) ? prev : same(q, next) ? next : null;
    if (!o) return [q.x - q.nx * b, q.y - q.ny * b];
    const k = 1 + q.nx * o.nx + q.ny * o.ny;
    return [q.x - ((q.nx + o.nx) / k) * b, q.y - ((q.ny + o.ny) / k) * b];
  });
}
/** Drop repeated points of a ring, keeping the vertex id of the first. */
function dedupe(k, get) {
  const { pts, ids } = get(k), out = { pts: [], ids: [] };
  pts.forEach((p, i) => { const l = out.pts[out.pts.length - 1]; if (!l || Math.abs(l[0] - p[0]) + Math.abs(l[1] - p[1]) > 1e-6) { out.pts.push(p); out.ids.push(ids[i]); } });
  const a = out.pts[0], z = out.pts[out.pts.length - 1];
  if (out.pts.length > 1 && Math.abs(a[0] - z[0]) + Math.abs(a[1] - z[1]) < 1e-6) { out.pts.pop(); out.ids.pop(); }
  return out;
}

const spheres = [];
function icosphere(d) {
  if (spheres[d]) return spheres[d];
  const g = new THREE.IcosahedronGeometry(1, 0), map = new Map(), p = [], idx = [];
  const add = (x, y, z) => { const l = Math.hypot(x, y, z), k = [x / l, y / l, z / l], key = k.map((v) => Math.round(v * 1e4)).join(); let i = map.get(key); if (i === undefined) { map.set(key, i = p.length / 3); p.push(...k); } return i; };
  const a = g.attributes.position;
  let tris = [];
  for (let i = 0; i < a.count; i += 3) tris.push([0, 1, 2].map((k) => add(a.getX(i + k), a.getY(i + k), a.getZ(i + k))));
  for (let s = 0; s < d; s++) {
    const next = [], mid = (i, j) => add((p[i * 3] + p[j * 3]) / 2, (p[i * 3 + 1] + p[j * 3 + 1]) / 2, (p[i * 3 + 2] + p[j * 3 + 2]) / 2);
    for (const [i, j, k] of tris) { const x = mid(i, j), y = mid(j, k), z = mid(k, i); next.push([i, x, z], [x, j, y], [z, y, k], [x, y, z]); }
    tris = next;
  }
  for (const t of tris) idx.push(...t);
  g.dispose();
  return (spheres[d] = { p, i: idx });
}
