// Construction site for any plot from 3 x 6 to 26 x 23 m: fenced dirt, walls that rise with setProgress(0..1), a scaffold that grows
// in three lifts, mixer, materials, builders at work, a tower crane on big plots. Origin = centre of the plot on the floor.
import * as THREE from 'three';
import { canvasTex, face } from '../props-town.js';
import { createCharacter } from '../characters.js';
import { TONE, css, darker, lighter } from './color.js';
import { rectPts } from './outline.js';
import { contact, drift } from './shade.js';
import { lettering } from './signs.js';
import { pallet, cone } from './stuff.js';
import { shape, solid } from './parts.js';
import { dust } from './effects.js';

const R90 = Math.PI / 2, DARK = 0x2b3037, plain = { r: 0, fade: 0 }, RED = 0xe04a40, NET = 0x3c9a6a, BRICK = TONE.brick, C = TONE.concrete;
/** Run along the floor from a to b: fn draws in a frame with x along the run, its middle at 0. */
const along = (k, x0, z0, x1, z1, y, fn) => k.at((x0 + x1) / 2, y, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => fn(Math.hypot(x1 - x0, z1 - z0)));
/** The three closed sides: north, west, east; the last two start at the south end and stop `cut` before the corner. */
const sides = (x, z, cut = 0) => [[-x, -z, x, -z], [-x, z, -x, -z + cut], [x, z, x, -z + cut]];

