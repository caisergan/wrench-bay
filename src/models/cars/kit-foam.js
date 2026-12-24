// Car-wash foam: one thick, lumpy sheet of suds, draped over the bare shell (not over mirrors, wings and other fittings).
// Five patches (top, both flanks, nose, tail) are sampled on the skin and pushed outwards by a noise field. Their borders
// dive under the paint, also well before every wheel arch, so no open edge is ever seen and no foam hangs in an arch.
// `position` holds the foam at full thickness; the shader (kit-town.js, KIND.foam) draws it back under the skin with the
// vector in `aFoam`, which is how it grows, thins out and slides off while it is rinsed.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './kit-mesh.js';

const UNDER = 0.03;                 // how far the borders lie below the paint
const SIDE = 0.744, END = 1.39;     // the car's box (1.5 x 2.8 m) minus a hair
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - i), v = f(y - j), w = f(z - k);
  const g = (a, b, c) => h3(i + a, j + b, k + c);
  return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w);
}

export function foamSkin(on, s) {
  const pos = [], away = [], part = [], tris = [];
  const shell = (t) => !t.fit, L = s.L / 2, rf = s.rf ?? s.r, arches = [[s.ax, rf], [s.axR, s.r]];
  const lumps = (p) => { const n = noise(p[0] * 7 + 3, p[1] * 7, p[2] * 7 + 9); return n * 0.75 + 0.25 * noise(p[0] * 15, p[1] * 15 + 5, p[2] * 15); };
  /** One foam point on the skin. e: 0 at the border (under the paint) .. 1; thick: [least, most]. */
  const put = (h, e, thick, under = UNDER) => {
    const p = h.p, n = h.n.slice(), k = smooth(0, 1, e), t = lerp(-under, thick[0] + (thick[1] - thick[0]) * Math.pow(lumps(p), 1.4) * 1.5, k);
    let q = p.map((v, i) => v + n[i] * t);
    q = [clamp(q[0], -SIDE, SIDE), q[1], clamp(q[2], -END, END)];
    const b = p.map((v, i) => v - n[i] * under);
    pos.push(...q); away.push(q[0] - b[0], q[1] - b[1], q[2] - b[2], noise(p[0] * 4 + 20, p[1] * 5, p[2] * 4)); part.push(h.part);
    return pos.length / 3 - 1;
  };
  /** nu x nv points; at(i, j) -> vertex index or null (hole). flip: the other winding. */
  const patch = (nu, nv, at, flip) => {
    const g = Array.from({ length: nu }, (_, i) => Array.from({ length: nv }, (_, j) => at(i, j)));
    for (let i = 0; i + 1 < nu; i++) for (let j = 0; j + 1 < nv; j++) {
      const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
      if (q.some((v) => v == null)) continue;
      if (flip) q.reverse();
      const d = (a, b) => Math.hypot(...[0, 1, 2].map((k) => pos[a * 3 + k] - pos[b * 3 + k]));
      if (d(q[0], q[2]) <= d(q[1], q[3])) tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else tris.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]);
    }
  };
  /** The skin at (u, v), or the nearest place towards the middle of the car that has any. */
  const find = (dir, u, v, cu, cv) => { for (let k = 1; k > 0.5; k -= 0.02) { const h = on.hit(dir, cu + (u - cu) * k, cv + (v - cv) * k, shell); if (h) return { ...h, moved: k < 0.999 }; } return null; };

  // the tops: hood, glass, roof, deck. Steep glass gets less than the flat roof
  const nz = 25, nx = 13, X = s.W / 2 + 0.03;
  patch(nx, nz, (i, j) => {
    const u = i / (nx - 1) * 2 - 1, v = j / (nz - 1) * 2 - 1, h = find('top', u * X, v * (L - 0.03), 0, 0);
    if (!h) return null;
    const flat = smooth(0.35, 0.9, h.n[1]), e = Math.min(smooth(1, 0.86, Math.abs(u)), smooth(1, 0.93, Math.abs(v))) * (h.moved ? 0 : 1);
    return put(h, e, [0.016 + 0.016 * flat, 0.05 + 0.055 * flat]);
  }, true);
  // the flanks: sheets that hang down to a ragged line, clear of the arches
  const mz = 24, my = 6;
  for (const sx of [1, -1]) {
    const line = (z) => s.sill + 0.07 + 0.2 * noise(z * 4.5 + 7 * sx, 2, 5);
    patch(mz, my, (i, j) => {
      let z = lerp(-L + 0.1, L - 0.1, i / (mz - 1)), y = lerp(s.sill + 0.03, s.yb + 0.045, j / (my - 1)), dead = false, gap = 9;
      for (const [az, r] of arches) {
        const R = r + 0.07, d = Math.hypot(z - az, y - r), f = d - R;
        if (f < 0.012) { if (f < -0.16) return null; const k = (R + 0.012) / (d || 1); z = az + (z - az) * k; y = r + (y - r) * k; dead = true; }
        gap = Math.min(gap, f);
      }
      if (y < s.sill + 0.015) { y = s.sill + 0.015; dead = true; }
      const h = find(sx > 0 ? 'left' : 'right', z, y, z * 0.9, s.yb - 0.1);
      if (!h || Math.abs(h.p[0]) < s.W / 2 - 0.22) return null;
      const e = dead || h.moved ? 0 : Math.min(smooth(0.03, 0.13, gap), smooth(-0.04, 0.09, y - line(z)), smooth(L - 0.1, L - 0.22, Math.abs(z)));
      return put(h, e, [0.02, 0.05]);
    }, sx > 0);
  }
  // nose and tail
  for (const dir of ['front', 'rear']) {
    const nu = 11, nv = 5;
    patch(nu, nv, (i, j) => {
      const u = i / (nu - 1) * 2 - 1, y = lerp(s.sill + 0.08, s.yb - 0.02, j / (nv - 1)), h = find(dir, u * (s.W / 2 - 0.02), y, 0, s.yb - 0.2);
      if (!h) return null;
      const low = s.sill + 0.12 + 0.18 * noise(u * 3 + 11, dir === 'front' ? 1 : 6, 3);
      return put(h, h.moved ? 0 : Math.min(smooth(1, 0.8, Math.abs(u)), smooth(-0.03, 0.1, y - low)), [0.018, 0.05]);
    }, dir === 'rear');
  }
  // things that stand above the shell and catch suds too (a rear wing): [half width, z from, z to, thickness of the part]
  for (const [w, z0, z1, thick] of s.foamOn ?? []) patch(10, 4, (i, j) => {
    const u = i / 9 * 2 - 1, v = j / 3, h = on.hit('top', u * w, lerp(z0, z1, v));
    return h && put(h, Math.min(smooth(1, 0.8, Math.abs(u)), v === 0 || v === 1 ? 0 : 1), [0.02, 0.055], thick);
  }, true);

  return new FoamSkin(pos, away, part, tris);
}

