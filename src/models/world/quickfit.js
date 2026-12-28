// Quick-Fit Express (WORLD coordinates, PROPERTIES.quickfit), five levels. From above: a tyre as tall as a van, with wings, stands on the workshop's roof.
//   1 workshop with pay window and one bay in front of its open tool room   2 second bay   3 tyre tower, waiting bench   4 glass roof over the bays
//   5 upper floor for the crew with a roof balcony, the winged tyre on top of it
// Bay 0 is where visitors stop (VISITS.quickfit.path[2]); they come in from the south heading north and leave past (58.6, 6): no post may stand between the
// bays. The way behind the second bay to the golden wrench (58.6, -5.6) stays open. The lifts lie flat on the floor: a car stands LIFT_DECK + liftHeight(i) high.
// The game has no solids for this place yet: quickfitSolids(level) lists what one would bump into.
// Pit stop: setBusy(i, on, { rise, car, gun }) lifts lower and frees the wheels (four pads lift the car off the plates by its sills), setGun(i, wheel) = sparks at one
// wheel; board = where the stopwatch hangs; TYRES = the new tyres (rack at levels 1 and 2, tower from 3), at the same place on every level.
import * as THREE from 'three';
import { PROPERTIES, BUSINESS, VISITS } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts } from './outline.js';
import { ground, undersides, corner } from './shade.js';
import { plasterWall, plinth, coping } from './walls.js';
import { awning } from './openings.js';
import { tyre, toolChest } from './stuff.js';
import { SignSheet, lettering, drawTyre, FONT } from './signs.js';
import { stamp, part, piece, Jets, jetMat, glassRoof, LAMP } from './home-kit.js';

const PL = PROPERTIES.quickfit.plot, STOP = VISITS.quickfit.path[VISITS.quickfit.stop], TX = BUSINESS.quickfit.till.x, R90 = Math.PI / 2;
const X0 = 51.4, X1 = 57.4, ZB = PL.minZ + 0.2, ZF = -0.4, H = 3.1, CX = (X0 + X1) / 2, ROOM = { x0: 54.7, x1: 57.15, d: 1.9, h: 2.5 }, UP = { x0: 51.6, x1: 57.2, zB: ZB + 0.15, zF: -3.0, h: 2.25 };
const NAVY = 0x2b4a60, INK = 0x1f3444, CORAL = 0xe2604f, CREAM = 0xf6eedd, YELLOW = 0xf0b63c;
export const LIFT_DECK = 0.08;
export const TYRES = { x: 52.1, z: 4.9 };
const RISE = 0.9, FREE = 0.1;                                 // FREE: how far the pads lift the wheels off the plates
const baysOf = (lvl) => (lvl >= 2 ? [{ x: STOP.x, z: STOP.z }, { x: STOP.x + 3.2, z: STOP.z }] : [{ x: STOP.x, z: STOP.z }]);
export function quickfitSolids(level = 1) {
  const b = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ }), out = [b(X0, X1, ZB, ZF)];
  if (level >= 2) out.push(b(57.75, 59.05, ZF, ZF + 0.6)); out.push(level >= 3 ? b(51.45, 52.75, 4.3, 5.5) : b(51.3, 52.9, 4.6, 5.25)); if (level >= 4) out.push(b(54.35, 54.65, 5.45, 5.75), b(60.6, 60.9, 5.45, 5.75));
  return out;
}

