// Pump & Go (WORLD coordinates, PROPERTIES.gas), five levels. From above: an old fuel pump as tall as a car is long stands on the kiosk's roof, with a dial, a
// glowing globe and a hose. The glass canopy hangs on the pump island alone: no post stands beside the lane, the car under it is always seen.
//   1 kiosk, one pump, canopy   2 second pump, wider kiosk   3 third pump, car wash bay, taller price tower   4 canopy with lamps all round, three chargers
//   5 the kiosk becomes a market: higher, awning all along, fruit stand
// Kept free: the visitors' way (VISITS.gas.path: in from the avenue at z -2.8, along x GAS.lane, out to the south; GAS.places = where they stop, a painted box each), the till's cash (BUSINESS.gas.till), the pay
// pad and the P bay (z above 7). gasSolids(level) lists what one would bump into.
// Moving parts: setDial(k), setZone(a, b), setGlobe(on), update(dt); pumps[i] = { z, outlet, rest, take(on) } for the live hose (play/hose.js). LIVE = the pump
// beside the place where visitors stop.
import * as THREE from 'three';
import { GAS, PROPERTIES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt, softMat } from './sculpt.js';
import { rectPts } from './outline.js';
import { ground, undersides, corner } from './shade.js';
import { plasterWall, plinth, coping } from './walls.js';
import { awning } from './openings.js';
import { SignSheet, lettering, FONT } from './signs.js';
import { stamp, part, piece, Jets, jetMat, glassRoof } from './home-kit.js';

const PL = PROPERTIES.gas.plot, ISL = -57.0, R90 = Math.PI / 2;
const TEAL = 0x2f9d8f, DEEP = 0x1f6d68, CREAM = 0xf8f0de, RED = 0xdc5443, INK = 0x24384a, CHROME = 0xd5dde2;
/** Sizes per level. pumps: z of each; is: the island z0..z1; ki: the kiosk. */
const plan = (l) => ({
  pumps: l >= 3 ? [2.2, 4.0, 5.8] : l >= 2 ? [4.0, 5.7] : [4.0], is: l >= 3 ? [1.2, 6.95] : l >= 2 ? [2.9, 6.9] : [2.9, 5.1], can: l >= 3 ? [0.7, 7.1] : l >= 2 ? [2.1, 7.1] : [2.1, 5.8], ch: 3.4,
  ki: { x0: -60.7, x1: l >= 2 ? -55.7 : -56.7, zB: PL.minZ + 0.35, zF: l >= 5 ? -1.9 : -2.5, h: l >= 5 ? 3.7 : 3.0 }, tower: l >= 3 ? 5.6 : 4.6,
});
const BAY = { x0: -55.2, x1: -51.5, zB: PL.minZ + 0.35, zF: -3.05, h: 2.9, a: -54.95, b: -52.6 };
const HATCH = { off: 1.84, y: 1.0 }, CRATE = { x0: 0.75, gap: 0.86 };
const PAY = { x: -52.0, z: -2.72 }, TOWER = { x: -51.7, z: 5.4 };
/** What stands on the plot at this level, as boxes { minX, maxX, minZ, maxZ }. */
export function gasSolids(level = 1) {
  const p = plan(level), b = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ }), out = [b(p.ki.x0, p.ki.x1, p.ki.zB, p.ki.zF), b(ISL - 0.55, ISL + 0.55, ...p.is), b(TOWER.x - 0.3, TOWER.x + 0.3, TOWER.z - 0.2, TOWER.z + 0.2), b(PAY.x - 0.3, PAY.x + 0.3, PAY.z - 0.25, PAY.z + 0.25)];
  if (level >= 3) out.push(b(BAY.x0, BAY.x1, BAY.zB, BAY.zF));
  if (level >= 4) out.push(b(-60.85, -60.35, 0.9, 5.9));
  if (level >= 5) out.push(b(CRATE.x0 + p.ki.x0 - 0.4, CRATE.x0 + p.ki.x0 + 2 * CRATE.gap + 0.4, p.ki.zF, p.ki.zF + 0.67));
  return out;
}
/** Where things are sold: hatch { x, y, z } = the shelf under the shop window (z = the wall), line = where people stand for it (the first one right at it), crates = in front of
 *  the fruit (level 5; else empty). */
