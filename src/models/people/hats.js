// Hats and everything worn on the face. All of it is laid on the head's own surface (Head.at), over the hair.
import { se } from './mesher.js';
import { HEAD_SEG as N } from './head.js';
import { CORAL, CREAM, EYE, shade } from './util.js';

/** Skull level where the hair stops under each hat (null: the hat leaves the hair visible). */
export const HAT_LEVEL = {
  cap: 0.34, valet: 0.34, beanie: 0.3, hardhat: 0.34, fedora: 0.36, sun: 0.38, peaked: 0.34, paintcap: 0.34, goldcap: 0.34, hood: 1.2, beret: 0.46, chef: 0.34, tiara: null, headband: null, visor: null, none: null,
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
  const peak = (y, w, d, reach, hex, { span = 1.18, droop = 0.02, th = 0.014, under = shade(hex, 0.55), n = 6 } = {}) => {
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
    const zAt = (x, y) => { let lo = 0, hi = 1.2; for (let i = 0; i < 14; i++) { const a = (lo + hi) / 2; if (H.at(a, y / 0.227, o * k)[0] < Math.abs(x) * k) lo = a; else hi = a; } return H.at(lo, y / 0.227, o * k)[2]; };
    for (let j = 0; j < seg; j++) { const a = Math.PI * 2 * j / seg + Math.PI / seg, x = Math.cos(a) * rx, y = yc + Math.sin(a) * ry; rim.push([x * k, H.cy + y * k, zAt(x, y) + 0.004 * k]); mid.push([0, H.cy + yc * k, zAt(0, yc) + 0.016 * k]); }
    m.grid([rim, mid], { wrap: true, col: hex, skin: bone, inside: [0, H.cy + yc * k, 0], shadow: false });
  };
  const knob = (y, r, hex, ry = r * 0.6) => m.blob([0, H.cy + y * k, 0], r * k, ry * k, r * k, hex, bone, { seg: 6, rings: 2 });

  if (kind === 'cap' || kind === 'goldcap') {
    const g = kind === 'goldcap', C = g ? 0xf2c230 : c, D = g ? 0xc99a14 : shade(c, 0.84), T = g ? 0xffe27a : c;
    dome([[0.34, 0.047], [0.48, 0.051], [0.74, 0.05, 0.012], [0.93, 0.044, 0.026], [1, 0.034, 0.03]], [D, C, C, T], [1]);
    knob(0.291, 0.026, g ? CORAL : badge);
    peak(0.084, 0.262, 0.245, 0.155, D, { droop: 0.008 });
    crest(0.63, 0.05, 0.064, 0.046, g ? 0xfff0a0 : badge);
    if (g) crest(0.63, 0.064, 0.03, 0.022, CORAL, 6);
  } else if (kind === 'paintcap') {
    dome([[0.28, 0.047], [0.48, 0.051], [0.74, 0.05, 0.002], [0.92, 0.046, 0.006], [1, 0.034, 0.014]].filter((_, i) => i !== 3), [badge, c, c], [1]);
    peak(0.072, 0.262, 0.245, 0.14, shade(c, 0.86));
    // neck flap
    const A = [-0.95, -0.6, -0.2, 0.2, 0.6, 0.95].map((a) => Math.PI + a);
    m.grid([A.map((a) => H.at(a, 0.32, 0.044 * k)), A.map((a) => H.at(a, -0.15, 0.055 * k)), A.map((a) => { const q = H.at(a, -0.55, 0.075 * k); return q; })], { col: shade(c, 0.95), skin: bone, inside: [0, H.cy, 0], shadow: false });
  } else if (kind === 'valet' || kind === 'peaked') {
    const p = kind === 'peaked', gold = p ? badge : 0xf6c453, flare = p ? 0.045 : 0.018, h = p ? 0.29 : 0.262;
    rings([[0.066, 0.264, 0.248], [0.12, 0.26, 0.245], [h - 0.03, 0.262 + flare, 0.248 + flare, 0.004], [h, 0.215 + flare, 0.202 + flare], [h - 0.004, 0, 0]],
      [gold, c, shade(c, 1.25), shade(c, 1.5)], [1, 3]);
    peak(0.072, 0.258, 0.243, p ? 0.125 : 0.115, 0x15181c, { droop: 0.045, under: 0x0c0e10 });
    const y = p ? 0.19 : 0.17, z = (p ? 0.275 : 0.258), e = p ? 0.042 : 0.034;
    m.blob([0, H.cy + y * k, z * k], e * k, e * 1.1 * k, 0.016 * k, gold, bone, { seg: 6, rings: 2 });
  } else if (kind === 'beanie') {
    dome([[0.2, 0.052], [0.36, 0.066], [0.5, 0.05], [0.82, 0.052, 0.026], [1, 0.045, 0.036]], [CREAM, CREAM, c, c], [2]);
    m.blob([0, H.cy + 0.325 * k, 0], 0.058 * k, 0.052 * k, 0.058 * k, CREAM, bone, { seg: 7, rings: 3, shadow: true });
  } else if (kind === 'headband') {
    dome([[0.3, 0.05], [0.52, 0.05, 0.004], [0.54, 0.02]], [c, shade(c, 0.8)], [1]);
    for (const s of [1, -1]) m.tube([H.at(Math.PI, 0.4, 0.05 * k), [s * 0.05 * k, H.cy + 0.0 * k, -0.3 * k], [s * 0.075 * k, H.cy - 0.08 * k, -0.29 * k]], [0.03 * k, [0.028 * k, 0.01 * k], [0.02 * k, 0.006 * k]], shade(c, 0.88), bone, { seg: 5, shadow: false });
  } else if (kind === 'visor') {
    dome([[0.3, 0.05], [0.56, 0.052, 0.002], [0.58, 0.02]], [c, shade(c, 0.75)], [1]);
    peak(0.082, 0.262, 0.246, 0.17, shade(c, 0.9));
  } else if (kind === 'hardhat') {
    rings([[0.052, 0.312, 0.302, 0.004], [0.08, 0.274, 0.26], [0.17, 0.268, 0.254], [0.258, 0.212, 0.202], [0.312, 0, 0]], [shade(c, 0.88), c, c, c], [1]);
    peak(0.074, 0.29, 0.275, 0.09, shade(c, 0.94), { droop: 0.02 });
    // the ridge along the crown
    const path = [[0.262, 0.12], [0.17, 0.268], [0, 0.322], [-0.17, 0.268], [-0.262, 0.12]].map(([z, y]) => [0, H.cy + y * k, z * k]);
    m.tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? 0 : [0.036 * k, 0.017 * k])), shade(c, 1.12), bone, { seg: 4, up: [1, 0, 0], shadow: false });
    m.blob([0, H.cy + 0.142 * k, 0.262 * k], 0.045 * k, 0.034 * k, 0.014 * k, badge, bone, { seg: 6, rings: 2 });
  } else if (kind === 'fedora') {
    rings([[0.074, 0.342, 0.334], [0.094, 0.262, 0.248], [0.142, 0.257, 0.243], [0.302, 0.19, 0.182], [0.272, 0, 0]], [shade(c, 1.1), badge, c, shade(c, 0.8)], [1, 2, 3]);
  } else if (kind === 'sun') {
    rings([[0.05, 0.43, 0.42], [0.098, 0.262, 0.248], [0.147, 0.255, 0.241], [0.248, 0.19, 0.18], [0.288, 0, 0]], [c, badge, c, c], [1, 2]);
  } else if (kind === 'beret') {
    rings([[0.115, 0.258, 0.243], [0.18, 0.318, 0.302, -0.02], [0.262, 0.255, 0.235, -0.03], [0.288, 0, 0, -0.03]], [shade(c, 0.85), c, c], null);
    m.blob([0, H.cy + 0.295 * k, -0.03 * k], 0.014 * k, 0.026 * k, 0.014 * k, shade(c, 0.7), bone, { seg: 5, rings: 2 });
  } else if (kind === 'chef') {                               // cook's toque: a stiff band, the puff leans over it on all sides
    rings([[0.066, 0.262, 0.247], [0.152, 0.268, 0.253], [0.158, 0.246, 0.231], [0.24, 0.312, 0.295, -0.012], [0.335, 0.3, 0.283, -0.016], [0.4, 0.2, 0.19, -0.016], [0.392, 0, 0, -0.016]],
      [shade(c, 0.9), shade(c, 0.62), shade(c, 0.86), c, c, shade(c, 0.95)], [1, 2], 2.1);
    for (const a of [0.3, 1.6, 2.9, 4.1, 5.3]) m.blob([Math.sin(a) * 0.17 * k, H.cy + 0.375 * k, (Math.cos(a) * 0.16 - 0.016) * k], 0.095 * k, 0.05 * k, 0.09 * k, c, bone, { seg: 6, rings: 2, shadow: false });
  } else if (kind === 'tiara') {                              // waitress: a starched little crown in front of the hair
    const A = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05], top = [0.02, 0.075, 0.115, 0.13, 0.115, 0.075, 0.02], y0 = 0.155;
    const at = (i, y, o) => { const a = A[i]; return [Math.sin(a) * (0.246 + o) * k, H.cy + y * k, Math.cos(a) * (0.206 + o) * k]; };
    m.grid([A.map((_, i) => at(i, y0, 0.03)), A.map((_, i) => at(i, y0 + 0.035, 0.036)), A.map((_, i) => at(i, y0 + 0.036 + top[i], 0.03)), A.map((_, i) => at(i, y0 + 0.034 + top[i], 0.008)), A.map((_, i) => at(i, y0, 0.004))],
      { col: (i) => (i === 0 ? badge : i > 1 ? shade(c, 0.84) : c), skin: bone, hard: [1, 2, 3] });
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
  const temples = (hex, y) => { for (const s of [1, -1]) { const A = [H.face(s * 0.15, y, 0.02 * k), H.at(s * 1.2, y / 0.227, 0.022 * k), H.at(s * 1.62, y / 0.227 - 0.02, 0.022 * k)], up = (q, d) => [q[0], q[1] + d * k, q[2]]; m.grid([A.map((q) => up(q, -0.008)), A.map((q) => up(q, 0.008))], { col: hex, skin: bone, inside: [0, H.cy, 0], shadow: false }); } };
  const bridge = (hex, y) => H.stroke([[-0.036, y], [0, y + 0.005], [0.036, y]], 0.008, hex, bone, 0.026 * k);
  if (l.glasses != null && l.sunglasses == null) {
    const c = l.glasses, seg = 9;
    for (const s of [1, -1]) {
      const R = (r, o) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return H.face(s * 0.09 + Math.cos(t) * r, -0.012 + Math.sin(t) * r, o * k); });
      m.grid([R(0.048, 0.021), R(0.067, 0.022)], { wrap: true, col: c, skin: bone, inside: H.face(s * 0.09, -0.012, -0.1), shadow: false });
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
    for (const s of [1, -1]) { const c = H.face(s * 0.085, -0.008, 0.041 * k); m.blob(c, 0.024 * k, 0.005 * k, 0.034 * k, EYE, bone, { seg: 8, rings: 2, rot: [Math.PI / 2, 0, 0] }); }
  }
  if (l.mask === 'respirator') {
    const y = -0.105;
    m.blob(H.face(0, y, 0.006 * k), 0.092 * k, 0.074 * k, 0.062 * k, 0x58626b, bone, { seg: 8, rings: 3, e: 2.4 });
    for (const s of [1, -1]) {
      const c = H.face(s * 0.088, y - 0.012, 0.034 * k), d = [s * 0.55, -0.1, 0.83];
      const P = (q) => [c[0] + d[0] * q * k, c[1] + d[1] * q * k, c[2] + d[2] * q * k];
      m.tube([P(-0.02), P(0.034), P(0.04)], [0.05 * k, 0.05 * k, 0], 0xe9a23b, bone, { seg: 7, up: [0, 1, 0], shadow: false, hard: [1] });
    }
  }
}
