// The garage hall (from LAYOUT.walls): shell, sign, wall dressing and corner stacks. The floor is garage-floor.js.
// Layers: k = solid and shadow-casting, n = detail without shadows, g = glowing, sheet = drawn faces.
// The front (z = maxZ) stays open; everything on the walls stays within 0.6 m of them, out of the walking area.
import { LAYOUT as L, PALETTE as P } from '../../config.js';
import { TONE, css, darker, lighter } from './color.js';
import { ground, corner, lamp, under } from './shade.js';
import { ribbedWall, plasterWall, battenWall, core, band, plinth, coping, pilaster } from './walls.js';
import { windowSet } from './openings.js';
import { domeLamp, globeLamp, signBoard, wrench, pipeRun } from './fittings.js';
import { tyreStack, oilDrum, shelfUnit, toolChest, workBench, compressor, extinguisher, hoseReel, castRound, castBox } from './stuff.js';
import { lettering, drawTyre, drawDrop, drawWrench, roundRect } from './signs.js';

const W = L.walls, H = W.height, T = W.thickness, R90 = Math.PI / 2;
const RIB = 0x3b5e73, LOWER = 0x2d4a5b, SKIRT = 0x1d2f3c, OUTER = 0x35546a, FRAME = 0x7f9dac;
const stX = Object.values(L.stations).map((s) => s.x).sort((a, b) => a - b), gaps = stX.slice(1).map((x, i) => (x + stX[i]) / 2);
/** Where the lamps hang: over the stations (the middle one has the clock) and between the windows of the side walls. */
export const LAMPS = {
  back: stX.filter((x) => x !== 0).map((x) => ({ x, z: W.minZ + 0.55 })),
  left: [-6.65, -3.35, -0.35].map((z) => ({ x: W.minX + 0.55, z })), right: [-6.65, -3.35, -0.35].map((z) => ({ x: W.maxX - 0.55, z })),
};
const LAMP_Y = 2.06;
/** Wall frames: x along the wall, +z into the room. to(z) = the place along a side wall that lies at world z. */
const FRAMES = { back: [0, 0, W.minZ, 0], left: [W.minX, 0, 0, R90], right: [W.maxX, 0, 0, -R90] };
const along = { left: (z) => -z, right: (z) => z };

export function buildHall({ k, n, g, sheet }) {
  drawFaces(sheet);
  const inFrame = (name, fn) => { for (const s of [k, n, g]) s.push(...FRAMES[name]); fn(); for (const s of [k, n, g]) s.pop(); };
  shell(k, n, inFrame);
  backWall(k, n, g, sheet, inFrame);
  sideWalls(k, n, g, sheet, inFrame);
  corners(k, n);
  pillars(k, n, g);
  roofSign(k, n, g, sheet);
}

