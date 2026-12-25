// The Greasy Spoon (WORLD coordinates, PROPERTIES.diner), five levels. From above: a chrome railway diner with a round roof, on it a coffee cup as wide as a
// car with a giant spoon in it, steaming. Street side, left to right: lit windows, the hatch (lunch boxes at LUNCH.pickup, till at BUSINESS.diner.till), the door.
//   1 diner and kitchen, garden beside it, two tables on the pavement   2 timber terrace (served tables without parasols: guests and dishes stay in view)   3 bigger name, DINER on the roof, flashing sign on a pole
//   4 a second, mint car at the back with a milkshake on it   5 the kitchen roof becomes a terrace too, with a stair
// userData.solids: building, counter, railings and tables of this level (the terrace is walked on, its way in is beside the door). Terrace, garden and
// forecourt are paint: guests walk and sit at y = 0. The served tables come from play/dishes.js at DINER.spots; bare = without them (the game puts them there).
import * as THREE from 'three';
import { PROPERTIES, BUSINESS, LUNCH, DINER } from '../../config.js';
import { createDinerTable } from '../play/dishes.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { outline } from './outline.js';
import { ground, undersides } from './shade.js';
import { awning } from './openings.js';
import { signBoard } from './fittings.js';
import { floorSheet } from './ground.js';
import { SignSheet, lettering, FONT } from './signs.js';
import { stamp, piece, jets, jetMat } from './home-kit.js';

const PL = PROPERTIES.diner.plot, HX = LUNCH.pickup.x, TX = BUSINESS.diner.till.x, R90 = Math.PI / 2;
const X0 = -6.9, X1 = 2.1, ZF = -28.06, D = 4.5, H = 3.7, R = 1.5, ZB = ZF - D, YARD = { x0: 2.1, x1: PL.maxX - 0.1, z0: PL.minZ + 0.15 };
const KIT = { x0: X0 + 0.1, x1: -0.7, z0: PL.minZ + 0.25, h: 2.85 };
const CHROME = 0xe2e8ea, MINT = 0x9bd8c4, PINK = 0xf6b3bf, CORAL = 0xe2604f, CREAM = 0xfbf2e0, INK = 0x24384a;

/** Chrome in vertex colours: bright sky on top, a dark horizon where the roof bends down, bright again below. */
const chrome = (v) => { const a = v.ny, m = a > 0.97 ? 1.04 : a > 0.8 ? 1.0 : a > 0.55 ? 0.84 : a > 0.3 ? 0.6 : a > 0.1 ? 0.8 : 1; v.r *= m; v.g *= m; v.b *= m; };
/** Round-roofed car along x: from x0 to x1, front face at zf. */
function loaf(k, x0, x1, zf, d, h, r, c, seg = 6) {
  k.shaded(chrome, () => k.at(x0, 0, zf - d / 2, R90, () => k.extrude([[-d / 2, 0], [d / 2, 0], [d / 2, h, r, seg], [-d / 2, h, r, seg]], x1 - x0, c, 0, 0, 0, { bevel: 0.16, back: true, fade: 0 })));
}
/** Hoop over such a roof at x. */
const hoop = (n, x, zf, d, h, r, c, w = 0.04) => n.tube(outline([[d / 2, h - r], [d / 2, h, r, 3], [-d / 2, h, r, 3], [-d / 2, h - r]], { closed: false }).map((p) => [x, p.y, zf - d / 2 + p.x]), w, c, 0, 0, 0, { sides: 3, bend: 0, caps: false });

