// Clothes: turns a look into the trunk, sleeves, legs and the panels on top. Offsets are metres off the body, so layers
// are always several millimetres apart and never share a plane.
import { B } from './skeleton.js';
import { Body, trunkWeights } from './body.js';
import { se } from './mesher.js';
import { BOOT, CREAM, MUSTARD, WHITE, clamp, lerp, lum, shade } from './util.js';

const SLEEVED = ['suit', 'hoodie', 'jacket', 'paintsuit'];

/** Trunk rows from y0 up to the neck at offset o, one colour, optional colour bands [[y0, y1, hex], ...]. */
function shell(y0, o, hex, bands = [], top = 0.992) {
  const Y = new Set([0.5, 0.58, 0.66, 0.74, 0.81, 0.88, 0.935, 0.968].filter((y) => y > y0 + 0.012 && y < top - 0.004));
  for (const [a, b] of bands) { Y.add(a); Y.add(b); for (const y of [...Y]) if ((Math.abs(y - a) < 0.018 && y !== a) || (Math.abs(y - b) < 0.018 && y !== b)) Y.delete(y); }
  const ys = [y0, ...[...Y].sort((p, q) => p - q), top];
  const at = (y) => { for (const [a, b, c] of bands) if (y >= a - 1e-6 && y < b - 1e-6) return c; return hex; };
  return ys.map((y) => [y, o * (y > 0.93 ? lerp(1, 0.35, clamp((y - 0.93) / 0.06, 0, 1)) : 1), at(y)]);
}

function collar(b, hex, { h = 0.034, r = 1, o = 0.014, open = false } = {}) {
  const p = b.p, seg = 10, k = 0.6 + 0.4 * p.girth;
  const ring = (y, w, d, z = 0) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * (j + 0.5) / seg; return [Math.sin(t) * w * k * r, p.t(y), (z + Math.cos(t) * d) * k * r]; });
  b.m.grid([ring(0.958, 0.078 + o * 0.6, 0.07 + o * 0.6), ring(0.962 + h * 0.5, 0.092 + o, 0.084 + o), ring(0.962 + h, 0.09 + o, 0.082 + o), ring(0.962 + h, 0.07, 0.062), ring(0.96, 0.06, 0.055)],
    { wrap: true, col: (i, j) => (open && (j === seg - 1) ? null : i > 1 ? shade(hex, 0.72) : hex), skin: B.chest, hard: [2], shadow: false });
}
/** A panel between two edges given as functions of height v = 0..1 (lapels, shirt fronts, bibs with a neckline). */
function sheet(b, y0, y1, xa, xb, hex, { o = 0.01, base = 0, side = 1, ny = 3, nx = 1 } = {}) {
  const rows = [];
  for (let i = -1; i <= ny + 1; i++) {
    const v = clamp(i, 0, ny) / ny, y = lerp(y0, y1, v), a = xa(v), c = xb(v), rim = i < 0 || i > ny, row = [];
    for (let j = -1; j <= nx + 1; j++) row.push(b.face(lerp(a, c, clamp(j, 0, nx) / nx), y, rim || j < 0 || j > nx ? base - 0.004 : base + o, side));
    rows.push(row);
  }
  b.m.grid(rows, { col: hex, skin: b.skinTrunk, inside: b.face(0, (y0 + y1) / 2, -0.3, side), hard: [1, rows.length - 2], shadow: false });
}
/** Cloth that hangs from the waist and follows the thighs: R = [[y, half width, half depth], ...] downwards. */
function skirt(b, R, hex, { hem = shade(hex, 0.8), from = -Math.PI, to = Math.PI, seg = 14, follow = 0.62 } = {}) {
  const p = b.p, full = to - from > 6.2, J = full ? seg : seg + 1, y0 = R[0][0], y1 = R[R.length - 1][0];
  const row = ([y, w, d], o = 0) => Array.from({ length: J }, (_, j) => { const t = from + (to - from) * j / seg; return [se(Math.sin(t), 2.2) * (w + o) * p.girth, p.t(y), se(Math.cos(t), 2.2) * (d + o) * (0.35 + 0.65 * p.girth)]; });
  const rows = R.map((r) => row(r));
  rows.push(row([y1, R[R.length - 1][1], R[R.length - 1][2]], -0.022));
  const skin = (q) => {
    const v = clamp((p.t(y0) - q[1]) / (p.t(y0) - p.t(y1)), 0, 1) * follow, s = clamp(q[0] / (0.09 * p.girth), -1, 1);
    return [B.hips, 1 - v, B.thighL, v * (0.5 + s / 2), B.thighR, v * (0.5 - s / 2)];
  };
  b.m.grid(rows, { wrap: full, col: (i) => (i === rows.length - 3 ? hem : i === rows.length - 2 ? shade(hex, 0.55) : hex), skin, hard: [rows.length - 3, rows.length - 2], inside: full ? null : [0, p.t((y0 + y1) / 2), 0] });
}
function bowtie(b, hex, base) {
  const c = b.face(0, 0.938, base + 0.016);
  for (const s of [1, -1]) b.m.blob([c[0] + s * 0.034, c[1], c[2]], 0.032, 0.023, 0.012, hex, B.chest, { seg: 6, rings: 2, rot: [0, 0, s * 0.12] });
  b.m.blob([c[0], c[1], c[2] + 0.006], 0.013, 0.015, 0.012, shade(hex, 0.75), B.chest, { seg: 6, rings: 2 });
}
const pocketSquare = (b, hex, base) => b.panel(-0.115, -0.07, 0.8, 0.825, hex, { base, o: 0.012, nx: 1, ny: 1 });