// ------------------------------------------------------------------ shell
function shell(k, n, inFrame) {
  const lamps = Object.values(LAMPS).flat().map((l) => lamp({ x: l.x, y: LAMP_Y - 0.1, z: l.z, r: 2.1, k: 0.85 }));
  const shades = [ground({ h: 0.8, k: 0.26 }), corner({ axis: 'x', at: W.minX, r: 1.3, k: 0.3, to: W.minZ + 0.4 }), corner({ axis: 'x', at: W.maxX, r: 1.3, k: 0.3, to: W.minZ + 0.4 }), corner({ axis: 'z', at: W.minZ, r: 1.3, k: 0.3, to: W.minX + 0.2 }), corner({ axis: 'z', at: W.minZ, r: 1.3, k: 0.3, from: W.maxX - 0.2 }), under({ y: H, h: 0.45, k: 0.3 }), ...lamps];
  const ys = [1.05, 1.4, 1.75, 2.1, H], low = [0.12, 0.4, 0.75, 1.0];
  const face = (x0, x1, b0 = x0, b1 = x1) => {
    plasterWall(n, { x0, x1, ys: low, c: LOWER, step: 0.7 });
    ribbedWall(n, { x0, x1, ys, c: RIB, pitch: 0.5, depth: 0.055, valley: 0.16 });
    plinth(n, [[x0, 0], [x1, 0]], SKIRT, { h: 0.14, out: 0.05, step: 1.4 });
    band(n, [[b0, 0], [b1, 0]], TONE.coral, { y: 0.96, h: 0.1, out: 0.12, step: 1 });
    band(n, [[x0, 0], [x1, 0]], darker(RIB, 0.3), { y: 1.06, h: 0.07, out: 0.075, step: 1 });          // straight foot in front of the ribs
  };
  inFrame('back', () => { core(k, { x0: W.minX - T, x1: W.maxX + T, y1: H, t: T, c: OUTER }); n.shaded(shades, () => face(W.minX, W.maxX)); });
  for (const s of ['left', 'right']) inFrame(s, () => {
    const a = along[s](W.minZ), b = along[s](W.maxZ), x0 = Math.min(a, b), x1 = Math.max(a, b);
    core(k, { x0, x1, y1: H, t: T, c: OUTER });
    n.shaded(shades, () => face(x0, x1, x0 + (s === 'right' ? 0.13 : 0), x1 - (s === 'left' ? 0.13 : 0)));      // its rail butts against the back one
    // the outside: broad boards, a plinth
    n.at((x0 + x1) / 2, 0, -T, Math.PI, () => n.shaded(ground({ h: 1.2, k: 0.35 }), () => { const h = (x1 - x0) / 2; battenWall(n, { x0: -h, x1: h, y1: H, c: OUTER, pitch: 1.05, ys: [0, 0.4, 1.2, H] }); plinth(n, [[-h, 0], [h, 0]], SKIRT, { h: 0.26, out: 0.07 }); }));
  });
  // one coping round the three walls, with darker joints and corner stones
  const o = 0, path = [[W.minX - T - o, W.maxZ - 0.62], [W.minX - T, W.minZ - T], [W.maxX + T, W.minZ - T], [W.maxX + T, W.maxZ - 0.62]];
  coping(k, [...path].reverse(), TONE.coral, { y: H, t: T, h: 0.16, over: 0.08, r: 0.06 });
  for (const s of [-1, 1]) k.box(T + 0.3, 0.24, T + 0.3, lighter(TONE.coral, 0.08), s * (W.maxX + T / 2), H - 0.01, W.minZ - T / 2, { r: 0.06, open: 'y', fade: 0.05 });
  for (let x = -7.2; x <= 7.3; x += 2.4) if (Math.abs(x) > 3.4) joint(k, x, W.minZ - T / 2, false);
  for (const s of [-1, 1]) for (let z = W.minZ + 2.1; z < W.maxZ - 1; z += 2.4) joint(k, s * (W.maxX + T / 2), z, true);
}
/** A cover strip over a joint of the coping. */
const joint = (k, x, z, side) => k.box(side ? T + 0.2 : 0.12, 0.19, side ? 0.12 : T + 0.2, darker(TONE.coral, 0.14), x, H - 0.005, z, { r: 0.035, open: 'y', fade: 0.05 });