// ---------------------------------------------------------------- drawn faces
function faces(lvl) {
  const sheet = new SignSheet(1024, 900), box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = typeof c === 'number' ? css(c) : c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const warm = (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff0c4'); f.addColorStop(1, '#ecbb7c'); g.fillStyle = f; g.fillRect(0, 0, w, h); };
  const man = (g, x, y, c, cap) => { box(g, x - 28, y + 18, 56, 90, c, 20); g.fillStyle = '#c08a63'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); box(g, x - 23, y - 26, 46, 15, cap, 7); };
  sheet.cell('name', 920, 180, (g, w, h) => {
    box(g, 0, 0, w, h, NAVY); g.fillStyle = css(CORAL); for (let i = 0; i < 3; i++) { const x = 34 + i * 34; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 20, 30); g.lineTo(x + 48, h / 2); g.lineTo(x + 20, h - 30); g.lineTo(x, h - 30); g.lineTo(x + 28, h / 2); g.fill(); }
    lettering(g, 'QUICK-FIT EXPRESS', w / 2 + 62, 74, { size: 92, maxW: 700, fill: CREAM, block: CORAL, depth: 6, shine: false }); lettering(g, 'TYRES - OIL - BRAKES - FAST', w / 2 + 62, 146, { size: 38, maxW: 640, fill: TONE.mustard, block: null, shine: false });
  });
  // stall: grey epoxy, yellow lines, arrow, hazard edge at the south
  sheet.cell('stall', 260, 500, (g, w, h) => {
    box(g, 0, 0, w, h, '#a9b1b5', 10); box(g, 8, 8, w - 16, h - 16, '#b8bfc2', 8); const o = g.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h * 0.55, 170); o.addColorStop(0, 'rgba(40,48,56,0.3)'); o.addColorStop(1, 'rgba(40,48,56,0)'); g.fillStyle = o; g.fillRect(0, 0, w, h);
    g.strokeStyle = css(YELLOW); g.lineWidth = 9; g.beginPath(); g.moveTo(20, 10); g.lineTo(20, h - 44); g.moveTo(w - 20, 10); g.lineTo(w - 20, h - 44); g.stroke();
    g.save(); g.beginPath(); g.rect(10, h - 34, w - 20, 24); g.clip(); box(g, 0, h - 34, w, 24, YELLOW); g.fillStyle = css(0x2b3640); for (let i = 0; i < 8; i++) { const x = i * 40 - 10; g.beginPath(); g.moveTo(x, h - 10); g.lineTo(x + 20, h - 10); g.lineTo(x + 44, h - 34); g.lineTo(x + 24, h - 34); g.fill(); } g.restore();
    g.fillStyle = 'rgba(255,250,240,0.9)'; g.beginPath(); g.moveTo(w / 2, h - 96); g.lineTo(w / 2 + 34, h - 62); g.lineTo(w / 2 + 12, h - 62); g.lineTo(w / 2 + 12, h - 44); g.lineTo(w / 2 - 12, h - 44); g.lineTo(w / 2 - 12, h - 62); g.lineTo(w / 2 - 34, h - 62); g.fill();
  });
  sheet.cell('pay', 270, 180, (g, w, h) => { warm(g, w, h); box(g, 14, 16, 78, 92, NAVY, 5); g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [y, l] of [[34, 52], [52, 40], [70, 56], [88, 34]]) g.fillRect(26, y, l, 6); man(g, 152, 82, CORAL, css(YELLOW)); box(g, 0, 138, w, 42, 0xb9793f); box(g, 206, 100, 44, 38, INK, 5); box(g, 212, 106, 32, 16, '#8fe0a0', 2); });
  sheet.cell('door', 104, 220, (g, w, h) => { box(g, 0, 0, w, h, NAVY); box(g, 14, 16, w - 28, 92, '#ffe9b4', 6); box(g, 14, 124, w - 28, 80, lighter(NAVY, 0.16), 6); box(g, w - 26, 106, 8, 40, YELLOW, 3); });
  // back of the tool room: pegboard and tyres
  sheet.cell('tools', 330, 300, (g, w, h) => {
    box(g, 0, 0, w, h, 0x4d6c80); box(g, 14, 60, w - 28, 108, 0xe6d3a8, 6); const C = [CORAL, TONE.steel, YELLOW, INK, 0x4f8fc4]; g.lineCap = 'round'; g.lineWidth = 11;
    for (let i = 0; i < 9; i++) { const x = 36 + i * 32, l = 40 + ((i * 17) % 34); g.strokeStyle = css(C[i % 5]); g.beginPath(); g.moveTo(x, 78); g.lineTo(x, 78 + l); g.stroke(); if (i % 2) { g.beginPath(); g.moveTo(x - 9, 80); g.lineTo(x + 9, 80); g.stroke(); } }
    for (let i = 0; i < 5; i++) drawTyre(g, 40 + i * 63, 236, 30, { rim: i % 2 ? 0xc3ccd3 : TONE.mustard });
  });
  sheet.cell('hub', 200, 200, (g, w) => { const c = w / 2; g.fillStyle = css(YELLOW); g.beginPath(); g.arc(c, c, 98, 0, 7); g.fill(); g.fillStyle = css(NAVY); g.beginPath(); g.arc(c, c, 82, 0, 7); g.fill(); g.fillStyle = css(YELLOW); g.beginPath(); g.moveTo(118, 26); g.lineTo(54, 112); g.lineTo(94, 112); g.lineTo(78, 176); g.lineTo(148, 84); g.lineTo(106, 84); g.fill(); });
  if (lvl >= 5) sheet.cell('crew', 600, 130, (g, w, h) => { warm(g, w, h); [[90, CORAL], [210, 0x4f8fc4], [400, 0x5aa88c], [510, CORAL]].forEach(([x, c], i) => { box(g, x - 24, 74, 48, 60, c, 16); g.fillStyle = ['#c08a63', '#8a5a3c', '#e0b08a', '#6b4a3a'][i]; g.beginPath(); g.arc(x, 56, 18, 0, 7); g.fill(); }); box(g, 270, 40, 76, 90, 0xd5dde2, 6); box(g, 282, 52, 52, 24, CORAL, 3); g.fillStyle = css(NAVY); for (const x of [0, 146, 296, 446, 592]) g.fillRect(x, 0, 8, h); });
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(22,34,46,0.5)'); f.addColorStop(0.4, 'rgba(22,34,46,0.18)'); f.addColorStop(1, 'rgba(22,34,46,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  return sheet;
}

