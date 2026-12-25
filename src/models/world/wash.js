// Car wash "Suds & Shine" (WORLD coordinates, WASH in config.town.js): a drive-through under six round arches, heading +x.
// Entry with a strip curtain, foam arch, two side brushes on a rail, (tier 2) a top roller, rinse arch, blower.
// The player looks in from the south and above, so nothing long runs along the south side: roof glass covers only the north half.
// Everything over the lane stays above 1.86 m (the camper is 1.82 m tall); the side brushes just touch a car's flanks. Only the top roller comes
// lower: it rides over a car's own outline (wash-roof.js) on two slides, if setCars gets the cars and not just their positions.
import * as THREE from 'three';
import { rowSeen } from '../crowd.js';
import { WASH, PROPERTIES } from '../../config.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts, ringPts } from './outline.js';
import { ground, undersides } from './shade.js';
import { SignSheet, lettering } from './signs.js';
import { floorSheet } from './ground.js';
import { castRound } from './stuff.js';
import { stamp, part, piece, jets, clearMat, jetMat, LAMP, centreOf } from './home-kit.js';
import { createWashKiosk } from './wash-kiosk.js';
import { rideOf, rideAt } from './wash-roof.js';

const T = WASH.tunnel, ST = WASH.stations, K = WASH.kiosk, PL = PROPERTIES.wash.plot, Z = WASH.laneZ, H = T.height, HW = T.halfW, R90 = Math.PI / 2;
const X = { in: T.minX, ...ST, out: T.maxX };
/** Lowest point of anything hanging over the lane. */
const CLEAR = 1.86;
/** The brush rail hangs west of its arch, the top roller east of it, so the pipe hides neither from above. */
const RAIL = X.brush - 0.24, OVER = X.brush + 0.5;
const AQUA = 0x6cc5d6, FOAM = [0xe4eef3, 0xffffff], PUFF = [[0xf3a8bd, 0xffe6ee], [0xf4d886, 0xfffbe4], [0x9fd3ee, 0xf0fbff]];
const TIERS = [null, { arch: TONE.teal, trim: TONE.cream, brush: 0x3b82c4 }, { arch: TONE.teal, trim: TONE.mustard, brush: 0x8e5bd1 }, { arch: 0x2b4659, trim: TONE.coral, brush: 0x8e5bd1 }];

/** Round-shouldered hoop across the lane; `cast` = a plain bar inside it that throws its shadow. */
function hoop(n, cast, x, r, c, trim) {
  const y = H - r, path = [[x, 0.03, Z - HW], [x, y, Z - HW], [x, y, Z + HW], [x, 0.03, Z + HW]];
  n.tube(path, r, c, 0, 0, 0, { sides: 7, bend: 0.62, bendN: 3, caps: false });
  cast.tube(path, r * 0.8, c, 0, 0, 0, { sides: 3, bend: 0.62, bendN: 3, caps: false });
  for (const s of [-1, 1]) {
    n.cyl(r + 0.045, r + 0.06, 0.08, TONE.steelDark, x, 0.03, Z + s * HW, { seg: 8, r: 0 });
    n.cyl(r + 0.02, r + 0.02, 0.16, trim, x, 0.62, Z + s * HW, { seg: 9, r: 0 });
  }
}
/** A soft heap of foam lying on something: balls, big and small. */
function suds(n, list, tone) { list.forEach(([x, y, z, r, detail = 1], i) => n.ball(r, r * 0.86, r, tone(i), x, y, z, { cut: detail ? -0.3 : -0.55, fade: 0.1, detail })); }