// ------------------------------------------------------------------ back wall
function backWall(k, n, g, sheet, inFrame) {
  inFrame('back', () => {
    gaps.forEach((x, i) => (i === 0 || i === 3 ? poster(n, sheet, x, 1.16, i ? 'tyres' : 'oil') : pegboard(n, x, 1.16, i === 1 ? 0 : 1)));
    n.at(0, 1.95, 0, 0, () => { n.drum(0.34, 0.09, TONE.coral, 0, 0, 0.06, { axis: 'z', seg: 20, r: 0.025 }); sheet.face('clock', 0.54, 0.54, n, 0, 0, 0.112, { bright: 1.1 }); });
    for (const x of stX) if (x) domeLamp(n, g, { x, y: LAMP_Y, out: 0.55, r: 0.25 });
    for (const s of [-1, 1]) {
      const x = s * 8.42;
      shelfUnit(n, x, 0.08, { w: 1.36, h: 1.52, d: 0.44, seed: s > 0 ? 11 : 5 });
      k.box(1.2, 1.4, 0.3, 0x24343f, x, 0.02, 0.26, { r: 0, open: 'y' });          // the dark back of the rack: this is what casts
      n.at(0, 0, 0.06, 0, () => windowSet(n, { x, y: 1.86, w: 1.14, h: 0.46, cols: 2, sill: false, c: FRAME }));
    }
    // the compressed-air line under the coping, with a drop to each side of the middle bench
    pipeRun(n, [[-7.6, 2.44], [7.6, 2.44]], { r: 0.035, c: TONE.steel, out: 0.12, clamps: [-6.9, -4.8, -2.4, 2.4, 4.8, 6.9].map((x) => [x, 2.44]) });
  });
}
/** Board with big, readable tools hanging on it. */
function pegboard(n, x, y, kind) {
  const c = 0xe3c793;
  n.box(0.98, 1.22, 0.05, TONE.woodDark, x, y - 0.05, 0.075, { r: 0.025, open: 'z' });
  n.box(0.86, 1.1, 0.03, [darker(c, 0.1), c], x, y + 0.01, 0.105, { r: 0.012, open: 'z' });
  n.box(1.02, 0.06, 0.18, TONE.steelDark, x, y - 0.1, 0.14, { r: 0.018, open: 'z' });
  const at = (px, py, rz, fn) => n.at(x + px, y + 0.56 + py, 0.122, 0, fn, 1, 0, rz);
  if (kind === 0) {
    at(-0.28, 0.02, 0, () => wrench(n, 0.82, 0.035, TONE.steelDark, 0, 0, 0, { w: 0.1 })); at(-0.01, 0.1, 0, () => wrench(n, 0.6, 0.035, TONE.coral, 0, 0, 0, { w: 0.075 }));
    at(0.27, 0.04, 0, () => hammer(n, 0.78, TONE.teal));
  } else {
    at(-0.24, 0.04, 0, () => hammer(n, 0.78, TONE.coral)); at(0.06, 0.02, 0, () => driver(n, 0.6, TONE.mustardDeep)); at(0.28, 0.02, 0, () => wrench(n, 0.82, 0.035, TONE.navy, 0, 0, 0, { w: 0.1 }));
  }
}
function hammer(n, l, c) {
  n.box(0.07, l * 0.86, 0.04, TONE.wood, 0, -l / 2, 0.02, { r: 0.015, open: 'z' }); n.box(0.1, l * 0.36, 0.05, c, 0, -l / 2, 0.025, { r: 0.02, open: 'z' });
  n.box(0.31, 0.15, 0.07, TONE.iron, 0, l / 2 - 0.16, 0.035, { r: 0.03, open: 'z' });
}
function driver(n, l, c) { n.box(0.05, l * 0.6, 0.03, TONE.steel, 0, -l / 2, 0.02, { r: 0.01, open: 'z' }); n.box(0.13, l * 0.45, 0.07, c, 0, l * 0.05, 0.03, { r: 0.03, open: 'z' }); }
/** Printed poster in a timber frame. */
function poster(n, sheet, x, y, name) {
  n.box(0.92, 1.24, 0.05, TONE.cream, x, y - 0.06, 0.075, { r: 0.02, open: 'z' });
  sheet.face(name, 0.82, 1.14, n, x, y + 0.56, 0.106, { bright: 1.05 });
}

