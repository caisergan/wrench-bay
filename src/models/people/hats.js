// Hats and everything worn on the face. All of it is laid on the head's own surface (Head.at), over the hair.
import { se } from './mesher.js';
import { HEAD_SEG as N } from './head.js';
import { CORAL, CREAM, EYE, shade } from './util.js';

/** Skull level where the hair stops under each hat (null: the hat leaves the hair visible). */
export const HAT_LEVEL = {
  cap: 0.34, valet: 0.34, beanie: 0.3, hardhat: 0.34, fedora: 0.36, sun: 0.38, peaked: 0.34, paintcap: 0.34, goldcap: 0.34, hood: 1.2, beret: null, headband: null, visor: null, none: null,
};

export function addHat(H, l) {
  const kind = l.hat, m = H.m, k = H.k, bone = H.bone, c = l.hatColor, badge = l.hatBadge;
  if (!kind || kind === 'none') return;
  /** Rows on the skull: [level, offset, extra height]. */
  const dome = (R, cols, hard, opts = {}) => m.grid(R.map(([t, o, up = 0]) => Array.from({ length: N }, (_, j) => {
    if (t >= 1) return [0, H.cy + (0.227 + o + up) * k, 0];
    const q = H.at(Math.PI * 2 * j / N, t, o * k); q[1] += up * k; return q;
  })), { wrap: true, col: (i) => (Array.isArray(cols) ? cols[i] : cols), skin: bone, hard, ...opts });
  /** Free rings: [y from the middle of the head, half width, half depth, centre z]. */
  const rings = (R, cols, hard, e = 2.3, seg = N) => m.grid(R.map(([y, w, d, z = 0]) => Array.from({ length: seg }, (_, j) => {
    const t = Math.PI * 2 * j / seg;
    return [se(Math.sin(t), e) * w * k, H.cy + y * k, (z + se(Math.cos(t), e) * d) * k];
  })), { wrap: true, col: (i) => (Array.isArray(cols) ? cols[i] : cols), skin: bone, hard });
  /** A stiff peak in front: reach metres long, from the hat's edge at height y and radii w, d. */
  const peak = (y, w, d, reach, hex, { span = 1.18, droop = 0.02, th = 0.014, under = shade(hex, 0.55), n = 8 } = {}) => {
    const A = Array.from({ length: n + 1 }, (_, i) => -span + 2 * span * i / n);
    const inn = (a, yy) => [Math.sin(a) * w * k, H.cy + yy * k, se(Math.cos(a), 2.2) * d * k];
    const out = (a, yy) => { const f = Math.cos(a / span * Math.PI / 2) ** 0.62; return [Math.sin(a) * w * (1 + 0.06 * f) * k, H.cy + (yy - droop * f - 0.026 * Math.sin(a) ** 2 * f) * k, (se(Math.cos(a), 2.2) * d + reach * f) * k]; };
    const mid = (a, yy) => { const p = inn(a, yy), q = out(a, yy); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.008 * k, (p[2] + q[2]) / 2]; };
    const low = [0, H.cy - 1, 0.3], high = [0, H.cy + 1, 0.3];
    m.grid([A.map((a) => inn(a, y)), A.map((a) => mid(a, y)), A.map((a) => out(a, y))], { col: hex, skin: bone, inside: low });
    m.grid([A.map((a) => out(a, y)), A.map((a) => out(a, y - th))], { col: shade(hex, 0.8), skin: bone, inside: [0, H.cy + y * k, 0], shadow: false });
    m.grid([A.map((a) => inn(a, y - th)), A.map((a) => out(a, y - th))], { col: under, skin: bone, inside: high, shadow: false });
  };
  /** Badge on the front of the crown. */
  const crest = (t, o, rx, ry, hex, seg = 8) => {
    const rim = [], mid = [];
    const yc = t * 0.227;
    const zAt = (x, y) => { const p = H.at(Math.asin(Math.min(0.9, Math.abs(x) / 0.27)) * Math.sign(x || 1), (y) / 0.227, o * k); return p[2]; };
    for (let j = 0; j < seg; j++) { const a = Math.PI * 2 * j / seg + Math.PI / seg, x = Math.cos(a) * rx, y = yc + Math.sin(a) * ry; rim.push([x * k, H.cy + y * k, zAt(x, y) - 0.002 * k]); mid.push([0, H.cy + yc * k, zAt(0, yc) + 0.014 * k]); }
    m.grid([rim, mid], { wrap: true, col: hex, skin: bone, inside: [0, H.cy + yc * k, 0], shadow: false });
  };
  const knob = (y, r, hex, ry = r * 0.6) => m.blob([0, H.cy + y * k, 0], r * k, ry * k, r * k, hex, bone, { seg: 7, rings: 3 });

  if (kind === 'cap' || kind === 'goldcap') {
    const g = kind === 'goldcap', C = g ? 0xf2c230 : c, D = g ? 0xc99a14 : shade(c, 0.84), T = g ? 0xffe27a : c;
    dome([[0.3, 0.022], [0.3, 0.048], [0.42, 0.051], [0.66, 0.054, 0.012], [0.88, 0.055, 0.02], [1, 0.05, 0.018]], [shade(C, 0.6), D, C, C, T], [1, 2]);
    knob(0.292, 0.026, g ? CORAL : badge);
    peak(0.076, 0.262, 0.245, 0.175, D);
    crest(0.6, 0.066, g ? 0.062 : 0.054, 0.046, g ? 0xfff0a0 : badge);
    if (g) crest(0.6, 0.082, 0.03, 0.026, CORAL, 6);
  } else if (kind === 'paintcap') {
    dome([[0.28, 0.022], [0.28, 0.048], [0.46, 0.052], [0.47, 0.048], [0.7, 0.05, 0.01], [0.9, 0.05, 0.016], [1, 0.046, 0.014]], [shade(c, 0.6), badge, badge, c, c, c], [1, 2, 3]);
    peak(0.072, 0.262, 0.245, 0.14, shade(c, 0.86));
    // neck flap
    const A = [-0.95, -0.6, -0.2, 0.2, 0.6, 0.95].map((a) => Math.PI + a);
    m.grid([A.map((a) => H.at(a, 0.32, 0.044 * k)), A.map((a) => H.at(a, -0.15, 0.055 * k)), A.map((a) => { const q = H.at(a, -0.55, 0.075 * k); return q; })], { col: shade(c, 0.95), skin: bone, inside: [0, H.cy, 0], shadow: false });
  } else if (kind === 'valet' || kind === 'peaked') {
    const p = kind === 'peaked', gold = p ? badge : 0xf6c453, flare = p ? 0.045 : 0.018, h = p ? 0.29 : 0.262;
    rings([[0.066, 0.23, 0.215], [0.066, 0.264, 0.248], [0.118, 0.266, 0.25], [0.12, 0.258, 0.243], [h - 0.045, 0.262 + flare, 0.248 + flare, 0.004], [h - 0.012, 0.258 + flare, 0.244 + flare, 0.004], [h, 0.2, 0.19], [h - 0.006, 0, 0]],
      [shade(c, 0.6), gold, c, c, c, shade(c, 1.35), shade(c, 1.35)], [1, 2, 3, 5]);
    peak(0.072, 0.258, 0.243, p ? 0.125 : 0.115, 0x15181c, { droop: 0.045, under: 0x0c0e10 });
    const y = p ? 0.19 : 0.17, z = (p ? 0.275 : 0.258), e = p ? 0.042 : 0.034;
    m.blob([0, H.cy + y * k, z * k], e * k, e * 1.1 * k, 0.016 * k, gold, bone, { seg: 6, rings: 2 });
  } else if (kind === 'beanie') {
    dome([[0.2, 0.024], [0.2, 0.056], [0.34, 0.066], [0.5, 0.06], [0.5, 0.048], [0.76, 0.052, 0.022], [0.93, 0.05, 0.036], [1, 0.045, 0.034]], [shade(c, 0.6), CREAM, CREAM, CREAM, c, c, c], [1, 3, 4]);
    m.blob([0, H.cy + 0.325 * k, 0], 0.056 * k, 0.05 * k, 0.056 * k, CREAM, bone, { seg: 8, rings: 4, shadow: true });
  } else if (kind === 'headband') {
    dome([[0.3, 0.02], [0.3, 0.05], [0.52, 0.05, 0.004], [0.52, 0.02]], [c, c, shade(c, 0.8)], [1, 2]);
    for (const s of [1, -1]) m.tube([H.at(Math.PI, 0.4, 0.05 * k), [s * 0.05 * k, H.cy + 0.0 * k, -0.3 * k], [s * 0.075 * k, H.cy - 0.08 * k, -0.29 * k]], [0.03 * k, [0.028 * k, 0.01 * k], [0.02 * k, 0.006 * k]], shade(c, 0.88), bone, { seg: 5, shadow: false });
  } else if (kind === 'visor') {
    dome([[0.3, 0.02], [0.3, 0.05], [0.56, 0.052, 0.002], [0.56, 0.02]], [c, c, shade(c, 0.75)], [1, 2]);
    peak(0.082, 0.262, 0.246, 0.17, shade(c, 0.9));
  } else if (kind === 'hardhat') {
    rings([[0.058, 0.24, 0.225], [0.05, 0.312, 0.302, 0.004], [0.066, 0.315, 0.305, 0.004], [0.082, 0.272, 0.258], [0.17, 0.268, 0.254], [0.25, 0.222, 0.212], [0.298, 0.13, 0.13], [0.312, 0, 0]], [shade(c, 0.5), shade(c, 0.85), c, c, c, c, c], [1, 2]);
    peak(0.074, 0.29, 0.275, 0.09, shade(c, 0.94), { droop: 0.02 });
    // the ridge along the crown
    const path = [[0.262, 0.105], [0.21, 0.225], [0.11, 0.302], [-0.02, 0.322], [-0.14, 0.296], [-0.225, 0.215], [-0.262, 0.105]].map(([z, y]) => [0, H.cy + y * k, z * k]);
    m.tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? 0 : [0.036 * k, 0.017 * k])), shade(c, 1.12), bone, { seg: 6, up: [1, 0, 0], shadow: false });
    m.blob([0, H.cy + 0.142 * k, 0.262 * k], 0.045 * k, 0.034 * k, 0.014 * k, badge, bone, { seg: 6, rings: 2 });
  } else if (kind === 'fedora') {
    rings([[0.07, 0.23, 0.215], [0.076, 0.36, 0.35], [0.088, 0.364, 0.354], [0.092, 0.262, 0.248], [0.14, 0.258, 0.244], [0.142, 0.252, 0.238], [0.27, 0.21, 0.2], [0.305, 0.17, 0.165], [0.272, 0, 0]], [shade(c, 0.6), shade(c, 0.9), c, badge, c, c, c, shade(c, 0.85)], [1, 2, 3, 4, 5, 7]);
  } else if (kind === 'sun') {
    rings([[0.075, 0.23, 0.215], [0.052, 0.44, 0.43], [0.064, 0.444, 0.434], [0.098, 0.262, 0.248], [0.145, 0.256, 0.242], [0.147, 0.25, 0.236], [0.24, 0.2, 0.19], [0.282, 0.1, 0.1], [0.288, 0, 0]], [shade(c, 0.6), shade(c, 0.9), c, badge, c, c, c, c], [1, 2, 3, 4, 5]);
  } else if (kind === 'beret') {
    rings([[0.12, 0.23, 0.215], [0.125, 0.262, 0.246], [0.17, 0.315, 0.3, -0.02], [0.235, 0.305, 0.285, -0.03], [0.278, 0.2, 0.185, -0.03], [0.285, 0, 0, -0.03]], [shade(c, 0.6), shade(c, 0.8), c, c, c], [1]);
    m.blob([0, H.cy + 0.295 * k, -0.03 * k], 0.014 * k, 0.026 * k, 0.014 * k, shade(c, 0.7), bone, { seg: 5, rings: 2 });
  } else if (kind === 'hood') {
    // paint-suit hood: a thick shell with a round opening for the face, its rim drawn tight
    const A = N, rim = [0.62, 0.6, 0.42, -0.02], D = shade(c, 0.84);
    const open = (j) => { const i = j <= A / 2 ? j : A - j; return i < 4 ? rim[i] : -1.02; };
    const row = (u, o) => Array.from({ length: A }, (_, j) => H.at(Math.PI * 2 * j / A, open(j) + (0.999 - open(j)) * u, o * k));
    const top = Array.from({ length: A }, () => [0, H.cy + 0.272 * k, 0]);
    m.grid([row(0.02, -0.004), row(0, 0.038), row(0.16, 0.052), row(0.45, 0.05), row(0.75, 0.046), row(0.94, 0.044), top], { wrap: true, col: (i) => (i < 2 ? D : c), skin: bone, hard: [1, 2] });
    // cheeks and chin of the hood, down to the suit's collar
    const S = [0.95, 1.15, 1.4, 1.7];
    for (const s of [1, -1]) m.grid([S.map((a) => H.at(s * a, 0.05, 0.046 * k)), S.map((a) => H.at(s * a * 0.96, -0.5, 0.05 * k)), S.map((a) => H.at(s * a * 0.8, -0.93, 0.055 * k))], { col: (i, j) => (j === 0 ? D : c), skin: bone, inside: [0, H.cy, 0] });
  }
}

