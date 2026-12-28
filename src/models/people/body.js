// The body: trunk, arms, mitten hands, legs, shoes. `Body` wraps a Mesher with the surfaces clothes are laid on, so an
// outfit says where its panels sit ("on the front, 8 mm off the trunk") and never repeats the body's measurements.
// Heights are AUTHORED for the standard adult (hips 0.52, chest 0.80, shoulders 0.925, neck 0.985) and mapped to the build.
import { B } from './skeleton.js';
import { se, table } from './mesher.js';
import { clamp, shade } from './util.js';

//             y      half width, half depth, centre z
const TRUNK = [[0.42, 0.05, 0.05, 0], [0.455, 0.14, 0.098, 0], [0.51, 0.176, 0.126, 0], [0.6, 0.186, 0.138, 0.004], [0.7, 0.189, 0.138, 0.006],
  [0.8, 0.194, 0.132, 0.002], [0.88, 0.19, 0.119, 0], [0.935, 0.16, 0.1, -0.002], [0.97, 0.1, 0.078, -0.002], [0.992, 0.06, 0.057, 0]];
// body shapes: factors on [y, width, depth] so people differ in more than colour
const SHAPES = [
  [[0.4, 1, 1], [1, 1, 1]],                                                                        // 0 regular
  [[0.45, 0.96, 0.98], [0.64, 0.97, 0.96], [0.86, 1.07, 1.03], [0.95, 1.05, 1]],                   // 1 broad shoulders
  [[0.45, 1.02, 1.03], [0.56, 1.02, 1.02], [0.7, 0.86, 0.88], [0.82, 0.93, 0.98], [0.95, 0.92, 0.95]],  // 2 waisted
  [[0.45, 1.03, 1.04], [0.62, 1.09, 1.2], [0.74, 1.05, 1.13], [0.86, 0.99, 1.02], [0.95, 1, 1]],   // 3 round belly
];
const TRUNK_E = 2.5;                                    // superellipse of the trunk's cross section
export const SEG = 12;

export class Body {
  constructor(m, p) {
    this.m = m; this.p = p;
    this.shape = SHAPES[p.shape] || SHAPES[0];
    this.skinTrunk = (q) => trunkWeights(0.52 + (q[1] - p.hipY) / p.trunk);
  }
  /** Half width / half depth / centre z of the trunk at authored height y, o metres outside the skin. */
  trunk(y, o = 0) {
    const g = this.p.girth, s = this.shape;
    return [table(TRUNK, y, 1) * g * table(s, y, 1) + o, table(TRUNK, y, 2) * (0.35 + 0.65 * g) * table(s, y, 2) + o, table(TRUNK, y, 3)];
  }
  /** Point on the trunk: angle a (0 = front, + towards the left arm), authored height y, offset o. */
  at(a, y, o = 0) {
    const [w, d, z] = this.trunk(y, o);
    return [w * se(Math.sin(a), TRUNK_E), this.p.t(y), z + d * se(Math.cos(a), TRUNK_E)];
  }
  /** Point on the front (side 1) or back (-1) of the trunk at a given x (standard adult metres). */
  face(x, y, o = 0, side = 1) {
    const [w, d, z] = this.trunk(y, o), X = x * this.p.girth, k = Math.min(1, Math.abs(X) / w);
    return [X, this.p.t(y), z + side * d * (1 - k ** TRUNK_E) ** (1 / TRUNK_E)];
  }
  /** Ring of the trunk. */
  ring(y, o = 0, seg = SEG) { const r = []; for (let j = 0; j < seg; j++) r.push(this.at(Math.PI * 2 * j / seg, y, o)); return r; }

  /**
   * The trunk as one closed loft. bands: [[y, offset, colour], ...] upwards; a colour runs from its row to the next.
   * A row listed twice at (nearly) the same y with different offsets makes a crisp step, e.g. trousers over a shirt.
   */
  buildTrunk(bands, { seg = SEG, closeTop = true } = {}) {
    const rows = [], cols = [], hard = [];
    const y0 = bands[0][0];
    if (y0 < 0.48) { const c = this.trunk(y0); const pt = [0, this.p.t(y0 - 0.008), c[2]]; rows.push(Array.from({ length: seg }, () => pt)); cols.push(bands[0][2]); }
    bands.forEach(([y, o, c], i) => {
      rows.push(this.ring(y, o, seg)); cols.push(c);
      const n = bands[i + 1], q = bands[i - 1];
      if ((n && Math.abs(n[0] - y) < 0.009) || (q && Math.abs(q[0] - y) < 0.009)) hard.push(rows.length - 1);
    });
    if (closeTop) { /* the neck covers the opening */ }
    this.m.grid(rows, { wrap: true, col: (i) => cols[i], skin: this.skinTrunk, hard });
    return this;
  }

