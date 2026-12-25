// The drive for the film "passing the tow truck": from the hook at m4 (east end of Main Street) along Main Street, down West Avenue and Harbor Street to the drop-off at the garage.
// Points for lib/steer.mjs and the hand on the stick. The truck keeps to the inner lane (it turns at every corner). Calmly along Main Street, where the others pass; then faster.
// The same file for the page (page-pass.mjs) and for a rehearsal in Node.
export const SPOT = 'm4';
export function route(C) { const R = C.TOWN.roads, h = R.harbor.lanes[0], m = R.main.lanes[0], w = R.west.lanes[0]; return [[29.5, -23.7], [23, m], [w, m], [w, h], [-15.6, h], [-12, 10.6], [-11.6, 7.4], [-9.4, 5], [-8.4, 4.4]]; }
/** hand(C, T, calm, fast): how far the stick is pushed, from where the truck is: calm on Main Street, fast afterwards, slower round the corners and gently into the zone. */
export function hand(C, T, calm = 0.25, fast = 0.62) {
  const p = T.pos, D = C.RESCUE.drop, R = C.TOWN.roads, w = R.west.lanes[0], near = (x, z) => Math.hypot(p.x - x, p.z - z) < 6; if (p.x > D.minX && p.x < D.maxX && p.z > D.minZ && p.z < D.maxZ - 0.4) return 0;
  if (p.z < -20 && p.x > w + 12) return calm; if (p.x > -16 && p.z < 13.2 && p.z > 0) return 0.36; return near(w, R.main.lanes[0]) || near(w, R.harbor.lanes[0]) ? Math.min(fast, 0.5) : fast;
}
