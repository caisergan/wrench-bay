// Every picture the menus show, as a recipe: what to build from the game's own models and how to look at it.
// `node src/ui/pics/bake.mjs` renders this list into small transparent WebP files next to this one (see README.md).
//
//   id     file name (src/ui/pics/<id>.webp) and the key in index.js
//   size   [w, h] in CSS pixels at which the menus show it at most; the file is twice that
//   build  (M) => Object3D, M = the model factories (cars, characters, props, vehicles, buildings). Anything a factory can do is allowed here.
//   yaw    turn of the camera around the thing in degrees: 0 = its front (+z), positive = towards its left side (+x)
//   pitch  camera height angle in degrees; pad = free edge as a part of the frame; shadow = false for none on the ground
//
// Rules of the family: the same light, the same long lens and the same 24 degree view for everything that stands on the
// ground, so a car, a lift and a person can stand next to each other in one list. A thing never moves in its card.
const car = (type, color, extra) => (M) => M.createCar({ type, color, ...extra }).group;

export const SHOTS = [
  { id: 'sedan', size: [132, 96], build: car('sedan', 0xf26b5b) },
  { id: 'sports', size: [132, 96], build: car('sports', 0x2a9d8f) },
  { id: 'vip', size: [132, 96], build: (M) => M.createCar({ type: 'sports', color: 0xf0b429, vip: true }).group },
  // a lift with a car up on it (the lift is still the old model; bake again when the new one is in)
  { id: 'lift', size: [132, 110], yaw: 24, build: (M) => {
    const l = M.createLift(); l.setHeight(0.75);
    l.platform.add(M.createCar({ type: 'sedan', color: 0x5aa9e6 }).group);
    return l.group;
  } },
  // the title screen: lower and closer, so it looks like the toy on the front of the box
  { id: 'hero', size: [330, 210], build: car('sedan', 0xf26b5b), yaw: 38, pitch: 13, fov: 24 },
];