export function gasShop(level = 1) {
  const { ki } = plan(level), x = ki.x1 - HATCH.off, z = ki.zF, far = level >= 5 ? 1.12 : 0.74;
  return { hatch: { x, y: HATCH.y, z }, line: [{ x, z: z + 0.74 }, { x: x + 0.32, z: z + 1.48 }, { x: x + 0.05, z: z + 2.2 }, { x: x - 0.55, z: z + 2.55 }], crates: level >= 5 ? [0, 1, 2].map((i) => ({ x: ki.x0 + CRATE.x0 + i * CRATE.gap, z: z + far })) : [] };
}

// ---------------------------------------------------------------- drawn faces
function faces(lvl) {
  const sheet = new SignSheet(1024, 960), box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = typeof c === 'number' ? css(c) : c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const drop = (g, x, y, s, c) => { g.fillStyle = css(c); g.beginPath(); g.moveTo(x, y - s); g.bezierCurveTo(x + s * 0.2, y - s * 0.4, x + s * 0.7, y, x + s * 0.7, y + s * 0.3); g.arc(x, y + s * 0.3, s * 0.7, 0, Math.PI); g.bezierCurveTo(x - s * 0.7, y, x - s * 0.2, y - s * 0.4, x, y - s); g.fill(); };
  sheet.cell('name', 640, 176, (g, w, h) => { box(g, 0, 0, w, h, DEEP); drop(g, 70, h / 2, 48, TONE.mustard); lettering(g, 'PUMP & GO', w / 2 + 42, 68, { size: 96, maxW: 460, fill: CREAM, block: 0x123f3d, depth: 6, shine: false }); lettering(g, 'FUEL - SNACKS - AIR', w / 2 + 42, 140, { size: 38, maxW: 440, fill: TONE.mustard, block: null, shine: false }); });
  sheet.cell('price', 250, 300, (g, w, h) => {
    box(g, 0, 0, w, h, INK); box(g, 0, 0, w, 74, TEAL); g.textBaseline = 'middle'; g.font = `700 40px ${FONT}`; g.textAlign = 'center'; g.fillStyle = css(CREAM); g.fillText('PUMP & GO', w / 2, 40, w - 24);
    [['REG', '1.89', 0x8fe8c8], ['PLUS', '2.09', 0xffe27a], ['DSL', '2.15', 0xff9a7a]].forEach(([n, p, c], i) => { g.font = `600 32px ${FONT}`; g.textAlign = 'left'; g.fillStyle = css(CREAM); g.fillText(n, 16, 114 + i * 72); g.font = `700 54px ${FONT}`; g.textAlign = 'right'; g.fillStyle = css(c); g.fillText(p, w - 14, 116 + i * 72); });
  });
  sheet.cell('door', 104, 214, (g, w, h) => { box(g, 0, 0, w, h, DEEP); box(g, 12, 14, w - 24, h - 34, '#cdebf2'); const f = g.createLinearGradient(0, 14, 0, h - 20); f.addColorStop(0, '#ffeebb'); f.addColorStop(1, '#d9a870'); g.fillStyle = f; g.fillRect(12, 14, w - 24, h - 34); box(g, 12, 116, w - 24, 9, DEEP); box(g, w - 30, 96, 8, 48, TONE.mustard, 3); });
  // shop window: cooler, shelves, the cashier at the till
  sheet.cell('shop', 400, 190, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff0c4'); f.addColorStop(1, '#ecbb7c'); g.fillStyle = f; g.fillRect(0, 0, w, h); const C = [RED, 0x4f8fc4, TONE.mustard, TEAL, 0xf6b3bf];
    box(g, 10, 14, 112, h - 14, '#cfeaf2', 6); for (let r = 0; r < 4; r++) { for (let i = 0; i < 6; i++) box(g, 18 + i * 17, 26 + r * 40, 11, 26, C[(i + r) % 5], 3); box(g, 14, 52 + r * 40, 104, 4, 0x7fa3ad); }
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 4; i++) box(g, 138 + i * 27, 40 + r * 56 - (i % 2) * 6, 21, 28 + (i % 2) * 6, C[(i * 2 + r) % 5], 2); box(g, 132, 68 + r * 56, 114, 6, 0xa9743f); }
    box(g, 286, 92, 72, 98, TEAL, 22); g.fillStyle = '#b97a55'; g.beginPath(); g.arc(322, 72, 23, 0, 7); g.fill(); box(g, 298, 44, 48, 16, RED, 7); box(g, 262, 140, w - 262, 50, 0xc78d55); box(g, 276, 112, 34, 28, INK, 4);
    g.fillStyle = css(DEEP); for (const x of [126, 250]) g.fillRect(x, 0, 8, h);
  });
  sheet.cell('dial', 190, 190, (g, w) => { const c = w / 2; g.fillStyle = css(CHROME); g.beginPath(); g.arc(c, c, 94, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(c, c, 80, 0, 7); g.fill(); g.strokeStyle = css(INK); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.75 + (i * Math.PI * 1.5) / 8; g.lineWidth = i % 2 ? 5 : 9; g.beginPath(); g.moveTo(c + Math.cos(a) * 68, c + Math.sin(a) * 68); g.lineTo(c + Math.cos(a) * 54, c + Math.sin(a) * 54); g.stroke(); } g.fillStyle = css(INK); g.beginPath(); g.arc(c, c, 13, 0, 7); g.fill(); });
  sheet.cell('digits', 190, 80, (g, w, h) => { box(g, 0, 0, w, h, INK); g.font = `700 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe27a'; g.fillText('20.00', w / 2, h / 2 + 4); });
  if (lvl >= 3) sheet.cell('wash', 250, 60, (g, w, h) => { box(g, 0, 0, w, h, 0x2f78b8); lettering(g, 'CAR WASH', w / 2, h / 2 + 3, { size: 44, maxW: w - 20, fill: 0xffffff, block: null, shine: false }); });
  // ground: the filling place with its arrow, charging places, shade along the walls
  sheet.cell('lane', 190, 420, (g, w, h) => { g.strokeStyle = css(TONE.mustard, 0.95); g.lineWidth = 9; g.setLineDash([34, 20]); g.beginPath(); g.roundRect(9, 60, w - 18, 270, 22); g.stroke(); g.setLineDash([]); g.fillStyle = css(0xfbf2e0, 0.9); g.beginPath(); g.moveTo(w / 2, 412); g.lineTo(w / 2 - 34, 366); g.lineTo(w / 2 - 12, 366); g.lineTo(w / 2 - 12, 342); g.lineTo(w / 2 + 12, 342); g.lineTo(w / 2 + 12, 366); g.lineTo(w / 2 + 34, 366); g.fill(); drop(g, w / 2, 194, 40, 0xf0bf55); });
  if (lvl >= 4) sheet.cell('charge', 170, 160, (g, w, h) => { box(g, 4, 4, w - 8, h - 8, 'rgba(76,190,128,0.45)', 12); g.strokeStyle = '#3fae76'; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 12); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(96, 34); g.lineTo(60, 88); g.lineTo(82, 88); g.lineTo(74, 126); g.lineTo(112, 72); g.lineTo(90, 72); g.fill(); });
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(22,34,46,0.5)'); f.addColorStop(0.4, 'rgba(22,34,46,0.18)'); f.addColorStop(1, 'rgba(22,34,46,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  return sheet;
}

// ---------------------------------------------------------------- parts
const GLOBE = { y: 3.32, r: 0.52 }, DIAL = { y: 1.98, z: 0.6, r: 0.62 };
/** Where the giant pump stands on the kiosk's roof: x, y, z, turn, size. */
const headAt = (p, lvl) => [(p.ki.x0 + p.ki.x1) / 2 - 0.35, p.ki.h + 0.02, p.ki.zF - 1.85, 0.16, lvl >= 5 ? 1.1 : 1];
/** The giant pump: 2 m wide, 3.6 m tall with its globe. Origin = its foot, looking to +z. */
function giantPump(k, n, g, sheet) {
  k.box(2.3, 0.26, 1.5, INK, 0, 0, 0, { r: 0.06, open: 'y' });
  k.extrude([[-1, 0.24], [1, 0.24], [1, 2.75, 0.85, 4], [-1, 2.75, 0.85, 4]], 1.16, [darker(RED, 0.16), lighter(RED, 0.05)], 0, 0, -0.58, { bevel: 0.08, fade: 0 });
  n.box(1.6, 0.94, 0.05, CREAM, 0, 0.4, 0.59, { r: 0.02, open: 'z' }); sheet.face('digits', 0.96, 0.4, n, 0, 1.06, 0.624, { bright: 1.15 }); sheet.face('dial', 1.24, 1.24, n, 0, 1.98, 0.6, { bright: 1.12 });
  for (const s of [-1, 1]) n.box(0.12, 2.0, 1.22, CHROME, s * 0.99, 0.24, 0, { r: 0, open: 'yY' });
  n.lathe([[0.34, 0], [0.24, 0.14], [0.3, 0.2]], CHROME, 0, 2.72, 0, { seg: 10, fade: 0 }); n.ball(GLOBE.r, GLOBE.r * 0.96, GLOBE.r, [0xd9c9a4, 0xfbf3df], 0, GLOBE.y, 0, { detail: 1, fade: 0 });
  // hose down to the roof and up again to the nozzle in its holster
  n.tube([[1.02, 1.75, -0.1], [1.62, 1.75, 0.1, 0.4], [1.7, 0.2, 0.75, 0.4], [1.3, 0.16, 1.1, 0.3], [1.22, 0.9, 0.5]], 0.095, TONE.rubber, 0, 0, 0, { sides: 4, bendN: 1, caps: false });
  n.box(0.24, 0.62, 0.3, INK, 1.2, 0.78, 0.36, { r: 0 }); n.tube([[1.2, 1.36, 0.36], [1.22, 1.62, 0.44], [1.3, 1.72, 0.86]], 0.07, CHROME, 0, 0, 0, { sides: 5, bend: 0.1, bendN: 1 });
}
function pump(k, n, g, z) {
  k.box(0.52, 1.3, 0.72, [darker(TEAL, 0.2), TEAL], ISL, 0.16, z, { r: 0.08, open: 'y' }); n.box(0.56, 0.16, 0.76, CREAM, ISL, 1.44, z, { r: 0 }); g.ball(0.17, 0.17, 0.17, [0xffc95a, 0xfff0bd], ISL, 1.74, z, { detail: 0, fade: 0 });
  n.box(0.36, 0.4, 0.02, CREAM, ISL, 0.94, z + 0.364, { r: 0, open: 'z' }); n.box(0.26, 0.15, 0.02, INK, ISL, 1.14, z + 0.376, { r: 0, open: 'z' });
  n.box(0.02, 0.36, 0.52, INK, ISL + 0.266, 0.96, z, { r: 0, open: 'x' }); n.box(0.09, 0.09, 0.09, CHROME, ISL + 0.3, 1.2, z - 0.17, { r: 0, open: 'x' }); n.box(0.07, 0.3, 0.12, INK, ISL + 0.31, 0.62, z + 0.16, { r: 0, open: 'x' });
}
function canopy(k, n, g, glass, p, lvl) {
  const [z0, z1] = p.can, x0 = -58.7, x1 = -53.7, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = p.ch, a = p.is[0] + 0.35, b = p.is[1] - 0.35;
  glassRoof(k, n, glass, { x0, x1, z0, z1, y, c: TEAL, cols: 3, rows: lvl >= 2 ? 3 : 2 });
  for (const z of [a, b]) { k.lathe([[0.17, 0.14], [0.12, y - 0.45], [0.3, y + 0.03]], CREAM, ISL, 0, z, { seg: 6, fade: 0.2 }); k.box(w - 0.3, 0.12, 0.16, TEAL, cx, y + 0.02, z, { r: 0, open: 'xX' }); }
  n.box(w - 1.8, 0.02, 0.1, TONE.mustard, cx, y + 0.24, z1 - 0.11, { r: 0, open: 'y' }); n.box(w - 1.8, 0.02, 0.1, TONE.mustard, cx, y + 0.24, z0 + 0.11, { r: 0, open: 'y' });
  if (lvl >= 4) for (let i = 0; i < 5; i++) for (const q of [z0 + 0.11, z1 - 0.11]) g.ball(0.1, 0.1, 0.1, [0xffd884, 0xfffbe8], x0 + 0.9 + (i * (w - 1.8)) / 4, y + 0.3, q, { detail: 0, fade: 0 });
}
function kiosk(k, n, g, sheet, p, lvl) {
  const { x0, x1, zB, zF, h } = p.ki, w = x1 - x0, d = zF - zB, cx = (x0 + x1) / 2, cz = (zB + zF) / 2;
  k.box(w - 0.04, h, d - 0.04, CREAM, cx, 0, cz, { r: 0, open: 'y' });
  n.at(0, 0, zF, 0, () => plasterWall(n, { x0, x1, y1: h, c: CREAM, step: 3, ys: [0, 0.8, h] })); for (const [x, r, a, b] of [[x0, -R90, zB, zF], [x1, R90, -zF, -zB]]) n.at(x, 0, 0, r, () => plasterWall(n, { x0: a, x1: b, y1: h, c: CREAM, step: 4, ys: [0, 0.8, h] }));
  plinth(n, [[x0, zB], [x0, zF], [x1, zF], [x1, zB]], DEEP, { h: 0.45, out: 0.06 }); n.shaded([corner({ axis: 'z', at: zF, r: 0.9, k: 0.25 }), corner({ axis: 'x', at: x1, r: 0.9, k: 0.2 })], () => n.sheet(w, d, 0xbfd3cb, cx, h + 0.02, cz, { nx: 4, nz: 4 }));
  coping(k, [[x0, zB], [x0, zF], [x1, zF], [x1, zB]], TEAL, { y: h, t: 0.26, h: 0.24, over: 0.12, r: 0.07, closed: true });
  // front: shop window with the cashier and a shelf before them, door at the pump side
  const dx = x1 - 0.72, a = x0 + 0.35, b = dx - 0.72; n.push(0, 0, zF, 0); k.push(0, 0, zF, 0);
  n.box(b - a + 0.16, 1.44, 0.07, DEEP, (a + b) / 2, 0.62, 0.035, { r: 0, open: 'z' }); sheet.face('shop', b - a, 1.28, n, (a + b) / 2, 1.34, 0.078, { bright: 1.2 }); n.box(b - a + 0.3, 0.09, 0.22, TONE.mustard, (a + b) / 2, 0.56, 0.11, { r: 0, open: 'z' });
  n.box(0.72, 0.06, 0.4, TONE.mustard, x1 - HATCH.off, HATCH.y - 0.06, 0.24, { r: 0.02, open: 'z' }); for (const s of [-1, 1]) n.box(0.05, 0.2, 0.26, DEEP, x1 - HATCH.off + s * 0.27, HATCH.y - 0.26, 0.17, { r: 0, open: 'yz' });
  n.box(1.12, 2.18, 0.07, DEEP, dx, 0.02, 0.035, { r: 0, open: 'yz' }); sheet.face('door', 0.98, 2.04, n, dx, 1.06, 0.076, { bright: 1.15 }); n.box(1.3, 0.08, 0.4, 0xd9d2c2, dx, 0, 0.2, { r: 0, open: 'yz' });
  if (lvl >= 5) awning(n, { x: cx, y: 2.92, w: w - 0.1, out: 0.85, drop: 0.4, c1: TEAL, c2: CREAM, stripe: 0.7, skirt: 0.17, ribs: 0 }); else awning(n, { x: (a + b) / 2, y: 2.6, w: b - a + 0.3, out: 0.55, drop: 0.28, c1: TEAL, c2: CREAM, stripe: 0.62, skirt: 0.14, ribs: 0 });
  if (lvl >= 5) { for (let i = 0; i < 3; i++) { const x = x0 + CRATE.x0 + i * CRATE.gap; n.box(0.8, 0.5, 0.5, 0xb97f48, x, 0, 0.42, { r: 0, open: 'yz' }); n.box(0.7, 0.05, 0.42, [RED, TONE.mustard, 0x7fb55a][i], x, 0.52, 0.42, { r: 0, rx: 0.25, open: 'y' }); for (let j = 0; j < 2; j++) n.ball(0.14, 0.12, 0.14, [RED, 0xf0a93c, 0x7fb55a][i], x - 0.16 + j * 0.32, 0.62, 0.42, { detail: 0 }); } }
  n.pop(); k.pop();
  // the name on the roof's edge, the giant pump behind it
  const nw = lvl >= 3 ? 4.4 : 3.5, nh = nw * 0.29; for (const s of [k, n, g]) s.push(cx - (lvl >= 2 ? 0.2 : 0.1), h - 0.36, zF + 0.16, 0, 1, -0.22); k.extrude(rectPts(nw, nh, 0.22, true), 0.16, TONE.mustard, 0, 0, -0.08, { n: 2, bevel: 0.03, fade: 0.1 }); sheet.face('name', nw - 0.22, nh - 0.2, k, 0, nh / 2, 0.092, { bright: 1.15 }); if (lvl >= 3) for (let i = 0; i < 6; i++) for (const q of [0.05, nh - 0.05]) g.ball(0.08, 0.08, 0.08, [0xffe08c, 0xfffbe8], (i / 5 - 0.5) * (nw - 0.5), q, 0.1, { detail: 0, fade: 0 }); for (const s of [k, n, g]) s.pop();
  for (const s of [k, n, g]) s.push(...headAt(p, lvl)); giantPump(k, n, g, sheet); for (const s of [k, n, g]) s.pop();
}
function washBay(k, n, g, sheet) {
  const { x0, x1, zB, zF, h, a, b } = BAY, B = 0x4f9ccf, cx = (a + b) / 2, zi = zF - 1.9;
  k.box(x1 - x0, h, zi - zB, CREAM, (x0 + x1) / 2, 0, (zi + zB) / 2, { r: 0, open: 'y' }); k.box(a - x0, h, zF - zi, CREAM, (a + x0) / 2, 0, (zF + zi) / 2, { r: 0, open: 'yz' }); k.box(x1 - b, h, zF - zi, CREAM, (b + x1) / 2, 0, (zF + zi) / 2, { r: 0, open: 'yz' }); k.box(b - a, 0.5, zF - zi, CREAM, cx, h - 0.5, (zF + zi) / 2, { r: 0, open: 'xXz' });
  n.sheet(x1 - x0, zF - zB, 0x8fbfdf, (x0 + x1) / 2, h + 0.02, (zB + zF) / 2); coping(k, [[x0, zB], [x0, zF], [x1, zF], [x1, zB]], B, { y: h, t: 0.24, h: 0.2, over: 0.1, r: 0.06, closed: true });
  n.shaded(corner({ axis: 'z', at: zi, r: 1.3, k: 0.4 }), () => n.sheet(b - a, zF - zi, 0x7ea9bd, cx, 0.03, (zF + zi) / 2, { nz: 3 })); n.box(b - a, h - 0.5, 0.02, 0x3f86b5, cx, 0.03, zi + 0.012, { r: 0, open: 'yYz' });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) n.lathe([[0.33, 0], [0.33, 0.6]], i % 2 ? 0xffffff : RED, cx + s * 0.78, 0.2 + i * 0.6, zF - 0.75, { seg: 7, fade: 0 }); k.box(0.2, h - 0.42, 0.18, B, s < 0 ? a - 0.02 : b + 0.02, 0, zF + 0.03, { r: 0.03, open: 'y' }); }
  sheet.face('wash', 1.9, 0.44, n, cx, h - 0.24, zF + 0.014, { bright: 1.1 });
  [[-54.2, 0.42, -4.4], [-53.35, 0.6, -5.2], [-52.5, 0.36, -4.3], [-52.75, 0.24, -3.75]].forEach(([x, r, z]) => n.ball(r, r, r, [0xa9d8ee, 0xffffff], x, h + r * 0.85, z, { detail: r > 0.5 ? 1 : 0, ry: x })); 
}

function building(group, lvl) {
  const sh = () => [ground({ h: 0.8, k: 0.22 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), glass = new Jets(), p = plan(lvl), sheet = faces(lvl);
  const [z0, z1] = p.is; k.extrude(rectPts(1.1, z1 - z0, 0.4), 0.15, 0xd3ccbd, ISL, 0.01, (z0 + z1) / 2, { flat: true, n: 2, bevel: 0.03, fade: 0 }); n.extrude(rectPts(1.2, z1 - z0 + 0.1, 0.44), 0.07, TONE.mustard, ISL, 0.005, (z0 + z1) / 2, { flat: true, n: 2, bevel: 0, fade: 0 });
  for (const z of p.pumps) pump(k, n, g, z);
  canopy(k, n, g, glass, p, lvl); kiosk(k, n, g, sheet, p, lvl); if (lvl >= 3) washBay(k, n, g, sheet);
  // price tower with a drop on top
  const y = p.tower; k.box(0.24, y - 1.7, 0.2, CREAM, TOWER.x, 0, TOWER.z, { r: 0.03, open: 'yY' }); n.box(0.6, 0.3, 0.5, DEEP, TOWER.x, 0, TOWER.z, { r: 0.04, open: 'y' });
  for (const s of [k, n, g]) s.push(TOWER.x, y - 1.75, TOWER.z, 0, 1, -0.16); k.box(1.5, 1.76, 0.22, TONE.mustard, 0, 0, 0, { r: 0.08 }); sheet.face('price', 1.34, 1.6, n, 0, 0.88, 0.122, { bright: 1.2 }); g.lathe([[0.02, 0], [0.24, 0.1], [0.3, 0.3], [0.2, 0.55], [0, 0.86]], [0xffc95a, 0xfff0bd], 0, 1.78, 0, { seg: 9, fade: 0 }); for (const s of [k, n, g]) s.pop();
  // pay terminal beside the till's cash, air and water
  k.box(0.46, 1.3, 0.36, [darker(RED, 0.2), RED], PAY.x, 0, PAY.z, { r: 0.07, open: 'y' }); n.box(0.34, 0.26, 0.02, 0x8fe0a0, PAY.x, 0.9, PAY.z + 0.19, { r: 0, open: 'z' }); n.box(0.34, 0.14, 0.05, CREAM, PAY.x, 0.62, PAY.z + 0.2, { r: 0, open: 'z' }); n.box(0.58, 0.1, 0.46, CREAM, PAY.x, 1.3, PAY.z, { r: 0.03 });
  if (lvl < 3) { k.box(0.6, 1.0, 0.4, [darker(0x4f9ccf, 0.2), 0x4f9ccf], -54.7, 0, -6.2, { r: 0.07, open: 'y' }); n.drum(0.24, 0.08, CREAM, -54.7, 0.66, -5.98, { axis: 'z', seg: 9, r: 0 }); n.tube([[-54.42, 0.8, -6.1], [-54.1, 0.5, -6.0, 0.2], [-54.2, 0.08, -5.7, 0.2], [-54.6, 0.06, -5.6]], 0.04, TONE.rubber, 0, 0, 0, { sides: 4, bendN: 1, caps: false }); }
  if (lvl >= 4) for (let i = 0; i < 3; i++) { const z = 1.25 + i * 2.15; k.box(0.34, 1.35, 0.42, [darker(CREAM, 0.12), CREAM], -60.6, 0, z, { r: 0.08, open: 'y' }); n.box(0.02, 0.4, 0.3, INK, -60.42, 0.8, z, { r: 0, open: 'x' }); n.box(0.24, 0.3, 0.02, 0x4cbe80, -60.6, 0.86, z + 0.216, { r: 0, open: 'z' }); g.box(0.38, 0.07, 0.46, 0x7dffb0, -60.6, 1.355, z, { r: 0, open: 'y' }); sheet.floor('charge', 1.75, 1.65, -59.45, 0.03, z); }
  GAS.places[lvl - 1].forEach((z, i) => sheet.floor('lane', 1.9, 4.2, GAS.lane, 0.03 + i * 0.004, z + 0.35)); sheet.floor('shade', p.ki.x1 - p.ki.x0, 0.9, (p.ki.x0 + p.ki.x1) / 2, 0.03, p.ki.zF + 0.45); if (lvl >= 3) sheet.floor('shade', 1.1, 0.8, -52.05, 0.03, BAY.zF + 0.4);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); const pane = piece(glass.geometry(), jetMat, { order: 1 }); pane.matrixAutoUpdate = false; group.add(pane); sheet.build(group);
}
// ---------------------------------------------------------------- what moves
/** The nozzle in its holster on a pump at 0, 0, 0 and its hose, as they hang when nobody uses them: the same shapes as the live ones. */
const REST = { out: [0.35, 1.2, -0.17], at: [0.33, 0.86, 0.16] };
const IDLE = () => part('gas|idle', (k) => {
  const [x, y, z] = REST.at; k.tube([[...REST.out], [0.52, 1.06, -0.17, 0.16], [0.52, 0.3, -0.05, 0.2], [0.44, 0.34, 0.12, 0.1], [x + 0.02, y - 0.12, z]], 0.036, TONE.rubber, 0, 0, 0, { sides: 4, bendN: 1, caps: false });
  k.box(0.09, 0.26, 0.09, RED, x + 0.01, y - 0.02, z, { r: 0 }); k.box(0.06, 0.12, 0.06, 0x2b3036, x + 0.03, y - 0.14, z, { r: 0, open: 'Y' });
});
/** One of the crates' fruit (0 to 2), for a hand. */
const FRUIT = (i) => part('gas|fruit' + i, (k) => { k.ball(0.095, 0.088, 0.095, [RED, 0xf0a93c, 0x7fb55a][i], 0, 0, 0, { detail: 1, fade: 0 }); }, []);
export const createFruit = (i = 0) => piece(FRUIT(i));
const NEEDLE = () => part('gas|needle', (k) => { k.extrude([[-0.05, -0.1], [0.05, -0.1], [0.018, 0.47], [-0.018, 0.47]], 0.03, RED, 0, 0, 0, { bevel: 0, fade: 0 }); k.at(0, 0, 0.012, 0, () => k.cyl(0.085, 0.085, 0.035, INK, 0, 0, 0, { seg: 10, r: 0 }), 1, R90); }, []);
const LIT = () => part('gas|globe', (k) => { k.ball(GLOBE.r + 0.015, GLOBE.r * 0.96 + 0.015, GLOBE.r + 0.015, [0xff9d14, 0xffe88f], 0, 0, 0, { detail: 1, fade: 0 }); }, []);
const RAYS = () => part('gas|rays', (k) => { for (let i = 0; i < 7; i++) { const a = -0.1 + (i / 6) * (Math.PI + 0.2), r0 = 0.72, r1 = i % 2 ? 0.98 : 1.14, c = Math.cos(a), s = Math.sin(a); k.box(0.1, r1 - r0, 0.06, 0xffd45e, c * r0, s * r0, 0, { rz: a - R90, r: 0.03, fade: 0 }); } }, []);
const ZONE = new THREE.MeshBasicMaterial({ color: 0x43c98a, side: THREE.DoubleSide }), ARC = 14;
const angle = (k) => Math.PI * 1.25 - Math.max(0, Math.min(1, k)) * Math.PI * 1.5;                 // of the dial: 0 at the lower left, 1 at the lower right
const _m = new THREE.Matrix4();

export const LIVE = 4.0;
export function createGasStation(level = 1) {
  const lvl = Math.max(1, Math.min(5, Math.round(level) || 1)), group = new THREE.Group(), p = plan(lvl), head = new THREE.Group(), [hx, hy, hz, ry, size] = headAt(p, lvl);
  group.userData.world = true;
  group.add(stamp('gas|' + lvl, (g) => building(g, lvl)));
  head.position.set(hx, hy, hz); head.rotation.y = ry; head.scale.setScalar(size); group.add(head);
  const needle = piece(NEEDLE()); needle.position.set(0, DIAL.y, DIAL.z + 0.02); head.add(needle);
  // idle hoses: one mesh for all pumps; a pump whose hose is in use leaves its place in it empty
  const idle = new THREE.InstancedMesh(IDLE(), softMat, p.pumps.length); idle.castShadow = true; group.add(idle);
  const hang = (i, on) => { idle.setMatrixAt(i, on ? _m.makeTranslation(ISL, 0, p.pumps[i]) : _m.makeScale(0, 0, 0)); idle.instanceMatrix.needsUpdate = true; };
  group.pumps = p.pumps.map((z, i) => {
    const outlet = new THREE.Object3D(), rest = new THREE.Object3D(); hang(i, true);
    outlet.position.set(ISL + REST.out[0], REST.out[1], z + REST.out[2]); outlet.rotation.y = R90;
    // the nozzle hangs spout down, its body against the pump
    rest.position.set(ISL + REST.at[0] + 0.05, REST.at[1], z + REST.at[2]); rest.rotation.set(0, -R90, 0); group.add(outlet, rest);
    return { z, outlet, rest, /** true: the idle hose is out of the way, the live one takes over. */ take(on = true) { hang(i, !on); } };
  });
  let k = 0, shown = -1, lit = null, rays = null, on = false, glow = 0, t = 0, zone = null;
  const turn = () => { if (shown !== k) { shown = k; needle.rotation.z = angle(k) - R90; } };
  /** 0..1: the needle, at once (fill the car as smoothly as you like). */
  group.setDial = (v) => { k = Math.max(0, Math.min(1, v || 0)); turn(); };
  /** The part of the dial that is worth stopping in, 0..1; null: none. */
  group.setZone = (a = null, b = 0) => {
    if (a === null) { if (zone) zone.visible = false; return; }
    if (!zone) { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((ARC + 1) * 6), 3)); for (let i = 0; i < ARC; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(ix); zone = new THREE.Mesh(g, ZONE); zone.position.set(0, DIAL.y, DIAL.z + 0.012); zone.frustumCulled = false; head.add(zone); }
    const q = zone.geometry.attributes.position; for (let i = 0; i <= ARC; i++) { const u = angle(a + ((b - a) * i) / ARC), c = Math.cos(u), s = Math.sin(u); q.setXYZ(i * 2, c * 0.3, s * 0.3, 0); q.setXYZ(i * 2 + 1, c * 0.5, s * 0.5, 0); } q.needsUpdate = true; zone.visible = true;
  };
  /** The globe on the giant pump: lit with a wreath of rays (three round numbers in a row), or frosted glass. */
  group.setGlobe = (v) => {
    on = !!v; if (!on || lit) return;
    lit = piece(LIT(), glowMat); rays = piece(RAYS(), glowMat); lit.position.y = rays.position.y = GLOBE.y; rays.rotation.x = -0.5; head.add(lit, rays); lit.visible = rays.visible = false;
  };
  group.update = (dt = 0.016) => {
    if (!lit || (!on && glow === 0)) return;
    t += dt; glow = Math.max(0, Math.min(1, glow + (on ? dt / 0.35 : -dt / 0.35))); const e = glow * glow * (3 - 2 * glow);
    lit.visible = glow > 0.05; lit.scale.setScalar(0.985 + 0.03 * e + 0.012 * Math.sin(t * 5)); rays.visible = glow > 0.05; rays.scale.setScalar(Math.max(0.01, e * (1 + 0.07 * Math.sin(t * 5))));
  };
  turn(); group.group = group;
  return group;
}