function brickPallet(k, x, z, h) {
  pallet(k, x, z, { w: 1.0, d: 0.8 });
  for (let r = 0; r < h; r++) k.box(0.92 - (r % 2) * 0.05, 0.15, 0.74 - (r % 2) * 0.05, r % 2 ? darker(BRICK, 0.14) : BRICK, x, 0.115 + r * 0.147, z, { r: 0.02, open: 'y', fade: 0.1 });
  k.box(0.08, h * 0.147 + 0.012, 0.76, TONE.steel, x - 0.2, 0.115, z, { r: 0, open: 'y', fade: 0 }); k.box(0.08, h * 0.147 + 0.012, 0.76, TONE.steel, x + 0.2, 0.115, z, { r: 0, open: 'y', fade: 0 });
}
function barrow(k) {
  k.drum(0.15, 0.07, TONE.rubber, 0, 0.15, 0.46, { seg: 10 }); k.box(0.46, 0.24, 0.62, [TONE.tealDeep, TONE.teal], 0, 0.22, 0.04, { r: 0.04, open: 'Y', taper: 1.18, fade: 0 });
  k.ball(0.25, 0.13, 0.34, 0xe0c48c, 0, 0.44, 0.04, { cut: -0.1, fade: 0 });
  for (const s of [-1, 1]) { k.tube([[s * 0.1, 0.16, 0.46], [s * 0.2, 0.24, 0.0], [s * 0.24, 0.42, -0.72]], 0.022, TONE.iron, 0, 0, 0, { sides: 5, bend: 0.1, bendN: 1 }); k.box(0.04, 0.24, 0.04, TONE.iron, s * 0.2, 0, -0.18, { r: 0, open: 'yY' }); }
}
function yard(k, w, d, bx, bz) {
  // dirt with soft patches, wheel tracks into the site
  k.shaded([drift({ k: 0.08 }), contact({ x: 0, z: -0.2, rx: bx + 1.1, rz: bz + 1.1, k: 0.2 })], () => k.sheet(w - 0.1, d - 0.1, 0xc4a67e, 0, 0.045, 0, { nx: Math.max(3, Math.round(w / 1.8)), nz: Math.max(3, Math.round(d / 1.8)) }));
  k.mould([[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], [[0, 0, 0], [0, 0.03, 0], [-0.05, 0.045, 0]], 0xa98a63, 0, 0, 0, { closed: true });
  for (const x of [-0.55, 0.55]) k.flat(rectPts(0.3, d * 0.36, 0.14), 0x9c7f59, x, 0.052, d * 0.29, { n: 2 });
  // fence: green panels with a white rail on feet, all round but the south side
  for (const [x0, z0, x1, z1] of sides(w / 2 - 0.16, d / 2 - 0.16)) along(k, x0, z0, x1, z1, 0, (len) => {
    const last = z0 === z1 ? 1 : 0, n = Math.max(1, Math.round(len / 2.5)), q = len / n;
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * q; k.box(q - 0.12, 1.3, 0.05, [darker(NET, 0.15), NET], x, 0.26, 0, { r: 0, open: 'yY', fade: 0 }); k.box(q - 0.12, 0.09, 0.07, TONE.paint, x, 1.52, 0, { r: 0.018, open: 'yxX', fade: 0 }); }
    for (let i = 0; i < n + last; i++) { const x = -len / 2 + i * q; k.box(0.08, 1.66, 0.08, TONE.steel, x, 0.05, 0, { r: 0, open: 'y' }); k.box(0.34, 0.13, 0.42, C, x, 0.04, 0, { r: 0.04, open: 'y' }); }
  });
  // south: red and white plastic barriers, open in the middle for the trucks
  const zs = d / 2 - 0.24, half = w / 2 - 0.2, gate = Math.min(1.5, half - 0.6), n = Math.max(1, Math.round((half - gate) / 1.25)), q = (half - gate) / n;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = s * (gate + (i + 0.5) * q), c = i % 2 ? TONE.paint : RED; k.box(q - 0.06, 0.13, 0.42, c, x, 0.045, zs, { r: 0.04, open: 'y' }); k.box(q - 0.08, 0.56, 0.2, c, x, 0.16, zs, { r: 0.055, open: 'y', taper: 0.94, fade: 0 });
  }
  cone(k, -gate + 0.1, zs - 0.75, { s: 0.85, y: 0.045 }); cone(k, gate - 0.1, zs - 0.75, { s: 0.85, y: 0.045 });
  // the footing and its corner columns
  k.box(bx * 2 + 0.4, 0.2, bz * 2 + 0.4, [darker(C, 0.25), C], 0, 0.02, -0.2, { r: 0.05, open: 'y', fade: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.34, 0.66, 0.34, lighter(C, 0.12), sx * bx, 0.2, sz * bz - 0.2, { r: 0.03, open: 'y', fade: 0.15 });
  // materials along the south side
  const ex = w / 2 - 1.2, ez = d / 2 - 1.35;
  k.at(0, 0.045, 0, 0, () => {
    brickPallet(k, -ex + 0.2, ez - 0.2, 3); if (w > 5) brickPallet(k, -ex + 1.4, ez - 0.2, 2);
    if (w > 7) { for (const x of [-2.1, -0.3]) k.box(0.12, 0.1, 0.5, TONE.woodDark, ex + x, 0, ez - 0.35, { r: 0, open: 'y' }); for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) k.box(2.4, 0.07, 0.21, (r + i) % 2 ? TONE.woodLight : TONE.wood, ex - 1.2 + r * 0.06, 0.1 + r * 0.074, ez - 0.47 + i * 0.235, { r: 0.012 }); }
    const wx = w > 7 ? 0.3 : ex - 0.1, wz = ez - (w > 7 ? 0.2 : 1.6); k.at(wx, 0, wz, 0.5, () => barrow(k));
    if (bx > 2.6 && bz > 2.6) {                                                 // room inside: a skip of rubble, a sand heap with a shovel
      k.at(-bx + 1.4, 0.18, bz - 1.75, 0.08, () => {
        k.box(1.7, 0.62, 0.98, [TONE.mustardDeep, TONE.mustard], 0, 0, 0, { r: 0.05, open: 'yY', taper: 1.08, fade: 0.15 }); k.mould([[-0.92, 0.53], [0.92, 0.53], [0.92, -0.53], [-0.92, -0.53]], [[-0.05, 0, 0], [0.04, 0, 0.01], [0.04, 0.08, 0.02], [-0.05, 0.08, 0.01]], TONE.mustardDeep, 0, 0.58, 0, { shut: true, closed: true });
        k.box(1.7, 0.02, 0.94, 0x7d756a, 0, 0.6, 0, { r: 0, open: 'yxXzZ', fade: 0 }); for (const [x, z, c, s] of [[-0.45, -0.12, BRICK, 0.34], [0.1, 0.16, C, 0.42], [0.52, -0.1, TONE.wood, 0.3], [-0.05, -0.24, C, 0.28]]) k.box(s, s * 0.62, s * 0.8, c, x, 0.58, z, { r: 0.03, open: 'y', ry: x * 2.4, rz: x * 0.3 });
      });
      k.at(bx - 1.5, 0.18, bz - 1.75, 0, () => { k.lathe([[1.0, 0], [0.62, 0.34, 0.2, 2], [0.12, 0.66, 0.12, 2], [0, 0.68]], 0xe5ca92, 0, 0, 0, { seg: 13, fade: 0.14 }); k.tube([[-0.42, 0.28, 0.34], [-0.62, 1.0, 0.62]], 0.026, TONE.wood, 0, 0, 0, { sides: 5 }); });
    }
  });
  // posts of the board on the north side
  for (const s of [-1, 1]) k.box(0.1, 1.72, 0.1, TONE.wood, s * Math.min(1.1, w / 2 - 0.8), 0.04, -d / 2 + 0.44, { r: 0.02, open: 'y' });
}
function yardCast(k, w, d) {
  for (const [x0, z0, x1, z1] of sides(w / 2 - 0.16, d / 2 - 0.16)) along(k, x0, z0, x1, z1, 0, (len) => k.box(len - 0.2, 1.52, 0.03, DARK, 0, 0.04, 0, { r: 0, open: 'y' }));
  const ex = w / 2 - 1.2, ez = d / 2 - 1.35; k.box(0.8, 0.5, 0.62, DARK, -ex + 0.2, 0.06, ez - 0.2, { r: 0, open: 'y' }); if (w > 5) k.box(0.8, 0.35, 0.62, DARK, -ex + 1.4, 0.06, ez - 0.2, { r: 0, open: 'y' });
}
/** Brick walls in broad courses with a stepped, unfinished top; 2.6 m tall at full progress. */
function walls(k, bx, bz) {
  const H = 2.4, t = 0.24, n = 5, course = (len) => { for (let r = 0; r < n; r++) k.box(len + (r % 2) * 0.03, H / n + 0.004, t + (r % 2) * 0.02, r % 2 ? darker(BRICK, 0.1) : BRICK, 0, (r * H) / n, 0, { r: r === n - 1 ? 0.03 : 0, open: r === n - 1 ? 'y' : 'yY', fade: r ? 0 : 0.2 }); k.box(len * 0.55, 0.17, t - 0.03, lighter(BRICK, 0.08), -len * 0.12, H, 0, { r: 0.02, open: 'y', fade: 0 }); };
  const run = [[-bx, -bz, bx, -bz], [-bx, bz, -bx, -bz], [bx, -bz, bx, bz]]; if (bx > 1.2) run.push([-bx, bz, -bx * 0.35, bz], [bx * 0.35, bz, bx, bz]); else run.push([-bx, bz, bx, bz]);
  for (const r of run) along(k, ...r, 0.2, course);
  if (bx > 2.2 && bz > 2.2) {                                                   // the frame going up inside: columns, a partition
    const nx = Math.max(2, Math.round((bx * 2) / 3.8)), nz = Math.max(2, Math.round((bz * 2) / 3.8));
    for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) { const x = -bx + i * ((2 * bx) / nx), z = -bz + j * ((2 * bz) / nz); k.box(0.3, 2.2, 0.3, [C, lighter(C, 0.15)], x, 0.2, z, { r: 0.03, open: 'y', fade: 0.15 }); k.box(0.16, 0.4, 0.16, 0xa8603c, x, 2.4, z, { r: 0, open: 'y', fade: 0 }); }
    for (let r = 0; r < 3; r++) k.box(bx * 0.9 - r * 0.45, 0.44, 0.2, r % 2 ? darker(BRICK, 0.1) : BRICK, -bx * 0.55 - r * 0.2, 0.2 + r * 0.44, -bz + bz / nz, { r: 0.02, open: 'y', fade: 0 });
  }
}
/** One lift of the scaffold: posts, a plank deck with its toe board, a rail; netting from the second lift up. */
function scaffold(k, ix, iz, L) {
  const h = 1.05, y0 = L * h;
  sides(ix, iz, 0.36).forEach(([x0, z0, x1, z1], q) => along(k, x0, z0, x1, z1, 0, (len) => {
    const n = Math.max(1, Math.round(len / 2.2)), out = q === 2 ? 1 : -1;
    for (let i = 0; i <= n; i++) for (const z of [-0.25, 0.25]) k.box(0.055, h + 0.02, 0.055, TONE.steel, -len / 2 + (i * len) / n, y0, z, { r: 0, open: 'yY', fade: 0 });
    for (let i = 0; i < 2; i++) k.box(len + (q ? 0 : 0.06), 0.05, 0.235, i ? TONE.woodLight : darker(TONE.woodLight, 0.09), 0, y0 + h - 0.07, (i - 0.5) * 0.245, { r: 0, open: 'xX', fade: 0 });
    k.box(len + (q ? 0 : 0.06), 0.16, 0.035, TONE.mustard, 0, y0 + h - 0.05, out * 0.285, { r: 0, open: 'xX', fade: 0 });
    if (L) k.box(len + 0.04, h * 0.76, 0.03, NET, 0, y0 + 0.1, out * 0.33, { r: 0, open: 'y', fade: 0.1 });
  }));
}
const mixerBase = (k) => {
  for (const s of [-1, 1]) { k.tube([[s * 0.3, 0, 0.3], [s * 0.3, 0.72, 0.03], [s * 0.3, 0, -0.32]], 0.032, TONE.iron, 0, 0, 0, { sides: 5, bend: 0.06, bendN: 1, caps: false }); k.drum(0.15, 0.07, TONE.rubber, s * 0.37, 0.15, -0.28, { seg: 10 }); }
  k.box(0.32, 0.34, 0.26, TONE.navy, 0, 0.18, -0.42, { r: 0.05 });
};
const mixerDrum = (k) => k.lathe([[0, -0.3], [0.24, -0.3, 0.05], [0.41, -0.08, 0.05], [0.41, 0.08, 0.04], [0.21, 0.42], [0.24, 0.46, 0.015], [0.18, 0.46], [0.16, 0.36], [0, 0.34]], TONE.coral, 0, 0, 0, { seg: 12, fade: 0, colors: (y, r) => (r < 0.19 && y > 0.3 ? 0x6f6a62 : Math.abs(y) < 0.09 ? TONE.mustard : TONE.coral) });
const mixerFins = (k) => { for (let i = 0; i < 3; i++) k.at(0, 0, 0, i * 2.094, () => k.box(0.06, 0.1, 0.03, TONE.paint, 0, -0.05, 0.415, { r: 0, open: 'z', fade: 0 })); };

