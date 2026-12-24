// Town vehicles: the tow truck, the ambient traffic and the car ferry. The facade gameplay imports; the models live in
// ./vehicles/ and are made with the same kit as the customers' cars (./cars/kit-*.js).
//   vehicles/rig.js     what every vehicle shares: skin, wheels, steering and springs, lamps, doors, driver
//   vehicles/traffic.js createTrafficVehicle and the list of its types: town-cars.js (taxi, police)
//   vehicles/tow*.js    the tow truck: tow-shape.js (cab, body, equipment per level), tow.js (wheel-lift, beacon, API)
// Conventions: origin at floor level, centre of the footprint, front faces +z, the vehicle's own left is +x.
export { createTowTruck, TOW_BOOM, TOW_LIFT } from './vehicles/tow.js';
import * as legacy from './vehicles/legacy.js';
import * as traffic from './vehicles/traffic.js';
export { createFerry, FERRY_DOCK } from './vehicles/legacy.js';
export const createTrafficVehicle = (kind = 'taxi') => (traffic.hasNew(kind) ? traffic : legacy).createTrafficVehicle(kind);
