// The houses between the places (WORLD coordinates, TOWN.fillers): two corner blocks of three shops on Main Street, each shop with its trade as a giant thing on
// the roof (pretzel, apple crate, daisy, starfish, book, barber pole), and two pairs of family houses on the avenues with shingle roofs and front gardens.
// Nobody walks here (the blocks are solid). Two meshes a block: everything built, and one sheet of drawn faces.
import * as THREE from 'three';
import { TOWN } from '../../config.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { ringPts } from './outline.js';
import { ground, undersides, corner, under } from './shade.js';
import { plasterWall, plinth, coping } from './walls.js';
import { awning } from './openings.js';
import { tree } from './plants.js';
import { SignSheet, lettering } from './signs.js';
import { stamp } from './home-kit.js';

const R90 = Math.PI / 2, CREAM = 0xfbf3e2;
const find = (f) => TOWN.fillers.find(f), BLOCK = { nw: find((f) => f.maxX < 0 && f.maxZ < -24), ne: find((f) => f.minX > 0 && f.maxZ < -24), west: find((f) => f.maxX < 0 && f.minZ > -20), east: find((f) => f.minX > 0 && f.minZ > -20) };
const SHOPS = {
  nw: [{ name: 'Salt & Crumb', wall: 0xf0cf8e, roof: 0xd9b98c, trim: 0x8f5b3a, cloth: 0xe58bb5, h: 5.2, top: 'pretzel', goods: [0xc98a4a, 0xe3b06a, 0xb8743c] },
    { name: 'Seaside Grocer', wall: 0x8fb8a4, roof: 0x7fa792, trim: 0x2f6b53, cloth: 0x3d8a66, h: 5.9, top: 'apples', goods: [0xd8584a, 0xf0a93c, 0x7fb55a] },
    { name: 'Bay Blooms', wall: 0xe9b3a4, roof: 0xd99c8c, trim: 0xa8503f, cloth: TONE.coral, h: 5.4, top: 'daisy', goods: [0xe58bb5, 0xf0bf55, 0x9b8fd4] }],
  ne: [{ name: 'Tide Pool Cafe', wall: 0xa9d3d2, roof: 0x8fbfc0, trim: 0x23756f, cloth: TONE.teal, h: 5.4, top: 'star', goods: [0xf3ead6, 0xc98a4a, 0x8fd0c0] },
    { name: 'Pier Books', wall: 0xb9685a, roof: 0xa35a4e, trim: 0x2b4a60, cloth: 0x2b4a60, h: 6.0, top: 'book', goods: [0x4f8fc4, 0xd8584a, 0xd9a23a] },
    { name: 'Lucky Knot', wall: 0xe8dcc0, roof: 0xcfc3a6, trim: 0x3c6e9e, cloth: 0x3c6e9e, h: 5.2, top: 'pole', goods: [0x3c6e9e, 0xfbf3e2, 0xd8584a] }],
};

