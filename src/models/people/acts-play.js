// Loops of the diner, the pumps and the pit stop. Same form as in acts.js. c.h: the height the hands work at.
import { CH } from './rig.js';
import { lerp, ramp } from './util.js';
import { add, handsZ, level, low, mix, posture } from './pose.js';

const pulse = (u, a, b, c, d) => ramp(u, a, b) * (1 - ramp(u, c, d));
/** Holding the nozzle in a car: the fist is this far to the right (-x) and ahead of the group (play/flap.js stands people accordingly). */
export const FUEL_AT = [-0.1, 0.27];
export const PLAY = {
  /** Nozzle in the hand, on the way between pump and car: held low in front, the spout ahead, the hose out of the way behind. Hang it on sockets.handR. */
  nozzle(r, T, c) {
    const p = r.p, s = Math.sin(T * 1.6) * 0.006 * c.legs;
    r.reachR.to(1, -0.235 * p.girth, p.t(0.73) + s, 0.24, 0.05, 1, 0.12, 0.12, -0.12, 1, -0.95, -0.55, -0.5);
    mix(CH.spRy, -0.06); mix(CH.spRx, 0.05); mix(CH.headRx, -0.02);
    if (c.legs > 0.5) { low(CH.hipX, 0.012); }
  },
  /** Filling up: the nozzle is held in the flap (opts.height = its height), the other fist on the hip, a look at the dial, a look at the car. */
  fuel(r, T, c) {
    const h = c.h ?? 0.6, u = (T / 6.2) % 1, dial = pulse(u, 0.24, 0.31, 0.62, 0.69), rock = Math.sin(T * 1.1), deep = ramp(h, 0.64, 0.42), p = r.p, j = 0.0025 * Math.sin(T * 31);
    level(0.03, 0.012 + 0.09 * deep, 0.2); low(CH.fRz, -0.05); low(CH.fLz, 0.05); low(CH.hipX, 0.014 * rock + 0.012); low(CH.hipRz, 0.03 * rock); low(CH.hipRx, 0.05 + 0.22 * deep); low(CH.hipZ, -0.04 * deep);
    mix(CH.spRx, 0.07 + 0.24 * deep); mix(CH.spRy, 0.1); mix(CH.spRz, -0.08 - 0.05 * deep); mix(CH.headRx, lerp(0.16 - 0.1 * deep, -0.28 - 0.2 * deep, dial)); mix(CH.headRy, lerp(-0.2, -0.5, dial)); mix(CH.headRz, 0.05 * rock);
    r.reachR.to(1, FUEL_AT[0], h + j, FUEL_AT[1], 0, 1, 0, 0, 0, 1, -0.95, -0.25, -0.5);
    r.reachL.to(c.free, 0.215 * p.girth, p.t(0.63) - 0.03 * deep, 0.03 + 0.05 * deep, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45);
    r.tip.set(FUEL_AT[0], h, FUEL_AT[1] + 0.3); r.feel = 0.25;
  },
  /** Wiping a table (opts.height of its top): wide flat circles with the cloth, the other hand rests on the edge, then a proud look at it. */
  wipeTable(r, T, c) {
    const h = c.h ?? 0.68, u = (T / 3.6) % 1, a = T * 6.2, look = pulse(u, 0.76, 0.84, 0.94, 1), w = 1 - look, sweep = Math.sin(T * 1.75) * 0.09;
    const x = -0.03 + sweep + 0.075 * Math.cos(a) * w, z = handsZ(h + 0.05) + 0.03 + 0.05 * Math.sin(a) * w - 0.08 * look;
    posture(h + 0.12 + 0.2 * look, 0.04);
    r.reachR.to(1, x, h + 0.055 + 0.05 * look, z, 1, 0, 0.1, 0.1, -0.12, 1, -0.95, -0.3, -0.4);
    r.reachL.to(c.free, 0.215, h + 0.05, handsZ(h + 0.05) - 0.04, -1, 0, 0.1, -0.1, -0.15, 1, 0.95, -0.3, -0.4);
    low(CH.hipX, 0.25 * sweep); add(CH.spRy, 0.9 * sweep); add(CH.spRz, -0.35 * sweep); add(CH.headRy, 0.5 * sweep); add(CH.headRz, 0.14 * look);
    r.tip.set(x, h, z); r.feel = 0.7 * look;
  },
};
