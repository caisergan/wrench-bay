// Rust & Gold Salvage (WORLD coordinates, PROPERTIES.junkyard). From above: a yellow gantry crane as wide as the yard carries its name over stacks of
// old car bodies; its magnet moves one of them from stack to stack. The office is an old caravan, the front fence is made of car doors.
// Free ground: everything taller than paint stands in the strip north of z = -35.4 (solid) or on a fence line. The yard man works in the gaps between
// the stands, walks behind a wreck he pushes (z about -35), and wrecks roll out through the gate. The stands are paint: a wreck stands on its wheels at y = 0.
import * as THREE from 'three';
import { PROJECT } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts } from './outline.js';
import { ground, undersides } from './shade.js';
import { ribbedWall, coping } from './walls.js';
import { awning } from './openings.js';
import { signBoard, gearPts } from './fittings.js';
import { tyre, tyreStack, oilDrum } from './stuff.js';
import { SignSheet, lettering } from './signs.js';
import { stamp, part, piece } from './home-kit.js';

const GATE = PROJECT.junkGate, R90 = Math.PI / 2;
const X0 = -44.5, X1 = PROJECT.yardEast, ZF = -25.4, ZB = -37.5, CX = (X0 + X1) / 2, W = X1 - X0;
const RUST = 0x9a4b34, DEEP = 0x6e3426, YELLOW = 0xf0b63c;
const PAINTS = { red: 0xc4583f, teal: 0x5f9f98, blue: 0x5e86a8, cream: 0xd9c9a3, green: 0x86a05f, gold: 0xd6a444, plum: 0x94677f };
/** The crane: line of its girder, underside of the girder, the two stacks its magnet serves, height of what lies there already, travelling height of the load. */
const CR = { z: -36.45, y: 4.08, a: -42.55, b: -36.65, base: 0.62, high: 2.22 }, BODY_H = 0.92;

// ---------------------------------------------------------------- drawn faces
function faces() {
  const sheet = new SignSheet(1024, 800);
  sheet.cell('sign', 1000, 190, (g, w, h) => {
    g.fillStyle = css(DEEP); g.fillRect(0, 0, w, h);
    for (const s of [-1, 1]) {                                   // a gold gear at both ends
      const x = w / 2 + s * 424, y = h / 2; g.fillStyle = css(TONE.mustard); g.beginPath();
      gearPts(64, 9, 0.24).forEach(([a, b], i) => (i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.fill();
      g.fillStyle = css(DEEP); g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill();
    }
    lettering(g, 'RUST & GOLD', w / 2 - 3, 78, { size: 124, maxW: 690, fill: TONE.cream, block: 0x3c1c14, depth: 7, shine: false });
    lettering(g, 'SALVAGE YARD', w / 2, 158, { size: 44, maxW: 520, fill: TONE.mustard, block: null, shine: false, spacing: 5 });
  });
  sheet.cell('gate', 520, 78, (g, w, h) => { g.fillStyle = css(DEEP); g.fillRect(0, 0, w, h); lettering(g, 'SALVAGE', w / 2, h / 2 + 3, { size: 66, maxW: 400, fill: TONE.cream, block: null, shine: false, spacing: 9 }); });
  // the hatch of the caravan: shelves with small parts in warm light
  sheet.cell('hatch', 280, 150, (g, w, h) => {
    g.fillStyle = '#ffe3a8'; g.fillRect(0, 0, w, h);
    const C = [TONE.coral, 0x4f8fc4, TONE.mustard, 0x3f9a8c, 0xb4bfc7];
    for (let r = 0; r < 2; r++) { const y = 66 + r * 70; for (let i = 0; i < 6; i++) { const t = 26 + ((i * 13 + r * 7) % 20); g.fillStyle = css(C[(i + r * 2) % 5]); g.fillRect(12 + i * 44, y - t, 32, t); } g.fillStyle = '#a9743f'; g.fillRect(0, y, w, 9); }
  });
  // stands: a cast slab with corner marks and an old oil stain
  sheet.cell('slab', 250, 386, (g, w, h) => {
    const R = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
    R(3, 3, w - 6, h - 6, 16, 'rgba(70,64,56,0.55)'); R(8, 6, w - 16, h - 16, 13, '#a7a297'); R(13, 9, w - 26, h - 24, 11, '#b6b1a5');
    const o = g.createRadialGradient(w / 2, h * 0.42, 8, w / 2, h * 0.42, 86); o.addColorStop(0, 'rgba(52,46,42,0.42)'); o.addColorStop(0.6, 'rgba(52,46,42,0.16)'); o.addColorStop(1, 'rgba(52,46,42,0)'); g.fillStyle = o; g.fillRect(0, 0, w, h);
    g.strokeStyle = css(TONE.mustard); g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const sx of [0, 1]) for (const sy of [0, 1]) { const x = sx ? w - 28 : 28, y = sy ? h - 32 : 24, a = sx ? -38 : 38, b = sy ? -38 : 38; g.beginPath(); g.moveTo(x + a, y); g.lineTo(x, y); g.lineTo(x, y + b); g.stroke(); }
  });
  // soft wheel marks from the stands to the gate, and the shade in front of the scrap
  sheet.cell('tracks', 420, 150, (g, w, h) => {
    const X = (x) => ((x + 42.4) / 12.8) * w; g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(88,68,48,0.12)';
    for (const s of PROJECT.stands) for (const q of [-0.62, 0.62]) { g.beginPath(); g.moveTo(X(s.x + q), 8); g.bezierCurveTo(X(s.x + q), h * 0.6, X(-35.4 + q), h * 0.4, X(-35.4 + q), h - 4); g.stroke(); }
  });
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(40,30,22,0.5)'); f.addColorStop(0.4, 'rgba(40,30,22,0.18)'); f.addColorStop(1, 'rgba(40,30,22,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  sheet.cell('hazard', 420, 34, (g, w, h) => { g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, h); g.fillStyle = '#2b3640'; for (let i = 0; i < 9; i++) { const x = i * 50 - 10; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 25, h); g.lineTo(x + 45, 0); g.lineTo(x + 20, 0); g.fill(); } });
  return sheet;
}

