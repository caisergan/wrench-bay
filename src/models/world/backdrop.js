// The back row: a garden wall behind the Main Street plots, Rope Walk, a row of family houses facing it and a few cottages on the hill. The same family
// as fillers.js but quieter: pale walls, shingle roofs in dusty tones, no names, no giant things. Mostly seen as roofs. Nobody ever gets there.
import { TOWN } from '../../config.town.js';
import { mulberry32 } from '../voxel.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { sheet } from './town-kit.js';
import { INK, Y } from './streets.js';
import { CLIFF_X, landH } from './terrain.js';
import { tree, bush, hedge, castPlant } from './plants.js';

const WALLS = [0xf1e3c8, 0xe6c4b0, 0xc9dccf, 0xf0d9a4, 0xc6d6e2, 0xe9ddd0, 0xdcc6cf], ROOFS = [0xb9705c, 0x78909c, 0xa9825f, 0x7d9a86, 0x96707c];
function cells() {
  if (sheet.has('house:win')) return;
  const win = (name, lit) => sheet.cell(name, 72, 88, (g, w, h) => { g.fillStyle = css(TONE.cream); g.fillRect(0, 0, w, h); const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, lit ? '#ffe9b4' : '#cfe8ee'); f.addColorStop(1, lit ? '#e6b878' : '#79adbd'); g.fillStyle = f; g.fillRect(7, 7, w - 14, h - 14); g.fillStyle = css(TONE.cream); g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h * 0.42, w, 6); });
  win('house:win', false); win('house:lit', true);
  sheet.cell('house:door', 72, 128, (g, w, h) => { g.fillStyle = css(TONE.cream); g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(8, 8, w - 16, h - 8); g.fillStyle = 'rgba(20,40,60,0.18)'; g.fillRect(18, 60, w - 36, 52); g.fillStyle = '#bfe0ea'; g.fillRect(18, 18, w - 36, 32); });
}
/** Two shingled slopes over w x d, ridge along x at y + rise, gables at both ends. */
function roof(N, w, d, y, rise, c, wall, over = 0.3) {
  const n = 5, hw = w / 2 + over, hd = d / 2 + over, l = Math.hypot(hd, rise), ny = hd / l, nz = rise / l;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, z = (t) => s * hd * (1 - t), h = (t) => y - 0.12 + (rise + 0.12) * t, t = i % 2 ? lighter(c, 0.09) : c;
    N.begin(0, 0, 0, null, t, 1, 0); const v = (x, yy, zz, col) => { N.paint(col); return N.vert(s * x, yy, zz, 0, ny, s * nz); };
    N.quad(v(-hw, h(a) + 0.02, z(a), darker(t, 0.3)), v(hw, h(a) + 0.02, z(a), darker(t, 0.3)), v(hw, h(a) + 0.09, z(a) - s * 0.01, lighter(t, 0.06)), v(-hw, h(a) + 0.09, z(a) - s * 0.01, lighter(t, 0.06)));
    N.quad(v(-hw, h(a) + 0.09, z(a) - s * 0.01, lighter(t, 0.06)), v(hw, h(a) + 0.09, z(a) - s * 0.01, lighter(t, 0.06)), v(hw, h(b) + 0.03, z(b), darker(t, 0.08)), v(-hw, h(b) + 0.03, z(b), darker(t, 0.08)));
  }
  N.box(w + over * 2 + 0.05, 0.14, 0.26, lighter(c, 0.2), 0, y + rise - 0.02, 0, { r: 0.05, open: 'y' });
  for (const s of [-1, 1]) { N.begin(s * w / 2, 0, 0, null, wall, 1, 0); const t = (z, yy) => N.vert(0, yy, z, s, 0, 0); N.tri(t(s * d / 2, y - 0.02), t(-s * d / 2, y - 0.02), t(0, y + rise - 0.03)); N.box(0.07, 0.16, Math.hypot(d / 2 + over, rise) * 1, TONE.cream, s * hw, y + rise / 2 - 0.12, d / 4 + over / 2, { r: 0, rx: Math.atan2(rise, hd) }); N.box(0.07, 0.16, Math.hypot(d / 2 + over, rise), TONE.cream, s * hw, y + rise / 2 - 0.12, -d / 4 - over / 2, { r: 0, rx: -Math.atan2(rise, hd) }); }
}
/** House, front at z = 0 facing the camera, standing on y = 0. */
function house({ S, N }, x, y0, z, ry, { w, d, h, wall, roof: rc, rise, door, front = true, rnd }) {
  S.push(x, y0, z, ry); N.push(x, y0, z, ry);
  N.at(0, 0, -d / 2, 0, () => {
    N.box(w, h, d, [darker(wall, 0.12), wall], 0, 0, 0, { r: 0, open: 'yYz' }); N.box(w + 0.1, 0.35, d + 0.1, 0xb7ab9a, 0, -0.05, 0, { r: 0.02, open: 'yz' }); roof(N, w, d, h, rise, rc, wall);
    const cx = (rnd() < 0.5 ? -1 : 1) * w * 0.27; N.box(0.5, rise * 0.75 + 0.45, 0.5, 0xb5705d, cx, h + rise * 0.4, -d * 0.12, { r: 0.02, open: 'y' }); N.box(0.62, 0.12, 0.62, TONE.cream, cx, h + rise * 1.15 + 0.42, -d * 0.12, { r: 0.03 });
    // a dormer or a roof window on the street side
    const q = -cx * 0.9, zz = d * 0.27, yy = h + rise * (1 - zz / (d / 2 + 0.3));
    if (rnd() < 0.55) { N.box(1.1, 0.95, 1.1, wall, q, yy - 0.35, zz - 0.1, { r: 0, open: 'yYz' }); N.face('house:win', 0.62, 0.62, q, yy + 0.17, zz + 0.455, { bright: 1.1 }); N.box(1.4, 0.12, 1.5, lighter(rc, 0.12), q, yy + 0.6, zz - 0.15, { r: 0.04, rx: 0.1 }); }
    else N.at(q, yy + 0.06, zz, 0, () => { N.box(0.95, 0.1, 1.15, TONE.cream, 0, 0, 0, { r: 0.03, open: 'y' }); N.box(0.75, 0.02, 0.95, [0x79b4c6, 0xc5e6ec], 0, 0.1, 0, { r: 0, open: 'y' }); }, 1, Math.atan2(rise, d / 2 + 0.3));
  });
  if (front) {
    const n = w > 7 ? 4 : 3, u = (i) => -w / 2 + ((i + 0.5) * w) / n, k = n === 4 ? 1 : (rnd() * 3) | 0;
    for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const wy = f ? h - 1.0 : 1.45; if (f === 0 && i === k) { N.face('house:door', 0.98, 1.9, u(i), 0.98, 0.02, { c: door, bright: 1.05 }); N.box(1.5, 0.1, 0.8, lighter(rc, 0.12), u(i), 2.1, 0.38, { r: 0.03, rx: 0.16 }); N.box(1.3, 0.12, 0.6, 0xcfc6b4, u(i), 0, 0.3, { r: 0.02, open: 'yz' }); continue; } N.face(rnd() < 0.2 ? 'house:lit' : 'house:win', 0.86, 1.05, u(i), wy, 0.02, { bright: 1.08 }); if (f && i % 2 === 0) N.box(0.95, 0.16, 0.22, mix(0x4f9f68, 0x86c874, rnd()), u(i), wy - 0.68, 0.12, { r: 0.05, open: 'z' }); }
  }
  S.box(w - 0.1, h, d - 0.1, 0x8d8778, 0, 0, -d / 2, { r: 0, open: 'y' }); S.extrude([[-d / 2, 0], [d / 2, 0], [0, rise * 0.97]], w - 0.1, 0x8d8778, -(w - 0.1) / 2, h - 0.04, -d / 2, { ry: HALF, bevel: 0, back: true });
  S.pop(); N.pop();
}
const HALF = Math.PI / 2;

