// Tow shed (WORLD coordinates, PROPERTIES.tow): the home of the tow truck. A curved glass roof on two hoops, so the truck shows from above;
// steel walls at the back and on the garage's side, the west side open (the driver gets in there).
// Level 2: hoist on a beam, cable reel, wheel dollies, turning beacons. Level 3: dispatch desk, wall map, radio mast.
// The heavy truck is 2.33 m tall (its light bar, 1.2 m behind the middle): nothing over the bay hangs lower than 2.45 m.
import * as THREE from 'three';
import { PROPERTIES, RESCUE } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts, ringPts } from './outline.js';
import { ground, corner, undersides, lamp, under } from './shade.js';
import { ribbedWall, core, plinth, band, coping } from './walls.js';
import { signBoard } from './fittings.js';
import { tyre, cone, castRound, castBox } from './stuff.js';
import { SignSheet, lettering } from './signs.js';
import { floorSheet } from './ground.js';
import { stamp, part, piece, clearMat, LAMP, centreOf } from './home-kit.js';

const PL = PROPERTIES.tow.plot, HOME = RESCUE.truck.home, R90 = Math.PI / 2, T = 0.25, H = 2.6, Y = 0.03;
const X0 = PL.minX, X1 = PL.maxX, Z0 = PL.minZ, Z1 = PL.maxZ, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
/** Post lines, wall faces, top of the roof, its shoulders, the hoist beam. */
const PW = X0 + 0.1, PE = X1 - 0.12, ZB = Z0 + T, XE = X1 - T, TOP = 3.0, BEND = 0.9, BEAM = { y: 2.5, z: HOME.z - 1.55 };
const DESK = { x: CX - 0.05, z: ZB + 0.3 }, MAST = { x: X0 + 0.22, z: Z0 + 0.12, h: 3.2 };
const WALL = 0x5b7f93, INK = 0x24384a, ORANGE = 0xe8752f;

function floor(level) {
  const bx = 1.14, z0 = HOME.z - 2.05, z1 = Z1 - 0.42;
  return floorSheet({ x0: X0, x1: X1, z0: Z0, z1: Z1, y: Y, ppm: 110 }, (p) => {
    p.slabs(X0, X1, Z0, Z1, 1.7, 1.65, 0xcac7be, { vary: 0.16, jointA: 0.2, seed: 31 });
    p.rr(HOME.x - bx, HOME.x + bx, z0, z1, 0.3, 0xaab4b8); p.frame(HOME.x - bx, HOME.x + bx, z0, z1, 0.3, 0.1, TONE.mustard);
    p.track([[HOME.x, Z1], [HOME.x, HOME.z - 1.3]], { gauge: 1.5, w: 0.22, a: 0.07 });
    p.spot(HOME.x + 0.12, HOME.z + 0.95, 0.4, 0.34, 0x2b3037, 0.2);
    // the bay's tag, like the numbers of the garage: a hook
    p.rr(HOME.x - 0.34, HOME.x + 0.34, z1 - 0.28, z1 + 0.13, 0.12, TONE.mustard); hookIcon(p.g, HOME.x, z1 - 0.075, 0.17, INK);
    p.hazard(X0, X1, Z1 - 0.2, Z1, { step: 0.62 });
    const I = 0x14202c;
    p.edge('n', X0, X1, ZB, Z1, 1.0, 0.42); p.edge('e', X0, XE, Z0, Z1, 0.8, 0.34);
    p.spot(X0 + 0.7, ZB + 0.35, 0.95, 0.6, I, 0.36); p.spot(XE - 0.4, ZB + 0.35, 0.75, 0.6, I, 0.3);
    if (level >= 3) p.spot(DESK.x, DESK.z + 0.1, 0.95, 0.7, I, 0.36);
    for (const z of [CZ, Z1 - 0.1]) p.spot(PW, z, 0.3, 0.3, I, 0.3);
    p.grain(0.05);
  });
}
/** Tow hook drawn around x, y; s = half its height. */
function hookIcon(g, x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = css(c); g.fillStyle = css(c); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 0.34;
  g.beginPath(); g.arc(0, -0.72, 0.2, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -0.45); g.lineTo(0, -0.1); g.arc(0, 0.38, 0.48, -R90, Math.PI * 0.95); g.stroke(); g.restore();
}

