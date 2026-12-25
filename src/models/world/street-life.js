// What stands along the streets, in the lanes behind the houses and in the park. Few things, in small scenes. Solid things give townSolids()
// their box; thin ones (lamps, bins, young trees) do not. The furniture itself: street-props.js.
import { TOWN, PROPERTIES, WASH } from '../../config.town.js';
import { createBusStop } from './town-props.js';
import { TONE, darker, lighter } from './color.js';
import { baseKeep, streetKeep, addSolid, solidAt } from './keep.js';
import { INK, Y, disc, rim } from './streets.js';
import { tree, bush, hedge, flowers, castPlant, tuft } from './plants.js';
import { Jets, jetMat } from './home-kit.js';
import * as P from './street-props.js';
import * as THREE from 'three';

const R = TOWN.roads, A = TOWN.alleys, HALF = Math.PI / 2, GREEN = 0x3f7f6a, BLUE = 0x3b6ea5;

function streets(t, root) {
  const k = streetKeep(), put = k.put;
  for (const b of TOWN.busStops) { const g = createBusStop(); g.position.set(b.x, 0, b.z); g.rotation.y = b.road === 'harbor' ? Math.PI : 0; root.add(g); }
  // Main Street: lanterns with flower baskets in front of the shops, plain lamps and young trees across the road
  for (let x = -56.5, i = 0; x < 58; x += 9.7, i++) put(x, -24.12, 0.6, 0.4, () => P.lantern(t, x, -24.12, 0, { basket: i % 2 === 0 }));
  for (let x = -52.0; x < 58; x += 9.7) put(x, -19.88, 0.6, 0.6, () => P.lamp(t, x, -19.86, Math.PI));
  put(-41.5, -24.15, 0.25, 0.25, () => P.hydrant(t, -41.5, -24.15)); put(-6.5, -24.2, 0.3, 0.3, () => P.postBox(t, -6.5, -24.3)); put(42.0, -24.2, 0.3, 0.3, () => P.hydrant(t, 42.0, -24.15));
  for (const x of [-19.0, 12.5, 42.9]) put(x, -24.2, 0.3, 0.3, () => P.bin(t, x, -24.25));
  // benches between two flower boxes or trees, a bin within reach
  put(-37.5, -19.5, 0.9, 0.3, () => P.bench(t, -37.5, -19.3, Math.PI)); put(-2.5, -19.5, 0.9, 0.3, () => P.bench(t, -2.5, -19.3, Math.PI)); put(43.5, -19.5, 0.9, 0.3, () => P.bench(t, 43.5, -19.3, Math.PI));
  for (const x of [-8.0, 33.0]) put(x, -19.5, 0.8, 0.28, () => { P.flowerBox(t, x, -19.35); solidAt(x, -19.35, 1.4, 0.4); });
  for (const x of [-35.9, -4.2, 41.8]) put(x, -19.45, 0.25, 0.25, () => P.bin(t, x, -19.4));
  for (const x of [-56.8, -40.4, -28.2, -24.6, -9.9, 3.2, 8.2, 14.6, 20.4, 30.0, 36.3, 56.4]) put(x, -19.62, 0.5, 0.45, () => P.streetTree(t, x, -19.62, { s: 0.94 + ((x * 7.3) % 1) * 0.08 }));
  put(18.0, -19.9, 0.25, 0.25, () => P.hydrant(t, 18.0, -19.85));
  // Harbor Street: the north pavement is only 0.7 m wide, so hydrants and nothing else
  for (const x of [-34.5, 12.5]) put(x, 11.38, 0.2, 0.2, () => P.hydrant(t, x, 11.38));
  // avenues: lamps on the block's side, trees between them, the outer side stays quiet
  const w = R.west, e = R.east, inner = [[w.x + w.halfWidth, 1], [e.x - e.halfWidth, -1]], outer = [[w.x - w.halfWidth, -1], [e.x + e.halfWidth, 1]];
  for (const [x, s] of inner) for (let z = -13.4; z < 8; z += 9.4) put(x + s * 0.27, z, 0.4, 0.5, () => P.lamp(t, x + s * 0.27, z, -s * HALF));
  for (const [x, s] of outer) for (const z of [-9.3, 5.4]) put(x + s * 0.27, z, 0.4, 0.5, () => P.lamp(t, x + s * 0.27, z, -s * HALF));
  for (const [x, s] of inner) for (const z of [-8.7, 0.7]) put(x + s * 0.5, z, 0.45, 0.45, () => P.streetTree(t, x + s * 0.5, z));
  put(w.x + w.halfWidth + 0.3, -2.3, 0.3, 0.3, () => P.postBox(t, w.x + w.halfWidth + 0.35, -2.3, -HALF)); put(e.x - e.halfWidth - 0.3, 3.0, 0.3, 0.3, () => P.hydrant(t, e.x - e.halfWidth - 0.28, 3.0));
  for (const x of [w.x - w.halfWidth - 0.3, e.x + e.halfWidth + 0.3]) put(x, -11.5, 0.3, 0.3, () => P.bin(t, x, -11.5));
  // street names at the four junctions, each with the way it runs
  P.namePost(t, -45.35, 11.32, [['HARBOR ST', 'e'], ['WEST AVE', 's']]); P.namePost(t, -45.35, -19.72, [['MAIN ST', 'w'], ['WEST AVE', 's']]);
  P.namePost(t, 45.35, 11.32, [['HARBOR ST', 'e'], ['EAST AVE', 'n']]); P.namePost(t, 45.35, -19.72, [['MAIN ST', 'w'], ['EAST AVE', 'n']]);
}