function lane(tier) {
  const x0 = PL.minX, x1 = PL.maxX, z0 = Z - HW - 0.3, z1 = Z + HW + 0.25;
  return floorSheet({ x0, x1, z0, z1, y: 0.036 }, (p) => {
    const C = 0xc9cdcb, wet = 0x93a5ae;
    p.slabs(x0, x1, z0, z1, 1.72, 1.825, C, { vary: 0.14, jointA: 0.2, seed: 9 });
    // the wet part of the lane: a dark pool with light running along it
    p.rr(X.in - 0.35, X.out + 0.45, Z - 1.18, Z + 1.18, 0.4, wet);
    p.spot((X.in + X.out) / 2, Z, 3.2, 1.1, 0x74899a, 0.5);
    for (const [z, a, w] of [[-0.95, 0.35, 0.06], [-0.1, 0.28, 0.09], [0.55, 0.22, 0.05], [0.98, 0.35, 0.07]]) p.line([[X.in + 0.1, Z + z], [X.out - 0.1, Z + z]], w, 0xffffff, a * 0.55);
    // drain down the middle
    p.rr(X.in - 0.05, X.out + 0.15, Z + 0.02, Z + 0.3, 0.06, 0x4a5a66);
    for (let x = X.in + 0.1; x < X.out + 0.05; x += 0.22) p.rr(x, x + 0.08, Z + 0.06, Z + 0.26, 0.02, 0x8fa0aa);
    // foam that ran off
    for (const [x, z, r] of [[X.soap, 0.86, 0.42], [X.soap + 0.45, -0.75, 0.3], [X.soap + 0.6, 0.62, 0.22], [X.brush + 0.35, 0.9, 0.24], [X.soap - 0.35, 0.55, 0.18]]) { p.spot(x, Z + z, r * 1.25, r, 0xffffff, 0.75); p.g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 7; i++) { const a = i * 2.4, q = r * (0.25 + (i % 3) * 0.22); p.g.beginPath(); p.g.arc(x + Math.cos(a) * q, Z + z + Math.sin(a) * q * 0.75, 0.035 + (i % 3) * 0.022, 0, 7); p.g.fill(); } }
    // pay stop, like the drop-off boxes of the garage, and the way in and out
    p.frame(WASH.kioskStop.x - 1.42, X.in - 0.36, Z - 0.98, Z + 0.98, 0.26, 0.09, 0xffffff, 0.8);
    p.arrow(X.in - 0.72, Z, '+x', 0.55, 0xffffff, 0.85, { shaft: 0.14, head: 0.42 }); p.arrow(X.out + 0.38, Z, '+x', 0.5, 0xffffff, 0.85, { shaft: 0.14, head: 0.42 });
    p.edge('n', X.in - 0.2, X.out + 0.2, z0, z1, 0.75, 0.4);
    p.grain(0.05);
  });
}

/** The tiled back wall, drawn: aqua tiles, a wave and bubbles. */
function drawTiles(g, w, h) {
  const s = h / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i * s < w; i++) { g.fillStyle = css(mix(j > 1 ? 0x58b7c9 : 0x8ad3e0, 0xffffff, ((i * 7 + j * 5) % 5) * 0.045)); g.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }
  g.globalAlpha = 0.9; g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.62 + Math.sin(x / 41) * h * 0.09 + Math.sin(x / 17) * h * 0.03); g.lineTo(w, h); g.fill();
  g.fillStyle = css(TONE.tealDeep); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.76 + Math.sin(x / 41 + 0.5) * h * 0.08); g.lineTo(w, h); g.fill();
  g.globalAlpha = 1;
  for (const [x, y, r] of [[60, 40, 22], [104, 72, 11], [300, 34, 14], [520, 50, 24], [566, 26, 10], [770, 40, 17], [930, 58, 25], [975, 26, 11]]) bubble(g, x, y, r);
}
function bubble(g, x, y, r) {
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(2.5, r * 0.16); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.38, y - r * 0.4, r * 0.24, 0, 7); g.fill();
}
function faces(tier) {
  const sheet = new SignSheet(1024, 640);
  sheet.cell('sign', 860, 360, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2799ab'); f.addColorStop(1, '#146f80'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    for (const [x, y, r] of [[76, 268, 36], [130, 316, 17], [786, 262, 34], [742, 318, 16], [30, 36, 18], [828, 40, 20]]) bubble(g, x, y, r);
    lettering(g, 'SUDS & SHINE', w / 2 - 3, 124, { size: 150, maxW: w - 44, fill: 0xffffff, block: 0x0d4a58, depth: 7, shine: false });
    g.fillStyle = css(tier >= 3 ? TONE.coral : TONE.navy); g.beginPath(); g.roundRect ? g.roundRect(150, 226, w - 300, 92, 46) : g.rect(150, 226, w - 300, 92); g.fill();
    lettering(g, ['', 'CAR WASH', 'WAX & POLISH', 'TURBO DRY'][tier], w / 2, 274, { size: 64, maxW: w - 360, fill: TONE.cream, block: null, shine: false });
  });
  sheet.cell('wash', 160, 72, (g, w, h) => arrowSign(g, w, h, 'WASH', TONE.tealDeep)); sheet.cell('exit', 160, 72, (g, w, h) => arrowSign(g, w, h, 'EXIT', 0x2f8a4e));
  sheet.cell('tiles', 1020, 184, drawTiles);
  return sheet;
}
function arrowSign(g, w, h, text, c) {
  g.fillStyle = css(c); g.fillRect(0, 0, w, h); lettering(g, text, w * 0.4, h / 2 + 2, { size: 44, maxW: w * 0.64, fill: 0xffffff, block: null, shine: false });
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w * 0.77, h * 0.28); g.lineTo(w * 0.93, h * 0.5); g.lineTo(w * 0.77, h * 0.72); g.fill();
}

