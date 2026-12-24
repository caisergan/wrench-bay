// Filler buildings (owner: env): the Main Street corner shop fronts and the avenue houses on TOWN.fillers, the
// paved nooks between the Main Street plots, and the residential backdrop north of the bounds (Rope Walk lane,
// houses, houses on the hill). All from config.town.js; the plots themselves stay empty.
import { PALETTE as P } from '../config.js';
import { TOWN, PROPERTIES, SERVICES } from '../config.town.js';
import {
  PI, CREAM, NAVY, CORAL, Y, mix, pick, building, WALLS, ROOFS, tree, pine, bush, hedge, FLOWERS,
  mailbox, trashCan, acUnit, meterBox,
} from './env-kit.js';
import { terrainH, CLIFF_X } from './env-terrain.js';
import { createFiller, FILLERS } from './world/fillers.js';

/** The two corner blocks on Main Street, for the row of nooks below. */
const NW = TOWN.fillers.find((f) => f.maxX < 0 && f.maxZ < -24), NE = TOWN.fillers.find((f) => f.minX > 0 && f.maxZ < -24);

/** Picket fence (low, see-through) along x or z with optional gate gaps [a, b]. */
export function picket(S, axis, c, from, to, gaps = [], col = CREAM) {
  const inGap = (t) => gaps.some(([a, b]) => t > a && t < b);
  for (let t = from; t <= to + 1e-6; t += 0.32) {
    if (inGap(t)) continue;
    if (axis === 'x') S.box(0.07, 0.62, 0.05, col, t, 0, c); else S.box(0.05, 0.62, 0.07, col, c, 0, t);
  }
  const runs = [];
  let a = from;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > a) runs.push([a, g0]); a = Math.max(a, g1); }
  if (to > a) runs.push([a, to]);
  for (const [u, v] of runs) for (const y of [0.18, 0.45]) {
    if (axis === 'x') S.box(v - u, 0.06, 0.04, col, (u + v) / 2, y, c - 0.03); else S.box(0.04, 0.06, v - u, col, c - 0.03, y, (u + v) / 2);
  }
}

/** The four filler blocks: models in world/fillers.js. */
export function buildFillers(root) { for (const id of FILLERS) root.add(createFiller(id)); }

// ------------------------------------------------------------------ north backdrop (outside the bounds)
const BRICK = [0xb8634a, 0xa95a43, 0xc0705a];
const NORTH_ROW = [ // plots + services + corner fillers along Main Street's north side, sorted west -> east
  ...Object.values(PROPERTIES).filter((p) => p.district === 'main').map((p) => p.plot),
  ...Object.values(SERVICES).map((s) => s.plot),
  ...[NW, NE].filter(Boolean),
].sort((a, b) => a.minX - b.minX);

/** Gaps between the buildings north of Main Street: paved nooks, closed at the back by the garden wall. */
export function northNooks() {
  const out = [];
  for (let i = 0; i < NORTH_ROW.length - 1; i++) {
    const a = NORTH_ROW[i].maxX, b = NORTH_ROW[i + 1].minX;
    if (b - a > 0.3) out.push({ minX: a, maxX: b, minZ: TOWN.bounds.minZ, maxZ: NORTH_ROW[i].maxZ });
  }
  return out;
}

/**
 * Rear garden wall just outside the bounds, the Rope Walk lane behind it, a row of houses facing the lane, houses and
 * trees on the hill, bushes and scree at the cliff feet. Visible over the Main Street rooftops from every camera.
 */