// ------------------------------------------------------------------ side walls
function sideWalls(k, n, g, sheet, inFrame) {
  for (const s of ['left', 'right']) inFrame(s, () => {
    const at = along[s];
    n.push(0, 0, 0.06);                                          // windows stand clear of the ribs
    for (const z of [-8.35, -5.0, -1.75]) windowSet(n, { x: at(z), y: 1.28, w: 1.5, h: 0.88, cols: 2, c: FRAME });
    n.pop();
    for (const z of [-6.65, -3.35, -0.35]) { pilaster(n, { x: at(z), y0: 0.02, y1: H - 0.02, w: 0.36, out: 0.1, c: TONE.navySoft }); domeLamp(n, g, { x: at(z), y: LAMP_Y, out: 0.55, r: 0.25 }); }
    if (s === 'left') {
      toolChest(n, at(-3.35), 0.12, { w: 1.3, d: 0.5, c: 0xd8584a }); castBox(k, at(-3.35), 0.37, 1.3, 0.98, 0.5);
      extinguisher(n, { x: at(-6.65), y: 0.5 });
      n.at(0, 0, 0.1, 0, () => { extinguisherSign(n, at(-6.65)); hoseReel(n, { x: at(-0.42), y: 1.35, r: 0.27, hang: 0.35 }); });
    } else {
      workBench(n, at(-3.35), 0.12, { w: 2, d: 0.52 }); k.box(1.9, 0.04, 0.44, TONE.woodDark, at(-3.35), 0.82, 0.38, { r: 0 });
      n.at(0, 0, 0.1, 0, () => hoseReel(n, { x: at(-6.65), y: 1.35, r: 0.27, hang: 0.35 }));
    }
  });
}
function extinguisherSign(n, x) { n.box(0.26, 0.26, 0.02, 0xd8403a, x, 1.36, 0.01, { r: 0.008, open: 'z' }); n.box(0.07, 0.15, 0.012, TONE.cream, x, 1.41, 0.026, { r: 0.005, open: 'z' }); }

// ------------------------------------------------------------------ corners: tyres, drums, air tank (off the walking area)
function corners(k, n) {
  const l = W.minX + 0.45, r = W.maxX - 0.45;
  const stack = (x, z, q, o) => { tyreStack(n, x, z, q, o); castRound(k, x, z, 0.32, q * 0.2 - 0.06); };
  const drum = (x, z, o) => { oilDrum(n, x, z, o); castRound(k, x, z, 0.29, 0.84); };
  stack(l, W.minZ + 1.12, 4, { seed: 3, rims: true }); stack(l, W.minZ + 1.86, 3, { seed: 8 });
  drum(l, W.minZ + 2.85, { c: TONE.teal, band: TONE.cream }); drum(l + 0.03, W.minZ + 3.52, { c: TONE.coral });
  stack(r, W.minZ + 1.12, 3, { seed: 5, rims: true }); stack(r, W.minZ + 1.84, 2, { seed: 9 });
  drum(r, W.minZ + 2.75, { c: TONE.coral, band: TONE.cream }); drum(r - 0.02, W.minZ + 3.42, { c: TONE.mustard });
  compressor(n, r, W.maxZ - 1.25); castBox(k, r, W.maxZ - 1.25, 0.4, 0.55, 0.9);
}
// ------------------------------------------------------------------ the two front pillars
function pillars(k, n, g) {
  for (const s of [-1, 1]) {
    const x = s * (W.maxX + T / 2), z = W.maxZ - 0.15, h = H + 0.32;
    k.box(0.9, h, 0.9, [0x33526a, 0x4a6f86], x, 0, z, { r: 0.12, n: 2, open: 'y', fade: 0.2 });
    // hazard sleeve: broad bands
    for (let i = 0; i < 4; i++) n.box(0.96, 0.17, 0.96, i % 2 ? TONE.mustard : P.hazardB, x, 0.02 + i * 0.17, z, { r: i === 3 ? 0.04 : 0.002, open: i === 3 ? 'y' : 'yY', fade: 0 });
    n.box(1, 0.1, 1, TONE.coral, x, 1.12, z, { r: 0.045 });
    k.box(1.1, 0.16, 1.1, TONE.coral, x, h - 0.02, z, { r: 0.06, n: 2 });
    n.cyl(0.36, 0.4, 0.07, TONE.navy, x, h + 0.135, z, { seg: 16, r: 0.025 });
    globeLamp(n, g, { x, y: h + 0.19, z, r: 0.27 });
  }
}

