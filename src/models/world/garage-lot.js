// The lot around the garage hall: one painted sheet for forecourt, lanes and both driveways (garage-lot's `lotFloor`), and
// everything that stands on it: patio, planting beds, hedge, the planter east of the hall, the crew corner behind the tow shed.
// All positions come from LAYOUT / TOWN; nothing here is solid, as before, so everything stays low and off the lanes.
import { LAYOUT as L } from '../../config.js';
import { TOWN } from '../../config.town.js';
import { floorSheet } from './ground.js';
import { TONE, darker, lighter, mix } from './color.js';
import { ground } from './shade.js';
import { rectPts } from './outline.js';
import { bush, hedge, flowers, planter, tree, castPlant } from './plants.js';
import { bench, litterBin, parasolTable, tyreStack, oilDrum, cone, castBox, castRound } from './stuff.js';
import { wrench } from './fittings.js';

const W = L.walls, F = L.forecourt, T = W.thickness;
export const LOT_Y = 0.012;
const STONE = 0xe6ddcb, LANE = 0xa3a3a6, WHITE = TONE.paint, MARK = TONE.mustard, INK = 0x1c2a36;

// the lanes, from the car paths
const HALF = 1.0;                                                       // half a driveway
const eX = L.carEntry[1].x, xX = L.carExit[0].x, qz = L.queueLaneZ, ez = L.exitLaneZ;
const Q = { z0: qz - 1.25, z1: qz + 1.25 }, X = { z0: ez - 0.9, z1: ez + 0.9 };
const gap = Math.abs(L.queueSlots[0].x - L.queueSlots[1].x);
const laneEnd = L.queueSlots[0].x + gap / 2 + 0.2, exitStart = Math.min(...L.lifts.map((l) => l.x)) - 1.2;
const lounge = L.lounge, PATIO = { x0: lounge.minX - 0.4, x1: lounge.maxX + 0.6, z0: lounge.minZ - 0.1, z1: lounge.maxZ + 0.2 };
const HEDGE = [F.maxX - 0.72, F.maxX - 0.22, 8.2, 10.3];
const BEDS = [[-3.2, TONE.coral], [2.0, TONE.mustard], [5.2, 0xfff6e6], [9.8, TONE.coral]].map(([x, c]) => ({ x, z: F.maxZ - 0.42, c }));

