// Mesh kit for the new cars (also meant for the tow truck and the traffic).
//
//   Kit    collects triangles: position, colour role, surface (paint, glass, rubber ...), part (body, hood, door ...).
//   Skin   the finished result: smooth normals with creases, shared vertex buffers, one index list per part.
//
// Colour roles: a vertex stores WHICH colour it has ('paint', a darker 'paint', a fixed hex ...), not the colour itself.
// One Skin per type serves every paint: a new colour only needs a new colour buffer.
// Parts: a door is drawn inside the body mesh while it is shut (no extra draw call) and as its own mesh while it moves.
// Both share the vertex buffers, only the index list differs.
// Shadow stand-in: a skin may carry a low-poly solid that is drawn into the shadow map instead of the real surface
// (setShadow + shadowMesh); it sits a little inside the body, so the body never shades itself in blotches.
import * as THREE from 'three';

// ---------------------------------------------------------------- colour roles
const roles = [];
const roleKeys = new Map(), plains = new Map();       // plains: just a colour, asked for again and again
class Role { constructor(base, mul, mix, to) { this.base = base; this.mul = mul; this.mix = mix; this.to = to; this.id = roles.length; } }
/** A colour: base = hex number or a palette name ('paint', 'roof' ...), mixed `mix` towards `to`, then times `mul`. */
export function role(base, mul = 1, mix = 0, to = 0xffffff) {
  if (base instanceof Role) return base;
  const plain = mul === 1 && mix === 0 && to === 0xffffff; if (plain && plains.has(base)) return plains.get(base);
  const key = `${base}|${mul}|${mix}|${to}`;
  let r = roleKeys.get(key);
  if (!r) { r = new Role(base, mul, mix, to); roles.push(r); roleKeys.set(key, r); }
  if (plain) plains.set(base, r);
  return r;
}
const _c = new THREE.Color(), _c2 = new THREE.Color();
function resolveRole(r, pal) {
  _c.set(typeof r.base === 'number' ? r.base : pal[r.base] ?? (isPaint(r.base) ? pal.paint : 0xff00ff));
  if (r.mix) _c.lerp(_c2.set(typeof r.to === 'number' ? r.to : pal[r.to] ?? 0xffffff), r.mix);
  return _c.multiplyScalar(r.mul);
}

// ---------------------------------------------------------------- surfaces: [clear coat, mirror, glow] 0..255
export const SURF = {
  matte: [0, 0, 0], rubber: [14, 0, 0], plastic: [60, 0, 0], paint: [150, 0, 0], glass: [235, 0, 0], lens: [200, 0, 40],
  chrome: [60, 190, 0], satin: [90, 70, 0], glow: [0, 0, 255],
};
const surfNames = Object.keys(SURF);
/** aSurf.w, read by the town material (kit-town.js): how much of the car's paint a vertex shows. 0 = none (glass, chrome,
 *  rubber), 8 = behind a door or the hood (no mud, no paper), 18 = a factory stripe, 40 = a second paint colour
 *  (roles 'roof' and 'paint2': masked in the booth, but it rusts and takes racing stripes), 255 = plain paint, less = a darker
 *  shade of it (seams, arch lips). */
const INSIDE = new Set(['cabin', 'bay', 'rod', 'hoodX', 'doorLX', 'doorRX', 'trimL', 'trimR', 'tub']);
const isPaint = (b) => b === 'paint' || (typeof b === 'string' && b.startsWith('paint:'));      // 'paint:door' = one panel of the paint: a palette may give it another colour (primer)
const paintByte = (r, part) => (isPaint(r.base) ? Math.round(255 * Math.min(1, r.mul)) : r.base === 'stripe' ? 18 : r.base === 'roof' || r.base === 'paint2' ? 40 : INSIDE.has(part) ? 8 : 0);

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3();

