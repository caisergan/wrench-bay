// Where the tank flap of every car is (play/flap.js), and whether a nozzle in it, and somebody holding it, make sense. node docs/asset-remake/tools/play-test/flaps.mjs
import { loadModels } from '../../../../tools/asset-check/lib/load.mjs';
import { SETS, createAsset, withRandom } from '../../../../src/models/lab/registry.js';
const M = await loadModels(), V = M.THREE.Vector3; let bad = 0;
console.log('type           x       y      z     to rear axle   normal      flat (mm)  hand y');
for (const set of ['cars', 'town', 'vip', 'classics', 'service']) for (const id of SETS[set].ids(M)) {
  const c = withRandom(0.4, () => createAsset(M, set, id)).api; c.update(0.1, 0);
  const q = M.PL.flapPlace(c), R = M.PL.createFlap(c, 'R'), L = M.PL.createFlap(c, 'L'), a = R.spot(new V()), b = L.spot(new V());
  // the tip of the spout has to be inside the skin, the guard outside it
  const N = M.PL.createNozzle(); R.seat.add(N); c.group.updateMatrixWorld(true); const tip = N.localToWorld(new V(...M.PL.SPOUT.tip)), end = N.localToWorld(new V(0, -0.16, 0.078));
  const into = q.tail ? (tip.z < q.z + 0.04 && 'spout too short') || (end.z > q.z && 'nozzle in the car') : (tip.x < q.x + 0.04 && 'spout too short') || (end.x > q.x && 'nozzle in the car');
  const why = [q.guess && 'no place found', q.flat > 0.036 && 'curved', q.off > 1.2 && 'other colour under it', into, R.height > 0.95 && 'high', !q.tail && Math.abs(a.x + b.x) > 1e-3 && 'sides differ'].filter(Boolean); if (why.length) bad++;
  console.log(`${id.padEnd(14)}${q.x.toFixed(3)}  ${q.y.toFixed(2)}  ${q.z.toFixed(2)}   ${(q.z - c.dims.axR).toFixed(2).padStart(5)}      ${q.n.map((v) => v.toFixed(2)).join(' ')}   ${((q.flat ?? 0) * 1000).toFixed(0).padStart(3)}      ${R.height.toFixed(2)}  stand ${(-a.x).toFixed(2)}, ${a.z.toFixed(2)}  ${q.tail ? 'at the tail  ' : ''}${why.join(', ')}`);
}
console.log(bad ? `${bad} to look at` : 'all fine'); process.exit(bad ? 1 : 0);