// ------------------------------------------------------------------ what stands still
function building(group, tier) {
  const C = TIERS[tier], sh = () => [undersides(), ground({ h: 0.7, k: 0.22 })], k = new Sculpt({ shades: sh() }), n = new Sculpt({ shades: sh() }), glass = new Sculpt(), sheet = faces(tier);
  const x0 = PL.minX, x1 = PL.maxX, z0 = Z - HW - 0.3, z1 = Z + HW + 0.25, mid = (X.in + X.out) / 2, len = X.out - X.in, zN = Z - HW, zS = Z + HW;
  group.add(lane(tier));
  n.mould([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [[0, 0], [0, 0.032, 0.01], [-0.06, 0.032]], 0xaeb3b2, 0, 0, 0, { closed: true });
  // ---- arches: the two ends and the stations between them
  for (const [x, r, c] of [[X.in, 0.14, C.arch], [X.soap, 0.09, C.trim], [X.brush, 0.1, C.arch], [X.rinse, 0.08, TONE.steel], [X.dryer, 0.1, C.arch], [X.out, 0.14, C.arch]]) hoop(n, k, x, r, c, c === C.trim ? C.arch : C.trim);
  n.tube([[X.in, H - 0.12, Z], [X.out, H - 0.12, Z]], 0.05, TONE.steel, 0, 0, 0, { sides: 6, caps: false });                 // spine that ties them together
  n.tube([[X.in + 0.12, 1.16, zN - 0.13], [X.in + 0.12, H + 0.02, zN + 0.55, 0.3], [X.in + 0.12, H + 0.06, Z - 0.3, 0.15], [X.rinse, H + 0.06, Z - 0.3]], 0.035, AQUA, 0, 0, 0, { sides: 5, bend: 0.2 });   // water main
  // ---- back wall: tiles inside, cap; roof glass bends over it to the spine
  k.box(len, 1.0, 0.14, TONE.tealDeep, mid, 0.03, zN - 0.06, { r: 0, open: 'y' });
  sheet.face('tiles', len - 0.1, 0.92, k, mid, 0.52, zN + 0.016);
  n.box(len + 0.1, 0.09, 0.24, C.trim, mid, 1.02, zN - 0.06, { r: 0.035, open: 'y' });
  glass.mould([[X.in + 0.05, zN + 0.02], [X.out - 0.05, zN + 0.02]], [[0, 1.1], [0, H - 0.1, 0.62, 4], [HW, H - 0.1]], 0xffffff);
  // ---- kerbs and the wheel guide for the left wheels (rounded rails, flared at the entry)
  for (const z of [zS + 0.12, zN + 0.1]) n.box(len + 0.5, 0.12, 0.15, 0xe9e2d2, mid, 0.03, z, { r: 0.05, open: 'y' });
  const gz = Z - 0.62;
  for (const s of [-1, 1]) n.tube([[X.in - 1.0, 0.07, gz + s * 0.42], [X.in - 0.45, 0.07, gz + s * 0.21, 0.3], [X.out + 0.1, 0.07, gz + s * 0.21]], 0.032, TONE.steel, 0, 0, 0, { sides: 5, bendN: 2 });
  // ---- foam arch: heaps of suds on top of the pipe, spray heads below it
  const tone = tier >= 2 ? (i) => PUFF[i % 3] : () => FOAM;
  suds(n, [[X.soap, H - 0.02, Z - 0.98, 0.17], [X.soap + 0.03, H + 0.03, Z - 0.66, 0.24], [X.soap - 0.03, H + 0.01, Z - 0.28, 0.2], [X.soap + 0.02, H + 0.05, Z + 0.08, 0.26], [X.soap - 0.02, H + 0.01, Z + 0.46, 0.2], [X.soap + 0.02, H + 0.02, Z + 0.82, 0.23]], tone);
  suds(n, [[X.soap + 0.1, 0.1, zN + 0.28, 0.19, 0], [X.soap + 0.14, 0.08, zS - 0.24, 0.16, 0]], tone);
  for (const [x, c] of [[X.soap, C.arch], [X.rinse, AQUA]]) {
    for (let i = 0; i < 5; i++) n.box(0.1, 0.13, 0.1, c, x, H - 0.31, Z - 0.9 + i * 0.45, { r: 0, open: 'Y', taper: 0.5 });
    for (const s of [-1, 1]) for (const y of [0.5, 0.95, 1.4]) n.box(0.09, 0.09, 0.16, c, x, y - 0.045, Z + s * (HW - 0.13), { r: 0, open: s > 0 ? 'Z' : 'z' });
  }
  // ---- brush rail: a beam carried by the arch, on which the two brush motors roll
  n.box(0.1, 0.09, HW * 2 - 0.3, TONE.steel, RAIL, H - 0.24, Z, { r: 0.02 }); n.box(0.2, 0.03, HW * 2 - 0.3, TONE.steelDark, RAIL, H - 0.27, Z, { r: 0 });
  for (const s of [-1, 1]) n.box(X.brush - RAIL + 0.05, 0.05, 0.09, TONE.steelDark, (X.brush + RAIL) / 2, H - 0.145, Z + s * (HW - 0.34), { r: 0, open: 'xX' });
  if (tier >= 2) for (const s of [-1, 1]) {                                                                     // arms and slides of the top roller
    for (const y of [0.62, 2.4]) n.tube([[X.brush, y, Z + s * HW], [OVER, y, Z + s * 1.4]], 0.035, TONE.steelDark, 0, 0, 0, { sides: 5, caps: false });
    n.box(0.09, 1.98, 0.07, TONE.steel, OVER, 0.52, Z + s * 1.4, { r: 0.02 });
  }
  dryer(k, n, tier, C);
  // ---- sign over the back wall, on two braced posts, with bubbles floating off its corners
  const sx = (X.in + X.rinse) / 2 + 0.2, sy = H + 0.34;
  for (const s of [-1, 1]) n.tube([[sx + s * 0.75, 1.06, zN - 0.1], [sx + s * 0.75, sy + 0.5, zN - 0.12]], 0.05, TONE.steelDark, 0, 0, 0, { sides: 5, caps: false });
  for (const s of [k, n]) s.push(sx, sy, zN - 0.04, 0, 1, -0.18);
  k.extrude(rectPts(2.4, 1.06, 0.26, true), 0.16, C.trim, 0, 0, -0.09, { back: true, bevel: 0.03, n: 3, fade: 0.1 });
  sheet.face('sign', 2.2, 0.92, k, 0, 0.53, 0.076, { bright: 1.1 });
  for (const s of [k, n]) s.pop();
  for (const [x, y, r] of [[-1.3, 0.98, 0.21], [-1.04, 1.24, 0.11], [1.28, 0.22, 0.15], [1.2, 1.1, 0.24]]) { n.ball(r, r, r, [0x3fa9c0, 0xb5e8f2], sx + x, sy + y, zN + 0.02 - y * 0.1, { detail: r > 0.18 ? 1 : 0, fade: 0 }); n.at(sx + x - r * 0.42, sy + y + r * 0.72, zN + r * 0.66 - y * 0.1, -0.4, () => n.flat(ringPts(6, r * 0.24), 0xffffff, 0, 0, 0, { n: 1 }), 1, 0.7); }
  // ---- entry light on the north post, small signs, drums of wax and polish
  n.box(0.3, 0.66, 0.14, 0x2b3640, X.in - 0.3, 1.72, zN + 0.1, { r: 0.06 }); n.box(0.2, 0.08, 0.07, TONE.steelDark, X.in - 0.13, 2.0, zN + 0.06, { r: 0.02 });
  for (const y of [2.2, 1.9]) n.extrude(rectPts(0.24, 0.05, 0.02), 0.07, 0x2b3640, X.in - 0.3, y + 0.12, zN + 0.16, { bevel: 0.01 });
  n.box(0.7, 0.33, 0.07, 0x2f8a4e, X.out, 1.9, zN + 0.18, { r: 0.05 }); sheet.face('exit', 0.6, 0.27, n, X.out, 2.065, zN + 0.222, { bright: 1.1 });
  const ax = x0 + 0.55, az = zS + 0.53;
  for (const s of [-1, 1]) n.box(0.08, 0.62, 0.08, TONE.steelDark, ax + s * 0.34, 0, az, { r: 0.02, open: 'y' });
  k.box(1.02, 0.46, 0.09, TONE.tealDeep, ax, 0.5, az, { r: 0.07 }); sheet.face('wash', 0.86, 0.36, k, ax, 0.73, az + 0.052, { bright: 1.1 });
  if (tier >= 2) for (const [q, c] of [[-0.28, 0xd8584a], [0.28, 0x3b82c4]]) { n.lathe([[0.23, 0], [0.23, 0.7], [0.2, 0.7], [0.2, 0.67], [0, 0.67]], c, X.in - 0.55 + q, 0.036, zN - 0.32, { seg: 9 }); n.lathe([[0.242, 0], [0.242, 0.13]], TONE.cream, X.in - 0.55 + q, 0.33, zN - 0.32, { seg: 9 }); castRound(k, X.in - 0.55 + q, zN - 0.32, 0.23, 0.68, 0.036); }
  for (const v of WASH.vacuums) vacuum(k, n, v.x, v.z, tier >= 3 ? TONE.coral : TONE.teal);
  k.build(group); n.build(group, undefined, { cast: false }); glass.build(group, clearMat, { cast: false, receive: false }); group.children[group.children.length - 1].renderOrder = 3;
  sheet.build(group);
}
/** The blower: one hood with a fan, or (tier 3) a wide turbo hood with two turbines and an air tower on each side. */
function dryer(k, n, tier, C) {
  const x = X.dryer, turbo = tier >= 3, w = turbo ? 0.66 : 0.5, d = turbo ? 2.9 : 2.3, y = 2.06, h = H - y - 0.02;
  k.box(w, h, d, [0xe3dccb, TONE.paint], x, y, Z, { r: 0.12, n: 2, fade: 0 });
  n.box(w + 0.03, 0.09, d + 0.03, C.trim === TONE.cream ? TONE.teal : C.trim, x, y + 0.12, Z, { r: 0.03, open: 'yY', fade: 0 });
  n.box(0.2, 0.14, d - 0.35, 0x2b3640, x - 0.08, y - 0.12, Z, { r: 0.03, open: 'Y' });                                 // air slot
  for (const z of turbo ? [-0.75, 0.75] : [0]) {
    const r = turbo ? 0.4 : 0.27;
    n.cyl(r, r, 0.012, 0x26313b, x, H - 0.022, Z + z, { seg: 14, r: 0 }); n.lathe([[r + 0.05, 0], [r + 0.03, 0.07], [r, 0.07], [r, 0]], TONE.coral, x, H - 0.022, Z + z, { seg: 14, fade: 0 });
  }
  if (!turbo) return;
  for (const s of [-1, 1]) {
    k.box(0.4, 1.75, 0.32, [0xe3dccb, TONE.paint], x + 0.36, 0.03, Z + s * (HW - 0.2), { r: 0.08, open: 'y', fade: 0.1 });
    n.box(0.42, 0.1, 0.34, TONE.coral, x + 0.36, 1.5, Z + s * (HW - 0.2), { r: 0.03, open: 'yY', fade: 0 });
    for (let i = 0; i < 3; i++) n.box(0.28, 0.14, 0.03, 0x2b3640, x + 0.36, 0.4 + i * 0.34, Z + s * (HW - 0.2) - s * 0.165, { r: 0, open: s > 0 ? 'Z' : 'z' });
  }
}
/** Coin-op vacuum: a round pillar with a hose. */
function vacuum(k, n, x, z, c) {
  n.cyl(0.25, 0.27, 0.07, TONE.concrete, x, 0, z, { seg: 10, r: 0 });
  n.lathe([[0.17, 0], [0.17, 1.2], [0.2, 1.2], [0.2, 1.34, 0.06], [0, 1.42]], c, x, 0.06, z, { seg: 10, colors: (y, r) => (y > 1.21 || r > 0.18 ? 0x2b4659 : y < 0.02 ? darker(c, 0.2) : c) });
  castRound(k, x, z, 0.17, 1.36, 0.06);
  n.box(0.2, 0.26, 0.05, TONE.cream, x, 0.78, z + 0.16, { r: 0.02, open: 'z' }); 
  n.tube([[x + 0.02, 1.4, z], [x + 0.06, 1.62, z + 0.06, 0.12], [x + 0.3, 1.5, z + 0.12, 0.2], [x + 0.3, 0.5, z + 0.16, 0.16], [x + 0.13, 0.34, z + 0.2, 0.1], [x + 0.13, 0.62, z + 0.21]], 0.042, 0x3a434d, 0, 0, 0, { sides: 5, bendN: 1, caps: false });
  n.box(0.1, 0.18, 0.1, TONE.mustard, x + 0.13, 0.52, z + 0.21, { r: 0.02 });
}

// ------------------------------------------------------------------ what moves
/** Bristle roll standing on y = 0, h tall: lobes in two colours that wind around it, so that turning shows. */
function bristles(k, { r, core, h, lobes = 10, rows = 5, twist = 1.5, c1, c2 }) {
  const step = (Math.PI * 2) / lobes, at = (t) => 1 + 0.07 * Math.sin(t * Math.PI * 5);
  for (let i = 0; i < lobes; i++) {
    const c = i % 2 ? c2 : c1, inner = r * 0.84, col = [[-0.5, inner, 0.8], [0, r, 1.06], [0.5, inner, 0.8]];
    k.begin(0, 0, 0, null, c, h, 0.12);
    let prev = null;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, row = col.map(([q, rr, f]) => { const a = (i + q) * step + t * twist, R = rr * at(t); return k.toned(f, Math.sin(a) * R, t * h, Math.cos(a) * R, Math.sin(a), 0, Math.cos(a)); });
      if (prev) k.strip(prev, row);
      prev = row;
    }
    for (const [y, t, ny] of [[h, 1, 1], [0, 0, -1]]) {                                                   // the ends: strands fanning out from the shaft
      const v = [k.toned(0.72, 0, y, 0, 0, ny, 0), ...col.map(([q, rr, f]) => { const a = (i + q) * step + t * twist, R = rr * at(t); return k.toned(f, Math.sin(a) * R, y, Math.cos(a) * R, 0, ny, 0); })];
      if (ny > 0) { k.tri(v[0], v[1], v[2]); k.tri(v[0], v[2], v[3]); } else { k.tri(v[0], v[2], v[1]); k.tri(v[0], v[3], v[2]); }
    }
  }
  k.cyl(core, core, h + 0.24, TONE.steelDark, 0, -0.03, 0, { seg: 7, r: 0 });
}
const BR = 0.245;                                                       // side brush radius; closed, its edge stands 0.72 m from the lane's middle
/** Top roller: radius, reach of its bristles, lowest height of its axis (over a low nose). */
const ROLL = 0.25, REACH = ROLL * 1.07, ROLL_LOW = 0.86;
const carriageGeo = () => part('wash|carriage', (k) => { k.box(0.3, 0.15, 0.24, TONE.mustard, 0, -0.03, 0, { r: 0.04 }); for (const s of [-1, 1]) k.box(0.04, 0.2, 0.2, TONE.iron, s * 0.13, 0.08, 0, { r: 0.012, open: 'y' }); });
const curtainGeo = () => part('wash|curtain', (k) => { k.box(0.07, 0.07, 2.5, TONE.steelDark, 0, -0.03, 0, { r: 0 }); for (let i = 0; i < 12; i++) k.box(0.13, 0.56, 0.19, i % 2 ? [0xd3dfe4, 0xffffff] : [0x2f86b8, 0x4aa3d1], 0, -0.62, -1.1 + i * 0.2, { r: 0, open: '', taper: 0.62, fade: 0 }); });
const fanGeo = (r) => part('wash|fan|' + r, (k) => { for (let i = 0; i < 5; i++) k.at(0, 0, 0, i * 1.2566, () => k.flat([[0.05, -0.05], [r * 0.95, -r * 0.2], [r * 0.95, r * 0.16], [0.05, 0.05]].reverse(), TONE.steel, 0, 0.02, 0, { n: 1 })); k.cyl(r * 0.2, r * 0.22, 0.06, TONE.coral, 0, 0, 0, { seg: 9 }); });
const ledGeo = () => part('wash|leds', (k) => k.box(X.out - X.in - 0.3, 0.05, 0.03, 0xffffff, (X.in + X.out) / 2, 1.04, Z - HW + 0.07, { r: 0, open: 'z' }));
const lampGeo = () => part('wash|lamp', (k) => k.at(0, 0, 0.02, 0, () => k.flat(ringPts(10, 0.095), 0xffffff, 0, 0, 0, { n: 1 }), 1, R90));
const dropGeo = () => part('wash|drop', (k) => k.ball(0.045, 0.045, 0.045, 0xffffff, 0, 0, 0, { detail: 0, fade: 0 }));
const dropMat = new THREE.MeshBasicMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.8, depthWrite: false });
/** Jets of one arch: down from the pipe and in from both sides. Fans lie across the view, so they show from above. */
const sprayGeo = (key, x, cols, thick) => jets('wash|jets|' + key, (j) => {
  const c = (i) => cols[i % cols.length], y = H - 0.31;
  for (let i = 0; i < 5; i++) { const z = Z - 0.9 + i * 0.45; j.fan([x, y, z], [x - thick, 1.0, z], [x + thick, 1.0, z], c(i), 0.85, 0.05); j.fan([x, y, z], [x, 1.0, z - 0.2], [x, 1.0, z + 0.2], c(i), 0.6, 0); }
  for (const s of [-1, 1]) [0.5, 0.95, 1.4].forEach((yy, i) => { const z = Z + s * (HW - 0.22); j.fan([x, yy, z], [x - thick, yy - 0.05, z - s * 0.72], [x + thick, yy - 0.05, z - s * 0.72], c(i + (s > 0 ? 1 : 0)), 0.85, 0.05); });
});