// ---------------------------------------------------------------- parts
/** The winged tyre: 3 m tall, 7 m from tip to tip. Origin = the middle of its foot, looking to +z. */
function wingedTyre(k, n, sheet) {
  k.box(1.7, 0.3, 0.9, INK, 0, 0, 0, { r: 0.05, open: 'y' });
  n.at(0, 1.62, 0, 0, () => n.lathe([[0.8, -0.36], [1.45, -0.42], [1.5, 0.3], [1.36, 0.42], [0.86, 0.36], [0.82, 0.2]], TONE.rubberSoft, 0, 0, 0, { seg: 20, fade: 0, colors: (y, q) => (q > 1.44 ? 0x2b3037 : q < 0.84 ? 0x1b1f25 : 0x4b535f) }), 1, R90);
  k.at(0, 1.62, -0.3, 0, () => k.cyl(1.34, 1.34, 0.56, 0x2b3037, 0, 0, 0, { seg: 12, r: 0 }), 1, R90);
  sheet.face('hub', 1.66, 1.66, n, 0, 1.62, 0.3, { bright: 1.15 });
  for (let i = 0; i < 8; i++) n.at(0, 1.62, 0.41, 0, () => n.box(0.16, 0.12, 0.02, 0xfbf2e0, 0, 1.06, 0, { r: 0, open: 'z' }), 1, 0, (i / 8) * Math.PI * 2 + 0.2);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const L = 2.3 - i * 0.5, y = 2.1 - i * 0.56, up = 0.9 - i * 0.2, o = [[1.0, y - 0.36], [1.1 + L * 0.72, y + up - 0.72, 0.3], [1.25 + L, y + up, 0.08], [1.0, y + 0.3]], p = s > 0 ? o : o.map(([a, b, r]) => [-a, b, r]).reverse();
    n.extrude(p, 0.18, [CORAL, CREAM, CORAL][i], 0, 0, -0.1 + i * 0.07, { bevel: 0.03, fade: 0.16 });
  }
  for (const s of [-1, 1]) k.box(1.7, 0.7, 0.1, CREAM, s * 2.0, 1.75, -0.02, { r: 0, rz: s * 0.3, open: '' });
}
function workshop(k, n, g, sheet, lvl) {
  const zi = ZF - ROOM.d, W = X1 - X0;
  k.box(W - 0.04, H, zi - ZB, CREAM, CX, 0, (zi + ZB) / 2, { r: 0, open: 'y' }); k.box(ROOM.x0 - X0 - 0.02, H, ROOM.d - 0.02, CREAM, (X0 + ROOM.x0) / 2, 0, (zi + ZF) / 2, { r: 0, open: 'y' }); k.box(X1 - ROOM.x1 - 0.02, H, ROOM.d - 0.02, CREAM, (X1 + ROOM.x1) / 2, 0, (zi + ZF) / 2, { r: 0, open: 'y' }); k.box(ROOM.x1 - ROOM.x0, H - ROOM.h, ROOM.d - 0.02, CREAM, (ROOM.x0 + ROOM.x1) / 2, ROOM.h, (zi + ZF) / 2, { r: 0 });
  n.at(0, 0, ZF, 0, () => { plasterWall(n, { x0: X0, x1: ROOM.x0, y1: H, c: CREAM, step: 2, ys: [0, 0.8, H] }); plasterWall(n, { x0: ROOM.x0, x1: X1, y0: ROOM.h, y1: H, c: CREAM, step: 3, ys: [ROOM.h, H] }); plinth(n, [[X0, 0], [ROOM.x0, 0]], NAVY, { h: 0.5, out: 0.06 }); });
  for (const [x, r, a, b] of [[X0, -R90, ZB, ZF], [X1, R90, -ZF, -ZB]]) n.at(x, 0, 0, r, () => { plasterWall(n, { x0: a, x1: b, y1: H, c: CREAM, step: 4, ys: [0, 0.8, H] }); plinth(n, [[a, 0], [b, 0]], NAVY, { h: 0.5, out: 0.06 }); });
  n.shaded([corner({ axis: 'z', at: ZF, r: 0.9, k: 0.25 }), corner({ axis: 'x', at: X0, r: 0.9, k: 0.2 }), corner({ axis: 'x', at: X1, r: 0.9, k: 0.2 })], () => n.sheet(W, ZF - ZB, 0xb7c2c6, CX, H + 0.02, (ZF + ZB) / 2, { nx: 5, nz: 5 }));
  coping(k, [[X0, ZB], [X0, ZF], [X1, ZF], [X1, ZB]], CORAL, { y: H, t: 0.28, h: 0.24, over: 0.12, r: 0.07, closed: true });
  // office: door, pay window with its counter at the till
  n.push(0, 0, ZF, 0); k.push(0, 0, ZF, 0); const wx = TX + 0.42;
  n.box(0.94, 2.1, 0.07, CORAL, 51.98, 0.02, 0.035, { r: 0, open: 'yz' }); sheet.face('door', 0.8, 1.96, n, 51.98, 1.02, 0.076, { bright: 1.15 });
  n.box(1.94, 1.3, 0.07, NAVY, wx, 0.96, 0.035, { r: 0, open: 'z' }); sheet.face('pay', 1.8, 1.16, n, wx, 1.6, 0.078, { bright: 1.2 }); k.box(2.04, 0.09, 0.4, 0xc78d55, wx, 0.94, 0.2, { r: 0.03, open: 'z' }); n.box(1.9, 0.84, 0.16, [darker(CORAL, 0.2), CORAL], wx, 0.1, 0.08, { r: 0, open: 'yz' });
  awning(n, { x: wx, y: 2.62, w: 2.1, out: 0.5, drop: 0.26, c1: CORAL, c2: CREAM, stripe: 0.42, skirt: 0.13, ribs: 0 });
  // tool room: frame, back wall, chest, compressor
  for (const x of [ROOM.x0 - 0.04, ROOM.x1 + 0.04]) k.box(0.22, ROOM.h + 0.1, 0.16, YELLOW, x, 0, 0.02, { r: 0.03, open: 'y' }); n.box(ROOM.x1 - ROOM.x0 + 0.4, 0.26, 0.22, NAVY, (ROOM.x0 + ROOM.x1) / 2, ROOM.h, 0.06, { r: 0.04, open: 'z' });
  n.pop(); k.pop();
  const room = [corner({ axis: 'z', at: zi, r: 1.3, k: 0.36 }), corner({ axis: 'x', at: ROOM.x0, r: 0.8, k: 0.3 }), corner({ axis: 'x', at: ROOM.x1, r: 0.8, k: 0.3 })], rw = ROOM.x1 - ROOM.x0, rx = (ROOM.x0 + ROOM.x1) / 2;
  n.shaded(room, () => n.sheet(rw, ROOM.d, 0xb8bfc2, rx, 0.034, (ZF + zi) / 2, { nx: 3, nz: 3 })); sheet.face('tools', rw, ROOM.h, n, rx, ROOM.h / 2, zi + 0.012, { bright: 0.95 });
  for (const [x, s] of [[ROOM.x0, 1], [ROOM.x1, -1]]) n.at(x, 0, 0, s * R90, () => plasterWall(n, { x0: s > 0 ? -ZF : zi, x1: s > 0 ? -zi : ZF, y0: 0.02, y1: ROOM.h, c: 0x6d8b9c, step: 3, ys: [0.02, ROOM.h] }));
  toolChest(n, ROOM.x0 + 0.62, zi + 0.02, { w: 1.0, h: 0.95, d: 0.5, c: CORAL, drawers: 3, tools: false }); k.box(0.9, 0.8, 0.4, 0x33302c, ROOM.x0 + 0.62, 0.05, zi + 0.27, { r: 0, open: 'y' }); tyre(n, ROOM.x1 - 0.42, 0.12, zi + 0.5, { r: 0.36, w: 0.22, seg: 10, one: true }); tyre(n, ROOM.x1 - 0.4, 0.34, zi + 0.5, { r: 0.36, w: 0.22, seg: 10, one: true, rim: TONE.steel });
}