// ---------------------------------------------------------------- drawn faces
function faces(lvl) {
  const sheet = new SignSheet(1024, 1024), box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = typeof c === 'number' ? css(c) : c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const warm = (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff0c4'); f.addColorStop(1, '#eeb673'); g.fillStyle = f; g.fillRect(0, 0, w, h); };
  const lampAt = (g, x, y) => { g.strokeStyle = '#6b4a35'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.stroke(); g.fillStyle = css(CORAL); g.beginPath(); g.arc(x, y + 8, 13, Math.PI, 0); g.fill(); };
  sheet.cell('name', 920, 190, (g, w, h) => {
    box(g, 0, 0, w, h, PINK); g.strokeStyle = css(CREAM); g.lineWidth = 7; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 34); g.stroke();
    lettering(g, 'THE GREASY SPOON', w / 2 - 2, 80, { size: 100, maxW: 780, fill: CORAL, block: 0xfff6e8, depth: 5, shine: false });
    lettering(g, 'DINER - OPEN', w / 2, 152, { size: 40, maxW: 500, fill: INK, block: null, shine: false, spacing: 4 });
  });
  // windows: guests on stools under red lamps
  sheet.cell('win', 420, 150, (g, w, h) => {
    warm(g, w, h); for (const x of [70, 210, 350]) lampAt(g, x, 26);
    [[66, 0x6b4a3a, 0x3f79b8], [156, 0xb5653a, 0x5aa88c], [270, 0x3b3430, 0xd9a23a], [356, 0x8a5a3c, 0xc9604a]].forEach(([x, a, b]) => { g.fillStyle = css(b); g.beginPath(); g.ellipse(x, 122, 27, 32, 0, 0, 7); g.fill(); g.fillStyle = css(a); g.beginPath(); g.arc(x, 78, 18, 0, 7); g.fill(); });
    box(g, 0, 118, w, 32, 0xb9793f); for (const x of [111, 214, 312]) { box(g, x - 10, 102, 20, 16, 0xffffff, 3); }
    g.fillStyle = css(CHROME); for (const x of [0, 137, 279, 413]) g.fillRect(x, 0, 7, h);
  });
  // hatch: cook, coffee machine, menu
  sheet.cell('hatch', 500, 156, (g, w, h) => {
    warm(g, w, h); box(g, 12, 12, 104, 80, INK, 6); g.font = `700 24px ${FONT}`; g.fillStyle = css(TONE.mustard); g.textAlign = 'center'; g.fillText('MENU', 64, 40); g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [y, l] of [[52, 72], [64, 58], [76, 66]]) g.fillRect(28, y, l, 5);
    box(g, 180, 78, 66, 78, 0xffffff, 16); g.fillStyle = '#c98a62'; g.beginPath(); g.arc(213, 64, 20, 0, 7); g.fill(); box(g, 194, 22, 38, 26, 0xffffff, 8); box(g, 190, 42, 46, 10, 0xe9e2d2, 3); g.strokeStyle = '#5a3a28'; g.lineWidth = 5; g.beginPath(); g.moveTo(202, 72); g.quadraticCurveTo(213, 80, 224, 72); g.stroke();
    box(g, 300, 56, 84, 100, CHROME, 8); box(g, 310, 66, 64, 24, CORAL, 4); box(g, 322, 104, 40, 30, INK, 4); for (const x of [420, 456]) { lampAt(g, x, 20); } box(g, 408, 100, 76, 12, 0xb9793f); for (const x of [412, 436, 460]) box(g, x, 80, 18, 20, [PINK, 0x8fd0c0, TONE.mustard][(x - 412) / 24], 3);
  });
  sheet.cell('door', 118, 236, (g, w, h) => { box(g, 0, 0, w, h, CORAL); box(g, 14, 16, w - 28, 116, '#ffedc0', 40); box(g, 14, 90, w - 28, 42, '#ffedc0'); box(g, 14, 150, w - 28, 66, lighter(CORAL, 0.16), 8); box(g, 24, 100, w - 48, 24, CREAM, 4); g.fillStyle = css(CORAL); g.textAlign = 'center'; g.font = `700 20px ${FONT}`; g.fillText('OPEN', w / 2, 119); });
  sheet.cell('checker', 480, 44, (g, w, h) => { for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) box(g, i * 20, j * 22, 20, 22, (i + j) % 2 ? 0x2b3640 : 0xfbf6ea); });
  if (lvl >= 3) {
    sheet.cell('diner', 560, 200, (g, w, h) => { box(g, 0, 0, w, h, CORAL); lettering(g, 'DINER', w / 2 - 3, 88, { size: 132, maxW: 500, fill: CREAM, block: 0x8f342c, depth: 7, shine: false }); lettering(g, 'EAT HERE', w / 2, 170, { size: 42, maxW: 300, fill: 0xffe27a, block: null, shine: false, spacing: 5 }); });
    for (const [n, t, c] of [['on', 'OPEN', 0xffe27a], ['off', 'EAT', 0x8fe0d0]]) sheet.cell(n, 210, 110, (g, w, h) => { box(g, 0, 0, w, h, 0x2a1b2e); g.strokeStyle = css(c); g.lineWidth = 7; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 20); g.stroke(); lettering(g, t, w / 2, h / 2 + 4, { size: 62, maxW: 160, fill: c, block: null, shine: false }); });
  }
  if (lvl >= 4) sheet.cell('shakes', 470, 130, (g, w, h) => { warm(g, w, h); for (const x of [60, 235, 410]) lampAt(g, x, 22); for (const [x, c] of [[70, 0x3f79b8], [150, 0x5aa88c], [300, 0xc9604a], [395, 0xd9a23a]]) { g.fillStyle = css(c); g.beginPath(); g.ellipse(x, 112, 26, 34, 0, 0, 7); g.fill(); g.fillStyle = '#5d4033'; g.beginPath(); g.arc(x, 66, 18, 0, 7); g.fill(); } g.fillStyle = css(CHROME); for (const x of [0, 154, 310, 463]) g.fillRect(x, 0, 7, h); });
  return sheet;
}
function floor(p, lvl) {
  const { x0, x1, z0 } = YARD;
  p.pavers(PL.minX, x0 + 0.5, ZF, -25.12, 0.8, 0.6, 0xe2d5bc, { vary: 0.2, seed: 31 });
  for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) p.fill(X0 + i * 0.375, X0 + (i + 1) * 0.375, ZF + 0.5 + j * 0.3, ZF + 0.8 + j * 0.3, (i + j) % 2 ? 0x8fbfb0 : 0xf6eedd);
  p.edge('n', PL.minX, x0 + 0.5, ZF, -25.12, 0.7, 0.4);
  if (lvl >= 2) { p.boards(x0, x1, z0, ZF, 0.3, 0xd2a06c, { len: 4.6, vary: 0.35, seed: 33 }); for (const q of tablesOf(lvl)) if (q.z < ZF) p.spot(q.x, q.z, 1.0, 0.75, 0x3a2a1c, 0.34); }
  else { p.fill(x0, x1, z0, ZF, 0x86c07c); p.grain(0.1); for (let i = 0; i < 6; i++) p.rr(x0 + 1.5, x0 + 2.5, ZF - 0.9 - i * 0.95, ZF - 0.2 - i * 0.95, 0.12, 0xe2d5bc); p.spot(4.6, -34.6, 1.6, 1.3, 0x1c3a28, 0.3); }
  for (const q of tablesOf(lvl)) if (q.z > ZF) p.spot(q.x, q.z, 1.0, 0.7, 0x3a2a1c, 0.26);
  p.edge('w', x0, x1, z0, ZF, 0.9, 0.36); p.edge('n', x0, x1, z0, ZF, 0.7, 0.3);
}
/** The served tables of a level: x, z, colour. */
const CLOTH = [TONE.mustard, 0x57b5a4, CORAL, 0x57b5a4, TONE.mustard];
export const tablesOf = (lvl) => DINER.spots.slice(0, DINER.tables[lvl - 1]).map((q, i) => ({ ...q, c: CLOTH[i % CLOTH.length] }));
/** Tables on the roof terrace (level 5), in the open so that one sees who sits there; roofSeats(): where. */
const ROOF = [{ x: -5.45, z: -34.05, c: CORAL }, { x: -3.0, z: -34.05, c: TONE.mustard }, { x: -4.3, z: -35.75, c: 0x57b5a4 }];
export function roofSeats() { const out = []; ROOF.forEach((q, i) => { const t = createDinerTable(q.c); for (const k of i < 2 ? [0, 1] : [1]) { const s = t.seatAt(k); out.push({ x: q.x + s.x, y: KIT.h + 0.03, z: q.z + s.z, yaw: s.yaw }); } }); return out; }
/** Where the terrace's railing starts: west of it is the way in. */
const GATE = 3.62;
export function dinerSolids(lvl) {
  const C = DINER.counter, b = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ }), out = [b(X0 - 0.2, X1, PL.minZ, -28.1), b(C.minX, C.maxX, -28.2, C.front)];
  if (lvl < 2) out.push(b(X1, PL.maxX - 0.4, PL.minZ, -28.1));
  else out.push(b(GATE, YARD.x1, -28.52, -28.06), b(YARD.x1 - 0.12, YARD.x1 + 0.08, PL.minZ, -28.06), b(X1, YARD.x1, PL.minZ, lvl >= 4 ? -34.4 : YARD.z0 + 0.12));
  if (lvl >= 3) out.push(b(-7.12, -6.88, -28.75, -28.5));
  for (const q of tablesOf(lvl)) out.push(b(q.x - 0.95, q.x + 0.95, q.z - 0.4, q.z + 0.4));
  return out;
}