export function createWashArches(tier = 1) {
  tier = Math.max(1, Math.min(3, tier | 0 || 1));
  const zN = Z - HW, zS = Z + HW, C = TIERS[tier];
  const group = new THREE.Group();
  group.userData.world = true;
  group.userData.centre = centreOf(PL);
  group.userData.zones = { ...ST };
  group.userData.axis = 'x';
  const sol = group.userData.solids = [];
  for (const x of Object.values(X)) for (const z of [zN, zS]) sol.push({ minX: x - 0.16, maxX: x + 0.16, minZ: z - 0.16, maxZ: z + 0.16 });
  sol.push({ minX: X.in, maxX: X.out, minZ: zN - 0.12, maxZ: zN + 0.04 });
  sol.push({ minX: K.x - 0.38, maxX: K.x + 0.38, minZ: K.z - 0.3, maxZ: K.z + 0.3 });
  for (const v of WASH.vacuums) sol.push({ minX: v.x - 0.2, maxX: v.x + 0.2, minZ: v.z - 0.2, maxZ: v.z + 0.2 });
  if (tier >= 2) sol.push({ minX: X.in - 1.05, maxX: X.in - 0.05, minZ: zN - 0.6, maxZ: zN - 0.05 });

  const add = (geo, mat, o, x = 0, y = 0, z = 0) => { const m = piece(geo, mat, o); m.position.set(x, y, z); group.add(m); return m; };
  group.add(stamp('wash|' + tier, (g) => building(g, tier)));
  const kiosk = createWashKiosk(tier); kiosk.position.set(K.x, 0, K.z); group.add(kiosk);
  // curtain of soft strips in the entry, hinged at the arch: a car pushes them along
  const curtain = add(curtainGeo(), undefined, {}, X.in + 0.2, H - 0.22, Z);
  const leds = add(ledGeo(), LAMP.off);
  const red = add(lampGeo(), LAMP.red, {}, X.in - 0.3, 2.21, zN + 0.18), green = add(lampGeo(), LAMP.green, {}, X.in - 0.3, 1.9, zN + 0.18);
  let neon = null;
  if (tier >= 3) neon = add(part('wash|neon', (k) => {
    const sx = (X.in + X.rinse) / 2 + 0.2;
    k.at(sx, H + 0.34, zN - 0.04, 0, () => k.tube([[-1.24, -0.04, 0.02, 0.28], [1.24, -0.04, 0.02, 0.28], [1.24, 1.1, 0.02, 0.28], [-1.24, 1.1, 0.02, 0.28]], 0.025, 0xffffff, 0, 0, 0, { sides: 4, closed: true, bendN: 2 }), 1, -0.18);
    for (const x of [X.in, X.out]) for (const s of [-1, 1]) k.box(0.05, 1.5, 0.03, 0xffffff, x, 0.8, Z + s * HW + 0.145, { r: 0.012 });
  }), LAMP.blue);
  const soap = add(sprayGeo('soap' + (tier >= 2 ? 3 : 1), X.soap, tier >= 2 ? [0xffa3b8, 0xffe89a, 0x9fd8ff] : [0xffffff, 0xf0faff], 0.24), jetMat, { order: 4 });
  const rinse = add(sprayGeo('rinse', X.rinse, [0xc9eeff, 0xffffff], 0.17), jetMat, { order: 4 });
  soap.visible = rinse.visible = false;
  // side brushes: each hangs from a motor that rolls along the beam
  const brushes = [-1, 1].map((s) => {
    const piv = new THREE.Group(), roll = piece(part('wash|brush|' + C.brush, (k) => k.at(0, -2.12, 0, 0, () => bristles(k, { r: BR, core: 0.045, h: 1.95, c1: C.brush, c2: 0xf6f3ec }))), undefined, { cast: true });
    piv.position.set(RAIL, H - 0.44, Z + s * 1.14); roll.position.y = -0.05;
    piv.add(piece(carriageGeo()), roll); group.add(piv);
    return { piv, roll, s };
  });
  let roller = null, rollY = 0;
  if (tier >= 2) {
    const low = CLEAR + REACH, high = low + 0.22;
    roller = new THREE.Group(); roller.position.set(OVER, high, Z); roller.rotation.y = R90;
    roller.add(piece(part('wash|roller', (k) => { k.at(1.0, 0, 0, 0, () => bristles(k, { r: ROLL, core: 0.045, h: 2.0, twist: 2.4, c1: TONE.coral, c2: 0xf6f3ec }), 1, 0, R90); for (const s of [-1, 1]) { k.drum(0.05, 0.34, TONE.steelDark, s * 1.17, 0, 0, { seg: 8, r: 0 }); k.drum(0.12, 0.05, TONE.iron, s * 1.24, 0, 0, { seg: 9, r: 0 }); } }), undefined, { cast: true }));
    // the carriage that climbs the slides: it does not turn with the bristles
    roller.add(piece(part('wash|slide', (k) => { for (const s of [-1, 1]) k.box(0.19, 0.26, 0.22, TONE.mustard, s * 1.39, -0.13, 0, { r: 0.045, open: '' }); })));
    group.add(roller); rollY = high;
  }
  const turbo = tier >= 3, fans = (turbo ? [-0.75, 0.75] : [0]).map((z) => add(fanGeo(turbo ? 0.38 : 0.25), undefined, {}, X.dryer, H + 0.005, Z + z));
  const drops = new THREE.InstancedMesh(dropGeo(), dropMat, 12), D = Array.from({ length: 12 }, () => ({ t: Math.random(), z: 0, y: 0 })), m4 = new THREE.Matrix4();
  rowSeen(drops); drops.visible = false; drops.renderOrder = 4; group.add(drops);

  let running = true, signal = true, t = 0, brushSpin = 0, fanSpin = 0, close = 0, push = 0;
  const cars = [], pool = [];                                                  // { x, ride }: reused, nothing is allocated per frame
  const near = (x, reach = 1.45) => { for (let i = 0; i < cars.length; i++) if (Math.abs(cars[i].x - x) < reach) return true; return false; };
  const push1 = (x, ride) => { const c = pool[cars.length] ??= { x: 0, ride: null }; c.x = x; c.ride = ride; cars.push(c); };
  function setRunning(on) { running = !!on; }
  /** Cars in the lane, each a number (x), { x, h } with the height of its roof, or the car itself ({ pos, model }): then the top roller follows its outline. */
  function setCars(xs) {
    cars.length = 0;
    if (xs) for (let i = 0; i < xs.length; i++) { const c = xs[i], x = typeof c === 'number' ? c : c?.pos?.x ?? c?.x; if (Number.isFinite(x)) push1(x, roller && typeof c === 'object' && Math.abs(OVER - x) < 3.3 ? rideOf(c, REACH) : null); }
  }
  function setCarZ(x) { cars.length = 0; if (Number.isFinite(x)) push1(x, null); }
  /** Height of the roller's axis: over the cars' outlines; down before a car comes, up again behind it. */
  function rollerY() {
    let over = 0, base = rollY, plain = true;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i], dz = OVER - c.x; if (!c.ride) continue;
      plain = false; over = Math.max(over, rideAt(c.ride, dz)); base = Math.min(base, ROLL_LOW + Math.max(0, Math.abs(dz) - 1.75));
    }
    return plain ? rollY - close * 0.22 : Math.min(rollY, Math.max(over, base));
  }
  function setSignal(go) { signal = !!go; }
  function update(dt = 0.016) {
    t += dt;
    leds.material = running ? LAMP.blue : LAMP.off;
    red.material = running && !signal ? LAMP.red : LAMP.redDim;
    green.material = running && signal ? LAMP.green : LAMP.greenDim;
    if (neon) neon.visible = running ? (t % 4 > 0.12) : false;
    const on = running && cars.length > 0;
    push += ((near(X.in, 1.3) ? 1 : 0) - push) * Math.min(1, dt * 4);
    curtain.rotation.z = push * 0.62 + Math.sin(t * 1.7) * (0.03 + push * 0.05);
    soap.visible = on && near(X.soap);
    rinse.visible = on && near(X.rinse);
    for (let i = 0; i < 2; i++) { const m = i ? rinse : soap; if (m.visible) { m.scale.y = 1 + Math.sin(t * 40) * 0.04; m.position.y = (1 - m.scale.y) * 2; } }
    const bOn = on && near(X.brush, 1.6);
    brushSpin += ((bOn ? 1 : 0) - brushSpin) * Math.min(1, dt * 3);
    close += ((bOn ? 1 : 0) - close) * Math.min(1, dt * 4);
    for (const br of brushes) { br.roll.rotation.y += dt * 9 * brushSpin * br.s; br.piv.position.z = Z + br.s * (1.14 - close * 0.17); }
    if (roller) { const y = roller.position.y, to = running ? rollerY() : rollY; roller.position.y = to > y ? Math.min(to, y + dt * 5) : Math.max(to, y - dt * 2.2); roller.children[0].rotation.x += dt * 8 * brushSpin; }
    const fOn = on && near(X.dryer, 1.6);
    fanSpin += ((fOn ? 1 : running ? 0.08 : 0) - fanSpin) * Math.min(1, dt * 2.5);
    for (const f of fans) f.rotation.y += dt * 30 * fanSpin;
    drops.visible = fOn;                                                      // water blown off the car, backwards
    if (!fOn) return;
    for (let i = 0; i < D.length; i++) {
      const d = D[i]; d.t += dt * 1.6;
      if (d.t >= 1) { d.t -= 1; d.z = (Math.random() - 0.5) * 1.4; d.y = 0.5 + Math.random() * 0.9; }
      const q = d.t < 0.8 ? 1 : 0;
      drops.setMatrixAt(i, m4.makeScale(q * 1.5, q, q).setPosition(X.dryer - 0.2 - d.t * 1.2, d.y + d.t * 0.3 - d.t * d.t * 0.9, Z + d.z * (1 + d.t * 0.8)));
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group, setRunning, setCars, setCarZ, setSignal, update };
}