const CRANE = 7.5;
function mast(k) {                                                               // lattice tower: four legs, zigzag on every side
  k.box(1.3, 0.34, 1.3, [darker(C, 0.2), C], 0, 0, 0, { r: 0.06, open: 'y' });
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) k.box(0.1, CRANE, 0.1, TONE.mustard, x, 0.3, z, { r: 0, open: 'yY', fade: 0.1 });
  for (let s = 0; s < 4; s++) k.at(0, 0, 0, s * R90, () => { for (let i = 0; i < 6; i++) k.at(0, 0.98 + i * 1.22, 0.31, 0, () => k.box(0.06, 1.28, 0.045, TONE.mustardDeep, 0, -0.64, 0, { r: 0, open: 'yYz', fade: 0 }), 1, 0, (i % 2 ? 1 : -1) * 0.46); });
}
function boom(k) {
  const M = TONE.mustard; k.cyl(0.42, 0.42, 0.16, TONE.iron, 0, -0.02, 0, { seg: 12, r: 0 }); k.box(0.8, 0.42, 0.8, M, 0, 0.12, 0, { r: 0.05, fade: 0 });
  k.box(0.52, 0.62, 0.56, TONE.paint, 0.2, 0.06, 0.66, { r: 0.07, fade: 0 }); k.box(0.42, 0.3, 0.02, 0x8fcfe0, 0.2, 0.28, 0.945, { r: 0, open: 'z', fade: 0 }); k.box(0.02, 0.3, 0.4, 0x8fcfe0, 0.465, 0.28, 0.68, { r: 0, open: 'x', fade: 0 });
  // jib as two chords with zigzag between them, seen from above as a ladder
  for (const z of [-0.17, 0.17]) k.box(7.0, 0.11, 0.09, M, 3.3, 0.56, z, { r: 0, fade: 0 }); k.box(7.0, 0.09, 0.09, M, 3.3, 0.86, 0, { r: 0, fade: 0 });
  for (let i = 0; i < 11; i++) k.box(0.42, 0.05, 0.06, TONE.mustardDeep, 0.5 + i * 0.6, 0.59, 0, { r: 0, open: 'y', ry: (i % 2 ? 1 : -1) * 0.95, fade: 0 });
  k.box(2.5, 0.14, 0.42, M, -1.45, 0.55, 0, { r: 0.03, fade: 0 }); k.box(0.8, 0.7, 0.62, [darker(C, 0.2), C], -2.2, 0.0, 0, { r: 0.05 });
  k.box(0.14, 1.5, 0.14, M, 0, 0.5, 0, { r: 0.02, open: 'y' }); k.tube([[0, 1.95, 0], [4.9, 0.94, 0]], 0.025, TONE.iron, 0, 0, 0, { sides: 4, caps: false }); k.tube([[0, 1.95, 0], [-2.3, 0.7, 0]], 0.025, TONE.iron, 0, 0, 0, { sides: 4, caps: false });
  k.box(0.34, 0.12, 0.3, TONE.iron, 4.6, 0.44, 0, { r: 0.02 }); k.box(0.035, 2.4, 0.035, TONE.iron, 4.6, -1.95, 0, { r: 0, open: 'yY', fade: 0 }); k.box(0.2, 0.2, 0.16, TONE.coral, 4.6, -2.12, 0, { r: 0.04 });
  for (let i = 0; i < 3; i++) k.box(1.0, 0.08, 0.26, i % 2 ? TONE.wood : TONE.woodLight, 4.6, -2.7 + i * 0.085, 0, { r: 0.012 }); for (const s of [-1, 1]) k.tube([[4.6, -2.08, 0], [4.6 + s * 0.4, -2.44, 0]], 0.014, TONE.iron, 0, 0, 0, { sides: 4, caps: false });
}
const boardTex = () => canvasTex('site-board', 512, 144, (g, w, h) => {
  g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, h); g.fillStyle = css(TONE.navyDeep); for (const y of [0, h - 22]) for (let x = -30; x < w; x += 58) { g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 49, y); g.lineTo(x + 29, y + 22); g.lineTo(x, y + 22); g.fill(); }
  lettering(g, 'BUILDING SITE', w / 2, h / 2 + 1, { size: 74, maxW: w - 40, fill: TONE.navyDeep, block: null, shine: false });
});
/** Builders in the vinyl style of everybody else: orange vests, hard hats in three colours. */
const builderLook = (i) => ({ role: 'builder', shirt: [0x3d5a80, 0x7a4f32, 0x4a4f5a][i], longSleeves: true, outfit: 'hiviz', outfitColor: [0xff8a2b, 0xf6c453, 0xff8a2b][i], patch: 0xffffff, pants: 0x3a4a5c, shoe: 0x5a3d28, bootColor: 0x5a3d28,
  skin: [0xe0ac7e, 0x8d5a3b, 0xf0c49a][i], hair: [0x2b2118, 0x1d1712, 0xb5482f][i], hairStyle: 'short', hat: 'hardhat', hatColor: [0xf6c453, 0xfff6e6, 0xf26b5b][i], hatBadge: 0x2f4858, glove: 0xc9a35a });

