#!/usr/bin/env node
// Writes baseline.json: API, sizes and costs of the models before the remake, read from the untouched checkout.
//   node tools/asset-check/make-baseline.mjs [checkout]      (default: ../asset-baseline next to this worktree)
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadModels, BASELINE_ROOT, HERE } from './lib/load.mjs';
import { assetList } from './lib/runner.mjs';
import { apiTypes, typeOf } from './checks/api.mjs';
import { createAsset, withRandom, seeded } from '../../src/models/lab/registry.js';
import { modelStats } from '../../src/models/lab/stats.js';
import { findWheels } from './lib/wheels.mjs';
import { parts, boxOf } from './lib/mesh.mjs';

const root = resolve(process.argv[2] ?? BASELINE_ROOT), M = await loadModels(root), r3 = (x) => +x.toFixed(4);
const out = { from: 'git 407b559 (before the asset remake)', kinds: { car: {}, person: {} }, assets: {} };
Math.random = seeded(11);
for (const as of assetList(M)) {
  const make = () => withRandom(seeded(7), () => createAsset(M, as.set, as.id)), a = make(), e = {};
  e.stats = modelStats(a.group);
  if (as.kind === 'person') {
    out.kinds.person.api ??= apiTypes(a.api);
    out.kinds.person.anchor ??= a.api.carryAnchor.position.toArray();
  } else {
    a.group.updateMatrixWorld(true);
    const b = boxOf(parts(a.group));
    e.box = { min: b.min.map(r3), max: b.max.map(r3) };
    if (as.kind === 'car') { out.kinds.car.api ??= apiTypes(a.api); e.dims = a.api.dims; } else e.api = apiTypes(a.api);
    if (as.id !== 'ferry') e.wheels = findWheels(make()).map((w) => ({ front: w.front, side: w.side, centre: w.centre.map(r3), r: r3(w.r) }));
    if (as.id.startsWith('tow-')) {
      e.hitch = {};
      for (const k of [0, 0.25, 0.5, M.V.TOW_BOOM, 0.75, 1]) { a.api.setBoom(k); a.group.updateMatrixWorld(true); e.hitch[k] = a.api.hitch.getWorldPosition(new M.THREE.Vector3()).toArray().map(r3); }
    }
    if (as.id === 'ferry') { const f = a.api; e.ramp = [...f.ramp.tipLocal.toArray(), f.ramp.width, f.dock.x, f.dock.z, f.dock.yaw, f.deckY].map(r3); }
  }
  out.assets[as.id] = e;
}
// module exports, tested once per module on its first asset
const list = (m) => Object.fromEntries(Object.keys(m).map((k) => [k, typeOf(m[k])]));
out.assets.compact.exports = { C: list(M.C) };
out.assets.player.exports = { H: list(M.H) };
out.assets['tow-1'].exports = { V: list(M.V) };
writeFileSync(join(HERE, 'baseline.json'), JSON.stringify(out, null, 1).replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, n) => `[${n.replace(/\s+/g, ' ')}]`) + '\n');
console.log(`baseline.json: ${Object.keys(out.assets).length} assets from ${root}`);
