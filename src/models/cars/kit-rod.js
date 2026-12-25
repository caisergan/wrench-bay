// The loud half of the hot rod (types/hotrod.js): a V8 that stands in the open with its blower and scoop, eight short pipes,
// the grille shell, and the flame paint. Nothing here is hidden by a hood, so every part is a big, simple form that still
// reads from the game camera.
import { role, lerp, smooth, ngon } from './kit-mesh.js';
import { COL } from './kit-parts.js';

export const ENG = 0.63;                         // middle of the engine along the car
const CH = COL.chrome, GOLD = 0xe3a02f, DARK = 0x3a4048, IRON = 0x59636c, RUST = 0x7a4a30, SCOOP = 0xd12a1e;
const chrome = (k, fn) => k.with({ surf: 'chrome' }, fn), satin = (k, fn) => k.with({ surf: 'satin' }, fn), matte = (k, fn) => k.with({ surf: 'matte' }, fn), plastic = (k, fn) => k.with({ surf: 'plastic' }, fn);

// ---------------------------------------------------------------- pipes
/** Way of a pipe from its port on the head to its mouth (car's left side). z: the port's place along the car. */
const PORTS = [0, 1, 2, 3].map((i) => 0.885 - i * 0.137);
const way = (z, long = 1) => [[0.235, 0.565, z], [0.325, 0.552, z - 0.004], [0.405, 0.6, z - 0.05], [lerp(0.405, 0.475, long), lerp(0.6, 0.73, long), z - lerp(0.05, 0.155, long)], [lerp(0.405, 0.51, long), lerp(0.6, 0.81, long), z - lerp(0.05, 0.215, long)]];
/** The eight mouths: p = middle of the opening, d = where the gas goes. 0-3 left side front to rear, 4-7 right. */
const mouths = (long) => [1, -1].flatMap((s) => PORTS.map((z) => {
  const w = way(z, long), [a, b] = [w[3], w[4]], d = b.map((v, i) => v - a[i]), l = Math.hypot(...d);
  return { p: [s * b[0], b[1], b[2]], d: [s * d[0] / l, d[1] / l, d[2] / l] };
}));
const STUB = 0.42;                               // how much of that way the plain pipes go
export const MOUTHS = mouths(1), STUBS = mouths(STUB);
/** Round bar whose radius and colour change along the way; open: the last ring is a mouth to look into. */
function hose(k, pts, radii, cols, seg = 7, open = false) {
  const n = pts.length, sub = (a, b) => a.map((v, i) => v - b[i]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const T = pts.map((p, i) => unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  const ring = (i, r, back = 0) => { const t = T[i], u = unit(cr([0, 0, 1], t)), w = cr(t, u); return Array.from({ length: seg }, (_, j) => { const a = j / seg * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return pts[i].map((v, e) => v + u[e] * c + w[e] * s - t[e] * back); }); };
  const R = pts.map((_, i) => ring(i, radii[i])), band = (A, B, col) => { for (let j = 0; j < seg; j++) { const m = (j + 1) % seg; k.quad(A[j], A[m], B[m], B[j], col); } };
  for (let i = 0; i + 1 < n; i++) k.with({ surf: cols[i][1] }, () => band(R[i], R[i + 1], cols[i][0]));
  if (!open) return void k.with({ surf: cols[n - 2][1] }, () => k.fan(R[n - 1], cols[n - 2][0]));
  const L = ring(n - 1, radii[n - 1] * 0.76);
  k.with({ surf: cols[n - 2][1] }, () => band(R[n - 1], L, cols[n - 2][0]));
  matte(k, () => { const c = pts[n - 1].map((v, e) => v - T[n - 1][e] * 0.05); for (let j = 0; j < seg; j++) k.tri(L[j], L[(j + 1) % seg], c, 0x15110f); });
}
/** Use inside kit.mirror. show: fat, swept up and back, a burnt-gold tip. plain: short stubs. rusty: one has broken off. */
export function pipes(k, kind, sx = 1) {
  PORTS.forEach((z, i) => {
    if (kind === 'show') {
      const w = way(z), e = w[4], m = w[2].map((v, a) => lerp(v, e[a], 0.66));
      hose(k, [w[0], w[1], w[2], m, e], [0.041, 0.043, 0.046, 0.049, 0.053], [[CH, 'chrome'], [CH, 'chrome'], [CH, 'chrome'], [0xf0a63a, 'chrome']], 7, true);
      return;
    }
    const lost = kind === 'rusty' && i === (sx > 0 ? 1 : 2), w = way(z, lost ? -0.05 : STUB), c = kind === 'rusty' ? [i % 2 ? RUST : 0x8a5434, 'matte'] : [0x8b929a, 'satin'];
    hose(k, lost ? w.slice(0, 3) : [w[0], w[1], w[2], w[4]], lost ? [0.034, 0.035, 0.035] : [0.034, 0.035, 0.035, 0.036], [c, c, c], 5, true);
  });
}

// ---------------------------------------------------------------- engine
/** An outline in x / y pushed from z1 back to z0, open at its lower side: ribs, housings. */
function slab(k, out, z0, z1, col, back = true) {
  for (let i = 0; i + 1 < out.length; i++) { const [a, b] = [out[i], out[i + 1]]; k.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], col); }
  k.fan(out.map(([x, y]) => [x, y, z1]), col); if (back) k.fan(out.map(([x, y]) => [x, y, z0]).reverse(), col);
}
const arch = (w, y0, y1, c) => [[w, y0], [w, y1 - c], [w - c, y1], [c - w, y1], [-w, y1 - c], [-w, y0]];