/** Build the clothed body of look `l` (without the head) into mesher m. */
export function buildBody(m, p, l) {
  const b = new Body(m, p), of = l.outfit, c = l.outfitColor, cD = c != null ? shade(c, 0.78) : 0;
  const ov = of === 'overalls', suit = of === 'paintsuit', sleeved = SLEEVED.includes(of);
  const pants = ov || suit ? c : l.pants, shirt = l.shirt;
  const shoe = l.bootColor ?? (ov ? BOOT : l.shoe);
  let top = 0.0;                                         // how far the top layer sits off the trunk (panels go on it)

  if (of === 'suit' || of === 'jacket' || of === 'hoodie' || suit) {
    const o = { suit: 0.016, jacket: 0.02, hoodie: 0.022, paintsuit: 0.026 }[of];
    top = o;
    const y0 = of === 'suit' ? 0.47 : suit ? 0.45 : 0.505;
    const low = suit ? [] : [[0.45, 0, pants], [0.5, 0, pants], [y0 + 0.002, 0, pants]];
    const bands = suit ? [[0.62, 0.655, shade(c, 0.86)]] : of === 'suit' ? [] : [[y0, y0 + 0.045, cD]];
    if (l.stripe != null && of !== 'suit' && !suit) bands.push([0.74, 0.8, l.stripe]);
    b.buildTrunk([...low.filter((r) => r[0] < y0 + 0.004), ...(suit ? [] : [[y0, o, cD]]), ...shell(suit ? 0.45 : y0 + (of === 'suit' ? 0.03 : 0), o, c, bands)]);
    if (of === 'suit') {
      sheet(b, 0.67, 0.955, (v) => -0.012 - 0.052 * v, (v) => 0.012 + 0.052 * v, shirt, { base: o, o: 0.004 });
      for (const s of [1, -1]) sheet(b, 0.655, 0.95, (v) => s * (0.006 + 0.05 * v), (v) => s * (0.03 + 0.085 * Math.min(1, v * 1.35)), cD, { base: o, o: 0.013 });
      if (l.trim != null) for (const s of [1, -1]) sheet(b, 0.66, 0.945, (v) => s * (0.004 + 0.046 * v), (v) => s * (0.018 + 0.052 * v), l.trim, { base: o, o: 0.017 });
      if (l.tie != null) { sheet(b, 0.69, 0.92, (v) => -0.022 + 0.008 * v, (v) => 0.022 - 0.008 * v, l.tie, { base: o, o: 0.014 }); b.stud(0, 0.932, 0.021, shade(l.tie, 0.78), { base: o, o: 0.02 }); }
      if (l.bowtie != null) bowtie(b, l.bowtie, o);
      for (const y of [0.565, 0.625]) b.stud(0.014, y, 0.014, l.trim ?? shade(c, 0.45), { base: o });
      pocketSquare(b, l.pocket ?? WHITE, o);
      collar(b, shirt, { o: 0.006 });
    } else if (of === 'jacket') {
      sheet(b, 0.51, 0.955, () => -0.03, (v) => 0.03 + 0.012 * v, shirt, { base: o, o: 0.005, ny: 4 });     // worn open over the shirt
      for (const s of [1, -1]) b.panel(s > 0 ? 0.07 : -0.13, s > 0 ? 0.13 : -0.07, 0.575, 0.635, cD, { base: o, nx: 1, ny: 1 });
      collar(b, shade(c, 1.12), { h: 0.05, o: 0.03, open: true });
    } else if (of === 'hoodie') {
      b.panel(-0.1, 0.1, 0.555, 0.655, cD, { base: o, taper: 0.7, ny: 1 });                               // kangaroo pocket
      collar(b, shade(c, 1.1), { h: 0.036, o: 0.034 });
      const n = b.face(0, 0.93, o + 0.036, -1);
      m.blob(n, 0.13 * p.girth, 0.066, 0.062, shade(c, 1.1), B.chest, { seg: 8, rings: 4, rot: [0.35, 0, 0], shadow: true });      // hood on the back
      for (const s of [1, -1]) m.tube([b.face(s * 0.04, 0.945, o + 0.022), b.face(s * 0.045, 0.88, o + 0.012), b.face(s * 0.042, 0.81, o + 0.01)], [0.009, 0.009, 0.011], CREAM, B.chest, { seg: 4, shadow: false });
      if (l.patch != null) b.stud(0, 0.755, 0.042, l.patch, { base: o, seg: 8 });
    } else {
      sheet(b, 0.5, 0.95, () => -0.018, () => 0.018, 0xc4ccd2, { base: o, o: 0.006, ny: 4 });               // zip, up to the chin
      if (l.patch != null) b.panel(-0.135, -0.06, 0.79, 0.835, l.patch, { base: o, nx: 1, ny: 1 });
      collar(b, c, { h: 0.05, o: 0.034 });
    }
  } else if (of === 'dress') {
    top = 0.008;
    b.buildTrunk([[0.45, 0, pants], [0.54, 0, pants], ...shell(0.6, top, c)]);
    skirt(b, [[0.665, 0.202, 0.152], [0.58, 0.226, 0.172], [0.47, 0.25, 0.2], [0.36, 0.272, 0.228], [0.325, 0.279, 0.234]], c, { hem: l.trim ?? cD });
    m.grid([b.ring(0.632, 0.004), b.ring(0.632, 0.02), b.ring(0.676, 0.02), b.ring(0.676, 0.004)], { wrap: true, col: l.trim ?? cD, skin: b.skinTrunk, hard: [1, 2], shadow: false });
    collar(b, shirt, { h: 0.022, o: 0.01 });
  } else {
    // shirt tucked into, or hanging over, the trousers
    const stripe = l.stripe != null ? [[0.745, 0.815, l.stripe]] : [];
    if (ov) {
      top = 0.004;
      b.buildTrunk([[0.45, 0.012, c], [0.5, 0.013, c], [0.58, 0.014, c], [0.625, 0.014, cD], [0.665, 0.014, cD], [0.667, 0.003, shirt], ...shell(0.69, 0.003, shirt, stripe.map(([a, d, h]) => [a, d, h]))]);
    } else {
      const over = of !== 'vest' && of !== 'apron', o = over ? 0.012 : 0.005;
      top = o;
      b.buildTrunk([[0.45, 0, pants], [0.5, 0.001, pants], [over ? 0.525 : 0.56, 0.002, pants], [over ? 0.527 : 0.562, o, shade(shirt, 0.86)], ...shell(over ? 0.55 : 0.585, o, shirt, stripe)]);
    }
    if (ov) {
      sheet(b, 0.655, 0.85, (v) => -0.118 + 0.022 * v, (v) => 0.118 - 0.022 * v, c, { base: 0.003, o: 0.013, nx: 4 });      // bib
      sheet(b, 0.655, 0.8, (v) => -0.112 + 0.04 * v, (v) => 0.112 - 0.04 * v, c, { base: 0.003, o: 0.013, nx: 3, side: -1 });
      for (const s of [1, -1]) { b.strap(s * 0.085, 0.027, 0.825, 0.775, c, { base: 0.003, o: 0.018 }); b.stud(s * 0.083, 0.832, 0.022, MUSTARD, { base: 0.003, o: 0.034 }); }
      b.panel(-0.06, 0.06, 0.715, 0.785, cD, { base: 0.016, o: 0.007, nx: 2, ny: 1 });                       // bib pocket + name patch
      if (l.patch != null) b.panel(-0.05, 0.014, 0.735, 0.77, l.patch, { base: 0.023, o: 0.007, nx: 1, ny: 1 });
      for (const s of [1, -1]) b.panel(s > 0 ? 0.045 : -0.125, s > 0 ? 0.125 : -0.045, 0.53, 0.6, cD, { base: 0.013, o: 0.008, nx: 2, ny: 1, side: -1 });       // back pockets
      collar(b, shirt, { h: 0.02, o: 0.008 });
    } else if (of === 'vest') {
      const o = 0.018; top = o;
      m.grid(shell(0.535, o, c, [], 0.955).map(([y, q]) => b.ring(y, q)), { wrap: true, col: c, skin: b.skinTrunk, shadow: false });
      m.grid([b.ring(0.5, 0.003), b.ring(0.503, o + 0.002), b.ring(0.535, o)], { wrap: true, col: cD, skin: b.skinTrunk, hard: [1], shadow: false });
      sheet(b, 0.71, 0.96, (v) => -0.01 - 0.062 * v, (v) => 0.01 + 0.062 * v, shirt, { base: o, o: 0.004 });
      for (const y of [0.56, 0.615, 0.67]) b.stud(0.0, y, 0.0165, MUSTARD, { base: o });
      pocketSquare(b, WHITE, o);
      collar(b, shirt, { o: 0.006 });
      if (l.bowtie != null) bowtie(b, l.bowtie, o);
    } else if (of === 'apron') {
      const o = 0.012; top = o;
      sheet(b, 0.62, 0.86, (v) => -0.125 + 0.03 * v, (v) => 0.125 - 0.03 * v, c, { base: 0.004, o, nx: 4 });
      skirt(b, [[0.645, 0.207, 0.156], [0.55, 0.226, 0.172], [0.42, 0.236, 0.19], [0.34, 0.24, 0.198]], c, { from: -1.95, to: 1.95, seg: 10, hem: cD });
      m.grid([b.ring(0.628, 0.004), b.ring(0.628, 0.02), b.ring(0.664, 0.02), b.ring(0.664, 0.004)], { wrap: true, col: cD, skin: b.skinTrunk, hard: [1, 2], shadow: false });
      for (const s of [1, -1]) b.strap(s * 0.075, 0.018, 0.845, 0.93, cD, { base: 0.004, o: 0.012 });
      if (l.patch != null) b.stud(0, 0.77, 0.036, l.patch, { base: 0.016, seg: 8 });
      collar(b, shirt, { h: 0.024, o: 0.008 });
    } else if (of === 'hiviz') {
      const o = 0.022, R = 0xeef3f4; top = o;
      m.grid(shell(0.51, o, c, [[0.6, 0.645, R], [0.71, 0.755, R]], 0.955).map(([y, q]) => b.ring(y, q)), { wrap: true, col: (() => { const S = shell(0.51, o, c, [[0.6, 0.645, R], [0.71, 0.755, R]], 0.955); return (i) => S[i][2]; })(), skin: b.skinTrunk, shadow: false });
      m.grid([b.ring(0.5, 0.004), b.ring(0.503, o + 0.002), b.ring(0.51, o)], { wrap: true, col: cD, skin: b.skinTrunk, hard: [1], shadow: false });
      for (const s of [1, -1]) b.strap(s * 0.098, 0.023, 0.75, 0.75, R, { base: o, o: 0.008 });
      sheet(b, 0.5, 0.955, () => -0.016, (v) => 0.016 + 0.02 * v * v, shirt, { base: o, o: 0.006, ny: 4 });
      if (l.patch != null) b.panel(-0.062, -0.022, 0.8, 0.84, l.patch, { base: o, nx: 1, ny: 1 });
      collar(b, shirt, { o: 0.008 });
    } else collar(b, shade(shirt, 0.84), { h: 0.012, o: 0.004 });
  }

  // ---- things worn over the clothes
  if (l.splat) SPLATS.forEach(([x, y, r, side], i) => b.stud(x, y, r, l.splat[i % l.splat.length], { side, base: y > 0.655 && Math.abs(x) < 0.1 ? 0.017 : 0.015, o: 0.006, seg: 6 }));
  if (l.backpack != null) {
    const z = b.trunk(0.74, top)[1], q = l.backpack, Z = -z - 0.075;
    m.blob([0, p.t(0.735), Z], 0.155, 0.185, 0.095, q, B.chest, { seg: 10, rings: 6, e: 3, shadow: true });
    m.blob([0, p.t(0.675), Z - 0.078], 0.11, 0.075, 0.045, shade(q, 0.8), B.chest, { seg: 8, rings: 3, e: 3 });
    for (const s of [1, -1]) b.strap(s * 0.115, 0.024, 0.64, 0.86, shade(q, 0.62), { base: top, o: 0.012 });
  }
  if (l.scarf != null) {
    const q = l.scarf, seg = 12, ring = (y, r, d, z) => Array.from({ length: seg }, (_, j) => { const t = Math.PI * 2 * j / seg; return [Math.sin(t) * r * (0.5 + 0.5 * p.girth), p.t(y), z + Math.cos(t) * d]; });
    m.grid([ring(0.925, 0.12, 0.105, 0.0), ring(0.938, 0.158, 0.146, 0.004), ring(0.972, 0.164, 0.152, 0.006), ring(1.0, 0.13, 0.12, 0.004), ring(0.995, 0.09, 0.08, 0)], { wrap: true, col: q, skin: B.chest });
    sheet(b, 0.7, 0.945, (v) => 0.03 + 0.01 * v, (v) => 0.105 - 0.01 * v, q, { base: top, o: 0.026 });
    sheet(b, 0.695, 0.728, () => 0.029, () => 0.106, shade(q, 0.72), { base: top + 0.02, o: 0.012, ny: 1 });
  }
  if (l.necklace != null) {
    const pts = [[-0.075, 0.955], [-0.045, 0.915], [0, 0.893], [0.045, 0.915], [0.075, 0.955]].map(([x, y]) => b.face(x, y, top + 0.006));
    m.tube(pts, [0.008, 0.009, 0.01, 0.009, 0.008], l.necklace, B.chest, { seg: 4, shadow: false });
    b.stud(0, 0.88, 0.021, l.necklace, { base: top + 0.004, o: 0.016 });
  }
  if (l.badge != null) {                                    // lanyard and pass
    for (const s of [1, -1]) sheet(b, 0.725, 0.955, (v) => s * (0.004 + 0.066 * v), (v) => s * (0.024 + 0.066 * v), l.badge, { base: top, o: 0.019 });
    b.panel(-0.04, 0.04, 0.64, 0.735, WHITE, { base: top + 0.014, o: 0.012, nx: 1, ny: 1 });
    b.panel(-0.03, 0.03, 0.7, 0.722, l.badge, { base: top + 0.026, o: 0.006, nx: 1, ny: 1 });
  }

  // ---- arms and legs
  const long = l.longSleeves || sleeved, bare = false;
  b.arms({
    skin: l.skin, cloth: sleeved ? c : shirt, sleeve: bare ? 'none' : long ? 'long' : 'short',
    loose: { hoodie: 0.011, jacket: 0.01, paintsuit: 0.014, suit: 0.005 }[of] ?? 0.002,
    cuff: sleeved && l.trim != null ? l.trim : null, glove: ov ? (l.glove ?? 0x3a3f48) : l.glove,
  });
  const casual = !ov && !suit && !['suit', 'vest', 'dress'].includes(of);
  b.legs({
    pants, skin: l.skin, kind: l.shorts ? 'short' : 'long', cuff: ov ? shade(pants, 0.78) : null, elastic: suit ? shade(pants, 0.86) : null,
    sock: l.shorts ? 0xf2e8d5 : null, loose: suit ? 0.012 : ov ? 0.006 : of === 'dress' ? -0.012 : 0, shoe,
    sole: suit ? shade(shoe, 0.8) : ov ? shade(shoe, 1.9) : casual ? (lum(shoe) > 0.62 ? shade(shoe, 0.62) : WHITE) : shade(shoe, 0.55), boot: ov || l.role === 'towdriver',
  });
  b.neck(l.skin);
  return b;
}
const SPLATS = [[-0.075, 0.71, 0.026, 1], [0.09, 0.62, 0.022, 1], [0.05, 0.815, 0.018, 1], [-0.12, 0.57, 0.026, 1], [0.05, 0.7, 0.026, -1], [-0.06, 0.6, 0.024, -1]];
export { trunkWeights };
