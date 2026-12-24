// Things fixed to walls and posts: lamps, pipes, gutters, sign boards. Wall frame (outer face z = 0, facing +z) unless the
// comment says otherwise. k = the Sculpt for solid parts, g = the Sculpt for glowing parts (built with glowMat).
import { darker, lighter, TONE } from './color.js';
import { rectPts, ringPts } from './outline.js';

/** Enamel dome lamp on a swan neck. Pair it with shade.js `lamp({ x, y: y - 0.15, z: out })` on the wall and floor behind. */
export function domeLamp(k, g, { x, y, out = 0.6, r = 0.26, c = TONE.mustard, arm = TONE.steelDark }) {
  k.cyl(0.075, 0.075, 0.075, arm, x, y + 0.18, 0, { seg: 8, rx: Math.PI / 2 });
  k.tube([[x, y + 0.18, 0.03], [x, y + 0.18, out * 0.35], [x, y + 0.42, out * 0.7], [x, y + 0.42, out], [x, y + 0.2, out]], 0.028, arm, 0, 0, 0, { sides: 6, bend: 0.16, bendN: 3, caps: false });
  k.lathe([[r, 0], [r + 0.02, 0.03, 0.015], [r * 0.82, r * 0.42, 0.12, 2], [0.07, r * 0.72, 0.03], [0.06, r * 0.98, 0.02], [0, r]], [darker(c, 0.08), lighter(c, 0.12)], x, y, out, { seg: 14, fade: 0 });
  g.lathe([[0, -0.05], [r * 0.6, -0.035], [r * 0.93, 0]], TONE.warm, x, y, out, { seg: 12, fade: 0 });    // the light, seen from below
}
/** Ball lamp on a short collar, standing at x, y, z (free frame). */
export function globeLamp(k, g, { x, y, z, r = 0.2, c = TONE.steelDark }) {
  k.lathe([[r * 0.75, 0], [r * 0.75, 0.05, 0.02], [r * 0.5, 0.1, 0.02], [0, 0.1]], c, x, y, z, { seg: 12 });
  g.ball(r, r, r, [0xffdc8a, 0xfff6da], x, y + 0.08 + r * 0.9, z, { detail: 1, fade: 0 });
  k.lathe([[r * 0.42, 0], [r * 0.3, 0.05, 0.02], [0, 0.07]], c, x, y + 0.06 + r * 1.86, z, { seg: 10 });
}
/** Bulkhead lamp: an oval lens in a guard, flat on the wall. */
export function bulkheadLamp(k, g, { x, y, w = 0.34, h = 0.2, c = TONE.steelDark }) {
  k.box(w, h, 0.07, c, x, y, 0.035, { r: 0.03, open: 'z' });
  g.box(w - 0.09, h - 0.09, 0.05, [0xffe2a0, 0xfff6da], x, y + 0.045, 0.085, { r: 0.025, open: 'z', fade: 0 });
  k.box(0.035, h - 0.02, 0.04, c, x, y + 0.01, 0.115, { r: 0.012, open: 'z' });
}
/** Half-round gutter along x at height y. */
export const gutter = (k, { x0, x1, y, r = 0.09, c = TONE.steelMid }) =>
  k.mould([[x0, 0], [x1, 0]], [[0, y - r], [r * 1.5, y - r, r * 0.8, 2], [r * 1.9, y, 0.01], [r * 1.6, y, 0.005], [0.02, y - r * 0.5]], c);
/** Downpipe with a kick-out at the foot. */
export function downpipe(k, { x, y0 = 0, y1, r = 0.055, c = TONE.steelMid, out = 0.08 }) {
  k.tube([[x, y1, out], [x, y0 + 0.16, out], [x, y0 + 0.05, out + 0.16]], r, c, 0, 0, 0, { sides: 7, bend: 0.1 });
  for (let y = y0 + 0.5; y < y1 - 0.2; y += 1.1) k.box(r * 3.2, 0.06, out + r * 0.6, darker(c, 0.2), x, y, (out + r * 0.6) / 2, { r: 0.015, open: 'z' });
}
/** Pipes or cable runs in the wall frame: pts [x, y] at distance out, with clamps every metre or so. */
export function pipeRun(k, pts, { r = 0.04, c = TONE.coral, out = 0.09, clamps = [] } = {}) {
  k.tube(pts.map(([x, y]) => [x, y, out]), r, c, 0, 0, 0, { sides: 7, bend: r * 3.5, bendN: 2 });
  for (const [x, y] of clamps) k.box(0.07, r * 3.1, out + r * 1.4, TONE.iron, x, y - r * 1.55, (out + r * 1.4) / 2, { r: 0.012, open: 'z' });
}
/**
 * Sign board standing on y = 0, centred on x = 0: a thick rounded panel with a raised rim. The drawn face goes at
 * z = depth / 2 + 0.012 (signs.js). bulbs = number of marquee bulbs round the rim (they glow).
 */
