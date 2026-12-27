// Every movement with its timing, for the code that plays them (createCharacter.MOVES). Seconds; metres; `need`: what it is for.
//   loop: setActivity(name, opts), runs until another name or null. cycle = seconds until it repeats.
//   once: play(name, opts) returns its length. touch = the hands are on the thing, release = they let go of it; both count
//         from the start at speed 1 (with opts.height below LOW = 0.5 m multiply by 1.35; with opts.speed divide by it).
// The group is never moved by a loop or a one-shot; only enterCar / exitCar move it. walk: may be played while walking
// (the legs then walk on), sit: also looks right on a seat. height: [lowest, usual, highest] for opts.height.
import { CONTACT } from './shots.js';
import { FIDGETS, ONE_SHOTS } from './clips.js';

const loop = (cycle, need, more = {}) => ({ kind: 'loop', cycle, need, ...more });
const once = (name, need, more = {}) => { const c = CONTACT[name] || ONE_SHOTS[name] || FIDGETS[name]; return { kind: 'once', length: c.dur, touch: c.touch ?? null, release: c.release ?? null, need, ...more }; };

export const MOVES = {
  // ---- work
  wrench: loop(0.92, 'any bolt, chest high', { height: [0.2, 1.0, 1.25], walk: true }),
  tyre: loop(1.05, 'wheel nuts with a wheel wrench, both hands', { height: [0.2, 0.27, 1.2] }),
  drain: loop(1.05, 'drain plug below the raised car', { height: [0.9, 1.02, 1.15] }),
  pour: loop(3.6, 'fresh oil; it runs from 0.9 to 2.4 s of the cycle', { height: [0.5, 0.72, 1.0] }),
  battery: loop(2.8, 'clamps on; they bite at 0.7 and 1.95 s', { height: [0.5, 0.64, 1.02] }),
  engine: loop(6, 'wrench in the bay, wipes the forehead at 4.5 s', { height: [0.5, 0.66, 1.1] }),
  spray: loop(2.99, 'spray gun; the mist comes from sprayTip', { height: [0.35, 0.97, 1.25] }),
  sand: loop(4.2, 'sanding block, a feel with the hand at 3.3 s', { height: [0.35, 0.8, 1.25] }),
  touchUp: loop(3.4, 'small brush, dips at 2.7 s', { height: [0.35, 0.8, 1.25] }),
  polish: loop(1.16, 'cloth on a panel', { height: [0.35, 0.94, 1.25] }),
  push: loop(1.15, 'both hands against a car that has to roll: stands 0.44 m from it, heaves while still, steps when it moves', { height: [0.5, 0.72, 1.0], walk: true }),
  shakeCan: loop(2.6, 'painter shakes the spray can, first 2 s', { walk: true }),
  // ---- staff
  attention: loop(6, 'valet on duty, hands behind the back'),
  armsFolded: loop(6.4, 'crew looks on while the boss does it alone', { walk: true, sit: true }),
  applaud: loop(0.62, 'clapping, a clap every 0.31 s', { walk: true, sit: true }),
  radio: loop(3.2, 'driver or dispatcher on the radio', { walk: true, sit: true }),
  // ---- customers
  wait: loop(7.2, 'patient, looks around', { walk: true }),
  annoyed: loop(5.4, 'arms folded, foot tapping, angry face', { walk: true, sit: true }),
  sip: loop(4.4, 'coffee; drinks at 1.4 to 2 s', { walk: true, sit: true }),
  cone: loop(4.4, 'ice cream; licks at 1.4 to 2 s', { walk: true, sit: true }),
  bag: loop(4, 'a paper bag from the kiosk, held at the chest', { walk: true }),
  case: loop(4, 'a suitcase in the right hand', { walk: true }),
  watchTv: loop(9.5, 'on the sofa: laughs at 2.2 s, on the edge of the seat at 6 s', { sit: true }),
  readPhone: loop(1.6, 'looks at the phone', { walk: true, sit: true }),
  phone: loop(6.98, 'talks on the phone', { walk: true, sit: true }),
  eat: loop(2.3, 'a sandwich, bite at 0.7 s', { walk: true, sit: true }),
  wave: loop(0.72, 'waves until stopped', { walk: true, sit: true }),
  // ---- pastimes
  fishWait: loop(4.83, 'rod in hand, waiting'),
  fishBite: loop(0.57, 'something bites'),
  fishPull: loop(1.25, 'pulling it in, heave at 0.5 s'),
  fishShow: loop(1.5, 'shows the catch: hang it on sockets.handL'),
  petCat: loop(1.35, 'strokes the cat, hand on its back for 0.9 s', { height: [0.18, 0.24, 0.35] }),
  feedCat: loop(2.42, 'holds out a bowl 13 cm above the floor'),
  holdUp: loop(1.7, "something won, right hand up; prop 'trophy' (default), 'goldWrench' or false"),
  // ---- diner, pumps
  nozzle: loop(3.9, 'fuel nozzle in the right hand (hang it on sockets.handR), on the way to the car', { walk: true }),
  fuel: loop(6.2, 'holds the nozzle in the tank flap; stand at createFlap(car).spot(), height = its .height', { height: [0.44, 0.6, 0.8] }),
  wipeTable: loop(3.6, 'clears a table: wide circles with the cloth', { height: [0.6, 0.68, 0.8] }),
  // ---- handling things
  pick: once('pick', 'take from a shelf or a pile', { height: [0.15, 0.8, 1.2], walk: true }),
  putDown: once('putDown', 'set the stack down', { height: [0.2, 0.5, 1.0] }),
  handOver: once('handOver', 'into the car or over the counter', { height: [0.6, 0.95, 1.2] }),
  throwBin: once('throwBin', 'heave into the scrap bin'),
  grabCash: once('grabCash', 'money off the pile and into the pocket', { height: [0.15, 0.35, 1.0], walk: true }),
  pushDoor: once('pushDoor', "push a door open and walk on; opts.side 'L' = left hand", { walk: true }),
  serve: once('serve', 'a dish from the tray to the table with the right hand; it is in the hand (sockets.handR) from touch to release', { height: [0.6, 0.68, 0.9] }),
  wheelOff: once('wheelOff', "wheel off its hub, WHEEL_REACH (0.44 m) ahead; with setCarrying(true, { grip: 'wheel', wide: radius }), wheel on the carry anchor at touch", { height: [0.25, 0.8, 1.25] }),
  wheelOn: once('wheelOn', 'the new wheel onto the hub; it leaves the carry anchor at release, then setCarrying(false)', { height: [0.25, 0.8, 1.25] }),
  // ---- gestures
  checkWatch: once('checkWatch', 'looks at the watch, sighs', { walk: true, sit: true }),
  delighted: once('delighted', 'my car is ready!'),
  goodbye: once('goodbye', 'big wave', { walk: true, sit: true }),
  friendlyShrug: once('friendlyShrug', 'maybe next time, with a smile'),
  shrug: once('shrug', 'no idea', { sit: true }),
  salute: once('salute', 'hand to the brow'),
  bow: once('bow', 'the valet bows'),
  pointWay: once('pointWay', 'this way please; opts.yaw (to the left) or opts.at'),
  pointAt: once('pointAt', 'look there: opts.at = world point, or opts.yaw and pitch', { walk: true }),
  lookCloser: once('lookCloser', 'a thoughtful look at opts.height; opts.up: from below', { height: [0.25, 0.4, 1.0] }),
  highFive: once('highFive', 'two people at the same moment, face to face, each 0.62 m ahead and 0.4 m to the right of the other'),
  tired: once('tired', 'end of a long shift'),
  cast: once('cast', 'throws the line out, over fishWait'),
  capToss: once('capToss', 'cap off, up into the air, caught, back on: the mechanics after a golden pit stop'),
  cheer: once('cheer', 'jump with both arms up'),
  nod: once('nod', 'yes', { walk: true, sit: true }), shakeHead: once('shakeHead', 'no', { walk: true, sit: true }), lookAround: once('lookAround', 'fidget', { sit: true }), stretch: once('stretch', 'fidget'), tapFoot: once('tapFoot', 'fidget'), scratch: once('scratch', 'fidget', { sit: true }),
};
