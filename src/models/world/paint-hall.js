// Paint hall "Spray Bay" (WORLD coordinates; every position from PAINT / PAINT.decor): a white, bright shop whose only strong colours are the
// eight paints: a colour block on the wall top and a name plate over each tank, a ring of its colour on the floor. This file: shell, floors,
// drawn faces, moving bits, solids. paint-lab.js: colour lab, painters' corner, waiting shelter. paint-yard.js: stacks and plant yard.
import * as THREE from 'three';
import { PAINT, PAINT_COLORS, PROPERTIES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { ground, corner, undersides, under } from './shade.js';
import { plasterWall, battenWall, core, band, plinth, coping } from './walls.js';
import { globeLamp, signBoard } from './fittings.js';
import { floorSheet } from './ground.js';
import { SignSheet, lettering } from './signs.js';
import { stamp, piece, clearMat, LAMP, centreOf } from './home-kit.js';
import { buildLab, buildCorner, buildForecourt, drawLabFaces, labDoorGeo, labDoorGlassGeo, LAB_DOOR_X, LAB_STOOL_DZ } from './paint-lab.js';
import { buildYard, compressorGeo, compressorFanGeo, stackFanGeo, runLampGeo, YARD_Y } from './paint-yard.js';

const W = PAINT.walls, H = W.height, T = W.thickness, PD = PAINT.decor, LB = PD.colourLab, R90 = Math.PI / 2, F = PAINT.forecourt;
const PAINTS = Object.entries(PAINT.stations).map(([id, s]) => ({ id, ...s, ...PAINT_COLORS[id] }));
const UPPER = 0xf4f1e8, LOWER = 0x9fb6c1, SKIRT = 0x5b7382, SLAB = 0xdde3e4, LANE = 0xbcd8d2, BAY = 0xb4c4cc, LINE = TONE.mustard, WHITE = TONE.paint;
/** Block and plate colour: white and black paint need an edge that shows on a white wall. */
const strong = (p) => (p.id === 'white' ? 0xffffff : p.hex);

// ------------------------------------------------------------------ floors
function hallFloor() {
  return floorSheet({ x0: W.minX, x1: W.maxX, z0: W.minZ, z1: W.maxZ, y: 0.014, ppm: 95 }, (p) => {
    p.slabs(W.minX, W.maxX, W.minZ, W.maxZ, 3.06, 3.15, SLAB, { vary: 0.16, joint: 0.04, jointA: 0.13, cloud: 0.03, seed: 61 });
    // walkway between tanks and booths
    const a = PAINT.staffLaneZ - 0.95, b = PAINT.staffLaneZ + 0.42;
    p.fill(W.minX, W.maxX, a, b, LANE, 0.9); for (const z of [a, b - 0.09]) p.fill(W.minX, W.maxX, z, z + 0.09, WHITE, 0.95);
    // a ring of its colour for every tank, owned or not
    for (const s of PAINTS) { const c = s.id === 'white' ? 0xffffff : s.hex; p.rr(s.x - 1.02, s.x + 1.02, s.z - 0.7, s.z + 0.68, 0.24, mix(c, SLAB, 0.72)); p.frame(s.x - 1.02, s.x + 1.02, s.z - 0.7, s.z + 0.68, 0.24, 0.1, c); if (s.id === 'white') p.frame(s.x - 1.09, s.x + 1.09, s.z - 0.77, s.z + 0.75, 0.3, 0.035, 0x9fb2bc); }
    // booths: a bay with its number, tracks in and out
    PAINT.bays.forEach((q, i) => {
      const x0 = q.x - 2.1, x1 = q.x + 2.1, z0 = PAINT.boothZ[0] + 0.02, z1 = PAINT.boothZ[1] + 0.98;
      p.rr(x0, x1, z0, z1, 0.32, BAY, 0.75); p.frame(x0, x1, z0, z1, 0.32, 0.1, LINE);
      p.rr(q.x - 0.42, q.x + 0.42, z1 - 0.05, z1 + 0.56, 0.16, LINE); p.text(String(i + 1), q.x, z1 + 0.26, 0.6, TONE.navy);
      p.track([[q.x, W.maxZ], [q.x, z1 - 0.2]], { a: 0.05, gauge: 1.2, w: 0.18 });
    });
    // colour lab: small mint and white tiles
    p.fill(LB.minX, W.maxX, LB.minZ, W.maxZ, 0xf1f4ee); for (let i = 0; i * 0.6 < W.maxX - LB.minX; i++) for (let j = 0; j * 0.6 < W.maxZ - LB.minZ; j++) if ((i + j) % 2) p.fill(LB.minX + i * 0.6, Math.min(W.maxX, LB.minX + i * 0.6 + 0.6), LB.minZ + j * 0.6, Math.min(W.maxZ, LB.minZ + j * 0.6 + 0.6), 0xd3e6df);
    p.edge('n', LB.minX, W.maxX, LB.minZ, W.maxZ, 1.2, 0.3); p.edge('e', LB.minX, W.maxX, LB.minZ, W.maxZ, 0.9, 0.28);
    // drain across the open front
    p.rr(W.minX + 0.1, LB.minX - 0.12, W.maxZ - 0.36, W.maxZ - 0.12, 0.08, 0x6d7f8a); for (let x = W.minX + 0.3; x < LB.minX - 0.3; x += 0.24) p.rr(x - 0.05, x + 0.05, W.maxZ - 0.32, W.maxZ - 0.16, 0.03, 0x46565f);
    p.grain(0.035);
    // light: the strip along the back wall, shade along walls and furniture
    p.edge('n', W.minX, W.maxX, W.minZ, W.maxZ, 1.0, 0.3); p.edge('w', W.minX, W.maxX, W.minZ, W.maxZ, 1.0, 0.28); p.edge('e', W.minX, W.maxX, W.minZ, LB.minZ, 1.0, 0.28);
    const I = 0x22384a;
    p.spot(W.minX + 0.25, (PD.lockers.z0 + PD.lockers.z1) / 2, 0.9, 1.4, I, 0.34); p.spot(PD.gunWash.x, PD.gunWash.z, 0.8, 0.6, I, 0.34); p.spot(PD.maskTrolley.x, PD.maskTrolley.z, 0.5, 0.8, I, 0.24); p.spot(PAINT.scrapBin.x, PAINT.scrapBin.z, 0.75, 0.75, I, 0.34);
  });
}
/** The forecourt in the garage lot's hand: warm slabs, one grey ribbon per lane, white boxes. */
function forecourtFloor() {
  const STONE = 0xe6ddcb, ROAD = 0xa3a3a6, eX = PAINT.carEntry[1].x, xX = PAINT.carExit[0].x, qz = PAINT.queueLaneZ, ez = PAINT.exitLaneZ, S = PAINT.queueSlots.map((s) => s.x), gap = 3.6, end = S[0] + gap / 2 + 0.2, start = PAINT.bays[0].x - 3.6, z1 = F.maxZ, Sh = PD.shelter;
  return floorSheet({ x0: F.minX, x1: F.maxX, z0: F.minZ, z1, y: 0.0145, ppm: 80 }, (p) => {
    p.slabs(F.minX, F.maxX, F.minZ, z1, 2.6, 2.45, STONE, { vary: 0.2, joint: 0.05, jointA: 0.17, cloud: 0.03, seed: 35 });
    const lane = (pts, w, c) => { const g = p.g; g.save(); g.strokeStyle = css(c); g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]); g.arcTo(...pts[1], ...pts[2], 1.05); g.lineTo(...pts[2]); g.stroke(); g.restore(); };
    for (const [w, c] of [[0.16, darker(STONE, 0.2)], [0, ROAD]]) { lane([[start, ez], [xX, ez], [xX, z1 + 1]], 2 + w, c); lane([[eX, z1 + 1], [eX, qz], [end - 0.5, qz]], 2 + w, c); p.rr(eX - 1 - w / 2, end + w / 2, qz - 1.2 - w / 2, qz + 1.2 + w / 2, 0.42, c); p.rr(start - 0.5 - w / 2, start + 2, ez - 1 - w / 2, ez + 1 + w / 2, 0.42, c); }
    for (const x of [eX, xX]) p.edge('s', x - 1, x + 1, z1 - 3, z1, 3, 0.2, 0x3d4350);
    for (const x of S) { p.rr(x - gap / 2 + 0.09, x + gap / 2 - 0.09, qz - 1.06, qz + 1.06, 0.26, lighter(ROAD, 0.28), 0.55); p.frame(x - gap / 2 + 0.09, x + gap / 2 - 0.09, qz - 1.06, qz + 1.06, 0.26, 0.09, WHITE, 0.95); for (const d of [0, 0.24]) p.line([[x + 1.08 + d, qz - 0.26], [x + 1.3 + d, qz], [x + 1.08 + d, qz + 0.26]], 0.09, LINE); }
    p.text('PAINT IN', (eX + S[S.length - 1] - gap / 2) / 2 + 0.35, qz, 0.5, WHITE, 0.95);
    for (const [x, zz] of [[eX, qz + 1.7], [xX, ez + 1.5]]) for (const s of [-1, 1]) p.line([[x + s * 0.9, zz], [x + s * 0.9, z1 - 0.42]], 0.08, WHITE, 0.95);
    p.arrow(eX, 9.9, '-z', 1.0, WHITE, 0.95); p.arrow(xX, 6.2, '+z', 1.2, WHITE, 0.95); p.text('EXIT', xX, 7.5, 0.42, WHITE, 0.95);
    const k = PAINT.pickupStop.x;
    for (const q of [-35.8, -31, -26.6]) p.arrow(q, ez, '+x', 1.1, WHITE, 0.9);
    p.rr(k - 1.72, k + 1.6, ez - 0.88, ez + 0.88, 0.22, lighter(ROAD, 0.28), 0.5); p.frame(k - 1.72, k + 1.6, ez - 0.88, ez + 0.88, 0.22, 0.09, LINE); p.text('PICK-UP', k - 0.05, ez, 0.5, WHITE, 0.95);
    // waiting deck under the shelter, planting along the street
    p.rr(Sh.minX - 0.12, Sh.maxX + 0.12, Sh.minZ - 0.12, Sh.maxZ + 0.12, 0.12, darker(TONE.wood, 0.3)); p.boards(Sh.minX, Sh.maxX, Sh.minZ, Sh.maxZ, 0.29, TONE.woodLight, { vary: 0.35, seed: 12 });
    p.edge('n', F.minX, F.maxX, F.minZ, z1, 0.5, 0.18); for (const q of PD.planters) p.spot(q.x, PD.planterZ + 0.1, 1.05, 0.5, 0x1c2a36, 0.32); p.spot(PD.prepDesk.x, PD.prepDesk.z, 0.55, 0.45, 0x1c2a36, 0.32);
    p.grain(0.045);
  });
}