function windowCell(sheet, name, c, lit) {
  sheet.cell(name, 120, 140, (g, w, h) => { g.fillStyle = css(c); g.fillRect(0, 0, w, h); const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, lit ? '#ffeab8' : '#d3edf3'); f.addColorStop(1, lit ? '#e8b87a' : '#6aa7bb'); g.fillStyle = f; g.fillRect(11, 11, w - 22, h - 22); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(20, h - 11); g.lineTo(46, h - 11); g.lineTo(86, 11); g.lineTo(60, 11); g.fill(); g.fillStyle = css(c); g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h * 0.42, w, 9); });
}
// ---------------------------------------------------------------- the giant things on the roofs, standing on y = 0, about 3 m wide
const TOPS = {
  pretzel: (k) => k.at(0, 0.5, 0, 0, () => { const path = [[-0.75, 0.0], [-0.1, 0.85], [0.9, 1.75], [1.42, 1.1], [1.1, 0.25], [0.35, 0.05], [0, 0.42], [-0.35, 0.05], [-1.1, 0.25], [-1.42, 1.1], [-0.9, 1.75], [0.1, 0.85], [0.75, 0.0]]; k.tube(path.map(([x, y], i) => [x, y, (i === 1 ? 0.12 : i === 11 ? -0.12 : 0), 0.5]), 0.23, 0xc07a3a, 0, 0, 0, { sides: 6, bendN: 2 }); for (const [x, y] of [[1.35, 1.2], [1.0, 1.72], [-1.0, 1.72], [-1.35, 1.15], [0.55, 0.12], [-0.6, 0.12], [1.2, 0.5], [-1.2, 0.55]]) k.box(0.1, 0.1, 0.08, 0xfffaf0, x, y - 0.05, 0.21, { r: 0, rz: x, open: 'z' }); }, 1, -0.75),
  apples: (k) => { const w = 2.7, d = 1.7; for (const s of [-1, 1]) { k.box(w, 0.8, 0.12, [0xb97f48, 0xd9a468], 0, 0, s * d / 2, { r: 0, open: 'y' }); k.box(0.12, 0.76, d - 0.13, [0xa8713d, 0xcf985c], s * w / 2, 0, 0, { r: 0, open: 'y' }); } k.box(w - 0.1, 0.5, d - 0.1, 0x6b4a35, 0, 0, 0, { r: 0, open: 'y' }); for (const [x, z, r, c] of [[-0.75, 0.05, 0.62, 0xd8483c], [0.55, 0.15, 0.6, 0x86b84a], [0.0, -0.45, 0.55, 0xe5604a], [1.05, -0.5, 0.42, 0xf0a93c]]) { k.ball(r, r * 0.92, r, [darker(c, 0.2), lighter(c, 0.08)], x, 0.62 + r * 0.4, z, { detail: 1, cut: -0.55 }); k.box(0.07, 0.2, 0.07, 0x5a3d28, x, 0.62 + r * 1.28, z, { r: 0, open: 'y' }); } },
  daisy: (k) => { k.lathe([[0.55, 0], [0.8, 0.85], [0.92, 0.88], [0.92, 1.05], [0.75, 1.05]], [0xa8503f, 0xd8705a], 0, 0, 0, { seg: 10, fade: 0 }); k.cyl(0.78, 0.78, 0.02, TONE.soil, 0, 0.95, 0, { seg: 10, r: 0 }); k.tube([[0, 0.9, 0], [0.1, 1.5, 0.05], [0, 2.0, 0.2]], 0.09, 0x4f9f58, 0, 0, 0, { sides: 5, bend: 0.3, bendN: 1, caps: false }); for (const s of [-1, 1]) k.ball(0.5, 0.1, 0.24, 0x5fae62, s * 0.48, 1.3, 0.1, { detail: 0, rz: s * 0.5 }); k.at(0, 2.1, 0.25, 0, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.at(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, -a, () => k.ball(0.5, 0.09, 0.23, 0xfffaf0, 0, 0, 0, { detail: 0, fade: 0 })); } k.ball(0.38, 0.2, 0.38, [0xd9962c, 0xf6c453], 0, 0.06, 0, { detail: 1 }); }, 1, 0.5); },
  star: (k) => k.at(0, 0.85, 0, 0, () => { k.extrude(ringPts(5, 1.6, { inner: 0.72, turn: R90, round: 0.34 }), 0.42, [0xe2735a, 0xf39a74], 0, 0, 0, { flat: true, bevel: 0.2, n: 2, fade: 0 }); for (let i = 0; i < 5; i++) for (const q of [0.55, 0.95]) { const a = R90 + (i / 5) * Math.PI * 2; k.ball(0.1, 0.06, 0.1, 0xffe2c0, Math.cos(a) * q, 0.42, -Math.sin(a) * q, { detail: 0, fade: 0 }); } }, 1, 0.55),
  book: (k) => k.at(0, 0.55, 0, 0, () => { for (const s of [-1, 1]) k.at(0, 0, 0, 0, () => { k.box(1.62, 0.1, 2.1, 0x2f6fa5, s * 0.84, -0.14, 0, { r: 0.03 }); k.box(1.46, 0.2, 1.9, [0xe4d8bc, 0xfffaf0], s * 0.76, -0.04, 0, { r: 0.05 }); for (let i = 0; i < 5; i++) k.box(1.0 - (i === 4 ? 0.4 : 0), 0.012, 0.09, 0x7d8a92, s * 0.78 - (i === 4 ? 0.2 : 0), 0.162, -0.62 + i * 0.3, { r: 0, open: 'y' }); }, 1, 0, s * 0.2); k.box(0.14, 0.02, 2.5, 0xd8584a, 0.1, 0.17, 0.2, { r: 0, open: 'y' }); }, 1, 0.6),
  pole: (k) => { k.lathe([[0.62, 0], [0.62, 0.3, 0.05], [0.42, 0.42]], TONE.steel, 0, 0, 0, { seg: 12, fade: 0 }); for (let i = 0; i < 8; i++) k.lathe([[0.42, 0], [0.42, 0.27]], [0xd8483c, CREAM, 0x3f6fa8, CREAM][i % 4], 0, 0.42 + i * 0.27, 0, { seg: 12, fade: 0 }); k.lathe([[0.42, 0], [0.62, 0.06], [0.62, 0.3, 0.05], [0.3, 0.4]], TONE.steel, 0, 2.58, 0, { seg: 12, fade: 0 }); k.ball(0.36, 0.36, 0.36, 0xfff3cd, 0, 3.2, 0, { detail: 1, fade: 0 }); },
};

