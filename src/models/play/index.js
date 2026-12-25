// Things to play with: dishes and tray, fuel hose, pit stop, the garage cat, fishing, the time trial. Lab: /src/models/lab.html?set=play
export * from './dishes.js';
export { createFuelHose, createNozzle, SPOUT } from './hose.js';
export { createFlap, flapPlace, FUEL_HAND } from './flap.js';
export { createLooseWheel, createStopwatchBoard, createPitMat, BANDS, WHEEL_AT, WHEEL_REACH } from './wheel.js';
export { createCat, createCatBowl, CAT, CAT_COATS, CAT_STATES } from './cat.js';
export { createCatSpot, catPlace } from './cat-spot.js';
export { createFishingRod, createFishingLine, createFloat, createSplashes, createBucket, createRodRest, ROD_LENGTH } from './fishing.js';
export { CATCHES, createCatch, createCatchBoard } from './catches.js';
export { createTrialArch, createStartLine, createGhostCar, createMedal, createTrialBoard, ARCH } from './trial.js';