/** A painter's corner: a plank on two trestles with open paint tins, a pair of steps beside it. About 1.6 x 1.0. */
function painter(t, x, z) {
  P.both(t, x, 0, z, 0, (S, N) => {
    for (const s of [-1, 1]) { for (const q of [-1, 1]) N.tube([[s * 0.42 - 0.2, 0.55, 0], [s * 0.42 + q * 0.12 - 0.2, 0, q * 0.18]], 0.024, TONE.wood, 0, 0, 0, { sides: 4, caps: false }); N.box(0.07, 0.05, 0.5, TONE.wood, s * 0.42 - 0.2, 0.53, 0, { r: 0.01 }); }
    N.box(1.2, 0.04, 0.42, 0xd9c8a4, -0.2, 0.58, 0, { r: 0.012 });
    [[-0.62, 0xf26b5b, 0.1], [-0.3, 0x2a9d8f, -0.08], [0.02, 0xf6c453, 0.09]].forEach(([u, c, v]) => { N.lathe([[0.1, 0], [0.1, 0.19, 0.012], [0.085, 0.19], [0.085, 0.16], [0, 0.16]], TONE.steel, u, 0.622, v, { seg: 9, fade: 0.2, colors: (y, r) => (r < 0.088 ? c : TONE.steel) }); });
    N.box(0.22, 0.02, 0.05, TONE.woodDark, 0.2, 0.622, -0.1, { r: 0, ry: 0.5 });
    // steps: two frames leaning together, four treads
    for (const s of [-1, 1]) { N.tube([[0.62 + s * 0.17, 0, 0.36], [0.62 + s * 0.14, 1.05, 0]], 0.022, TONE.steel, 0, 0, 0, { sides: 4, caps: false }); N.tube([[0.62 + s * 0.17, 0, -0.34], [0.62 + s * 0.14, 1.05, -0.02]], 0.018, TONE.steelMid, 0, 0, 0, { sides: 4, caps: false }); }
    for (let i = 0; i < 4; i++) N.box(0.3, 0.03, 0.13, i === 3 ? TONE.coral : TONE.steel, 0.62, 0.24 + i * 0.26, 0.3 - i * 0.088, { r: 0.01 });
    S.box(1.1, 0.04, 0.36, 0x6a5a48, -0.2, 0.57, 0, { r: 0 }); S.box(0.26, 1.0, 0.12, 0x6a7078, 0.62, 0.02, 0.0, { r: 0, open: 'y' });
  });
  solidAt(x, z, 1.6, 1.0);
}
/** Open shed for three bins, 3.1 x 1.5, with a sedum roof. */
function binStore(t, x, z) {
  P.both(t, x, 0, z, 0, (S, N) => {
    const c = 0xa57f58;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) N.box(0.05, 1.2, 0.22, i % 2 ? c : lighter(c, 0.08), s * 1.47, 0.03, -0.56 + i * 0.27, { r: 0, open: 'y' });
    for (let i = 0; i < 11; i++) N.box(0.22, 1.2, 0.05, i % 2 ? c : lighter(c, 0.08), -1.35 + i * 0.27, 0.03, -0.68, { r: 0, open: 'yz' });
    N.box(3.2, 0.1, 1.6, darker(c, 0.25), 0, 1.24, 0, { r: 0.02 }); N.box(3.02, 0.05, 1.42, 0x86b36a, 0, 1.33, 0, { r: 0.03, open: 'y' });
    for (let i = 0; i < 9; i++) N.ball(0.24, 0.07, 0.2, [0x7fa95c, [0xa5c878, 0xd8b76a, 0xc98a72][i % 3]], -1.25 + i * 0.31, 1.37, Math.sin(i * 2.4) * 0.45, { detail: 0, fade: 0 });
    for (const s of [-1, 1]) S.box(0.06, 1.2, 1.36, 0x4a3c30, s * 1.47, 0, 0, { r: 0, open: 'y' }); S.box(3.1, 0.06, 1.5, 0x4a3c30, 0, 1.26, 0, { r: 0 });
  });
  P.wheelies(t, x, z + 0.1, 0, [0x3f7fb8, TONE.mustard, 0x4f9f68]);
  addSolid(x - 1.55, x + 1.55, z - 0.75, z + 0.75);
}