// ------------------------------------------------------------------ the sign on the roof
function roofSign(k, n, g, sheet) {
  const w = 7.1, h = 1.86, y = H + 0.42, z = W.minZ - T / 2;
  for (const x of [-2.5, 0, 2.5]) { k.box(0.16, 0.7, 0.16, TONE.steelDark, x, H + 0.1, z - 0.02, { r: 0.03, open: 'yY' }); k.tube([[x, H + 0.16, z - 0.42], [x, H + 1.35, z - 0.28]], 0.05, TONE.steelDark, 0, 0, 0, { sides: 6 }); }
  for (const s of [k, n, g]) s.push(0, y, z, 0, 1, -0.2);
  signBoard(k, g, { w, h, depth: 0.24, r: 0.3, rim: 0.15, bulbs: 38, bulbR: 0.062, lip: 0.06, c: 0x274050 });
  sheet.face('sign', w - 0.3, h - 0.3, k, 0, h / 2, 0.134, { bright: 1.12 });          // its corners hide behind the rim
  for (const s of [-1, 1]) k.at(s * 2.98, h / 2, 0.14, 0, () => wrench(k, 1.18, 0.1, TONE.mustard, 0, 0, 0, { w: 0.17 }), 1, 0, s * -0.5);
  for (const s of [k, n, g]) s.pop();
}

// ------------------------------------------------------------------ drawn faces
function drawFaces(sheet) {
  sheet.cell('sign', 1020, 234, (c, w, h) => {
    const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2f4d60'); f.addColorStop(1, '#223a49'); c.fillStyle = f; c.fillRect(0, 0, w, h);
    lettering(c, 'WRENCH BAY', w / 2 - 4, h / 2 - 5, { size: 176, maxW: w - 236, fill: 0xfff3dc, block: TONE.coral, depth: 11, line: 0x182b38, lineW: 6 });
  });
  const print = (name, bg, draw) => sheet.cell(name, 246, 342, (c, w, h) => { c.fillStyle = css(bg); c.fillRect(0, 0, w, h); draw(c, w, h); });
  print('tyres', TONE.coral, (c, w, h) => {
    c.fillStyle = css(darker(TONE.coral, 0.12)); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(w / 2, 214); const a = (i / 12) * 6.283; c.lineTo(w / 2 + Math.cos(a) * 400, 214 + Math.sin(a) * 400); c.lineTo(w / 2 + Math.cos(a + 0.26) * 400, 214 + Math.sin(a + 0.26) * 400); c.fill(); }
    lettering(c, 'TIRES', w / 2 - 2, 56, { size: 78, maxW: w - 34, block: TONE.navy, depth: 5, fill: TONE.cream }); drawTyre(c, w / 2, 208, 92, { rim: 0xe8edf0 });
  });
  print('oil', TONE.mustard, (c, w, h) => {
    c.fillStyle = css(TONE.cream); c.beginPath(); c.arc(w / 2, 212, 96, 0, 7); c.fill();
    lettering(c, 'OIL', w / 2 - 2, 58, { size: 92, maxW: w - 34, block: TONE.coral, depth: 5, fill: TONE.navy, shine: false }); drawDrop(c, w / 2, 214, 74, TONE.navy, 0x6f98b0);
  });
  print('service', TONE.teal, (c, w, h) => {
    c.fillStyle = css(TONE.cream); c.beginPath(); c.arc(w / 2, 212, 96, 0, 7); c.fill();
    lettering(c, 'SERVICE', w / 2 - 2, 58, { size: 70, maxW: w - 30, block: TONE.navy, depth: 4, fill: TONE.cream }); drawWrench(c, w / 2, 212, 160, 0.7, TONE.coral, TONE.cream); drawWrench(c, w / 2, 212, 160, -0.7, TONE.navy, TONE.cream);
  });
  sheet.cell('clock', 246, 246, (c, w) => {
    const m = w / 2; c.fillStyle = css(TONE.cream); c.beginPath(); c.arc(m, m, m - 4, 0, 7); c.fill();
    c.fillStyle = css(TONE.navy); for (let i = 0; i < 12; i++) { c.save(); c.translate(m, m); c.rotate((i / 12) * 6.283); const b = i % 3 === 0; roundRect(c, b ? -7 : -4, -m + 14, b ? 14 : 8, b ? 32 : 18, 4); c.fill(); c.restore(); }
  });
}
