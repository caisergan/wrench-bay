// Wrench Academy (WORLD coordinates, SERVICES.academy): a brick school for mechanics. From above: a clock tower wearing a giant graduation cap with a
// wrench on its tassel, and a class in the open air on the roof, desks before a blackboard. Street side: portico, banner, and the practice bay, an open
// room with an engine on a stand. Two pads are in front of it (courses, managers). Nothing stands on the pavement: players walk up to z = -27.75.
import * as THREE from 'three';
import { SERVICES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { ground, undersides, corner, under, contact } from './shade.js';
import { brickWall, plasterWall, plinth, band, coping } from './walls.js';
import { signBoard, gearPts, wrench } from './fittings.js';
import { SignSheet, lettering, drawWrench, FONT } from './signs.js';
import { stamp, part, piece } from './home-kit.js';

const PL = SERVICES.academy.plot, R90 = Math.PI / 2;
const X0 = PL.minX + 0.2, X1 = PL.maxX - 0.2, ZB = PL.minZ + 0.2, ZF = -28.06, H = 4.9, CX = (X0 + X1) / 2, W = X1 - X0;
const BAY = { x: 10.9, w: 3.1, h: 2.55, d: 1.9 }, DOOR = 14.7, TOWER = { x: 10.95, z: -32.6, w: 2.7, h: 2.3 }, CLASS = { x0: 13.4, x1: 20.9, z0: -36.8, z1: -29.7 };
const BRICK = 0xb9604a, CREAM = 0xf4ead4, INK = 0x24384a, CAP = 0x2c4a66;

function faces() {
  const sheet = new SignSheet(1024, 800);
  sheet.cell('sign', 900, 210, (g, w, h) => {
    g.fillStyle = css(INK); g.fillRect(0, 0, w, h);
    for (const s of [-1, 1]) drawWrench(g, w / 2 + s * 384, h / 2, 150, s * 0.5, TONE.mustard, INK);
    lettering(g, 'WRENCH ACADEMY', w / 2 - 3, 84, { size: 108, maxW: 600, fill: TONE.cream, block: TONE.coral, depth: 6, shine: false });
    lettering(g, 'EST. 1998 - LEARN BY DOING', w / 2, 166, { size: 44, maxW: 560, fill: TONE.mustard, block: null, shine: false });
  });
  sheet.cell('banner', 760, 74, (g, w, h) => { g.fillStyle = css(INK); g.fillRect(0, 0, w, h); g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); lettering(g, 'ENROLL NOW - LEARN TO WRENCH', w / 2, h / 2 + 3, { size: 50, maxW: w - 50, fill: TONE.cream, block: null, shine: false }); });
  // window: cream frame, two sashes, sky in the glass; lamps and heads of a class behind the lower ones
  const win = (g, w, h, lit) => {
    g.fillStyle = css(CREAM); g.fillRect(0, 0, w, h);
    for (const i of [0, 1]) {
      const x = 14 + (i * (w - 20)) / 2, q = (w - 48) / 2, f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, lit ? '#ffe9b8' : '#cdebf2'); f.addColorStop(1, lit ? '#e9b978' : '#5d9db4'); g.fillStyle = f; g.fillRect(x, 14, q, h - 28);
      if (lit) { g.fillStyle = 'rgba(70,52,44,0.75)'; g.beginPath(); g.arc(x + q * 0.5, h * 0.66, q * 0.2, 0, 7); g.fill(); g.fillRect(x + q * 0.2, h * 0.78, q * 0.6, h * 0.2 - 12); g.fillStyle = css(CREAM); g.fillRect(x, h - 14, q, 14); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x + q * 0.1, h - 14); g.lineTo(x + q * 0.4, h - 14); g.lineTo(x + q * 0.8, 14); g.lineTo(x + q * 0.5, 14); g.fill();
    }
    g.fillStyle = css(CREAM); g.fillRect(0, h * 0.36, w, 9);
  };
  sheet.cell('win', 180, 190, (g, w, h) => win(g, w, h, false)); sheet.cell('class', 200, 180, (g, w, h) => win(g, w, h, true));
  sheet.cell('door', 140, 200, (g, w, h) => {
    g.fillStyle = css(darker(0x2f7d78, 0.35)); g.fillRect(0, 0, w, h);
    for (const x of [3, w / 2 + 2]) { const q = w / 2 - 5; g.fillStyle = css(0x2f7d78); g.fillRect(x, 3, q, h - 3); const f = g.createLinearGradient(0, 16, 0, 108); f.addColorStop(0, '#fff0c8'); f.addColorStop(1, '#e2ae6c'); g.fillStyle = f; g.beginPath(); g.moveTo(x + 11, 108); g.lineTo(x + 11, 16); g.lineTo(x + q - 11, 16); g.lineTo(x + q - 11, 108); g.fill(); g.fillStyle = css(lighter(0x2f7d78, 0.16)); g.fillRect(x + 11, 126, q - 22, 56); }
  });
  sheet.cell('clock', 200, 200, (g, w, h) => {
    const c = w / 2; g.fillStyle = css(0xfffaf0); g.beginPath(); g.arc(c, c, 98, 0, 7); g.fill(); g.strokeStyle = css(INK); g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 6 : 13; g.beginPath(); g.moveTo(c + Math.sin(a) * 82, c - Math.cos(a) * 82); g.lineTo(c + Math.sin(a) * (i % 3 ? 73 : 64), c - Math.cos(a) * (i % 3 ? 73 : 64)); g.stroke(); }
    g.lineWidth = 14; g.beginPath(); g.moveTo(c, c); g.lineTo(c - 38, c - 24); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(c, c); g.lineTo(c + 34, c - 60); g.stroke(); g.fillStyle = css(TONE.coral); g.beginPath(); g.arc(c, c, 13, 0, 7); g.fill();
  });
  // blackboard: a car in chalk with its parts marked
  sheet.cell('board', 420, 180, (g, w, h) => {
    g.fillStyle = '#2f5a4c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.92)'; g.fillStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(34, 138); g.lineTo(34, 104); g.quadraticCurveTo(70, 92, 92, 90); g.lineTo(122, 58); g.lineTo(188, 58); g.lineTo(218, 92); g.quadraticCurveTo(252, 96, 254, 138); g.stroke();
    for (const x of [86, 204]) { g.beginPath(); g.arc(x, 138, 21, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(107, 138); g.lineTo(183, 138); g.stroke();
    g.strokeStyle = '#f6c453'; g.lineWidth = 6; g.beginPath(); g.moveTo(222, 126); g.lineTo(286, 82); g.moveTo(268, 82); g.lineTo(287, 81); g.lineTo(281, 99); g.stroke();
    g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.fillText('BRAKES', 270, 52); g.fillStyle = 'rgba(255,255,255,0.75)'; for (const [y, l] of [[106, 110], [126, 84], [146, 100]]) g.fillRect(296, y, l, 7);
  });
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(22,34,46,0.5)'); f.addColorStop(0.4, 'rgba(22,34,46,0.18)'); f.addColorStop(1, 'rgba(22,34,46,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  return sheet;
}

/** Tower with a gear clock; on it the cap: a square board 3.8 m wide, button, cord and tassel. */
function tower(k, n, sheet) {
  const { x, z, w, h } = TOWER, y = H + 0.02, zf = z + w / 2, t = y + h;
  k.box(w - 0.04, h, w - 0.04, BRICK, x, y, z, { r: 0, open: 'y' });
  for (const [dx, dz, ry] of [[0, w / 2, 0], [-w / 2, 0, -R90], [w / 2, 0, R90]]) n.at(x + dx, y, z + dz, ry, () => { if (ry) plasterWall(n, { x0: -w / 2, x1: w / 2, y1: h, c: BRICK, step: 3, ys: [0, h] }); else brickWall(n, { x0: -w / 2, x1: w / 2, y1: h, c: BRICK, bw: 0.9, bh: 0.46, proud: 0 }); });
  for (const sx of [-1, 1]) n.box(0.3, h, 0.3, CREAM, x + sx * (w / 2 - 0.06), y, zf - 0.06, { r: 0.03, open: 'yY' });
  k.box(w + 0.36, 0.2, w + 0.36, CREAM, x, t, z, { r: 0.05 });
  n.at(x, y + 1.16, zf + 0.02, 0, () => { n.extrude(gearPts(1.0, 12, 0.14), 0.1, TONE.mustard, 0, 0, 0, { bevel: 0 }); }); sheet.face('clock', 1.5, 1.5, n, x, y + 1.16, zf + 0.132, { bright: 1.1 });
  k.lathe([[1.12, 0], [1.0, 0.62], [0, 0.62]], [darker(CAP, 0.35), CAP], x, t + 0.19, z, { seg: 12, fade: 0 });
  for (const s of [k, n]) s.push(x, t + 0.8, z, 0.42, 1, 0.07, -0.05);
  k.box(3.7, 0.15, 3.7, [darker(CAP, 0.3), CAP], 0, 0, 0, { r: 0.05, open: '' }); for (const s of [-1, 1]) { n.box(3.36, 0.012, 0.09, TONE.mustard, 0, 0.148, s * 1.64, { r: 0, open: 'y', fade: 0 }); n.box(0.09, 0.012, 3.2, TONE.mustard, s * 1.64, 0.148, 0, { r: 0, open: 'y', fade: 0 }); }
  n.cyl(0.18, 0.22, 0.12, TONE.mustard, 0, 0.14, 0, { seg: 10 });
  n.tube([[0, 0.22, 0], [1.0, 0.2, 0.98, 0.2], [1.93, 0.18, 1.9, 0.12], [1.98, -0.3, 1.95]], 0.055, TONE.mustard, 0, 0, 0, { sides: 5, bendN: 2, caps: false });
  n.at(1.98, -0.78, 1.95, -0.5, () => wrench(n, 1.05, 0.13, TONE.mustard, 0, 0, -0.06, { w: 0.17, bevel: 0 }));
  for (const s of [k, n]) s.pop();
}
/** The class on the roof: timber deck, six desks, blackboard on a frame. */
function classroom(k, n, sheet) {
  const { x0, x1, z0, z1 } = CLASS, y = H + 0.05, cx = (x0 + x1) / 2, seats = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) seats.push([x0 + 1.35 + i * 2.35, -33.2 + r * 1.75]);
  n.shaded(seats.map(([x, z]) => contact({ x, z: z + 0.3, rx: 1.0, rz: 0.9, k: 0.3 })), () => { const q = 9; for (let i = 0; i < q; i++) { const d = (z1 - z0) / q; n.sheet(x1 - x0, d - 0.05, i % 2 ? 0xd9ab77 : 0xd1a06a, cx, y, z0 + (i + 0.5) * d, { nx: 5, nz: 1 }); } });
  seats.forEach(([x, z], i) => {
    n.box(1.25, 0.09, 0.62, [0xc78d55, 0xe3b179], x, y + 0.62, z, { r: 0, open: '' }); k.box(1.05, 0.61, 0.4, INK, x, y, z, { r: 0, open: 'yY' }); n.cyl(0.21, 0.19, 0.44, [TONE.coral, 0x3f9a8c, TONE.mustard][i % 3], x, y, z + 0.72, { seg: 7, r: 0, open: 'y' });
    n.box(0.42, 0.05, 0.32, [0xffffff, 0x4f8fc4, 0xf3ead6][i % 3], x + (i % 2 ? 0.22 : -0.2), y + 0.71, z, { r: 0, ry: 0.2 - (i % 3) * 0.2, open: 'y' });
  });
  for (const s of [-1, 1]) n.box(0.14, 0.86, 0.14, TONE.woodDark, cx + s * 1.95, y, z0 + 0.52, { r: 0, open: 'yY' });
  for (const s of [k, n]) s.push(cx, y + 0.72, z0 + 0.55, 0, 1, -0.16);
  k.box(4.5, 1.98, 0.12, 0x9a6a42, 0, 0, 0, { r: 0.05 }); sheet.face('board', 4.2, 1.72, n, 0, 0.99, 0.07, { bright: 1.05 }); n.box(3.0, 0.07, 0.18, 0xc78d55, 0, 0.0, 0.14, { r: 0 });
  for (const s of [k, n]) s.pop();
  for (const [x, z] of [[x1 - 0.5, z0 + 0.75]]) { n.box(0.72, 0.42, 0.72, [darker(TONE.teal, 0.2), TONE.teal], x, y, z, { r: 0.05, open: 'y' }); n.ball(0.5, 0.46, 0.5, [0x3a8659, 0x86c874], x, y + 0.72, z, { detail: 1, cut: -0.6 }); }
}
/** Engine on a repair stand, a tool cabinet beside it. */
function practice(k, n, zi) {
  const x = BAY.x - 0.45, z = zi + 1.0;
  k.box(0.72, 0.5, 0.95, [darker(TONE.steelMid, 0.2), TONE.steelMid], x, 0.72, z, { r: 0.06 }); for (const s of [-1, 1]) n.box(0.26, 0.16, 0.86, TONE.coral, x + s * 0.23, 1.2, z, { r: 0.05, rz: -s * 0.4, open: 'y' });
  n.box(0.16, 0.2, 0.7, TONE.iron, x, 1.24, z, { r: 0 }); n.drum(0.23, 0.08, TONE.iron, x, 0.96, z + 0.53, { axis: 'z', seg: 11, r: 0 }); n.drum(0.13, 0.08, TONE.mustard, x + 0.26, 1.16, z + 0.52, { axis: 'z', seg: 9, r: 0 });
  for (const s of [-1, 1]) { n.box(0.09, 0.09, 1.35, 0xd8584a, x + s * 0.34, 0.08, z, { r: 0 }); n.box(0.08, 0.68, 0.08, 0xd8584a, x + s * 0.34, 0.1, z - 0.1, { r: 0, open: 'yY' }); }
  k.box(0.82, 1.0, 0.55, [0x2b5f78, 0x3f86a6], x + 1.35, 0.04, zi + 0.42, { r: 0.05, open: 'yz' }); for (let i = 0; i < 4; i++) n.box(0.66, 0.05, 0.03, CREAM, x + 1.35, 0.24 + i * 0.22, zi + 0.71, { r: 0, open: 'z' });
}

function building(group) {
  const sh = () => [ground({ h: 0.9, k: 0.26 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), sheet = faces();
  const a = BAY.x - BAY.w / 2, b = BAY.x + BAY.w / 2, zi = ZF - BAY.d;
  k.box(X1 - b - 0.04, H, ZF - ZB - 0.04, BRICK, (X1 + b) / 2, 0, (ZF + ZB) / 2, { r: 0, open: 'y' }); k.box(b - X0 - 0.02, H, zi - ZB, BRICK, (X0 + b) / 2, 0, (zi + ZB) / 2 - 0.02, { r: 0, open: 'y' });
  k.box(a - X0 - 0.04, H, BAY.d - 0.02, BRICK, (X0 + a) / 2, 0, (ZF + zi) / 2, { r: 0, open: 'y' }); k.box(BAY.w, H - BAY.h - 0.02, BAY.d - 0.02, BRICK, BAY.x, BAY.h + 0.02, (ZF + zi) / 2, { r: 0 });
  // ---- walls: big bricks to the street, plain sides, cream corners and bands
  n.at(0, 0, ZF, 0, () => n.shaded(under({ y: H, h: 0.6, k: 0.2 }), () => {
    const o = { c: BRICK, bw: 1.0, bh: 0.48, gap: 0.05, vary: 0.2, proud: 0 };
    brickWall(n, { ...o, x0: X0, x1: X1, y0: BAY.h + 0.03, y1: H }); brickWall(n, { ...o, x0: b, x1: X1, y1: BAY.h + 0.03, seed: 9 }); if (a - X0 > 0.3) brickWall(n, { ...o, x0: X0, x1: a, y1: BAY.h + 0.03, seed: 11 });
    for (const [p, q] of [[X0, a], [b, X1]]) plinth(n, [[p, 0], [q, 0]], INK, { h: 0.5, out: 0.08 });
    band(n, [[X0, 0], [X1, 0]], CREAM, { y: 2.72, h: 0.14, out: 0.09 });
    for (const x of [X0 + 0.17, X1 - 0.17]) n.box(0.36, H, 0.12, CREAM, x, 0, 0.055, { r: 0.03, open: 'yYz' });
  }));
  for (const [x, ry, p, q] of [[X0, -R90, ZB, ZF], [X1, R90, -ZF, -ZB]]) n.at(x, 0, 0, ry, () => { plasterWall(n, { x0: p, x1: q, y1: H, c: BRICK, step: 3, ys: [0, 0.9, H] }); plinth(n, [[p, 0], [q, 0]], INK, { h: 0.5, out: 0.08 }); band(n, [[p, 0], [q, 0]], CREAM, { y: 2.72, h: 0.14, out: 0.09 }); });
  // ---- roof
  n.shaded([corner({ axis: 'z', at: ZF, r: 1.0, k: 0.3 }), corner({ axis: 'z', at: ZB, r: 0.8, k: 0.2 }), corner({ axis: 'x', at: X0, r: 1.0, k: 0.24 }), corner({ axis: 'x', at: X1, r: 1.0, k: 0.24 }), contact({ x: TOWER.x, z: TOWER.z, rx: 2.3, rz: 2.3, k: 0.4 })], () => n.sheet(W, ZF - ZB, 0xc9bfae, CX, H + 0.02, (ZF + ZB) / 2, { nx: 6, nz: 5 }));
  coping(k, [[X0, ZB], [X0, ZF], [X1, ZF], [X1, ZB]], CREAM, { y: H, t: 0.3, h: 0.3, over: 0.11, r: 0.06, closed: true });
  tower(k, n, sheet); classroom(k, n, sheet);
  // ---- sign on the front edge
  const sx = 17.05, sz = ZF - 0.5; for (const d of [-2.5, 2.5]) k.box(0.16, 0.5, 0.16, TONE.steelDark, sx + d, H + 0.1, sz - 0.1, { r: 0, open: 'y' });
  for (const s of [k, n, g]) s.push(sx, H + 0.4, sz, 0, 1, -0.2);
  signBoard(k, g, { w: 7.2, h: 1.72, depth: 0.22, r: 0.36, rim: 0.14, c: INK, rimC: TONE.coral, bulbs: 10, bulbR: 0.085 }); sheet.face('sign', 6.86, 1.42, k, 0, 0.86, 0.124, { bright: 1.12 });
  for (const s of [k, n, g]) s.pop();
  // ---- street side
  n.push(0, 0, ZF, 0); k.push(0, 0, ZF, 0);
  for (const [name, x, y, w, h] of [['win', 9.95, 3.77, 1.3, 1.36], ['win', 11.85, 3.77, 1.3, 1.36], ['win', 14.7, 3.77, 1.3, 1.36], ['win', 17.2, 3.77, 1.3, 1.36], ['win', 19.7, 3.77, 1.3, 1.36], ['class', 17.2, 1.62, 1.65, 1.48], ['class', 19.7, 1.62, 1.65, 1.48]]) { n.box(w + 0.02, h + 0.02, 0.07, CREAM, x, y - h / 2 - 0.01, 0.04, { r: 0, open: 'z' }); sheet.face(name, w, h, n, x, y, 0.082, { bright: 1.12 }); n.box(w + 0.24, 0.1, 0.2, CREAM, x, y - h / 2 - 0.1, 0.1, { r: 0, open: 'z' }); }
  n.box(4.84, 0.5, 0.05, INK, 18.62, 2.54, 0.12, { r: 0, open: 'z' }); sheet.face('banner', 4.76, 0.46, n, 18.62, 2.79, 0.152, { bright: 1.12 });
  n.box(1.72, 2.3, 0.08, CREAM, DOOR, 0.02, 0.05, { r: 0, open: 'yz' }); sheet.face('door', 1.5, 2.15, n, DOOR, 1.12, 0.096, { bright: 1.1 }); for (const s of [-1, 1]) n.box(0.06, 0.34, 0.07, TONE.mustard, DOOR + s * 0.12, 0.95, 0.13, { r: 0, open: 'z' });
  for (const s of [-1, 1]) k.cyl(0.13, 0.15, 2.36, CREAM, DOOR + s * 1.02, 0.1, 0.24, { seg: 8, r: 0, open: 'yY' }); n.box(2.6, 0.1, 0.5, 0xe6dcc6, DOOR, 0, 0.25, { r: 0.03, open: 'yz' });
  k.box(2.62, 0.22, 0.5, CREAM, DOOR, 2.44, 0.22, { r: 0.04, open: 'z' }); k.extrude([[-1.36, 0], [1.36, 0], [0, 0.62]], 0.42, CREAM, DOOR, 2.65, 0.03, { bevel: 0 }); n.extrude(gearPts(0.2, 8, 0.22), 0.05, TONE.mustard, DOOR, 2.88, 0.446, { bevel: 0 });
  for (const s of [-1, 1]) k.box(0.26, BAY.h + 0.1, 0.18, CREAM, BAY.x + s * (BAY.w / 2 + 0.06), 0, 0.03, { r: 0.04, open: 'y' }); n.box(BAY.w + 0.6, 0.3, 0.22, CREAM, BAY.x, BAY.h - 0.02, 0.06, { r: 0.04, open: 'z' }); n.box(BAY.w - 0.04, 0.16, 0.08, TONE.steel, BAY.x, BAY.h - 0.16, -0.08, { r: 0, open: 'xX' });
  n.pop(); k.pop();
  const room = [corner({ axis: 'z', at: zi, r: 1.3, k: 0.4 }), corner({ axis: 'x', at: a, r: 0.9, k: 0.3 }), corner({ axis: 'x', at: b, r: 0.9, k: 0.3 })];
  n.shaded(room, () => n.sheet(BAY.w, BAY.d, 0xb9b6ab, BAY.x, 0.02, (ZF + zi) / 2, { nx: 4, nz: 3 }));
  n.at(0, 0, zi, 0, () => { plasterWall(n, { x0: a, x1: b, y0: 0.02, y1: BAY.h, c: 0x5f8a97, step: 4, ys: [0.02, 1.1, BAY.h] }); n.box(1.3, 0.72, 0.05, TONE.woodLight, BAY.x + 0.6, 1.35, 0.03, { r: 0, open: 'z' }); [[0.25, TONE.coral, 0.5], [0.5, TONE.steel, 0.42], [0.74, TONE.mustard, 0.52], [0.98, TONE.iron, 0.4]].forEach(([d, c, h]) => n.box(0.09, h, 0.03, c, BAY.x + d, 1.44, 0.07, { r: 0, open: 'z' })); });
  for (const s of [-1, 1]) n.at(BAY.x + (s * BAY.w) / 2, 0, 0, -s * R90, () => plasterWall(n, { x0: s > 0 ? zi : -ZF, x1: s > 0 ? ZF : -zi, y0: 0.02, y1: BAY.h, c: 0x7fa3ad, step: 3, ys: [0.02, BAY.h] }));
  practice(k, n, zi);
  n.cyl(0.05, 0.075, 3.9, TONE.steel, X0 + 0.32, H + 0.2, ZF - 0.32, { seg: 7, r: 0 }); n.ball(0.1, 0.1, 0.1, TONE.mustard, X0 + 0.32, H + 4.15, ZF - 0.32, { detail: 0 });
  sheet.floor('shade', X1 - b, 0.9, (X1 + b) / 2, 0.034, ZF + 0.45);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
}
/** School flag, hoisted at x = 0, blowing to +x: waves in the cloth, a mustard stripe. */
const flagGeo = () => part('academy|flag', (k) => { for (const back of [0, 1]) k.at(0, 0, 0, 0, () => { const line = []; for (let i = 0; i <= 5; i++) line.push([0.05 + i * 0.31, Math.sin(i * 1.3) * 0.08 * (i / 5 + 0.3) + (back ? -0.006 : 0.006), 0.2]); if (back) line.reverse(); for (const [y0, y1, c] of [[0, 0.34, 0x2f7d78], [0.34, 0.62, TONE.mustard], [0.62, 0.96, 0x2f7d78]]) k.curtain(line, [y0, y1], c); }); });
export function createAcademy() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('academy', building));
  const flag = piece(flagGeo()); flag.position.set(X0 + 0.32, H + 3.05, ZF - 0.32); group.add(flag);
  let t = 0;
  group.group = group;
  group.update = (dt = 0.016) => { t += dt; flag.rotation.y = Math.sin(t * 1.6) * 0.18 - 0.12; };
  group.userData.u = group.update;
  return group;
}
