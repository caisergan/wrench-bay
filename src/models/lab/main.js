// The buildings of Main Street (buildings-main.js) for the lab and the checks, in the middle of the picture. Only the remade ones are listed.
import { SERVICES, PROPERTIES, TOWN } from '../../config.js';
import { createFiller, FILLERS } from '../world/fillers.js';
const OLD = {
  diner: [[1232, 6, 820], [2080, 6, 1668], [2636, 11, 1908], [2828, 11, 2052], [3776, 11, 3000]],
  gas: [[1186, 8, 856], [1354, 8, 988], [1782, 8, 1368], [2046, 8, 1596], [2290, 8, 1792]],
  quickfit: [[1786, 9, 1364], [2058, 13, 1612], [3094, 13, 2648], [3288, 15, 2732], [3536, 15, 2932]],
};
/** name -> [how to build it, triangles / draw calls / shadow triangles of the old one, its plot]. I = the exports of buildings-main.js. */
export const MAIN = {
  depot: [(I) => I.createDepot(), 2980, 6, 2220, SERVICES.depot.plot],
  academy: [(I) => I.createAcademy(), 2250, 7, 1584, SERVICES.academy.plot],
  junkyard: [(I) => I.createJunkyard(), 7278, 22, 6832, PROPERTIES.junkyard.plot],
  showroom: [(I) => I.createShowroom(), 6628, 30, 2580, PROPERTIES.showroom.plot],
  ...Object.fromEntries([1, 2, 3, 4, 5].flatMap((n) => [
    [`diner-${n}`, [(I) => I.createDiner(n), ...OLD.diner[n - 1], PROPERTIES.diner.plot]],
    [`gas-${n}`, [(I) => I.createGasStation(n), ...OLD.gas[n - 1], PROPERTIES.gas.plot]],
    [`quickfit-${n}`, [(I) => I.createQuickFit(n), ...OLD.quickfit[n - 1], PROPERTIES.quickfit.plot]],
  ])),
  ...Object.fromEntries(FILLERS.map((id) => [`filler-${id}`, [() => createFiller(id), 3319, 2, 3319, TOWN.fillers.find((f) => (id.length === 2 ? f.maxZ < -24 : f.minZ > -20) && (/w/.test(id) ? f.maxX < 0 : f.minX > 0))]])),      // old numbers: a quarter of all four together (13,276, shadow 12,136)
  ferry: [(I) => I.createFerryTerminal(), 1046, 10, 968, PROPERTIES.ferry.plot],
};
// The diner has more than the old one had: tables to serve at and an open terrace (G4). Its view with all guests still draws 112 calls, the old one without any 294 (reports/perf.md).
export const mainBudget = (id) => { const [, tris, calls, shadow] = MAIN[id], d = id.startsWith('diner'); return { tris: Math.round(tris * (d ? 1.9 : 1.5)), calls: calls + (d ? 4 : 0), shadow: Math.round(shadow * (d ? 1.7 : 1)) }; };
export function makeMain(M, id) {
  const [f, , , , p] = MAIN[id], r = f(M.BM), o = r.group ?? r, group = new M.THREE.Group();
  o.position.set(-(p.minX + p.maxX) / 2, 0, -(p.minZ + p.maxZ) / 2); group.add(o);
  return { group, update: r.update ?? o.update };
}