// ---------------------------------------------------------------- parts
/** Table with a parasol and three stools, top of the parasol at 2.0 m. */
function table(k, n, x, y, z, c, s = 1) {
  n.at(x, y, z, 0.2, () => {
    n.lathe([[1.02, 1.5], [0.98, 1.62], [0, 2.02]], c, 0, 0, 0, { seg: 8, fade: 0 }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, q = Math.PI / 8; n.begin(0, 0, 0, null, CREAM, 1, 0); const v = [[0, 2.034, 0], [Math.sin(a - q + q) * 0.985, 1.632, Math.cos(a) * 0.985], [Math.sin(a + q * 2) * 0.985, 1.632, Math.cos(a + q * 2) * 0.985]].map((b) => n.vert(...b, Math.sin(a + q) * 0.37, 0.93, Math.cos(a + q) * 0.37)); n.tri(v[0], v[1], v[2]); }
    n.cyl(0.035, 0.05, 1.7, TONE.steel, 0, 0, 0, { seg: 5, r: 0 }); n.cyl(0.4, 0.38, 0.06, CREAM, 0, 0.62, 0, { seg: 9, r: 0 });
    for (let i = 0; i < 3; i++) n.cyl(0.18, 0.13, 0.44, lighter(c, 0.1), Math.sin(i * 2.1 + 0.6) * 0.78, 0, Math.cos(i * 2.1 + 0.6) * 0.78, { seg: 7, r: 0 });
  }, s);
  k.cyl(0.04, 0.8, 0.26, 0x33302c, x, y + 1.6 * s, z, { seg: 6, r: 0 });
}
function railing(n, pts, y = 0) { n.tube(pts.map(([x, z]) => [x, y + 0.78, z]), 0.035, CHROME, 0, 0, 0, { sides: 4, bend: 0.05, bendN: 1, caps: false }); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let j = i ? 1 : 0; j <= m; j++) n.cyl(0.03, 0.03, 0.78, CHROME, a[0] + ((b[0] - a[0]) * j) / m, y, a[1] + ((b[1] - a[1]) * j) / m, { seg: 4, r: 0, open: 'yY' }); } }
/** Cup on its saucer, spoon in it. Origin = under the saucer. */
const CUP = { x: 0.35, y: H - 0.02, z: ZF - 2.35 };
function cup(k, n) {
  const C = 0xfffaf0;
  n.lathe([[0.75, 0], [1.62, 0.16, 0.04], [1.55, 0.2], [0.8, 0.1]], [darker(C, 0.12), C], 0, 0, 0, { seg: 14, fade: 0 });
  k.lathe([[0.62, 0.1], [1.02, 0.75, 0.3, 2], [1.12, 1.42, 0.03], [1.02, 1.42], [1.0, 1.2]], C, 0, 0, 0, { seg: 14, fade: 0.14 }); n.lathe([[1.01, 1.22], [0, 1.22]], 0x6b3f26, 0, 0, 0, { seg: 14, fade: 0 });
  n.lathe([[1.075, 0.86], [1.112, 1.12]], CORAL, 0, 0, 0, { seg: 14, fade: 0 });
  n.tube([[-0.98, 1.2, 0.25], [-1.62, 1.22, 0.42, 0.3], [-1.5, 0.6, 0.38, 0.3], [-0.86, 0.55, 0.22]], 0.12, C, 0, 0, 0, { sides: 5, bendN: 1, caps: false });
  n.at(0.35, 1.05, -0.2, 0.5, () => { n.box(0.17, 2.0, 0.07, CHROME, 0, 0, 0, { r: 0.02, open: 'y' }); n.ball(0.34, 0.46, 0.1, CHROME, 0, 2.25, 0, { detail: 1 }); }, 1, -0.35, -0.62);
}
function front(k, n, g, sheet, lvl) {
  for (const s of [k, n, g]) s.push(0, 0, ZF, 0);
  // enamel skirt with checker and coral lines
  k.box(X1 - X0 + 0.02, 0.92, 0.1, [darker(MINT, 0.2), MINT], (X0 + X1) / 2, 0, 0.0, { r: 0.03, open: 'yz' }); n.box(X1 - X0 + 0.08, 0.1, 0.16, CORAL, (X0 + X1) / 2, 0.92, 0.02, { r: 0.03, open: 'z' }); n.box(X1 - X0 + 0.08, 0.12, 0.14, CORAL, (X0 + X1) / 2, 2.24, 0.0, { r: 0.03, open: 'z' });
  sheet.face('checker', 3.0, 0.27, n, -5.2, 0.24, 0.056);
  n.box(3.06, 1.16, 0.06, CHROME, -5.2, 1.05, 0.01, { r: 0, open: 'z' }); sheet.face('win', 2.94, 1.06, n, -5.2, 1.63, 0.046, { bright: 1.22 });
  // hatch: one long counter, lunch at the left, till at the right
  const a = HX - 0.95, b = TX + 0.62, m = (a + b) / 2, w = b - a;
  n.box(w, 1.16, 0.06, CHROME, m, 1.05, 0.01, { r: 0, open: 'z' }); sheet.face('hatch', w - 0.12, 1.06, n, m, 1.63, 0.046, { bright: 1.22 });
  k.box(w + 0.1, 0.09, 0.42, CREAM, m, 0.98, 0.2, { r: 0.035, open: 'z' }); n.box(w, 0.8, 0.2, [darker(CORAL, 0.25), CORAL], m, 0.1, 0.1, { r: 0, open: 'yz' }); for (let i = 0; i < 4; i++) n.box(0.06, 0.72, 0.04, CHROME, a + 0.45 + (i * (w - 0.9)) / 3, 0.14, 0.21, { r: 0, open: 'zyY' });
  n.box(0.4, 0.2, 0.26, INK, TX, 1.07, 0.2, { r: 0, open: 'yz' }); n.box(0.34, 0.2, 0.07, CHROME, TX, 1.26, 0.12, { r: 0, open: 'yz' }); n.box(0.26, 0.1, 0.02, 0x8fe0a0, TX, 1.31, 0.165, { r: 0, open: 'z' });
  awning(n, { x: m, y: 2.62, w: w + 0.2, out: 0.62, drop: 0.3, c1: CORAL, c2: CREAM, stripe: 0.86, skirt: 0.16, ribs: 0 });
  // door
  n.box(1.12, 2.2, 0.08, CHROME, 1.3, 0.02, 0.04, { r: 0, open: 'yz' }); sheet.face('door', 0.94, 2.06, n, 1.3, 1.07, 0.086, { bright: 1.15 }); n.box(0.06, 0.4, 0.06, CHROME, 0.95, 0.9, 0.12, { r: 0.015, open: 'z' }); n.box(1.4, 0.09, 0.4, CREAM, 1.3, 0, 0.2, { r: 0, open: 'yz' });
  for (const s of [-1, 1]) g.ball(0.11, 0.11, 0.11, [0xffc95a, 0xfff0bd], 1.3 + s * 0.68, 2.0, 0.14, { detail: 0, fade: 0 });
  for (const s of [k, n, g]) s.pop();
  // the name, bigger from level 3
  const w2 = lvl >= 3 ? 6.2 : 5.0, h2 = lvl >= 3 ? 1.4 : 1.14, x = -3.1; for (const s of [k, n, g]) s.push(x, 2.86, ZF + 0.02, 0, 1, -0.3);
  signBoard(k, g, { w: w2, h: h2, depth: 0.16, r: 0.3, rim: 0.1, c: PINK, rimC: CORAL, bulbs: lvl >= 3 ? 18 : 0, bulbR: 0.07 }); sheet.face('name', w2 - 0.24, h2 - 0.22, k, 0, h2 / 2, 0.094, { bright: 1.12 });
  for (const s of [k, n, g]) s.pop();
}