export class Kit {
  /** part / surf / sg given here or with set() apply to everything added after it. */
  constructor() {
    this.tris = [];
    this.part = 'body'; this.surf = 'paint'; this.sg = 0; this.lay = false;     // lay: a decal lying on another surface
    this.flip = false; this.mats = []; this.m = null;
  }
  set(o) { Object.assign(this, o); return this; }
  /** Run fn with some settings, then put the old ones back. */
  with(o, fn) {
    const old = {};
    for (const k in o) { old[k] = this[k]; this[k] = o[k]; }
    fn(this);
    Object.assign(this, old);
    return this;
  }
  /** fn authors the car's left side (x > 0); it runs a second time mirrored. fn(sx) gets +1 / -1. */
  mirror(fn) {
    fn(1);
    this.flip = !this.flip;
    fn(-1);
    this.flip = !this.flip;
    return this;
  }
  /** Local frame for the parts added inside fn: position + rotation (XYZ order), optional uniform scale. */
  at(x, y, z, rx, ry, rz, fn, scale = 1) {
    const m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(scale, scale, scale));
    if (this.m) m.premultiply(this.m);
    this.mats.push(this.m);
    this.m = m;
    fn(this);
    this.m = this.mats.pop();
    return this;
  }
  /** Local frame from a point and a normal (local +z looks along the normal, +y stays as upright as it can). */
  onto(p, n, fn, roll = 0) {
    const z = new THREE.Vector3(...n).normalize();
    const up = Math.abs(z.y) > 0.9 ? new THREE.Vector3(0, 0, z.y > 0 ? -1 : 1) : new THREE.Vector3(0, 1, 0);
    const x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(p[0], p[1], p[2]);
    if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
    if (this.m) m.premultiply(this.m);
    this.mats.push(this.m); this.m = m;
    fn(this);
    this.m = this.mats.pop();
    return this;
  }

  _p(p) {
    if (this.m) { _v.set(p[0], p[1], p[2]).applyMatrix4(this.m); p = [_v.x, _v.y, _v.z]; }
    return this.flip ? [-p[0], p[1], p[2]] : p;
  }
  /** cols: one colour, or one per corner. n: three fixed normals (else they are worked out in finish()). */
  tri(a, b, c, cols, n = null) {
    a = this._p(a); b = this._p(b); c = this._p(c);
    let r = Array.isArray(cols) ? cols.map((x) => role(x).id) : null;
    if (!r) { const id = role(cols).id; r = [id, id, id]; }
    if (this.flip) { [b, c] = [c, b]; r = [r[0], r[2], r[1]]; if (n) n = [n[0], n[2], n[1]].map((v) => [-v[0], v[1], v[2]]); }
    const cr = cross(sub(b, a), sub(c, a)), len = Math.hypot(...cr);
    if (!(len > 2e-7)) return this;       // no area: skip
    this.tris.push({ p: [a, b, c], r, n, fn: [cr[0] / len, cr[1] / len, cr[2] / len], area: len / 2, surf: this.surf, part: this.part, sg: this.sg, lay: this.lay });
    return this;
  }
  /** a b c d counter-clockwise seen from outside; split along the shorter diagonal. */
  quad(a, b, c, d, cols, n = null) {
    const k = Array.isArray(cols) ? cols : [cols, cols, cols, cols];
    const nn = (i, j, l) => (n ? [n[i], n[j], n[l]] : null);
    if (d2(a, c) <= d2(b, d) + 1e-9) { this.tri(a, b, c, [k[0], k[1], k[2]], nn(0, 1, 2)); this.tri(a, c, d, [k[0], k[2], k[3]], nn(0, 2, 3)); }
    else { this.tri(a, b, d, [k[0], k[1], k[3]], nn(0, 1, 3)); this.tri(b, c, d, [k[1], k[2], k[3]], nn(1, 2, 3)); }
    return this;
  }
  /** Convex polygon, counter-clockwise seen from outside. */
  fan(pts, col) { for (let i = 1; i + 1 < pts.length; i++) this.tri(pts[0], pts[i], pts[i + 1], col); return this; }

  /** Box of w x h x d centred on (x, y, z), its edges cut by `ch` (0 = sharp). */
  box(w, h, d, col, x = 0, y = 0, z = 0, ch = 0) {
    const X = w / 2, Y = h / 2, Z = d / 2;
    ch = Math.min(ch, X * 0.98, Y * 0.98, Z * 0.98);
    const v = (sx, sy, sz, ax) => [x + sx * (X - (ax === 0 ? 0 : ch)), y + sy * (Y - (ax === 1 ? 0 : ch)), z + sz * (Z - (ax === 2 ? 0 : ch))];
    const face = (ax, s) => {
      const u = (ax + 1) % 3, w2 = (ax + 2) % 3;
      const pt = (a, b) => { const q = [0, 0, 0]; q[ax] = s; q[u] = a; q[w2] = b; return v(q[0], q[1], q[2], ax); };
      const f = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)];
      if (s < 0) f.reverse();
      this.quad(...f, col);
    };
    for (const ax of [0, 1, 2]) for (const s of [1, -1]) face(ax, s);
    if (!ch) return this;
    for (const ax of [0, 1, 2]) {      // edges along ax
      const u = (ax + 1) % 3, w2 = (ax + 2) % 3;
      for (const su of [1, -1]) for (const sw of [1, -1]) {
        const pt = (e, onU) => { const q = [0, 0, 0]; q[ax] = e; q[u] = su; q[w2] = sw; return v(q[0], q[1], q[2], onU ? u : w2); };
        const f = [pt(-1, true), pt(1, true), pt(1, false), pt(-1, false)];
        if (su * sw > 0) f.reverse();
        this.quad(...f, col);
      }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const f = [v(sx, sy, sz, 0), v(sx, sy, sz, 1), v(sx, sy, sz, 2)];
      if (sx * sy * sz < 0) f.reverse();
      this.tri(...f, col);
    }
    return this;
  }

  /** Surface of revolution about a local axis ('x' | 'y' | 'z') through (x, y, z).
   *  prof: [[radius, along, col?], ...]; walking along it the outside lies to the left of the way +along at +radius. */
  lathe(prof, col, x = 0, y = 0, z = 0, axis = 'y', seg = 12, { from = 0, to = Math.PI * 2, colAt = null } = {}) {
    const put = (r, h, a) => {
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      return axis === 'y' ? [x + s, y + h, z + c] : axis === 'x' ? [x + h, y + c, z + s] : [x + c, y + s, z + h];
    };
    const full = to - from > Math.PI * 2 - 1e-6;
    for (let i = 0; i < seg; i++) {
      const a0 = from + (to - from) * i / seg, a1 = full && i === seg - 1 ? from : from + (to - from) * (i + 1) / seg;
      for (let k = 0; k + 1 < prof.length; k++) {
        const [r0, h0] = prof[k], [r1, h1] = prof[k + 1];
        const cl = colAt ? colAt(i, k) : prof[k][2] ?? col;
        const A = put(r0, h0, a0), B = put(r0, h0, a1), C = put(r1, h1, a1), D = put(r1, h1, a0);
        if (r0 < 1e-6) this.tri(A, C, D, cl);
        else if (r1 < 1e-6) this.tri(A, B, C, cl);
        else this.quad(A, B, C, D, cl);
      }
    }
    return this;
  }
  /** Closed cylinder of radius r0 (low end) / r1 (high end), centred, length h along `axis`, edges cut by ch. */
  cyl(r0, r1, h, col, x = 0, y = 0, z = 0, axis = 'y', seg = 12, ch = 0, caps = [true, true]) {
    const p = [], H = h / 2;
    if (caps[0]) p.push([0, -H]);
    if (ch) p.push([r0 - ch, -H], [r0, -H + ch], [r1, H - ch], [r1 - ch, H]); else p.push([r0, -H], [r1, H]);
    if (caps[1]) p.push([0, H]);
    return this.lathe(p, col, x, y, z, axis, seg);
  }
  /** Round bar through 3D points. */
  tube(pts, r, col, seg = 6) {
    const ring = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = new THREE.Vector3().crossVectors(Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), t).normalize();
      const w = new THREE.Vector3().crossVectors(t, u);
      return Array.from({ length: seg }, (_, k) => {
        const an = k / seg * Math.PI * 2, c = Math.cos(an) * r, s = Math.sin(an) * r;
        return [p[0] + u.x * c + w.x * s, p[1] + u.y * c + w.y * s, p[2] + u.z * c + w.z * s];
      });
    });
    for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < seg; k++) {
      const n = (k + 1) % seg;
      this.quad(ring[i][k], ring[i][n], ring[i + 1][n], ring[i + 1][k], col);
    }
    this.fan(ring[0].slice().reverse(), col); this.fan(ring[ring.length - 1], col);
    return this;
  }
  /** Convex outline in a local plane (counter-clockwise, x right / y up seen from +z), pushed out to z = depth with an
   *  edge cut of ch: badges, lamps, buttons, plates. */
  puck(pts, depth, col, { ch = 0, side = null, z = 0 } = {}) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
    const shrink = (p) => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1, k = Math.max(0, 1 - ch * 1.2 / l); return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; };
    const base = pts.map((p) => [p[0], p[1], z]), top = pts.map((p) => [p[0], p[1], z + depth - ch]);
    const cap = ch ? pts.map((p) => { const s = shrink(p); return [s[0], s[1], z + depth]; }) : top;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.quad(base[i], base[j], top[j], top[i], side ?? col);
      if (ch) this.quad(top[i], top[j], cap[j], cap[i], col);
    }
    return this.fan(cap, col);
  }

  /** Normals, vertex sharing, index lists per part. crease: degrees; faces meeting flatter than this shade smoothly. */
  finish({ crease = 52 } = {}) { return new Skin(this.tris, Math.cos(THREE.MathUtils.degToRad(crease))); }
}

