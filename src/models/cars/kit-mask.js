// Masking for the paint booth. Small trim, lamps and grilles are wrapped by the shader (kit-town.js, uMask); this file makes
// the parts with real thickness: a sheet of paper over every window, taped down along its edge, and a bag over each wheel.
import { Kit } from './kit-mesh.js';
import { PAPER, TAPE } from './kit-town.js';

const SHEET = 0.0148, STRIP = 0.0188;      // above the glass, which lies about a centimetre below its frame
const OUT = 0.022, IN = 0.026;             // the tape reaches this far onto the frame and onto the paper

const key = (p) => p.map((v) => Math.round(v * 5000)).join();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function maskSheets(on) {
  const k = new Kit(), glass = on.tris.filter((t) => t.surf === 'glass' && !t.fit);
  k.surf = 'matte';
  on.shell(k, { filter: (t) => glass.includes(t), off: SHEET, col: PAPER, surf: 'matte' });
  // the outline of the glass: edges that only one triangle has (or where two windows meet at a sharp angle)
  const edges = new Map();
  for (const t of glass) for (let i = 0; i < 3; i++) {
    const a = t.p[i], b = t.p[(i + 1) % 3], id = [key(a), key(b)].sort().join('|');
    if (!edges.has(id)) edges.set(id, []);
    edges.get(id).push({ a, b, na: t.n[i], nb: t.n[(i + 1) % 3], n: t.fn, part: t.part, d: unit(sub(b, a)) });
  }
  const rim = [];
  const middle = (e) => Math.abs(e.a[0]) < 0.004 && Math.abs(e.b[0]) < 0.004;      // where the mirrored halves of one pane meet
  for (const l of edges.values()) if (!middle(l[0]) && (l.length === 1 || dot(l[0].n, l[1].n) < 0.75 || l[0].part !== l[1].part)) rim.push(...l);
  const at = new Map();
  for (const e of rim) for (const p of [e.a, e.b]) { const q = key(p); if (!at.has(q)) at.set(q, []); at.get(q).push(e); }
  for (const e of rim) {
    const inw = unit(cross(e.n, e.d)), more = (p) => (at.get(key(p)).some((o) => o !== e && Math.abs(dot(o.d, e.d)) > 0.9) ? 0 : OUT);
    const put = (p, n, along, across) => p.map((v, i) => v + n[i] * STRIP + e.d[i] * along + inw[i] * across);
    const x = more(e.a), y = more(e.b);
    k.with({ part: e.part, lay: true }, () => k.quad(put(e.a, e.na, -x, -OUT), put(e.b, e.nb, y, -OUT), put(e.b, e.nb, y, IN), put(e.a, e.na, -x, IN), TAPE, [e.na, e.nb, e.nb, e.na]));
  }
  return k.finish();
}

/** A paper bag over one wheel, taped round its face. In car coordinates, so its creases differ from wheel to wheel. */
export function wheelBag(x, z, r, w, side) {
  const k = new Kit(), R = r + 0.014, h = w / 2 + 0.012, n = 14;
  k.surf = 'matte'; k.flip = side < 0;
  k.at(Math.abs(x), r, z, 0, 0, 0, () => {
    k.lathe([[R * 0.7, -h * 0.98], [R * 0.93, -h], [R, -h * 0.72], [R, h * 0.72], [R * 0.93, h], [R * 0.72, h + 0.002]], PAPER, 0, 0, 0, 'x', n, {});
    k.lathe([[R * 0.72, h + 0.002], [R * 0.66, h + 0.006], [R * 0.56, h + 0.006], [R * 0.5, h]], TAPE, 0, 0, 0, 'x', n);
    k.lathe([[R * 0.5, h], [0, h + 0.004]], PAPER, 0, 0, 0, 'x', n);
  });
  for (const t of k.tris) for (const p of t.p) p[1] = Math.max(p[1], 0.002);      // it stands on the floor
  return k.finish({ crease: 60 });
}