function shops(group, id) {
  const f = BLOCK[id], list = SHOPS[id], z1 = f.maxZ - 2.2, z0 = f.minZ + 1.6, W = f.maxX - f.minX, k = new Sculpt({ shades: [ground({ h: 0.9, k: 0.24 }), undersides()] }), sheet = new SignSheet(1024, 640);
  windowCell(sheet, 'win', CREAM, false); windowCell(sheet, 'lit', CREAM, true);
  let x0 = f.minX;
  list.forEach((s, i) => {
    const w = [0.32, 0.36, 0.32][i] * W, x1 = x0 + w - 0.08, cx = (x0 + x1) / 2, h = s.h, a = x0 + 0.45, b = x1 - 0.45;
    sheet.cell('name' + i, 330, 62, (g, q, r) => { g.fillStyle = css(s.trim); g.fillRect(0, 0, q, r); lettering(g, s.name, q / 2, r / 2 + 3, { size: 44, maxW: q - 24, fill: CREAM, block: null, shine: false }); });
    // shop front: goods in the window, door in the middle
    sheet.cell('front' + i, 330, 170, (g, q, r) => {
      const l = g.createLinearGradient(0, 0, 0, r); l.addColorStop(0, '#fff0c6'); l.addColorStop(1, '#e9b777'); g.fillStyle = l; g.fillRect(0, 0, q, r);
      for (const [u, v] of [[10, 116], [214, 320]]) for (let j = 0; j < 2; j++) { const y = 74 + j * 56; for (let m = 0; m < 4; m++) { const c = s.goods[(m + j) % 3], X = u + 6 + m * 25; g.fillStyle = css(c); if (m % 2) { g.beginPath(); g.arc(X + 10, y - 11, 11, 0, 7); g.fill(); } else g.fillRect(X, y - 24, 20, 24); } g.fillStyle = css(0xa9743f); g.fillRect(u, y, v - u, 7); }
      g.fillStyle = css(s.trim); for (const u of [0, 116, 204, q - 10]) g.fillRect(u, 0, 10, r); g.fillRect(0, 0, q, 9); g.fillRect(0, r - 20, q, 20); g.fillStyle = css(lighter(s.trim, 0.12)); g.fillRect(126, 16, 78, r - 16); g.fillStyle = '#d8eff4'; g.fillRect(137, 28, 56, 66); g.fillStyle = css(TONE.mustard); g.fillRect(188, 104, 7, 26);
    });
    k.box(x1 - x0, h, z1 - z0, [darker(s.wall, 0.06), s.wall], cx, 0, (z0 + z1) / 2, { r: 0, open: 'yYzZ' + (i ? 'x' : '') + (i < 2 ? 'X' : '') });
    k.at(0, 0, z1, 0, () => k.shaded(under({ y: h, h: 0.7, k: 0.18 }), () => { plasterWall(k, { x0, x1, y1: h, c: s.wall, step: 1.7, ys: [0, 0.9, h - 0.6, h] }); plinth(k, [[x0, 0], [x1, 0]], s.trim, { h: 0.4, out: 0.07 }); for (const x of [x0 + 0.16, x1 - 0.16]) k.box(0.28, h, 0.1, lighter(s.wall, 0.3), x, 0, 0.04, { r: 0, open: 'yYz' }); }));
    k.at(0, 0, z1, 0, () => {
      sheet.face('front' + i, b - a, 2.05, k, cx, 1.12, 0.09, { bright: 1.18 }); awning(k, { x: cx, y: 2.72, w: b - a + 0.16, out: 0.95, drop: 0.45, c1: s.cloth, c2: CREAM, stripe: 0.66, skirt: 0.18, ribs: 0 });
      k.box(b - a, 0.62, 0.1, s.trim, cx, 2.78, 0.05, { r: 0, open: 'z' }); sheet.face('name' + i, Math.min(b - a - 0.2, 3.1), 0.58, k, cx, 3.09, 0.106, { bright: 1.15 });
      for (let j = 0; j < 3; j++) { const x = x0 + ((j + 0.5) * (x1 - x0)) / 3; sheet.face((i + j) % 3 ? 'win' : 'lit', 0.94, 1.1, k, x, 4.25, 0.03, { bright: 1.12 }); k.box(1.1, 0.1, 0.2, lighter(s.wall, 0.35), x, 3.6, 0.1, { r: 0, open: 'z' }); if (i !== 1) { k.box(0.9, 0.2, 0.2, s.trim, x, 3.7, 0.12, { r: 0, open: 'yz' }); for (const q of [-0.26, 0, 0.26]) k.ball(0.15, 0.13, 0.13, q ? 0x5fae62 : s.goods[0], x + q, 3.94, 0.13, { detail: 0, fade: 0, ry: q * 9 }); } }
    });
    // roof with a coloured deck, its giant thing near the street
    k.shaded([corner({ axis: 'z', at: z1, r: 1, k: 0.28 }), corner({ axis: 'x', at: x0, r: 1, k: 0.22 }), corner({ axis: 'x', at: x1, r: 1, k: 0.22 })], () => k.sheet(x1 - x0, z1 - z0, s.roof, cx, h + 0.02, (z0 + z1) / 2, { nx: 4, nz: 5 }));
    coping(k, [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], lighter(s.wall, 0.4), { y: h, t: 0.26, h: 0.26, over: 0.1, r: 0.06, closed: true });
    k.at(cx, h + 0.03, z1 - 2.2, i === 1 ? 0 : (i ? -0.15 : 0.15), () => TOPS[s.top](k)); k.box(1.0, 0.5, 0.8, 0xd8dcd8, cx + (i - 1) * 0.8, h + 0.03, z0 + 1.6, { r: 0.05, open: 'y' }); k.cyl(0.26, 0.26, 0.02, 0x3a434d, cx + (i - 1) * 0.8, h + 0.53, z0 + 1.6, { seg: 10, r: 0 });
    // in front of the door: boxes with goods
    for (const q of [-1, 1]) { k.box(0.85, 0.42, 0.5, i === 1 ? 0xb97f48 : s.trim, cx + q * 1.45, 0, z1 + 0.55, { r: 0.03, open: 'y' }); for (const m of [-0.24, 0.02, 0.26]) k.ball(0.17, 0.15, 0.17, s.goods[(m > 0.1 ? 2 : m < 0 ? 0 : 1)], cx + q * 1.45 + m, 0.46, z1 + 0.55, { detail: 0, fade: 0, ry: m * 5 }); }
    x0 += w;
  });
  k.build(group); sheet.build(group);
}

