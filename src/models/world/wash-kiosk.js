// Pay terminal of the car wash: origin, front (+z) to the car. Tier 2: a round-cornered canopy over it; tier 3: a neon edge.
import * as THREE from 'three';
import { TONE, css, darker } from './color.js';
import { Sculpt } from './sculpt.js';
import { rectPts, ringPts } from './outline.js';
import { ground, undersides } from './shade.js';
import { SignSheet, lettering } from './signs.js';
import { dropPts } from './parts.js';
import { stamp, part, piece, LAMP } from './home-kit.js';

function build(group, tier) {
  const k = new Sculpt({ shades: [undersides(), ground({ h: 0.6, k: 0.2 })] }), sheet = new SignSheet(256, 256), body = tier >= 3 ? 0x2b4659 : TONE.teal;
  k.box(0.74, 0.1, 0.58, TONE.concrete, 0, 0, 0, { r: 0.04, open: 'y' });
  k.box(0.54, 1.18, 0.4, [darker(body, 0.12), body], 0, 0.09, 0, { r: 0.07, open: 'y', fade: 0 });
  const n = new Sculpt({ shades: [undersides(), ground({ h: 0.6, k: 0.2 })] });
  n.box(0.6, 0.09, 0.46, TONE.mustard, 0, 1.24, 0, { r: 0.04 });
  k.box(0.56, 0.44, 0.1, TONE.navyDeep, 0, 1.36, -0.05, { r: 0.05, open: 'y' });
  n.box(0.42, 0.32, 0.05, 0x26313b, 0, 0.82, 0.2, { r: 0.018, rx: -0.22 });
  n.box(0.17, 0.05, 0.05, TONE.steel, -0.12, 0.64, 0.205, { r: 0.012, open: 'z' }); n.box(0.17, 0.12, 0.03, TONE.cream, 0.12, 0.6, 0.205, { r: 0.012, open: 'z' });
  n.box(0.24, 0.07, 0.09, TONE.steelDark, 0, 0.36, 0.22, { r: 0.02, open: 'z' });
  sheet.cell('pay', 252, 190, (g, w, h) => {
    g.fillStyle = css(TONE.navy); g.fillRect(0, 0, w, h); lettering(g, 'PAY HERE', w / 2, 36, { size: 46, maxW: w - 20, fill: TONE.mustard, block: null, shine: false });
    ['BASIC', 'WAX', 'TURBO'].forEach((s, i) => { lettering(g, s, 20, 86 + i * 40, { size: 34, align: 'left', fill: i < tier ? TONE.cream : 0x6d8492, block: null, shine: false }); g.fillStyle = css(i < tier ? 0x6dff8a : 0x4a5d6a); g.beginPath(); g.arc(w - 34, 84 + i * 40, 12, 0, 7); g.fill(); });
  });
  sheet.cell('screen', 120, 56, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#d6f5ff'); f.addColorStop(1, '#74cdee'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = css(TONE.navy); g.beginPath(); g.moveTo(44, 14); g.lineTo(80, 28); g.lineTo(44, 42); g.fill(); });
  n.at(0, 0.985, 0.215, 0, () => sheet.face('screen', 0.35, 0.22, n, 0, 0, 0.012, { bright: 1.5 }), 1, -0.22);
  sheet.face('pay', 0.46, 0.35, k, 0, 1.58, 0.006, { bright: 1.1 });
  if (tier >= 2) {
    for (const s of [-1, 1]) n.tube([[s * 0.38, 0.05, -0.3], [s * 0.38, 2.36, -0.3]], 0.04, TONE.navyDeep, 0, 0, 0, { sides: 6, caps: false });
    k.extrude(rectPts(1.04, 0.92, 0.2), 0.09, tier >= 3 ? TONE.coral : TONE.mustard, 0, 2.33, -0.05, { flat: true, back: true, bevel: 0.03, n: 2 });
    n.flat(ringPts(12, 0.29), TONE.cream, 0, 2.426, -0.05, { n: 1 }); n.flat(dropPts(0.115).map(([a, b]) => [a, -b]), TONE.tealDeep, 0, 2.431, -0.05, { n: 1 });
  }
  k.build(group); n.build(group, undefined, { cast: false }); sheet.build(group);
}
export function createWashKiosk(tier = 1) {
  tier = Math.max(1, Math.min(3, tier | 0 || 1));
  const group = new THREE.Group();
  group.add(stamp('kiosk|' + tier, (g) => build(g, tier)));
  if (tier >= 3) group.add(piece(part('kiosk|neon', (k) => k.tube([[-0.54, 2.37, -0.53, 0.2], [-0.54, 2.37, 0.43, 0.2], [0.54, 2.37, 0.43, 0.2], [0.54, 2.37, -0.53, 0.2]], 0.022, 0x9fe6ff, 0, 0, 0, { sides: 3, closed: true, bendN: 1 })), LAMP.blue));
  group.update = () => {};
  return group;
}