// ------------------------------------------------------------------ shell
const FRAMES = { back: [0, 0, W.minZ, 0], left: [W.minX, 0, 0, R90], right: [W.maxX, 0, 0, -R90] };
function shell({ k, n, g, sheet }) {
  const shades = [ground({ h: 0.7, k: 0.2 }), under({ y: H, h: 0.4, k: 0.12 }), corner({ axis: 'x', at: W.minX, r: 1.2, k: 0.22, to: W.minZ + 0.4 }), corner({ axis: 'x', at: W.maxX, r: 1.2, k: 0.22, to: W.minZ + 0.4 }), corner({ axis: 'z', at: W.minZ, r: 1.2, k: 0.22, to: W.minX + 0.2 }), corner({ axis: 'z', at: W.minZ, r: 1.2, k: 0.22, from: W.maxX - 0.2 })];
  const inFrame = (name, fn) => { for (const s of [k, n, g]) s.push(...FRAMES[name]); fn(); for (const s of [k, n, g]) s.pop(); };
  for (const name of ['back', 'left', 'right']) inFrame(name, () => {
    const side = name !== 'back', x0 = side ? (name === 'left' ? -W.maxZ : W.minZ) : W.minX, x1 = side ? (name === 'left' ? -W.minZ : W.maxZ) : W.maxX, p = [[x0, 0], [x1, 0]];
    core(k, { x0: side ? x0 : x0 - T, x1: side ? x1 : x1 + T, y1: H, t: T, c: 0xd9d5c9 });
    n.shaded(shades, () => {
      plasterWall(n, { x0, x1, y1: 0.95, ys: [0.1, 0.4, 0.95], c: LOWER, step: 1.0 }); battenWall(n, { x0, x1, y0: 0.95, y1: H, c: UPPER, pitch: 2.5, depth: 0.03, ys: [0.95, 1.5, 2.2, H] });
      plinth(n, p, SKIRT, { h: 0.16, out: 0.05, step: 1.4 }); band(n, p, WHITE, { y: 0.9, h: 0.1, out: 0.075, step: 1.4 });
    });
    if (side) n.at((x0 + x1) / 2, 0, -T, Math.PI, () => n.shaded(ground({ h: 1.2, k: 0.3 }), () => { const h = (x1 - x0) / 2; plasterWall(n, { x0: -h, x1: h, y1: H, c: 0xe4dfd1, step: 2 }); plinth(n, [[-h, 0], [h, 0]], SKIRT, { h: 0.3, out: 0.07 }); }));
    g.box(side ? x1 - x0 - 1.6 : x1 - x0 - 0.8, 0.07, 0.06, 0xffffff, (x0 + x1) / 2 + (name === 'left' ? 0.5 : name === 'right' ? -0.5 : 0), H - 0.14, 0.07, { r: 0, fade: 0 });       // light strip under the wall top
  });
  // wall top: grey coping, and on it one long block per paint; over the back wall each stands above its tank
  coping(k, [[W.maxX + T, W.maxZ - 0.62], [W.maxX + T, W.minZ - T], [W.minX - T, W.minZ - T], [W.minX - T, W.maxZ - 0.62]], 0x55707f, { y: H, t: T, h: 0.1, over: 0.07, r: 0.04 });
  const block = (c, x, z, w, d) => n.box(w, 0.13, d, c, x, H + 0.07, z, { r: 0.05, open: 'y', fade: 0 });
  PAINTS.forEach((s) => block(strong(s), s.x, W.minZ - T / 2, 2.34, T - 0.06));
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const s = PAINTS[sd < 0 ? 3 - i : 4 + i]; block(strong(s), sd < 0 ? W.minX - T / 2 : W.maxX + T / 2, W.minZ + 1.35 + i * 2.75, T - 0.06, 2.55); }
  // front pillars with a ring of all colours round the lamp
  for (const sd of [-1, 1]) {
    const x = sd < 0 ? W.minX - T / 2 : W.maxX + T / 2, z = W.maxZ - 0.15, h = H + 0.3;
    k.box(0.86, h, 0.86, [0xd9d5c9, UPPER], x, 0, z, { r: 0.12, n: 2, open: 'y', fade: 0.15 }); n.box(0.92, 0.5, 0.92, 0x55707f, x, 0, z, { r: 0.05, open: 'y' });
    k.box(1.02, 0.15, 1.02, 0x55707f, x, h - 0.02, z, { r: 0.06 });
    PAINTS.forEach((s, i) => { const a = (i / 8) * Math.PI * 2; n.box(0.2, 0.07, 0.2, strong(s), x + Math.sin(a) * 0.36, h + 0.12, z + Math.cos(a) * 0.36, { r: 0.03, open: 'y', ry: a, fade: 0 }); });
    globeLamp(n, g, { x, y: h + 0.13, z, r: 0.22 });
  }
  n.box(W.maxX - W.minX, 0.04, 0.12, 0x8f9ca2, (W.minX + W.maxX) / 2, 0, W.maxZ + 0.02, { r: 0.015, open: 'y' });          // steel edge of the slab
  // back wall: name plates, the paint main with a stub to every tank, the blue air line round the hall
  PAINTS.forEach((s) => { n.box(2.12, 0.42, 0.05, 0x55707f, s.x, PLATE - 0.21, W.minZ + 0.045, { r: 0.02, open: 'z' }); sheet.face('p-' + s.id, 2.0, 0.32, n, s.x, PLATE, W.minZ + 0.078, { bright: 1.12 }); });
  const my = PD.manifoldY, mz = W.minZ + 0.12, first = PAINTS[0].x, last = PAINTS[7].x;
  n.tube([[first - 1.2, 0.05, mz], [first - 1.2, my, mz, 0.16], [last + 0.35, my, mz]], 0.055, TONE.steel, 0, 0, 0, { sides: 7 });
  for (const s of PAINTS) { n.drum(0.085, 0.16, darker(TONE.steel, 0.25), s.x, my, mz, { seg: 9, r: 0.012 }); n.drum(0.05, 0.12, TONE.steel, s.x, my, mz + 0.07, { axis: 'z', seg: 7, r: 0 }); n.box(0.05, 0.13, 0.05, 0xd8403a, s.x + 0.14, my + 0.03, mz + 0.02, { r: 0.012 }); }
  const ay = PD.airLineY - 0.02, q = 0.085;
  n.tube([[W.minX + q, ay, -1.4], [W.minX + q, ay, W.minZ + q, 0.12], [W.maxX - q, ay, W.minZ + q, 0.12], [W.maxX - q, ay, -4.2, 0.1], [W.maxX - q, 1.5, -4.2]], 0.032, 0x3b7dd8, 0, 0, 0, { sides: 6 });
  // sign on the back wall
  const S = PD.sign, z = W.minZ - T / 2, y = H + 0.34;
  for (const d of [-1.9, 1.9]) k.box(0.15, 0.6, 0.15, TONE.steelDark, S.x + d, H + 0.05, z, { r: 0.03, open: 'yY' });
  for (const s of [k, n, g]) s.push(S.x, y, z, 0, 1, -0.2);
  signBoard(k, g, { w: S.w, h: S.h, depth: 0.22, r: 0.3, rim: 0.12, c: WHITE, rimC: 0x33526a, lip: 0.05 }); sheet.face('sign', S.w - 0.26, S.h - 0.26, k, 0, S.h / 2, 0.124, { bright: 1.12 });
  for (const s of [k, n, g]) s.pop();
}
const PLATE = 2.02;

