// Ferry terminal (WORLD coordinates, PROPERTIES.ferry). From above: a red and white lighthouse with the station clock (real time) stands on the ticket house.
// The ramp lands at x 50.8, z 18.55..22.05. From west to east: the waiting place with the timetable (x 50.6..51.75), the way out for cars that come off (x 52..53.8), the
// parking bay (55.1, 17.95), the ticket house (56.3..59.65) with the pay pad before its window (57.4, 19.2). In front of it all the waiting lane (z 20.35..22.05, nose west)
// behind the barrier at x 53.8, setOpen(0..1); cars come into it round the ticket house (x 61.5). Luggage by the south-east corner. setNext(text): the lit line under the timetable.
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

const X0 = 56.3, X1 = 59.65, ZB = 15.75, ZF = 18.0, H = 2.75, CX = (X0 + X1) / 2, TZ = 16.75;
const R90 = Math.PI / 2, INKY = 0x1f3444, NAVY = 0x2b4a60, RED = 0xdc5443, WHITE = 0xfbf5e8, ARM = { x: 53.8, y: 1.0, z: 22.4 }, WAIT = { x0: 50.62, x1: 51.75, z0: 15.72, z1: 17.75, y: 2.45 }, WX = (WAIT.x0 + WAIT.x1) / 2, TILT = -0.32, CLOCK = { y: H + 1.42, z: TZ + 0.86 };

