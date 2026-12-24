// The whole static world of Wrench Bay + Harbor Town (TOWN.md section 8).
// This file: the forecourt and patio of the garage lot (from LAYOUT; the hall itself is world/garage.js), the water, and
// the assembly of every env-* module into per-area merged chunk meshes. Streets: env-streets.js. Terrain, quay, tunnels, backdrop:
// env-terrain.js. Filler buildings: env-town.js. Harbor dressing + street life: env-harbor.js / env-life.js (envdress).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE as P, LAYOUT as L } from '../config.js';
import { TOWN } from '../config.town.js';
import { litMat, glowMat, mulberry32 } from './voxel.js';
import {
  PI, CREAM, PAINTW as PAINT, CORAL, FONT, css, mixHex, canvasTex, waterTex, plane, flat, arrow,
  tree, bush, tireStack, drum, layers, SignAtlas, solids, surface, flushSurfaces,
} from './env-kit.js';
import { buildStreets, streetGeo } from './env-streets.js';
import * as Terrain from './env-terrain.js';
import * as Town from './env-town.js';
// Namespace imports: a missing export (envdress mid-edit) must not break the module graph.
import * as Harbor from './env-harbor.js';
import * as Life from './env-life.js';
import { buildPlots, setPlotCleared, plotSolids } from './env-plots.js';
import { buildGarage } from './world/garage.js';

// ------------------------------------------------------------------ textures
function forecourtTex(repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    const rnd = mulberry32(5), n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = '#' + mixHex(P.forecourt, P.forecourtB, rnd() * 0.8).getHexString();
      g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 30; k++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(120,100,70,0.07)';
        g.fillRect(i * s + rnd() * s, j * s + rnd() * s, 2 + rnd() * 5, 2 + rnd() * 5);
      }
      g.fillStyle = 'rgba(110,90,60,0.28)'; g.fillRect(i * s, j * s, s, 3); g.fillRect(i * s, j * s, 3, s);
    }
  }, repeat);
}

function deckTex(repeat) {
  return canvasTex(256, 256, (g, w, h) => {
    const rnd = mulberry32(9), n = 8, s = h / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = '#' + mixHex(P.wood, 0xc58b5c, rnd()).getHexString();
      g.fillRect(0, i * s, w, s);
      g.fillStyle = 'rgba(80,45,20,0.45)'; g.fillRect(0, i * s + s - 2, w, 2);
      g.fillStyle = 'rgba(255,230,190,0.25)'; g.fillRect(0, i * s, w, 2);
      const j = rnd() * w; g.fillStyle = 'rgba(80,45,20,0.4)'; g.fillRect(j, i * s, 2, s);
      for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(90,55,30,0.12)'; g.fillRect(rnd() * w, i * s + 3 + rnd() * (s - 6), 20 + rnd() * 50, 1.5); }
    }
  }, repeat);
}