// ------------------------------------------------------------------ drawn faces
function drawFaces(sheet) {
  sheet.cell('sign', 1010, 214, (g, w, h) => {
    g.fillStyle = css(0xfdf9ee); g.fillRect(0, 0, w, h);
    // a spray gun and its fan of eight colours running behind the name
    PAINTS.forEach((p, i) => { const a = -0.1 + i * 0.0305; g.fillStyle = css(strong(p) === 0xffffff ? 0xdfe6ea : p.hex); g.beginPath(); g.moveTo(196, 88); g.lineTo(w, 88 + Math.tan(a) * (w - 196)); g.lineTo(w, 88 + Math.tan(a + 0.0305) * (w - 196)); g.fill(); });
    g.fillStyle = css(TONE.navy); g.beginPath(); g.roundRect(34, 74, 142, 38, 12); g.fill(); g.beginPath(); g.moveTo(36, 100); g.lineTo(82, 100); g.lineTo(60, 192); g.lineTo(14, 192); g.fill(); g.beginPath(); g.roundRect(112, 14, 58, 52, 10); g.fill(); g.fillRect(132, 60, 18, 20); g.fillRect(176, 82, 20, 22);
    g.strokeStyle = css(TONE.navy); g.lineWidth = 9; g.beginPath(); g.arc(96, 112, 22, 0.1, 2.2); g.stroke();
    lettering(g, 'SPRAY BAY', 604, 92, { size: 150, maxW: 760, fill: TONE.navy, block: 0xfdf9ee, depth: 6, line: 0xfdf9ee, lineW: 9, shine: false });
    lettering(g, 'PAINT & BODY', 604, 184, { size: 36, fill: TONE.coralDeep, block: null, line: 0xfdf9ee, lineW: 5, depth: 0, shine: false });
  });
  for (const p of PAINTS) sheet.cell('p-' + p.id, 251, 42, (g, w, h) => {
    const dark = ['red', 'blue', 'teal', 'black', 'purple'].includes(p.id); g.fillStyle = css(strong(p)); g.fillRect(0, 0, w, h);
    lettering(g, (p.premium ? '★ ' : '') + p.label.toUpperCase(), w / 2, h / 2 + 2, { size: 29, maxW: w - 20, fill: dark ? 0xffffff : TONE.navy, block: null, shine: false });
  });
  // mural on the east outer wall: eight waves of paint
  sheet.cell('mural', 1010, 190, (g, w, h) => {
    g.fillStyle = css(0xf4f1e8); g.fillRect(0, 0, w, h);
    PAINTS.filter((p) => p.id !== 'white').forEach((p, i) => { g.fillStyle = css(p.hex); g.beginPath(); g.moveTo(w, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, 34 + i * 23 + Math.sin(x / 95 + i * 0.32) * 20); g.lineTo(w, h); g.lineTo(0, h); g.fill(); });
  });
  drawLabFaces(sheet, PAINTS);
}
/** The mural hangs on the outer east wall, facing +x. */
const MURAL = { z0: -10, z1: 0, y0: 0.45, y1: 2.35 };

