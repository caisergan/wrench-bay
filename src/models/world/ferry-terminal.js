// Ferry terminal (WORLD coordinates, PROPERTIES.ferry). From above: a red and white lighthouse with the station clock (real time) stands on the ticket house.
// The ramp lands at x 50.8, z 18.55..22.05 and the lane to it (z 18.4..22.2) with the pay pad at (56, 20) stays free; so does the parking bay (54.5, 17.4).
// Everything stands in the strip north of the lane (z 15.7..18.2), except the barrier across it, setOpen(0..1), and some luggage by the south-east corner.
import * as THREE from 'three';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts } from './outline.js';
import { ground, undersides, corner } from './shade.js';
import { coping } from './walls.js';
import { awning } from './openings.js';
import { SignSheet, lettering, FONT } from './signs.js';
import { stamp, part, piece, Jets, jetMat, glassRoof } from './home-kit.js';

const X0 = 57.45, X1 = 60.8, ZB = 15.75, ZF = 18.0, H = 2.75, CX = (X0 + X1) / 2, TZ = 16.75;
const R90 = Math.PI / 2, INKY = 0x1f3444, NAVY = 0x2b4a60, RED = 0xdc5443, WHITE = 0xfbf5e8, ARM = { x: 52.3, y: 1.0, z: 22.1 }, CLOCK = { y: H + 1.42, z: TZ + 0.86 };

