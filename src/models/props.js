// Garage props of the game: the names the game uses, drawn in world/ (lift, stations, parts, pads, extras).
export { createLift, LIFT_RISE } from './world/lift.js';
export { createCashStack, kitPart as createPart } from './world/parts.js';
export { createUnlockPad, createUpgradePad, createZoneRing } from './world/pads.js';
export { kitStation as createPartStation } from './world/stations.js';
export { createScrapBin, createCoffeeCart, createBillboard, createValetStand, createToolbox } from './world/extras.js';

export const PART_H = 0.26;    // vertical spacing when parts are stacked
export const CASH_H = 0.09;    // vertical spacing when cash bundles are stacked