function building(group) {
  const sh = () => [undersides(), ground({ h: 0.6, k: 0.14 })], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: [undersides()] }), m = new Sculpt({ shades: sh() }), g = new Sculpt(), glass = new Sculpt(), sheet = new SignSheet(1024, 1024);
  group.add(hallFloor(), forecourtFloor());
  drawFaces(sheet);
  shell({ k, n, g, sheet });
  const all = { k, n: m, g, glass, sheet, PAINTS };
  buildYard(all); buildCorner(all); buildLab(all); buildForecourt(all);
  k.at(W.maxX + T + 0.012, (MURAL.y0 + MURAL.y1) / 2, (MURAL.z0 + MURAL.z1) / 2, R90, () => sheet.face('mural', MURAL.z1 - MURAL.z0, MURAL.y1 - MURAL.y0, k));
  k.build(group); n.build(group, undefined, { cast: false }); m.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false });
  sheet.build(group); glass.build(group, clearMat, { cast: false, receive: false }); group.children[group.children.length - 1].renderOrder = 3;
}

export function createPaintHall() {
  const group = new THREE.Group(), add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; };
  group.userData.world = true;
  group.userData.centre = centreOf(PROPERTIES.paint.plot);
  group.add(stamp('paint-hall', building));
  // moving parts: stack fans (extraction always runs), the compressor (runs about 7 s, rests about 12 s), the lab's sliding door
  const fans = PD.stacks.map((s) => add(piece(stackFanGeo()), s.x, PD.stackH - 0.25, s.z)), C = PD.compressor;
  const comp = add(piece(compressorGeo(), undefined, { cast: true, receive: true }), C.x, YARD_Y, C.z), cfan = add(piece(compressorFanGeo()), C.x, YARD_Y + 1.13, C.z - 0.2), runLamp = add(piece(runLampGeo(), LAMP.off), C.x + 0.3, YARD_Y + 1.02, C.z + 0.72);
  const door = new THREE.Group(); door.add(piece(labDoorGeo()), piece(labDoorGlassGeo(), clearMat, { order: 3 })); add(door, LB.minX + LAB_DOOR_X, 0, LB.doorZ);
  const travel = LB.doorW - 0.06;
  let t = 0, phase = 3 + Math.random() * 6, speed = 0, doorK = 0, doorWant = 0;
  function update(dt = 0.016) {
    t += dt;
    for (const f of fans) f.rotation.y += dt * 5.5;
    phase = (phase + dt) % 19;
    const running = phase < 7, j = running ? 0.0012 : 0;                      // 1-2 mm shudder while it runs
    speed += ((running ? 1 : 0) - speed) * Math.min(1, dt * 1.5); cfan.rotation.y += dt * 22 * speed;
    comp.position.x = C.x + Math.sin(t * 87) * j; comp.position.z = C.z + Math.cos(t * 73) * j * 0.7; runLamp.material = running ? LAMP.green : LAMP.off;
    if (doorK !== doorWant) { doorK = Math.max(0, Math.min(1, doorK + (doorWant > doorK ? dt / 0.32 : -dt / 0.45))); door.position.z = LB.doorZ + doorK * doorK * (3 - 2 * doorK) * travel; }
  }
  // ---- solids (world boxes): the same as ever, in the same order
  const solids = [], box = (a, b, c, d) => solids.push({ minX: a, maxX: b, minZ: c, maxZ: d }), about = (q, a, b, c, d) => box(q.x - a, q.x + b, q.z - c, q.z + d);
  box(W.minX - T, W.maxX + T, W.minZ - T, W.minZ); box(W.minX - T, W.minX, W.minZ - T, W.maxZ); box(W.maxX, W.maxX + T, W.minZ - T, W.maxZ);
  const hz = W.minZ - T - 0.325; for (const s of PD.stacks) box(s.x - 0.55, s.x + 0.85, hz - 0.36, W.minZ - T);
  about(C, 0.52, 0.52, 0.72, 0.75); about(PD.receiver, 0.34, 0.34, 0.92, 0.92); about(PD.dryer, 0.36, 0.36, 0.36, 0.36); about(PD.flammables, 0.56, 0.56, 0.31, 0.31);
  box(W.minX, W.minX + 0.47, PD.lockers.z0, PD.lockers.z1); about(PD.gunWash, 0.46, 0.46, 0.31, 0.33); about(PD.maskTrolley, 0.24, 0.26, 0.53, 0.53);
  const lx0 = LB.minX - 0.08, lx1 = LB.minX + 0.08, d0 = LB.doorZ - LB.doorW / 2, d1 = LB.doorZ + LB.doorW / 2, lcz = LB.minZ + 0.36, stool = { x: LB.minX + 1.5, z: lcz + LAB_STOOL_DZ };
  box(lx0, lx1, LB.minZ - 0.06, d0); box(lx0, lx1, d1, LB.maxZ); box(lx0, W.maxX, LB.minZ - 0.06, lcz + 0.3); box(lx0, W.maxX, LB.maxZ - 0.14, LB.maxZ); box(W.maxX - 0.62, W.maxX, LB.minZ, -0.2); about(stool, 0.2, 0.2, 0.2, 0.2);
  group.userData.labDoorSolid = { minX: lx0, maxX: lx1, minZ: d0, maxZ: d1 };
  about(PAINT.scrapBin, 0.45, 0.45, 0.45, 0.45); about(PD.prepDesk, 0.31, 0.31, 0.24, 0.24);
  const Sh = PD.shelter; for (const x of [Sh.minX - 0.05, Sh.maxX + 0.05]) about({ x, z: Sh.postZ }, 0.08, 0.08, 0.08, 0.08);
  box(Sh.maxX - 0.5, Sh.maxX - 0.05, 4.75, 6.05); for (const p of PD.planters) about({ x: p.x, z: PD.planterZ }, 0.72, 0.72, 0.27, 0.27);
  group.userData.solids = solids;
  update(0);
  /** Colour lab door: true = open (update() moves it). labDoorOpen() = 0 shut .. 1 open right now. */
  const setLabDoor = (open) => { doorWant = open ? 1 : 0; };
  return { group, update, setLabDoor, labDoorOpen: () => doorK };
}
