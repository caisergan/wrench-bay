// How two hands hold what is on the carry anchor: setCarrying(true, { grip }). x, y, z = the anchor (it sways with the body); wL, wR = weights;
// one 0..1 = the right hand is busy elsewhere, the left one holds the load alone.
import { carryHands } from './acts.js';
import { lerp } from './util.js';

/** The loose wheel hangs between the hands, its middle this far below and ahead of the anchor (people and play/wheel.js agree on it). */
export const WHEEL_AT = [0, -0.1, 0.02];
export const GRIPS = {
  under: carryHands,
  /** The big tray: both palms flat under it, wide apart; alone, the left one goes under its middle and the right one is free to serve. */
  tray(r, wL, wR, x, y, z, one) {
    r.reachR.to(wR, x - 0.245, y - 0.034, z - 0.015, -0.55, -0.05, 0.85, 0.75, 0, 0.65, -0.95, -0.9, -0.2);
    r.reachL.to(wL, x + lerp(0.245, 0.03, one), y - 0.034, z + lerp(-0.015, 0.03, one), lerp(0.55, 1, one), -0.05, lerp(0.85, 0.35, one), lerp(-0.75, -0.3, one), 0, lerp(0.65, 1, one), 0.95, -0.9, -0.2);
  },
  /** A wheel by its tread, upright, the hub towards the belly: hands at a quarter past nine and a quarter to three. o.wide = its radius. */
  wheel(r, wL, wR, x, y, z, one, wide = 0.25) {
    const w = Math.min(0.29, wide + 0.012), Y = y + WHEEL_AT[1] - 0.045, Z = z + WHEEL_AT[2];
    r.reachR.to(wR, x - w, Y, Z, 0, 0.45, 0.9, 0.35, -0.2, 0.9, -1, -0.65, -0.35);
    r.reachL.to(wL, x + w, Y, Z, 0, 0.45, 0.9, -0.35, -0.2, 0.9, 1, -0.65, -0.35);
  },
};
