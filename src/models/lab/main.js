// The buildings of Main Street (buildings-main.js) for the lab and the checks, in the middle of the picture. Only the remade ones are listed.
import { SERVICES } from '../../config.js';
/** name -> [how to build it, triangles / draw calls / shadow triangles of the old one, its plot]. I = the exports of buildings-main.js. */
export const MAIN = {
  depot: [(I) => I.createDepot(), 2980, 6, 2220, SERVICES.depot.plot],
  academy: [(I) => I.createAcademy(), 2250, 7, 1584, SERVICES.academy.plot],
};
export const mainBudget = (id) => { const [, tris, calls, shadow] = MAIN[id]; return { tris: Math.round(tris * 1.5), calls, shadow }; };
export function makeMain(M, id) {
  const [f, , , , p] = MAIN[id], r = f(M.BM), o = r.group ?? r, group = new M.THREE.Group();
  o.position.set(-(p.minX + p.maxX) / 2, 0, -(p.minZ + p.maxZ) / 2); group.add(o);
  return { group, update: r.update ?? o.update };
}
