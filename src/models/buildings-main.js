// Main Street and corner buildings (TOWN.md section 7): only a front, the models are in world/. Every factory builds in WORLD coordinates (reads its plot and
// positions from the config, sets group.userData.world = true); gameplay adds the group at 0, 0, 0. Places with levels take the level (1..5).
export { createJunkyard } from './world/junkyard.js';
export { createDepot } from './world/depot.js';
export { createDiner, tablesOf, roofSeats } from './world/diner.js';
export { createAcademy } from './world/academy.js';
export { createShowroom } from './world/showroom.js';
export { createGasStation, createFruit, gasShop, gasSolids } from './world/gas.js';
export { createQuickFit, quickfitSolids } from './world/quickfit.js';
export { createFerryTerminal } from './world/ferry-terminal.js';