/** Block, heads and sump: the same at every stage, only the colours differ. */
function block(k, col, head, surf) {
  k.with({ surf }, () => {
    k.box(0.25, 0.27, 0.56, col, 0, 0.47, ENG); k.box(0.17, 0.08, 0.4, DARK, 0, 0.315, ENG - 0.05);
    k.mirror(() => k.at(0.165, 0.615, ENG, 0, 0, -0.72, () => k.box(0.15, 0.13, 0.57, head)));
  });
}
/** A valve cover: three ribs along it, dark between them. */
function covers(k, col, surf, { groove = DARK, only = 0 } = {}) {
  k.mirror((sx) => {
    if (only && sx !== only) return;
    k.at(0.213, 0.688, ENG, 0, 0, -0.72, () => {
      k.with({ surf }, () => k.box(0.172, 0.062, 0.585, col, 0, 0, 0, 0.02));
      if (groove != null) matte(k, () => { for (const x of [-0.034, 0.034]) k.quad([x - 0.014, 0.0355, 0.24], [x + 0.014, 0.0355, 0.24], [x + 0.014, 0.0355, -0.24], [x - 0.014, 0.0355, -0.24], groove); });
    });
  });
}
const SC = { z1: 0.9, lean: 0.05, y0: 0.968, y1: 1.166, w: 0.222 };      // front face of the scoop: it leans back, so the intakes also show from above
const TILT = Math.atan2(SC.lean, SC.y1 - SC.y0), faceZ = (y) => SC.z1 - SC.lean * (y - SC.y0) / (SC.y1 - SC.y0);
/** The three intakes: middle of each flap; they look along (0, sin tilt, cos tilt). */
export const INTAKES = [-0.133, 0, 0.133].map((x) => ({ p: [x, 1.066, faceZ(1.066) + 0.004], tilt: TILT, r: 0.049 }));