function faces() {
  const sheet = new SignSheet(1024, 460), box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = typeof c === 'number' ? css(c) : c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  sheet.cell('name', 560, 96, (g, w, h) => { box(g, 0, 0, w, h, NAVY); lettering(g, 'FERRY TICKETS', w / 2 - 2, h / 2 + 2, { size: 66, maxW: w - 50, fill: WHITE, block: 0x152938, depth: 4, shine: false }); });
  sheet.cell('times', 330, 206, (g, w, h) => {
    box(g, 0, 0, w, h, NAVY); box(g, 0, 0, w, 44, TONE.mustard); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = css(NAVY); g.font = `700 30px ${FONT}`; g.fillText('FERRY TIMES', w / 2, 24); g.textAlign = 'left';
    [['08:30', 'NEW HARBOR', 0x8fe8c8], ['12:00', 'NEW HARBOR', 0x8fe8c8], ['17:45', 'LAST BOAT', 0xffb08a]].forEach(([t, n, c], i) => { g.fillStyle = css(WHITE); g.font = `700 34px ${FONT}`; g.fillText(t, 14, 74 + i * 48); g.fillStyle = css(c); g.font = `600 26px ${FONT}`; g.fillText(n, 124, 74 + i * 48, 194); });
  });
  sheet.cell('window', 250, 170, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff0c4'); f.addColorStop(1, '#ecbb7c'); g.fillStyle = f; g.fillRect(0, 0, w, h); box(g, 14, 16, 70, 54, 0x4f9ccf, 4); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(28, 54); g.lineTo(74, 54); g.lineTo(66, 64); g.lineTo(36, 64); g.fill(); g.fillRect(44, 34, 14, 18);
    box(g, 118, 92, 64, 78, NAVY, 20); g.fillStyle = '#c08a63'; g.beginPath(); g.arc(150, 76, 22, 0, 7); g.fill(); box(g, 126, 46, 48, 16, 0xffffff, 6); box(g, 122, 60, 56, 6, NAVY, 3); box(g, 206, 100, 34, 40, INKY, 4); box(g, 0, 138, w, 32, 0xb9793f);
  });
  sheet.cell('door', 96, 206, (g, w, h) => { box(g, 0, 0, w, h, RED); box(g, 12, 14, w - 24, 84, '#cdebf2', 32); box(g, 12, 114, w - 24, 78, lighter(RED, 0.16), 6); box(g, w - 22, 98, 7, 36, TONE.mustard, 3); });
  sheet.cell('clock', 180, 180, (g, w) => { const c = w / 2; g.fillStyle = css(NAVY); g.beginPath(); g.arc(c, c, 89, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(c, c, 76, 0, 7); g.fill(); g.strokeStyle = css(NAVY); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(c + Math.sin(a) * 66, c - Math.cos(a) * 66); g.lineTo(c + Math.sin(a) * (i % 3 ? 58 : 50), c - Math.cos(a) * (i % 3 ? 58 : 50)); g.stroke(); } });
  sheet.cell('buoy', 130, 130, (g, w) => { const c = w / 2; g.lineWidth = 30; g.strokeStyle = '#fbf5e8'; g.beginPath(); g.arc(c, c, 46, 0, 7); g.stroke(); g.strokeStyle = css(RED); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(c, c, 46, i * 1.571 + 0.4, i * 1.571 + 1.17); g.stroke(); } });
  sheet.cell('arrows', 260, 130, (g, w, h) => { g.strokeStyle = css(TONE.mustard, 0.95); g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const x = 34 + i * 78; g.globalAlpha = 1 - i * 0.22; g.beginPath(); g.moveTo(x + 42, 20); g.lineTo(x, h / 2); g.lineTo(x + 42, h - 20); g.stroke(); } });
  sheet.cell('shade', 64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(22,34,46,0.5)'); f.addColorStop(0.4, 'rgba(22,34,46,0.18)'); f.addColorStop(1, 'rgba(22,34,46,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  return sheet;
}

function building(group) {
  const sh = () => [ground({ h: 0.8, k: 0.22 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), jet = new Jets(), sheet = faces(), W = X1 - X0, D = ZF - ZB, cz = (ZB + ZF) / 2;
  // ---- ticket house
  k.box(W, H, D, [darker(WHITE, 0.06), WHITE], CX, 0, cz, { r: 0.1, open: 'yY' }); n.box(W + 0.1, 0.46, D + 0.1, NAVY, CX, 0, cz, { r: 0.04, open: 'yY' }); n.box(W + 0.05, 0.2, D + 0.05, RED, CX, H - 0.32, cz, { r: 0, open: 'yYz' });
  n.shaded([corner({ axis: 'z', at: ZF, r: 0.8, k: 0.28 }), corner({ axis: 'x', at: X0, r: 0.8, k: 0.22 }), corner({ axis: 'x', at: X1, r: 0.8, k: 0.22 })], () => n.sheet(W, D, 0xc5a077, CX, H + 0.02, cz, { nx: 4, nz: 3 })); coping(k, [[X0, ZB], [X0, ZF], [X1, ZF], [X1, ZB]], NAVY, { y: H, t: 0.22, h: 0.2, over: 0.1, r: 0.05, closed: true });
  n.push(0, 0, ZF, 0); k.push(0, 0, ZF, 0); const wx = X0 + 1.12, dx = X1 - 0.72;
  n.box(1.66, 1.16, 0.06, NAVY, wx, 0.98, 0.03, { r: 0, open: 'z' }); sheet.face('window', 1.52, 1.03, n, wx, 1.56, 0.068, { bright: 1.2 }); k.box(1.9, 0.09, 0.4, 0xc78d55, wx, 0.94, 0.2, { r: 0.03, open: 'z' }); n.box(1.72, 0.86, 0.16, [darker(RED, 0.2), RED], wx, 0.08, 0.1, { r: 0, open: 'yz' });
  awning(n, { x: wx, y: 2.42, w: 1.9, out: 0.45, drop: 0.24, c1: RED, c2: WHITE, stripe: 0.38, skirt: 0.12, ribs: 0 });
  n.box(0.98, 2.06, 0.06, NAVY, dx, 0.02, 0.03, { r: 0, open: 'yz' }); sheet.face('door', 0.84, 1.92, n, dx, 1.0, 0.068, { bright: 1.12 }); sheet.face('buoy', 0.56, 0.56, n, wx + 1.07, 1.62, 0.03, { bright: 1.05 });
  k.at(0, H - 0.02, 0.1, 0, () => { k.box(3.2, 0.62, 0.12, TONE.mustard, CX, 0, 0, { r: 0.05 }); sheet.face('name', 3.06, 0.5, k, CX, 0.31, 0.068, { bright: 1.15 }); }, 1, -0.22);
  n.pop(); k.pop();
  // ---- lighthouse with the clock
  const band = (y) => (y < 0.62 || (y > 1.24 && y < 1.86) ? RED : WHITE), R = (y) => 0.86 - y * 0.12;
  for (const [a, b] of [[0, 0.62], [0.62, 1.24], [1.24, 1.86], [1.86, 2.3]]) k.lathe([[R(a), a], [R(b), b]], band((a + b) / 2), CX, H + 0.02, TZ, { seg: 12, fade: 0 });
  k.lathe([[0.6, 2.3], [0.88, 2.4], [0.88, 2.5], [0, 2.5]], NAVY, CX, H + 0.02, TZ, { seg: 12, fade: 0 }); g.lathe([[0.42, 2.5], [0.42, 3.08]], [0xffd884, 0xfff3cd], CX, H + 0.02, TZ, { seg: 8, fade: 0 });
  for (let i = 0; i < 4; i++) n.box(0.06, 0.58, 0.06, NAVY, CX + Math.cos(i * R90 + 0.785) * 0.44, H + 2.52, TZ + Math.sin(i * R90 + 0.785) * 0.44, { r: 0, open: 'yY' }); k.lathe([[0.62, 3.06], [0.5, 3.24], [0, 3.62]], RED, CX, H + 0.02, TZ, { seg: 10, fade: 0 }); n.ball(0.1, 0.1, 0.1, TONE.mustard, CX, H + 3.7, TZ, { detail: 0 });
  n.drum(0.58, 0.3, NAVY, CX, CLOCK.y, CLOCK.z - 0.16, { axis: 'z', seg: 14, r: 0 }); sheet.face('clock', 1.08, 1.08, n, CX, CLOCK.y, CLOCK.z, { bright: 1.1 });
  // ---- waiting place: glass roof, bench
  glassRoof(k, n, jet, { x0: 55.72, x1: 57.32, z0: 15.75, z1: 17.95, y: 2.45, c: NAVY, cols: 1, rows: 2, r: 0.3 }); for (const [x, z] of [[55.85, 17.8], [55.85, 15.9], [57.2, 17.8]]) k.box(0.12, 2.47, 0.12, NAVY, x, 0, z, { r: 0, open: 'yY' });
  n.box(1.2, 0.08, 0.42, 0xc78d55, 56.55, 0.42, 16.25, { r: 0 }); n.box(1.2, 0.34, 0.06, 0xb97f48, 56.55, 0.54, 16.02, { r: 0 }); for (const s of [-0.45, 0.45]) n.box(0.08, 0.42, 0.36, TONE.iron, 56.55 + s, 0, 16.25, { r: 0, open: 'yY' });
  // ---- timetable, barrier posts, luggage
  for (const x of [52.55, 54.05]) k.box(0.09, 1.95, 0.09, TONE.steelDark, x, 0, 16.12, { r: 0, open: 'y' }); k.at(53.3, 1.0, 16.2, 0, () => { k.box(1.72, 1.12, 0.09, TONE.mustard, 0, 0, 0, { r: 0.03 }); sheet.face('times', 1.6, 1.0, k, 0, 0.56, 0.052, { bright: 1.12 }); }, 1, -0.2);
  for (const z of [18.55, 22.1]) { k.box(0.3, 1.08, 0.3, NAVY, ARM.x, 0, z, { r: 0.04, open: 'y' }); n.box(0.36, 0.1, 0.36, TONE.mustard, ARM.x, 1.08, z, { r: 0.02 }); }
  for (const [x, y, z, w, h, d, c, r] of [[60.25, 0, 22.75, 0.82, 0.56, 0.42, 0x3f9a8c, 0.1], [60.2, 0.56, 22.76, 0.62, 0.42, 0.36, RED, -0.12], [59.62, 0, 22.95, 0.36, 0.5, 0.26, TONE.mustard, 0.5]]) { n.at(x, y, z, r, () => { n.box(w, h, d, [darker(c, 0.18), c], 0, 0, 0, { r: 0.05, open: 'y' }); n.box(0.08, h + 0.01, d + 0.02, 0x6b4a35, w * 0.27, 0, 0, { r: 0, open: 'y' }); }); }
  sheet.floor('arrows', 1.9, 0.95, 53.75, 0.034, 20.3); sheet.floor('shade', W, 0.8, CX, 0.034, ZF + 0.4);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group); const pane = piece(jet.geometry(), jetMat, { order: 1 }); pane.matrixAutoUpdate = false; group.add(pane);
}
const ARM_GEO = () => part('ferry|arm', (k) => { for (let i = 0; i < 6; i++) k.box(0.11, 0.11, 0.58, i % 2 ? WHITE : RED, 0, 0, -0.29 - i * 0.58, { r: 0, open: i < 5 ? 'zZ' : 'Z', fade: 0 }); k.box(0.24, 0.24, 0.3, NAVY, 0, -0.07, 0.06, { r: 0.03 }); });
const HAND = (len, w) => part(`ferry|hand${len}`, (k) => k.box(w, len, 0.012, NAVY, 0, -0.05, 0, { r: 0, open: 'z', fade: 0 }));

export function createFerryTerminal() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('ferry', building));
  const hh = piece(HAND(0.3, 0.07)), mh = piece(HAND(0.43, 0.05)), arm = piece(ARM_GEO(), undefined, { cast: true });
  hh.position.set(CX, CLOCK.y, CLOCK.z + 0.012); mh.position.set(CX, CLOCK.y, CLOCK.z + 0.028); arm.position.set(ARM.x, ARM.y, ARM.z); group.add(hh, mh, arm);
  const setOpen = (k) => { arm.rotation.x = Math.max(0, Math.min(1, +k || 0)) * (R90 - 0.05); };
  const update = () => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60; mh.rotation.z = (-m / 60) * Math.PI * 2; hh.rotation.z = (-h / 12) * Math.PI * 2; };
  update(); setOpen(0);
  group.group = group; group.update = update; group.userData.u = update;
  group.setOpen = setOpen; group.userData.setOpen = setOpen;
  return group;
}