function pickupTex() {
  return canvasTex(512, 128, (g, w, h) => {
    g.font = `700 86px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(80,60,30,0.25)'; g.fillText('PICK-UP', w / 2 + 3, h / 2 + 6);
    g.fillStyle = css(P.accent); g.fillText('PICK-UP', w / 2, h / 2 + 2);
  });
}

export function buildEnvironment(scene) {
  const root = new THREE.Group();
  const rnd = mulberry32(2024);
  const W = L.walls, F = L.forecourt;
  const T = W.thickness;

  // Every area builds into the same three chunked layers (per ~30 m chunk one mesh each, so the frustum culls):
  // S solid lit (casts shadows), F flat ground paint (receives only), G glowing / unlit bits.
  const { S, F: FL, G } = layers();
  const solid = S, paint = FL, glow = G;
  const signs = new SignAtlas();
  solids.length = 0;                                   // townSolids registry (rebuilt with the world)
  const anim = { water: null };

  // ---------------- town ground, roads, sidewalks, markings, lots (env-streets.js)
  const geo = buildStreets(root, { S, F: FL }, signs, rnd);
  // ---------------- terrain, cliffs, tunnels, quay edge (env-terrain.js)
  const terrainInfo = Terrain.buildTerrain(root);
  Terrain.buildCliffs(S, FL, G, mulberry32(31));
  Terrain.buildQuay(root, S, FL, mulberry32(32), surface);
  // ---------------- filler buildings + backdrop (env-town.js)
  Town.buildFillers(root, { S, F: FL, G }, signs, mulberry32(41));
  Town.buildBackdrop(root, { S, F: FL, G }, signs, mulberry32(42), surface);

  // ---------------- legacy lot floors (textured planes)
  const fW = F.maxX - F.minX, fD = F.maxZ - F.minZ;
  root.add(plane(fW, fD, (F.minX + F.maxX) / 2, 0, (F.minZ + F.maxZ) / 2,
    new THREE.MeshLambertMaterial({ map: forecourtTex([fW / 9.2, fD / 9.2]) })));

  // driveways: entry (down the left) and exit (down the right), derived from the car polylines.
  // They stop at the sidewalk: env-streets paints the flush driveway cut through it.
  const laneHalf = 1.2;
  const dw = 1.0;                                    // half width of a driveway
  const eX = L.carEntry[1].x, xX = L.carExit[0].x;
  const swZ0 = F.maxZ;

  // driveway slabs (flat, at paint level)
  const dwTone = 0x6c7080;
  flat(paint, eX - dw, eX + dw, L.queueLaneZ + laneHalf + 0.05, swZ0, 0.0, 0.02, dwTone);
  flat(paint, xX - dw, xX + dw, L.exitLaneZ + 0.9, swZ0, 0.0, 0.02, dwTone);
  flat(paint, F.maxX - 0.01, xX + dw, L.exitLaneZ - 0.9, L.exitLaneZ + 0.9, 0.0, 0.02, dwTone);
  // driveway edge lines
  for (const sx of [-1, 1]) {
    flat(paint, eX + sx * dw - 0.04, eX + sx * dw + 0.04, L.queueLaneZ + laneHalf + 0.05, swZ0, 0.02, 0.012, PAINT);
    flat(paint, xX + sx * dw - 0.04, xX + sx * dw + 0.04, L.exitLaneZ + 0.9, swZ0, 0.02, 0.012, PAINT);
  }
  arrow(paint, eX, 10.4, '-z', 1.3, PAINT, 0.3, 0.8);
  arrow(paint, xX, 7.4, '+z', 1.3, PAINT, 0.3, 0.8);


  // ---------------- forecourt markings
  const qz = L.queueLaneZ;
  const laneTone = 0xc7baa0;
  const slots = L.queueSlots;
  const slotGap = Math.abs(slots[0].x - slots[1].x);
  const laneX0 = eX - dw, laneX1 = slots[0].x + slotGap / 2 + 0.2;
  flat(paint, laneX0, laneX1, qz - laneHalf - 0.05, qz + laneHalf + 0.05, 0.0, 0.02, laneTone);
  // slot lines
  const edges = slots.map((s) => s.x - slotGap / 2).concat([slots[0].x + slotGap / 2]);
  const lastEdge = Math.min(...edges);
  for (const ex of edges) flat(paint, ex - 0.05, ex + 0.05, qz - laneHalf, qz + laneHalf, 0.02, 0.012, PAINT);
  flat(paint, lastEdge, slots[0].x + slotGap / 2, qz - laneHalf - 0.05, qz - laneHalf + 0.05, 0.02, 0.012, PAINT);
  flat(paint, lastEdge, slots[0].x + slotGap / 2, qz + laneHalf - 0.05, qz + laneHalf + 0.05, 0.02, 0.012, PAINT);
  // slot numbers as small chevrons (front of the car, +x)
  slots.forEach((s, i) => {
    for (let k = 0; k <= 0; k++) arrow(paint, s.x + 1.18, qz, '+x', 0.4, P.bayLine, 0.1, 0.34);
  });
  arrow(paint, eX + 1.8, qz, '+x', 1.2, PAINT, 0.28, 0.7);
  arrow(paint, eX + 4.0, qz, '+x', 1.2, PAINT, 0.28, 0.7);

  // exit lane
  const ez = L.exitLaneZ;
  const exitX0 = Math.min(...L.lifts.map((l) => l.x)) - 1.2;
  flat(paint, exitX0, F.maxX, ez - 0.9, ez + 0.9, 0.0, 0.02, laneTone);
  for (let x = exitX0 + 1.6; x < xX - 1.2; x += 3.1) {
    if (Math.abs(x - L.pickupStop.x) < 2.3) continue;
    arrow(paint, x, ez, '+x', 1.2, PAINT, 0.3, 0.76);
  }
  // pick-up bay
  {
    const px = L.pickupStop.x, pz = L.pickupStop.z, hl = 1.7, hw = 1.0, t = 0.09, cl = 0.55;
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = px + cx * hl, z = pz + cz * hw;
      flat(paint, Math.min(x, x - cx * cl), Math.max(x, x - cx * cl), z - t / 2, z + t / 2, 0.02, 0.012, P.bayLine);
      flat(paint, x - t / 2, x + t / 2, Math.min(z, z - cz * 0.4), Math.max(z, z - cz * 0.4), 0.02, 0.012, P.bayLine);
    }
    // owner standing ring at the curb
    const c = L.ownerCurb, r = 0.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      paint.box(0.2, 0.012, 0.07, P.bayLine, c.x + Math.cos(a) * r, 0.02, c.z + Math.sin(a) * r, 0, -a);
    }
  }
  const pk = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.75), new THREE.MeshBasicMaterial({ map: pickupTex(), transparent: true, depthWrite: false }));
  pk.rotation.x = -PI / 2; pk.position.set(L.pickupStop.x, 0.03, L.pickupStop.z - 1.45); root.add(pk);

  // ---------------- the hall (world/garage-hall.js, world/garage-floor.js): walls, sign, dressing, painted floor
  const garage = buildGarage();
  root.add(garage.group);

  // ---------------- lounge patio
  {
    const lg = L.lounge;
    const x0 = lg.minX - 0.4, x1 = lg.maxX + 0.6, z0 = lg.minZ - 0.1, z1 = lg.maxZ + 0.2;
    solid.box(x1 - x0, 0.07, z1 - z0, P.woodDark, (x0 + x1) / 2, 0, (z0 + z1) / 2);
    const deck = plane(x1 - x0 - 0.1, z1 - z0 - 0.1, (x0 + x1) / 2, 0.075, (z0 + z1) / 2,
      new THREE.MeshLambertMaterial({ map: deckTex([(x1 - x0) / 1.8, (z1 - z0) / 1.8]) }));
    root.add(deck);
    // bench along the east edge, back rest outwards
    solid.push(x1 - 0.35, 0.07, (z0 + z1) / 2, -PI / 2);
    solid.box(1.6, 0.07, 0.42, P.wood, 0, 0.38, 0);
    solid.box(1.6, 0.4, 0.06, P.woodDark, 0, 0.45, -0.22);
    for (const s of [-0.65, 0.65]) solid.box(0.07, 0.38, 0.36, P.steelDark, s, 0, 0);
    solid.pop();
    // planters at the patio corners
    const planter = (x, z, c, flower) => {
      solid.box(0.55, 0.38, 0.55, c, x, 0, z);
      bush(solid, x, z, 0.8, rnd, flower, 0.0);
    };
    planter(x0 + 0.25, z0 + 0.2, P.teal, 0xfff6e6);
    planter(x1 - 0.25, z0 + 0.2, CORAL, P.accent);
    // Relocated (TOWN.md 8): the pillar planters stood on the tow apron (west) and the lounge crossing (east).
    // East: tucked between the hall and the lounge annex, north of the owners' walkway; the bin beside it.
    planter(W.maxX + 1.05, W.maxZ - 2.0, CORAL, P.accent);
    solid.cyl(0.25, 0.22, 0.6, P.teal, W.maxX + 1.05, 0, W.maxZ - 1.1, 8);
    solid.cyl(0.27, 0.27, 0.06, P.steelDark, W.maxX + 1.05, 0.6, W.maxZ - 1.1, 8);
  }

  // forecourt hedge + bushes (low, off the lanes). The west hedge, cones, sandwich board and tire display stood
  // on the tow apron: they moved to the crew corner behind the tow shed (below).
  {
    const hedge = (x0, x1, z0, z1) => { solid.box(x1 - x0, 0.5, z1 - z0, 0x3f9d6a, (x0 + x1) / 2, 0, (z0 + z1) / 2); solid.box(x1 - x0 - 0.1, 0.12, z1 - z0 - 0.1, 0x56b97a, (x0 + x1) / 2, 0.5, (z0 + z1) / 2); };
    hedge(F.maxX - 0.7, F.maxX - 0.25, 8.2, 10.3);
    for (const x of [-3.2, 2.0, 5.2, 9.8]) bush(solid, x, F.maxZ - 0.35, 1.0, rnd, [CORAL, P.accent, 0xfff6e6][(rnd() * 3) | 0]);
  }

  // ---------------- crew corner behind the tow shed (west of the hall, between the tow plot and the back lane):
  // a parasol table where the crew takes a break, old tyres and drums waiting for the scrap man, two trees.
  {
    const x0 = TOWN.alleys.west.maxX, x1 = W.minX - T;                // -13.5 .. -9.8
    const z0 = TOWN.alleys.back.maxZ, z1 = -5.6;                       // back lane .. tow plot
    const tx = (x0 + x1) / 2 + 0.1, tz = z0 + 3.4;
    solid.cyl(0.04, 0.04, 1.75, P.steel, tx, 0, tz, 6);
    solid.cyl(0.35, 0.3, 0.05, P.cream, tx, 0.62, tz, 10);
    solid.cyl(0.06, 0.1, 0.62, P.steelDark, tx, 0, tz, 6);
    solid.cyl(0.04, 1.05, 0.36, CORAL, tx, 1.55, tz, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      solid.box(0.42, 0.09, 0.2, i % 2 ? CREAM : CORAL, tx + Math.cos(a) * 0.92, 1.49, tz + Math.sin(a) * 0.92, 0, -a);
    }
    [0.6, 2.4, 4.2].forEach((a, i) => solid.cyl(0.19, 0.16, 0.45, [P.teal, P.accent, CORAL][i], tx + Math.cos(a) * 0.8, 0, tz + Math.sin(a) * 0.8, 8));
    // tyre stacks + drums against the hall wall, cones parked on top of a stack
    tireStack(solid, x1 - 0.45, z1 - 0.6, 4, rnd);
    tireStack(solid, x1 - 0.45, z1 - 1.4, 3, rnd);
    tireStack(solid, x1 - 1.2, z1 - 0.65, 2, rnd);
    drum(solid, x1 - 0.4, z0 + 1.0, P.teal); drum(solid, x1 - 1.05, z0 + 0.9, CORAL);
    for (const [x, z] of [[x0 + 0.5, z1 - 0.5], [x0 + 0.95, z1 - 0.35]]) {
      solid.box(0.4, 0.04, 0.4, P.rubber, x, 0, z);
      solid.cyl(0.04, 0.16, 0.5, 0xf2813a, x, 0.04, z, 8);
      solid.cyl(0.1, 0.12, 0.08, PAINT, x, 0.22, z, 8);
    }
    // the old sandwich board, folded and leaning on the wall
    solid.box(0.8, 0.9, 0.05, P.accent, x1 - 0.1, 0, tz + 1.6, 0.18, -PI / 2, 0);
    tree(solid, x0 + 0.9, z0 + 0.9, 1.05, rnd);
    bush(solid, x0 + 0.6, z1 - 1.5, 1.0, rnd, CORAL);
  }

  // ---------------- water (the quay wall, plaza and headlands are env-terrain.js)
  {
    const wTex = waterTex();
    const qz = geo.quayZ;
    const water = plane(300, 170, 0, -0.4, qz + 85 - 0.4, new THREE.MeshLambertMaterial({ map: wTex }));
    wTex.repeat.set(300 / 17, 170 / 17);
    root.add(water);
    anim.water = wTex;
  }

  // ---------------- harbor front + street life (envdress: env-harbor.js / env-life.js). Each runs in its own
  // try/catch: a bug in either file must never take the world down. Each gets its own seeded random, so a change
  // in one module never reshuffles the others.
  const dressed = [];
  const env = { root, S, F: FL, G, signs, rnd: mulberry32(7001), geo: streetGeo() };
  for (const [name, mod, seed] of [['buildHarbor', Harbor, 7001], ['buildStreetLife', Life, 7002]]) {
    try {
      const fn = mod[name];
      if (typeof fn !== 'function') { console.warn(`[environment] ${name} not exported yet`); continue; }
      const r = fn({ ...env, rnd: mulberry32(seed) });
      if (r) dressed.push(r);
    } catch (err) {
      console.error(`[environment] ${name} failed`, err);
    }
  }

  // ---------------- vacant-plot dressing (env-plots.js): one hideable group per plot, shown until the plot is bought
  try { buildPlots(root); } catch (err) { console.error('[environment] buildPlots failed', err); }

  // ---------------- assemble merged chunk meshes (only after every module has pushed its geometry)
  const nGround = flushSurfaces(root);                 // textured ground: one mesh per kind per 30 m chunk
  const n = solid.build(root, litMat, { cast: true, receive: true })
    + paint.build(root, litMat, { cast: false, receive: true })
    + glow.build(root, glowMat, { cast: false, receive: false });
  signs.build(root, mergeGeometries);
  root.userData.chunkMeshes = n;
  root.userData.groundMeshes = nGround;
  root.userData.terrain = terrainInfo;

  scene.add(root);
  // Debug (?envdebug): scene + solids for the console (renderer / camera via scene.onBeforeRender).
  if (typeof location !== 'undefined' && /[?&]envdebug/.test(location.search)) window.__envDebug = { scene, root, townSolids };

  function update(dt, t) {
    if (anim.water) { anim.water.offset.x += dt * 0.004; anim.water.offset.y += dt * 0.002; }
    garage.update(dt, t);
    for (let i = 0; i < dressed.length; i++) dressed[i].update?.(dt, t);
  }
  return { update, group: root };
}

/** Boxes of solid scenery inside walkable areas (dumpsters, kiosks, big planters, fountain...). Valid after
 *  buildEnvironment(); a fresh array of fresh objects, so callers may keep or mutate it. */
export function townSolids() {
  return solids.map((b) => ({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ }));
}

/** Vacant-plot dressing (env-plots.js): hide it (cleared = true) once a plot is bought / built; show it again for an
 *  unowned plot (after a shop:changed rebuild). plotSolids(id): the dressing's walk-blocking boxes while vacant. */
export { setPlotCleared, plotSolids };