// ---------------------------------------------------------------- scrap
/**
 * Old car body without wheels, side to the street, nose at +x. Origin = middle of its underside. roof = how much of the cabin still stands (1 = all).
 * Only the top and the south flank are built: nothing here is ever seen from the north. Returns its height.
 */
function hulk(n, x, y, z, c, { roof = 1, ry = 0, rz = 0, hood = null, flip = false } = {}) {
  const belt = 0.52, top = belt + (BODY_H - belt) * roof, D = 1.36, f = flip ? -1 : 1;
  const low = [[-1.3, 0.05, 0.05], [-1.1, 0.02], [-1.05, 0.2], [-0.82, 0.3], [-0.59, 0.2], [-0.54, 0.02], [0.54, 0.02], [0.59, 0.2], [0.82, 0.3], [1.05, 0.2], [1.1, 0.02], [1.3, 0.05, 0.05]];
  const high = [[1.33, 0.36, 0.09], [1.2, 0.48, 0.07], [0.6, belt + 0.03, 0.05], [0.3, top, 0.12], [-0.5, top, 0.12], [-0.84, belt, 0.05], [-1.24, 0.47, 0.07], [-1.33, 0.32, 0.08]];
  let pts = [...low, ...high];
  if (flip) pts = pts.map(([a, b, r]) => [-a, b, r]).reverse();
  n.at(x, y, z, ry, () => {
    n.extrude(pts, D, [mix(c, RUST, 0.75), c], 0, 0, -D / 2, { bevel: 0.05, fade: 0 });
    // panes and panels: a piece t0..t1 of a slope of the outline, 12 mm off it
    const slope = (a, b, t0, t1, col, w = D - 0.26) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = (t0 + t1) / 2, s = dx > 0 ? 1 : -1;
      n.at(f * (a[0] + dx * t - (s * dy / l) * 0.012), a[1] + dy * t + (s * dx / l) * 0.012, 0, 0, () => n.sheet(l * (t1 - t0), w, col), 1, 0, f * Math.atan(dy / dx));
    };
    slope([0.6, belt + 0.03], [0.3, top], 0.14, 0.84, 0x27323b); slope([-0.84, belt], [-0.5, top], 0.14, 0.84, 0x27323b);
    if (hood !== null) slope([0.6, belt + 0.03], [1.2, 0.48], 0.1, 0.92, hood, D - 0.2);
    if (roof > 0.6) for (const [p, q, r, s] of [[-0.62, -0.13, -0.46, -0.13], [-0.03, 0.42, -0.03, 0.26]]) { const w = [[f * p, belt + 0.05], [f * q, belt + 0.05], [f * s, top - 0.09], [f * r, top - 0.09]]; n.extrude(flip ? w.reverse() : w, 0.012, 0x27323b, 0, 0, D / 2, { bevel: 0, fade: 0 }); }
    n.box(1.6, 0.05, 0.02, mix(c, RUST, 0.55), 0, 0.33, D / 2, { r: 0, open: 'z', fade: 0 });
  }, 1, 0, rz);
  return top;
}
/** A car pressed into a block: three creased layers in its old colours. */
function bale(n, x, y, z, w, h, d, cols, seed = 0) {
  cols.forEach((c, i) => { const q = h / cols.length, e = ((i * 7 + seed * 3) % 5) * 0.018; n.box(w - e, q - 0.015, d - e * 0.8, [mix(c, RUST, 0.4), c], x + e * 0.5 - 0.02, y + i * q, z, { r: 0.045, open: i ? '' : 'y', fade: 0.1 }); });
}
function scrap(k, n) {
  const z = CR.z, cast = (x, y, h, w = 2.3, d = 1.1) => k.box(w, h, d, 0x33302c, x, y, z, { r: 0, open: 'y' });
  // two low stacks for the crane, a tall one between them
  hulk(n, CR.a, 0.02, z, PAINTS.green, { roof: 0.3, ry: 0.04 }); cast(CR.a, 0.02, 0.42);
  hulk(n, CR.b, 0.02, z, PAINTS.cream, { roof: 0.3, ry: -0.05, flip: true }); cast(CR.b, 0.02, 0.42);
  const mx = -39.6; hulk(n, mx, 0.02, z, PAINTS.blue, { roof: 0.3, ry: -0.03 }); hulk(n, mx - 0.06, 0.62, z, PAINTS.plum, { roof: 0.3, ry: 0.05, flip: true }); hulk(n, mx + 0.08, 1.22, z, PAINTS.gold, { roof: 0.9, ry: -0.06, hood: PAINTS.cream }); cast(mx, 0.02, 1.7);
  // crusher: a steel bin with a yellow rim, half a car still looks out of it
  const x = -33.72, h = 1.12; k.box(2.2, h, 1.62, [0x3b5564, 0x577787], x, 0, z, { r: 0.07, open: 'y' });
  for (const s of [-1, 1]) { k.box(0.22, 0.26, 1.86, YELLOW, x + s * 1.06, h - 0.08, z, { r: 0.05 }); n.box(2.0, 0.26, 0.22, YELLOW, x, h - 0.085, z + s * 0.82, { r: 0.05, open: 'xX' }); n.box(0.2, h - 0.1, 0.1, 0x344b58, x + s * 0.62, 0, z + 0.83, { r: 0.02, open: 'yz' }); }
  n.box(1.94, 0.02, 1.46, 0x1b2127, x, h + 0.02, z, { r: 0, open: 'y' });
  hulk(n, x + 0.1, 0.98, z - 0.05, PAINTS.red, { roof: 0.9, rz: 0.62 }); k.box(1.0, 0.24, 0.9, 0x33302c, x + 0.35, 1.36, z - 0.05, { r: 0, rz: 0.62, open: 'y' });
  // blocks that came out of it, tyres, drums
  bale(n, -31.75, 0, z - 0.1, 1.0, 0.68, 1.15, [PAINTS.blue, PAINTS.cream, PAINTS.blue], 1); bale(n, -30.65, 0, z - 0.1, 1.0, 0.7, 1.15, [PAINTS.gold, PAINTS.red, PAINTS.gold], 2); bale(n, -31.2, 0.7, z - 0.12, 1.02, 0.66, 1.1, [PAINTS.teal, PAINTS.green, PAINTS.teal], 3);
  k.box(1.9, 0.6, 1.0, 0x33302c, -31.2, 0, z - 0.1, { r: 0, open: 'y' }); k.box(0.8, 0.56, 0.9, 0x33302c, -31.2, 0.7, z - 0.12, { r: 0, open: 'y' });
  tyreStack(n, -44.02, -35.72, 3, { r: 0.3, w: 0.2, seed: 4 }); tyreStack(n, -30.05, -35.62, 2, { r: 0.3, w: 0.2, seed: 6 });
  oilDrum(n, -41.02, -35.78, { c: PAINTS.teal, band: TONE.cream, seg: 11, r: 0.27, h: 0.8 }); oilDrum(n, -38.12, -35.75, { c: TONE.coral, seg: 11, r: 0.27, h: 0.8 });
  n.at(-35.16, 0.3, -35.7, 0.2, () => tyre(n, 0, 0, 0, { r: 0.3, w: 0.2, axis: 'z', rim: TONE.steel, seg: 11, one: true }), 1, -0.32);
}

