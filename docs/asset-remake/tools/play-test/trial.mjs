// Time trial measured: every vehicle under the arch and past its post, a ghost of every car. node docs/asset-remake/tools/play-test/trial.mjs
import { loadModels } from '../../../../tools/asset-check/lib/load.mjs';
import { SETS, createAsset, withRandom } from '../../../../src/models/lab/registry.js';
const M = await loadModels(), T = M.THREE, P = M.PL, A = P.ARCH; let bad = 0, n = 0, top = 0, most = 0; const say = (ok, ...a) => { if (!ok) { bad++; console.log('FAIL', ...a); } };
const arch = P.createTrialArch(1); arch.group.updateMatrixWorld(true); const p = arch.group.children[0].geometry.attributes.position; let low = 9, near = 9;                                              // the arch itself: lowest point over the lane, nearest point of the mast
for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x < A.post - 0.4) low = Math.min(low, y); if (y < 2.9) near = Math.min(near, x); }
for (const [set, S] of Object.entries(SETS)) if (['car', 'vehicle'].includes(S.kind)) for (const id of S.ids(M)) {
  if (id === 'ferry') continue; const a = withRandom(0.4, () => createAsset(M, set, id)); a.update(0.1, 0); a.group.updateMatrixWorld(true); const b = new T.Box3().setFromObject(a.group, true), half = Math.max(b.max.x, -b.min.x); n++; top = Math.max(top, b.max.y);
  say(b.max.y < low - 0.3, id, 'too high', b.max.y.toFixed(2)); say(half < near - 0.1, id, 'touches the post', half.toFixed(2));
  if (S.kind !== 'car') continue; const g = P.createGhostCar(a.api), q = g.mesh.geometry, gb = new T.Box3().setFromBufferAttribute(q.attributes.position); most = Math.max(most, q.index.count / 3);
  let nan = 0; for (const k in q.attributes) for (const v of q.attributes[k].array) if (!Number.isFinite(v)) nan++; say(!nan, id, nan, 'broken numbers in the ghost'); say(Math.abs(gb.max.z - gb.min.z - (b.max.z - b.min.z)) < 0.12 && Math.abs(gb.max.y - b.max.y) < 0.12, id, 'ghost has another size'); say(P.createGhostCar(a.api).mesh.geometry === q, id, 'ghost built twice');
  g.group.position.set(0, 0, 0); g.giveWay(a.group); say(!g.group.visible, id, 'ghost inside the car it left with'); g.group.position.z = 4; g.giveWay(a.group); say(g.group.visible, id, 'ghost 4 m ahead not seen');
}
console.log(`${n} vehicles, the highest ${top.toFixed(2)} m; free height ${low.toFixed(2)} m, the mast begins ${near.toFixed(2)} m beside the middle of the lane; ghosts up to ${most} triangles (twice drawn); ${bad} failures`); process.exit(bad ? 1 : 0);
