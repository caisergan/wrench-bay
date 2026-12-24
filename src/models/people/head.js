// The head: skull, face and the surface hair, hats and glasses are laid on.
import { B } from './skeleton.js';
import { se } from './mesher.js';
import { clamp, shade, mix, EYE } from './util.js';

const HW = 0.232, HD = 0.22, HH = 0.227, E = 2.35, P = 2.5;      // half width, depth, height; roundness across and up
const SEG = 16;
const prof = (t) => (1 - Math.min(1, Math.abs(t)) ** P) ** (1 / P);

export class Head {
  constructor(m, p, bone = B.head) {
    this.m = m; this.p = p; this.k = p.headH / HH; this.cy = p.headC; this.bone = bone;
  }
  /**
   * Point round the skull: angle a (0 = face, + towards the left ear), level t (-1 chin .. 1 crown), o metres outside.
   * The jaw is a little wider than the crown (a friendly, young face).
   */
  at(a, t, o = 0, oy = o) {
    const k = this.k, w = prof(t) * (1 - 0.055 * t), W = (HW * w) * k + o * Math.max(0.0, Math.min(1, prof(t) * 1.2)), D = (HD * w) * k + o * Math.min(1, prof(t) * 1.2);
    return [W * se(Math.sin(a), E), this.cy + t * (HH * k + oy), D * se(Math.cos(a), E)];
  }
  /** Point on the face at (x, y) metres from the middle of the head, o metres in front of the skin. */
  face(x, y, o = 0) {
    const k = this.k, t = clamp(y / HH, -0.98, 0.98), w = prof(t) * (1 - 0.055 * t), W = HW * w, D = HD * w, q = Math.min(0.999, Math.abs(x) / W);
    return [x * k, this.cy + y * k, (D * (1 - q ** E) ** (1 / E)) * k + o];
  }
  /** Flat-ish round spot on the face (eye, cheek): a fan with its rim on the skin and its middle o in front. */
  spot(x, y, rx, ry, hex, bone, { o = 0.006, rim = 0.0015, seg = 8, rot = 0 } = {}) {
    const ring = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let j = 0; j < seg; j++) { const t = Math.PI * 2 * j / seg, u = Math.cos(t) * rx, v = Math.sin(t) * ry; ring.push(this.face(x + u * c - v * s, y + u * s + v * c, rim)); }
    const mid = this.face(x, y, o);
    this.m.grid([ring, ring.map(() => mid)], { wrap: true, col: hex, skin: bone, inside: [0, this.cy + y * this.k, 0], shadow: false });
  }
  /** A stroke on the face along points [x, y] with half thickness h (brow, mouth, scar ...). */
  stroke(pts, h, hex, bone, o = 0.006) {
    const n = pts.length, rows = [[], [], []];
    pts.forEach(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const q = Array.isArray(h) ? h[i] : h;
      rows[0].push(this.face(x - nx * q, y - ny * q, 0.001)); rows[1].push(this.face(x, y, o)); rows[2].push(this.face(x + nx * q, y + ny * q, 0.001));
    });
    this.m.grid(rows, { col: hex, skin: bone, inside: [0, this.cy, 0], shadow: false });
  }

  skull(hex, { covered = false } = {}) {
    // levels of the skull; under a full head of hair or a hat the crown is never seen, so it ends below it
    const T = covered ? [-1, -0.91, -0.6, -0.1, 0.52] : [-1, -0.93, -0.66, -0.25, 0.2, 0.6, 0.9, 1];
    this.m.grid(T.map((t) => Array.from({ length: SEG }, (_, j) => (Math.abs(t) === 1 ? [0, this.cy + t * HH * this.k, 0] : this.at(Math.PI * 2 * j / SEG, t)))),
      { wrap: true, col: hex, skin: this.bone });
  }
  ears(hex) {
    for (const s of [1, -1]) {
      const c = this.at(s * 1.62, -0.1, 0.004);
      this.m.blob(c, 0.022 * this.k, 0.04 * this.k, 0.028 * this.k, hex, this.bone, { seg: 6, rings: 2 });
    }
  }
  features({ skin, brow, lash = false, eyes = true, mouth = true, freckles = false }) {
    if (eyes) for (const s of [1, -1]) {
      this.spot(s * 0.088, -0.014, 0.0285, 0.043, EYE, B.eyes, { o: 0.009 });
      this.spot(s * 0.088 + 0.0095, 0.004, 0.0095, 0.0115, 0xffffff, B.eyes, { o: 0.0145, rim: 0.0115, seg: 4, rot: 0.6 });
      if (lash) this.stroke([[s * 0.108, 0.012], [s * 0.13, 0.026]], 0.006, EYE, B.eyes, 0.008);
    }
    if (brow != null) for (const s of [1, -1]) this.stroke([[s * 0.052, 0.062], [s * 0.088, 0.072], [s * 0.124, 0.06]], [0.0085, 0.0105, 0.006], brow, s > 0 ? B.browL : B.browR, 0.009);
    if (mouth) this.stroke([[-0.038, -0.09], [-0.02, -0.102], [0, -0.106], [0.02, -0.102], [0.038, -0.09]], [0.003, 0.007, 0.0085, 0.007, 0.003], mix(shade(skin, 0.45), 0x8a2f2a, 0.55), B.mouth, 0.007);
    const blush = mix(skin, 0xf0605a, 0.32);
    for (const s of [1, -1]) this.spot(s * 0.146, -0.072, 0.03, 0.021, blush, this.bone, { o: 0.004, seg: 7 });
    if (freckles) for (const s of [1, -1]) for (const [x, y] of [[0.125, -0.045], [0.155, -0.05]]) this.spot(s * x, y, 0.005, 0.005, shade(skin, 0.7), this.bone, { o: 0.007, rim: 0.005, seg: 4 });
    // nose: a small soft bump
    if (!mouth) return;
    const n = this.face(0, -0.048, 0.002);
    this.m.blob(n, 0.023 * this.k, 0.019 * this.k, 0.022 * this.k, mix(skin, 0xe0705a, 0.16), this.bone, { seg: 6, rings: 2 });
  }
}
export { SEG as HEAD_SEG };
