// setWheel on every car: hub seen, nothing of the wheel left, back as before; loose copies within their budget. node docs/asset-remake/tools/play-test/wheels.mjs
import { loadModels } from '../../../../tools/asset-check/lib/load.mjs';
import { SETS, createAsset, withRandom } from '../../../../src/models/lab/registry.js';
const M = await loadModels(), V = M.THREE.Vector3; let bad = 0, n = 0, most = 0, hub = 0;
const seen = (c) => { const o = []; c.group.traverseVisible((m) => { if (m.isMesh) o.push(m.uuid); }); return o; }, tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
for (const set of ['cars', 'town', 'vip', 'classics', 'service']) for (const id of SETS[set].ids(M)) for (const story of ['none', 'flat', 'worn', 'spare']) {
  const c = withRandom(0.4, () => createAsset(M, set, id)).api, why = []; if (!c.setWheel) { console.log(id, 'has no setWheel'); bad++; continue; }
  if (story !== 'none') { c.setProblems(['tire', 'tire']); c.setTyreStory(story); }
  const run = () => { for (let i = 0; i < 90; i++) c.update(1 / 60, 0); }; run();
  const before = seen(c).length, y0 = c.wheelSpot(2, new V()).y;
  for (let i = 0; i < 4; i++) {
    const d = c.wheelSpot(i, new V()), L = c.wheelLook(i); if (!Number.isFinite(d.x) || Math.abs(d.x) < 0.4) why.push('spot of wheel ' + i);
    c.setWheel(i, false); run(); const w = []; c.group.children[0].children[1 + i].traverseVisible((m) => { if (m.isMesh) w.push(m); });
    if (w.length !== 1 || tris(w[0].geometry) > 260) why.push(`wheel ${i} off shows ${w.length} meshes, ${w.map((m) => tris(m.geometry))}`); else hub = Math.max(hub, tris(w[0].geometry));
    const lw = M.PL.createLooseWheel(c, i, { worn: story === 'worn' }); if (!L.worn && story !== 'worn') most = Math.max(most, tris(lw.mesh.geometry));
    c.setWheel(i, true); run();
  }
  if (seen(c).length !== before) why.push(`meshes ${before} -> ${seen(c).length}`); if (Math.abs(c.wheelSpot(2, new V()).y - y0) > 1e-3) why.push('height changed');
  n++; if (why.length) { bad++; console.log(id, story, why.join('; ')); }
}
console.log(`${n} cars and tyre stories, ${bad} with trouble; hub up to ${hub} triangles, loose wheel up to ${most}`); process.exit(bad ? 1 : 0);
