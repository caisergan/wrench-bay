// Home-block buildings (TOWN.md section 7). A thin front: every piece lives in ./world/, this file keeps the names.
// Property buildings (tow shed, wash arches, lounge annex, paint hall, VIP hall) are built in WORLD coordinates from the config and carry
// group.userData.world = true (gameplay adds them at 0,0,0). Equipment is built at the origin, front facing +z, and placed by gameplay.
import * as THREE from 'three';

export { createTurntable } from './world/turntable.js';
export { createTowShed } from './world/tow-shed.js';
export { createWashArches } from './world/wash.js';
export { createWashKiosk } from './world/wash-kiosk.js';
export { createLoungeAnnex } from './world/lounge.js';
export { createPaintHall } from './world/paint-hall.js';
export { createPaintTank } from './world/paint-tank.js';
export { createSprayBooth } from './world/booth.js';
export { createPaintFeed } from './world/paint-feed.js';

// ================================================================ VIP club: still placeholders (the club is not built yet)
const noop = () => {};
const stubMat = new THREE.MeshLambertMaterial({ color: 0xbbbbbb });
function slab(w, h, d, x = 0, z = 0) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stubMat); m.position.set(x, h / 2, z); m.castShadow = true; g.add(m); return g; }
function station(w, d) { const group = slab(w, 1.6, d); const partAnchor = new THREE.Object3D(); partAnchor.position.set(0, 0.9, d / 2 + 0.05); group.add(partAnchor); return { group, partAnchor, setProgress: noop, update: noop }; }
export function createVipHall() { return { group: new THREE.Group(), update: noop }; }
export function createVipBar() { return slab(2, 1.1, 0.8); }
export function createGoldLift() { const group = slab(1.9, 0.02, 3.2); const platform = new THREE.Object3D(); group.add(platform); return { group, platform, setHeight: noop, setLight: noop, update: noop }; }
export function createPremiumCabinet() { return station(2.2, 1.2); }
export function createRedCarpet() { return slab(1.2, 0.02, 5.4); }
export function createPaparazziWall() { return slab(3, 2.2, 0.2); }
export function createHostStand() { return slab(0.6, 1.1, 0.5); }