// ---------------------------------------------------------------- family houses
/** Two house fronts on z = 0 looking to +z (the avenue), x along it; g0 = depth of the front garden. */
function house(k, sheet, { x0, x1, d, h, wall, roof, door, end }) {
  const w = x1 - x0, cx = (x0 + x1) / 2, rise = 2.0, over = 0.35, trim = CREAM;
  k.at(0, 0, 0, 0, () => k.shaded(under({ y: h, h: 0.7, k: 0.22 }), () => { plasterWall(k, { x0, x1, y1: h, c: wall, step: 1.9, ys: [0, 0.9, h - 0.6, h] }); plinth(k, [[x0, 0], [x1, 0]], darker(wall, 0.35), { h: 0.35, out: 0.06 }); }));
  for (const s of [-1, 1]) k.at(s < 0 ? x0 : x1, 0, 0, s * R90, () => { const a = s < 0 ? -d : 0, b = s < 0 ? 0 : d; plasterWall(k, { x0: a, x1: b, y1: h, c: wall, step: 2.4, ys: [0, 0.9, h] }); k.extrude([[a, h], [b, h], [(a + b) / 2, h + rise]], 0.02, wall, 0, 0, -0.02, { bevel: 0, fade: 0 }); if (s !== end) return; plinth(k, [[a, 0], [b, 0]], darker(wall, 0.35), { h: 0.35, out: 0.06 }); for (const [u, y] of [[0.26, 1.7], [0.74, 1.7], [0.26, 4.1], [0.74, 4.1]]) { const x = a + (b - a) * u; k.box(1.24, 1.42, 0.06, trim, x, y - 0.71, 0.03, { r: 0, open: 'z' }); sheet.face(u > 0.5 === y > 3 ? 'lit' : 'win', 1.1, 1.28, k, x, y, 0.068, { bright: 1.12 }); k.box(1.4, 0.1, 0.2, trim, x, y - 0.8, 0.1, { r: 0, open: 'z' }); for (const q of [-1, 1]) k.box(0.36, 1.36, 0.05, door, x + q * 0.84, y - 0.68, 0.03, { r: 0, open: 'z' }); } k.box(1.0, 0.94, 0.06, trim, (a + b) / 2, h + 0.3, 0.03, { r: 0, open: 'z' }); sheet.face('win', 0.86, 0.8, k, (a + b) / 2, h + 0.77, 0.068, { bright: 1.1 }); });
  // front: door with a little roof, windows
  k.box(1.14, 2.14, 0.08, trim, cx, 0, 0.04, { r: 0, open: 'yz' }); k.box(0.92, 1.98, 0.05, door, cx, 0.02, 0.09, { r: 0, open: 'yz' }); k.box(0.56, 0.6, 0.02, 0xcdebf2, cx, 1.2, 0.12, { r: 0, open: 'z' }); k.box(1.7, 0.12, 0.8, roof, cx, 2.36, 0.36, { r: 0.03, rx: 0.2 }); k.box(1.4, 0.14, 0.6, TONE.concrete, cx, 0, 0.3, { r: 0, open: 'yz' });
  for (const [x, y] of [[x0 + 1.05, 1.65], [x1 - 1.05, 1.65], [x0 + 1.05, 4.1], [cx, 4.1], [x1 - 1.05, 4.1]]) { sheet.face(x === cx ? 'lit' : 'win', 1.0, 1.18, k, x, y, 0.03, { bright: 1.12 }); k.box(1.24, 0.1, 0.18, trim, x, y - 0.72, 0.09, { r: 0, open: 'z' }); }
  // shingles: broad rows, each lapping over the next; ridge along the avenue
  const run = d / 2 + over, fall = (rise * over) / (d / 2), len = Math.hypot(run, rise + fall), a = Math.atan2(rise + fall, run), rows = 7, q = len / rows;
  for (const back of [0, Math.PI]) k.at(cx, h + rise + 0.05, -d / 2, back, () => k.at(0, 0, 0, 0, () => { for (let i = 0; i < rows; i++) k.box(w + over * 2 - (i % 2) * 0.03 - (back ? 0.014 : 0), 0.09, q + 0.05, mix(roof, i % 2 ? darker(roof, 0.4) : lighter(roof, 0.3), 0.32), 0, -i * 0.004, (i + 0.5) * q, { r: 0, rx: -0.03, open: 'yz' }); }, 1, a));
  k.box(w + over * 2 + 0.14, 0.16, 0.34, lighter(roof, 0.2), cx, h + rise + 0.03, -d / 2, { r: 0.05, open: 'y' });
  k.box(0.62, 1.5, 0.62, [darker(TONE.brick, 0.2), TONE.brick], x0 + 1.1, h + rise - 1.0, -d / 2 - 1.1, { r: 0.03, open: 'y' }); k.box(0.76, 0.14, 0.76, CREAM, x0 + 1.1, h + rise + 0.48, -d / 2 - 1.1, { r: 0.03 });
  // dormer on the street side
  k.at(cx + 0.7, h + 0.72, -d / 2 + run * 0.62, 0, () => { k.box(1.3, 0.95, 1.4, wall, 0, 0, -0.5, { r: 0, open: 'yz' }); sheet.face('lit', 0.8, 0.78, k, 0, 0.5, 0.212, { bright: 1.12 }); for (const s of [-1, 1]) k.box(0.92, 0.09, 1.8 - (s > 0 ? 0.03 : 0), roof, s * 0.38, 1.05, -0.45, { r: 0, rz: -s * 0.55 }); });
}
function homes(group, id) {
  const f = BLOCK[id], side = id === 'west' ? 1 : -1, k = new Sculpt({ shades: [ground({ h: 0.9, k: 0.24 }), undersides()] }), sheet = new SignSheet(256, 160), fx = side > 0 ? f.maxX - 2.5 : f.minX + 2.5, d = 7.0, G = 2.4;
  windowCell(sheet, 'win', CREAM, false); windowCell(sheet, 'lit', CREAM, true);
  // frame: origin on the front line at the end near the big places (south), +z to the avenue, x along it
  const X = (z) => -side * (z - f.maxZ), P = side > 0 ? [[0xf0cb78, 0x3f7f9c, 0x2f7d78], [0xa9c4dc, 0xb0523f, TONE.coral]] : [[0xe9a892, 0x4d6b8c, 0x2b4a60], [0xd6dfbe, 0xb0523f, 0x2f7d78]];
  k.at(fx, 0, f.maxZ, side * R90, () => {
    const at = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    const near = at(-12.8, f.maxZ - 0.6), far = at(f.minZ + 0.5, -13.0), south = side > 0 ? -1 : 1;
    house(k, sheet, { x0: near[0], x1: near[1], d, h: 5.8, wall: P[1][0], roof: P[1][1], door: P[1][2], end: south }); house(k, sheet, { x0: far[0], x1: far[1], d, h: 5.0, wall: P[0][0], roof: P[0][1], door: P[0][2], end: 0 });
    // front gardens: lawn, path, hedge with a gate, round bushes
    const [a, b] = at(f.minZ + 0.15, f.maxZ - 0.15); k.shaded(corner({ axis: 'x', at: fx, r: 1.0, k: 0.26 }), () => k.sheet(b - a, G, 0x86c07c, (a + b) / 2, 0.03, G / 2, { nx: 8, nz: 3 }));
    for (const [p, q] of [near, far]) {
      const c = (p + q) / 2; k.sheet(1.0, G, 0xe2d5bc, c, 0.045, G / 2);
      for (const [u, v] of [[p + 0.05, c - 0.7], [c + 0.7, q - 0.05]]) { k.box(v - u, 0.62, 0.42, [0x3a7d4e, 0x7fbf6a], (u + v) / 2, 0, G - 0.26, { r: 0.12, n: 2, open: 'y', fade: 0 }); const m = (u + v) / 2; k.ball(0.42, 0.38, 0.42, [0x3a8659, 0x8ccb74], m, 0.3, 0.55, { detail: 1, cut: -0.6 }); for (const e of [-0.2, 0.05, 0.24]) k.ball(0.09, 0.08, 0.09, e > 0 ? TONE.coral : 0xfff6e6, m + e, 0.62 - Math.abs(e) * 0.4, 0.68, { detail: 0, fade: 0 }); }
      for (const s of [-1, 1]) k.box(0.16, 0.85, 0.16, CREAM, c + s * 0.6, 0, G - 0.26, { r: 0.03, open: 'y' }); k.box(0.08, 0.7, 0.08, TONE.steelDark, c + 0.98, 0, G - 0.62, { r: 0, open: 'y' }); k.box(0.24, 0.26, 0.42, 0x4f8fc4, c + 0.98, 0.7, G - 0.62, { r: 0.07 });
    }
  });
  // hedge towards the big place, a tree at the corner
  k.box(6.6, 0.7, 0.4, [0x3a7d4e, 0x7fbf6a], fx - side * 3.6, 0, f.maxZ - 0.3, { r: 0.12, n: 2, open: 'y', fade: 0 }); tree(k, fx + side * 1.5, f.maxZ - 0.95, { s: 0.8, seed: side > 0 ? 5 : 9 });
  k.build(group); sheet.build(group);
}
/** One block: 'nw' 'ne' (shops), 'west' 'east' (family houses). */
export function createFiller(id) {
  const group = new THREE.Group();
  group.add(stamp('filler|' + id, (g) => (id.length === 2 ? shops : homes)(g, id)));
  return group;
}
export const FILLERS = Object.keys(BLOCK).filter((id) => BLOCK[id]);