function faces(level) {
  const sheet = new SignSheet(1024, 512), sub = [null, null, 'HEAVY DUTY', '24/7 DISPATCH'][level];
  sheet.cell('sign', 780, 260, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, css(lighter(TONE.mustard, 0.18))); f.addColorStop(1, css(TONE.mustard)); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const m = w * 0.4, u = sub ? 94 : h / 2 + 2;
    lettering(g, 'TOW & RESCUE', m, u, { size: sub ? 112 : 124, maxW: w * 0.74, fill: INK, block: 0xfff3cf, depth: 5, shine: false });
    if (!sub) return;
    g.fillStyle = css(level >= 3 ? TONE.coral : INK); g.beginPath(); g.roundRect ? g.roundRect(m - 190, 162, 380, 74, 37) : g.rect(m - 190, 162, 380, 74); g.fill();
    lettering(g, sub, m, 201, { size: 52, maxW: 330, fill: TONE.cream, block: null, shine: false });
  });
  // the town on the wall: streets, water, pins
  sheet.cell('map', 250, 180, (g, w, h) => {
    g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.fillStyle = '#7cc3d4'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.72); g.quadraticCurveTo(w * 0.4, h * 0.62, w * 0.55, h * 0.84); g.quadraticCurveTo(w * 0.75, h, w, h * 0.86); g.lineTo(w, h); g.fill();
    g.fillStyle = '#a9d39b'; g.fillRect(w * 0.62, 12, 74, 46); g.strokeStyle = '#ffffff'; g.lineWidth = 15; g.beginPath(); for (const x of [0.2, 0.52, 0.86]) { g.moveTo(w * x, 0); g.lineTo(w * x, h * 0.72); } g.moveTo(0, h * 0.4); g.lineTo(w, h * 0.4); g.stroke();
    for (const [x, y, c] of [[0.2, 0.2, TONE.coral], [0.7, 0.42, TONE.coral], [0.42, 0.62, TONE.teal]]) { g.fillStyle = css(c); g.beginPath(); g.arc(w * x, h * y, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * x, h * y, 5, 0, 7); g.fill(); }
    g.strokeStyle = css(INK); g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  });
  if (level >= 3) for (const i of [0, 1]) sheet.cell('screen' + i, 200, 140, (g, w, h) => {
    g.fillStyle = '#123240'; g.fillRect(0, 0, w, h);
    if (i) { g.fillStyle = '#f6c453'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(26, 26 + q * 30, 8, 0, 7); g.fill(); g.fillRect(48, 18 + q * 30, 126 - q * 22, 15); } return; }
    g.strokeStyle = '#4fd1a5'; g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(18, 116); g.lineTo(70, 52); g.lineTo(116, 90); g.lineTo(176, 32); g.stroke(); g.fillStyle = '#ff6a55'; g.beginPath(); g.arc(70, 52, 15, 0, 7); g.fill();
  });
  return sheet;
}