function scoop(k) {
  // sections from the mouth to the tail: [z at its foot, half width, foot, top, how far the top leans back]
  const S = [[SC.z1, SC.w, SC.y0, SC.y1, SC.lean], [0.8, 0.224, 0.958, 1.176, 0.02], [0.63, 0.212, 0.955, 1.168, 0], [0.5, 0.186, 0.955, 1.13, -0.01], [0.405, 0.14, 0.96, 1.055, -0.025]];
  const ring = ([z, w, a, b, l], g = 1, dz = 0) => { const m = (a + b) / 2, half = [[w * 0.96, a], [w, a + 0.03], [w, b - 0.055], [w - 0.018, b - 0.018], [w - 0.06, b], [0, b + 0.006]];
    return [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => { const X = x * g, Y = m + (y - m) * g; return [X, Y, z - l * (Y - a) / (b - a) + dz]; }); };
  const R = S.map((s) => ring(s)), n = R[0].length;
  k.with({ surf: 'paint' }, () => {
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < n; j++) k.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], SCOOP);
    k.fan(R[R.length - 1].slice().reverse(), role(SCOOP, 0.8));
  });
  // chrome frame, dark plate, three intakes with their flaps shut
  const O = ring(S[0], 1.03, 0.014), I = ring(S[0], 0.86, 0.014), B = ring(S[0], 1.03, -0.012), P = ring(S[0], 0.87, 0.002);
  chrome(k, () => { for (let j = 0; j < n; j++) { const m = (j + 1) % n; k.quad(O[j], O[m], I[m], I[j], CH); if (m) k.quad(O[j], B[j], B[m], O[m], CH); } });
  matte(k, () => k.fan(P, 0x23272d));
  for (const { p, r } of INTAKES) k.at(p[0], p[1], p[2], -TILT, 0, 0, () => {
    chrome(k, () => k.lathe([[r * 1.24, 0], [r * 1.18, 0.016], [r, 0.018], [r, 0.002]], CH, 0, 0, 0, 'z', 10));
    satin(k, () => { k.fan(ngon(r, 10).map(([x, y]) => [x, y, 0.004]), GOLD); k.box(r * 1.9, 0.016, 0.008, role(GOLD, 0.6), 0, 0, 0.0085); });
  });
}
function blower(k) {
  satin(k, () => { k.box(0.21, 0.09, 0.44, IRON, 0, 0.735, ENG); slab(k, arch(0.15, 0.765, 0.935, 0.045), ENG - 0.225, ENG + 0.225, DARK); });
  chrome(k, () => {
    for (let i = 0; i < 6; i++) { const z = ENG - 0.2 + i * 0.08; slab(k, arch(0.168, 0.775, 0.95, 0.05), z - 0.019, z + 0.019, CH, i === 0); }
    k.box(0.27, 0.03, 0.36, CH, 0, 0.957, ENG);
    k.cyl(0.075, 0.066, 0.05, CH, 0, 0.855, ENG + 0.25, 'z', 10, 0, [false, true]);
  });
  // belt round two pulleys in front of the engine
  const z = 0.945, w = 0.036, [ya, yb, ra, rb] = [0.862, 0.5, 0.088, 0.076], P = [];
  for (let i = 0; i <= 7; i++) { const a = -0.05 + i / 7 * (Math.PI + 0.1); P.push([Math.cos(a) * ra, ya + Math.sin(a) * ra]); }
  for (let i = 0; i <= 5; i++) { const a = Math.PI + 0.1 + i / 5 * (Math.PI - 0.2); P.push([Math.cos(a) * rb, yb + Math.sin(a) * rb]); }
  plastic(k, () => {
    const n = P.length, I = P.map(([x, y], i) => { const c = i < 8 ? ya : yb, r = i < 8 ? ra : rb; return [x * (r - 0.02) / r, c + (y - c) * (r - 0.02) / r]; });
    for (let i = 0; i < n; i++) { const m = (i + 1) % n, [a, b, c, d] = [P[i], P[m], I[m], I[i]], col = i % 2 ? 0x1f2328 : 0x343a41;
      k.quad([a[0], a[1], z + w], [a[0], a[1], z - w], [b[0], b[1], z - w], [b[0], b[1], z + w], col); k.quad([a[0], a[1], z + w], [b[0], b[1], z + w], [c[0], c[1], z + w], [d[0], d[1], z + w], 0x1f2328); }
  });
  chrome(k, () => { for (const [y, r] of [[ya, ra - 0.014], [yb, rb - 0.014]]) k.lathe([[r, w - 0.006], [r * 0.45, w - 0.012], [r * 0.4, w + 0.012], [0, w + 0.014]], CH, 0, y, z, 'z', 10); });
}
function leads(k) {
  plastic(k, () => {
    k.cyl(0.05, 0.044, 0.1, 0x22262b, 0, 0.89, 0.352, 'y', 8);
    k.mirror(() => PORTS.forEach((z, i) => k.tube([[0.03 + i * 0.008, 0.94, 0.352], [0.17, 0.875 + i * 0.012, lerp(0.352, z, 0.35)], [0.262, 0.765, lerp(0.352, z, 0.82)], [0.292, 0.645, z - 0.05]], 0.0145, 0xd8362c, 3)));
  });
}
/** kind: 'show' chrome, blower and scoop | 'plain' red covers and a round filter | 'wreck' rusty, one cover gone. */
export function engine(k, kind) {
  if (kind === 'show') { block(k, 0xb23a2a, 0x9aa3ab, 'satin'); covers(k, CH, 'chrome'); blower(k); scoop(k); leads(k); return; }
  if (kind === 'plain') {
    block(k, IRON, 0x7d868e, 'satin'); covers(k, 0xc8412f, 'plastic', { groove: 0x8c2c20 });
    satin(k, () => { k.box(0.2, 0.09, 0.4, 0x8b929a, 0, 0.72, ENG, 0.02); k.cyl(0.06, 0.05, 0.07, 0x8b929a, 0, 0.79, ENG, 'y', 8); });
    plastic(k, () => k.cyl(0.165, 0.165, 0.075, 0x22262b, 0, 0.858, ENG, 'y', 14));
    chrome(k, () => { k.cyl(0.155, 0.14, 0.02, CH, 0, 0.905, ENG, 'y', 14); k.cyl(0.024, 0.02, 0.022, CH, 0, 0.924, ENG, 'y', 6); });
    return;
  }
  block(k, 0x6b4a38, 0x75543f, 'matte'); covers(k, RUST, 'matte', { groove: 0x4a2f22, only: 1 });
  matte(k, () => k.box(0.2, 0.07, 0.4, 0x5d4032, 0, 0.72, ENG));
}
/** What lies over the intake in the wash and in the paint booth. h: top, w / d: half width and half length. */
export function bag(k, z, w, d, y0, y1) {
  const O = [[1, 0.35], [1, 0.75], [0.75, 1], [0.3, 1], [-0.3, 1], [-0.75, 1], [-1, 0.75], [-1, 0.35], [-1, -0.35], [-1, -0.75], [-0.75, -1], [0, -1], [0.75, -1], [1, -0.75], [1, -0.35]];
  const row = (g, y, puff = 0) => O.map(([a, b], i) => [a * (w * g + (i % 2 ? puff : 0)), y, z + b * (d * g + (i % 2 ? puff : 0))]), n = O.length;
  const R = [row(0.9, y0), row(1, y0 + 0.02), row(1, y0 + 0.055), row(1.07, y0 + 0.1, 0.014), row(1.05, lerp(y0, y1, 0.62), -0.01), row(0.94, y1 - 0.03, 0.01), row(0.62, y1)];
  matte(k, () => { R.slice(0, -1).forEach((r, i) => { for (let j = 0; j < n; j++) { const m = (j + 1) % n; k.quad(r[m], r[j], R[i + 1][j], R[i + 1][m], i === 1 ? 0x2f6fb0 : j % 2 ? 0xe0a93a : 0xd09a2f); } }); k.fan(R[6].slice().reverse(), 0xe0a93a); });
}

