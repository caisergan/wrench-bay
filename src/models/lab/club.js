// The Platinum Club for the lab and the checks: the hall and every piece of its equipment. tools/club-view.js puts everything in its place.
import { VIP } from '../../config.js';

/** name -> [how to build it, triangles, draw calls, shadow triangles it may cost]. I = the exports of buildings-home.js. */
export const CLUB_SET = {
  hall: [(I) => I.createVipHall(), 9000, 10, 2500],
  'gold-lift': [(I) => I.createGoldLift(), 2200, 4, 300],
  bar: [(I) => I.createVipBar(), 1900, 3, 450], cabinet: [(I) => I.createPremiumCabinet(), 1100, 4, 120],
  carpet: [(I) => I.createRedCarpet(), 40, 1, 0], 'photo-wall': [(I) => I.createPaparazziWall(), 900, 4, 700], 'host-stand': [(I) => I.createHostStand(), 1150, 2, 150], 'polish-kit': [(I) => I.createPolishKit(), 1300, 2, 150],
};
export const clubBudget = (id) => { const [, tris, calls, shadow] = CLUB_SET[id]; return { tris, calls, shadow }; };
export function makeClub(M, id) {
  const r = CLUB_SET[id][0](M.BH), o = r.group ?? r, c = o.userData.centre;
  if (!c || !o.userData.world) return r;
  const group = new M.THREE.Group(); o.position.set(-c.x, 0, -c.z); group.add(o);
  return { group, update: r.update ?? o.update };
}
