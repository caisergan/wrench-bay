// Town vehicles: the tow truck, the ambient traffic and the car ferry. The facade gameplay imports; the models live in
// ./vehicles/ and are made with the same kit as the customers' cars (./cars/kit-*.js).
//   rig.js         what every vehicle shares: skin, wheels, steering and springs, lamps, doors, driver
//   tow-shape.js   the tow truck's cab, body and equipment per level;  tow.js  wheel-lift, beacon, API
//   traffic.js     createTrafficVehicle and the list of its types: town-cars.js (taxi, police), trucks.js (delivery,
//                  ice cream, garbage), bus.js, scooter.js;  big-kit.js  what the big ones share
//   ferry.js       the car ferry
// Conventions: origin at floor level, centre of the footprint, front faces +z, a vehicle's own left is +x.
export { createTowTruck, warmTow, TOW_BOOM, TOW_LIFT } from './vehicles/tow.js';
export { createTrafficVehicle, warmTraffic } from './vehicles/traffic.js';
export { createFerry, FERRY_DOCK } from './vehicles/ferry.js';
export { createFerryWake } from './vehicles/ferry-wake.js';
