// The static town in strips of 20 m from west to east, for the checks (flicker between its layers) and the lab. 'x-40' = everything between x -40 and -20,
// with the empty lots that reach into it.
let env = null;
export const STRIPS = [-60, -40, -20, 0, 20, 40].map((x) => 'x' + x);
export function makeStrip(M, id) {
  const T = M.THREE, x0 = +id.slice(1), group = new T.Group(), box = new T.Box3(), c = new T.Vector3();
  env ??= M.ENV.buildEnvironment(new T.Scene()).group;
  for (const o of env.children) {
    if (o.name === 'sea' || (!o.isMesh && !/^plot:/.test(o.name))) continue;
    box.setFromObject(o).getCenter(c); if (box.isEmpty() || c.z < -45 || c.z > 32) continue;
    if (o.isMesh ? c.x >= x0 && c.x < x0 + 20 : box.max.x > x0 && box.min.x < x0 + 20) group.add(o.clone());
  }
  return { group };
}
