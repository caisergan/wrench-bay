// Bay Classics (WORLD coordinates, PROJECT.showroom): seen into from above. The big idea stands on the back wall: the face of a giant classic car, the
// name in its chrome grille, two headlights that glow, a bumper as wide as three cars. Below it the collection wall: six framed classics, dark until
// that one was restored once. Three turntables on a cream floor; carpet, sunbursts and rings are paint.
// Free ground: cars drive in through the door (x 31..37) to each turntable, a sale sign stands in front of each (z + 2.6), buyers walk round every car.
// So nothing stands on the floor but the desk; no ropes. Nothing crosses the door above.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PROJECT, CLASSICS } from '../../config.js';
import { glowMat } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { Sculpt } from './sculpt.js';
import { ground, undersides, corner, under } from './shade.js';
import { plasterWall, plinth, coping } from './walls.js';
import { floorSheet } from './ground.js';
import { SignSheet, lettering } from './signs.js';
import { ringPts } from './outline.js';
import { stamp, clearMat } from './home-kit.js';
import { createTurntable } from './turntable.js';

const SR = PROJECT.showroom, { minX: X0, maxX: X1, minZ: ZB, maxZ: ZF, height: H } = SR.walls, D0 = SR.door.minX, D1 = SR.door.maxX, DX = (D0 + D1) / 2;
const T = 0.4, R90 = Math.PI / 2, CX = (X0 + X1) / 2, APRON = -25.12;
const NAVY = 0x274459, INK = 0x1c3244, GOLD = 0xe0ab45, RED = 0xd4503f, CREAM = 0xf3ead6, CHROME = 0xd5dde2;
/** Middle of picture i on the back wall, its size. */
const nicheX = (i) => 26.5 + i * 3, PIC = { w: 2.3, h: 1.15, y: 1.5 };

// ---------------------------------------------------------------- floor: hall and forecourt in one sheet
function floor(p) {
  const g = p.g, tables = SR.turntables;
  p.pavers(X0, X1 + 1.5, ZF, APRON, 0.9, 0.62, 0xd9ccb2, { vary: 0.22, seed: 21 });
  p.slabs(X0, X1, ZB, ZF, 1.5, 1.5, 0xeadfc9, { vary: 0.14, seed: 23, jointA: 0.2, cloud: 0.03 });
  g.save(); g.beginPath(); g.rect(X0, ZB, X1 - X0, ZF - ZB); g.clip();
  for (const t of tables) {                                      // sunburst round every turntable
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, b = a + Math.PI / 28; p.poly([[t.x + Math.cos(a) * 2.3, t.z + Math.sin(a) * 2.3], [t.x + Math.cos(a) * 2.72, t.z + Math.sin(a) * 2.72], [t.x + Math.cos(b) * 2.72, t.z + Math.sin(b) * 2.72], [t.x + Math.cos(b) * 2.3, t.z + Math.sin(b) * 2.3]], GOLD, 0.6); }
    p.spot(t.x, t.z, 3.0, 3.0, 0x1c2a36, 0.4);
  }
  p.frame(X0 + 0.3, X1 - 0.3, ZB + 0.3, ZF - 0.36, 0.2, 0.12, NAVY, 0.85); p.frame(X0 + 0.46, X1 - 0.46, ZB + 0.46, ZF - 0.52, 0.15, 0.05, GOLD, 0.9);
  g.restore();
  // carpet: from the kerb through the door, along the front of the three stages
  const c = 0x923a39, a = DX - 1.65, b = DX + 1.65, z0 = -29.42, z1 = -28.12, x0 = X0 + 0.95, x1 = SR.desk.x - 1.5;
  p.rr(x0, x1, z0, z1, 0.12, c); p.rr(a, b, z0, APRON, 0.12, c);
  const edge = [[x0 + 0.12, z0 + 0.12], [x1 - 0.12, z0 + 0.12], [x1 - 0.12, z1 - 0.12], [b - 0.12, z1 - 0.12], [b - 0.12, APRON - 0.12], [a + 0.12, APRON - 0.12], [a + 0.12, z1 - 0.12], [x0 + 0.12, z1 - 0.12], [x0 + 0.12, z0 + 0.12]];
  p.line(edge, 0.07, 0xf0c468, 0.95); p.fill(D0, a, ZF - 0.16, ZF, GOLD, 0.9); p.fill(b, D1, ZF - 0.16, ZF, GOLD, 0.9);
  p.spot(SR.desk.x, SR.desk.z, 1.7, 0.9, 0x1c2a36, 0.4);
  p.edge('n', X0, X1, ZB, ZF, 1.1, 0.4); p.edge('w', X0, X1, ZB, ZF, 0.9, 0.34); p.edge('e', X0, X1, ZB, ZF, 0.9, 0.3);
  for (const [q, r] of [[X0, D0], [D1, X1 + 0.6]]) p.edge('n', q, r, ZF, APRON, 0.7, 0.36);
  p.grain(0.05);
}