function building(group, lvl) {
  const sh = () => [ground({ h: 0.8, k: 0.22 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), sheet = faces(lvl), kx = (KIT.x0 + KIT.x1) / 2, kw = KIT.x1 - KIT.x0, kd = ZB - KIT.z0;
  loaf(k, X0, X1, ZF - 0.02, D, H, R, CHROME); for (const x of [-5.4, -2.6, 1.86]) hoop(n, x, ZF - 0.02, D, H, R, x === 1.86 ? CORAL : 0xb9c4ca);
  // kitchen behind it
  k.box(kw, KIT.h, kd + 0.1, [darker(MINT, 0.2), MINT], kx, 0, (ZB + KIT.z0) / 2, { r: 0.05, open: 'y' }); n.box(kw - 0.3, 0.03, kd - 0.26, lvl >= 5 ? 0xd2a06c : 0xcfc8ba, kx, KIT.h, (ZB + KIT.z0) / 2 - 0.06, { r: 0, open: 'y' });
  if (lvl < 5) { n.lathe([[0.3, 0], [0.3, 0.5], [0.46, 0.55], [0, 0.82]], TONE.steel, kx - 1.6, KIT.h + 0.02, -35.1, { seg: 8 }); n.box(1.3, 0.55, 0.9, 0xd8dcd8, kx + 1.1, KIT.h + 0.03, -35.0, { r: 0, open: 'y' }); n.cyl(0.33, 0.33, 0.02, 0x3a434d, kx + 1.1, KIT.h + 0.58, -35.0, { seg: 10, r: 0 }); }
  for (const s of [k, n]) s.push(CUP.x, CUP.y, CUP.z, 0.35); cup(k, n); for (const s of [k, n]) s.pop();
  front(k, n, g, sheet, lvl);
  // yard: garden, or the terrace
  if (lvl < 2) { for (const [x, c, a] of [[4.6, CORAL, 0.25]]) { n.at(x, 0, -34.6, a, () => { n.box(1.7, 0.08, 0.7, 0xc78d55, 0, 0.62, 0, { r: 0 }); for (const s of [-1, 1]) { n.box(1.7, 0.07, 0.3, 0xb97f48, 0, 0.36, s * 0.66, { r: 0 }); n.box(0.1, 0.6, 1.5, TONE.woodDark, s * 0.6, 0, 0, { r: 0, open: 'yY' }); } }); k.box(1.5, 0.1, 0.5, 0x33302c, x, 0.5, -34.6, { r: 0, ry: a }); } }
  else {
    railing(n, [[GATE + 0.05, ZF - 0.1], [YARD.x1 - 0.05, ZF - 0.1], [YARD.x1 - 0.05, lvl >= 4 ? -34.3 : YARD.z0 + 0.1]]);
    for (const x of [5.05]) { n.box(1.5, 0.36, 0.3, [darker(CORAL, 0.2), CORAL], x, 0, ZF - 0.34, { r: 0.04, open: 'y' }); for (let i = 0; i < 4; i++) n.ball(0.21, 0.17, 0.18, [0x3f8f5a, 0x8ccb74], x - 0.54 + i * 0.36, 0.42, ZF - 0.34, { detail: 0, ry: i }); }
  }
  if (lvl >= 3) {
    const x = -4.55, z = ZF - 2.25, y = H - 0.05; for (const s of [-1.3, 1.3]) k.box(0.14, 0.7, 0.14, TONE.steelDark, x + s, y - 0.3, z - 0.12, { r: 0, open: 'yY' });
    for (const s of [k, n, g]) s.push(x, y + 0.32, z, 0, 1, -0.24); signBoard(k, g, { w: 4.1, h: 1.54, depth: 0.18, r: 0.34, rim: 0.13, c: CORAL, rimC: TONE.mustard, bulbs: 10, bulbR: 0.085 }); sheet.face('diner', 3.76, 1.26, k, 0, 0.77, 0.104, { bright: 1.15 }); for (const s of [k, n, g]) s.pop();
    k.cyl(0.09, 0.11, 4.6, TONE.steelDark, -7.0, 0, -28.62, { seg: 6, r: 0 }); k.box(1.86, 1.06, 0.2, CORAL, -7.0 + 0.42, 4.0, -28.5, { r: 0.12, rx: -0.2 });
    n.at(-7.0 + 0.42, 4.0, -28.5, 0, () => n.extrude([[-0.5, -0.42], [0, -0.78], [0.5, -0.42], [0.5, 0.05], [-0.5, 0.05]], 0.14, TONE.mustard, 0, 0, -0.07, { bevel: 0.02, fade: 0 }), 1, -0.2);
  }
  if (lvl >= 4) {                                                  // second car, across the back of the terrace
    const a = -0.5, b = YARD.x1, zf = -34.42, d = 2.86, h = 3.5; loaf(k, a, b, zf, d, h, 1.15, MINT, 5); for (const x of [1.2, 2.9, 4.6]) hoop(n, x, zf, d, h, 1.15, CREAM);
    n.at(0, 0, zf, 0, () => { n.box(b - a + 0.04, 0.1, 0.1, CORAL, (a + b) / 2, 0.98, 0, { r: 0.02, open: 'z' }); n.box(3.5, 1.08, 0.07, CHROME, 3.7, 1.14, 0.02, { r: 0.02, open: 'z' }); sheet.face('shakes', 3.36, 0.96, n, 3.7, 1.68, 0.062, { bright: 1.2 }); });
    const x = 4.9, y = h - 0.03, z = zf - 1.35; n.lathe([[0.5, 0], [0.5, 0.08, 0.03], [0.16, 0.16], [0.16, 0.34], [0.42, 0.5, 0.1], [0.62, 1.5, 0.03], [0.55, 1.5]], [0xf08fa4, PINK], x, y, z, { seg: 12, fade: 0 });
    k.cyl(0.5, 0.38, 1.0, 0xf08fa4, x, y + 0.45, z, { seg: 8, r: 0 }); n.ball(0.6, 0.42, 0.6, CREAM, x, y + 1.55, z, { detail: 1, cut: -0.2 }); n.ball(0.16, 0.16, 0.16, CORAL, x, y + 2.02, z, { detail: 1 }); n.at(x + 0.25, y + 1.3, z - 0.1, 0, () => n.cyl(0.06, 0.06, 1.3, CORAL, 0, 0, 0, { seg: 6, r: 0 }), 1, 0, -0.35);
  }
  if (lvl >= 5) {                                                  // roof terrace and its stair
    const y = KIT.h + 0.03, z0 = KIT.z0 + 0.12, z1 = ZB - 0.18; railing(n, [[KIT.x1 - 0.1, z1], [KIT.x0 + 0.1, z1], [KIT.x0 + 0.1, z0], [KIT.x1 - 0.1, z0]], y);
    table(k, n, -1.75, y, -35.7, 0x57b5a4, 0.94); for (const q of ROOF) { const t = createDinerTable(q.c); t.position.set(q.x, y, q.z); group.add(t); }
    for (let i = 0; i < 8; i++) n.box(0.34, 0.1, 1.05, i % 2 ? 0xd2a06c : 0xc78d55, X1 - 0.12 - i * 0.345, 0.33 + i * 0.35, -33.45, { r: 0, open: 'x' }); for (const s of [-1, 1]) n.tube([[X1 + 0.05, 0.9, -33.45 + s * 0.52], [KIT.x1 + 0.1, 3.65, -33.45 + s * 0.52]], 0.035, CHROME, 0, 0, 0, { sides: 4, caps: false }); k.box(3.7, 0.12, 0.8, TONE.steelDark, 0.72, 1.35, -33.45, { r: 0, rz: -0.79 });
  }
  const f = floorSheet({ x0: PL.minX, x1: YARD.x1, z0: YARD.z0, z1: -25.12, y: 0.03, ppm: 76, parts: [[PL.minX, YARD.x0 + 0.5, ZF, -25.12], [YARD.x0, YARD.x1, YARD.z0, ZF]] }, (p) => floor(p, lvl)); group.add(f);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false });
  const tex = sheet.build(group);
  if (lvl >= 3) for (const s of ['on', 'off']) { const m = new THREE.Mesh(sheet._quad(s, 1.66, 0.87, 1), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(-6.58, 4.5 + 0.02, -28.5); m.rotation.x = -0.2; m.translateZ(0.108); m.name = 'neon-' + s; group.add(m); }
}
/** Two soft plumes over the cup. */
const STEAM = () => jets('diner|steam', (j) => { for (const [x, z, h, b] of [[-0.35, 0.1, 1.5, 0.35], [0.25, -0.2, 1.9, -0.3]]) for (const s of [0, 1]) j.fan([x, 0, z], [x + b - 0.32 * (1 - s), h, z - 0.32 * s], [x + b + 0.32 * (1 - s), h, z + 0.32 * s], 0xffffff, 0.62, 0, 0.3); });

export function createDiner(level = 1, { bare = false } = {}) {
  const lvl = Math.max(1, Math.min(5, Math.round(level) || 1)), group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('diner|' + lvl, (g) => building(g, lvl)));
  if (!bare) for (const q of tablesOf(lvl)) { const t = createDinerTable(q.c); t.position.set(q.x, 0, q.z); group.add(t); }
  group.userData.solids = dinerSolids(lvl);
  const steam = piece(STEAM(), jetMat, { order: 2 }); steam.position.set(CUP.x, CUP.y + 1.25, CUP.z); group.add(steam);
  const on = group.getObjectByName('neon-on'), off = group.getObjectByName('neon-off');
  let t = 0;
  group.group = group;
  group.update = (dt = 0.016) => { t += dt; steam.scale.set(1 + Math.sin(t * 1.3) * 0.12, 1 + Math.sin(t * 0.9) * 0.08, 1); steam.rotation.y = Math.sin(t * 0.5) * 0.4; if (on) { on.visible = Math.floor(t / 0.8) % 2 === 0; off.visible = !on.visible; } };
  group.update(0);
  group.userData.level = lvl; group.userData.u = group.update;
  return group;
}
