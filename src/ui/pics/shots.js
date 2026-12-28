// Every picture the menus show, as a recipe: what to build from the game's own models and how to look at it.
// `node src/ui/pics/bake.mjs` renders this list into small transparent WebP files next to this one (see README.md).
//
//   id     file name (src/ui/pics/<id>.webp) and the key in index.js
//   size   [w, h] in CSS pixels at which the menus show it at most; the file is twice that
//   build  (M) => Object3D, M = the model factories (cars, characters, props, vehicles, buildings). Anything a factory can do is allowed here.
//   yaw    turn of the camera around the thing in degrees: 0 = its front (+z), positive = towards its left side (+x)
//   pitch  camera height angle in degrees; pad = free edge as a part of the frame; shadow = false for none on the ground
//   above  only what is higher than this (metres) has to fit; the rest runs out of the picture at the bottom (a portrait)
//   cut    [minX, maxX, minZ, maxZ] in the model's metres: only this part is in the picture (cap = colour of the cut faces)
//   soft   strength of the soft dark patch on the ground, 1 = full
//   wait   no picture yet: the name of the task that makes the model anew. A normal bake leaves it out and the menus show the icon.
//
// Rules of the family: the same light, the same long lens and the same 24 degree view for everything that stands on the
// ground, so a car, a lift and a person can stand next to each other in one list. A thing never moves in its card.
import { Group } from 'three';
import { PAINT, PROJECT, VIP, WASH } from '../../config.js';

const car = (type, color, extra) => (M) => M.createCar({ type, color, ...extra }).group;
/** A portrait: who, and what they do. Runs the movement for a moment, so the pose is the real one. */
const person = (id, look, act, extra) => ({ id, size: [84, 84], yaw: 24, pitch: 12, fov: 20, above: 0.52, shadow: false, ...extra, build: (M) => {
  const c = M.createCharacter(look(M));
  act?.(c);
  c.lookAt?.(null); c.setMood?.('happy');
  for (let i = 0; i < 45; i++) c.update(1 / 30, 0);
  return c.group;
} });
const station = (type, extra) => ({ id: type, size: [84, 84], yaw: 26, pitch: 26, build: (M) => { const s = M.createPartStation(type); s.setFill?.(1); s.setStock?.(1); return s.group; }, ...extra });
const whole = (o) => o.group || o;
const CAR = [132, 96], S84 = [84, 84];
/** Several things in one picture: a factory's result, or [it, x, z, turn]. */
const together = (...list) => { const g = new Group(); for (const e of list) { const [o, x, z, yaw = 0] = Array.isArray(e) ? e : [e], m = whole(o); if (x !== undefined) { m.position.set(x, 0, z); m.rotation.y = yaw; } g.add(m); } return g; };
/** Every place is seen from the same side and a little higher than a thing: the player knows them from above. */
const PLACE = { size: S84, yaw: 28, pitch: 30, pad: 0.03, soft: 0.55 };