function lanes(t) {
  const w = (x, z, ry, sx, sz, fn) => { fn(); solidAt(x, z, sx, sz); };
  const skip = (x, z, ry, c) => { P.dumpster(t, x, z, ry, c); const q = Math.abs(ry) > 1; solidAt(x, z, q ? 1.1 : 1.7, q ? 1.7 : 1.1); };
  const trio = (x, z, ry, lids) => { P.wheelies(t, x, z, ry, lids); const q = Math.abs(ry) > 1; solidAt(x, z, q ? 0.7 : 1.9, q ? 1.9 : 0.7); };
  const stack = (x, z, ry, o) => { P.goods(t, x, z, ry, o); const q = Math.abs(ry) > 1; solidAt(x, z, q ? 1.1 : 1.2, q ? 1.2 : 1.1); };
  // behind the garage: rubbish by the back door, deliveries across the lane, used oil waiting for the collector
  skip(-3.3, -13.45, 0, GREEN); trio(5.4, -13.35, 0); stack(-0.4, -17.2, 0.1, { n: 2, kind: 'cartons' });
  P.drums(t, 4.6, -16.95, [TONE.teal, TONE.coral, TONE.mustard]); addSolid(3.95, 5.25, -17.75, -16.45);
  // behind the Spray Bay: drums in the colours of the week, masking tyres, the painter's corner
  P.drums(t, -32.5, -13.82, [TONE.coral, TONE.teal, TONE.mustard, 0x3b82c4]); addSolid(-33.15, -31.85, -14.15, -12.85);
  P.tyreStack(t.N, -27.3, -13.4, 4, { r: 0.31 }); P.castRound(t.S, -27.3, -13.4, 0.31, 0.78); P.tyreStack(t.N, -26.6, -13.5, 3, { r: 0.31, seed: 3 }); P.castRound(t.S, -26.6, -13.5, 0.31, 0.58); addSolid(-27.65, -26.25, -13.85, -13.05);
  painter(t, -27.4, -17.3); stack(-32.6, -17.3, 0, { n: 1, kind: 'cartons' });
  // behind the club: empties, bicycles of the staff
  skip(35.4, -13.45, 0, BLUE); P.crate(t.N, 40.6, 0, -13.82, { s: 0.52, ry: 0.1 }); P.crate(t.N, 40.62, 0, -13.2, { s: 0.52, ry: -0.08, c: 0xc08a58 }); P.crate(t.N, 40.6, 0.525, -13.5, { s: 0.46, ry: 0.3 }); P.castBox(t.S, 40.6, -13.5, 0.5, 0.6, 1.0); addSolid(40.25, 40.95, -14.2, -12.8);
  P.bikes(t, 35.6, -17.3, 0, [0xe0645a, null, 0x3f8f9a]); stack(40.7, -17.2, 0.2, { n: 3, kind: 'sacks' });
  // behind the lounge: the shared bin shed, and herbs for the kitchen
  binStore(t, 21.5, -17.0); P.flowerBox(t, 12.928, -13.45, 1.24, 0.62, 0, 0xc9a27a); addSolid(12.278, 13.578, -13.8, -13.1);
  for (const x of [-22.0, 8.6, 31.0]) { P.cabinet(t, x, -17.5); solidAt(x, -17.5, 0.85, 0.45); }
  for (const x of [-37.2, 14.0, 29.4]) P.lamp(t, x, -17.9, 0, { h: 3.3, out: 0.6 });
  trio(-43.2, -13.35, 0); stack(-24.683, -13.4, 0.05, { n: 1, kind: 'sacks' }); trio(-10.117, -13.35, 0); stack(-6.185, -13.4, -0.04, { n: 1 }); trio(8.928, -13.35, 0, [TONE.mustard, 0x4f9f68]);
  // west alley
  P.crate(t.N, -13.62, 0, -10.3, { s: 0.52 }); P.crate(t.N, -14.2, 0, -10.28, { s: 0.52, ry: 0.12, c: 0xc08a58 }); P.crate(t.N, -13.9, 0.525, -10.3, { s: 0.46, ry: 0.3 }); P.castBox(t.S, -13.9, -10.3, 1.0, 0.6, 0.5); addSolid(-14.6, -13.2, -10.65, -9.95);
  stack(-15.9, 6.7, HALF, { n: 2 }); P.drums(t, -16.0, 5.0, [TONE.teal, 0x3b82c4]); addSolid(-16.65, -15.35, 4.65, 5.35);
  // east alley
  skip(24.82, -8.6, HALF, BLUE); P.crate(t.N, 26.5, 0, -3.7, { s: 0.52 }); P.crate(t.N, 27.1, 0, -3.68, { s: 0.52, ry: 0.12, c: 0xc08a58 }); P.crate(t.N, 26.8, 0.525, -3.7, { s: 0.46, ry: 0.3 }); P.castBox(t.S, 26.8, -3.7, 1.0, 0.6, 0.5); addSolid(26.1, 27.5, -4.05, -3.35);
  trio(26.8, -9.8, -HALF); stack(24.8, 0.5, HALF, { n: 1, kind: 'cartons' }); P.drums(t, 26.7, 1.4, [TONE.mustard, TONE.coral]); addSolid(26.05, 27.35, 1.05, 1.75);
  nooks(t, { skip, trio });
}
/** The paved gaps between the houses north of Main Street. Three of them hide a golden wrench. */
export const NOOKS = [[-25.5, -23.5], [-9.5, -7.5], [6.5, 8.5], [21.5, 23.5]];
function nooks(t, { skip, trio }) {
  const { S, N } = t;
  for (const [a, b] of NOOKS) {
    const z0 = TOWN.bounds.minZ, z1 = -25.1;
    N.area(a, b, z0, z1, Y.lot, INK.setts, { kind: 'setts', step: 4, tone: (x, z) => 0.82 + 0.18 * Math.min(1, (z - z0) / 7) });
    for (let i = 0; i < 3; i++) { bush(N, a + 0.4 + i * 0.6, z0 + 0.42, { s: 0.6, flower: i === 1 ? TONE.coral : null }); castPlant(S, a + 0.4 + i * 0.6, z0 + 0.42, { s: 0.6 }); }
  }
  skip(-8.9, -31.2, HALF, GREEN); P.bin(t, -8.0, -28.3);
  P.crate(N, 7.95, 0, -30.72, { s: 0.52 }); P.crate(N, 7.95, 0, -30.1, { s: 0.52, ry: 0.12, c: 0xc08a58 }); P.castBox(S, 7.95, -30.4, 0.5, 0.52, 1.1); addSolid(7.6, 8.3, -31.1, -29.7);
  P.drums(t, 7.65, -27.8, [TONE.mustard, TONE.teal]); addSolid(7, 8.3, -28.15, -27.45);
  trio(22.9, -31.4, -HALF); P.crate(N, 22.1, 0, -28.6, { s: 0.5, ry: 0.2 }); P.castBox(S, 22.1, -28.6, 0.5, 0.5, 0.5); addSolid(21.85, 22.35, -28.85, -28.35);
}