// ---------------------------------------------------------------- the six pictures
/** A flame with three points out of a pipe at x, y: lean = to the right of upright, l = its length. */
function flame(g, x, y, lean, l) {
  g.save(); g.translate(x, y); g.rotate(lean); g.lineJoin = 'round';
  for (const [c, k, w] of [['#cf2a08', 1, 3], ['#ff8412', 1, 0], ['#ffe67a', 0.58, 0]]) {
    g.beginPath(); g.moveTo(-3.5 * k, 0); g.bezierCurveTo(-9 * k, -0.34 * l * k, -3 * k, -0.5 * l * k, -7 * k, -0.76 * l * k); g.quadraticCurveTo(-1 * k, -0.68 * l * k, 0, -0.55 * l * k); g.quadraticCurveTo(3 * k, -0.76 * l * k, 0, -l * k);
    g.quadraticCurveTo(8 * k, -0.72 * l * k, 5 * k, -0.42 * l * k); g.quadraticCurveTo(9 * k, -0.48 * l * k, 9 * k, -0.62 * l * k); g.quadraticCurveTo(11 * k, -0.24 * l * k, 3.5 * k, 0); g.closePath();
    if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.fillStyle = c; g.fill();
  }
  g.restore();
}
/** Side views on a 336 x 168 card, ground at y = 128, nose to the left. body(g) fills the shape; the rest is only drawn on a lit card. */
const CARS = {
  bubble: { hex: 0x63b7b0, wheels: [[128, 17], [212, 17]], body: (g) => { g.moveTo(98, 122); g.bezierCurveTo(88, 84, 118, 82, 130, 78); g.bezierCurveTo(146, 40, 206, 42, 222, 84); g.bezierCurveTo(240, 88, 246, 108, 240, 122); }, glass: (g) => { g.moveTo(140, 82); g.bezierCurveTo(152, 54, 172, 54, 174, 54); g.lineTo(174, 82); g.closePath(); g.moveTo(182, 54); g.bezierCurveTo(200, 56, 208, 72, 210, 82); g.lineTo(182, 82); } },
  woody: { hex: 0xc9604a, wheels: [[100, 20], [244, 20]], body: (g) => { g.moveTo(48, 120); g.lineTo(48, 96); g.quadraticCurveTo(52, 82, 112, 80); g.lineTo(132, 50); g.quadraticCurveTo(136, 46, 146, 46); g.lineTo(278, 46); g.quadraticCurveTo(288, 48, 290, 60); g.lineTo(294, 120); }, glass: (g) => { g.moveTo(128, 78); g.lineTo(142, 55); g.lineTo(166, 55); g.lineTo(166, 78); g.closePath(); g.rect(174, 55, 48, 23); g.rect(230, 55, 46, 23); }, extra: (g) => { g.fillStyle = '#b9793f'; g.fillRect(134, 84, 152, 28); g.strokeStyle = '#7d4d28'; g.lineWidth = 5; for (const x of [134, 184, 234, 286]) { g.beginPath(); g.moveTo(x, 84); g.lineTo(x, 112); g.stroke(); } g.strokeRect(134, 84, 152, 28); } },
  surfvan: { hex: 0xe8a93e, wheels: [[102, 18], [238, 18]], body: (g) => { g.moveTo(56, 120); g.lineTo(58, 86); g.quadraticCurveTo(66, 46, 92, 44); g.lineTo(274, 44); g.quadraticCurveTo(288, 46, 288, 62); g.lineTo(288, 120); }, glass: (g) => { g.moveTo(74, 76); g.quadraticCurveTo(80, 56, 92, 55); g.lineTo(108, 55); g.lineTo(108, 76); g.closePath(); for (const x of [118, 160, 202, 244]) g.rect(x, 55, 32, 21); }, extra: (g) => { g.fillStyle = '#fff6e4'; g.fillRect(58, 86, 230, 9); g.beginPath(); g.ellipse(176, 32, 92, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#d4503f'; g.lineWidth = 4; g.beginPath(); g.moveTo(90, 32); g.lineTo(262, 32); g.stroke(); } },
  hotrod: { hex: 0x3b82c4, wheels: [[90, 18], [244, 25]], body: (g) => { g.moveTo(86, 108); g.lineTo(86, 64); g.lineTo(106, 66); g.lineTo(110, 49); g.quadraticCurveTo(148, 46, 155, 68); g.lineTo(162, 84); g.lineTo(178, 82); g.quadraticCurveTo(184, 50, 206, 46); g.quadraticCurveTo(230, 46, 234, 74); g.quadraticCurveTo(268, 66, 280, 104); g.lineTo(262, 104); g.quadraticCurveTo(244, 84, 226, 116); }, glass: (g) => { g.moveTo(184, 80); g.quadraticCurveTo(190, 58, 204, 56); g.lineTo(222, 58); g.lineTo(226, 78); },
    extra: (g) => {
      const box = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); };
      box('#3a4048', 100, 62, 64, 46); box('#2a2e34', 80, 104, 90, 7); box('#b23a2a', 104, 88, 56, 16); box('#ccd5da', 102, 70, 60, 14); box('#3a4048', 108, 74, 48, 5); box('#ccd5da', 84, 62, 14, 44); box('#e3a02f', 89, 50, 4, 12);
      g.fillStyle = '#d12a1e'; g.beginPath(); g.moveTo(104, 68); g.lineTo(108, 46); g.quadraticCurveTo(150, 42, 158, 68); g.fill();
      for (let i = 0; i < 4; i++) { const x = 104 + i * 14; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = '#dfe5e9'; g.beginPath(); g.moveTo(x, 98); g.lineTo(x + 12, 84); g.stroke(); } for (let i = 0; i < 4; i++) flame(g, 117 + i * 14, 83, 0.5 + i * 0.09, [27, 35, 32, 43][i]);
      g.lineJoin = 'round'; g.beginPath(); g.moveTo(164, 114); g.lineTo(164, 86); g.lineTo(176, 86); g.quadraticCurveTo(206, 93, 234, 87); g.quadraticCurveTo(204, 98, 190, 97); g.quadraticCurveTo(214, 104, 230, 100); g.quadraticCurveTo(204, 114, 178, 114); g.closePath(); g.strokeStyle = '#fff4cc'; g.lineWidth = 4; g.stroke(); { const c = g.createLinearGradient(164, 0, 232, 0); c.addColorStop(0, '#ffb60c'); c.addColorStop(1, '#ee3f08'); g.fillStyle = c; } g.fill();
    } },
  finback: { hex: 0xe79aa8, wheels: [[96, 19], [236, 19]], body: (g) => { g.moveTo(30, 116); g.lineTo(32, 92); g.quadraticCurveTo(60, 80, 118, 80); g.lineTo(140, 54); g.lineTo(206, 54); g.lineTo(228, 80); g.lineTo(306, 58); g.lineTo(300, 86); g.lineTo(304, 116); }, glass: (g) => { g.moveTo(132, 79); g.lineTo(147, 61); g.lineTo(170, 61); g.lineTo(170, 79); g.closePath(); g.moveTo(178, 61); g.lineTo(201, 61); g.lineTo(215, 79); g.lineTo(178, 79); }, extra: (g) => { g.fillStyle = '#e6ecef'; g.fillRect(34, 96, 264, 6); g.fillStyle = '#d4503f'; g.fillRect(292, 74, 10, 14); } },
  gt: { hex: 0x3f79b8, wheels: [[92, 20], [242, 20]], body: (g) => { g.moveTo(36, 118); g.quadraticCurveTo(34, 98, 60, 92); g.quadraticCurveTo(104, 82, 136, 84); g.quadraticCurveTo(170, 56, 204, 58); g.quadraticCurveTo(246, 64, 292, 88); g.lineTo(298, 118); }, glass: (g) => { g.moveTo(148, 84); g.quadraticCurveTo(172, 66, 188, 66); g.lineTo(188, 84); g.closePath(); g.moveTo(196, 66); g.quadraticCurveTo(222, 68, 240, 84); g.lineTo(196, 84); }, extra: (g) => { g.fillStyle = '#fff6e4'; g.fillRect(40, 102, 256, 7); } },
};
function card(g, id, on) {
  const w = 336, h = 168, car = CARS[id] ?? CARS.gt;
  g.fillStyle = on ? '#f6e3b4' : css(0x1b2f40); g.fillRect(0, 0, w, h);
  if (on) { g.fillStyle = '#efcf87'; for (let i = 0; i < 9; i++) { const a = Math.PI + ((i * 2 + 0.5) * Math.PI) / 18, b = a + Math.PI / 18; g.beginPath(); g.moveTo(w / 2, 128); g.lineTo(w / 2 + Math.cos(a) * 300, 128 + Math.sin(a) * 300); g.lineTo(w / 2 + Math.cos(b) * 300, 128 + Math.sin(b) * 300); g.fill(); } g.fillStyle = '#c98f4c'; g.fillRect(0, 128, w, 40); }
  else { g.fillStyle = css(0x162736); g.fillRect(0, 128, w, 40); }
  const dim = css(0x4d687b);
  g.fillStyle = on ? css(car.hex) : dim; g.beginPath(); car.body(g); g.closePath(); g.fill();
  if (on) { car.extra?.(g); g.fillStyle = '#2c4654'; g.beginPath(); car.glass(g); g.closePath(); g.fill(); }
  for (const [x, r] of car.wheels) { for (const [q, c] of [[r + 5, on ? css(car.hex) : css(0x1b2f40)], [r, on ? '#262c33' : dim], [r * 0.55, on ? '#e6ecef' : css(0x1b2f40)]]) { if (q > r && on) continue; g.fillStyle = c; g.beginPath(); g.arc(x, 128 - r + 6, q, 0, 7); g.fill(); } }
  if (!on) lettering(g, '?', w / 2, 84, { size: 62, fill: 0xe0ab45, block: null, shine: false });
}
/** One canvas and one mesh for all six; redrawn when the collection grows. */
function collection() {
  const c = document.createElement('canvas'); c.width = 1016; c.height = 340;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c), list = []; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  for (let i = 0; i < 6; i++) {
    const q = new THREE.PlaneGeometry(PIC.w, PIC.h), uv = q.attributes.uv, u0 = (i % 3) * 340, v0 = (i / 3 | 0) * 172;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (u0 + uv.getX(k) * 336) / 1016, 1 - (v0 + (1 - uv.getY(k)) * 168) / 340);
    list.push(q.translate(nicheX(i), PIC.y, ZB + 0.115));
  }
  const mesh = new THREE.Mesh(mergeGeometries(list, false), new THREE.MeshBasicMaterial({ map: tex, color: 0xe6e6e6 })); for (const q of list) q.dispose();
  let shown = null;
  const set = (ids = []) => {
    const have = new Set(ids), key = CLASSICS.map((k) => +have.has(k.id)).join('');
    if (key === shown) return; shown = key;
    for (let i = 0; i < 6; i++) { g.save(); g.translate((i % 3) * 340, (i / 3 | 0) * 172); g.beginPath(); g.rect(0, 0, 336, 168); g.clip(); card(g, CLASSICS[i]?.id, have.has(CLASSICS[i]?.id)); g.restore(); }
    tex.needsUpdate = true;
  };
  set([]);
  return { mesh, set };
}

