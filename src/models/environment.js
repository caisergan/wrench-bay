// The whole static world of Wrench Bay + Harbor Town (TOWN.md section 8).
// This file: the water, and the assembly of every env-* module into per-area merged chunk meshes. The garage lot (hall, floors,
// lanes, patio, planting) is world/garage.js. Streets: env-streets.js. Terrain, quay, tunnels, backdrop:
// env-terrain.js. Filler buildings: env-town.js. Harbor dressing + street life: env-harbor.js / env-life.js (envdress).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMat, glowMat, mulberry32 } from './voxel.js';
import { waterTex, plane, layers, SignAtlas, solids, surface, flushSurfaces, greens } from './env-kit.js';
import { buildStreets, streetGeo } from './world/streets.js';
import { townLayers, buildLayers } from './world/town-kit.js';
import { outdoors } from './world/shade.js';
import * as Terrain from './env-terrain.js';
import * as Town from './env-town.js';
// Namespace imports: a missing export (envdress mid-edit) must not break the module graph.
import * as Harbor from './env-harbor.js';
import { buildStreetLife } from './world/street-life.js';
import { buildPlots, setPlotCleared, plotSolids } from './env-plots.js';
import { buildGarage } from './world/garage.js';

export function buildEnvironment(scene) {
  const root = new THREE.Group();
  const rnd = mulberry32(2024);

  // Every area builds into the same three chunked layers (per ~30 m chunk one mesh each, so the frustum culls):
  // S solid lit (casts shadows), F flat ground paint (receives only), G glowing / unlit bits.
  const { S, F: FL, G } = layers();
  const solid = S, paint = FL, glow = G;
  const signs = new SignAtlas();
  solids.length = 0;                                   // townSolids registry (rebuilt with the world)
  const anim = { water: null };

  // ---------------- town ground, roads, sidewalks, markings, lots (env-streets.js)
  const town = townLayers(outdoors({ h: 0.6, k: 0.22 })), geo = streetGeo();
  greens.S = town.S; greens.N = town.N;
  buildStreets(town.N);
  // ---------------- terrain, cliffs, tunnels, quay edge (env-terrain.js)
  const terrainInfo = Terrain.buildTerrain(root);
  Terrain.buildCliffs(S, FL, G, mulberry32(31));
  Terrain.buildQuay(root, S, FL, mulberry32(32), surface);
  // ---------------- filler buildings + backdrop (env-town.js)
  Town.buildFillers(root, { S, F: FL, G }, signs, mulberry32(41));
  Town.buildBackdrop(root, { S, F: FL, G }, signs, mulberry32(42), surface);

  // ---------------- the garage lot (world/garage.js): hall, painted floors, lanes, patio, planting, crew corner
  const garage = buildGarage();
  root.add(garage.group);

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
  for (const [name, mod, seed] of [['buildHarbor', Harbor, 7001], ['buildStreetLife', { buildStreetLife: () => buildStreetLife(town, root) }, 7002]]) {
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
  const nTown = buildLayers(root, town);
  root.userData.chunkMeshes = n + nTown;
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