export const SHOTS = [
  { id: 'sedan', size: CAR, build: car('sedan', 0xf26b5b) },
  { id: 'sports', size: CAR, build: car('sports', 0x2a9d8f) },
  { id: 'vip', size: CAR, build: (M) => M.createCar({ type: 'sports', color: 0xf0b429, vip: true }).group },
  // a lift with a car up on it
  { id: 'lift', size: [132, 132], yaw: 24, pad: 0.08, build: (M) => {
    const l = M.createLift(); l.setHeight(0.75);
    l.platform.add(M.createCar({ type: 'sedan', color: 0x5aa9e6 }).group);
    return l.group;
  } },
  // the title screen: lower and closer, so it looks like the toy on the front of the box
  { id: 'hero', size: [330, 210], build: car('sedan', 0xf26b5b), yaw: 38, pitch: 13, fov: 24 },

  // the cars a fame level brings to town (Fame panel)
  { id: 'hatch', size: CAR, build: car('hatch', 0xf6c453) },
  { id: 'suv', size: CAR, build: car('suv', 0x2a9d8f) },
  { id: 'muscle', size: CAR, build: car('muscle', 0xf26b5b) },
  { id: 'camper', size: CAR, build: car('camper', 0x7fd6c9) },
  { id: 'roadster', size: CAR, build: car('roadster', 0xe63946) },
  { id: 'rally', size: CAR, build: car('rally', 0x5aa9e6) },
  // the collection wall: restored cars (as an outline until you have them)
  ...Object.entries({ bubble: 0x8fd9c4, woody: 0x35719e, surfvan: 0x5aa9e6, finback: 0xf2a3b8, gt: 0xe63946 }).map(([id, color]) => ({ id, size: CAR, build: car(id, color) })),
  // the hot rod in the middle of a blip of the gas
  { id: 'hotrod', size: CAR, yaw: 40, build: (M) => { const c = M.createCar({ type: 'hotrod', color: 0x3b82c4 }); c.rev(); for (let i = 0; i < 27; i++) c.update(1 / 60, 0); c.group.traverse((o) => { if (o.userData.fire) o.userData.fire.lamp = 0; }); return c.group; } },

  // the crew (Upgrades board, Academy)
  person('mechanic', (M) => M.mechanicLook(0), (c) => c.setActivity('attention')),
  person('valet', (M) => M.valetLook(), (c) => c.setWaving?.(true)),
  person('painter', (M) => M.painterLook(0)),
  person('preptech', (M) => M.prepTechLook()),
  person('tech', (M) => M.masterTechLook()),
  person('host', (M) => M.hostLook(), (c) => c.setWaving?.(true)),
  person('detailer', (M) => M.detailerLook()),
  person('mgr-garage', (M) => M.managerLook('garage')),
  person('mgr-paint', (M) => M.managerLook('paint')),
  person('mgr-vip', (M) => M.managerLook('vip')),

  // shelves and fittings (Upgrades board)
  station('tire'), station('oil'),
  station('battery'), station('engine'), station('paint'),
  { id: 'coffee', size: [84, 84], build: (M) => whole(M.createCoffeeCart()) },
  { id: 'billboard', size: [84, 84], build: (M) => whole(M.createBillboard()) },
  // freshly painted, on its way out
  { id: 'booth', size: S84, yaw: 30, pitch: 28, build: (M) => together(M.createSprayBooth(0), [M.createCar({ type: 'sedan', color: 0xf26b5b }), 0, 1.7]) },
  { id: 'irlamps', size: S84, yaw: 30, pitch: 28, build: (M) => { const b = M.createSprayBooth(0); b.setIR(true); b.setLamp('cure'); b.setDoors(false, false); return together(b, [M.createCar({ type: 'sedan', color: 0xf3ead8 }), 0, 0.9]); } },
  { id: 'stripes', size: S84, build: (M) => { const c = M.createCar({ type: 'sports', color: 0xf26b5b }); c.setStripe?.(0xfffaf0); return c.group; } },
  // a new colour is a new tank along the wall
  ...['lime', 'teal', 'black', 'gold', 'purple'].map((c) => ({ id: 'tank-' + c, size: S84, yaw: 26, pitch: 22, build: (M) => { const t = M.createPaintTank(c); return t.group; } })),
  // the Platinum Club's own pieces (its Upgrades board)
  { id: 'goldlift', size: S84, yaw: 24, build: (M) => { const l = M.createGoldLift(); l.setHeight(0.75); l.platform.add(M.createCar({ type: 'limo', color: 0x1f3340 }).group); return l.group; } },
  { id: 'vipbar', size: S84, build: (M) => whole(M.createVipBar()) },
  { id: 'photowall', size: S84, build: (M) => whole(M.createPaparazziWall()) },
  // a stand in the salvage yard
  { id: 'wreck', size: S84, yaw: 58, pitch: 17, build: (M) => together(M.createTarp(M.createCar({ type: 'finback', color: 0xf26b5b }))) },
  // the places on the map (Harbor Town, the card of a place): b-<place>. The models stand in world metres; `cut` takes the part that
  // carries the big idea, and what the place is for stands in it, close to its sign (a car, a lift, the truck): a pose for the
  // photograph, in the game it may stand some metres away.
  { id: 'b-garage', ...PLACE, cut: [-3.3, 3.3, -12, -4.6], build: (M) => {
    const l = M.createLift(); l.setHeight(0.75); l.platform.add(M.createCar({ type: 'sedan', color: 0xf26b5b }).group);
    return together(M.buildGarage(), [l, 0, -6.9]);
  } },
  { id: 'b-tow', ...PLACE, build: (M) => together(M.createTowShed(1), [M.createTowTruck(1), -11.7, 0.6]) },
  { id: 'b-wash', ...PLACE, cut: [17, 23.4, 1.5, 5.7], build: (M) => { const c = M.createCar({ type: 'sedan', color: 0xf26b5b }); return together(M.createWashArches(1), [c, 20.4, WASH.laneZ, Math.PI / 2]); } },
  { id: 'b-lounge', ...PLACE, yaw: 20, pitch: 36, build: (M) => M.createLoungeAnnex(1).group },
  { id: 'b-paint', ...PLACE, cut: [-33.2, -28, -12.5, -5.4], build: (M) => {
    const c = PAINT.stations;
    return together(M.createPaintHall(), [M.createCar({ type: 'sedan', color: 0xf26b5b }), -30.6, -7.1, 0.7], ...['lime', 'teal'].map((k) => [M.createPaintTank(k), c[k].x, c[k].z]));
  } },
  { id: 'b-vip', ...PLACE, cut: [31.9, 40.3, -12.5, -4.6], build: (M) => {
    const l = M.createGoldLift(), c = VIP.stations.premium;
    l.setHeight(0.75); l.platform.add(M.createCar({ type: 'supercar', color: 0xf0b429 }).group);
    return together(M.createVipHall(), [l, 36.2, -6.9], [M.createPremiumCabinet(), c.x, c.z]);
  } },
  { id: 'b-junkyard', ...PLACE, cut: [-43, -33.1, -38, -34.3], build: (M) => M.createJunkyard().group },
  { id: 'b-depot', ...PLACE, build: (M) => whole(M.createDepot()) },
  { id: 'b-diner', ...PLACE, cut: [-7.5, 1.95, -38, -25], build: (M) => M.createDiner(1).group },
  { id: 'b-academy', ...PLACE, build: (M) => M.createAcademy().group },
  { id: 'b-showroom', ...PLACE, cut: [29.8, 38.2, -38, -29.9], build: (M) => { const t = PROJECT.showroom.turntables[1]; return together(M.createShowroom(), [M.createCar({ type: 'gt', color: 0xe63946 }), t.x, t.z, 0.6]); } },
  { id: 'b-gas', ...PLACE, cut: [-61.5, -52.6, -5.5, 11], build: (M) => M.createGasStation(1).group },
  { id: 'b-quickfit', ...PLACE, cut: [51, 60.1, -7.5, 11], build: (M) => { const q = M.createQuickFit(1), b = q.bays[0]; return together(q, [M.createCar({ type: 'hatch', color: 0x5aa9e6 }), b.x, b.z]); } },
  { id: 'b-ferry', ...PLACE, build: (M) => M.createFerry().group },
];