/** Side profile of the roof, from the west post over the middle to the wall: also the path of the hoops. */
const arch = (z, y0 = Y) => [[PW, y0, z], [PW, TOP, z], [PE, TOP, z], [PE, y0, z]];
/** Tow hook, 1 m tall, hanging from y = 1: eye, shank, bow, safety latch. */
function hook(k, c) {
  const bow = [[0, 0.74, 0], [0, 0.6, 0]]; for (let i = 0; i <= 7; i++) { const a = R90 - (i / 7) * Math.PI * 1.42; bow.push([Math.cos(a) * 0.23, 0.31 + Math.sin(a) * 0.25, 0, 0]); }
  k.tube(ringPts(9, 0.12).map(([a, b]) => [a, b + 0.88, 0, 0]), 0.045, c, 0, 0, 0, { closed: true, sides: 6 });
  k.tube(bow, (t) => 0.06 + 0.045 * Math.sin(Math.min(1, t * 1.15) * Math.PI), c, 0, 0, 0, { sides: 7, bend: 0.05 });
  k.box(0.15, 0.09, 0.15, darker(c, 0.25), 0, 0.68, 0, { r: 0.02 }); k.box(0.24, 0.04, 0.05, TONE.steel, -0.1, 0.43, 0, { r: 0, rz: -0.5 });
}
function jerry(k, x, z, ry, c) { k.at(x, Y, z, ry, () => { k.box(0.32, 0.38, 0.16, [darker(c, 0.2), c], 0, 0, 0, { r: 0.04, open: 'y' }); k.box(0.17, 0.05, 0.05, darker(c, 0.3), -0.04, 0.42, 0, { r: 0 }); for (const s of [-0.1, 0.02]) k.box(0.035, 0.06, 0.05, darker(c, 0.3), s, 0.37, 0, { r: 0, open: 'yY' }); k.cyl(0.035, 0.035, 0.06, TONE.iron, 0.11, 0.37, 0, { seg: 7, r: 0 }); }); }
/** Rolled strap hanging from a peg (wall frame). */
function strap(k, x, y, r, c) { k.at(x, y, 0.09, 0, () => { k.lathe([[r, -0.06], [r, 0.06, 0.03], [r * 0.45, 0.06], [r * 0.42, 0.02], [0, 0.02]], c, 0, 0, 0, { seg: 11, fade: 0, colors: (py, q) => (q < r * 0.44 ? darker(c, 0.6) : c) }); }, 1, R90); k.box(0.06, 0.06, 0.14, TONE.iron, x, y + r * 0.12, 0.13, { r: 0, open: 'z' }); }