export function signBoard(k, g, { w, h, depth = 0.22, r = 0.22, rim = 0.13, c = TONE.navy, rimC = TONE.coral, back = null, bulbs = 0, bulbR = 0.055, lip = 0.05 }) {
  k.extrude(rectPts(w, h, r, true), depth, rimC, 0, 0, -depth / 2, { back: true, bevel: 0.03, n: 3, fade: 0.12 });
  if (back !== null) k.extrude(rectPts(w - 0.1, h - 0.1, r - 0.05), 0.03, back, 0, h / 2, -depth / 2, { bevel: 0.01, ry: Math.PI });
  // the rim: a frame that stands proud of the face
  const inner = rectPts(w - rim * 2, h - rim * 2, Math.max(0.03, r - rim)).map(([a, b, q]) => [a, b + h / 2, q]);
  k.extrude(rectPts(w, h, r, true), lip, rimC, 0, 0, depth / 2 - 0.002, { bevel: 0.02, n: 3, fade: 0.05, holes: [[...inner].reverse()] });
  k.extrude(inner, 0.008, c, 0, 0, depth / 2, { bevel: 0, n: 3, fade: 0 });
  if (!bulbs) return;
  const per = 2 * (w + h) - 8 * (rim / 2), step = per / bulbs, hw = w / 2 - rim / 2, hh = h / 2 - rim / 2;
  for (let i = 0; i < bulbs; i++) {
    let s = i * step + step / 2, x, y;
    if (s < hw * 2) { x = -hw + s; y = hh; } else if ((s -= hw * 2) < hh * 2) { x = hw; y = hh - s; } else if ((s -= hh * 2) < hw * 2) { x = hw - s; y = -hh; } else { x = -hw; y = -hh + (s - hw * 2); }
    const cr = r - rim / 2, ex = Math.abs(x) - (hw - cr), ey = Math.abs(y) - (hh - cr);
    if (ex > 0 && ey > 0) { const l = Math.hypot(ex, ey) / cr; x = Math.sign(x) * (hw - cr + ex / l); y = Math.sign(y) * (hh - cr + ey / l); }
    g.ball(bulbR, bulbR, bulbR, [0xffe08c, 0xfffbe8], x, h / 2 + y, depth / 2 + lip + bulbR * 0.35, { detail: 0, fade: 0 });
  }
}
/** Ring spanner outline, both ends open, standing upright: length l. Use with extrude. */
export function wrenchPts(l = 1, w = 0.15) {
  const q = l / 2, r = w * 1.45, pts = [], n = 6;
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  const up = q - r, D = Math.PI / 180;
  arc(0, up, -62 * D, 68 * D); pts.push([w * 0.42, up - r * 0.02], [-w * 0.42, up - r * 0.02]); arc(0, up, 112 * D, 242 * D);
  arc(0, -up, 118 * D, 248 * D); pts.push([-w * 0.42, -up + r * 0.02], [w * 0.42, -up + r * 0.02]); arc(0, -up, 292 * D, 422 * D);
  return pts;
}
export const wrench = (k, l, depth, c, x, y, z, o = {}) => k.extrude(wrenchPts(l, o.w ?? l * 0.14), depth, c, x, y, z, { bevel: 0.02, back: true, ...o });
export const gearPts = (r, teeth = 9, deep = 0.22) => { const p = []; for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2, s = Math.PI / teeth, i2 = r * (1 - deep); for (const [d, q] of [[-0.62, i2], [-0.36, r], [0.36, r], [0.62, i2]]) p.push([Math.cos(a + d * s) * q, Math.sin(a + d * s) * q]); } return p; };
export { ringPts };
