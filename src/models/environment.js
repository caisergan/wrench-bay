// The whole static world of Wrench Bay and its town (TOWN.md section 8), built once from the files in world/:
//   streets.js (roads, pavements, markings, the ground of every plot), terrain.js (hills, cliffs, tunnels, quay wall), harbour.js with boats.js and
//   water.js, backdrop.js (Rope Walk and the hill), street-life.js (furniture, lanes, park), fillers.js, garage.js, lots.js (empty plots).
// Everything draws into two shared layers with one material (world/town-kit.js): S casts shadows, N does not; two meshes per 30 m square.
import * as THREE from 'three';
import { buildStreets } from './world/streets.js';
import { townLayers, buildLayers, swayMat, townTime } from './world/town-kit.js';
import { outdoors } from './world/shade.js';
import { buildTerrain } from './world/terrain.js';
import { buildHarbour } from './world/harbour.js';
import { buildBackdrop } from './world/backdrop.js';
import { createFiller, FILLERS } from './world/fillers.js';
import { buildStreetLife } from './world/street-life.js';
import { buildLots, setPlotCleared, plotSolids } from './world/lots.js';
import { buildGarage } from './world/garage.js';
import { solids } from './world/keep.js';

export function buildEnvironment(scene) {
  const root = new THREE.Group(), town = townLayers(outdoors({ h: 0.6, k: 0.22 })), moving = [];
  solids.length = 0;                                   // townSolids registry, filled again with the world
  // a part that throws must never take the world down with it
  const part = (name, fn) => { try { const r = fn(); if (r?.update) moving.push(r); return r; } catch (err) { console.error(`[environment] ${name} failed`, err); return null; } };
  part('streets', () => buildStreets(town.N));
  part('terrain', () => buildTerrain(town));
  const sway = part('harbour', () => buildHarbour(town, root));
  part('street life', () => buildStreetLife(town, root));
  part('backdrop', () => buildBackdrop(town));
  part('houses', () => { for (const id of FILLERS) root.add(createFiller(id)); });
  part('garage', () => { const g = buildGarage(); root.add(g.group); return g; });
  part('lots', () => buildLots(root));
  root.userData.chunkMeshes = buildLayers(root, town) + (sway?.build(root, swayMat, { cast: false, receive: false }) ?? 0);
  scene.add(root);
  // Debug (?envdebug): scene + solids for the console (renderer / camera via scene.onBeforeRender).
  if (typeof location !== 'undefined' && /[?&]envdebug/.test(location.search)) window.__envDebug = { scene, root, townSolids };
  return { update(dt, t) { townTime.value += dt; for (const m of moving) m.update(dt, t); }, group: root };
}

/** Boxes of solid scenery inside walkable areas (bins, crates, fountain ...). Valid after buildEnvironment(); fresh objects every time. */
export function townSolids() { return solids.map((b) => ({ ...b })); }

/** Empty plots (world/lots.js): setPlotCleared(id, true) hides what stands there once the plot is bought; plotSolids(id) = its boxes while vacant. */
export { setPlotCleared, plotSolids };