// ---------------------------------------------------------------- crane
function gantry(k, n, g, sheet) {
  const y = CR.y, z = CR.z, xs = [X0 + 0.28, X1 - 0.34];
  k.box(W - 0.2, 0.42, 0.52, [darker(YELLOW, 0.12), YELLOW], CX, y, z, { r: 0.06 }); n.box(W - 0.6, 0.07, 0.62, TONE.iron, CX, y - 0.06, z, { r: 0, open: 'Y' });
  for (const x of xs) {
    for (const [z0, z1] of [[-35.62, z + 0.12], [-37.28, z - 0.12]]) k.tube([[x, 0.1, z0], [x, y + 0.1, z1]], 0.13, YELLOW, 0, 0, 0, { sides: 6, caps: false });
    k.box(0.4, 0.22, 2.0, TONE.iron, x, 0, z, { r: 0.05, open: 'y' }); n.box(0.18, 0.16, 1.1, YELLOW, x, 1.55, z, { r: 0.03 });
    n.lathe([[0.1, 0], [0.1, 0.1, 0.02], [0, 0.1]], TONE.iron, x, y + 0.42, z, { seg: 8 }); g.ball(0.12, 0.13, 0.12, [0xffa21e, 0xffd76a], x, y + 0.6, z, { detail: 1, fade: 0 });
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) n.box(0.17, 0.43, 0.53, 0x2b3640, CX + s * (W / 2 - 0.45 - i * 0.36), y - 0.005, z, { r: 0.06 });
  // the yard's name hangs in front of the girder
  const sx = -36.9; for (const s of [k, n, g]) s.push(sx, y - 0.02, z + 0.52, 0, 1, -0.24);
  signBoard(k, g, { w: 7.9, h: 1.62, depth: 0.2, r: 0.34, rim: 0.13, c: DEEP, rimC: TONE.mustard, bulbs: 16, bulbR: 0.075 }); sheet.face('sign', 7.56, 1.34, k, 0, 0.81, 0.114, { bright: 1.15 });
  for (const s of [k, n, g]) s.pop();
}