/** The same face to layer() in build.js as a Skin: parts, and one cached geometry per list of parts. */
class FoamSkin {
  constructor(pos, away, part, tris) {
    // smooth normals over the lumps
    const nor = new Float32Array(pos.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    this.index = new Map();
    for (const t of tris) {
      a.fromArray(pos, t[0] * 3); b.fromArray(pos, t[1] * 3).sub(a); c.fromArray(pos, t[2] * 3).sub(a); b.cross(c);
      if (b.lengthSq() < 1e-14) continue;
      for (const v of t) { nor[v * 3] += b.x; nor[v * 3 + 1] += b.y; nor[v * 3 + 2] += b.z; }
      const p = part[t[0]] === part[t[1]] || part[t[0]] === part[t[2]] ? part[t[0]] : part[t[1]];
      if (!this.index.has(p)) this.index.set(p, []);
      this.index.get(p).push(...t);
    }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    this.attrs = {
      position: new THREE.BufferAttribute(new Float32Array(pos), 3), normal: new THREE.BufferAttribute(nor, 3),
      color: new THREE.BufferAttribute(new Uint8Array(pos.length).fill(255), 3, true), aFoam: new THREE.BufferAttribute(new Float32Array(away), 4),
    };
    this.geos = new Map();
  }
  has(part) { return this.index.has(part); }
  geometry(pal, parts) {
    const key = parts.join();
    let g = this.geos.get(key);
    if (!g) {
      g = new THREE.BufferGeometry();
      for (const k in this.attrs) g.setAttribute(k, this.attrs[k]);
      g.setIndex(parts.flatMap((p) => this.index.get(p) ?? []));
      g.computeBoundingSphere();
      this.geos.set(key, g);
    }
    return g;
  }
}
