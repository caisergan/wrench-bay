// Harbor Parts Co. (WORLD coordinates, SERVICES.depot): the parts warehouse. From above: a blue saw-tooth roof with rows of glass, and on its front an
// open crate the size of a van with a gear, a spark plug and a tyre in it. Street side: shop window, glass door, parts counter (the pad is in
// front of it), and an open loading bay you can look into, with a forklift.
// Players walk up to z = -27.75, so the wall stands at -28.06 and nothing at body height sticks out further than the counter.
import * as THREE from 'three';
import { SERVICES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts, ringPts } from './outline.js';
import { ground, undersides, corner, under } from './shade.js';
import { ribbedWall, plasterWall, plinth, band, coping } from './walls.js';
import { shopfront, doorSet, awning, pane } from './openings.js';
import { signBoard, gearPts } from './fittings.js';
import { tyre, carton } from './stuff.js';
import { SignSheet, lettering, drawTyre } from './signs.js';
import { stamp } from './home-kit.js';

const PL = SERVICES.depot.plot, PAD = SERVICES.depot.pad, R90 = Math.PI / 2;
const X0 = PL.minX + 0.2, X1 = PL.maxX - 0.2, ZB = PL.minZ + 0.2, ZF = -28.06, H = 3.95, CX = (X0 + X1) / 2, W = X1 - X0;
/** Saw teeth: south edge of the first one, depth and rise of each. The loading bay: middle, width, height, depth. */
const TZ = -31.5, TD = (TZ - ZB) / 2, RISE = 1.45, BAY = { x: -12.5, w: 3.3, h: 2.9, d: 1.9 };
const WALL = 0xeee5d1, ROOF = 0x3f7fa6, DEEP = 0x24506b, WOOD = 0xc8905a;

function faces() {
  const sheet = new SignSheet(1024, 640), C = [TONE.coral, TONE.mustard, 0x3f9a8c, 0xf3ead6, 0x4f8fc4, 0xd8584a];
  sheet.cell('sign', 1000, 200, (g, w, h) => {
    g.fillStyle = css(DEEP); g.fillRect(0, 0, w, h);
    drawTyre(g, 92, h / 2, 66, { rim: TONE.mustard }); drawTyre(g, w - 92, h / 2, 66, { rim: TONE.mustard });
    lettering(g, 'HARBOR PARTS CO.', w / 2 - 3, 82, { size: 112, maxW: 640, fill: TONE.cream, block: 0x122e40, depth: 6, shine: false });
    lettering(g, 'TYRES - OIL - PARTS', w / 2, 160, { size: 44, maxW: 560, fill: TONE.mustard, block: null, shine: false });
  });
  // shop window: three shelves of goods in warm light
  const shelves = (g, w, h, rows, dark) => {
    g.fillStyle = dark ? '#2c3a44' : '#ffe7b4'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      const y = ((r + 1) * h) / rows - 10; let x = 12, i = r * 2;
      while (x < w - 50) { const q = 34 + ((i * 17) % 26), t = h / rows - 34 - ((i * 13) % 22); if (i % 4 === 1) { drawTyre(g, x + t / 2, y - t / 2, t / 2, { rim: 0xc3ccd3 }); x += t + 12; } else { g.fillStyle = css(C[i % 6]); g.fillRect(x, y - t, q, t); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + 6, y - t * 0.62, q - 12, t * 0.24); x += q + 11; } i++; }
      g.fillStyle = dark ? '#5d7684' : '#a9743f'; g.fillRect(0, y, w, 10);
    }
  };
  sheet.cell('shop', 480, 260, (g, w, h) => shelves(g, w, h, 3, false)); sheet.cell('hatch', 360, 160, (g, w, h) => shelves(g, w, h, 2, false)); 
  sheet.cell('racks', 440, 160, (g, w, h) => shelves(g, w, h, 2, true));
  sheet.cell('bay', 440, 70, (g, w, h) => { g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, h); lettering(g, 'HARBOR PARTS', w / 2, h / 2 + 3, { size: 54, maxW: w - 40, fill: DEEP, block: null, shine: false }); });
  // shade on the pavement along the wall
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(22,34,46,0.5)'); f.addColorStop(0.4, 'rgba(22,34,46,0.18)'); f.addColorStop(1, 'rgba(22,34,46,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  return sheet;
}