// ---------------------------------------------------------------- fences, gate, office
/** Car door as a fence panel, 0.94 wide, 0.92 high, window open. */
function door(n, x, y, z, c, flip) {
  const f = flip ? -1 : 1, o = (l) => (flip ? l.map(([a, b, r]) => [-a, b, r]).reverse() : l);
  n.extrude(o([[-0.47, 0, 0.06], [0.47, 0, 0.06], [0.47, 0.52, 0.04], [0.28, 0.92, 0.07], [-0.47, 0.92, 0.07]]), 0.08, [mix(c, RUST, 0.5), c], x, y, z - 0.04, { bevel: 0.015, fade: 0, holes: [o([[-0.37, 0.52], [0.37, 0.52], [0.21, 0.83], [-0.37, 0.83]]).reverse()] });
  n.box(0.16, 0.05, 0.04, TONE.steel, x - f * 0.3, y + 0.4, z + 0.055, { r: 0, open: 'z' });
}
function fences(k, n) {
  const C = Object.values(PAINTS), post = (x, z, h) => k.cyl(0.055, 0.055, h, TONE.steelDark, x, 0, z, { seg: 6, r: 0.02 });
  // front: doors between posts, low enough to see over
  let i = 0;
  for (const [a, b] of [[X0 + 0.1, GATE.minX - 0.95], [GATE.maxX + 0.95, X1]]) {
    const m = Math.round((b - a) / 1.04), q = (b - a) / m;
    for (let j = 0; j <= m; j++) if (j % 2 === 0 || j === m) post(a + j * q, ZF, 1.08);
    for (let j = 0; j < m; j++) door(n, a + (j + 0.5) * q, 0.07, ZF, C[(i * 3 + 1) % C.length], i++ % 2 === 1);
    k.box(b - a, 0.3, 0.05, 0x55504a, (a + b) / 2, 0.12, ZF - 0.0, { r: 0, open: 'y' });
  }
  // sides: roofing sheets in three old colours under a pipe
  for (const x of [X0 + 0.1, X1]) {
    const a = -35.4, b = ZF - 0.05, m = 5, q = (b - a) / m;
    for (let j = 0; j < m; j++) post(x, a + j * q, 1.3);
    n.tube([[x, 1.16, a], [x, 1.16, b]], 0.045, TONE.steelMid, 0, 0, 0, { sides: 5, caps: false });
    for (let j = 0; j < m; j++) {
      const c = [0x8a9aa1, PAINTS.teal, 0xa9583f, 0x8a9aa1, PAINTS.gold][(j + (x > -40 ? 2 : 0)) % 5], h = 0.86 + (j % 3) * 0.07, zc = a + (j + 0.5) * q;
      k.box(0.06, h, q - 0.14, [darker(c, 0.25), c], x, 0.06, zc, { r: 0, open: 'y' });
      for (let r = 0; r < 4; r++) n.box(0.11, h - 0.03, 0.16, lighter(c, 0.08), x, 0.07, zc + (r - 1.5) * (q / 4.4), { r: 0.03, open: 'y' });
    }
  }
}
function gate(k, n, g, sheet) {
  // pillars of pressed cars, a beam with the name
  const cols = [[PAINTS.red, PAINTS.gold, PAINTS.red], [PAINTS.blue, PAINTS.teal, PAINTS.blue], [PAINTS.gold, PAINTS.cream, PAINTS.gold], [PAINTS.green, PAINTS.plum, PAINTS.green]];
  [GATE.minX - 0.44, GATE.maxX + 0.44].forEach((x, s) => {
    for (let i = 0; i < 4; i++) bale(n, x + (i % 2 ? 0.02 : -0.02), i * 0.6, ZF, 0.84, 0.6, 0.5, cols[(i + s * 2) % 4], i + s);
    k.box(0.6, 2.3, 0.36, 0x33302c, x, 0, ZF, { r: 0, open: 'y' }); n.box(0.98, 0.12, 0.62, TONE.iron, x, 2.4, ZF, { r: 0.03 });
    n.cyl(0.13, 0.16, 0.08, TONE.iron, x, 2.52, ZF, { seg: 8 }); g.ball(0.19, 0.19, 0.19, [0xffc95a, 0xfff0bd], x, 2.76, ZF, { detail: 1, fade: 0 });
  });
  const cx = (GATE.minX + GATE.maxX) / 2; k.box(GATE.maxX - GATE.minX + 0.6, 0.2, 0.24, RUST, cx, 2.5, ZF, { r: 0.03, open: 'xX' });
  for (const s of [k, n]) s.push(cx, 2.5, ZF + 0.2, 0, 1, -0.42); k.box(3.66, 0.56, 0.1, TONE.mustard, 0, 0, 0, { r: 0.04 }); sheet.face('gate', 3.5, 0.44, n, 0, 0.28, 0.056, { bright: 1.15 }); for (const s of [k, n]) s.pop();
}
/** The office: an old caravan with a hatch to sell from. */
function caravan(k, n, sheet) {
  const x = -27.95, z = -36.62, w = 2.7, d = 1.5, y = 0.32, h = 1.75, zf = z + d / 2, TEAL = 0x3f9a8c;
  k.extrude(rectPts(w, h, 0.42, true).map(([a, b, r]) => [a, b, r, 3]), d, [TONE.cream, lighter(TONE.cream, 0.4)], x, y, z - d / 2, { bevel: 0.09, fade: 0.1 });
  n.extrude([[-w / 2 - 0.012, 0.32], [w / 2 + 0.012, 0.32], [w / 2 + 0.012, 0.72], [-w / 2 - 0.012, 0.72]], d - 0.18, [darker(TEAL, 0.12), TEAL], x, y, z - d / 2 + 0.09, { bevel: 0 }); n.box(w - 0.34, 0.4, 0.03, TEAL, x, y + 0.32, zf + 0.004, { r: 0.012, open: 'z' });
  for (const s of [-1, 1]) n.box(0.22, 0.014, d - 0.16, s > 0 ? TONE.coral : TEAL, x + s * 0.62, y + h + 0.001, z, { r: 0, open: 'y', fade: 0 });
  n.box(0.62, 0.12, 0.5, TONE.steel, x, y + h, z - 0.1, { r: 0.04, open: 'y' }); n.cyl(0.06, 0.06, 0.42, TONE.iron, x + 0.98, y + h - 0.03, z - 0.3, { seg: 7 }); n.lathe([[0.11, 0], [0, 0.1]], TONE.iron, x + 0.98, y + h + 0.42, z - 0.3, { seg: 7 });
  // wheel, hitch, step
  n.at(x + 0.05, 0.27, zf - 0.02, 0, () => tyre(n, 0, 0, 0, { r: 0.27, w: 0.16, axis: 'z', rim: TONE.steel, seg: 11, one: true })); k.box(0.9, 0.3, 1.0, 0x33302c, x, 0.05, z, { r: 0, open: 'y' });
  n.tube([[x - w / 2 + 0.1, 0.42, z], [x - w / 2 - 0.13, 0.4, z], [x - w / 2 - 0.13, 0, z]], 0.045, TONE.iron, 0, 0, 0, { sides: 5, bend: 0.06 });
  // hatch with a shelf, door
  sheet.face('hatch', 1.24, 0.62, n, x - 0.5, y + 1.09, zf + 0.012, { bright: 1.2 }); n.box(1.42, 0.07, 0.3, TONE.woodLight, x - 0.5, y + 0.72, zf + 0.13, { r: 0.02, open: 'z' }); for (const s of [-1, 1]) n.box(0.07, 0.66, 0.05, TEAL, x - 0.5 + s * 0.65, y + 0.77, zf + 0.02, { r: 0, open: 'z' });
  n.at(0, 0, zf, 0, () => awning(n, { x: x - 0.5, y: y + 1.62, w: 1.6, out: 0.46, drop: 0.24, c1: TONE.coral, c2: TONE.cream, stripe: 0.32, skirt: 0.13, ribs: 0 }));
  n.box(0.62, 1.42, 0.04, TONE.mustard, x + 0.72, y + 0.06, zf + 0.012, { r: 0.015, open: 'z' }); n.box(0.36, 0.4, 0.02, 0x7fb6cc, x + 0.72, y + 0.86, zf + 0.038, { r: 0, open: 'z' }); n.box(0.05, 0.14, 0.04, TONE.iron, x + 0.48, y + 0.66, zf + 0.05, { r: 0, open: 'z' }); n.box(0.7, 0.16, 0.3, TONE.woodDark, x + 0.72, 0, zf + 0.12, { r: 0.03, open: 'y' });
}

