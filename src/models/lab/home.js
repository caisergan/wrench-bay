// The buildings and machines of the home block (buildings-home.js) for the lab and the checks: every level, in the middle of the picture.
/** name -> [how to build it, triangles / draw calls / shadow triangles of the old one]. I = the exports of buildings-home.js. */
export const HOME = {
  'wash-1': [(I) => I.createWashArches(1), 3864, 19, 3644], 'wash-2': [(I) => I.createWashArches(2), 4276, 20, 4056], 'wash-3': [(I) => I.createWashArches(3), 4740, 22, 4392],
  'kiosk-1': [(I) => I.createWashKiosk(1), 218, 3, 204], 'kiosk-2': [(I) => I.createWashKiosk(2), 266, 3, 252], 'kiosk-3': [(I) => I.createWashKiosk(3), 302, 4, 252],
  'paint-hall': [(I) => I.createPaintHall(), 20508, 19, 19952], 'booth-0': [(I) => I.createSprayBooth(0), 4706, 9, 4460], 'booth-1': [(I) => I.createSprayBooth(1), 4706, 9, 4460],
  'paint-feed': [(I) => I.createPaintFeed(), 2280, 9, 1384], 'tank-red': [(I) => I.createPaintTank('red'), 2700, 3, 2584], 'tank-white': [(I) => I.createPaintTank('white'), 2828, 3, 2712], 'tank-gold': [(I) => I.createPaintTank('gold'), 2664, 3, 2548],
  'lounge-1': [(I) => I.createLoungeAnnex(1), 4310, 12, 4024], 'lounge-2': [(I) => I.createLoungeAnnex(2), 6176, 25, 5428],
  'tow-shed-1': [(I) => I.createTowShed(1), 2768, 5, 2752], 'tow-shed-2': [(I) => I.createTowShed(2), 3452, 8, 3220], 'tow-shed-3': [(I) => I.createTowShed(3), 4378, 10, 4132],
  turntable: [(I) => I.createTurntable(), 1160, 4, 0],
};
export const homeBudget = (id) => { const [, tris, calls, shadow] = HOME[id]; return { tris: Math.round(tris * 1.5), calls, shadow }; };
/** World buildings stand at their place in town: move them to the middle. */
export function makeHome(M, id) {
  const r = HOME[id][0](M.BH), o = r.group ?? r, c = o.userData.centre;
  if (!c || !o.userData.world) return r;
  const group = new M.THREE.Group(); o.position.set(-c.x, 0, -c.z); group.add(o);
  return { ...r, group, update: r.update ?? o.update };
}