// ------------------------------------------------------------------ the park south of the car wash
let jets = null;
function park(t, root) {
  const { S, N } = t, WP = PROPERTIES.wash.plot, gd = TOWN.garden, k = baseKeep(), bay = TOWN.parking.find((p) => p.id === 'garden'), put = k.put;
  k.rect(13.8, WP.minX + 0.2, 2.0, 5.0); k.box(WASH.pile.x, WASH.pile.z, 0.9, 0.85); k.rect(bay.x - 2.1, bay.x + 2.1, bay.z - 1.2, 11.0); k.box(PROPERTIES.wash.pad.x + 1.35, PROPERTIES.wash.pad.z - 0.95, 0.7, 0.5);
  const path = (a, b, c, d) => N.area(a, b, c, d, Y.lot + 0.005, 0xe6dcc6, { kind: 'paving', oz: 0.1 }), fx = 19.9, fz = 7.15, ROUND = 0xddd4c4;
  path(22.0, 22.8, 7.0, gd.maxZ + 0.2); path(21.05, 22.0, fz - 0.45, fz + 0.45); path(16.9, 18.75, fz - 0.45, fz + 0.45);
  N.kind('paving', () => { disc(N, fx, fz, 1.32, Y.lot + 0.009, 0xe6dcc6, 28); disc(N, WASH.pile.x - 0.2, WASH.pile.z + 0.1, 0.95, Y.lot + 0.009, 0xe6dcc6, 22); });
  // fountain: a stone basin, a bowl on a stem, water that stands still in both and rises in the middle
  N.lathe([[0.94, 0], [0.94, 0.05, 0.02], [0.86, 0.09, 0.02], [0.86, 0.32, 0.02], [0.93, 0.35, 0.02], [0.93, 0.43, 0.03], [0.77, 0.43, 0.03], [0.75, 0.2]], [darker(ROUND, 0.12), ROUND], fx, 0, fz, { seg: 22 });
  N.lathe([[0.8, 0.345], [0, 0.345]], 0x6fc3d4, fx, 0, fz, { seg: 22, fade: 0, colors: (y, r) => (r > 0.5 ? 0x4fa9c0 : 0x8fd6e0) });
  N.lathe([[0.2, 0.3], [0.11, 0.45, 0.04], [0.09, 0.75, 0.04], [0.36, 0.95, 0.04], [0.39, 1.0, 0.015], [0.34, 1.0], [0.3, 0.96]], ROUND, fx, 0, fz, { seg: 16, fade: 0 }); N.lathe([[0.33, 0.975], [0, 0.975]], 0x8fd6e0, fx, 0, fz, { seg: 16, fade: 0 });
  S.cyl(0.82, 0.82, 0.3, 0x8d8778, fx, 0, fz, { seg: 12, r: 0 }); S.cyl(0.33, 0.1, 0.24, 0x8d8778, fx, 0.7, fz, { seg: 8, r: 0 });
  solidAt(fx, fz, 1.8, 1.8); k.box(fx, fz, 1.3, 1.3);
  if (!jets) { const j = new Jets(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, b = a + 0.5, q = (r, h, g) => [Math.sin(g) * r, h, Math.cos(g) * r]; j.fan([0, 0, 0], q(0.1, 0.42, a), q(0.1, 0.42, b), 0xeafaff, 0.85, 0.75, 0.05); j.fan(q(0.12, 0.42, (a + b) / 2), q(0.27, 0.05, a), q(0.27, 0.05, b), 0xeafaff, 0.75, 0.25, 0.1); } jets = j.geometry(); }
  const jet = new THREE.Mesh(jets, jetMat); jet.position.set(fx, 0.97, fz); jet.renderOrder = 2; root.add(jet);
  // a chess table in the shade, a bench, planting along the wash and at the corner
  put(19.6, 5.86, 1.7, 0.2, () => { hedge(N, 17.95, 21.25, 5.7, 6.04, { h: 0.34, flower: 0xf6a8b8 }); P.castBox(S, 19.6, 5.87, 3.3, 0.34, 0.34); });
  put(21.4, fz, 0.25, 0.8, () => P.bench(t, 21.45, fz, -HALF));
  put(18.5, fz + 0.75, 0.25, 0.8, () => chess(t, 18.42, 8.02));
  put(23.15, 8.3, 0.4, 0.5, () => { tree(N, 23.1, 8.3, { s: 0.72, blossom: 0xfbe3ea }); castPlant(S, 23.1, 8.3, { s: 0.72, kind: 'tree' }); });
  hedge(N, 23.0, 23.5, 9.6, 10.75, { h: 0.5 }); P.castBox(S, 23.25, 10.17, 0.48, 0.5, 1.12); addSolid(23, 23.5, 9.595, 10.745);
  for (const [x, z, s, c] of [[21.75, 5.95, 0.6, TONE.coral], [15.75, 5.95, 0.62, TONE.mustard], [17.25, 10.72, 0.5, 0xfff6e6]]) put(x, z, 0.3, 0.2, () => { bush(N, x, z, { s, flower: c }); castPlant(S, x, z, { s }); });
  put(22.4, 10.6, 0.3, 0.3, () => P.lantern(t, 22.95, 10.95, 0));
  return (dt, time) => { jet.scale.y = 0.94 + Math.sin(time * 3.2) * 0.09; jet.rotation.y = time * 0.5; };
}
/** Round table with a painted board, two stools, a game that is not finished. 0.5 x 1.6 along z. */
function chess(t, x, z) {
  P.both(t, x, 0, z, 0, (S, N) => {
    const c = 0xe3dccd; N.lathe([[0.17, 0], [0.09, 0.1, 0.04], [0.08, 0.56], [0.33, 0.6, 0.02], [0.33, 0.65, 0.015], [0, 0.65]], [darker(c, 0.15), c], 0, 0, 0, { seg: 14 });
    const s = 0.1; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) N.area((i - 2) * s, (i - 1) * s, (j - 2) * s, (j - 1) * s, 0.655, (i + j) % 2 ? TONE.navy : TONE.cream);
    [[-1.5, -1.5, 0], [0.5, -1.5, 0], [-0.5, -0.5, 1], [0.5, 0.5, 0], [-1.5, 1.5, 1], [1.5, 1.5, 1]].forEach(([a, b, w]) => N.lathe([[0.032, 0], [0.015, 0.05], [0.024, 0.075, 0.01], [0, 0.1]], w ? 0xfffaf0 : TONE.coral, a * s, 0.66, b * s, { seg: 6, fade: 0 }));
    for (const q of [-1, 1]) N.lathe([[0.15, 0], [0.09, 0.08, 0.03], [0.09, 0.34], [0.18, 0.38, 0.02], [0.18, 0.43, 0.02], [0, 0.43]], [darker(c, 0.15), q > 0 ? TONE.teal : TONE.mustard], 0, 0, q * 0.6, { seg: 11 });
    S.cyl(0.3, 0.08, 0.6, 0x8d8778, 0, 0, 0, { seg: 9, r: 0 }); for (const q of [-1, 1]) S.cyl(0.16, 0.1, 0.38, 0x8d8778, 0, 0, q * 0.6, { seg: 7, r: 0 });
  });
}
/** Strip of lawn between West Ave and the first plot: a row of trees with flowering shrubs, one bench, a bicycle stand. */
function verge(t) {
  const { S, N } = t, k = baseKeep(), x = -44.2, put = k.put;
  const t1 = (z, s) => put(x, z, 0.6, 0.6, () => { tree(N, x, z, { s }); castPlant(S, x, z, { s, kind: 'tree' }); }), b1 = (z, c) => put(x, z, 0.45, 0.45, () => { bush(N, x, z, { s: 0.85, flower: c }); castPlant(S, x, z, { s: 0.85 }); });
  t1(-12.8, 0.72); b1(-10.6, TONE.coral); put(x, -8.4, 0.3, 0.8, () => P.bench(t, x + 0.15, -8.4, -HALF)); t1(-3.6, 0.76); b1(-1.4, 0xfff6e6); b1(0.6, TONE.mustard); t1(3.4, 0.7); b1(5.9, TONE.coral);
  put(x, -6.0, 0.55, 0.9, () => P.bikes(t, x, -6.0, HALF, [TONE.mustard, 0x3f7fb8]));
  for (const z of [-11.5, -7.2, -2.4, 2.2, 7.6]) tuft(N, x + 0.45, z, { s: 0.8, y: Y.lot });
}

/** Everything above. t = the town's layers, root takes the few things that move. */
export function buildStreetLife(t, root) { streets(t, root); lanes(t); const u = park(t, root); verge(t); return { update: u }; }