function faces() {
  const sheet = new SignSheet(1024, 820), box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = typeof c === 'number' ? css(c) : c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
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
  sheet.cell('lane', 832, 221, (g, w, h) => {
    g.fillStyle = 'rgba(62,92,110,0.62)'; g.fillRect(4, 2, w, h - 4);
    g.strokeStyle = css(WHITE, 0.92); g.lineWidth = 13; g.lineCap = 'butt'; g.beginPath(); g.moveTo(w, 8); g.lineTo(14, 8); g.lineTo(14, h - 8); g.lineTo(w, h - 8); g.stroke();
    g.fillStyle = css(WHITE, 0.9); g.font = `800 104px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FERRY', w * 0.36, h / 2 + 5);
    g.strokeStyle = css(TONE.mustard, 0.95); g.lineWidth = 19; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const x = w * 0.68 + i * 70; g.globalAlpha = 1 - i * 0.22; g.beginPath(); g.moveTo(x + 40, h * 0.27); g.lineTo(x, h / 2); g.lineTo(x + 40, h * 0.73); g.stroke(); } });
  sheet.cell('out', 130, 330, (g, w, h) => { g.strokeStyle = 'rgba(62,92,110,0.6)'; g.lineWidth = 19; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2, h - 14); g.lineTo(w / 2, 24); g.moveTo(26, 66); g.lineTo(w / 2, 20); g.lineTo(w - 26, 66); g.stroke(); });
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
  // ---- waiting place beside the ramp: glass roof, bench, on the roof the timetable
  glassRoof(k, n, jet, { x0: WAIT.x0, x1: WAIT.x1, z0: WAIT.z0, z1: WAIT.z1, y: WAIT.y, c: NAVY, cols: 1, rows: 2, r: 0.3 }); for (const [x, z] of [[WAIT.x0 + 0.1, WAIT.z0 + 0.12], [WAIT.x1 - 0.1, WAIT.z0 + 0.12], [WAIT.x0 + 0.1, WAIT.z1 - 0.12]]) k.box(0.12, 2.47, 0.12, NAVY, x, 0, z, { r: 0, open: 'yY' });
  n.box(1.02, 0.08, 0.4, 0xc78d55, WX, 0.42, 16.12, { r: 0 }); n.box(1.02, 0.32, 0.06, 0xb97f48, WX, 0.54, 15.9, { r: 0 }); for (const s of [-0.38, 0.38]) n.box(0.08, 0.42, 0.34, TONE.iron, WX + s, 0, 16.12, { r: 0, open: 'yY' });
  k.at(WX, WAIT.y + 0.12, 15.98, 0, () => { k.box(1.5, 1.32, 0.09, TONE.mustard, 0, 0, 0, { r: 0.03 }); sheet.face('times', 1.4, 0.874, k, 0, 0.83, 0.052, { bright: 1.12 }); }, 1, TILT);
  // ---- barrier posts, luggage
  for (const z of [ARM.z - 2.38, ARM.z]) { k.box(0.3, 1.08, 0.3, NAVY, ARM.x, 0, z, { r: 0.04, open: 'y' }); n.box(0.36, 0.1, 0.36, TONE.mustard, ARM.x, 1.08, z, { r: 0.02 }); }
  for (const [x, y, z, w, h, d, c, r] of [[60.25, 0, 22.75, 0.82, 0.56, 0.42, 0x3f9a8c, 0.1], [60.2, 0.56, 22.76, 0.62, 0.42, 0.36, RED, -0.12], [59.62, 0, 22.95, 0.36, 0.5, 0.26, TONE.mustard, 0.5]]) { n.at(x, y, z, r, () => { n.box(w, h, d, [darker(c, 0.18), c], 0, 0, 0, { r: 0.05, open: 'y' }); n.box(0.08, h + 0.01, d + 0.02, 0x6b4a35, w * 0.27, 0, 0, { r: 0, open: 'y' }); }); }
  sheet.floor('lane', 6.4, 1.7, 57.25, 0.034, 21.2); sheet.floor('out', 0.7, 1.78, 52.88, 0.034, 17.0); sheet.floor('shade', W, 0.8, CX, 0.034, ZF + 0.4);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group); const pane = piece(jet.geometry(), jetMat, { order: 1 }); pane.matrixAutoUpdate = false; group.add(pane);
}
const ARM_GEO = () => part('ferry|arm', (k) => { for (let i = 0; i < 4; i++) k.box(0.11, 0.11, 0.55, i % 2 ? WHITE : RED, 0, 0, -0.275 - i * 0.55, { r: 0, open: i < 3 ? 'zZ' : 'Z', fade: 0 }); k.box(0.24, 0.24, 0.3, NAVY, 0, -0.07, 0.06, { r: 0.03 }); });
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
  // the lit line under the timetable: its picture is drawn again only when the words change
  let next = null, line = null; const setNext = (text) => {
    if (text === next || typeof document === 'undefined') return; next = text; if (!line) { const c = document.createElement('canvas'); c.width = 320; c.height = 84; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; line = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3675), new THREE.MeshBasicMaterial({ map })); const o = new THREE.Vector3(0, 0.2, 0.052).applyAxisAngle(new THREE.Vector3(1, 0, 0), TILT); line.position.set(WX + o.x, WAIT.y + 0.12 + o.y, 15.98 + o.z); line.rotation.x = TILT; group.add(line); }
    const c = line.material.map.image, g = c.getContext('2d'); g.fillStyle = '#14222e'; g.fillRect(0, 0, 320, 84); g.fillStyle = '#ffd263'; g.font = `700 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 160, 45, 304); line.material.map.needsUpdate = true;
  };
  const wall = (x0, x1, z0, z1) => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
  group.userData.solids = [wall(X0 - 0.05, X1 + 0.05, ZB - 0.1, ZF + 0.08), wall(WX - 0.53, WX + 0.53, 15.92, 16.32), wall(WAIT.x0 + 0.03, WAIT.x0 + 0.17, WAIT.z1 - 0.19, WAIT.z1 - 0.05), ...[ARM.z - 2.38, ARM.z].map((z) => wall(ARM.x - 0.16, ARM.x + 0.16, z - 0.16, z + 0.16))];
  group.setNext = setNext; group.group = group; group.update = update; group.userData.u = update;
  group.setOpen = setOpen; group.userData.setOpen = setOpen;
  return group;
}