/** Crate of giant parts on the roof. Origin = its middle, standing on y = 0. */
function bigCrate(k, n) {
  const w = 3.1, d = 2.1, h = 1.15, t = 0.1, board = (len, x, y, z, ry, c) => n.box(len, h / 2 - 0.05, t, c, x, y, z, { r: 0, ry, open: '' });
  for (const [i, y] of [[0, 0.04], [1, h / 2 + 0.03]]) { const c = i ? lighter(WOOD, 0.12) : WOOD; for (const s of [-1, 1]) { board(w, 0, y, (s * d) / 2, 0, c); board(d - t, (s * w) / 2, y, 0, R90, darker(c, 0.08)); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) n.box(0.2, h + 0.1, 0.2, darker(WOOD, 0.22), a * (w / 2), 0, b * (d / 2), { r: 0, open: 'y' });
  k.box(w - 0.16, h - 0.4, d - 0.16, 0xe7c981, 0, 0.02, 0, { r: 0.05, open: 'y' });                              // straw
  // gear, spark plug, tyre
  n.at(-0.75, 1.2, 0.1, 0.25, () => { const hole = ringPts(8, 0.2).reverse(); n.extrude(gearPts(0.8, 9, 0.2), 0.26, TONE.mustard, 0, 0, 0, { holes: [hole], bevel: 0, back: false }); n.drum(0.34, 0.08, darker(TONE.mustard, 0.14), 0, 0, 0.28, { axis: 'z', seg: 12, r: 0 }); n.drum(0.18, 0.02, TONE.iron, 0, 0, 0.325, { axis: 'z', seg: 8, r: 0 }); }, 1, -0.35, 0.12);
  n.at(0.2, 0.55, -0.35, 0, () => n.lathe([[0.17, 0], [0.17, 0.5], [0.33, 0.52], [0.33, 0.84, 0.03], [0.22, 0.88], [0.22, 1.2, 0.03], [0.16, 1.3], [0.16, 1.75, 0.04], [0.08, 1.78], [0.08, 1.98, 0.02], [0, 1.98]], TONE.paint, 0, 0, 0, { seg: 10, fade: 0, colors: (y) => (y < 0.51 ? TONE.steelMid : y < 0.86 ? TONE.steel : y > 1.76 ? TONE.mustard : TONE.paint) }), 1, 0.12, -0.3);
  tyreAt(n, 0.95, 1.12, 0.2);
}
const tyreAt = (n, x, y, z) => n.at(x, y, z, -0.35, () => tyre(n, 0, 0, 0, { r: 0.72, w: 0.36, axis: 'z', rim: TONE.steel, one: true, seg: 14 }), 1, -0.4);

/** Forklift, 1.0 x 2.2, forks towards +z. */
function forklift(k, n, x, z, ry) {
  for (const s of [k, n]) s.push(x, 0.02, z, ry);
  k.box(0.92, 0.5, 1.15, [darker(TONE.mustard, 0.2), TONE.mustard], 0, 0.16, -0.1, { r: 0.09, open: 'y' }); n.box(0.8, 0.42, 0.34, TONE.iron, 0, 0.6, -0.5, { r: 0.07, open: 'y' }); n.box(0.5, 0.12, 0.42, TONE.rubberSoft, 0, 0.66, -0.12, { r: 0, open: 'y' });
  for (const s of [-1, 1]) { n.tube([[s * 0.4, 0.62, 0.36], [s * 0.38, 1.62, 0.2], [s * 0.38, 1.62, -0.55], [s * 0.4, 0.98, -0.6]], 0.035, TONE.iron, 0, 0, 0, { sides: 4, bend: 0.12, bendN: 1, caps: false }); n.box(0.09, 1.7, 0.1, TONE.steelDark, s * 0.28, 0.1, 0.56, { r: 0 }); n.box(0.1, 0.05, 0.8, TONE.steelMid, s * 0.24, 0.08, 1.0, { r: 0, open: '' }); for (const q of [0.3, -0.45]) n.drum(0.2, 0.16, TONE.rubber, s * 0.42, 0.18, q, { seg: 9, r: 0 }); }
  n.box(0.8, 0.05, 0.62, TONE.iron, 0, 1.62, -0.16, { r: 0.015 }); n.box(0.7, 0.34, 0.05, TONE.steelDark, 0, 0.14, 0.63, { r: 0 });
  for (const s of [k, n]) s.pop();
}

function building(group) {
  const sh = () => [ground({ h: 0.9, k: 0.25 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), sheet = faces();
  const bx0 = BAY.x - BAY.w / 2, bx1 = BAY.x + BAY.w / 2, zi = ZF - BAY.d;
  // ---- solid blocks behind the walls, with the loading bay left open
  k.box(bx0 - X0 - 0.04, H, ZF - ZB - 0.04, WALL, (X0 + bx0) / 2, 0, (ZF + ZB) / 2, { r: 0, open: 'y' }); k.box(X1 - bx0 - 0.02, H, zi - ZB, WALL, (X1 + bx0) / 2 - 0.01, 0, (zi + ZB) / 2 - 0.02, { r: 0, open: 'y' });
  k.box(X1 - bx1 - 0.04, H, BAY.d - 0.02, WALL, (X1 + bx1) / 2, 0, (ZF + zi) / 2, { r: 0, open: 'y' }); k.box(BAY.w, H - BAY.h - 0.02, BAY.d - 0.02, WALL, BAY.x, BAY.h + 0.02, (ZF + zi) / 2, { r: 0 });
  // ---- walls
  const eave = under({ y: H, h: 0.6, k: 0.16 });
  n.at(0, 0, ZF, 0, () => n.shaded(eave, () => {
    for (const [a, b, y0] of [[X0, bx0, 0], [bx1, X1, 0], [bx0, bx1, BAY.h]]) ribbedWall(n, { x0: a, x1: b, y0, y1: H, c: WALL, pitch: 0.66, ys: y0 ? [y0, H] : [0, 0.9, H] });
    for (const [a, b] of [[X0, bx0], [bx1, X1]]) plinth(n, [[a, 0], [b, 0]], DEEP, { h: 0.42, out: 0.08 });
    band(n, [[X0, 0], [X1, 0]], ROOF, { y: 3.18, h: 0.13, out: 0.08 });
  }));
  for (const [x, ry, a, b] of [[X0, -R90, ZB, ZF], [X1, R90, -ZF, -ZB]]) n.at(x, 0, 0, ry, () => { plasterWall(n, { x0: a, x1: b, y1: H, c: WALL, step: 3, ys: [0, 0.9, H] }); plinth(n, [[a, 0], [b, 0]], DEEP, { h: 0.42, out: 0.08 }); band(n, [[a, 0], [b, 0]], ROOF, { y: 3.18, h: 0.13, out: 0.08 }); });
  // ---- roof: flat front strip, saw teeth behind it
  n.shaded([corner({ axis: 'z', at: ZF, r: 1.0, k: 0.3 }), corner({ axis: 'z', at: TZ, r: 1.1, k: 0.32 }), corner({ axis: 'x', at: X0, r: 1.2, k: 0.22 }), corner({ axis: 'x', at: X1, r: 1.2, k: 0.22 })], () => n.sheet(W, ZF - TZ, 0xc3c0b6, CX, H + 0.02, (ZF + TZ) / 2, { nx: 10, nz: 4 }));
  coping(k, [[X0, TZ], [X0, ZF], [X1, ZF], [X1, TZ]], TONE.mustard, { y: H, t: 0.3, h: 0.2, over: 0.1, r: 0.06 });
  for (let i = 0; i < 2; i++) {
    const zs = TZ - i * TD, y = H + 0.02, run = TD - (i ? 0 : 0.06), a = Math.atan2(RISE, run), len = Math.hypot(RISE, run), panes = 5, pw = (W - 0.3) / panes;
    k.at(X0 + 0.04, 0, 0, R90, () => k.extrude([[-zs, y], [-zs + run, y], [-zs, y + RISE]], W - 0.08, WALL, 0, 0, 0, { bevel: 0, back: true, fade: 0 }));
    n.at(CX, y + RISE + 0.03, zs + 0.06, Math.PI, () => { n.sheet(W + 0.16, len + 0.06, ROOF, 0, 0, len / 2, { nz: 3 }); for (let q = 0; q <= 12; q++) n.box(0.08, 0.06, len, lighter(ROOF, 0.16), (q / 12 - 0.5) * (W + 0.06), 0, len / 2, { r: 0, open: 'yzZ', fade: 0 }); }, 1, a);
    n.box(W + 0.22, 0.16, 0.2, lighter(ROOF, 0.25), CX, y + RISE - 0.04, zs + 0.05, { r: 0.05, open: 'yz' });
    n.box(W - 0.1, 0.2, 0.08, TONE.cream, CX, y, zs + 0.03, { r: 0, open: 'yz' });
    for (let q = 0; q < panes; q++) pane(n, pw - 0.1, RISE - 0.32, X0 + 0.15 + (q + 0.5) * pw, y + 0.2, zs + 0.03, { c: [0x7fb6cc, 0xd6f0f4] });
    for (let q = 0; q <= panes; q++) n.box(0.12, RISE - 0.2, 0.1, TONE.cream, X0 + 0.15 + q * pw, y + 0.16, zs + 0.05, { r: 0.02, open: 'yYz' });
  }
  for (const x of [-18.4, -16.9]) n.lathe([[0.15, 0], [0.15, 0.24], [0.33, 0.27], [0.26, 0.42, 0.06], [0, 0.48]], TONE.steel, x, H + 0.02, -30.75, { seg: 10 });
  n.box(1.2, 0.55, 0.85, 0xd8dcd8, -11.3, H + 0.02, -30.6, { r: 0.05, open: 'y' }); n.cyl(0.31, 0.31, 0.02, 0x3a434d, -11.3, H + 0.57, -30.6, { seg: 12, r: 0 }); for (const q of [0, R90]) n.box(0.56, 0.02, 0.07, TONE.steelMid, -11.3, H + 0.592, -30.6, { r: 0, open: 'y', ry: q + 0.4 });
  // ---- the crate and the sign
  for (const s of [k, n]) s.push(-21.45, H + 0.02, -29.75, 0.12); bigCrate(k, n); for (const s of [k, n]) s.pop();
  const sx = -14.75, sz = ZF - 0.55; for (const d of [-2.9, 0, 2.9]) k.box(0.16, 0.5, 0.16, TONE.steelDark, sx + d, H, sz - 0.1, { r: 0, open: 'y' });
  for (const s of [k, n, g]) s.push(sx, H + 0.36, sz, 0, 1, -0.2);
  signBoard(k, g, { w: 8.2, h: 1.72, depth: 0.22, r: 0.36, rim: 0.14, c: DEEP, rimC: TONE.mustard, bulbs: 16, bulbR: 0.075 }); sheet.face('sign', 7.86, 1.42, k, 0, 0.86, 0.124, { bright: 1.12 });
  for (const s of [k, n, g]) s.pop();
  // ---- street side: window, door, counter
  n.push(0, 0, ZF, 0); k.push(0, 0, ZF, 0);
  shopfront(n, { x0: -22.8, x1: -19.75, y: 0.02, h: 2.5, c: DEEP, kick: 0.5, top: 0.34, bays: 3 }); sheet.face('shop', 2.95, 1.6, n, -21.275, 1.35, 0.034, { bright: 1.18 });
  for (const q of [1, 2]) n.box(0.1, 1.66, 0.11, DEEP, -22.8 + q * 1.0167, 0.5, 0.06, { r: 0.02, open: 'zyY' });
  doorSet(n, { x: -18.75, w: 0.95, h: 2.15, c: TONE.mustard, trim: DEEP });
  const cx = PAD.x; n.box(2.9, 1.5, 0.08, DEEP, cx, 1.0, 0.075, { r: 0.03, open: 'z' }); sheet.face('hatch', 2.6, 1.2, n, cx, 1.74, 0.124, { bright: 1.2 });
  k.box(2.9, 0.92, 0.3, [darker(ROOF, 0.25), ROOF], cx, 0, 0.13, { r: 0.05, open: 'yz' }); n.box(3.1, 0.1, 0.46, TONE.cream, cx, 0.92, 0.18, { r: 0.04, open: 'z' }); for (const q of [-1, 0, 1]) n.box(0.72, 0.5, 0.03, lighter(ROOF, 0.18), cx + q * 0.9, 0.2, 0.29, { r: 0, open: 'z' });
  n.box(0.3, 0.22, 0.22, TONE.coral, cx + 0.95, 1.02, 0.2, { r: 0.04 }); n.ball(0.075, 0.07, 0.075, TONE.mustard, cx - 0.9, 1.03, 0.24, { detail: 1, cut: -0.1 }); carton(n, cx + 0.45, 1.02, 0.2, 0.32, 0.2, 0.24);
  awning(n, { x: cx, y: 2.95, w: 3.1, out: 0.62, drop: 0.36, c1: ROOF, c2: TONE.cream, stripe: 0.52, skirt: 0.18 });
  // ---- loading bay: frame, rolled-up door, the room behind
  for (const s of [-1, 1]) { k.box(0.24, BAY.h + 0.12, 0.2, TONE.mustard, BAY.x + s * (BAY.w / 2 + 0.05), 0, 0.02, { r: 0.04, open: 'y' }); for (let i = 0; i < 3; i++) n.box(0.25, 0.2, 0.21, 0x2b3640, BAY.x + s * (BAY.w / 2 + 0.05), 0.12 + i * 0.4, 0.024, { r: 0.04, open: 'yYz' }); }
  n.box(BAY.w + 0.5, 0.36, 0.3, DEEP, BAY.x, BAY.h - 0.02, 0.1, { r: 0.06, open: 'z' }); sheet.face('bay', 2.3, 0.36, n, BAY.x, 3.58, 0.1, { bright: 1.1 }); n.box(2.42, 0.46, 0.05, TONE.mustard, BAY.x, 3.35, 0.066, { r: 0.02, open: 'z' });
  n.box(BAY.w - 0.1, 0.34, 0.07, TONE.steel, BAY.x, BAY.h - 0.34, -0.06, { r: 0, open: 'xX' }); n.box(BAY.w - 0.1, 0.09, 0.09, TONE.coral, BAY.x, BAY.h - 0.42, -0.06, { r: 0, open: 'xX' });
  n.pop(); k.pop();
  const room = [corner({ axis: 'z', at: zi, r: 1.3, k: 0.4 }), corner({ axis: 'x', at: bx0, r: 0.9, k: 0.3 }), corner({ axis: 'x', at: bx1, r: 0.9, k: 0.3 })];
  n.shaded(room, () => n.sheet(BAY.w, BAY.d, 0xa9a89f, BAY.x, 0.02, (ZF + zi) / 2, { nx: 4, nz: 3 }));
  n.at(0, 0, zi, 0, () => { n.box(BAY.w, 0.3, 0.05, DEEP, BAY.x, 0.02, 0.02, { r: 0, open: 'yz' }); sheet.face('racks', BAY.w - 0.06, 2.0, n, BAY.x, 1.35, 0.012, { bright: 0.95 }); });
  for (const s of [-1, 1]) n.at(BAY.x + (s * BAY.w) / 2, 0, 0, -s * R90, () => plasterWall(n, { x0: s > 0 ? zi : -ZF, x1: s > 0 ? ZF : -zi, y0: 0.02, y1: BAY.h, c: 0x8ea3ad, step: 3, ys: [0.02, 1.2, BAY.h] }));
  forklift(k, n, BAY.x - 0.75, zi + 0.85, 0.12);
  n.box(1.1, 0.12, 0.9, WOOD, BAY.x + 0.85, 0.02, zi + 0.85, { r: 0.02, open: 'y' }); carton(n, BAY.x + 0.62, 0.14, zi + 0.85, 0.52, 0.46, 0.6, { c: 0xd2a26c }); carton(n, BAY.x + 1.12, 0.14, zi + 0.8, 0.42, 0.62, 0.5, { c: 0xc18d57 }); carton(n, BAY.x + 0.64, 0.6, zi + 0.82, 0.42, 0.32, 0.42, { ry: 0.2 });
  // shade on the pavement
  sheet.floor('shade', bx0 - X0, 0.9, (X0 + bx0) / 2, 0.034, ZF + 0.45); sheet.floor('shade', X1 - bx1, 0.9, (X1 + bx1) / 2, 0.034, ZF + 0.45);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
}
export function createDepot() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('depot', building));
  return group;
}
