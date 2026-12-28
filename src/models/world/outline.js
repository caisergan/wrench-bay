// 2D outlines with rounded corners and normals: the base of every lathe, extrusion, sweep and wall relief of the kit.
// The trick that keeps triangle counts low: a rounded corner of ONE segment whose two ends keep the normals of the
// neighbouring flat faces is lit exactly like a round edge. So n = 1 is enough almost everywhere.

/**
 * pts: [x, y, radius?, segments?] each. Closed outlines run counter-clockwise (outside on the right of the direction of
 * travel). Returns [{ x, y, nx, ny }]; a corner without a radius gives two points in one place (a hard edge).
 */
export function outline(pts, { closed = true, r = 0, n = 1 } = {}) {
  const out = [], N = pts.length;
  const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; };
  for (let i = 0; i < N; i++) {
    const p = pts[i], hasPrev = closed || i > 0, hasNext = closed || i < N - 1;
    const d1 = hasPrev ? dir(pts[(i + N - 1) % N], p) : null, d2 = hasNext ? dir(p, pts[(i + 1) % N]) : null;
    if (!d1 || !d2) { const d = d1 ?? d2; out.push({ x: p[0], y: p[1], nx: d[1], ny: -d[0] }); continue; }
    const cross = d1[0] * d2[1] - d1[1] * d2[0], dot = Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]));
    const turn = Math.acos(dot);
    if (turn < 1e-3) { out.push({ x: p[0], y: p[1], nx: d1[1], ny: -d1[0] }); continue; }
    const rad = p[2] ?? r, seg = p[3] ?? n;
    if (!(rad > 0)) { out.push({ x: p[0], y: p[1], nx: d1[1], ny: -d1[0] }, { x: p[0], y: p[1], nx: d2[1], ny: -d2[0] }); continue; }
    const t = Math.min(rad * Math.tan(turn / 2), d1[2] * 0.499, d2[2] * 0.499), R = t / Math.tan(turn / 2), s = cross > 0 ? 1 : -1;
    const cx = p[0] - d1[0] * t - s * d1[1] * R, cy = p[1] - d1[1] * t + s * d1[0] * R, a0 = Math.atan2(-d1[0], d1[1]);
    for (let k = 0; k <= seg; k++) {
      const a = a0 + s * turn * (k / seg), nx = Math.cos(a), ny = Math.sin(a);
      out.push({ x: cx + s * nx * R, y: cy + s * ny * R, nx, ny });
    }
  }
  return out;
}

/** Rounded rectangle centred on (0, 0) (or from its bottom edge with base = true). */
export const rectPts = (w, h, r = 0, base = false) => {
  const y = base ? 0 : -h / 2;
  return [[-w / 2, y, r], [w / 2, y, r], [w / 2, y + h, r], [-w / 2, y + h, r]];
};
/** Regular shape: n corners on a circle, optionally alternating with an inner radius (gears, stars, flowers). */
export function ringPts(n, r, { inner = null, turn = 0, round = 0, squash = 1 } = {}) {
  const out = [], m = inner == null ? n : n * 2;
  for (let i = 0; i < m; i++) { const a = turn + (i / m) * Math.PI * 2, q = inner != null && i % 2 ? inner : r; out.push([Math.cos(a) * q, Math.sin(a) * q * squash, round]); }
  return out;
}

/** 3D polyline with its corners rounded (quadratic bends, n segments each). pts: [x, y, z, radius?]. */
export function roundPath(pts, r = 0.1, n = 2, closed = false) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[i], a = closed || i > 0 ? pts[(i + N - 1) % N] : null, b = closed || i < N - 1 ? pts[(i + 1) % N] : null, rad = p[3] ?? r;
    if (!a || !b || !(rad > 0)) { out.push([p[0], p[1], p[2]]); continue; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]), lb = Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]), t = Math.min(rad, la * 0.49, lb * 0.49);
    const A = [0, 1, 2].map((c) => p[c] + ((a[c] - p[c]) / la) * t), B = [0, 1, 2].map((c) => p[c] + ((b[c] - p[c]) / lb) * t);
    for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; out.push([0, 1, 2].map((c) => v * v * A[c] + 2 * u * v * p[c] + u * u * B[c])); }
  }
  return out;
}
