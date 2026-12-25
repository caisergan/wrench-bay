// Lounge annex (WORLD coordinates, LOUNGE in config.town.js): a warm waiting room. Level 1 "Harbor Lounge": six plump sofas on a rug before
// the TV, reception desk, snack machine, coffee corner. Level 2 "Grand Lounge": espresso bar, aquarium, arcade, bigger TV, golden trims.
// Seats: the cushion's top is at 0.44, its front 0.38 before the seat point, the back rest starts 0.07 behind it.
import * as THREE from 'three';
import { rowSeen } from '../crowd.js';
import { LOUNGE, PROPERTIES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';

import { ground, corner, undersides, lamp, under } from './shade.js';
import { plasterWall, battenWall, core, band, plinth, coping } from './walls.js';
import { windowSet } from './openings.js';
import { signBoard } from './fittings.js';
import { floorSheet } from './ground.js';
import { SignSheet, lettering, FONT } from './signs.js';
import { castPlant } from './plants.js';
import { stamp, part, piece, clearMat, centreOf } from './home-kit.js';

const W = LOUNGE.walls, H = W.height, T = W.thickness, R90 = Math.PI / 2, CX = (W.minX + W.maxX) / 2, ZF = W.maxZ - 0.05, DOOR = LOUNGE.door.x, DW = 1.8, TV_YAW = R90 - 0.45;
const tt = LOUNGE.tipTray, V = LOUNGE.vending, TV = LOUNGE.tv, BAR = LOUNGE.bar, AQ = LOUNGE.aquarium, AR = LOUNGE.arcade;
const XS = [W.minX, DOOR - DW / 2, DOOR + DW / 2, W.maxX], tvW = (tier) => (tier >= 2 ? 2.4 : 1.7);
const UPPER = 0x3f9c91, WOOD = 0xb97f4e, SOFA = 0xd9694f, SEAT = 0xe98769, RUG = 0x2d6f78;
const cols = [...new Set(LOUNGE.seats.map((s) => s.x))], zs = [...new Set(LOUNGE.seats.map((s) => s.z))].sort((a, b) => a - b);
const SCONCES = [13.0, 17.4, 19.2].map((x) => ({ x, y: 1.9, z: W.minZ + 0.14 }));

function floor(tier) {
  return floorSheet({ x0: W.minX, x1: W.maxX, z0: W.minZ, z1: W.maxZ, y: 0.014, ppm: 110 }, (p) => {
    p.boards(W.minX, W.maxX, W.minZ, W.maxZ, 0.34, 0xcf9d6b, { vary: 0.32, len: 2.6, gap: 0.03, seed: 21 });
    // one big rug under the sofas, striped border
    const x0 = cols[0] - 1.35, x1 = cols[1] + 0.95, z0 = zs[0] - 0.8, z1 = zs[5] + 1.0;
    p.rr(x0 - 0.05, x1 + 0.07, z0 - 0.03, z1 + 0.1, 0.34, 0x5a3a22, 0.35);
    p.rr(x0, x1, z0, z1, 0.32, tier >= 2 ? 0x3b6580 : RUG); p.frame(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, 0.2, 0.1, TONE.cream, 0.9); p.frame(x0 + 0.38, x1 - 0.38, z0 + 0.38, z1 - 0.38, 0.14, 0.05, TONE.mustard, 0.85);
    for (const x of cols) { p.spot(x + 0.05, (zs[0] + zs[5]) / 2 + 0.1, 0.95, 4.2, 0x14202c, 0.42); }
    // door mat, coffee-bar tiles
    p.rr(DOOR - 0.8, DOOR + 0.8, W.maxZ - 1.0, W.maxZ - 0.22, 0.1, 0x4a3a34); p.frame(DOOR - 0.7, DOOR + 0.7, W.maxZ - 0.9, W.maxZ - 0.32, 0.06, 0.04, TONE.cream, 0.6);
    if (tier >= 2) { const a = BAR.x - 1.5, q = 0.42; for (let i = 0; a + i * q < W.maxX; i++) for (let j = 0; j < 9; j++) p.fill(a + i * q, Math.min(W.maxX, a + i * q + q), BAR.z - 1.9 + j * q, BAR.z - 1.9 + j * q + q, (i + j) % 2 ? 0xf0e6d2 : 0x3f6f78); }
    p.grain(0.035);
    for (const l of SCONCES) p.spot(l.x, W.minZ + 0.5, 1.6, 1.4, 0xffdf9a, 0.42);
    p.spot(CX, W.maxZ + 0.2, 5.5, 1.8, 0xfff4d8, 0.3);                                             // daylight through the glass front
    p.edge('n', W.minX, W.maxX, W.minZ, W.maxZ, 1.1, 0.4); p.edge('w', W.minX, W.maxX, W.minZ, W.maxZ, 1.1, 0.36); p.edge('e', W.minX, W.maxX, W.minZ, W.maxZ, 1.0, 0.34);
    const I = 0x14202c; p.spot(12.2, tt.z - 0.15, 0.9, 1.3, I, 0.32); p.spot(V.x + 0.3, W.minZ + 0.7, 1.4, 0.7, I, 0.34); p.spot(W.minX + 0.3, TV.z, 0.8, 1.7, I, 0.3);
    if (tier >= 2) { p.spot(AQ.x, W.minZ + 0.8, 1.4, 0.6, I, 0.34); p.spot(AR.x + 0.1, AR.z, 0.9, 0.7, I, 0.34); p.spot(BAR.x - 0.2, BAR.z, 0.8, 2.0, I, 0.32); }
  });
}
/** Two seats facing -x. Frame, arms, back, plump cushions, a throw pillow in the corner. */
function sofa(k, n, x, za, zb, pillow) {
  const zc = (za + zb) / 2, len = zb - za + 1.06, dk = darker(SOFA, 0.16);
  k.box(0.76, 0.26, len - 0.24, [darker(SOFA, 0.35), dk], x + 0.0, 0.07, zc, { r: 0.05, open: 'y', fade: 0 });
  k.box(0.25, 0.72, len - 0.06, [dk, SOFA], x + 0.31, 0.3, zc, { r: 0.09, open: 'y', fade: 0 });
  for (const s of [-1, 1]) { k.box(0.8, 0.54, 0.2, [dk, SOFA], x + 0.0, 0.12, zc + s * (len / 2 - 0.1), { r: 0.075, open: 'y', fade: 0 }); }
  for (const z of [za, zb]) { const o = z === za ? 0.03 : -0.03; n.box(0.62, 0.14, 0.82, SEAT, x - 0.08, 0.3, z + o, { r: 0.05, open: 'y', fade: 0 }); n.box(0.16, 0.44, 0.8, lighter(SEAT, 0.1), x + 0.15, 0.42, z + o, { r: 0.05, open: 'yXzZ'.slice(0, 2), fade: 0.12 }); }
  if (pillow !== null) n.box(0.12, 0.3, 0.3, pillow, x + 0.02, 0.45, za - 0.3, { r: 0.05, rz: -0.3, ry: 0.35, fade: 0.1 });
  n.box(0.56, 0.07, len - 0.4, TONE.woodDark, x, 0.014, zc, { r: 0, open: 'yY' });
}
/** Leafy plant in a round pot; s = its width. */
function pot(n, x, z, s, c, y = 0.014) {
  n.lathe([[s * 0.3, 0], [s * 0.42, s * 0.6], [s * 0.42, s * 0.68, 0.015], [0, s * 0.62]], [darker(c, 0.18), c], x, y, z, { seg: 8 });
  const big = s > 0.4, b = (dx, dy, dz, r, d) => n.ball(r * s, r * s * 0.9, r * s, [0x2f7d54, 0x7cc47a], x + dx * s, y + dy * s, z + dz * s, { detail: d, fade: 0 });
  b(0, 1.08, 0, 0.5, 1); if (big) { b(0.36, 0.98, 0.12, 0.34, 0); b(0.02, 1.5, -0.05, 0.33, 0); }
}
/** Small round table with something on it. */
function sideTable(k, n, x, z, y = 0.5) { n.cyl(0.05, 0.05, y, TONE.iron, x, 0.02, z, { seg: 6, r: 0 }); n.cyl(0.16, 0.18, 0.03, TONE.iron, x, 0.014, z, { seg: 9, r: 0 }); k.cyl(0.29, 0.29, 0.05, TONE.woodLight, x, y, z, { seg: 11, r: 0 }); }

function shell({ k, n, g, glass, sheet }, tier) {
  const trim = TONE.coral, shades = [ground({ h: 0.6, k: 0.2 }), under({ y: H, h: 0.4, k: 0.14 }), corner({ axis: 'x', at: W.minX, r: 1.1, k: 0.26, to: W.minZ + 0.4 }), corner({ axis: 'x', at: W.maxX, r: 1.1, k: 0.26, to: W.minZ + 0.4 }), corner({ axis: 'z', at: W.minZ, r: 1.1, k: 0.26, to: W.minX + 0.2 }), corner({ axis: 'z', at: W.minZ, r: 1.1, k: 0.26, from: W.maxX - 0.2 }), ...SCONCES.map((l) => lamp({ x: l.x, y: l.y + 0.1, z: l.z + 0.25, r: 1.7, k: 0.7 }))];
  const frames = { back: [0, 0, W.minZ, 0], left: [W.minX, 0, 0, R90], right: [W.maxX, 0, 0, -R90] };
  const inFrame = (f, fn) => { for (const s of [k, n, g]) s.push(...frames[f]); fn(); for (const s of [k, n, g]) s.pop(); };
  for (const f of ['back', 'left', 'right']) inFrame(f, () => {
    const side = f !== 'back', x0 = side ? (f === 'left' ? -W.maxZ : W.minZ) : W.minX, x1 = side ? (f === 'left' ? -W.minZ : W.maxZ) : W.maxX, p = [[x0, 0], [x1, 0]];
    core(k, { x0: side ? x0 : x0 - T, x1: side ? x1 : x1 + T, y1: H, t: T, c: TONE.tealDeep });
    n.shaded(shades, () => { battenWall(n, { x0, x1, y1: 1.0, c: WOOD, pitch: 1.5, depth: 0.04, ys: [0.1, 0.45, 1.0] }); plasterWall(n, { x0, x1, y0: 1.0, y1: H, ys: [1.0, 1.8, H], c: UPPER, step: 1.7 }); plinth(n, p, darker(WOOD, 0.4), { h: 0.14, out: 0.055, step: 3 }); band(n, p, lighter(WOOD, 0.25), { y: 0.97, h: 0.08, out: 0.08, step: 3 }); });
    if (side) {
      n.at(0, 0, 0.02, 0, () => { for (const z of f === 'left' ? [-1.6, -7.6] : [-8.2, -1.9]) windowSet(n, { x: f === 'left' ? -z : z, y: 1.3, w: 1.5, h: 0.86, cols: 1, c: 0xe9dcc0, sill: false }); });
      n.at((x0 + x1) / 2, 0, -T, Math.PI, () => n.shaded(ground({ h: 1.2, k: 0.32 }), () => { const h = (x1 - x0) / 2; plasterWall(n, { x0: -h, x1: h, y1: H, c: TONE.tealDeep, step: 2 }); plinth(n, [[-h, 0], [h, 0]], darker(TONE.tealDeep, 0.4), { h: 0.28, out: 0.07 }); }));
    }
  });
  coping(k, [[W.maxX + T, W.maxZ - 0.3], [W.maxX + T, W.minZ - T], [W.minX - T, W.minZ - T], [W.minX - T, W.maxZ - 0.3]], trim, { y: H, t: T, h: 0.16, over: 0.08, r: 0.06 });
  // corner posts of the front, with a lamp
  for (const s of [-1, 1]) { const x = s < 0 ? W.minX - T / 2 : W.maxX + T / 2; k.box(0.56, H + 0.22, 0.56, [TONE.tealDeep, TONE.teal], x, 0, W.maxZ - 0.12, { r: 0.09, open: 'y', fade: 0.15 }); n.box(0.7, 0.13, 0.7, trim, x, H + 0.2, W.maxZ - 0.12, { r: 0.05 }); n.cyl(0.13, 0.15, 0.05, TONE.steelDark, x, H + 0.32, W.maxZ - 0.12, { seg: 9, r: 0 }); g.ball(0.17, 0.17, 0.17, [0xffc95a, 0xffeaa4], x, H + 0.5, W.maxZ - 0.12, { detail: 1, fade: 0 }); }
  // glass front: low sill, slim posts, top rail; the door's leaves stand open behind it
  for (const [a, b] of [[XS[0], XS[1]], [XS[2], XS[3]]]) {
    const w = b - a, m = (a + b) / 2, c = 0xf3ead8; n.box(w, 0.2, 0.12, [darker(WOOD, 0.3), WOOD], m, 0, ZF, { r: 0.02, open: 'y' }); k.box(w, 0.07, 0.09, c, m, H - 0.08, ZF, { r: 0.025 });
    for (let i = 1, q = Math.round(w / 1.7); i < q; i++) n.box(0.06, H - 0.26, 0.07, c, a + (i * w) / q, 0.19, ZF, { r: 0, open: 'yY' });
    glass.box(w - 0.04, H - 0.3, 0.02, 0xffffff, m, 0.2, ZF, { r: 0, open: 'yYxX' });
  }
  for (const s of [-1, 1]) { k.box(0.14, H + 0.02, 0.16, trim, DOOR + s * DW / 2, 0, ZF, { r: 0.045, open: 'y' }); glass.box(0.84, 2.25, 0.03, 0xffffff, DOOR + s * (DW / 2 + 0.45), 0.05, ZF - 0.12, { r: 0, open: 'y' }); n.box(0.05, 0.4, 0.05, TONE.mustard, DOOR + s * (DW / 2 + 0.12), 0.85, ZF - 0.12, { r: 0.015 }); }
  k.box(DW + 0.3, 0.2, 0.22, trim, DOOR, H - 0.1, ZF, { r: 0.06 });
  // wall lamps, pictures, clock
  for (const l of SCONCES) { n.box(0.1, 0.16, 0.08, TONE.mustardDeep, l.x, l.y - 0.02, W.minZ + 0.04, { r: 0.02 }); g.lathe([[0.075, 0], [0.13, 0.2], [0, 0.2]], [0xffc968, 0xfff1c4], l.x, l.y + 0.06, W.minZ + 0.15, { seg: 7, fade: 0 }); }
  for (const [x, name] of [[CX + 0.8, 'pic0'], [CX + 2.7, 'pic1']]) { n.box(1.0, 0.72, 0.05, 0xf3ead8, x, 1.5, W.minZ + 0.03, { r: 0.02, open: 'z' }); sheet.face(name, 0.86, 0.58, n, x, 1.86, W.minZ + 0.062, { bright: 1.1 }); }
  n.drum(0.23, 0.07, TONE.cream, 12.15 + (tier >= 2 ? 1.6 : 0), 2.05, W.minZ + 0.04, { axis: 'z', seg: 13, r: 0 });
  { const x = 12.15 + (tier >= 2 ? 1.6 : 0); n.box(0.035, 0.15, 0.02, TONE.navy, x, 2.05, W.minZ + 0.085, { r: 0 }); n.box(0.11, 0.035, 0.02, TONE.navy, x + 0.045, 2.04, W.minZ + 0.087, { r: 0 }); }
  // sign on the back wall
  const y = H + 0.4, z = W.minZ - T / 2; for (const d of [-1.5, 1.5]) k.box(0.14, 0.6, 0.14, TONE.steelDark, CX + d, H + 0.1, z, { r: 0.03, open: 'yY' });
  for (const s of [k, n, g]) s.push(CX, y, z, 0, 1, -0.2);
  signBoard(k, g, { w: 4.5, h: 1.12, depth: 0.2, r: 0.26, rim: 0.12, c: tier >= 2 ? TONE.navyDeep : TONE.tealDeep, rimC: tier >= 2 ? 0xe2ab26 : trim, bulbs: tier >= 2 ? 18 : 0, bulbR: 0.055 }); sheet.face('sign', 4.24, 0.86, k, 0, 0.56, 0.114, { bright: 1.12 });
  for (const s of [k, n, g]) s.pop();
}
function furniture({ k, n, g, sheet }, tier) {
  for (const x of cols) for (let i = 0; i < 6; i += 2) sofa(k, n, x, zs[i], zs[i + 1], [TONE.mustard, null, 0x4fa7a0][i / 2]);
  cols.forEach((x, i) => {                                                                          // ends of the rows: lamp behind, plant or magazines in front
    sideTable(k, n, x + 0.05, zs[5] + 1.0); if (i) { n.box(0.3, 0.03, 0.22, TONE.coral, x + 0.03, 0.55, zs[5] + 1.0, { r: 0, ry: 0.3 }); n.box(0.28, 0.03, 0.2, TONE.mustard, x + 0.06, 0.58, zs[5] + 0.98, { r: 0, ry: -0.2 }); } else { pot(n, x + 0.05, zs[5] + 1.0, 0.34, TONE.cream, 0.55); }
  });
  { const x = cols[1] + 0.05, z = zs[0] - 0.88; n.cyl(0.17, 0.19, 0.04, TONE.iron, x, 0.014, z, { seg: 10 }); n.cyl(0.022, 0.022, 1.3, TONE.iron, x, 0.05, z, { seg: 5, r: 0 }); g.lathe([[0.24, 0], [0.15, 0.28], [0, 0.28]], [0xffd98c, 0xfff3d0], x, 1.3, z, { seg: 12, fade: 0 }); }
  // reception: a desk along the west wall beside the tip tray, round corners, till and bell
  const dx = (W.minX + tt.x - 0.36) / 2 + 0.12, dw = tt.x - 0.36 - W.minX - 0.3, z0 = tt.z - 1.0, z1 = Math.min(tt.z + 0.75, W.maxZ - 0.45), dz = (z0 + z1) / 2, dl = z1 - z0;
  k.box(dw, 0.92, dl, [darker(WOOD, 0.25), WOOD], dx, 0, dz, { r: 0.08, open: 'y', fade: 0.1 }); n.box(dw + 0.1, 0.08, dl + 0.1, 0xf3ead8, dx, 0.92, dz, { r: 0.035 }); n.box(0.05, 0.12, dl - 0.2, TONE.mustard, dx + dw / 2 + 0.01, 0.55, dz, { r: 0.015, open: 'x' });
  n.at(dx - 0.05, 1.0, dz - 0.4, R90, () => { n.box(0.44, 0.06, 0.24, TONE.iron, 0, 0, 0.05, { r: 0.015 }); n.box(0.42, 0.3, 0.04, TONE.iron, 0, 0.08, -0.08, { r: 0.015, rx: -0.2 }); }); n.ball(0.075, 0.075, 0.075, 0xe2ab26, dx + 0.15, 1.0, dz + 0.3, { detail: 1, cut: -0.1 }); pot(n, dx - 0.18, dz + 0.52, 0.3, TONE.teal, 1.0);
  // snack machine and water cooler
  k.box(0.98, 1.84, 0.7, [darker(0xd8453c, 0.2), 0xd8453c], V.x, 0.02, W.minZ + 0.44, { r: 0.07, open: 'y', fade: 0 }); sheet.face('snacks', 0.86, 1.56, n, V.x, 1.0, W.minZ + 0.797, { bright: 1.25 }); n.box(0.6, 0.12, 0.03, 0x2b3037, V.x - 0.08, 0.17, W.minZ + 0.79, { r: 0, open: 'z' });
  k.box(0.36, 0.9, 0.36, 0xf0f1ec, V.x + 0.86, 0.02, W.minZ + 0.32, { r: 0.04, open: 'y' }); n.lathe([[0.1, 0], [0.15, 0.08, 0.04], [0.15, 0.34, 0.05], [0.05, 0.42], [0, 0.42]], [0x6fb8d8, 0xbfe6f4], V.x + 0.86, 0.92, W.minZ + 0.32, { seg: 11, fade: 0 }); n.box(0.1, 0.05, 0.05, 0x3b82c4, V.x + 0.81, 0.62, W.minZ + 0.51, { r: 0 }); n.box(0.1, 0.05, 0.05, 0xd8453c, V.x + 0.93, 0.62, W.minZ + 0.51, { r: 0 });
  // TV on its console, turned towards the sofas (the picture is a mesh of its own)
  const tw = tvW(tier); for (const s of [k, n]) s.push(W.minX + 0.36, 0, TV.z, TV_YAW);
  k.box(tw + 0.12, tw * 0.56 + 0.12, 0.07, 0x20262d, 0, 1.05, -0.045, { r: 0.03 }); n.box(0.2, 0.7, 0.06, TONE.iron, 0, 0.42, -0.08, { r: 0 }); for (const s of [k, n]) s.pop();
  k.box(0.4, 0.46, tw + 0.25, [darker(WOOD, 0.35), darker(WOOD, 0.15)], W.minX + 0.21, 0.02, TV.z, { r: 0.04, open: 'y' }); n.box(0.03, 0.28, tw - 0.1, darker(WOOD, 0.45), W.minX + 0.415, 0.12, TV.z, { r: 0, open: 'x' });
  // big plants in the free corners
  for (const [x, z] of [[W.maxX - 0.45, W.maxZ - 0.75], [W.maxX - 0.45, W.minZ + 0.45], ...(tier < 2 ? [[W.minX + 0.45, W.minZ + 0.45]] : [])]) { pot(n, x, z, 0.8, TONE.cream); castPlant(k, x, z, { s: 0.6, y: 0.4 }); }
  if (tier >= 2) return grand({ k, n, g, sheet });
  // level 1: a coffee corner against the east wall
  k.box(0.46, 0.88, 1.64, [darker(WOOD, 0.25), WOOD], W.maxX - 0.25, 0.02, BAR.z, { r: 0.05, open: 'y' }); n.box(0.5, 0.06, 1.7, 0xf3ead8, W.maxX - 0.26, 0.9, BAR.z, { r: 0.025 }); coffee(n, W.maxX - 0.24, 0.96, BAR.z - 0.35, 0.8); for (let i = 0; i < 4; i++) n.cyl(0.055, 0.045, 0.09, [0xffffff, TONE.coral][i % 2], W.maxX - 0.34 + (i % 2) * 0.16, 0.96, BAR.z + 0.25 + (i >> 1) * 0.18, { seg: 8, r: 0 });
}
/** Espresso machine, front to the west. */
function coffee(n, x, y, z, s = 1) { n.at(x, y, z, -R90, () => { n.box(0.72, 0.4, 0.4, [0xb03c30, 0xd8584a], 0, 0.06, 0, { r: 0.07 }); n.box(0.74, 0.06, 0.42, 0xdfe5e8, 0, 0.43, 0, { r: 0.025 }); n.box(0.66, 0.05, 0.2, 0xb4bfc7, 0, 0, 0.18, { r: 0.015, open: 'y' }); for (const q of [-0.18, 0.18]) { n.box(0.1, 0.07, 0.12, 0x2b3037, q, 0.2, 0.22, { r: 0.015 }); n.cyl(0.05, 0.04, 0.08, 0xffffff, q, 0.05, 0.22, { seg: 8, r: 0 }); } }, s); }
function grand({ k, n, g, sheet }) {
  // espresso bar: rounded counter with a light top, brass rail, three stools; back shelf on the wall
  const x = BAR.x - 0.15, len = 3.0;
  k.box(0.58, 1.0, len, [darker(TONE.navy, 0.35), TONE.navy], x, 0.02, BAR.z, { r: 0.08, open: 'y', fade: 0.1 }); n.box(0.74, 0.08, len + 0.14, 0xf6efe0, x - 0.04, 1.01, BAR.z, { r: 0.035 }); n.tube([[x - 0.4, 0.22, BAR.z - len / 2 + 0.2], [x - 0.4, 0.22, BAR.z + len / 2 - 0.2]], 0.025, 0xe2ab26, 0, 0, 0, { sides: 5 });
  coffee(n, x + 0.02, 1.09, BAR.z - 0.85); n.lathe([[0.15, 0], [0.22, 0.03, 0.01], [0.2, 0.03]], TONE.mustard, x - 0.05, 1.09, BAR.z + 0.15, { seg: 11 }); for (const [a, b] of [[-0.07, 0.03], [0.07, 0.06], [0, -0.08]]) n.ball(0.065, 0.045, 0.055, 0xd18a45, x - 0.05 + a, 1.15, BAR.z + 0.15 + b, { detail: 0 });
  n.lathe([[0.12, 0], [0.16, 0.05], [0.16, 0.28, 0.05], [0, 0.32]], 0xcfe9f0, x, 1.09, BAR.z + 0.95, { seg: 11, fade: 0 }); n.cyl(0.11, 0.11, 0.1, 0xe98769, x, 1.14, BAR.z + 0.95, { seg: 9, r: 0 });
  for (const z of [-1.0, 0, 1.0]) { const sx = x - 0.72; n.cyl(0.17, 0.19, 0.03, TONE.iron, sx, 0.014, BAR.z + z, { seg: 10, r: 0 }); n.cyl(0.03, 0.03, 0.62, 0xe2ab26, sx, 0.04, BAR.z + z, { seg: 6, r: 0 }); k.lathe([[0.15, 0], [0.19, 0.03, 0.03], [0.19, 0.1, 0.03], [0, 0.11]], SOFA, sx, 0.66, BAR.z + z, { seg: 11, open: '' }); }
  k.box(0.26, 0.86, 2.6, [darker(WOOD, 0.3), darker(WOOD, 0.1)], W.maxX - 0.14, 0.02, BAR.z, { r: 0.03, open: 'y' }); for (const y of [1.35, 1.8]) { n.box(0.24, 0.05, 2.4, lighter(WOOD, 0.2), W.maxX - 0.14, y, BAR.z, { r: 0.015 }); for (let i = 0; i < 7; i++) n.cyl(0.05, 0.055, 0.2 + ((i * 3) % 4) * 0.03, [TONE.coral, 0xffffff, TONE.mustard, 0x4fa7a0][(i + (y > 1.5 ? 1 : 0)) % 4], W.maxX - 0.14, y + 0.05, BAR.z - 1.0 + i * 0.33, { seg: 7, r: 0 }); }
  // aquarium: cabinet, sand, plants, stones, lid with a lamp
  k.box(2.02, 0.74, 0.56, [darker(TONE.navy, 0.35), TONE.navy], AQ.x, 0.02, AQ.z, { r: 0.05, open: 'y' }); n.box(1.9, 0.08, 0.46, 0xe6cf9a, AQ.x, 0.76, AQ.z, { r: 0.02, open: 'y' }); k.box(2.06, 0.1, 0.6, TONE.navyDeep, AQ.x, 1.57, AQ.z, { r: 0.04 }); g.box(1.8, 0.02, 0.36, 0xd8f7ff, AQ.x, 1.552, AQ.z, { r: 0 });
  n.box(1.92, 0.76, 0.03, [0x2f86a8, 0x7fd0e4], AQ.x, 0.8, AQ.z - 0.24, { r: 0, open: 'z', fade: 0 }); for (const s of [-1, 1]) for (const q of [-1, 1]) n.box(0.05, 0.82, 0.05, TONE.navyDeep, AQ.x + s * 0.98, 0.76, AQ.z + q * 0.255, { r: 0 });
  for (const [a, b, h] of [[-0.75, -0.05, 0.4], [-0.62, 0.05, 0.28], [0.5, -0.08, 0.46], [0.66, 0.04, 0.3]]) n.box(0.09, h, 0.05, [0x2f8a5e, 0x6cc78a], AQ.x + a, 0.84, AQ.z + b, { r: 0.02, taper: 0.5, rz: a * 0.12 }); n.ball(0.16, 0.12, 0.12, 0x8a97a0, AQ.x + 0.05, 0.86, AQ.z, { detail: 1, cut: -0.2 });
  // arcade cabinet, screen to the east
  for (const s of [k, n, g]) s.push(AR.x, 0, AR.z, R90);
  k.extrude([[-0.36, 0, 0.05], [0.34, 0, 0.05], [0.34, 0.92, 0.04], [0.12, 1.06, 0.03], [0.06, 1.66, 0.04], [0.3, 1.74, 0.04], [0.3, 1.98, 0.06], [-0.36, 1.98, 0.06]].map(([a, b, r]) => [a, b, r]), 0.72, 0x7b48bd, 0.36, 0.02, 0, { ry: -R90, back: true, bevel: 0.03 });
  n.at(0, 1.0, 0.24, 0, () => { n.box(0.62, 0.04, 0.22, 0x2b3037, 0, 0, 0, { r: 0.01 }); n.cyl(0.015, 0.015, 0.1, TONE.steel, -0.14, 0.03, 0, { seg: 5, r: 0 }); n.ball(0.04, 0.04, 0.04, TONE.coral, -0.14, 0.15, 0, { detail: 0 }); for (let i = 0; i < 3; i++) n.cyl(0.028, 0.028, 0.03, [TONE.mustard, TONE.coral, 0x4fd1a5][i], 0.04 + i * 0.09, 0.035, 0, { seg: 7, r: 0 }); }, 1, 0.55);
  sheet.face('arcade', 0.64, 0.19, n, 0, 1.87, 0.318, { bright: 1.4 }); for (const s of [k, n, g]) s.pop();
}

// ------------------------------------------------------------------ drawn faces
const picture = (key, w, h, draw) => part2(key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const texs = new Map(), part2 = (key, fn) => { let t = texs.get(key); if (!t) texs.set(key, t = fn()); return t; };
const tvTex = () => picture('tv', 256, 144, (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4aa35c' : '#419552'; g.fillRect((i * w) / 8, 0, w / 8, h); }
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, h - 14); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 24, 0, 7); g.stroke();
  for (const [x, y, c] of [[80, 62, '#ff5a5f'], [104, 96, '#ff5a5f'], [172, 70, '#3f8fe0'], [150, 104, '#3f8fe0'], [200, 48, '#3f8fe0'], [132, 58, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(16,26,36,0.75)'; g.beginPath(); g.rect(10, 10, 92, 24); g.fill(); g.fillStyle = '#ffffff'; g.font = `700 17px ${FONT}`; g.fillText('HBR 2-1 FER', 15, 28);
});
const arcadeTex = () => picture('arcade', 128, 96, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#3a2a6b'); f.addColorStop(0.4, '#ff8a5c'); f.addColorStop(0.41, '#2f7d54'); f.addColorStop(1, '#3f9c67'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.fillStyle = '#4a5160'; g.beginPath(); g.moveTo(58, 40); g.lineTo(70, 40); g.lineTo(122, h); g.lineTo(6, h); g.fill(); g.fillStyle = '#ffe08c'; for (let i = 0; i < 4; i++) g.fillRect(62 - i, 46 + i * 13, 4 + i * 2, 7); g.fillStyle = '#e5484d'; g.fillRect(48, 72, 30, 17); g.fillStyle = '#bfe8f5'; g.fillRect(53, 75, 20, 6);
});
function drawFaces(sheet, tier) {
  sheet.cell('sign', 1010, 205, (g, w, h) => { const c = tier >= 2 ? TONE.navyDeep : TONE.tealDeep; g.fillStyle = css(c); g.fillRect(0, 0, w, h); lettering(g, tier >= 2 ? 'GRAND LOUNGE' : 'HARBOR LOUNGE', w / 2 - 3, h / 2 + 2, { size: 150, maxW: w - 90, fill: tier >= 2 ? 0xffe39a : 0xfff3dc, block: TONE.coral, depth: 8, line: darker(c, 0.4), lineW: 5 }); });
  sheet.cell('snacks', 210, 380, (g, w, h) => {
    g.fillStyle = css(0xd8453c); g.fillRect(0, 0, w, h); lettering(g, 'SNACKS', w / 2, 30, { size: 46, fill: TONE.cream, block: null, shine: false }); g.fillStyle = '#22303b'; g.fillRect(12, 58, 146, 262); g.fillStyle = '#dff3fa'; g.fillRect(18, 64, 134, 250);
    for (let r = 0; r < 5; r++) { for (let i = 0; i < 4; i++) { g.fillStyle = css([TONE.coral, TONE.mustard, 0x3b82c4, 0x55a96b, 0x8e5bd1][(i * 2 + r) % 5]); g.beginPath(); g.rect(24 + i * 32, 72 + r * 48, 24, 36); g.fill(); } g.fillStyle = '#8fa8b5'; g.fillRect(18, 110 + r * 48, 134, 5); }
    g.fillStyle = '#22303b'; g.fillRect(168, 80, 30, 24); g.fillStyle = '#6dff8a'; g.fillRect(172, 85, 22, 6); for (let i = 0; i < 6; i++) { g.fillStyle = css(TONE.cream); g.fillRect(169 + (i % 2) * 15, 116 + (i >> 1) * 17, 12, 12); }
  });
  sheet.cell('pic0', 258, 174, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#f6c453'); f.addColorStop(0.55, '#f28a5e'); f.addColorStop(0.56, '#2a7f94'); f.addColorStop(1, '#1f5f78'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(180, 82, 30, 3.14, 0); g.fill(); g.fillStyle = '#2b3f50'; g.beginPath(); g.moveTo(50, 104); g.lineTo(130, 104); g.lineTo(114, 126); g.lineTo(64, 126); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(92, 34); g.lineTo(92, 98); g.lineTo(56, 98); g.fill(); });
  sheet.cell('pic1', 258, 174, (g, w, h) => { g.fillStyle = '#f3e2bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9c094'; g.fillRect(0, 118, w, 60); g.fillStyle = '#d8453c'; g.beginPath(); g.roundRect ? g.roundRect(48, 84, 162, 40, 16) : g.rect(48, 84, 162, 40); g.fill(); g.beginPath(); g.roundRect ? g.roundRect(84, 54, 84, 44, 18) : g.rect(84, 54, 84, 44); g.fill(); g.fillStyle = '#cdeaf2'; g.fillRect(94, 62, 30, 24); g.fillRect(130, 62, 28, 24); for (const x of [84, 174]) { g.fillStyle = '#2b3037'; g.beginPath(); g.arc(x, 124, 17, 0, 7); g.fill(); g.fillStyle = '#e8edf0'; g.beginPath(); g.arc(x, 124, 8, 0, 7); g.fill(); } });
  sheet.cell('arcade', 200, 60, (g, w, h) => { g.fillStyle = '#4a2a80'; g.fillRect(0, 0, w, h); lettering(g, 'BAY RACER', w / 2, h / 2 + 1, { size: 38, maxW: w - 14, fill: 0xffe08c, block: TONE.coral, depth: 2, shine: false }); });
}
function building(group, tier) {
  const k = new Sculpt({ shades: [undersides(), ground({ h: 0.5, k: 0.12 })] }), n = new Sculpt({ shades: [undersides()] }), g = new Sculpt(), glass = new Sculpt(), sheet = new SignSheet(1024, 1024), all = { k, n, g, glass, sheet };
  group.add(floor(tier)); drawFaces(sheet, tier); shell(all, tier); furniture(all, tier);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
  glass.build(group, clearMat, { cast: false, receive: false }); group.children[group.children.length - 1].renderOrder = 3;
}
const fishGeo = () => part('lounge|fish', (k) => { k.ball(0.085, 0.055, 0.035, 0xffffff, 0, 0, 0, { detail: 1, fade: 0.3 }); k.at(-0.075, 0, 0, 0, () => k.flat([[0, 0], [-0.07, 0.06], [-0.07, -0.06]], 0xe8e8e8, 0, 0, 0, { r: 0 }), 1, R90); k.at(-0.075, 0, 0, Math.PI, () => k.flat([[0, 0], [0.07, -0.06], [0.07, 0.06]], 0xe8e8e8, 0, 0, 0, { r: 0 }), 1, R90); }, []);
const waterMat = new THREE.MeshLambertMaterial({ color: 0x4fb3d9, transparent: true, opacity: 0.3, depthWrite: false });
const waterGeo = new THREE.BoxGeometry(1.88, 0.7, 0.42), fishMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const FISH = [0xff8a3a, 0xffcf52, 0x5ab6f0].map((c) => new THREE.Color(c));

export function createLoungeAnnex(tier = 1) {
  tier = Math.max(1, Math.min(2, tier | 0 || 1));
  const group = new THREE.Group(), tw = tvW(tier);
  group.userData.world = true;
  group.userData.centre = centreOf(PROPERTIES.lounge.plot);
  group.add(stamp('lounge|' + tier, (g) => building(g, tier)));
  const tvMat = new THREE.MeshBasicMaterial({ map: tvTex(), toneMapped: false }), screen = new THREE.Mesh(new THREE.PlaneGeometry(tw, tw * 0.56), tvMat);
  screen.rotation.y = TV_YAW; screen.position.set(W.minX + 0.36 + Math.sin(TV_YAW) * 0.006, 1.05 + 0.06 + tw * 0.28, TV.z + Math.cos(TV_YAW) * 0.006); group.add(screen);
  let fish = null, arcMat = null; const m4 = new THREE.Matrix4(), rot = [new THREE.Matrix4(), new THREE.Matrix4().makeRotationY(Math.PI)];
  if (tier >= 2) {
    fish = new THREE.InstancedMesh(fishGeo(), fishMat, 7); for (let i = 0; i < 7; i++) fish.setColorAt(i, FISH[i % 3]); rowSeen(fish); group.add(fish);
    const water = new THREE.Mesh(waterGeo, waterMat); water.position.set(AQ.x, 1.2, AQ.z); water.renderOrder = 2; group.add(water);
    arcMat = new THREE.MeshBasicMaterial({ map: arcadeTex(), toneMapped: false }); const as = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.48), arcMat); as.position.set(AR.x + 0.108, 1.36, AR.z); as.rotation.set(0, R90, 0); as.rotateX(-0.1); group.add(as);
  }
  const solids = [], box = (a, b, c, d) => solids.push({ minX: a, maxX: b, minZ: c, maxZ: d });
  box(W.minX - T, W.maxX + T, W.minZ - T, W.minZ); box(W.minX - T, W.minX, W.minZ - T, W.maxZ); box(W.maxX, W.maxX + T, W.minZ - T, W.maxZ);
  for (let i = 0; i < 4; i += 2) box(XS[i], XS[i + 1], ZF - 0.1, ZF + 0.1);
  box(W.minX, tt.x - 0.36, tt.z - 1.05, Math.min(tt.z + 0.8, W.maxZ - 0.4)); box(V.x - 0.55, V.x + 1.2, W.minZ, W.minZ + 0.85); box(W.minX, W.minX + 0.45, TV.z - tw / 2 - 0.2, TV.z + tw / 2 + 0.2);
  if (tier >= 2) { box(BAR.x - 0.5, W.maxX, BAR.z - 1.6, BAR.z + 1.6); box(AQ.x - 1.05, AQ.x + 1.05, W.minZ, AQ.z + 0.3); box(W.minX, AR.x + 0.42, AR.z - 0.42, AR.z + 0.42); } else box(W.maxX - 0.5, W.maxX, BAR.z - 0.85, BAR.z + 0.85);
  group.userData.solids = solids;
  let t = Math.random() * 10;
  function update(dt = 0.016) {
    t += dt;
    tvMat.color.setScalar(0.82 + 0.18 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1)));
    if (!fish) return;
    arcMat.color.setScalar(0.75 + 0.25 * Math.abs(Math.sin(t * 5.1)));
    for (let i = 0; i < 7; i++) {                                                                  // the fish swim from end to end and turn round
      const a = t * (0.35 + (i % 3) * 0.12) + i * 1.7, r = rot[Math.cos(a) > 0 ? 0 : 1];
      fish.setMatrixAt(i, m4.copy(r).setPosition(AQ.x + Math.sin(a) * 0.8, 0.95 + (i % 4) * 0.13 + Math.sin(t * 2 + i * 1.7) * 0.03, AQ.z - 0.1 + (i % 3) * 0.1));
    }
    fish.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group, update, _anim: [], _tier: tier };
}