export function lotFloor() {
  const x0 = eX - HALF, x1 = xX + HALF, z0 = F.minZ, z1 = F.maxZ;
  const parts = [[F.minX, F.maxX, z0, z1], [x0, F.minX, Q.z0, z1], [F.maxX, x1, X.z0, z1]];
  return floorSheet({ x0, x1, z0, z1, y: LOT_Y, ppm: 80, max: 2400, parts }, (p) => {
    const g = p.g;
    // paving: the hall's slabs, twice as wide and warmer
    p.slabs(F.minX - 2, x1, z0, z1, 2.3, 2.45, STONE, { vary: 0.2, joint: 0.05, jointA: 0.17, cloud: 0.03, seed: 33 });
    // both lanes are one ribbon each: street, driveway, lane, with rounded corners
    const ribbon = (pts, w, c, a = 1) => { g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = 'rgb(0,0,0)'; g.beginPath(); path(g, pts, 1.05); g.strokeStyle = cssOf(c, a); g.lineWidth = w; g.stroke(); g.restore(); };
    const inRoad = [[eX, z1 + 1], [eX, qz], [laneEnd, qz]], outRoad = [[exitStart, ez], [xX, ez], [xX, z1 + 1]];
    // the drop-off lane is wider than its driveway: two strokes with one outline
    for (const [w, c] of [[0.16, darker(STONE, 0.2)], [0, LANE]]) {
      ribbon(outRoad, 1.8 + w, c); ribbon([[xX, ez + 1.6], [xX, z1 + 1]], 2 + w, c);
      ribbon(inRoad, 2 + w, c); p.rr(eX - HALF - w / 2, laneEnd + w / 2, Q.z0 - w / 2, Q.z1 + w / 2, 0.42, c);
    }
    for (const [x, w] of [[eX, 2], [xX, 2]]) p.edge('s', x - w / 2, x + w / 2, z1 - 3, z1, 3, 0.2, 0x3d4350);     // fades into the darker street
    // joints in the lane concrete
    for (let x = exitStart + 2.4; x < xX - 1.4; x += 2.4) p.fill(x - 0.02, x + 0.02, X.z0, X.z1, INK, 0.1);
    for (const x of [eX, xX]) for (const z of [9.6]) p.fill(x - HALF, x + HALF, z - 0.02, z + 0.02, INK, 0.1);
    // drop-off: four boxes, the front one has its number tab's place taken by a chevron; the word stands before them
    for (const s of L.queueSlots) {
      p.rr(s.x - gap / 2 + 0.09, s.x + gap / 2 - 0.09, Q.z0 + 0.14, Q.z1 - 0.14, 0.26, lighter(LANE, 0.28), 0.55);
      p.frame(s.x - gap / 2 + 0.09, s.x + gap / 2 - 0.09, Q.z0 + 0.14, Q.z1 - 0.14, 0.26, 0.09, WHITE, 0.95);
      for (const d of [0, 0.24]) p.line([[s.x + 1.08 + d, qz - 0.26], [s.x + 1.3 + d, qz], [s.x + 1.08 + d, qz + 0.26]], 0.09, MARK);
    }
    p.text('DROP-OFF', eX + 2.05, qz, 0.5, WHITE, 0.95);
    // driveway edges and arrows
    for (const [x, zz] of [[eX, Q.z1 + 0.5], [xX, X.z1 + 0.5]]) for (const s of [-1, 1]) p.line([[x + s * (HALF - 0.1), zz], [x + s * (HALF - 0.1), z1 - 0.42]], 0.08, WHITE, 0.95);
    p.arrow(eX, 9.75, '-z', 1.1, WHITE, 0.95); p.arrow(xX, 7.4, '+z', 1.3, WHITE, 0.95);
    for (let x = exitStart + 1.6; x < xX - 1.2; x += 3.1) if (Math.abs(x - L.pickupStop.x) > 2.6) p.arrow(x, ez, '+x', 1.15, WHITE, 0.9);
    // pick-up bay on the exit lane, the owner's spot at its kerb
    { const c = L.pickupStop, a = c.x - 1.72, b = LOUNGE_X0 - 0.12, u = X.z0 + 0.12, v = X.z1 - 0.12, k = 0.5;
      p.rr(a, b, u, v, 0.22, lighter(LANE, 0.28), 0.5);
      for (const [px, pz, sx, sz] of [[a, u, 1, 1], [b, u, -1, 1], [a, v, 1, -1], [b, v, -1, -1]]) p.line([[px + sx * k, pz], [px + sx * 0.12, pz], [px, pz + sz * 0.12], [px, pz + sz * k]], 0.1, MARK);
      p.text('PICK-UP', (a + b) / 2, ez, 0.62, MARK);
      const o = L.ownerCurb, oz = (X.z1 + PATIO.z0) / 2 + 0.01;      // a painted strip between kerb and patio, with footprints
      p.rr(o.x - 0.62, o.x + 0.62, oz - 0.17, oz + 0.17, 0.15, MARK);
      for (const s of [-1, 1]) { p.rr(o.x + s * 0.11 - 0.055, o.x + s * 0.11 + 0.055, oz - 0.12, oz + 0.03, 0.055, TONE.navy); p.rr(o.x + s * 0.11 - 0.045, o.x + s * 0.11 + 0.045, oz + 0.06, oz + 0.13, 0.04, TONE.navy); }
    }
    // steel drains where the lot meets the pavement
    for (const x of [eX, xX]) { p.fill(x - HALF, x + HALF, z1 - 0.34, z1 - 0.06, 0x59616b); for (let i = 0; i < 16; i++) p.rr(x - HALF + 0.05 + i * 0.1225, x - HALF + 0.11 + i * 0.1225, z1 - 0.29, z1 - 0.11, 0.025, 0x353c46); }
    p.track([[eX, z1 - 0.4], [eX, qz + 0.9], [eX + 0.9, qz], [laneEnd - 1, qz]], { a: 0.045, gauge: 1.2, w: 0.18 });
    p.track([[exitStart + 1, ez], [xX - 0.9, ez], [xX, ez + 0.9], [xX, z1 - 0.4]], { a: 0.05, gauge: 1.2, w: 0.18 });
    p.grain(0.05, 1);
    // baked shade: along the hall front, round the patio, beds and hedge
    for (const s of [-1, 1]) p.spot(s * (W.maxX + 0.2), z0 + 0.3, 1.1, 0.9, INK, 0.26);
    p.spot((PATIO.x0 + PATIO.x1) / 2, (PATIO.z0 + PATIO.z1) / 2 + 0.1, 2.75, 1.55, INK, 0.34);
    for (const b of BEDS) p.spot(b.x, b.z, 1.05, 0.7, INK, 0.36);
    p.spot((HEDGE[0] + HEDGE[1]) / 2, (HEDGE[2] + HEDGE[3]) / 2, 0.62, 1.4, INK, 0.36);
  });
}
const LOUNGE_X0 = 9.9;                                                 // the zebra crossing of the lounge starts here (config.town.js LOUNGE.crossing)
const cssOf = (c, a) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
/** Line through points with rounded corners. */
function path(g, pts, r) { g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.arcTo(...pts[i], ...pts[i + 1], r); g.lineTo(...pts[pts.length - 1]); }

