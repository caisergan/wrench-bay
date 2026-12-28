// createTrafficVehicle: the cars and trucks that drive through the town by themselves. Nobody gets in or out, so they carry
// no interior; somebody is always at the wheel. One file per vehicle or family, listed in TYPES.
import { createRig, warmVehicle } from './rig.js';
import { taxi, police } from './town-cars.js';
import { delivery, icecream, garbage } from './trucks.js';
import { bus } from './bus.js';
import { scooter } from './scooter.js';

const TYPES = { taxi, police, delivery, icecream, garbage, bus, scooter };

/** One step of the work the first vehicle of this kind needs; true when it is done. */
export const warmTraffic = (kind) => warmVehicle(TYPES[kind] ?? taxi);
/** { group, update(dt, speed), setDoors(open), kind, setSiren? }. setDoors does something on the bus, setSiren on the police car. */
export function createTrafficVehicle(kind = 'taxi') {
  if (!TYPES[kind]) kind = 'taxi';
  const spec = TYPES[kind], rig = createRig(spec), more = spec.extra?.(rig) ?? {};
  const update = (dt, speed = 0) => { rig.update(dt, speed); more.update?.(dt, speed); };
  update(0, 0);
  return { group: rig.group, update, setDoors: more.setDoors ?? (() => {}), kind, setSiren: more.setSiren };
}
