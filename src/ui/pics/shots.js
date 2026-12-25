// Every picture the menus show, as a recipe: what to build from the game's own models and how to look at it.
// `node src/ui/pics/bake.mjs` renders this list into small transparent WebP files next to this one (see README.md).
//
//   id     file name (src/ui/pics/<id>.webp) and the key in index.js
//   size   [w, h] in CSS pixels at which the menus show it at most; the file is twice that
//   build  (M) => Object3D, M = the model factories (cars, characters, props, vehicles, buildings). Anything a factory can do is allowed here.
//   yaw    turn of the camera around the thing in degrees: 0 = its front (+z), positive = towards its left side (+x)
//   pitch  camera height angle in degrees; pad = free edge as a part of the frame; shadow = false for none on the ground
//   above  only what is higher than this (metres) has to fit; the rest runs out of the picture at the bottom (a portrait)
//   wait   no picture yet: the name of the task that makes the model anew (the old halls have no roof and say nothing in a small
//          picture). A normal bake leaves it out and the menus show the icon. Take the word away when the new model is in.
//
// Rules of the family: the same light, the same long lens and the same 24 degree view for everything that stands on the
// ground, so a car, a lift and a person can stand next to each other in one list. A thing never moves in its card.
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
const CAR = [132, 96];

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
  ...['bubble', 'woody', 'surfvan', 'finback', 'gt'].map((id) => ({ id, size: CAR, build: car(id) })),
  // the hot rod in the middle of a blip of the gas
  { id: 'hotrod', size: CAR, yaw: 40, build: (M) => { const c = M.createCar({ type: 'hotrod', color: 0x3b82c4 }); c.rev(); for (let i = 0; i < 20; i++) c.update(1 / 60, 0); return c.group; } },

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
  { id: 'booth', size: [84, 84], build: (M) => M.createSprayBooth(0).group, wait: 'world-home' },

  // the places on the map (Harbor Town, the card of a place): b-<place>
  { id: 'b-tow', size: [84, 84], build: (M) => M.createTowShed(1).group, wait: 'world-home' },
  { id: 'b-wash', size: [84, 84], build: (M) => M.createWashArches(1).group, wait: 'world-home' },
  { id: 'b-lounge', size: [84, 84], build: (M) => M.createLoungeAnnex(1).group, wait: 'world-home' },
  { id: 'b-paint', size: [84, 84], build: (M) => M.createPaintHall().group, wait: 'world-home' },
  { id: 'b-junkyard', size: [84, 84], build: (M) => M.createJunkyard().group, wait: 'world-main' },
  { id: 'b-depot', size: [84, 84], build: (M) => whole(M.createDepot()), wait: 'world-main' },
  { id: 'b-diner', size: [84, 84], build: (M) => M.createDiner(1).group, wait: 'world-main' },
  { id: 'b-academy', size: [84, 84], build: (M) => M.createAcademy().group, wait: 'world-main' },
  { id: 'b-showroom', size: [84, 84], build: (M) => M.createShowroom().group, wait: 'world-main' },
  { id: 'b-gas', size: [84, 84], build: (M) => M.createGasStation(1).group, wait: 'world-main' },
  { id: 'b-quickfit', size: [84, 84], build: (M) => M.createQuickFit(1).group, wait: 'world-main' },
  { id: 'b-ferry', size: [84, 84], build: (M) => M.createFerry().group, wait: 'vehicles' },
];