export function buildBackdrop(root, { S, F, G }, signs, rnd, surface) {
  const zb = TOWN.bounds.minZ;                                   // -37.6
  const xw = -(CLIFF_X - 0.6), xe = CLIFF_X - 0.6;
  // paved nooks between the Main Street plots (wrench hiding spots; dressing is envdress's)
  for (const n of northNooks()) root.add(surface('alley', n.minX, n.maxX, n.minZ, n.maxZ - 0.01, Y.lot));
  // garden wall: brick with a stone cap, 1.3 m, in 2.4 m panels with piers
  const wz0 = zb - 0.32, wz1 = zb - 0.06;
  let i = 0;
  for (let x = xw; x < xe - 0.01; x += 2.4, i++) {
    const e = Math.min(x + 2.4, xe);
    S.box(e - x, 1.25, wz1 - wz0, BRICK[i % 3], (x + e) / 2, -0.04, (wz0 + wz1) / 2);
    S.box(e - x + 0.02, 0.08, wz1 - wz0 + 0.08, 0xd8d2c4, (x + e) / 2, 1.21, (wz0 + wz1) / 2);
    S.box(0.36, 1.42, 0.4, mix(BRICK[i % 3], 0x000000, 0.12), x, -0.04, (wz0 + wz1) / 2);
  }
  // Rope Walk: a narrow residential lane behind the wall
  const lz0 = zb - 3.0, lz1 = wz0;
  root.add(surface('asphalt', xw - 0.5, xe + 0.5, lz0, lz1, Y.road));
  F.box(xe - xw, 0.008, 0.08, 0xe9e3d8, 0, Y.mark, lz0 + 0.1);
  // row of houses on the north side of the lane, front gardens behind picket fences / hedges
  const hz1 = lz0 - 1.6;                                         // facades
  let x = xw + 0.4;
  let k = 0;
  while (x < xe - 4) {
    const w = Math.min(5.6 + rnd() * 3.2, xe - x - 0.2), d = 6.2 + rnd() * 1.6, h = 4.4 + rnd() * 2.6;
    if (w < 4) break;
    const cx = x + w / 2, cz = hz1 - d / 2;
    building(S, G, signs, cx, cz, 0, w, d, h, {
      rnd, roofType: pick(rnd, ['gable', 'gable', 'gableFront', 'flat']), wall: WALLS[(k * 7 + 3) % WALLS.length],
      roof: ROOFS[(k * 5 + 1) % ROOFS.length], balcony: h > 5.6 && rnd() > 0.5,
    });
    // front garden: path to the door, fence or hedge, a bush or a little tree
    if (k % 3 === 2) hedge(S, x + 0.1, x + w - 0.1, lz0 - 0.35, lz0 - 0.05, 0.6);
    else picket(S, 'x', lz0 - 0.2, x + 0.1, x + w - 0.1, [[cx - 0.6, cx + 0.6]], k % 2 ? CREAM : 0xd9e4c4);
    F.box(1.0, 0.012, lz0 - hz1, 0xd2c3a6, cx, Y.lot, (lz0 + hz1) / 2);
    if (rnd() > 0.45) bush(S, x + 0.8, lz0 - 0.9, 0.8, rnd, pick(rnd, FLOWERS));
    if (rnd() > 0.6) mailbox(S, cx + 0.95, lz0 - 0.45, 0);
    if (rnd() > 0.5) trashCan(S, x + w - 0.5, lz0 - 0.55, pick(rnd, [0x3d7a5e, 0x2f6fb5]));
    // side gap: a tree or a tall bush between neighbours
    const gap = 0.8 + rnd() * 1.4;
    if (gap > 1.2) tree(S, x + w + gap / 2, cz + 1.0, 0.8 + rnd() * 0.3, rnd);
    x += w + gap; k++;
  }
  // houses and trees on the hill (heights from the terrain; base at the lowest corner so nothing floats)
  const hill = [];
  for (let n = 0; n < 16; n++) {
    const hx = -60 + n * 8 + (rnd() - 0.5) * 3, hzz = -54 - rnd() * 7;
    const w = 5 + rnd() * 2.5, d = 5 + rnd() * 1.5, h = 4 + rnd() * 2;
    const ys = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([a, b]) => terrainH(hx + a, hzz + b));
    const y0 = Math.min(...ys);
    if (!Number.isFinite(y0)) continue;
    hill.push({ x: hx, z: hzz, r: Math.max(w, d) / 2 + 0.8 });
    // plinth down into the slope + house
    S.box(w + 0.2, Math.max(...ys) - y0 + 0.6, d + 0.2, 0x8f8a80, hx, y0 - 0.5, hzz);
    building(S, G, signs, hx, hzz, 0, w, d, h, { rnd, y: Math.max(...ys) + 0.1, roofType: pick(rnd, ['gable', 'gableFront']), sideWindows: false });
  }
  const clear = (x, z) => !hill.some((hh) => Math.hypot(x - hh.x, z - hh.z) < hh.r);
  // trees: north slope (z -50 .. -68) and the cliff tops (|x| 64.5 .. 74)
  const plant = (x, z) => {
    const y = terrainH(x, z);
    if (!Number.isFinite(y) || y < 0.5 || !clear(x, z)) return;
    const r = rnd();
    if (r < 0.45) pine(S, x, z, 0.9 + rnd() * 0.6, rnd, y - 0.1);
    else if (r < 0.85) tree(S, x, z, 0.9 + rnd() * 0.5, rnd, P.woodDark, y - 0.1);
    else bush(S, x, z, 1.1, rnd, null, y - 0.05);
  };
  // (only where a game camera inside TOWN.camClamp can see: north to z ~ -64, cliff tops to |x| ~ 71)
  for (let z = -51; z > -65; z -= 2.6) for (let x = -72; x < 72; x += 2.8) if (rnd() > 0.35) plant(x + (rnd() - 0.5) * 2, z + (rnd() - 0.5) * 2);
  for (const s of [-1, 1]) for (let z = -50; z < 34; z += 2.4) for (let d = 65.5; d < 71; d += 2.7) if (rnd() > 0.3) plant(s * (d + rnd()), z + (rnd() - 0.5) * 1.6);
  // cliff feet: scree, rocks and bushes on the strip between the bounds and the rock face (dry land only)
  for (const s of [-1, 1]) for (let z = -48; z < TOWN.water[0].minZ - 0.5; z += 1.3) {
    if (Math.abs(z - TOWN.roads.harbor.z) < 3.5 || Math.abs(z - TOWN.roads.main.z) < 3.5) continue;   // roads + sidewalks
    const x0 = s * (TOWN.bounds.maxX + 0.2), x1 = s * (CLIFF_X - 0.7);
    const xx = x0 + (x1 - x0) * (0.35 + rnd() * 0.6);
    const r = rnd();
    if (r < 0.5) bush(S, xx, z, 0.8 + rnd() * 0.5, rnd, rnd() > 0.7 ? pick(rnd, FLOWERS) : null);
    else if (r < 0.75) S.box(0.5 + rnd() * 0.5, 0.3 + rnd() * 0.3, 0.5 + rnd() * 0.4, pick(rnd, [0xa9a49a, 0x9a978f, 0xb6b0a3]), xx, -0.05, z, 0, rnd(), 0);
  }
}
