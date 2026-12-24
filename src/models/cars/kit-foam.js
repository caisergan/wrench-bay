// Car-wash foam: one thick, lumpy sheet of suds, draped over the bare shell (not over mirrors, wings and other fittings).
// A grid of points is sampled on the skin (one wrap per station along the car, then down the nose and the tail) and pushed
// outwards in rounded heaps. Its hem dives under the paint, also well before every wheel arch, so no open edge is ever
// seen and no foam hangs in an arch. The colour attribute holds the shade in the creases.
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

/** The whole sheet at once. */
export function foamSkin(on, s) { const job = foamJob(on, s); let r; do r = job.next(); while (!r.done); return r.value; }
/** The same in about 35 small steps (a generator; its last value is the skin), so that no frame has to wait for it. */
export function* foamJob(on, s) {
  const pos = [], away = [], part = [], tint = [], tris = [];
  const shell = (t) => !t.fit, L = s.L / 2, rf = s.rf ?? s.r, arches = [[s.ax, rf], [s.axR, s.r]];
  // soft heaps
  const lumps = (p) => { const f = (k, o) => noise(p[0] * k + o, p[1] * k + 5, p[2] * k + 9); return smooth(0.22, 0.75, f(4.6, 3) * 0.62 + f(9, 31) * 0.38); };
  /** One foam point on the skin. e: 0 under the paint .. 1 full; thick: [least, most]. */
  const put = (h, e, thick, under = UNDER) => {
    const p = h.p, n = h.n, heap = lumps(p), t = lerp(-under, lerp(thick[0], thick[1], heap), e);
    const q = [clamp(p[0] + n[0] * t, -SIDE, SIDE), p[1] + n[1] * t, clamp(p[2] + n[2] * t, -END, END)];
    pos.push(...q); part.push(h.part); tint.push(0.8 + 0.2 * heap);
    away.push(...q.map((v, i) => v - p[i] + n[i] * under), noise(p[0] * 4 + 20, p[1] * 5, p[2] * 4));
    return pos.length / 3 - 1;
  };
  /** Join a grid of point numbers (null = hole). flip: the other winding. */
  const mesh = (g, flip) => {
    for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i].length; j++) {
      const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
      if (q.some((v) => v == null)) continue;
      if (flip) q.reverse();
      const d = (a, b) => Math.hypot(...[0, 1, 2].map((k) => pos[a * 3 + k] - pos[b * 3 + k]));
      if (d(q[0], q[2]) <= d(q[1], q[3])) tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else tris.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]);
    }
  };
  /** The shell at (u, v); beside a seam or a gap, the panel next to it. */
  const at = (dir, u, v) => {
    const which = dir === 'front' || dir === 'rear' ? null : shell;      // on the nose the suds lie on the grille and the plate, not behind them
    let best = null;
    for (const d of [0, 0.02, -0.02, 0.04, -0.04]) { const h = on.hit(dir, u, v + d, which); if (h && (!best || (dir === 'top' && h.p[1] > best.p[1] + 0.012))) { best = h; if (d) best.p = best.p.map((e, i) => (i === (dir === 'top' ? 2 : 1) ? v : e)); } }
    return best;
  };
  const min = s.foamMin ?? 0.3;      // half width of the narrowest place
  const half = (z) => { for (let x = 0.76; x > min; x -= 0.012) if (on.hit('top', x, z, shell)) return x; return min; };      // the car's half width seen from above
  // how far down the suds hang at z on a flank: ragged tongues, and never within 4 cm of a wheel arch. foamSeed: other tongues
  const hem = (z, sx) => {
    let y = s.sill + 0.05 + 0.3 * Math.pow(noise(z * 5.2 + 7 * sx, 2 + (s.foamSeed ?? 0), 5), 1.3);
    for (const [az, r] of arches) { const R = r + 0.1, d = Math.abs(z - az); if (d < R + 0.02) y = Math.max(y, r + Math.sqrt(Math.max(0, R * R - d * d)) + 0.01); }
    return y;
  };

  // one wrap per station along the car: up the right flank, over the hood / glass / roof / deck, down the left flank
  const NZ = 25, TOP = 13, FL = 5, Z = L - 0.045, ZA = s.foamZ?.[0] ?? -Z, ZB = s.foamZ?.[1] ?? Z, g = [];      // foamZ: the shell ends earlier than the car
  // across the car: evenly, but over an open bed one row of points lies on the edge of each rail, and on a tall box
  // (foamSide: two heights on its flanks) two rows climb the side wall
  const up = s.foamSide;
  const X = up ? [-1, -0.95, -0.9, -0.83, -0.5, -0.25, 0, 0.25, 0.5, 0.83, 0.9, 0.95, 1] : s.trunk?.bed ? [-1, -0.915, -0.84, -0.725, -0.48, -0.24, 0, 0.24, 0.48, 0.725, 0.84, 0.915, 1] : Array.from({ length: TOP }, (_, k) => k / (TOP - 1) * 2 - 1);
  for (let i = 0; i < NZ; i++) {
    const z = lerp(ZA, ZB, i / (NZ - 1)), w = half(z) - 0.045, row = [];
    const flank = (sx, k) => {      // k: 0 = the hem .. FL - 1 = just under the shoulder
      const edge = at('top', sx * w, z), yT = (edge ? edge.p[1] : s.yb) - 0.035, y0 = Math.min(hem(z, sx), yT - 0.02), y1 = Math.min(y0 + 0.045, yT);
      const h = at(sx > 0 ? 'left' : 'right', z, k === 0 ? y0 : lerp(y1, yT, (k - 1) / (FL - 2)));
      if (!h || Math.abs(h.p[0]) < w - 0.12) return null;
      return put(h, k === 0 || (yT - y0 < 0.05 && k < FL - 1) ? 0 : 1, k === 1 ? [0.03, 0.045] : [0.022, 0.05]);
    };
    for (let k = 0; k < FL; k++) row.push(flank(-1, k));
    for (let k = 0; k < TOP; k++) {
      const climb = up && (k === 1 || k === 2 || k === TOP - 2 || k === TOP - 3) && on.hit(k < 6 ? 'right' : 'left', z, up[k === 1 || k === TOP - 2 ? 0 : 1], shell);
      const h = climb && Math.abs(climb.p[0]) > 0.35 ? climb : at('top', X[k] * w, z), flat = h ? smooth(0.35, 0.9, h.n[1]) : 0;
      row.push(h && put(h, 1, [0.038 - 0.006 * flat, 0.07 + 0.035 * flat]));
    }
    for (let k = FL - 1; k >= 0; k--) row.push(flank(1, k));
    g.push(row);
    yield;
  }
  mesh(g, false);
  // nose and tail: the last wrap runs on down the bumper; at the corners it uses the flanks' own points, so nothing overlaps
  for (const [dir, row, z] of [['front', g[NZ - 1], ZB], ['rear', g[0], ZA]]) {
    const w = half(z) - 0.045, rows = [row.slice(FL, FL + TOP)], y1 = at('top', 0, z).p[1] - 0.05;
    for (let r = 1; r <= FL; r++, yield) rows.push(Array.from({ length: TOP }, (_, k) => {
      if (k === 0) return row[FL - r];
      if (k === TOP - 1) return row[FL + TOP - 1 + r];
      const u = X[k], low = s.sill + 0.09 + 0.24 * noise(u * 3.4 + 11, dir === 'front' ? 1 : 6, 3), h = at(dir, u * w, r === FL ? low : lerp(y1, low + 0.045, (r - 1) / (FL - 2)));
      return h && Math.abs(h.p[2]) > L - 0.3 ? put(h, r === FL ? 0 : 1, r === FL - 1 ? [0.028, 0.045] : [0.02, 0.05]) : null;
    }));
    mesh(rows, dir === 'rear');
  }
  // things that stand above the shell and catch suds too (a rear wing): [half width, z from, z to, thickness of the part,
  // height: the suds lie level there instead of following what is below (a roof rack)]
  for (const [w, z0, z1, thick, level] of s.foamOn ?? []) mesh(Array.from({ length: level ? 14 : 4 }, (_, j, rows = level ? 13 : 3) => Array.from({ length: 11 }, (_, i) => {
    const at01 = (i, n) => (level && i && i < n ? lerp(0.06, 0.94, (i - 1) / (n - 2)) : i / n);      // a level sheet has steep edges
    const x = lerp(-w, w, at01(i, 10)), z = lerp(z0, z1, at01(j, rows)), h = level ? { p: [x, level, z], n: [0, 1, 0], part: 'body' } : on.hit('top', x, z);
    return h && put(h, i === 0 || i === 10 || j === 0 || j === rows ? 0 : 1, [0.02, 0.055], thick);
  })), false);

  return new FoamSkin(pos, away, part, tint, tris);
}

/** The same face to layer() in build.js as a Skin: parts, and one cached geometry per list of parts. */
class FoamSkin {
  constructor(pos, away, part, tint, tris) {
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
      color: new THREE.BufferAttribute(new Uint8Array(tint.flatMap((v) => [v * v, v, Math.sqrt(v)].map((e) => Math.round(e * 255)))), 3, true), aFoam: new THREE.BufferAttribute(new Float32Array(away), 4),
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