function building(group, lvl) {
  const sh = () => [ground({ h: 0.8, k: 0.22 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), sheet = faces(lvl), bays = baysOf(lvl);
  workshop(k, n, g, sheet, lvl);
  // the name on the edge of the roof, the winged tyre behind it
  const w = lvl >= 3 ? 5.7 : 5.0, h = w * 0.21; for (const s of [k, n, g]) s.push(CX, H - 0.12, ZF + 0.14, 0, 1, -0.24); k.extrude(rectPts(w, h, 0.24, true), 0.16, YELLOW, 0, 0, -0.08, { n: 2, bevel: 0.03, fade: 0.1 }); sheet.face('name', w - 0.2, h - 0.18, k, 0, h / 2, 0.092, { bright: 1.15 });
  if (lvl >= 3) for (let i = 0; i < 8; i++) for (const q of [0.05, h - 0.05]) g.ball(0.075, 0.075, 0.075, [0xffe08c, 0xfffbe8], (i / 7 - 0.5) * (w - 0.5), q, 0.1, { detail: 0, fade: 0 }); for (const s of [k, n, g]) s.pop();
  const top = lvl >= 5 ? H + UP.h + 0.16 : H + 0.03, z = lvl >= 5 ? -4.5 : -2.9; for (const s of [k, n]) s.push(CX, top, z, 0, 1, -0.3); wingedTyre(k, n, sheet); for (const s of [k, n]) s.pop();
  bays.forEach((b) => sheet.floor('stall', 3.0, 5.75, b.x, 0.03, 2.53)); sheet.floor('shade', ROOM.x0 - X0, 0.9, (X0 + ROOM.x0) / 2, 0.034, ZF + 0.45);
  if (lvl >= 2) {                                                  // bench of the second bay, its lamp on a post beside it
    k.box(1.3, 0.84, 0.5, [darker(NAVY, 0.15), NAVY], 58.4, 0, ZF + 0.3, { r: 0.04, open: 'y' }); n.box(1.4, 0.08, 0.58, 0xc78d55, 58.4, 0.84, ZF + 0.3, { r: 0.02 }); n.box(0.42, 0.24, 0.26, CORAL, 58.1, 0.92, ZF + 0.28, { r: 0.03, open: 'y' }); n.box(0.26, 0.12, 0.24, YELLOW, 58.75, 0.92, ZF + 0.3, { r: 0, open: 'y' });
    k.cyl(0.07, 0.09, 2.6, TONE.steelDark, 59.0, 0, ZF + 0.12, { seg: 6, r: 0 });
  }
  if (lvl < 3) {                                                   // rack: five new tyres standing in a frame, one place is always being emptied
    const { x, z } = TYRES; for (const q of [-0.2, 0.2]) k.box(1.6, 0.07, 0.07, CORAL, x, 0.2, z + q, { r: 0.015 }); for (const e of [-0.77, 0.77]) { k.box(0.08, 0.62, 0.5, CORAL, x + e, 0, z, { r: 0.02, open: 'y' }); } n.box(1.6, 0.07, 0.07, CORAL, x, 0.6, z - 0.21, { r: 0 });
    for (let i = 0; i < 5; i++) n.at(x - 0.58 + i * 0.29, 0.44, z, 0, () => n.lathe([[0.17, -0.09], [0.27, -0.1], [0.3, -0.06], [0.3, 0.06], [0.27, 0.1], [0.17, 0.09]], 0x4b535f, 0, 0, 0, { seg: 11, fade: 0, colors: (y, q) => (q > 0.29 ? 0x2b3037 : q < 0.18 ? 0x1b1f25 : i === 2 ? YELLOW : 0x4b535f) }), 1, 0, -R90);
  }
  if (lvl >= 3) {                                                  // tyre tower: eight tyres round a pole
    const x = 52.1, zt = 4.9; k.cyl(0.62, 0.68, 0.26, NAVY, x, 0, zt, { seg: 10, r: 0.03 }); k.cyl(0.3, 0.3, 3.0, 0x2b3037, x, 0.2, zt, { seg: 6, r: 0 });
    for (let i = 0; i < 7; i++) n.lathe([[0.4, 0], [0.5, 0.06], [0.5, 0.26], [0.4, 0.33], [0.3, 0.33]], 0x3a424c, x + ((i * 7) % 3 - 1) * 0.03, 0.27 + i * 0.4, zt, { seg: 11, fade: 0, colors: (y, q) => (q > 0.48 ? (i % 3 === 1 ? CORAL : 0x2b3037) : 0x565f6b) });
    k.lathe([[0.62, 0], [0.62, 0.1], [0, 0.4]], CORAL, x, 3.12, zt, { seg: 10, fade: 0 }); g.ball(0.15, 0.16, 0.15, [0xffc95a, 0xfff0bd], x, 3.62, zt, { detail: 0, fade: 0 });
    n.box(1.5, 0.08, 0.42, 0xc78d55, 52.15, 0.42, 1.9, { r: 0.02 }); n.box(1.5, 0.3, 0.07, 0xb97f48, 52.15, 0.56, 1.68, { r: 0.02, rx: -0.2 }); for (const s of [-0.55, 0.55]) n.box(0.08, 0.42, 0.36, TONE.iron, 52.15 + s, 0, 1.9, { r: 0, open: 'yY' });
    for (const zq of [1.0, 2.9]) { n.box(0.5, 0.42, 0.5, [darker(0x3f9a8c, 0.2), 0x3f9a8c], 51.75, 0, zq, { r: 0.04, open: 'y' }); n.ball(0.34, 0.32, 0.34, [0x3a8659, 0x8ccb74], 51.75, 0.62, zq, { detail: 1, cut: -0.5 }); }
  }
  if (lvl >= 4) {
    const jet = new Jets(), x0 = 54.3, x1 = 60.95, y = 3.36; glassRoof(k, n, jet, { x0, x1, z0: ZF + 0.12, z1: 5.8, y, c: CORAL, cols: 4, rows: 3, r: 0.6 });
    for (const x of [54.5, 60.75]) { k.box(0.2, y, 0.2, NAVY, x, 0, 5.6, { r: 0.03, open: 'yY' }); n.box(0.34, 0.4, 0.34, YELLOW, x, 0, 5.6, { r: 0.03, open: 'y' }); } k.box(0.2, y, 0.2, NAVY, 60.75, 0, 0.0, { r: 0.03, open: 'yY' });
    for (let i = 0; i < 6; i++) g.ball(0.1, 0.1, 0.1, [0xffd884, 0xfffbe8], x0 + 0.8 + (i * (x1 - x0 - 1.6)) / 5, y + 0.28, 5.69, { detail: 0, fade: 0 });
    const pane = piece(jet.geometry(), jetMat, { order: 1 }); pane.matrixAutoUpdate = false; group.add(pane);
  }
  if (lvl >= 5) {                                                  // upper floor, set back; the strip in front of it is a balcony
    const { x0, x1, zB, zF } = UP, cx = (x0 + x1) / 2, uw = x1 - x0; k.box(uw, UP.h, zF - zB, [darker(NAVY, 0.06), lighter(NAVY, 0.1)], cx, H + 0.02, (zB + zF) / 2, { r: 0.04, open: 'y' }); n.box(uw + 0.04, 0.02, zF - zB + 0.02, 0xcfd6d6, cx, H + UP.h + 0.02, (zB + zF) / 2, { r: 0, open: 'y' });
    coping(k, [[x0, zB], [x0, zF], [x1, zF], [x1, zB]], CREAM, { y: H + UP.h + 0.02, t: 0.22, h: 0.18, over: 0.1, r: 0.05, closed: true }); n.box(4.5, 1.12, 0.06, CREAM, cx, H + 0.62, zF + 0.02, { r: 0, open: 'z' }); sheet.face('crew', 4.36, 0.98, n, cx, H + 1.18, zF + 0.056, { bright: 1.2 });
    for (const x of [51.75, 57.05]) { n.box(0.5, 0.36, 0.5, [darker(CORAL, 0.2), CORAL], x, H + 0.03, -2.3, { r: 0, open: 'y' }); n.ball(0.3, 0.28, 0.3, [0x3a8659, 0x8ccb74], x, H + 0.56, -2.3, { detail: 0, ry: x }); }
  }
  for (const [z, c] of [[-3.0, CORAL], [-2.3, 0x4f8fc4]]) n.lathe([[0.29, 0], [0.29, 0.84], [0.25, 0.86], [0, 0.82]], [darker(c, 0.25), c], 60.45, 0, z, { seg: 9, fade: 0 });
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
}

// ---------------------------------------------------------------- lifts, lamps, sparks
const DECK = () => part('quickfit|deck', (k) => { for (const s of [-1, 1]) { k.box(0.46, 0.045, 2.75, [0x4a545e, TONE.steelMid], s * 0.57, 0, 0, { r: 0.015 }); k.box(0.08, 0.055, 2.6, YELLOW, s * 0.85, 0, 0, { r: 0, open: '' }); k.box(0.46, 0.13, 0.07, YELLOW, s * 0.57, 0, -1.4, { r: 0, open: 'y' }); } k.box(0.7, 0.035, 0.16, 0x4a545e, 0, 0.004, -0.75, { r: 0, open: 'xX' }); k.box(0.7, 0.035, 0.16, 0x4a545e, 0, 0.004, 0.75, { r: 0, open: 'xX' }); });
const RAMS = () => part('quickfit|rams', (k) => { for (const s of [-1, 1]) k.cyl(0.11, 0.11, 1, 0xc9d3da, s * 0.57, 0, 0, { seg: 8, r: 0, open: 'yY', fade: 0 }); });
/** Four pads that come out of the plates under the sills; 1 m high, scaled to what is needed. */
const PADS = () => part('quickfit|pads', (k) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.2, 1, 0.24, [0x3a434c, YELLOW], x * 0.5, 0, z * 0.4, { r: 0, open: 'y', fade: 0 }); });
const LAMPS = () => part('quickfit|lamp', (k) => { k.box(0.5, 0.12, 0.2, 0xffffff, 0, 0, 0, { r: 0.03 }); });
const SPARK = () => part('quickfit|spark', (k) => k.ball(0.045, 0.045, 0.045, 0xffffff, 0, 0, 0, { detail: 0, fade: 0 }));
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc04a });
const NS = 8, _m = new THREE.Matrix4();