  /**
   * A soft raised panel on the trunk: x from -w(y)..w(y) (or [x0, x1]), y from y0 to y1, `o` metres off the trunk, its
   * rim tucked under the surface so there is no visible gap.
   */
  /** A small raised rectangle (patch, pocket, badge): rim on the cloth, face `o` off it. 10 triangles. */
  tab(x0, x1, y0, y1, hex, { side = 1, o = 0.009, base = 0, skin = this.skinTrunk } = {}) {
    const q = (e, oo) => [[x0 + e, y0 + e], [x1 - e, y0 + e], [x1 - e, y1 - e], [x0 + e, y1 - e]].map(([x, y]) => this.face(x, y, base + oo, side));
    const a = q(0, -0.003), c = q(0.005, o), inside = this.face((x0 + x1) / 2, (y0 + y1) / 2, base - 0.06, side);
    this.m.grid([a, c], { wrap: true, col: shade(hex, 0.9), skin, inside, shadow: false });
    this.m.grid([[c[0], c[1]], [c[3], c[2]]], { col: hex, skin, inside, shadow: false });
    return this;
  }
  panel(x0, x1, y0, y1, hex, { side = 1, o = 0.009, nx = 3, ny = 2, taper = 1, base = 0, skin = this.skinTrunk } = {}) {
    const rows = [];
    for (let i = -1; i <= ny + 1; i++) {
      const v = clamp(i, 0, ny) / ny, y = y0 + (y1 - y0) * v, k = 1 + (taper - 1) * v, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 * k, row = [];
      const rim = i < 0 || i > ny;
      for (let j = -1; j <= nx + 1; j++) row.push(this.face(cx - hw + 2 * hw * clamp(j, 0, nx) / nx, y, rim || j < 0 || j > nx ? base - 0.004 : base + o, side));
      rows.push(row);
    }
    this.m.grid(rows, { col: hex, skin, inside: this.face(0, (y0 + y1) / 2, -0.3, side), hard: [1, rows.length - 2], shadow: false });
    return this;
  }
  /** A strap at x from height ya on the front, over the shoulder, down to yb on the back. */
  strap(x, hw, ya, yb, hex, { o = 0.009, n = 2, base = 0 } = {}) {
    const yTop = this.topAt(x, base), pts = [];
    for (let i = 0; i <= n; i++) pts.push([ya + (yTop - ya) * (i / n) ** 0.8, 1]);
    for (let i = n - 1; i >= 0; i--) pts.push([yb + (yTop - yb) * (i / n) ** 0.8, -1]);
    const rows = pts.map(([y, side], i) => {
      const top = i === n, P = (dx, oo) => { const q = this.face(x + dx, y, base, side); if (top) q[2] = this.trunk(y)[2]; return this.lift(q, y, side, top, oo); };
      return [P(-hw, -0.004), P(-hw, o), P(hw, o), P(hw, -0.004)];
    });
    this.m.grid(rows, { col: hex, skin: this.skinTrunk, inside: [x * this.p.girth, this.p.t(0.8), 0], shadow: false });
    return this;
  }
  /** Authored height where the trunk's half width shrinks to x (the shoulder slope at x). */
  topAt(x, base = 0) {
    let lo = 0.85, hi = 0.99;
    for (let i = 0; i < 16; i++) { const y = (lo + hi) / 2; if (this.trunk(y, base)[0] > Math.abs(x) * this.p.girth) lo = y; else hi = y; }
    return lo;
  }
  /** Push a trunk point outwards by oo: along z on the chest and back, upwards on the shoulder slope. */
  lift(q, y, side, top, oo) {
    const up = top ? 1 : clamp((y - 0.86) / 0.09, 0, 1) * 0.8;
    return [q[0], q[1] + oo * up, q[2] + side * oo * (top ? 0 : Math.sqrt(1 - up * up))];
  }
  /** Small round thing (button, badge) on the front: a low dome. */
  stud(x, y, r, hex, { side = 1, o = 0.012, base = 0, seg = 6, skin = this.skinTrunk } = {}) {
    const c = this.face(x, y, base + o, side), rim = [];
    for (let j = 0; j < seg; j++) { const t = Math.PI * 2 * j / seg, e = this.face(x + Math.cos(t) * r / this.p.girth, y + Math.sin(t) * r / this.p.trunk, base - 0.001, side); rim.push(e); }
    this.m.grid([rim, Array.from({ length: seg }, () => c)], { wrap: true, col: hex, skin, inside: this.face(x, y, base - 0.05, side), shadow: false });
    return this;
  }