// ---------------------------------------------------------------- nose
/** A big round lamp on its stalk: dark steel bowl, chrome ring, warm glass with a brighter middle. */
export function lamp(k, [x, y, z], r) {
  k.with({ surf: 'satin' }, () => k.lathe([[0, -0.17], [r * 0.6, -0.14], [r * 0.95, -0.05], [r, 0.01]], 0x7d868f, x, y, z, 'z', 11));
  chrome(k, () => k.lathe([[r, 0.0], [r * 1.12, 0.022], [r * 0.9, 0.05]], CH, x, y, z, 'z', 11));
  k.with({ surf: 'lens' }, () => k.lathe([[r * 0.9, 0.046], [r * 0.6, 0.066], [0, 0.076]], 0xffe7a6, x, y, z, 'z', 11, { colAt: (i, j) => (j ? 0xfff8df : 0xffe2a0) }));
}
/** Radiator shell: tall, round at the top, upright bars. bars: which of the six are left. */
export function grille(k, { z = 1.045, d = 0.1, bars = [0, 1, 2, 3, 4, 5], col = CH, surf = 'chrome' } = {}) {
  const half = [[0.13, 0.33], [0.185, 0.385], [0.222, 0.55], [0.222, 0.69], [0.19, 0.785], [0.12, 0.845], [0, 0.866]], out = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  const inn = out.map(([x, y]) => [x * 0.79, 0.585 + (y - 0.585) * 0.82]), n = out.length, c = 0.02, cut = out.map(([x, y]) => [x * 0.93, 0.585 + (y - 0.585) * 0.945]);
  k.with({ surf }, () => {
    for (let i = 0; i < n; i++) { const m = (i + 1) % n, q = (l, j, e) => [l[j][0], l[j][1], z + e];
      k.quad(q(out, i, d - c), q(out, i, 0), q(out, m, 0), q(out, m, d - c), col); k.quad(q(out, i, d - c), q(out, m, d - c), q(cut, m, d), q(cut, i, d), col); k.quad(q(cut, i, d), q(cut, m, d), q(inn, m, d - 0.004), q(inn, i, d - 0.004), col); }
    for (const i of bars) { const x = (i - 2.5) * 0.054, top = Math.abs(x) > 0.1 ? 0.74 : 0.79; k.box(0.026, top - 0.4, 0.016, col, x, (top + 0.4) / 2 - 0.01, z + d - 0.006); }
  });
  matte(k, () => { k.fan(inn.map(([x, y]) => [x, y, z + d - 0.03]), 0x15181c); k.fan(out.map(([x, y]) => [x, y, z]).reverse(), 0x2a2e34); });
}
/** The mascot on the radiator cap: a small golden wrench standing on its handle. */
export function wrench(k, z = 1.09, y = 0.866) {
  chrome(k, () => k.cyl(0.034, 0.028, 0.03, CH, 0, y + 0.01, z, 'y', 8));
  satin(k, () => k.at(0, y + 0.02, z, -0.16, 0.5, 0, () => {
    k.box(0.024, 0.09, 0.02, GOLD, 0, 0.045, 0);
    for (const s of [-1, 1]) k.at(s * 0.02, 0.107, 0, 0, 0, s * -0.32, () => k.box(0.021, 0.052, 0.024, GOLD));
    k.box(0.05, 0.022, 0.024, GOLD, 0, 0.088, 0);
  }));
}

