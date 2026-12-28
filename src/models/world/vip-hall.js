// The Platinum Club (WORLD coordinates, VIP in config.town.js): the best room in town, and it belongs to a garage. No roof, an open front to the street.
// The floor is the picture: a sunburst in two close tones whose centre is the turntable, and three calm circles on it (turntable, lift bays, lounge rug). Two gold
// lines carry on from the red carpet to the lounge. One accent, velvet red: carpet, sofas, rope. Everything else is navy, cream stone, walnut and a little gold.
// Free ground: tools/vip-plan.mjs draws and checks every way of cars and people; places are in vip-places.js.
import * as THREE from 'three';
import { VIP, PROPERTIES } from '../../config.js';
import { glowMat } from '../voxel.js';
import { css, darker, lighter, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { ground, corner, undersides, lamp, under } from './shade.js';
import { core, plasterWall, plinth, coping } from './walls.js';
import { rectPts } from './outline.js';
import { floorSheet } from './ground.js';
import { SignSheet, fitFont, FONT } from './signs.js';
import { stamp, centreOf } from './home-kit.js';
import { CLUB as K, emblem, tubSofa, ropePost, rope } from './vip-kit.js';
import { PLACES, hallSolids, ropePosts } from './vip-places.js';
import { LIFT_RING } from './lift.js';

const W = VIP.walls, F = VIP.forecourt, H = W.height, T = W.thickness, R90 = Math.PI / 2, TT = VIP.turntable, C = VIP.redCarpet, FLOOR = 0.0145;
const PITCH = (W.maxX - W.minX) / 8, SCONCES = [1, 2, 4, 6, 7].map((i) => W.minX + PITCH * i), PANEL = 1.5;

// ------------------------------------------------------------------ floor: hall and forecourt in one sheet
function paint(p) {
  const g = p.g, clip = (x0, x1, z0, z1, fn) => { g.save(); g.beginPath(); g.rect(x0, z0, x1 - x0, z1 - z0); g.clip(); fn(); g.restore(); };
  const disc = (x, z, r, c, a = 1) => { g.fillStyle = css(c, a); g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }, ring = (x, z, r, w, c, a = 1) => { g.strokeStyle = css(c, a); g.lineWidth = w; g.beginPath(); g.arc(x, z, r, 0, 7); g.stroke(); };
  const N = 24, burst = (c) => { for (let i = 0; i < N; i += 2) { const a = ((i + 0.5) / N) * Math.PI * 2, b = a + (Math.PI * 2) / N; p.poly([[TT.x, TT.z], [TT.x + Math.cos(a) * 30, TT.z + Math.sin(a) * 30], [TT.x + Math.cos(b) * 30, TT.z + Math.sin(b) * 30]], c); } };
  const I = K.ink, lane = mix(K.stone, 0x6e6a66, 0.2), q = VIP.queueLaneZ, e = VIP.carEntry[1].x, out = VIP.carExit[0].x;
  // ---- forecourt: warm stone
  clip(F.minX, F.maxX, F.minZ, F.maxZ, () => {
    p.fill(F.minX, F.maxX, F.minZ, F.maxZ, K.stone); burst(lighter(K.stone, 0.16));
    // the way in and the way out, one quiet tone darker
    const road = (pts) => { g.strokeStyle = css(lane); g.lineWidth = 1.9; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...pts[0]); g.arcTo(...pts[1], ...pts[2], 1.3); g.lineTo(...pts[2]); g.stroke(); };
    const end = VIP.queueSlots[0].x + 1.75; road([[e, F.maxZ + 1], [e, q], [end - 0.3, q]]); p.rr(end - 0.9, end, q - 0.95, q + 0.95, 0.35, lane); road([[TT.x, TT.z], [out, TT.z], [out, F.maxZ + 1]]);
    for (const s of VIP.queueSlots) p.frame(s.x - 1.62, s.x + 1.62, q - 0.88, q + 0.88, 0.3, 0.06, K.cream, 0.9);
    // the name again, laid into the stone: the sign on the back wall is out of the picture for somebody on the street
    p.text('PLATINUM CLUB', (PLACES.beds[0].x0 + PLACES.beds[1].x1) / 2, 9.33, 0.86, K.navy, 0.9, { weight: 600, spacing: 16 });
    p.arrow(e, 10.0, '-z', 0.8, K.cream, 0.95, { shaft: 0.13, head: 0.44 }); p.arrow(out, 9.4, '+z', 0.8, K.cream, 0.95, { shaft: 0.13, head: 0.44 });
  });
  // ---- hall: dark and polished
  clip(W.minX, W.maxX, W.minZ, W.maxZ, () => {
    p.fill(W.minX, W.maxX, W.minZ, W.maxZ, K.floor); burst(lighter(K.floor, 0.045));
    // lift bays: a paler disc, so that a black limousine stands out; its edge is where the lift's ring of light lies
    for (const b of VIP.bays) { disc(b.x, b.z, LIFT_RING.r, 0x5d7183); ring(b.x, b.z, LIFT_RING.r, 0.09, K.gold); }
    // from the carpet to the lounge
    const u = PLACES.rug, x0 = C.x - C.width / 2 + 0.05, x1 = C.x + C.width / 2 - 0.05; for (const x of [x0, x1]) p.fill(x - 0.045, x + 0.045, u.z, W.maxZ, K.gold);
    p.spot(u.x + 0.03, u.z + 0.08, u.r * 1.12, u.r * 1.12, I, 0.75); disc(u.x, u.z, u.r, K.cream); ring(u.x, u.z, u.r - 0.2, 0.07, K.navy, 0.85);
  });
  // the circle to walk while polishing: a pale stone disc that reaches a little into the hall; one gold line runs along the threshold and round it
  const P = VIP.polishRing.outer, half = Math.acos((TT.z - W.maxZ) / P); disc(TT.x, TT.z, P, lighter(K.stone, 0.5));
  g.strokeStyle = css(K.gold); g.lineWidth = 0.09; g.lineJoin = 'round'; g.beginPath(); g.moveTo(W.minX, W.maxZ); g.arc(TT.x, TT.z, P, -R90 - half, -R90 + half); g.lineTo(W.maxX, W.maxZ); g.stroke();
  p.grain(0.03);
  // ---- light and shade
  for (const x of SCONCES) { p.spot(x, W.minZ + 0.2, 0.8, 3.1, K.warm, 0.36); }
  p.edge('n', W.minX, W.maxX, W.minZ, W.maxZ, 0.5, 0.5, I); p.edge('w', W.minX, W.maxX, W.minZ, W.maxZ, 1.0, 0.42, I); p.edge('e', W.minX, W.maxX, W.minZ, W.maxZ, 1.0, 0.36, I);
  p.spot(TT.x, TT.z, 2.95, 2.95, I, 0.42);
  for (const s of VIP.loungeSpots) p.spot(s.x + 0.02, s.z + 0.04, 0.62, 1.0, I, 0.5);
  p.spot(PLACES.table.x, PLACES.table.z, 0.45, 0.45, I, 0.4); for (const t of PLACES.trees) p.spot(t.x, t.z + 0.08, 0.62, 0.62, I, 0.55); for (const o of ropePosts()) p.spot(o.x, o.z, 0.26, 0.26, I, 0.35);
  for (const b of PLACES.beds) p.spot((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2 + 0.05, (b.x1 - b.x0) * 0.62, 0.62, I, 0.4); for (const s of PLACES.pillars) p.spot(s.x, s.z + 0.35, 0.8, 0.7, I, 0.4);
}

// ------------------------------------------------------------------ walls, sign, lamps
/** Large walnut panels with a dark joint between them. */
function panels(n, x0, x1, y0, y1) {
  const m = Math.round((x1 - x0) / PITCH), w = (x1 - x0) / m, line = [[x0, 0.03]];
  for (let i = 1; i < m; i++) { const x = x0 + i * w; line.push([x - 0.045, 0.03, 0.01], [x - 0.045, 0], [x + 0.045, 0], [x + 0.045, 0.03, 0.01]); }
  line.push([x1, 0.03]); n.curtain(line, [y0, y0 + 0.5, y1], K.walnut, 0, 0, 0, { tone: (x, z) => (z < 0.01 ? 0.45 : 1) });
}
function shell({ k, n, g, sheet }) {
  const shades = [ground({ h: 0.7, k: 0.25 }), under({ y: H, h: 0.4, k: 0.12 }), corner({ axis: 'x', at: W.minX, r: 1.1, k: 0.26, to: W.minZ + 0.4 }), corner({ axis: 'x', at: W.maxX, r: 1.1, k: 0.26, to: W.minZ + 0.4 }), corner({ axis: 'z', at: W.minZ, r: 1.1, k: 0.26, to: W.minX + 0.2 }), corner({ axis: 'z', at: W.minZ, r: 1.1, k: 0.26, from: W.maxX - 0.2 }), ...SCONCES.map((x) => lamp({ x, y: 2.0, z: W.minZ + 0.3, r: 1.5, k: 0.75 }))];
  const frames = { back: [0, 0, W.minZ, 0], left: [W.minX, 0, 0, R90], right: [W.maxX, 0, 0, -R90] };
  for (const f of ['back', 'left', 'right']) {
    const side = f !== 'back', x0 = side ? (f === 'left' ? -W.maxZ : W.minZ) : W.minX, x1 = side ? (f === 'left' ? -W.minZ : W.maxZ) : W.maxX, p = [[x0, 0], [x1, 0]];
    for (const s of [k, n]) s.push(...frames[f]);
    core(k, { x0: side ? x0 : x0 - T, x1: side ? x1 : x1 + T, y1: H, t: T, c: K.navy });
    n.shaded(shades, () => { panels(n, x0, x1, 0, PANEL); plasterWall(n, { x0, x1, y0: PANEL, y1: H, c: K.cream, step: PITCH / 2, ys: [PANEL, 2.05, H] }); plinth(n, p, K.walnutDark, { h: 0.13, out: 0.05, step: 4 }); n.mould(p, [[0, PANEL - 0.03], [0.06, PANEL - 0.03, 0.01], [0.06, PANEL + 0.04, 0.02], [0, PANEL + 0.04]], K.gold, 0, 0, 0, { step: 4 }); });
    const h = (x1 - x0) / 2 + (side ? 0 : T); n.at((x0 + x1) / 2, 0, -T, Math.PI, () => n.shaded(ground({ h: 1.2, k: 0.32 }), () => { plasterWall(n, { x0: -h, x1: h, y1: H, c: K.navy, step: 2.6, ys: [0, 0.8, H] }); plinth(n, [[-h, 0], [h, 0]], K.ink, { h: 0.3, out: 0.06 }); }));
    for (const s of [k, n]) s.pop();
  }
  coping(k, [[W.maxX + T, W.maxZ - 0.4], [W.maxX + T, W.minZ - T], [W.minX - T, W.minZ - T], [W.minX - T, W.maxZ - 0.4]], K.cream, { y: H, t: T, h: 0.13, over: 0.06, r: 0.05 });
  // wall lamps: one slim upright light each
  for (const x of SCONCES) { n.box(0.14, 0.78, 0.05, K.gold, x, 1.66, W.minZ + 0.02, { r: 0.02, open: 'z', fade: 0 }); g.box(0.08, 0.7, 0.05, [0xffdf9e, 0xfff6dc], x, 1.7, W.minZ + 0.06, { r: 0.025, open: 'z', fade: 0 }); }
  // the open ends: one pillar each, a round lamp on it
  for (const q of PLACES.pillars) {
    k.box(0.58, H + 0.24, 0.58, [darker(K.navy, 0.2), K.navy], q.x, 0, q.z, { r: 0.05, open: 'y', fade: 0.15 }); n.box(0.66, 0.08, 0.66, K.gold, q.x, H + 0.235, q.z, { r: 0.03, fade: 0 });
    n.cyl(0.13, 0.16, 0.06, K.goldDark, q.x, H + 0.31, q.z, { seg: 12, r: 0.02, fade: 0 }); g.ball(0.21, 0.21, 0.21, [0xffd488, 0xfff3d2], q.x, H + 0.55, q.z, { detail: 2, fade: 0, cut: -0.95 });
  }
  // the sign: one thin plate with the name, the mark standing over its middle
  const cx = (W.minX + W.maxX) / 2, z = W.minZ - T / 2;
  for (const d of [-3.4, 3.4]) k.box(0.1, 0.62, 0.1, K.goldDark, cx + d, H + 0.08, z - 0.16, { r: 0, open: 'yY' });
  for (const s of [k, n, g]) s.push(cx, H + 0.34, z, 0, 1, -0.24);
  k.extrude(rectPts(SIGN.w, SIGN.h, 0.14, true), 0.09, K.sign, 0, 0, -0.045, { back: true, bevel: 0.02, n: 2, fade: 0 }); sheet.face('name', SIGN.w - 0.3, SIGN.h - 0.12, n, 0, SIGN.h / 2, 0.051, { bright: 1.15 });
  emblem(k, 1.85, 0, SIGN.h + 0.82, -0.05, 0.1);
  for (const s of [k, n, g]) s.pop();
}
const SIGN = { w: 8.7, h: 1.12 };
function drawName(sheet) {
  sheet.cell('name', 1020, 121, (g, w, h) => {
    g.fillStyle = css(K.sign); g.fillRect(0, 0, w, h); if ('letterSpacing' in g) g.letterSpacing = '14px';
    fitFont(g, 'PLATINUM CLUB', 104, w - 70, 600); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(K.platinum); g.fillText('PLATINUM CLUB', w / 2 + 7, h / 2 + 6);
  });
}

// ------------------------------------------------------------------ furniture
function furniture({ k, n, g }) {
  for (const s of VIP.loungeSpots) { for (const q of [k, n]) q.push(s.x, 0, s.z, -R90); tubSofa(k, n); for (const q of [k, n]) q.pop(); }
  // small table: walnut on one gold foot, two glasses and a warm light
  { const { x, z } = PLACES.table; n.cyl(0.17, 0.19, 0.025, K.goldDark, x, FLOOR, z, { seg: 12, r: 0 }); n.cyl(0.028, 0.028, 0.44, K.gold, x, 0.03, z, { seg: 6, r: 0 }); k.cyl(0.28, 0.28, 0.045, [K.walnutDark, K.walnut], x, 0.46, z, { seg: 16, r: 0.015, fade: 0 });
    n.cyl(0.05, 0.06, 0.03, K.gold, x + 0.08, 0.505, z, { seg: 8, r: 0 }); g.cyl(0.055, 0.075, 0.13, [0xffd48a, 0xfff2cf], x + 0.08, 0.535, z, { seg: 9, r: 0.02, fade: 0 }); for (const d of [-0.13, 0.13]) n.cyl(0.032, 0.025, 0.1, [0xe9c869, 0xf6eeda], x - 0.1, 0.505, z + d, { seg: 7, r: 0 }); }
  const r = ropePosts(); r.forEach((o, i) => { ropePost(n, o.x, o.z, FLOOR); if (i) rope(n, r[i - 1], o); });
  // tall planters: a square stone pot, two clipped balls
  const leafy = (x, y, z) => 0.05 * (Math.sin(x * 7 + z * 5) + Math.sin(y * 8 + x * 3));
  for (const t of PLACES.trees) {
    n.box(0.6, 0.62, 0.6, [darker(K.cream, 0.18), K.cream], t.x, 0.012, t.z, { r: 0.04, open: 'y', taper: 1.1, fade: 0.12 }); n.box(0.48, 0.012, 0.48, 0x4a3527, t.x, 0.63, t.z, { r: 0, open: 'y' });
    n.cyl(0.04, 0.05, 0.9, K.walnutDark, t.x, 0.6, t.z, { seg: 6, r: 0, open: 'yY' });
    for (const [y, q] of [[1.04, 0.4], [1.7, 0.28]]) { n.ball(q, q * 0.94, q, [darker(K.leaf, 0.35), K.leafLight], t.x, y, t.z, { detail: 1, bump: leafy, fade: 0 }); k.ball(q * 0.82, q * 0.78, q * 0.82, K.leaf, t.x, y, t.z, { detail: 0, fade: 0 }); }
    k.box(0.54, 0.56, 0.54, K.cream, t.x, 0.02, t.z, { r: 0, open: 'y', fade: 0 });
  }
  // two formal beds along the street: a low stone kerb, one clipped hedge, three balls growing out of it, a small light at each end
  for (const b of PLACES.beds) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
    n.extrude(rectPts(w, d, 0.05), 0.13, [darker(K.cream, 0.16), K.cream], x, 0.012, z, { flat: true, bevel: 0.02, fade: 0.1 });
    n.box(w - 0.6, 0.27, d - 0.16, [darker(K.leaf, 0.35), mix(K.leaf, K.leafLight, 0.45)], x, 0.12, z, { r: 0.045, open: 'y', fade: 0 }); k.box(w - 0.66, 0.32, d - 0.24, K.leaf, x, 0.03, z, { r: 0, open: 'y', fade: 0 });
    for (const i of [-1, 0, 1]) { const q = i ? 0.23 : 0.28, u = x + i * (w * 0.29); n.ball(q, q * 0.95, q, [darker(K.leaf, 0.25), K.leafLight], u, 0.44, z, { detail: 1, bump: leafy, fade: 0, cut: -0.4 }); k.ball(q * 0.8, q * 0.75, q * 0.8, K.leaf, u, 0.44, z, { detail: 0, fade: 0 }); }
    for (const s of [-1, 1]) { const u = x + s * (w / 2 - 0.15); n.cyl(0.045, 0.055, 0.2, K.goldDark, u, 0.13, z, { seg: 8, r: 0, fade: 0 }); g.ball(0.085, 0.085, 0.085, [0xffd488, 0xfff3d2], u, 0.39, z, { detail: 1, fade: 0 }); }
  }
}

function building(group) {
  const sh = () => [undersides(), ground({ h: 0.5, k: 0.12 })], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: [undersides()] }), g = new Sculpt(), sheet = new SignSheet(1024, 128), all = { k, n, g, sheet };
  drawName(sheet);
  group.add(floorSheet({ x0: F.minX, x1: F.maxX, z0: W.minZ, z1: F.maxZ, y: FLOOR, ppm: 95, parts: [[W.minX, W.maxX, W.minZ, W.maxZ], [F.minX, F.maxX, F.minZ, F.maxZ]] }, paint));
  shell(all); furniture(all);
  k.build(group); n.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
}

export function createVipHall() {
  const group = new THREE.Group();
  group.userData.world = true;
  group.userData.centre = centreOf(PROPERTIES.vip.plot);
  group.add(stamp('vip-hall', building));
  group.userData.solids = hallSolids().map(({ minX, maxX, minZ, maxZ }) => ({ minX, maxX, minZ, maxZ }));
  return { group, update() {} };
}
