// Curves the car bodies are drawn with. All of them are built once per type.

/** Smooth y(x) through points [[x, y], ...] (ascending x) that never overshoots between them (monotone cubic); held flat
 *  past the ends. */
export function curve(pts) {
  const n = pts.length;
  if (n === 1) return () => pts[0][1];
  const h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1];
    m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const t = (x - pts[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    return pts[i][1] * (2 * t3 - 3 * t2 + 1) + h[i] * m[i] * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + h[i] * m[i + 1] * (t3 - t2);
  };
}

/**
 * Half of a car outline seen from above: points [x, z] from the front centre (x = 0) round the side (x > 0) to the rear
 * centre (x = 0). Smooth and square to the centre line at both ends. at(s): { x, z, nx, nz } with s in 0..1 along its
 * length and (nx, nz) pointing outwards.
 */
export class Outline {
  constructor(pts) {
    const mir = (p) => [-p[0], p[1]];
    const P = [mir(pts[1]), ...pts, mir(pts[pts.length - 2])], N = 28;
    this.tab = [];
    for (let i = 1; i + 2 < P.length; i++) {
      const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      const k = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])));   // centripetal: no loops
      const t0 = 0, t1 = t0 + k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
      for (let j = i === 1 ? 0 : 1; j <= N; j++) {
        const t = t1 + (t2 - t1) * j / N, q = [0, 1].map((e) => {
          const A1 = ((t1 - t) * a[e] + (t - t0) * b[e]) / (t1 - t0), A2 = ((t2 - t) * b[e] + (t - t1) * c[e]) / (t2 - t1);
          const A3 = ((t3 - t) * c[e] + (t - t2) * d[e]) / (t3 - t2);
          const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
          return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
        });
        this.tab.push(q);
      }
    }
    this.len = [0];
    for (let i = 1; i < this.tab.length; i++) this.len.push(this.len[i - 1] + Math.hypot(this.tab[i][0] - this.tab[i - 1][0], this.tab[i][1] - this.tab[i - 1][1]));
    this.total = this.len[this.len.length - 1];
    this.xMax = Math.max(...this.tab.map((p) => p[0]));
    this.iMax = this.tab.findIndex((p) => p[0] === this.xMax);
  }
  at(s) {
    const L = Math.max(0, Math.min(1, s)) * this.total;
    let lo = 0, hi = this.len.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.len[m] <= L) lo = m; else hi = m; }
    const t = (L - this.len[lo]) / (this.len[hi] - this.len[lo] || 1), a = this.tab[lo], b = this.tab[hi];
    // direction from the neighbours, so it turns smoothly
    const p = this.tab[Math.max(0, lo - 1)], q = this.tab[Math.min(this.tab.length - 1, hi + 1)];
    let dx = q[0] - p[0], dz = q[1] - p[1];
    if (lo === 0 && t < 0.5) { dx = 1; dz = 0; } else if (hi === this.tab.length - 1 && t > 0.5) { dx = -1; dz = 0; }
    const l = Math.hypot(dx, dz) || 1;
    return { s: L / this.total, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: -dz / l, nz: dx / l };
  }
  _find(test) {
    for (let i = 1; i < this.tab.length; i++) {
      const f = test(this.tab[i - 1], this.tab[i], i);
      if (f !== null) return (this.len[i - 1] + (this.len[i] - this.len[i - 1]) * f) / this.total;
    }
    return null;
  }
  /** s where the outline passes z on its way to the rear. */
  sAtZ(z) { return this._find((a, b) => (a[1] >= z && b[1] < z ? (a[1] - z) / (a[1] - b[1]) : null)) ?? (z > this.tab[0][1] ? 0 : 1); }
  /** s where the front (rear = false) or rear face passes x. */
  sAtX(x, rear = false) {
    if (x <= 0) return rear ? 1 : 0;
    const f = this._find((a, b, i) => (rear ? (i > this.iMax && a[0] >= x && b[0] < x ? (a[0] - x) / (a[0] - b[0]) : null)
      : (i <= this.iMax && a[0] < x && b[0] >= x ? (x - a[0]) / (b[0] - a[0]) : null)));
    return f ?? this.len[this.iMax] / this.total;
  }
  /** Half width at z (widest crossing). */
  xAtZ(z) { return this.at(this.sAtZ(z)).x; }
}
