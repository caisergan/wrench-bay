// Windows, doors, shopfronts, shutters and awnings. They sit ON a wall (wall frame: outer face z = 0, facing +z), so a wall
// needs no holes. x = centre, y = bottom edge of the opening. k = the Sculpt for the parts.
import { mix, darker, lighter, TONE } from './color.js';
import { rectPts } from './outline.js';

/** A pane with a baked sky reflection: dark at the bottom, light at the top, one broad glint across it. */
export function pane(k, w, h, x, y, z, { c = [TONE.glassDeep, TONE.glass], glint = true } = {}) {
  k.curtain([[x - w / 2, z], [x + w / 2, z]], [0, h], c, 0, y, 0);
  if (!glint) return;
  const g = lighter(c[1], 0.35), s = Math.min(w * 0.3, 0.32), a = x - w * 0.22, t = Math.min(h * 0.55, w * 0.5);
  k.begin(0, y, 0, null, g, 1, 0);
  const v = [[a - s / 2 - t / 2, 0.02], [a + s / 2 - t / 2, 0.02], [a + s / 2 + t / 2, h - 0.02], [a - s / 2 + t / 2, h - 0.02]].map(([px, py]) => k.vert(Math.max(x - w / 2 + 0.01, Math.min(x + w / 2 - 0.01, px)), py, z + 0.005, 0, 0, 1));
  k.quad(...v);
}
/** Frame of four bars round an opening w x h. */
function frame(k, w, h, x, y, { bar = 0.1, out = 0.08, c, bottom = true }) {
  k.box(bar, h + bar * 2, out, c, x - w / 2 - bar / 2, y - bar, out / 2, { r: 0.02, open: 'z', fade: 0.06 });
  k.box(bar, h + bar * 2, out, c, x + w / 2 + bar / 2, y - bar, out / 2, { r: 0.02, open: 'z', fade: 0.06 });
  k.box(w, bar, out, c, x, y + h, out / 2, { r: 0.02, open: 'zxX' });
  if (bottom) k.box(w, bar, out, c, x, y - bar, out / 2, { r: 0.02, open: 'zxX' });
}
/** cols x rows of panes, a sill, optional shutters and flower box. */
export function windowSet(k, { x, y, w = 1, h = 1, c = TONE.cream, cols = 2, rows = 1, glass, sill = true, shutters = null, box = null, hood = null, plants = null }) {
  pane(k, w, h, x, y, 0.02, { c: glass });
  frame(k, w, h, x, y, { c });
  for (let i = 1; i < cols; i++) k.box(0.06, h, 0.055, c, x - w / 2 + (i * w) / cols, y, 0.03, { r: 0.012, open: 'zyY' });
  for (let i = 1; i < rows; i++) k.box(w, 0.06, 0.05, c, x, y + (i * h) / rows - 0.03, 0.028, { r: 0.012, open: 'zxX' });
  if (sill) k.box(w + 0.36, 0.08, 0.2, c, x, y - 0.17, 0.1, { r: 0.025, open: 'z' });
  if (hood !== null) k.box(w + 0.36, 0.1, 0.22, hood, x, y + h + 0.1, 0.11, { r: 0.03, open: 'z' });
  if (shutters !== null) for (const s of [-1, 1]) {
    const sw = Math.min(0.42, w * 0.42), sx = x + s * (w / 2 + 0.12 + sw / 2);
    k.box(sw, h + 0.12, 0.05, shutters, sx, y - 0.06, 0.03, { r: 0.018, open: 'z' });
    for (let i = 0; i < 4; i++) k.box(sw - 0.12, h / 4 - 0.05, 0.025, lighter(shutters, 0.12), sx, y + (i * h) / 4 + 0.03, 0.06, { r: 0.01, open: 'z' });
  }
  if (box !== null) { k.box(w + 0.1, 0.24, 0.28, box, x, y - 0.36, 0.17, { r: 0.035, open: 'zY' }); k.box(w + 0.02, 0.03, 0.2, TONE.soil, x, y - 0.17, 0.17, { r: 0 }); plants?.(k, x, y - 0.14, 0.17, w); }
}
/** Panelled or glazed door with a frame, step and handle. */
export function doorSet(k, { x, y = 0, w = 0.95, h = 2, c = TONE.teal, trim = TONE.cream, glazed = true, double = false, step = true, light = null }) {
  const n = double ? 2 : 1, lw = w / n;
  frame(k, w, h, x, y, { c: trim, bar: 0.11, out: 0.1, bottom: false });
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + (i + 0.5) * lw, side = double ? (i ? -1 : 1) : 1;
    k.box(lw - 0.02, h - 0.02, 0.05, c, cx, y + 0.01, 0.035, { r: 0.015, open: 'z' });
    if (glazed) pane(k, lw - 0.26, h * 0.46, cx, y + h * 0.44, 0.066, {}); else k.box(lw - 0.3, h * 0.38, 0.02, lighter(c, 0.14), cx, y + h * 0.52, 0.062, { r: 0.01, open: 'z' });
    k.box(lw - 0.3, h * 0.26, 0.02, lighter(c, 0.14), cx, y + h * 0.1, 0.062, { r: 0.01, open: 'z' });
    k.box(0.05, 0.2, 0.05, TONE.mustard, cx + side * (lw / 2 - 0.09), y + h * 0.42, 0.09, { r: 0.018 });
  }
  if (light !== null) { pane(k, w, 0.3, x, y + h + 0.1, 0.03, { c: [light, light], glint: false }); k.box(w + 0.22, 0.1, 0.1, trim, x, y + h + 0.4, 0.05, { r: 0.02, open: 'z' }); }
  if (step) k.box(w + 0.4, 0.09, 0.42, TONE.concrete, x, y - 0.005, 0.21, { r: 0.03, open: 'yz' });
}
/** Shop window: kick panel, glass between posts, transom lights above. */
export function shopfront(k, { x0, x1, y = 0, h = 2.3, c = TONE.navy, kick = 0.45, top = 0.4, bays = 3, glass }) {
  const w = x1 - x0, bw = w / bays, gh = h - kick - top;
  k.box(w, kick, 0.09, [darker(c, 0.2), c], (x0 + x1) / 2, y, 0.045, { r: 0.02, open: 'zy' });
  for (let i = 0; i < bays; i++) {
    const cx = x0 + (i + 0.5) * bw;
    k.box(bw - 0.3, kick - 0.18, 0.02, lighter(c, 0.14), cx, y + 0.1, 0.098, { r: 0.01, open: 'z' });
    pane(k, bw - 0.08, gh, cx, y + kick, 0.02, { c: glass }); pane(k, bw - 0.08, top - 0.06, cx, y + kick + gh + 0.06, 0.02, { c: glass, glint: false });
  }
  for (let i = 0; i <= bays; i++) k.box(0.1, h, 0.11, c, x0 + i * bw, y, 0.055, { r: 0.02, open: 'zy' });
  k.box(w, 0.08, 0.1, c, (x0 + x1) / 2, y + kick + gh, 0.05, { r: 0.02, open: 'zxX' });
  k.box(w + 0.16, 0.09, 0.2, lighter(c, 0.1), (x0 + x1) / 2, y + kick - 0.03, 0.1, { r: 0.025, open: 'z' });
}
/** Roller door: broad slats, side rails, drum box, hazard edge. raised 0..1 shows a dark opening below. */
export function rollerDoor(k, { x, y = 0, w = 3, h = 2.6, c = TONE.steel, trim = TONE.steelDark, raised = 0, slat = 0.26, hazard = true }) {
  const low = y + h * raised, n = Math.max(1, Math.round((h - h * raised) / slat)), q = (y + h - low) / n;
  if (raised > 0) k.curtain([[x - w / 2, 0.012], [x + w / 2, 0.012]], [0, h * raised], [0x2a323a, 0x151b21], 0, y, 0);
  for (let i = 0; i < n; i++) k.mould([[x - w / 2, 0], [x + w / 2, 0]], [[0.02, low + i * q], [0.055, low + i * q + 0.03, 0.02], [0.055, low + (i + 1) * q - 0.05, 0.02], [0.02, low + (i + 1) * q]], c, 0, 0, 0, { fade: 0 });
  if (hazard) { const m = Math.max(3, Math.round(w / 0.42)); for (let i = 0; i < m; i++) k.box(w / m, 0.14, 0.03, i % 2 ? 0x2b3640 : TONE.mustard, x - w / 2 + ((i + 0.5) * w) / m, low, 0.075, { r: 0, open: 'zxX' }); }
  for (const s of [-1, 1]) k.box(0.14, h + 0.1, 0.14, trim, x + s * (w / 2 + 0.07), y, 0.07, { r: 0.025, open: 'zy' });
  k.box(w + 0.34, 0.34, 0.34, trim, x, y + h, 0.17, { r: 0.06, open: 'z' });
}
/**
 * Fabric awning: broad stripes, a scalloped front edge that hangs down, a shaded underside. Out = how far it reaches.
 * Give the wall behind it `under({ y, h: 0.6 })` from shade.js.
 */