export function buildBackdrop(t) {
  const { S, N } = t, rnd = mulberry32(91), zb = TOWN.bounds.minZ, xe = CLIFF_X - 0.9, xw = -xe, wz = zb - 0.2; cells();
  // garden wall in brick, piers every 5 m, a stone cap
  for (let x = xw; x < xe - 0.1; x += 10.4) { const e = Math.min(xe, x + 10.4), m = (x + e) / 2; N.kind('brick', () => N.box(e - x, 1.22, 0.24, 0xc9836c, m, -0.03, wz, { r: 0, open: 'yYxX' })); N.box(e - x, 0.09, 0.36, 0xe4dac8, m, 1.19, wz, { r: 0.03, open: 'xX' }); S.box(e - x, 1.15, 0.14, 0x8f5a4a, m, 0, wz, { r: 0, open: 'yxX' }); }
  for (let x = xw + 5.2; x < xe - 1; x += 5.2) { N.kind('brick', () => N.box(0.42, 1.34, 0.42, 0xbf7862, x, -0.03, wz, { r: 0, open: 'yY' })); N.box(0.54, 0.12, 0.54, 0xe4dac8, x, 1.31, wz, { r: 0.04 }); }
  // Rope Walk, gardens up to the houses, lawn behind them up to the hill
  const l0 = zb - 3.0, front = l0 - 1.7;
  N.area(xw - 0.6, xe + 0.6, l0, wz - 0.1, Y.road, INK.setts, { kind: 'setts', step: 6, tone: (x, z) => 0.88 + 0.12 * Math.min(1, (wz - z) / 1.2) }); N.area(xw - 0.8, xe + 0.8, -50.4, l0, 0.0, INK.lawn, { kind: 'lawn', step: 6 });
  for (let x = xw; x < xe - 0.1; x += 12.6) N.box(Math.min(12.6, xe - x), 0.05, 0.14, INK.kerb, x + Math.min(12.6, xe - x) / 2, 0, l0, { r: 0.015, open: 'yxX' });
  const DOORS = [TONE.tealDeep, 0xc9503f, 0x2f6fa5, 0xd9a23a, 0x5a7a5a];
  for (let x = xw + 0.8, i = 0; x < xe - 5.5; i++) {
    const w = Math.min(xe - 0.6 - x, 6.1 + ((i * 3) % 4) * 0.62), d = 6.3 + (i % 3) * 0.4, cx = x + w / 2, gap = 1.7 + ((i * 5) % 3) * 0.55;
    house(t, cx, 0, front, 0, { w, d, h: 4.1 + (i % 3) * 0.35, wall: WALLS[(i * 3) % 7], roof: ROOFS[(i * 2) % 5], rise: 1.9 + (i % 2) * 0.35, door: DOORS[i % 5], rnd });
    N.area(cx - 0.5, cx + 0.5, front, l0, 0.006, 0xe6dcc6, { kind: 'paving' });
    for (const [a, b] of [[x - 0.2, cx - 0.65], [cx + 0.65, x + w + 0.2]]) { if (i % 3 === 0) hedge(N, a, b, l0 - 0.42, l0 - 0.1, { h: 0.5 }); else if (i % 3 === 1) { N.box(b - a, 0.42, 0.16, [0xc9bda8, 0xe2d8c6], (a + b) / 2, 0, l0 - 0.25, { r: 0.03 }); bush(N, (a + b) / 2, l0 - 0.85, { s: 0.8, flower: TONE.coral }); } else { for (const y of [0.2, 0.42]) N.box(b - a, 0.06, 0.04, TONE.cream, (a + b) / 2, y, l0 - 0.25, { r: 0 }); for (let q = a + 0.1; q < b; q += 0.62) N.box(0.09, 0.56, 0.05, TONE.cream, q, 0, l0 - 0.21, { r: 0, open: 'yz' }); } }
    if (x + w + gap < xe - 3) { const gx = x + w + gap / 2, gz = front - 1.2 - (i % 2) * 1.6; tree(N, gx, gz, { s: 0.78 + (i % 3) * 0.08, far: true }); castPlant(S, gx, gz, { s: 0.75, kind: 'tree' }); }
    x += w + gap;
  }
  // a handful of cottages between the trees on the hill, each on its own terrace
  [[-52, -57.5, 0.12], [-35, -59.5, -0.1], [-17, -57, 0.06], [2, -60, -0.05], [21, -57.5, 0.1], [38, -59.8, -0.12], [54, -57, 0.05]].forEach(([x, z, ry], i) => { const y = landH(x, z + 1.5); N.box(6.6, 3.2, 6.2, 0xb7ab9a, x, y - 3.1, z - 2.6, { r: 0.1, ry }); house(t, x, y + 0.05, z, ry, { w: 5.4, d: 5.0, h: 2.9, wall: WALLS[(i * 2 + 1) % 7], roof: ROOFS[(i * 3 + 1) % 5], rise: 1.8, door: DOORS[(i + 2) % 5], rnd }); });
}
