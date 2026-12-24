// Where a person has to stand, and at what height the hands work, for a job at a car: read off the car itself (its
// place, its turn, how high it is lifted and `dims`), so it fits every type and every lift height.
import * as THREE from 'three';
import { clamp } from './util.js';
import { H_MIN, handsZ } from './pose.js';

const _v = new THREE.Vector3(), _l = new THREE.Vector3(), CROSS = 0.1, TYRE_X = 0.75;       // the wheel wrench reaches 10 cm ahead of the hands; tyres end at x = +/-0.75
/**
 * job: 'tyre' (o.wheel 'FL' | 'FR' | 'RL' | 'RR'), 'drain' (o.side), 'battery' | 'engine' | 'pour' (at the nose, bonnet open),
 * 'sand' | 'touchUp' | 'spray' | 'polish' (o.side, o.at = metres ahead of the car's middle). Sides are the car's own, L = its +x.
 * Returns { x, z, yaw, height, ok }: put the person's group there, then setActivity(job, { height }). ok = false: out of
 * reach at this lift height (the bonnet of a raised car), height is then the nearest one that can be reached.
 */
export function workSpot(car, job, o = {}) {
  const g = car.group, d = car.dims, w = d.width ?? 1.28;
  g.updateWorldMatrix(true, false);
  const lift = g.matrixWorld.elements[13], side = (o.side ?? o.wheel?.[1] ?? 'L') === 'R' ? -1 : 1;
  let x = 0, z = 0, dx = -side, dz = 0, want = 0;                    // the point worked on in the car's frame, looking direction, height
  if (job === 'tyre') { want = lift + (o.wheel?.[0] === 'R' ? d.wheelR : d.wheelRF ?? d.wheelR); }
  else if (job === 'drain') want = lift + 0.12;
  else if (job === 'battery' || job === 'engine' || job === 'pour') want = lift + 0.64;
  else want = o.height ?? lift + 0.52;
  const h = clamp(want, H_MIN, job === 'pour' ? 1.0 : job === 'battery' ? 1.02 : job === 'engine' ? 1.1 : 1.25), reach = handsZ(h);
  if (job === 'tyre') { z = o.wheel?.[0] === 'R' ? d.axR : d.ax; x = side * (TYRE_X + CROSS + reach + 0.01); }
  else if (job === 'drain') { z = d.ax - 0.42; x = side * (w / 2 + 0.05 + reach - 0.12); }
  else if (job === 'battery' || job === 'engine' || job === 'pour') { x = o.at ?? 0; z = d.length / 2 + reach - 0.24; dx = 0; dz = -1; }
  else { z = o.at ?? 0; x = side * (w / 2 + 0.05 + reach); }
  _l.set(x, 0, z).applyMatrix4(g.matrixWorld); _v.set(dx, 0, dz).transformDirection(g.matrixWorld);
  return { x: _l.x, z: _l.z, yaw: Math.atan2(_v.x, _v.z), height: h, ok: Math.abs(h - want) < 0.03 };
}