  neck(hex) {
    const p = this.p, r = 0.054 * (0.6 + 0.4 * p.girth), y0 = p.t(0.955), y1 = p.headY + 0.04;
    const ring = (y, k) => Array.from({ length: 6 }, (_, j) => [Math.sin(j / 6 * Math.PI * 2) * r * k, y, Math.cos(j / 6 * Math.PI * 2) * r * k]);
    this.m.grid([ring(y0, 1.15), ring(y1, 1)], { wrap: true, col: hex, skin: (q) => (q[1] > (y0 + y1) / 2 ? B.head : B.chest), shadow: false });
  }

  /**
   * Both arms. sleeve: 'none' | 'short' | 'long'; loose: extra thickness of the cloth; cuff / glove: colours or null.
   */
  arms({ skin, cloth, sleeve = 'short', loose = 0, cuff = null, glove = null, trim = null }) {
    const p = this.p, k = p.limb, seg = 8, m = this.m;
    for (const s of [1, -1]) {
      const sfx = s > 0 ? 'L' : 'R', bu = B['upperArm' + sfx], bf = B['foreArm' + sfx], bh = B['hand' + sfx];
      const X = s * p.shX, ring = (y, r, dz = 0) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return [X + Math.sin(t) * r, y, dz + Math.cos(t) * r]; });
      const tip = (y) => Array.from({ length: seg }, () => [X, y, 0]);
      const long = sleeve === 'long', cU = sleeve === 'none' ? skin : cloth, cL = long ? cloth : skin, g = sleeve === 'none' ? 0 : loose;
      const r0 = (0.071 + g) * k, r1 = (long ? 0.059 + g : 0.053) * k, U = p.upper, ey = p.shY - U;
      // upper arm: round shoulder, sleeve, round elbow (the elbow ball fills the outside of the bend)
      const rows = [tip(p.shY + r0 * 0.98), ring(p.shY + r0 * 0.7, r0 * 0.7), ring(p.shY, r0)], cols = [cU, cU, cU], hard = [];
      if (sleeve === 'short') {
        rows.push(ring(p.shY - U * 0.68, (0.073 + g) * k), ring(p.shY - U * 0.685, 0.054 * k)); hard.push(3, 4); cols.push(shade(cloth, 0.8), skin);
      }
      hard.push(rows.length); rows.push(ring(ey, r1), tip(ey - r1 * 0.95)); cols.push(cL, cL);
      m.grid(rows, { wrap: true, col: (i) => cols[i], skin: bu, hard });
      // forearm
      const wy = ey - p.fore, fr = [tip(ey + r1 * 0.75), ring(ey, r1)], fc = [cL, cL], fh = [1];      // closed on top: no hole in the crook of the arm
      if (long) {
        const c = cuff ?? shade(cloth, 0.82), rc = (0.054 + g) * k;
        fr.push(ring(wy + 0.044, rc), ring(wy + 0.01, rc + 0.004), ring(wy + 0.014, 0.03)); fc.push(c, shade(c, 0.6), c); fh.push(2, 3);
      } else { fr.push(ring(wy, 0.043 * k)); fc.push(skin); }
      m.grid(fr, { wrap: true, col: (i) => fc[i], skin: bf, hard: fh });
      if (glove != null) {                               // glove cuff, a flared band round the wrist
        const rg = (long ? 0.05 + g : 0.047) * k;
        if (!long) m.grid([ring(wy + 0.036, rg + 0.008), ring(wy - 0.004, rg + 0.003)], { wrap: true, col: shade(glove, 1.5), skin: bf, shadow: false });
      }
      this.hand(s, X, wy, glove ?? skin, bh);
    }
  }
  /** A mitten: palm and fingers as one soft paddle, slightly cupped, and a thumb at the front. */
  hand(s, X, wy, hex, bone) {
    const k = 0.35 + 0.65 * this.p.limb, seg = 6, rows = [];
    const R = [[0.01, 0.03, 0.03, 0], [-0.03, 0.036, 0.047, 0.001], [-0.082, 0.034, 0.045, 0.009]];
    for (const [y, rx, rz, cup] of R) rows.push(Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return [X - s * cup * k + Math.sin(t) * rx * k, wy + y * k, Math.cos(t) * rz * k]; }));
    rows.push(Array.from({ length: seg }, () => [X - s * 0.017 * k, wy - 0.112 * k, 0]));
    this.m.grid(rows, { wrap: true, col: hex, skin: bone });
    this.m.blob([X - s * 0.014 * k, wy - 0.036 * k, 0.05 * k], 0.019 * k, 0.037 * k, 0.02 * k, hex, bone, { seg: 5, rings: 2, rot: [-0.55, 0.4, 0] });
  }

  /**
   * Both legs. pants / skin colours; kind 'long' | 'short' (shorts) ; cuff: rolled cuff colour; sock; loose cloth.
   */
  legs({ pants, skin, kind = 'long', cuff = null, elastic = null, sock = null, loose = 0, shoe, sole, boot = false, top = null }) {
    const p = this.p, k = 0.4 + 0.6 * p.limb, seg = 8, m = this.m;
    for (const s of [1, -1]) {
      const sfx = s > 0 ? 'L' : 'R', bt = B['thigh' + sfx], bs = B['shin' + sfx], bf = B['foot' + sfx], X = s * p.legX;
      const ring = (y, r, dz = 0) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * (j + 0.5) / seg; return [X + Math.sin(t) * r, y, dz + Math.cos(t) * r]; });
      const tip = (y) => Array.from({ length: seg }, () => [X, y, 0]);
      const kn = p.hipJ - p.thigh, an = p.ankle, g = loose, short = kind === 'short';
      const rk = short ? 0.055 * k : (0.07 + g) * k, cK = short ? skin : pants;
      const rows = [ring(p.hipJ + 0.045, 0.07 * k), ring(p.hipJ, (0.088 + g) * k)], cols = [pants, pants], hard = [];
      if (short) { rows.push(ring(kn + p.thigh * 0.24, (0.091 + g) * k), ring(kn + p.thigh * 0.235, 0.056 * k)); cols.push(shade(pants, 0.75), skin); hard.push(2, 3); }
      hard.push(rows.length); rows.push(ring(kn, rk), tip(kn - rk * 0.95)); cols.push(cK, cK);
      m.grid(rows, { wrap: true, col: (i) => cols[i], skin: bt, hard });
      // shin down to the shoe
      const sr = [tip(kn + rk * 0.75), ring(kn, rk)], sc = [cK, cK], sh = [1];
      const hem = an + (boot ? 0.035 : 0.012);
      if (short) {
        sr.push(ring(kn - p.shin * 0.45, 0.054 * k)); sc.push(skin);
        if (sock != null) { const sy = an + Math.min(0.075, p.shin * 0.36); sr.push(ring(sy, 0.05 * k), ring(sy - 0.001, 0.056 * k), ring(an + 0.01, 0.054 * k)); sc.push(sock, sock, sock); sh.push(3, 4); }
        else { sr.push(ring(an + 0.01, 0.048 * k)); sc.push(skin); }
      } else if (cuff != null) {
        sr.push(ring(hem + 0.05, (0.069 + g) * k), ring(hem + 0.044, (0.079 + g) * k), ring(hem, (0.079 + g) * k)); sc.push(cuff, cuff, cuff); sh.push(2, 3);
      } else if (elastic != null) {
        sr.push(ring(hem + 0.05, (0.072 + g) * k), ring(hem + 0.03, 0.06 * k), ring(hem, 0.066 * k)); sc.push(elastic, elastic, elastic); sh.push(3);
      } else {
        sr.push(ring(hem, (0.071 + g) * k), ring(hem + 0.004, 0.045 * k)); sc.push(shade(pants, 0.6), pants); sh.push(2);
      }
      m.grid(sr, { wrap: true, col: (i) => sc[i], skin: bs, hard: sh });
      this.shoe(s, X, shoe, sole ?? shade(shoe, 0.6), bf, boot, top);
    }
  }
  shoe(s, X, hex, sole, bone, boot, top) {
    const k = 0.5 + 0.5 * this.p.limb, seg = 8, m = this.m;
    //        y      half w  half l  centre z
    const R = [[0.002, 0.063, 0.106, 0.031], [0.034, 0.067, 0.11, 0.031], [0.076, 0.06, 0.092, 0.021], boot ? [0.135, 0.051, 0.055, -0.006] : [0.112, 0.045, 0.048, -0.009]];
    const rows = R.map(([y, w, l, z]) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return [X + se(Math.sin(t), 2.5) * w * k, y, (z + se(Math.cos(t), 2.3) * l) * k]; }));
    rows.unshift(Array.from({ length: seg }, () => [X, 0.001, 0.03 * k]));
    m.grid(rows, { wrap: true, col: (i) => (i < 2 ? sole : i === 3 && top != null ? top : hex), skin: bone, hard: [1, 2] });
  }
}

/** Trunk skin: hips below the belt, chest above the ribs, smooth in between (at most two bones a point). */
function trunkWeights(y) {
  if (y <= 0.57) return B.hips;
  if (y < 0.7) { const k = (y - 0.57) / 0.13; return [B.hips, 1 - k, B.spine, k]; }
  if (y < 0.84) { const k = (y - 0.7) / 0.14; return [B.spine, 1 - k, B.chest, k]; }
  return B.chest;
}
export { trunkWeights };