// ---------------------------------------------------------------- flame paint
/** Colour of the flames at `f`: 0 at the root (yellow) .. 1 at the tip (orange). Roles 'fire', 'heart', 'line'. */
const glow = (f) => role('fire', 1, Math.round(smooth(0.04, 0.8, f) * 6) / 6, 'heart');
const WIDE = [[0, 1], [0.1, 0.7], [0.25, 0.5], [0.44, 0.48], [0.63, 0.38], [0.82, 0.2], [1, 0]];      // a lick: where, how wide. It leaves the field, waists, swells and runs out in a point
/**
 * Long licks blown back over the skin seen from `dir`, a thin pale line round them. They start where the shell itself is
 * painted yellow (hotrod.js). Each lick is a strip laid over the skin point by point: cheap, and it bends with the panel.
 * from: z of the roots, licks: [place across, half width, length, swing at the tip, share of a wave], cuts: seams of the doors, left open,
 * lead: they reach this far over the yellow shell, filter: which part of the skin.
 */
export function flames(k, on, dir, { from, licks, cuts = [], line = 0.014, off = 0.0075, step = 0.005, tip = 0.05, lead = 0, filter = null }) {
  const top = dir === 'top', reach = Math.max(...licks.map((l) => l[2])), put = (z, v, d) => { const h = top ? on.hit(dir, v, z, filter) : on.hit(dir, z, v, filter); return h && h.surf === 'paint' ? { p: h.p.map((e, i) => e + h.n[i] * d), n: h.n, part: h.part } : null; };
  for (const [v, w, len, swing, wave = 0.3] of licks) {
    const mid = (t) => v + swing * (smooth(0, 1, t) + wave * Math.sin(Math.max(0, t) * Math.PI * 2)), half = (t) => { if (t <= 0) return w; for (let i = 1; i < WIDE.length; i++) if (t <= WIDE[i][0]) { const [a, b] = [WIDE[i - 1], WIDE[i]]; return w * lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return 0; };
    for (const pale of [true, false]) {
      const L = len + (pale ? tip : 0), T = WIDE.map(([t]) => t), wide = (t) => (pale ? half(Math.min(1, t * L / len)) + line * (1 - smooth(0.8, 1, t)) : half(t)), at = (t) => mid(Math.min(1, t * L / len));
      for (const c of cuts) for (const e of [0.0095, -0.0095]) { const t = (from - c - e) / L; if (t > 0 && t < 1) T.push(t); }
      if (lead && !pale) T.push(-lead / L);
      T.sort((a, b) => a - b);
      for (let i = 0; i + 1 < T.length; i++) {
        const [a, b] = [T[i], T[i + 1]], za = from - a * L, zb = from - b * L;
        if (b - a < 1e-4 || cuts.some((c) => Math.abs((za + zb) / 2 - c) < 0.007)) continue;
        const d = off + (pale ? 0 : step), q = [put(za, at(a) - wide(a), d), put(zb, at(b) - wide(b), d), put(zb, at(b) + wide(b), d), put(za, at(a) + wide(a), d)];
        if (q.some((h) => !h)) continue;
        if (dir !== 'left') q.reverse();
        const col = pale ? 'line' : q.map((h) => glow((from - h.p[2]) / reach)), part = q[1].part;
        k.with({ part, surf: 'paint', lay: true }, () => k.quad(...q.map((h) => h.p), col, q.map((h) => h.n)));
      }
    }
  }
}

/** The licks of the finished car: a round gap at the root, then a long even taper into a point. [where, how wide] */
const SHARP = [[0, 1], [0.045, 0.74], [0.11, 0.6], [0.24, 0.53], [0.4, 0.47], [0.55, 0.38], [0.7, 0.26], [0.85, 0.13], [1, 0]];
const hot = (f) => role('fire', 1, Math.round(smooth(0.02, 0.62, f) * 6) / 6, 'heart');
/**
 * Sharper licks with S-curves and forks. list: [place across, half width at the root, length, hook at the tip, S-swing, start].
 * start > 0: a side lick, it grows out of the belly of a longer one that far behind the roots. All pale strips lie under all
 * coloured ones, so a fork gets one line round the whole.
 */
export function licks(k, on, dir, { from, list, cuts = [], line = 0.0125, off = 0.0075, step = 0.0045, tip = 0.045, lead = 0, filter = null }) {
  const top = dir === 'top', reach = Math.max(...list.map((l) => (l[5] ?? 0) + l[2])), put = (z, v, d) => { const h = top ? on.hit(dir, v, z, filter) : on.hit(dir, z, v, filter); return h && h.surf === 'paint' ? { p: h.p.map((e, i) => e + h.n[i] * d), n: h.n, part: h.part } : null; };
  list.forEach(([v, w, len, hook, swing, start = 0]) => {
    const root = from - start, mid = (t) => v + hook * t * t * (0.4 + 0.6 * t) + swing * Math.sin(t * Math.PI * 1.7), half = (t) => { const e = Math.max(0, t); for (let i = 1; i < SHARP.length; i++) if (e <= SHARP[i][0]) { const [a, b] = [SHARP[i - 1], SHARP[i]]; return w * lerp(a[1], b[1], (e - a[0]) / (b[0] - a[0])); } return 0; };
    for (const pale of [true, false]) {
      // the line runs on a little past the point of the colour
      const L = len + (pale ? tip : 0), U = (t) => Math.min(1.02, t * L / len), T = SHARP.map(([t]) => (pale ? t * len / L : t)).filter((t) => !start || t === 0 || t > 0.1);
      if (pale) T.push(1); if (lead && !pale && !start) T.push(-lead / L, -lead / L / 2);
      for (const c of cuts) for (const e of [0.0095, -0.0095]) { const t = (root - c - e) / L; if (t > 0 && t < 1) T.push(t); }
      T.sort((a, b) => a - b);
      const wide = (t) => half(U(t)) + (pale ? line * (1 - smooth(0.7, 1, t)) : 0), d = off + (pale ? 0 : step + (start ? 0.0045 : 0));
      // where the panel ends before the lick does, the lick ends with it
      const edge = (z, t, side) => { for (let g = 1; g > 0.5; g -= 0.08) { const h = put(z, mid(U(t)) + side * g * wide(t), d); if (h) return h; } return null; };
      for (let i = 0; i + 1 < T.length; i++) {
        const [a, b] = [T[i], T[i + 1]], za = root - a * L, zb = root - b * L;
        if (b - a < 1e-4 || cuts.some((c) => Math.abs((za + zb) / 2 - c) < 0.007)) continue;
        const q = [edge(za, a, -1), edge(zb, b, -1), edge(zb, b, 1), edge(za, a, 1)];
        if (q.some((h) => !h)) continue;
        if (dir !== 'left') q.reverse();
        const col = pale ? 'line' : q.map((h) => hot((from - h.p[2]) / reach)), part = q[1].part;
        k.with({ part, surf: 'plastic', lay: true }, () => k.quad(...q.map((h) => h.p), col, q.map((h) => h.n)));      // less gloss than the body: the studio lights must not wash the flames out
      }
    }
  });
}