function building(group) {
  const sh = () => [ground({ h: 0.8, k: 0.24 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), sheet = faces();
  // back wall of roofing sheets
  k.box(W - 0.04, 2.1, 0.1, 0x5e6d75, CX, 0, ZB + 0.08, { r: 0, open: 'y' });
  n.at(0, 0, ZB + 0.16, 0, () => { const m = 5, q = W / m; for (let i = 0; i < m; i++) ribbedWall(n, { x0: X0 + i * q, x1: X0 + (i + 1) * q, y1: 2.1, c: [0x8a9aa1, 0xa9583f, 0x7c8f97, 0x6f9f98, 0x8a9aa1][i], pitch: 0.62, depth: 0.06, ys: [0, 0.8, 2.1] }); });
  coping(n, [[X0, ZB + 0.16], [X1, ZB + 0.16]], DEEP, { y: 2.1, t: 0.16, h: 0.12, over: 0.1 });
  scrap(k, n); gantry(k, n, g, sheet); fences(k, n); gate(k, n, g, sheet); caravan(k, n, sheet);
  for (const s of PROJECT.stands) sheet.floor('slab', 2.46, 3.8, s.x, 0.03, s.z + 0.02);
  sheet.floor('tracks', 12.8, 3.5, -36.0, 0.03, -27.35); sheet.floor('hazard', GATE.maxX - GATE.minX, 0.3, (GATE.minX + GATE.maxX) / 2, 0.034, -25.3);
  sheet.floor('shade', W - 0.4, 0.9, CX, 0.03, -35.2); sheet.floor('shade', 2.9, 0.7, -27.95, 0.034, -35.6);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
}

// ---------------------------------------------------------------- what moves: trolley with the driver's cab, cables, magnet, one car body
const soften = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const TROLLEY = () => part('junk|trolley', (k) => {
  k.box(1.1, 0.2, 0.56, TONE.steelDark, 0, -0.24, 0, { r: 0.04 }); for (const s of [-1, 1]) k.drum(0.11, 0.6, TONE.iron, s * 0.36, -0.08, 0, { axis: 'z', seg: 9 });
  k.box(1.5, 0.1, 0.2, TONE.steelDark, 0.9, -0.22, 0.1, { r: 0.02 });
  k.box(0.78, 0.8, 0.84, [darker(YELLOW, 0.14), YELLOW], 1.86, -0.95, 0.18, { r: 0.09 }); k.box(0.62, 0.4, 0.04, 0x2c4654, 1.86, -0.62, 0.61, { r: 0.015, open: 'z' }); k.box(0.2, 0.36, 0.01, 0x8fcfe0, 1.72, -0.6, 0.635, { r: 0, open: 'z', fade: 0 }); k.box(0.04, 0.4, 0.62, 0x2c4654, 1.46, -0.62, 0.18, { r: 0, open: 'X' });
});
const CABLE = () => part('junk|cable', (k) => { for (const s of [-1, 1]) k.cyl(0.024, 0.024, 1, 0x262c33, s * 0.24, -1, 0, { seg: 5, r: 0, open: 'yY', fade: 0 }); });
const MAGNET = () => part('junk|magnet', (k) => { k.box(0.7, 0.14, 0.2, TONE.iron, 0, 0.28, 0, { r: 0.04 }); k.cyl(0.13, 0.2, 0.14, TONE.iron, 0, 0.17, 0, { seg: 8 }); k.lathe([[0.42, 0], [0.56, 0.0, 0.02], [0.56, 0.12, 0.02], [0.5, 0.18, 0.04], [0, 0.2]], TONE.steelDark, 0, 0, 0, { seg: 16, colors: (y) => (y < 0.13 ? TONE.coral : TONE.steelMid), fade: 0 }); });
const HULK = () => part('junk|hulk', (k) => { hulk(k, 0, 0, 0, PAINTS.teal, { hood: PAINTS.cream }); });

function crane(group) {
  const top = CR.y - 0.34, trolley = piece(TROLLEY()), hang = new THREE.Group(), cable = piece(CABLE()), magnet = piece(MAGNET()), car = piece(HULK(), undefined, { cast: true });
  hang.add(cable, magnet); group.add(trolley, hang, car);
  const rest = CR.base + BODY_H, high = CR.high + BODY_H;              // underside of the magnet: on the roof of the car / travelling
  // one trip: down, grip, up, along, down, let go, up, a pause. Then the same way back: the body it sets down is the one it takes next.
  const T = [2.6, 0.7, 2.4, 6.2, 2.6, 0.6, 2.0, 5.5];
  let ph = 0, t = 0, from = CR.a, to = CR.b, x = from, y = high, sway = 0, sv = 0, last = from, held = false;
  function update(dt = 0) {
    t += dt; if (t >= T[ph]) { t -= T[ph]; if (++ph === T.length) { ph = 0; [from, to] = [to, from]; } }
    const e = soften(t / T[ph]);
    held = ph >= 1 && ph <= 4;
    x = ph < 3 ? from : ph === 3 ? from + (to - from) * e : to;
    y = ph === 0 || ph === 4 ? high + (rest - high) * e : ph === 1 || ph === 5 ? rest : ph === 2 || ph === 6 ? rest + (high - rest) * e : high;
    if (dt > 0) { const v = (x - last) / dt, h = Math.min(dt, 0.05); sv += (-v * 0.05 - sway * 9 - sv * 1.6) * h; sway = Math.max(-0.07, Math.min(0.07, sway + sv * h)); if (ph === 4 && e > 0.6 || ph < 2) sway *= Math.max(0, 1 - h * 6); last = x; }
    trolley.position.set(x, CR.y, CR.z); hang.position.set(x, top, CR.z); hang.rotation.z = sway;
    const len = top - y; cable.scale.y = Math.max(0.05, len - 0.36); magnet.position.y = -len;
    const d = len + BODY_H; car.position.set(held ? x + Math.sin(sway) * d : ph === 0 ? from : to, held ? top - Math.cos(sway) * d : CR.base, CR.z); car.rotation.z = held ? sway : 0;
  }
  update(0);
  return update;
}

export function createJunkyard() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('junkyard', building));
  return { group, update: crane(group) };
}