/** Rounded rectangle outline for puck(), centred, counter-clockwise. */
export function rrect(w, h, r, seg = 2) {
  const out = [], X = w / 2 - r, Y = h / 2 - r;
  for (const [cx, cy, a0] of [[X, -Y, -Math.PI / 2], [X, Y, 0], [-X, Y, Math.PI / 2], [-X, -Y, Math.PI]]) {
    for (let i = 0; i <= seg; i++) { const a = a0 + (Math.PI / 2) * (i / seg); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  return out;
}
export const ngon = (r, n, ry = r, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * ry]; });

const Q = 5e4;   // positions closer than 0.02 mm are one point
/** Is triangle a b c of the list P without area (closer than 0.06 mm)? */
function flatTri(P, a, b, c) {
  if (a === b || b === c || a === c) return true;
  a *= 3; b *= 3; c *= 3;
  const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2];
  return Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) < 4e-9;
}
/** Numbers things that are told apart by three whole numbers (a hash table in one block: a car type asks it 50,000 times). */
class Numbers {
  constructor(most) { let n = 64; while (n < most * 2) n *= 2; this.mask = n - 1; this.slot = new Int32Array(n).fill(-1); this.key = new Int32Array(most * 3); this.count = 0; }
  /** The number of (x, y, z); a new one gets the next number, and `fresh` says so. */
  of(x, y, z) {
    const { key, slot, mask } = this; x |= 0; y |= 0; z |= 0;
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ (h >>> 15)) & mask;
    for (let i = slot[h]; i >= 0; i = slot[h = (h + 1) & mask]) if (key[i * 3] === x && key[i * 3 + 1] === y && key[i * 3 + 2] === z) { this.fresh = false; return i; }
    const n = this.count++; slot[h] = n; key[n * 3] = x; key[n * 3 + 1] = y; key[n * 3 + 2] = z; this.fresh = true;
    return n;
  }
}