function building(group, level) {
  const LX = CX + (level >= 3 ? -0.55 : 0), shades = [ground({ y0: Y, h: 0.8, k: 0.24 }), undersides()], k = new Sculpt({ shades }), n = new Sculpt({ shades }), g = new Sculpt(), glass = new Sculpt(), sheet = faces(level);
  group.add(floor(level));
  n.mould([[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]], [[0.015, 0], [0, Y - 0.004, 0.01], [-0.06, Y - 0.004]], 0xb3b0a6, 0, 0, 0, { closed: true });
  // ---- walls: back, and the one along the garage; ribs, warning band at the foot, mustard cap
  const inside = [lamp({ x: LX, y: 2.0, z: ZB + 0.6, r: 2.1, k: 0.75 }), corner({ axis: 'x', at: XE, r: 1.0, k: 0.28, to: ZB + 0.4 }), corner({ axis: 'z', at: ZB, r: 1.0, k: 0.28, from: XE - 0.2 }), under({ y: H, h: 0.5, k: 0.14 })];
  const wall = (x0, x1, up = 0) => {
    core(k, { x0, x1, y0: Y, y1: H, t: T, c: WALL });
    n.shaded(inside, () => { ribbedWall(n, { x0, x1, y0: Y, y1: H, c: WALL, pitch: 0.5, ys: [Y, 0.6, 1.6, H] }); plinth(n, [[x0, 0], [x1, 0]], INK, { h: 0.32 + up, out: 0.075, y: Y, step: 1.2 }); band(n, [[x0, 0], [x1, 0]], TONE.mustard, { y: Y + 0.32 + up, h: 0.08, out: 0.09, step: 1.2 }); });
  };
  for (const s of [k, n]) s.push(0, 0, ZB, 0); wall(X0, X1); for (const s of [k, n]) s.pop();
  for (const s of [k, n]) s.push(XE, 0, 0, -R90); wall(ZB, Z1 - 0.2, 0.006); for (const s of [k, n]) s.pop();
  coping(k, [[X1, Z1 - 0.2], [X1, Z0], [X0, Z0]], TONE.mustard, { y: H, t: T, h: 0.13, over: 0.085, r: 0.045 });
  // ---- posts and roof: two hoops, the glass between them; the joints of the sheets are doubled glass, not bars
  for (const [z, r, c] of [[Z1 - 0.1, 0.095, TONE.mustard], [ZB + 0.1, 0.06, INK]]) { const p = z < CZ ? arch(z, H - 0.4) : arch(z); n.tube(p, r, c, 0, 0, 0, { sides: z < CZ ? 5 : 7, bend: BEND, bendN: 4, caps: false }); if (z > CZ) k.tube(p, r * 0.7, c, 0, 0, 0, { sides: 3, bend: BEND, bendN: 4, caps: false }); }
  n.cyl(0.075, 0.075, H - 0.4 - Y, INK, PW, Y, CZ, { seg: 8, r: 0 }); castRound(k, PW, CZ, 0.075, H - 0.5, Y);
  for (const x of [PW, PE]) n.tube([[x, H - 0.42, x === PW ? ZB : ZB + 0.12], [x, H - 0.42, Z1 - 0.1]], 0.055, INK, 0, 0, 0, { sides: 6, caps: false });
  for (const [x, z] of [[PW, CZ], [PW, Z1 - 0.1], [PE, Z1 - 0.1]]) { n.box(0.3, 0.05, 0.3, TONE.steelDark, x, Y, z, { r: 0, open: 'y' }); n.lathe([[0.125, 0], [0.125, 0.7, 0.03], [0, 0.72]], INK, x, Y, z, { seg: 9 }); for (const y of [0.14, 0.42]) n.lathe([[0.131, 0], [0.131, 0.14]], TONE.mustard, x, Y + y, z, { seg: 9, fade: 0 }); }
  const roof = [[0.012, H - 0.4], [0.012, TOP + 0.012, BEND * 0.86, 6], [PE - PW - 0.012, TOP + 0.012, BEND * 0.86, 6], [PE - PW - 0.012, H - 0.4]], pane = (a, b, o = 0) => glass.mould([[PW, b], [PW, a]], roof.map(([x, y, ...r], i) => [x + (i < 2 ? -o : o), i % 3 ? y + o : y, ...r]), 0xffffff);
  pane(ZB + 0.1, Z1 - 0.1); for (const z of [-3.05, -0.95]) pane(z - 0.07, z + 0.07, 0.01);
  // ---- sign on the back wall, a real hook hung over its right end
  const zs = Z0 + T / 2;
  const sx = CX + (level >= 3 ? 0.22 : 0.05);                                                                  // the mast takes the west corner
  for (const d of [-0.9, 0.9]) k.box(0.13, 0.42, 0.13, TONE.steelDark, sx + d, H + 0.08, zs, { r: 0, open: 'yY' });
  for (const s of [k, n, g]) s.push(sx, H + 0.32, zs, 0, 1, -0.2);
  signBoard(k, g, { w: 2.86, h: 1.1, depth: 0.18, r: 0.27, rim: 0.11, c: TONE.mustard, rimC: INK, bulbs: level >= 2 ? 14 : 0, bulbR: 0.055 }); sheet.face('sign', 2.64, 0.88, k, 0, 0.55, 0.104, { bright: 1.08 });
  n.at(1.13, -0.12, 0.27, 0, () => hook(n, level >= 2 ? 0xd9482f : ORANGE), 1.26); n.drum(0.05, 0.34, TONE.iron, 1.13, 1.01, 0.18, { axis: 'z', seg: 7 });
  for (const s of [k, n, g]) s.pop();
  // ---- back wall: lamp, straps, chain, the map (level 3 puts the desk below it)
  for (const s of [k, n]) s.push(0, 0, ZB, 0);
  n.tube([[LX, 2.2, 0.03], [LX, 2.42, 0.28], [LX, 2.42, 0.6], [LX, 2.2, 0.6]], 0.03, TONE.steelDark, 0, 0, 0, { sides: 4, bend: 0.12, caps: false }); n.lathe([[0.25, 0], [0.2, 0.11, 0.08], [0.06, 0.18], [0.05, 0.25], [0, 0.25]], [darker(TONE.mustard, 0.08), lighter(TONE.mustard, 0.12)], LX, 2.02, 0.6, { seg: 12, fade: 0 });
  strap(n, CX + 0.78, 1.72, 0.19, ORANGE); strap(n, CX + 1.16, 1.86, 0.16, TONE.teal);
  if (level < 3) for (const [x, q] of [[CX - 0.82, 5], [CX - 0.57, 4]]) { n.box(0.07, 0.07, 0.16, TONE.iron, x, 2.0, 0.08, { r: 0, open: 'z' }); for (let i = 0; i < q; i++) n.box(i % 2 ? 0.05 : 0.13, 0.16, i % 2 ? 0.1 : 0.05, i % 2 ? TONE.steelMid : TONE.steel, x, 1.84 - i * 0.13, 0.12, { r: 0, open: '' }); }
  sheet.face('map', level >= 3 ? 1.0 : 0.86, level >= 3 ? 0.72 : 0.62, n, CX + (level >= 3 ? 0.12 : 0.05), level >= 3 ? 1.88 : 1.5, 0.112, { bright: 1.12 }); n.box(level >= 3 ? 1.08 : 0.94, level >= 3 ? 0.8 : 0.7, 0.05, INK, CX + (level >= 3 ? 0.12 : 0.05), (level >= 3 ? 1.88 : 1.5) - (level >= 3 ? 0.4 : 0.35), 0.08, { r: 0.02, open: 'z' });
  for (const s of [k, n]) s.pop();
  // ---- floor in the west corner: spare wheels, cones
  const tx = X0 + 0.44, tz = ZB + 0.36; for (const i of [0, 1]) n.lathe([[0.31, 0, 0.05], [0.31, 0.19, 0.05], [0.24, 0.19]], TONE.rubberSoft, tx + i * 0.03, Y + i * 0.19, tz - i * 0.02, { seg: 12, fade: 0.3 });
  tyre(n, tx, Y + 0.475, tz, { r: 0.31, w: 0.185, one: true, rim: TONE.steel, seg: 12 }); castRound(k, tx, tz, 0.3, 0.5, Y);
  for (const i of [0, 1]) { n.box(0.38, 0.05, 0.38, TONE.rubber, X0 + 1.04, Y + i * 0.1, ZB + 0.3, { r: 0, open: 'y' }); n.lathe([[0.165, 0], [0.14, 0.05]], 0xf2813a, X0 + 1.04, Y + 0.05 + i * 0.1, ZB + 0.3, { seg: 10, fade: 0.3 }); }
  cone(n, X0 + 1.04, ZB + 0.3, { y: Y + 0.2, s: 0.95 });
  // ---- east wall: tool board, extinguisher
  for (const s of [k, n]) s.push(XE, 0, 0, -R90);
  n.box(1.2, 0.86, 0.05, TONE.woodLight, -2.5, 1.2, 0.08, { r: 0.02, open: 'z' }); [[-2.95, 1.36, TONE.coral, 0.07, 0.5], [-2.72, 1.42, TONE.steel, 0.07, 0.44], [-2.46, 1.34, TONE.iron, 0.1, 0.52], [-2.2, 1.44, TONE.teal, 0.08, 0.42]].forEach(([x, y, c, w, h]) => n.box(w, h, 0.05, c, x, y, 0.12, { r: 0.015, open: 'z' }));
  n.box(0.32, 0.72, 0.03, TONE.paint, -3.75, 0.7, 0.07, { r: 0, open: 'z' }); n.lathe([[0.09, 0], [0.1, 0.4, 0.05], [0.04, 0.47], [0, 0.47]], [0xb8352f, 0xe04a40], -3.75, 0.76, 0.18, { seg: 9, fade: 0 }); n.box(0.07, 0.08, 0.12, TONE.iron, -3.75, 1.22, 0.18, { r: 0 });
  for (const s of [k, n]) s.pop();
  if (level < 2) { jerry(n, XE - 0.3, ZB + 0.3, 0.12, 0xd8453c); jerry(n, XE - 0.68, ZB + 0.26, -0.15, 0x3f9360); castBox(k, XE - 0.5, ZB + 0.28, 0.6, 0.36, 0.16, Y); }
  if (level >= 2) heavy(k, n);
  if (level >= 2) for (const x of [PW + 0.75, PE - 0.75]) n.cyl(0.14, 0.15, 0.1, INK, x, TOP + 0.04, Z1 - 0.1, { seg: 9, r: 0 });
  if (level >= 3) dispatch(k, n, sheet);
  k.build(group); n.build(group, undefined, { cast: false }); glass.build(group, clearMat, { cast: false, receive: false }); group.children[group.children.length - 1].renderOrder = 3;
  if (level >= 2) g.build(group, glowMat, { cast: false, receive: false });
  sheet.build(group);
}
/** Level 2: hoist parked at the side of its beam, cable reel, wheel dollies, cans. */
function heavy(k, n) {
  const { y, z } = BEAM, a = PW + 0.16, b = PE - 0.16, m = (a + b) / 2, hx = HOME.x + 1.2;
  k.box(b - a, 0.13, 0.08, TONE.coral, m, y + 0.02, z, { r: 0, open: 'yY' }); for (const q of [0, 0.15]) n.box(b - a, 0.035, 0.2, TONE.coral, m, y + q, z, { r: 0, open: '' });
  for (const x of [PW, PE]) n.box(0.3, 0.09, 0.14, INK, x + (x < CX ? 0.13 : -0.13), y - 0.06, z, { r: 0 }), n.box(0.13, 0.32, 0.14, INK, x, H - 0.44, z, { r: 0 });
  n.box(0.3, 0.1, 0.26, TONE.iron, hx, y - 0.08, z, { r: 0.02 }); n.box(0.26, 0.26, 0.24, TONE.mustard, hx, y - 0.34, z, { r: 0.05 }); n.drum(0.09, 0.3, TONE.iron, hx, y - 0.21, z, { axis: 'z', seg: 9 });
  n.cyl(0.02, 0.02, 0.36, TONE.steel, hx, y - 0.7, z, { seg: 5, r: 0 }); n.tube([[0, 0.3], [0, 0.2], [0.09, 0.09], [0, 0], [-0.1, 0.06]].map(([a, b]) => [hx + a, y - 0.96 + b, z, 0.06]), 0.03, TONE.steelMid, 0, 0, 0, { sides: 5, bendN: 1 });
  // reel on its stand: orange flanges, the wound cable between them
  const rx = XE - 0.42, rz = ZB + 0.36;
  for (const s of [-1, 1]) { n.box(0.05, 0.5, 0.42, INK, rx + s * 0.3, Y, rz, { r: 0, open: 'y', taper: 0.5 }); n.drum(0.36, 0.05, ORANGE, rx + s * 0.22, 0.52, rz, { seg: 14, r: 0 }); }
  n.at(rx, 0.52, rz, 0, () => n.lathe([[0.25, -0.2], [0.29, -0.14], [0.25, -0.07], [0.29, 0], [0.25, 0.07], [0.29, 0.14], [0.25, 0.2]], 0x5e6a75, 0, 0, 0, { seg: 12, fade: 0, colors: (py, q) => (q < 0.26 ? 0x39424b : 0x77848f) }), 1, 0, R90);
  castBox(k, rx, rz, 0.44, 0.76, 0.5, Y);
  // dollies: flat frames on four rollers, a pair standing side by side
  for (const dz of [HOME.z + 0.25, HOME.z + 1.02]) {
    const x = XE - 0.24; for (const s of [-1, 1]) { n.box(0.09, 0.08, 0.64, TONE.mustard, x + s * 0.14, 0.1, dz, { r: 0.02 }); n.box(0.2, 0.06, 0.09, TONE.mustardDeep, x, 0.11, dz + s * 0.25, { r: 0, open: 'xX' }); for (const u of [-1, 1]) n.box(0.05, 0.08, 0.1, TONE.rubber, x + s * 0.14, Y, dz + u * 0.22, { r: 0, open: 'yY' }); }
    n.box(0.2, 0.05, 0.22, TONE.steelMid, x, 0.12, dz, { r: 0, open: 'yxX' });
  }
  jerry(n, XE - 0.17, HOME.z + 1.85, R90, 0xd8453c); jerry(n, XE - 0.17, HOME.z + 2.22, R90 + 0.1, 0x3f9360);
}
/** Level 3: the desk with its two screens and the radio set, the stool, the mast on the wall's west end. */
function dispatch(k, n, sheet) {
  const { x, z } = DESK, wood = 0xc58a54;
  k.box(1.12, 0.07, 0.5, wood, x, 0.72, z, { r: 0.025 }); for (const s of [-1, 1]) k.box(0.3, 0.66, 0.42, s < 0 ? INK : lighter(INK, 0.12), x + s * 0.38, Y + 0.02, z, { r: 0.025, open: 'yY' });
  for (const i of [0, 1]) { const q = x + 0.02 + i * 0.36, r = i ? -0.22 : 0.12; n.box(0.05, 0.14, 0.05, TONE.iron, q, 0.79, z - 0.12, { r: 0, open: 'yY' }); n.at(q, 0.87, z - 0.1, r, () => { n.box(0.35, 0.27, 0.05, 0x20262d, 0, 0, 0, { r: 0.02 }); sheet.face('screen' + i, 0.3, 0.215, n, 0, 0.135, 0.03, { bright: 1.5 }); }, 1, -0.16); }
  n.box(0.32, 0.03, 0.14, 0xe9e2d2, x + 0.18, 0.79, z + 0.14, { r: 0.01, open: 'y' });
  n.box(0.3, 0.2, 0.24, [0x8d3527, TONE.coral], x - 0.36, 0.79, z - 0.04, { r: 0.035, open: 'y' }); n.drum(0.055, 0.03, 0xfff1c4, x - 0.43, 0.9, z + 0.09, { axis: 'z', seg: 8, r: 0 }); n.drum(0.035, 0.03, TONE.iron, x - 0.3, 0.9, z + 0.09, { axis: 'z', seg: 7, r: 0 }); n.tube([[x - 0.47, 0.98, z - 0.1], [x - 0.5, 1.3, z - 0.1]], 0.014, TONE.iron, 0, 0, 0, { sides: 4, caps: false });
  n.cyl(0.17, 0.19, 0.04, TONE.iron, x, Y, z + 0.52, { seg: 10 }); n.cyl(0.035, 0.035, 0.36, TONE.steel, x, Y + 0.03, z + 0.52, { seg: 6, r: 0 }); k.cyl(0.19, 0.17, 0.1, TONE.coral, x, 0.42, z + 0.52, { seg: 12, r: 0.03 });
  // mast: red and white, two cross arms, a drum aerial that looks over the town
  const { x: mx, z: mz, h } = MAST, seg = 6, r = (t) => 0.085 - t * 0.045;
  k.box(0.34, 0.14, T + 0.12, INK, mx, H + 0.11, mz, { r: 0.03, open: 'y' });
  for (let i = 0; i < seg; i++) k.cyl(r((i + 1) / seg), r(i / seg), h / seg, i % 2 ? TONE.paint : 0xd9412f, mx, H + 0.24 + (i * h) / seg, mz, { seg: 7, r: 0, open: 'yY', fade: 0 });
  for (const [y, w] of [[2.3, 0.6], [2.8, 0.42]]) { n.box(w, 0.045, 0.045, TONE.steel, mx, H + 0.24 + y, mz, { r: 0 }); for (const s of [-1, 1]) n.box(0.06, 0.26, 0.06, TONE.steel, mx + (s * w) / 2, H + 0.12 + y, mz, { r: 0 }); }
  n.at(mx + 0.02, H + 1.55, mz + 0.13, 0.35, () => { n.at(0, 0, 0, 0, () => n.lathe([[0.2, 0], [0.26, 0.05], [0.26, 0.22, 0.04], [0.19, 0.22], [0, 0.18]], TONE.paint, 0, 0, 0, { seg: 13, fade: 0, colors: (py, q) => (q < 0.2 && py > 0.1 ? TONE.mustard : TONE.paint) }), 1, R90); }, 1, -0.35);
}

