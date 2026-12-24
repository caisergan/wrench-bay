// Town vehicles: the tow truck, the ambient traffic and the car ferry. The facade gameplay imports; the models live in
// ./vehicles/ and are made with the same kit as the customers' cars (./cars/kit-*.js).
//   vehicles/rig.js     what every vehicle shares: skin, wheels, steering and springs, lamps, doors, driver
//   vehicles/tow*.js    the tow truck: tow-shape.js (cab, body, equipment per level), tow.js (wheel-lift, beacon, API)
// Conventions: origin at floor level, centre of the footprint, front faces +z, the vehicle's own left is +x.
export { createTowTruck, TOW_BOOM, TOW_LIFT } from './vehicles/tow.js';
export { createTrafficVehicle, createFerry, FERRY_DOCK } from './vehicles/legacy.js';