export class Skin {
  constructor(tris, cosCrease) {
    this.tris = tris;
    this.shadow = null;
    const N = tris.length, points = new Numbers(N * 3), at = new Int32Array(N * 3), meet = [];       // at: the point under each corner; meet: the faces at a point
    for (let j = 0; j < N; j++) for (let i = 0; i < 3; i++) {
      const p = tris[j].p[i], k = at[j * 3 + i] = points.of(Math.round(p[0] * Q), Math.round(p[1] * Q), Math.round(p[2] * Q));
      if (points.fresh) meet.push([]);
      if (!tris[j].n) meet[k].push(tris[j]);
    }
    // normals: every face meeting at the point below the crease angle, weighted by area. Big faces keep their direction
    // and the narrow bevels take the bend, so a two-triangle edge cut already looks round.
    for (let j = 0; j < N; j++) {
      const t = tris[j], n = [null, null, null], [fx, fy, fz] = t.fn;
      if (t.n) continue;
      for (let i = 0; i < 3; i++) {
        const l = meet[at[j * 3 + i]]; let x = 0, y = 0, z = 0;
        for (let q = 0; q < l.length; q++) {
          const o = l[q], f = o.fn;
          if (o.sg !== t.sg || f[0] * fx + f[1] * fy + f[2] * fz < cosCrease) continue;
          x += f[0] * o.area; y += f[1] * o.area; z += f[2] * o.area;
        }
        const d = Math.hypot(x, y, z) || 1;
        n[i] = [x / d, y / d, z / d];
      }
      t.n = n;
    }
    const seen = new Numbers(N * 3), pos = [], nor = [], rol = [], srf = [], whole = (v) => (Math.round(v * 100) + 512) & 1023;
    this.index = new Map();     // part -> [vertex, ...]
    for (let j = 0; j < N; j++) {
      const t = tris[j];
      let ix = this.index.get(t.part);
      if (!ix) this.index.set(t.part, ix = []);
      const s = SURF[t.surf], sk = surfNames.indexOf(t.surf), v = [0, 0, 0];
      for (let i = 0; i < 3; i++) {
        const n = t.n[i], p = t.p[i], r = t.r[i], w = paintByte(roles[r], t.part);
        v[i] = seen.of(at[j * 3 + i], (whole(n[0]) << 20) | (whole(n[1]) << 10) | whole(n[2]), r * 8192 + (sk + 1) * 256 + w);
        if (seen.fresh) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); rol.push(r); srf.push(s[0], s[1], s[2], w); }
      }
      if (!flatTri(pos, v[0], v[1], v[2])) ix.push(v[0], v[1], v[2]);      // else a sliver of a decal: its corners fell onto one point or line
    }
    this.pos = pos; this.nor = nor; this.rol = rol; this.srf = srf;
    this.attrs = null; this.colors = new Map(); this.lists = new Map(); this.geos = new Map();
  }
  /** Low-poly closed solid for the shadow map: another Kit's triangles (positions only). */
  setShadow(kit) {
    this.shadowIndex = [];
    for (const t of kit.tris) for (const p of t.p) {
      this.shadowIndex.push(this.pos.length / 3);
      this.pos.push(...p); this.nor.push(0, 1, 0); this.rol.push(0); this.srf.push(0, 0, 0, 0);
    }
    return this;
  }
  count(parts) { let n = 0; for (const p of parts) n += (this.index.get(p)?.length ?? 0) / 3; return n; }
  has(part) { return this.index.has(part); }

  /** The geometry for a palette ({ paint, roof ... }) showing the given parts. Cached; shares all buffers. */
  geometry(pal, parts) {
    const pk = Object.values(pal).join(), lk = parts.join(), key = `${pk}|${lk}`;
    let g = this.geos.get(key);
    if (g) return g;
    if (!this.attrs) {
      this.attrs = {
        position: new THREE.BufferAttribute(new Float32Array(this.pos), 3),
        normal: new THREE.BufferAttribute(new Float32Array(this.nor), 3),
        aSurf: new THREE.BufferAttribute(new Uint8Array(this.srf), 4, true),
      };
      this.shadowAttr = this.shadowIndex ? new THREE.BufferAttribute(new Uint16Array(this.shadowIndex), 1) : null;
    }
    let col = this.colors.get(pk);
    if (!col) {
      const arr = new Float32Array(this.rol.length * 3), done = new Map();
      for (let i = 0; i < this.rol.length; i++) {
        let c = done.get(this.rol[i]);
        if (!c) { const k = resolveRole(roles[this.rol[i]], pal); done.set(this.rol[i], c = [k.r, k.g, k.b]); }
        arr.set(c, i * 3);
      }
      this.colors.set(pk, col = new THREE.BufferAttribute(arr, 3));
    }
    let list = this.lists.get(lk);
    if (!list) {
      const ix = [];
      for (const p of parts) { const l = this.index.get(p); if (l) for (const v of l) ix.push(v); }
      this.lists.set(lk, list = new THREE.BufferAttribute(new Uint16Array(ix), 1));
      // bounds of what this list draws, not of the whole shared buffer
      const box = list.box = new THREE.Box3();
      for (const v of ix) box.expandByPoint(_v.fromArray(this.pos, v * 3));
      list.sphere = box.getBoundingSphere(new THREE.Sphere());
    }
    g = new THREE.BufferGeometry();
    for (const k in this.attrs) g.setAttribute(k, this.attrs[k]);
    g.setAttribute('color', col);
    g.setIndex(list);
    g.boundingBox = list.box; g.boundingSphere = list.sphere;
    if (this.shadowAttr && parts.includes('body')) {
      g.userData.shadowIndex = this.shadowAttr;
      g.userData.shadowTriangles = this.shadowAttr.count / 3;
    }
    g.userData.parts = lk;
    this.geos.set(key, g);
    return g;
  }
}

// The shadow map draws the stand-in: three hands us the geometry right before and after its depth pass, so we swap the
// index list for that one draw. No extra mesh and no extra draw call.
function toShadow(r, o, c, sc, geometry) { const u = geometry.userData; if (u.shadowIndex) { u.mainIndex = geometry.index; geometry.index = u.shadowIndex; } }
function fromShadow(r, o, c, sc, geometry) { const u = geometry.userData; if (u.shadowIndex) geometry.index = u.mainIndex; }
/** Give a mesh whose geometry may carry a shadow stand-in the two hooks that use it. */
export function shadowMesh(mesh) { mesh.onBeforeShadow = toShadow; mesh.onAfterShadow = fromShadow; return mesh; }