/** Glasses, sunglasses, respirator, goggles. */
export function addFaceWear(H, l) {
  const m = H.m, k = H.k, bone = H.bone;
  const lens = (s, rx, ry, hex, y = -0.012, o = 0.02) => {
    const seg = 8, rim = [], mid = [];
    for (let j = 0; j < seg; j++) { const t = Math.PI * 2 * (j + 0.5) / seg; rim.push(H.face(s * 0.09 + se(Math.cos(t), 3) * rx, y + se(Math.sin(t), 3) * ry, (o - 0.007) * k)); mid.push(H.face(s * 0.09, y, (o + 0.004) * k)); }
    m.grid([rim, mid], { wrap: true, col: hex, skin: bone, inside: [0, H.cy, 0], shadow: false });
  };
  const temples = (hex, y) => { for (const s of [1, -1]) m.tube([H.face(s * 0.165, y, 0.012 * k), H.at(s * 1.2, y / 0.227, 0.022 * k), H.at(s * 1.62, y / 0.227 - 0.02, 0.022 * k)], [0.008 * k, 0.008 * k, 0.006 * k], hex, bone, { seg: 4, shadow: false }); };
  const bridge = (hex, y) => m.tube([H.face(-0.035, y, 0.018 * k), H.face(0, y + 0.004, 0.024 * k), H.face(0.035, y, 0.018 * k)], [0.0075 * k, 0.0075 * k, 0.0075 * k], hex, bone, { seg: 4, shadow: false });
  if (l.glasses != null) {
    const c = l.glasses, seg = 10;
    for (const s of [1, -1]) {
      const R = (r, o) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return H.face(s * 0.09 + Math.cos(t) * r, -0.012 + Math.sin(t) * r, o * k); });
      m.grid([R(0.05, 0.01), R(0.052, 0.024), R(0.066, 0.024), R(0.068, 0.008)], { wrap: true, col: c, skin: bone, inside: H.face(s * 0.09, -0.012, -0.1), hard: [1, 2], shadow: false });
    }
    bridge(c, 0.006); temples(c, 0.004);
  }
  if (l.sunglasses != null) {
    const c = l.sunglasses;
    for (const s of [1, -1]) { lens(s, 0.072, 0.05, c, -0.012, 0.024); lens(s, 0.045, 0.012, shade(c, 4), 0.012, 0.031); }
    bridge(c, 0.012); temples(c, 0.012);
  }
  if (l.goggles) {
    const seg = 14, ring = (rx, ry, o) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return H.face(se(Math.cos(t), 3.2) * rx, -0.004 + se(Math.sin(t), 3) * ry, o * k); });
    m.grid([ring(0.192, 0.08, 0.004), ring(0.19, 0.078, 0.034), ring(0.166, 0.056, 0.036), ring(0.16, 0.052, 0.026), Array.from({ length: seg }, () => H.face(0, -0.004, 0.03 * k))],
      { wrap: true, col: (i) => (i < 3 ? 0x3d454c : 0xa8dcef), skin: bone, inside: [0, H.cy, 0], hard: [1, 2, 3], shadow: false });
    for (const s of [1, -1]) { const c = H.face(s * 0.085, -0.008, 0.041 * k); m.blob(c, 0.024 * k, 0.034 * k, 0.005 * k, EYE, bone, { seg: 7, rings: 2 }); }
  }
  if (l.mask === 'respirator') {
    const y = -0.105;
    m.blob(H.face(0, y, 0.006 * k), 0.092 * k, 0.074 * k, 0.062 * k, 0x58626b, bone, { seg: 8, rings: 4, e: 2.4 });
    for (const s of [1, -1]) {
      const c = H.face(s * 0.088, y - 0.012, 0.034 * k), d = [s * 0.55, -0.1, 0.83];
      const P = (q) => [c[0] + d[0] * q * k, c[1] + d[1] * q * k, c[2] + d[2] * q * k];
      m.tube([P(-0.02), P(-0.02), P(0.035), P(0.036), P(0.04)], [0, 0.05 * k, 0.05 * k, 0.036 * k, 0], 0xe9a23b, bone, { seg: 8, up: [0, 1, 0], shadow: false, hard: [1, 2, 3] });
    }
    if (l.hat !== 'hood') m.grid([Array.from({ length: N }, (_, j) => H.at(Math.PI * 2 * j / N, -0.36, 0.012 * k)), Array.from({ length: N }, (_, j) => H.at(Math.PI * 2 * j / N, -0.26, 0.012 * k))], { wrap: true, col: (i, j) => (j < 3 || j > N - 4 ? null : 0x30363c), skin: bone, shadow: false });
  }
}