/** Everything standing on the lot. k casts shadows; n (front of the hall) and c (behind it) do not: two layers, so only one is drawn. */
export function buildLot({ k, n, c }) {
  const shade = ground({ h: 0.7, k: 0.26 });
  for (const s of [k, n, c]) s.shades.push(shade);
  patio(k, n); planting(k, n); crewCorner(k, c);
  k.shades.pop();
}

function patio(k, n) {
  const { x0, x1, z0, z1 } = PATIO, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  n.box(w - 0.06, 0.045, d - 0.06, 0x6e4a33, cx, 0, cz, { r: 0, open: 'y' });
  // frame, then boards of real width, two lengths per row with their joints apart
  for (const s of [-1, 1]) { n.box(w, 0.082, 0.1, TONE.woodDark, cx, 0, cz + s * (d / 2 - 0.05), { r: 0.018, open: 'y' }); n.box(0.1, 0.082, d - 0.2, TONE.woodDark, cx + s * (w / 2 - 0.05), 0, cz, { r: 0.018, open: 'y' }); }
  const rows = 7, bd = (d - 0.26) / rows;
  for (let i = 0; i < rows; i++) {
    const z = z0 + 0.13 + (i + 0.5) * bd, cut = x0 + 0.13 + (w - 0.26) * [0.36, 0.7, 0.5, 0.28, 0.62][i % 5];
    [[x0 + 0.13, cut], [cut, x1 - 0.13]].forEach(([a, b], j) => n.box(b - a - 0.03, 0.03, bd - 0.03, mix(TONE.woodLight, TONE.wood, [0.15, 0.6, 0.35, 0.8, 0.45][(i * 2 + j * 3) % 5]), (a + b) / 2, 0.045, z, { r: 0.012, open: 'y', fade: 0 }));
  }
  bench(n, x1 - 0.35, cz, { y: 0.075, ry: -Math.PI / 2 });
  k.box(0.36, 0.05, 1.5, TONE.woodDark, x1 - 0.35, 0.44, cz, { r: 0, open: 'y' }); k.box(0.05, 0.3, 1.5, TONE.woodDark, x1 - 0.13, 0.52, cz, { r: 0, open: 'y', rz: -0.25 });
  for (const [x, c, flower] of [[x0 + 0.3, TONE.teal, 0xfff6e6], [x1 - 0.3, TONE.coral, TONE.mustard]]) pot(k, n, x, z0 + 0.24, 0.62, c, flower);
}
/** Round planter with a flowering bush. */
function pot(k, n, x, z, w, c, flower) {
  planter(n, x, z, { w, h: 0.4, c, flower });
  castRound(k, x, z, w * 0.48, 0.32); castPlant(k, x, z, { s: w * 1.05, y: 0.3 });
}