export function awning(k, { x, y, w = 3, out = 0.9, drop = 0.42, c1 = TONE.coral, c2 = TONE.cream, stripe = 0.42, skirt = 0.2, ribs = 2 }) {
  let n = Math.max(3, Math.round(w / stripe)); if (n % 2 === 0) n++;
  const q = w / n, len = Math.hypot(out, drop), ny = out / len, nz = drop / len;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? c2 : c1, a = x - w / 2 + i * q, b = a + q, m = (a + b) / 2, puff = 0.03;
    k.begin(0, y, 0, null, c, 1, 0);
    const row = (t, f) => [a, m, b].map((px, j) => k.toned(f, px, -drop * t + (j === 1 ? puff * Math.sin(t * Math.PI * 0.9) : 0), 0.02 + out * t, (j - 1) * 0.16, ny, nz));
    const rows = [row(0, 0.8), row(0.45, 1), row(1, 1.06)];
    k.strip(rows[1], rows[0]); k.strip(rows[2], rows[1]);
    const top = [a, m, b].map((px, j) => k.toned(1.02, px, -drop + (j === 1 ? puff * Math.sin(Math.PI * 0.9) : 0), 0.02 + out, 0, 0, 1)), low = [a, a + q * 0.2, m, b - q * 0.2, b].map((px, j) => k.toned(0.86, px, -drop - skirt * [0.45, 0.85, 1, 0.85, 0.45][j], 0.02 + out, 0, 0, 1));
    k.tri(low[0], low[1], top[0]); k.tri(low[1], low[2], top[1]); k.tri(low[1], top[1], top[0]); k.tri(low[2], low[3], top[1]); k.tri(low[3], top[2], top[1]); k.tri(low[3], low[4], top[2]);
  }
  k.paint(darker(c1, 0.55)); // underside
  k.begin(0, y, 0, null, darker(c1, 0.55), 1, 0);
  const u = [[x - w / 2, -0.02, 0.02], [x + w / 2, -0.02, 0.02], [x + w / 2, -drop - 0.02, out], [x - w / 2, -drop - 0.02, out]].map((p) => k.vert(...p, 0, -1, 0));
  k.quad(...u);
  for (const s of [-1, 1]) { // closed cheeks
    k.begin(0, y, 0, null, mix(c1, 0x000000, 0.18), 1, 0);
    const v = [[x + (s * w) / 2, 0, 0.02], [x + (s * w) / 2, -drop, 0.02 + out], [x + (s * w) / 2, -drop, 0.02]].map((p) => k.vert(...p, s, 0, 0));
    if (s > 0) k.tri(v[0], v[1], v[2]); else k.tri(v[0], v[2], v[1]);
  }
  for (let i = 0; i < ribs; i++) k.tube([[x - w / 2 + 0.15 + (i * (w - 0.3)) / Math.max(1, ribs - 1), y - drop - 0.32, 0.02], [x - w / 2 + 0.15 + (i * (w - 0.3)) / Math.max(1, ribs - 1), y - drop - 0.03, out]], 0.022, TONE.iron, 0, 0, 0, { sides: 5 });
}
/** Flat round-cornered canopy on two rods. */
export function canopy(k, { x, y, w = 2, out = 0.9, c = TONE.teal, trim = TONE.cream }) {
  k.extrude(rectPts(w, out, 0.12), 0.1, c, x, y, out / 2, { flat: true, back: true, bevel: 0.02 });
  k.extrude(rectPts(w + 0.05, out + 0.05, 0.14), 0.05, trim, x, y + 0.025, out / 2, { flat: true, bevel: 0.01 });
  for (const s of [-1, 1]) k.tube([[x + s * (w / 2 - 0.15), y + 0.6, 0.02], [x + s * (w / 2 - 0.15), y + 0.1, out - 0.15]], 0.02, TONE.iron, 0, 0, 0, { sides: 5 });
}