// ---------------------------------------------------------------- building
function faces() {
  const sheet = new SignSheet(1024, 256);
  sheet.cell('sign', 1000, 200, (g, w, h) => {
    g.fillStyle = css(INK); g.fillRect(0, 0, w, h);
    g.fillStyle = css(0x2d4d64); for (let i = 0; i < 9; i++) g.fillRect(0, 8 + i * 22, w, 7);        // bars of the grille
    g.fillStyle = css(INK); g.beginPath(); g.roundRect(120, 10, w - 240, h - 20, 40); g.fill();
    lettering(g, 'BAY CLASSICS', w / 2 - 3, 84, { size: 116, maxW: 700, fill: 0xf8d27c, block: 0x6b4d1d, depth: 6, shine: false });
    lettering(g, 'RESTORED - POLISHED - SOLD', w / 2, 164, { size: 40, maxW: 640, fill: TONE.cream, block: null, shine: false });
  });
  return sheet;
}
/** The car's face, 9.2 m wide, standing on y = 0 and looking to the street. */
function giantFace(k, n, g, sheet) {
  k.extrude([[-4.5, 0.12, 0.2], [4.5, 0.12, 0.2], [4.55, 1.36, 0.55, 3], [3.0, 1.5, 0.35, 2], [2.62, 2.0, 0.5, 3], [-2.62, 2.0, 0.5, 3], [-3.0, 1.5, 0.35, 2], [-4.55, 1.36, 0.55, 3]], 0.46, [darker(RED, 0.2), lighter(RED, 0.06)], 0, 0, -0.4, { bevel: 0.1, fade: 0 });
  n.extrude([[-2.86, 0.4, 0.3], [2.86, 0.4, 0.3], [2.86, 1.66, 0.3], [-2.86, 1.66, 0.3]], 0.1, CHROME, 0, 0, 0.04, { bevel: 0.035, n: 2, fade: 0 });
  sheet.face('sign', 5.5, 1.1, k, 0, 1.03, 0.148, { bright: 1.15 });
  for (const s of [-1, 1]) {
    n.at(s * 3.74, 0.86, 0.05, 0, () => n.lathe([[0.62, 0], [0.62, 0.1, 0.03], [0.5, 0.2, 0.04], [0.44, 0.12]], CHROME, 0, 0, 0, { seg: 16, fade: 0 }), 1, R90);
    g.at(s * 3.74, 0.86, 0.13, 0, () => g.lathe([[0.47, 0], [0.32, 0.12, 0.1, 2], [0, 0.17]], [0xffd884, 0xfff3cd], 0, 0, 0, { seg: 14, fade: 0 }), 1, R90);
    n.box(0.3, 0.52, 0.34, CHROME, s * 1.9, -0.02, 0.3, { r: 0.08 });
  }
  k.box(9.4, 0.26, 0.34, CHROME, 0, 0.1, 0.22, { r: 0.1 }); n.box(9.0, 0.07, 0.03, darker(CHROME, 0.35), 0, 0.2, 0.395, { r: 0, open: 'z' });
  n.box(0.12, 0.06, 0.5, CHROME, 0, 1.98, -0.16, { r: 0.02, open: 'y' }); n.extrude(ringPts(5, 0.3, { inner: 0.13, turn: R90 }), 0.09, 0xf0bf55, 0, 2.3, -0.1, { bevel: 0.02, fade: 0 });
}
/** Reception desk: the front of a coral classic with a counter on its hood. Looks to the street, 2.2 x 0.8. */
function desk(k, n, g) {
  const { x, z } = SR.desk, zf = z + 0.4;
  k.box(2.2, 0.78, 0.76, [darker(0x3f9a8c, 0.18), 0x3f9a8c], x, 0.14, z, { r: 0.16, n: 2 }); k.box(1.9, 0.16, 0.6, 0x22303a, x, 0.02, z, { r: 0, open: 'y' });
  k.box(2.3, 0.09, 0.86, 0xc78d55, x, 0.93, z - 0.02, { r: 0.04 }); n.box(2.34, 0.16, 0.16, CHROME, x, 0.16, zf - 0.02, { r: 0.05 });
  for (let i = 0; i < 4; i++) n.box(0.96, 0.05, 0.05, CHROME, x, 0.42 + i * 0.1, zf - 0.01, { r: 0.015, open: 'z' }); n.box(1.0, 0.42, 0.03, INK, x, 0.4, zf - 0.03, { r: 0, open: 'z' });
  for (const s of [-1, 1]) { n.drum(0.2, 0.07, CHROME, x + s * 0.8, 0.62, zf, { axis: 'z', seg: 12 }); g.drum(0.15, 0.05, [0xffd884, 0xfff3cd], x + s * 0.8, 0.62, zf + 0.03, { axis: 'z', seg: 10 }); }
  n.box(0.42, 0.24, 0.34, CREAM, x + 0.55, 1.02, z - 0.02, { r: 0.05 }); n.box(0.34, 0.2, 0.05, INK, x + 0.55, 1.26, z - 0.08, { r: 0.02 }); n.box(0.3, 0.03, 0.22, 0xffffff, x - 0.45, 1.02, z, { r: 0, ry: 0.3, open: 'y' });
  n.ball(0.07, 0.065, 0.07, GOLD, x - 0.02, 1.03, z + 0.18, { detail: 1, cut: -0.1 });
}
function building(group) {
  const sh = () => [ground({ h: 0.8, k: 0.22 }), undersides()], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), g = new Sculpt(), glass = new Sculpt(), sheet = faces();
  // ---- walls: solid core, faces inside and outside, cream cap with a gold line
  const cz = (ZB + ZF) / 2, d = ZF - ZB;
  k.box(X1 - X0 + T * 2 - 0.04, H, T - 0.04, NAVY, CX, 0, ZB - T / 2, { r: 0, open: 'y' }); for (const s of [-1, 1]) k.box(T - 0.04, H, d - 0.04, NAVY, s < 0 ? X0 - T / 2 : X1 + T / 2, 0, cz, { r: 0, open: 'y' });
  n.shaded([corner({ axis: 'x', at: X0, r: 0.9, k: 0.3, to: ZF - 0.5 }), corner({ axis: 'x', at: X1, r: 0.9, k: 0.3, to: ZF - 0.5 }), under({ y: H, h: 0.5, k: 0.18 })], () => n.at(0, 0, ZB, 0, () => { plasterWall(n, { x0: X0, x1: X1, y1: H, c: 0x2f5068, step: 1.5, ys: [0, 0.6, H] }); plinth(n, [[X0, 0], [X1, 0]], INK, { h: 0.34, out: 0.06 }); }));
  for (const [x, ry, a, b] of [[X0, R90, -ZF, -ZB], [X1, -R90, ZB, ZF]]) n.at(x, 0, 0, ry, () => { plasterWall(n, { x0: a, x1: b, y1: H, c: CREAM, step: 2.4, ys: [0, 1.02, H] }); n.box(b - a, 0.98, 0.06, NAVY, (a + b) / 2, 0, 0.03, { r: 0.02, open: 'yzxX' }); n.box(b - a, 0.07, 0.1, GOLD, (a + b) / 2, 0.98, 0.05, { r: 0.02, open: 'zxX' }); });
  for (const [x, ry, a, b] of [[X0 - T, -R90, ZB - T, ZF], [X1 + T, R90, -ZF, -ZB + T]]) n.at(x, 0, 0, ry, () => { plasterWall(n, { x0: a, x1: b, y1: H, c: CREAM, step: 3, ys: [0, 0.9, H] }); plinth(n, [[a, 0], [b, 0]], NAVY, { h: 0.5, out: 0.07 }); });
  coping(k, [[X0 - T, ZF], [X0 - T, ZB - T], [X1 + T, ZB - T], [X1 + T, ZF]].reverse(), CREAM, { y: H, t: T, h: 0.14, over: 0.08, r: 0.05 });
  // ---- pictures: gold frames, a lamp bar over each
  for (let i = 0; i < 6; i++) { const x = nicheX(i); n.box(PIC.w + 0.2, PIC.h + 0.2, 0.09, GOLD, x, PIC.y - PIC.h / 2 - 0.1, ZB + 0.05, { r: 0.03, open: 'z', fade: 0 }); n.box(0.9, 0.07, 0.09, GOLD, x, PIC.y + PIC.h / 2 + 0.22, ZB + 0.24, { r: 0.02 }); n.box(0.06, 0.06, 0.22, GOLD, x, PIC.y + PIC.h / 2 + 0.23, ZB + 0.12, { r: 0, open: 'zZ' }); g.box(0.8, 0.03, 0.06, 0xfff0bd, x, PIC.y + PIC.h / 2 + 0.185, ZB + 0.24, { r: 0, open: '' }); }
  // ---- the face on the back wall
  for (const s of [k, n, g]) s.push(CX, H + 0.16, ZB - 0.12, 0, 1, -0.2); giantFace(k, n, g, sheet); for (const s of [k, n, g]) s.pop();
  // ---- front: knee wall, glass, pillars with globes; the door stays open to the sky
  const zc = ZF - 0.15;
  for (const [a, b] of [[X0, D0 - 0.42], [D1 + 0.42, X1]]) {
    const w = b - a, m = Math.round(w / 1.8); k.box(w, 0.5, 0.24, [darker(NAVY, 0.2), NAVY], (a + b) / 2, 0, zc, { r: 0.03, open: 'yxX' }); n.box(w, 0.07, 0.32, GOLD, (a + b) / 2, 0.5, zc, { r: 0.025, open: 'xX' });
    for (let i = 1; i < m; i++) n.box(0.07, 0.98, 0.07, GOLD, a + (i * w) / m, 0.56, zc, { r: 0, open: 'yY' }); n.box(w, 0.07, 0.1, GOLD, (a + b) / 2, 1.52, zc, { r: 0.02, open: 'xX' });
    glass.curtain([[a, zc], [b, zc]], [0.57, 1.52], 0xffffff);
  }
  for (const [x, w, h] of [[X0 - T / 2, 0.62, 2.72], [D0 - 0.21, 0.42, 1.95], [D1 + 0.21, 0.42, 1.95], [X1 + T / 2, 0.62, 2.72]]) {
    k.box(w, h, w > 0.5 ? 0.6 : 0.36, [darker(CREAM, 0.1), CREAM], x, 0, w > 0.5 ? ZF - 0.2 : zc, { r: 0.05, open: 'y' }); const zp = w > 0.5 ? ZF - 0.2 : zc, dp = w > 0.5 ? 0.6 : 0.36;
    n.box(w + 0.07, 0.42, dp + 0.07, NAVY, x, 0, zp, { r: 0.03, open: 'y' }); n.box(w + 0.1, 0.1, dp + 0.1, GOLD, x, h, zp, { r: 0.03 }); g.ball(w * 0.34, w * 0.34, w * 0.34, [0xffc95a, 0xfff0bd], x, h + 0.1 + w * 0.3, zp, { detail: 1, fade: 0 });
  }
  desk(k, n, g);
  const x1 = X1 + 1.45, f = floorSheet({ x0: X0, x1, z0: ZB, z1: APRON, y: 0.03, parts: [[X0, X1, ZB, ZF], [X0 + 2.55, x1, ZF, APRON]] }, floor);
  group.add(f); k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); glass.build(group, clearMat, { cast: false, receive: false }); sheet.build(group);
}

export function createShowroom() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.add(stamp('showroom', building));
  const wall = collection(); group.add(wall.mesh);
  const turntables = SR.turntables.map((t) => { const tt = createTurntable(); tt.group.position.set(t.x, 0.03, t.z); group.add(tt.group); return tt; });
  const update = (dt) => { for (const t of turntables) t.update(dt); };
  return { group, turntables, update, setCollection: wall.set };
}