export function createConstructionSite(w = 6, d = 6) {
  w = Math.max(2.5, w); d = Math.max(2.5, d);
  const key = `site|${w.toFixed(1)}x${d.toFixed(1)}|`, ix = w / 2 - 0.75, iz = d / 2 - 0.75, bx = Math.max(0.5, ix - 0.6), bz = Math.max(0.5, iz - 0.6), big = w * d > 110;
  const group = new THREE.Group(), rise = solid(shape(key + 'walls', (k) => walls(k, bx, bz))), bw = Math.min(2.6, w - 1);
  group.add(solid(shape(key + 'yard', (k) => yard(k, w, d, bx, bz)), { cast: false }), solid(shape(key + 'cast', (k) => yardCast(k, w, d)), { receive: false }), rise);
  rise.position.z = -0.2;
  const board = face(boardTex(), bw, bw * 0.28, { lit: true }); board.position.set(0, 1.42, -d / 2 + 0.52); board.rotation.x = -0.15; group.add(board);
  const lifts = [0, 1, 2].map((L) => { const m = solid(shape(key + 'scaffold' + L, (k) => scaffold(k, ix, iz, L))); m.visible = false; group.add(m); return m; });
  const mixer = new THREE.Group(), drum = new THREE.Group(); mixer.position.set(w / 2 - 1.2, 0.045, -d / 2 + 1.3 + (d > 6 ? 0.4 : 0)); if (w < 4.5) mixer.position.set(0, 0.045, d / 2 - 1.0);
  drum.position.set(0, 0.78, 0.03); drum.rotation.x = 0.75; drum.rotation.order = 'XYZ';
  drum.add(solid(shape('site|drum', (k) => { mixerDrum(k); mixerFins(k); }))); mixer.add(solid(shape('site|mixer', mixerBase), { cast: false }), drum); group.add(mixer);
  let jib = null;
  if (big) {
    const m = solid(shape('site|mast', mast), { receive: false }), x = -w / 2 + 1.4, z = -d / 2 + 1.4; m.position.set(x, 0, z);
    jib = solid(shape('site|jib', boom), { receive: false }); jib.position.set(x, CRANE + 0.3, z); group.add(m, jib);
  }
  const spots = [[-ix + 0.6, -iz, 0], [ix, -iz + 1.0, -R90], [-ix, 0.2, R90]], workers = [];
  for (let i = 0; i < (big ? 3 : w * d > 30 ? 2 : 1); i++) {
    const c = createCharacter(builderLook(i)), [x, z, ry] = spots[i]; c.group.position.set(x, 0, z); c.group.rotation.y = ry; c.setWorking(true); group.add(c.group); workers.push({ c, level: i === 0 ? 1 : 0 });
  }
  group.addEventListener('removed', () => { for (const o of workers) o.c.group.dispatchEvent({ type: 'removed' }); });      // frees their bone textures
  let prog = 0, t = 0, puff = 0.2;
  function setProgress(p) {
    prog = Math.max(0, Math.min(1, p || 0)); rise.scale.y = 0.08 + prog * 0.92;
    lifts.forEach((m, i) => { m.visible = prog >= i * 0.3; });
    for (const o of workers) o.c.group.position.y = o.level && prog > 0.3 ? Math.min(2, Math.floor(prog * 3)) * 1.05 : 0.05;
  }
  const _at = { x: 0, y: 0, z: 0 };
  function update(dt = 0.016) {
    t += dt; drum.children[0].rotation.y += dt * 3; if (jib) jib.rotation.y = Math.sin(t * 0.35) * 0.9;
    for (const o of workers) o.c.update(dt, 0);
    if ((puff -= dt) < 0 && dt > 0 && group.parent) {                            // dust at the foot of the walls, where the bricks go in
      puff = 0.3 + Math.random() * 0.4; const s = (Math.random() * 3) | 0, u = Math.random() * 2 - 1, g = group.position;
      _at.x = g.x + (s ? (s === 1 ? -bx + 0.3 : bx - 0.3) : u * bx); _at.y = 0.25; _at.z = g.z + (s ? u * bz - 0.2 : -bz + 0.1); dust(group.parent, _at);
    }
  }
  setProgress(0); update(0);
  return { group, setProgress, update };
}
