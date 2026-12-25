// The drive for the film "passing the tow truck": from the hook at h5 (west end of Harbor Street) to the drop-off at the garage. Points for lib/steer.mjs and the hand on the stick.
// The truck takes the outer lane, the one the customers use, so whoever wants to pass has to change lanes; before the garage it goes over to the inner one, from which one turns in.
// The same file for the page (page-pass.mjs) and for a rehearsal in Node.
export function route(C) { const [h0, h1] = C.TOWN.roads.harbor.lanes; return [[-51.5, 15.2], [-46, h1], [-25, h1], [-18.5, h0], [-15.4, h0], [-12, 10.6], [-11.6, 7.4], [-9.4, 5], [-8.4, 4.4]]; }
/** hand(C, T, cruise): how far the stick is pushed, from where the truck is: slower into the drive, gently into the zone. */
export function hand(C, T, cruise = 0.42) {
  const p = T.pos, D = C.RESCUE.drop; if (p.x > D.minX && p.x < D.maxX && p.z > D.minZ && p.z < D.maxZ - 0.4) return 0;
  return p.x > -16 && p.z < 13.2 ? 0.36 : cruise;
}