function planting(k, n) {
  // low beds in a stone kerb along the pavement
  for (const b of BEDS) {
    const w = 1.5, d = 0.66;
    n.extrude(rectPts(w, d, 0.3), 0.15, [darker(0xd9d0c0, 0.15), 0xe9e1d2], b.x, 0, b.z, { flat: true, bevel: 0.025, n: 3, holes: [rectPts(w - 0.2, d - 0.2, 0.22).reverse()] });
    n.extrude(rectPts(w - 0.18, d - 0.18, 0.22), 0.1, TONE.soil, b.x, 0, b.z, { flat: true, bevel: 0, n: 2 });
    bush(n, b.x - 0.3, b.z, { s: 0.74, y: 0.06, flower: b.c }); bush(n, b.x + 0.3, b.z + 0.03, { s: 0.6, y: 0.06 });
    flowers(n, b.x + 0.04, 0.12, b.z + 0.14, 1.0, 0.16, { n: 4, colors: [b.c, 0xfff6e6] });
    castPlant(k, b.x - 0.3, b.z, { s: 0.74, y: 0.06 }); castPlant(k, b.x + 0.3, b.z, { s: 0.6, y: 0.06 });
  }
  const [a, b, c, d] = HEDGE;
  hedge(n, a, b, c, d, { h: 0.62, flower: 0xfff6e6 }); castBox(k, (a + b) / 2, (c + d) / 2, b - a, 0.56, d - c);
  // between the hall and the lounge: planter and bin
  pot(k, n, W.maxX + 1.05, W.maxZ - 2.0, 0.66, TONE.coral, TONE.mustard);
  litterBin(n, W.maxX + 1.05, W.maxZ - 1.1); castRound(k, W.maxX + 1.05, W.maxZ - 1.1, 0.24, 0.8);
}

// The crew's corner: parasol table for the break, old tyres and drums waiting for the scrap man, cones, two plants.
function crewCorner(k, n) {
  const x0 = TOWN.alleys.west.maxX, x1 = W.minX - T, z0 = TOWN.alleys.back.maxZ, z1 = -5.6, tx = (x0 + x1) / 2 + 0.1, tz = z0 + 3.4;
  parasolTable(n, tx, tz, { stools: [0.6, 2.4, 4.2] });
  k.lathe([[1.02, 0], [0.05, 0.36]], TONE.coralDeep, tx, 1.5, tz, { seg: 8, turn: 0.2 }); k.cyl(0.36, 0.36, 0.04, TONE.iron, tx, 0.57, tz, { seg: 7, r: 0 });
  for (const a of [0.6, 2.4, 4.2]) castRound(k, tx + Math.cos(a) * 0.8, tz + Math.sin(a) * 0.8, 0.14, 0.44);
  for (const [x, z, h, i] of [[x1 - 0.45, z1 - 0.6, 4, 1], [x1 - 0.45, z1 - 1.42, 3, 2], [x1 - 1.24, z1 - 0.65, 2, 3]]) { tyreStack(n, x, z, h, { seed: i }); castRound(k, x, z, 0.33, h * 0.2); }
  oilDrum(n, x1 - 0.42, z0 + 1.0, { c: TONE.teal, band: TONE.cream, seg: 11 }); oilDrum(n, x1 - 1.08, z0 + 0.9, { c: TONE.coral, seg: 11 });
  for (const [x, z] of [[x1 - 0.42, z0 + 1.0], [x1 - 1.08, z0 + 0.9]]) castRound(k, x, z, 0.29, 0.88);
  cone(k, x0 + 0.5, z1 - 0.5); cone(k, x0 + 1.02, z1 - 0.36);
  // the old sandwich board, folded and leaning on the hall wall
  n.at(x1 - 0.2, 0.02, tz + 1.6, -Math.PI / 2, () => { n.box(0.8, 0.95, 0.06, TONE.navy, 0, 0, 0, { r: 0.02 }); n.box(0.66, 0.78, 0.012, TONE.mustard, 0, 0.09, 0.034, { r: 0.006, open: 'z', fade: 0 }); wrench(n, 0.6, 0.02, TONE.navy, 0, 0.48, 0.044, { rz: 0.6 }); }, 1, -0.18);
  castBox(k, x1 - 0.14, tz + 1.6, 0.16, 0.9, 0.8);
  const t = { s: 1, seed: 77 }; tree(n, x0 + 0.9, z0 + 0.9, t); castPlant(k, x0 + 0.9, z0 + 0.9, { s: 1, kind: 'tree' });
  bush(n, x0 + 0.6, z1 - 1.5, { flower: TONE.coral }); castPlant(k, x0 + 0.6, z1 - 1.5);
}