export function createQuickFit(level = 1) {
  const lvl = Math.max(1, Math.min(5, Math.round(level) || 1)), group = new THREE.Group(), bays = baysOf(lvl);
  group.userData.world = true;
  group.add(stamp('quickfit|' + lvl, (g) => building(g, lvl)));
  const state = bays.map((bay, i) => {
    const deck = piece(DECK(), undefined, { cast: true, receive: true }), rams = piece(RAMS()), lamp = piece(LAMPS(), LAMP.off), sparks = new THREE.InstancedMesh(SPARK(), sparkMat, NS);
    deck.position.set(bay.x, 0.034, bay.z); rams.position.set(bay.x, 0.03, bay.z); rams.visible = false; lamp.position.set(i ? 59.0 : ROOM.x1 + 0.04, i ? 2.6 : 1.78, i ? ZF + 0.2 : ZF + 0.2); if (!i) lamp.rotation.z = R90; sparks.visible = false; sparks.frustumCulled = false;
    group.add(deck, rams, lamp, sparks);
    return { bay, deck, rams, lamp, sparks, pads: null, h: 0, target: 0, busy: false, t: i * 1.7, free: false, q: 0, sill: 0.3, gun: undefined, dir: -1 };                      // dir -1: visitors stand nose north, away from the camera
  });
  /**
   * A car goes up (on) or down. o.rise: how high (0.9; about 0.35 for changing wheels by hand: the hub is then at the chest). o.car: the car on it: once up, four pads
   * lift it off the plates, so its wheels hang free and may be missing. o.gun: undefined = sparks at all wheels in turn, null = none, 0..3 = at that wheel (as car.setWheel).
   */
  function setBusy(i, on, o = {}) {
    const s = state[i]; if (!s) return; s.busy = !!on; s.lamp.material = on ? LAMP.warm : LAMP.off;
    if (on) { s.target = o.rise ?? RISE; s.free = !!o.car; s.sill = o.car?.dims?.padY ?? 0.3; s.gun = o.gun; } else { s.target = 0; s.free = false; s.sparks.visible = false; }
    if (s.free && !s.pads) { s.pads = piece(PADS()); s.pads.position.set(s.bay.x, 0, s.bay.z); s.pads.visible = false; group.add(s.pads); }
  }
  const setGun = (i, wheel) => { if (state[i]) { state[i].gun = wheel; state[i].t = 0; } };
  const lifted = (s) => Math.max(0, s.q * (s.sill + FREE) - s.sill);
  /** How far the floor of a car on lift i is above LIFT_DECK. */
  const liftHeight = (i) => { const s = state[i]; return s ? s.h + lifted(s) : 0; };
  function update(dt) {
    for (const s of state) {
      const up = s.free && Math.abs(s.target - s.h) < 0.02 ? 1 : 0;
      if (s.q !== up) { s.q = up ? Math.min(1, s.q + dt / 0.45) : Math.max(0, s.q - dt / 0.3); if (s.pads) { s.pads.visible = s.q > 0.02; s.pads.scale.y = Math.max(0.01, s.q * (s.sill + FREE)); s.pads.position.y = LIFT_DECK + s.h; } }
      const d = s.q > 0 ? 0 : s.target - s.h;                          // the pads are back in the plates before it goes down
      if (Math.abs(d) > 0.001) { s.h += Math.sign(d) * Math.min(Math.abs(d), dt * 0.9); s.deck.position.y = 0.034 + s.h; s.rams.visible = s.h > 0.02; s.rams.scale.y = Math.max(0.01, s.h); }
      if (!s.busy || s.gun === null || Math.abs(s.target - s.h) > 0.02) { s.sparks.visible = false; continue; }
      // short bursts from one wheel after the other: the wheel gun
      s.t += dt; const wheel = Math.floor(s.t / 1.5), on = s.t % 1.5 < 0.8, one = s.gun !== undefined, sx = (one ? s.gun % 2 : wheel % 2) ? 1 : -1, sz = (one ? s.gun < 2 : wheel % 4 < 2) ? s.dir : -s.dir;
      s.sparks.visible = on; if (!on) continue;
      for (let j = 0; j < NS; j++) { const p = (s.t * 3.2 + j * 0.37) % 1, a = j * 2.4 + Math.floor(s.t * 3.2 + j * 0.37) * 1.7, r = 0.6 * p, q = 1.1 * (1 - p); _m.makeScale(q, q, q).setPosition(s.bay.x + sx * s.dir * (0.82 + r * 0.8), 0.04 + s.h + lifted(s) + 0.32 + Math.sin(a) * 0.35 * p + 0.3 * p - 0.9 * p * p, s.bay.z + sz * 0.86 + Math.cos(a) * r); s.sparks.setMatrixAt(j, _m); }
      s.sparks.instanceMatrix.needsUpdate = true;
    }
  }
  group.userData.bays = bays;
  const board = new THREE.Object3D(); board.position.set((ROOM.x0 + ROOM.x1) / 2, 1.82, ZF + 0.52); board.rotation.x = -0.45; group.add(board);      // on the beam over the tool room, straight ahead of bay 0
  return { group, setBusy, setGun, update, liftHeight, bays, level: lvl, board, tyres: TYRES };
}