/** Lamp of a beacon: one side bright, the other dark, so its turning is the flash. */
const beaconGeo = () => part('tow|beacon', (k) => { k.lathe([[0.12, 0], [0.115, 0.1, 0.05], [0.05, 0.15], [0, 0.15]], 0xffb21e, 0, 0, 0, { seg: 10, fade: 0 }); }, [(v) => { const a = Math.max(0, v.x * 10 + 0.1), q = Math.min(1, a); v.r = 0.55 + 0.5 * q; v.g = 0.2 + 0.5 * q; v.b = 0.02 + 0.1 * q * q; }]);
export function createTowShed(level = 1) {
  level = Math.max(1, Math.min(3, level | 0 || 1));
  const group = new THREE.Group();
  group.userData.world = true;
  group.userData.centre = centreOf(PL);
  // solids (world boxes): back wall and what stands before it, east wall, the posts of the open west side
  const sol = group.userData.solids = [
    { minX: X0, maxX: X1, minZ: Z0, maxZ: ZB + 0.05 },
    { minX: X0, maxX: X0 + 1.3, minZ: Z0, maxZ: ZB + 0.65 },
    { minX: XE, maxX: X1, minZ: Z0, maxZ: Z1 - 0.02 },
    { minX: X0, maxX: X0 + 0.2, minZ: CZ - 0.1, maxZ: CZ + 0.1 },
    { minX: X0, maxX: X0 + 0.2, minZ: Z1 - 0.2, maxZ: Z1 },
  ];
  if (level >= 2) sol.push({ minX: XE - 0.75, maxX: X1, minZ: Z0, maxZ: ZB + 0.6 });
  if (level >= 3) sol.push({ minX: CX - 0.62, maxX: CX + 0.52, minZ: Z0, maxZ: Math.min(HOME.z - 1.85, ZB + 0.6) });
  group.add(stamp('tow|' + level, (g) => building(g, level)));
  const spin = [];
  if (level >= 2) for (const x of [PW + 0.75, PE - 0.75]) { const m = piece(beaconGeo(), glowMat); m.position.set(x, TOP + 0.12, Z1 - 0.1); m.rotation.y = x; group.add(m); spin.push(m); }
  let red = null, t = Math.random() * 3;
  if (level >= 3) { red = piece(part('tow|red', (k) => k.ball(0.085, 0.085, 0.085, 0xffffff, 0, 0, 0, { detail: 1, fade: 0 })), LAMP.red); red.position.set(MAST.x, H + 0.3 + MAST.h, MAST.z); group.add(red); }
  function update(dt = 0.016) { t += dt; for (const m of spin) m.rotation.y += dt * 5; if (red) red.material = t % 1.6 < 0.5 ? LAMP.red : LAMP.redDim; }
  update(0);
  group.update = update;
  group.group = group;
  return group;
}
