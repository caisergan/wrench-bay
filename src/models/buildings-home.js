// Home-block buildings (TOWN.md section 7). A thin front: every piece lives in ./world/, this file keeps the names.
// Property buildings (tow shed, wash arches, lounge annex, paint hall, VIP hall) are built in WORLD coordinates from the config and carry
// group.userData.world = true (gameplay adds them at 0,0,0). Equipment is built at the origin, front facing +z, and placed by gameplay.
import { createLift } from './world/lift.js';

export { createTurntable } from './world/turntable.js';
export { createTowShed } from './world/tow-shed.js';
export { createWashArches } from './world/wash.js';
export { createWashKiosk } from './world/wash-kiosk.js';
export { createLoungeAnnex } from './world/lounge.js';
export { createPaintHall } from './world/paint-hall.js';
export { createPaintTank } from './world/paint-tank.js';
export { createSprayBooth } from './world/booth.js';
export { createPaintFeed } from './world/paint-feed.js';
export { createVipHall } from './world/vip-hall.js';
export { createVipBar } from './world/vip-bar.js';
export { createPremiumCabinet } from './world/vip-cabinet.js';
export { createRedCarpet, createPaparazziWall, createHostStand, createPolishKit } from './world/vip-props.js';
export const createGoldLift = () => createLift('gold');
