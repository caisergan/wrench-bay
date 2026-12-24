// Small language the actions are written in. An action always describes its full pose; the layers in person.js fade it in
// and out, so nothing here thinks about weights. Heights in metres above the floor, for the standard adult.
import { CH, NCH } from './rig.js';
import { clamp, lerp, ramp } from './util.js';

let P = null, L = 1, LEG = 1, TALL = 1, ARM = 1;
/** Start writing into pose array p; legs 0..1: how much of the lower body belongs to the action (0 while walking); b: proportions of the person (children bend less deep). */
export const begin = (p, legs = 1, b = null) => { P = p; L = legs; LEG = b ? b.leg : 1; TALL = b ? b.shY / 0.925 : 1; ARM = b ? b.arm : 1; };
/** Set a channel of the trunk, head or arms. */
export const mix = (c, v) => { P[c] = v; };
/** Add to a channel (small life on top of what is there). */
export const add = (c, v) => { P[c] += v; };
/** Set a channel of the lower body. */
export const low = (c, v) => { P[c] += (v - P[c]) * L; };

/** Feet apart, one behind the other, knees soft: a stable working stance (right foot back). */
export function stance(back, front, drop, wide = 0.03) {
  low(CH.fRz, -back); low(CH.fLz, front); low(CH.fRx, wide); low(CH.fLx, wide); low(CH.fRyaw, 0.4); low(CH.fLyaw, 0.12); low(CH.hipY, -drop); low(CH.fRy, 0); low(CH.fLy, 0);
}
/** Both feet side by side. */
export function level(wide = 0.0, drop = 0, yaw = 0.14) {
  for (const f of [CH.fLx, CH.fRx]) { low(f, wide); low(f + 1, 0); low(f + 2, 0); low(f + 3, 0); low(f + 4, yaw); }
  low(CH.hipY, -drop); low(CH.hipX, 0); low(CH.hipZ, 0); low(CH.hipRx, 0); low(CH.hipRy, 0); low(CH.hipRz, 0);
}

// How the body brings the hands to a height: on one knee at the floor, bent over at the waist, upright at the chest, on
// the toes at the top. Arms are only 0.44 m long, so the body does the work, as it does in a real workshop.
const AT = [0.12, 0.35, 0.55, 0.75, 1.0, 1.2, 1.32];
const POSTURE = {
  hipY: [-0.264, -0.224, -0.17, -0.07, -0.022, -0.012, 0.03],
  hipRx: [0.42, 0.3, 0.3, 0.26, 0.05, 0.05, 0.05],
  spRx: [0.68, 0.46, 0.38, 0.27, 0.13, 0.1, 0.09],
  hipZ: [0.0, -0.02, -0.07, -0.07, -0.02, 0.04, 0.07],
  headRx: [-0.48, -0.42, -0.38, -0.34, -0.1, -0.22, -0.34],
  kneel: [1, 1, 0.3, 0, 0, 0, 0],
  toes: [0, 0, 0, 0, 0, 0.05, 0.42],
  z: [0.4, 0.42, 0.44, 0.44, 0.425, 0.35, 0.29],
};
export const H_MIN = AT[0];
function at(row, h) {
  if (h <= AT[0]) return row[0];
  let i = 1; while (i < AT.length - 1 && AT[i] < h) i++;
  return lerp(row[i - 1], row[i], ramp(h, AT[i - 1], AT[i]));
}
/** How far ahead of the feet's middle the hands work at height h (metres). */
export const handsZ = (h) => at(POSTURE.z, h / TALL) * ARM;
/** Whole-body posture for work at height h (already in standard-adult metres). */
export function posture(h, wide = 0.03) {
  h /= TALL;
  const k = at(POSTURE.kneel, h), t = at(POSTURE.toes, h);
  low(CH.fRz, -(0.1 + 0.17 * k) * LEG); low(CH.fLz, (0.07 + 0.11 * k) * LEG); low(CH.fRx, wide + 0.02 * k); low(CH.fLx, wide + 0.03 * k); low(CH.fRyaw, lerp(0.4, 0.1, k)); low(CH.fLyaw, 0.12);
  low(CH.fRy, 0.014 * k); low(CH.fLy, 0); low(CH.fRpitch, Math.max(1.12 * k, t)); low(CH.fLpitch, t); low(CH.kneeOut, 0.12 * k);
  low(CH.hipY, at(POSTURE.hipY, h) * LEG); low(CH.hipZ, at(POSTURE.hipZ, h)); low(CH.hipRx, at(POSTURE.hipRx, h)); low(CH.hipX, 0); low(CH.hipRy, 0); low(CH.hipRz, 0);
  mix(CH.spRx, at(POSTURE.spRx, h)); mix(CH.spRy, 0); mix(CH.spRz, 0); mix(CH.headRx, at(POSTURE.headRx, h)); mix(CH.headRy, 0); mix(CH.headRz, 0);
}

/**
 * Blend pose Q (with pulls ql, qr) into pose P (pulls pl, pr), k = 0..1. Feet that change place do it as steps, the left
 * one first, instead of gliding over the floor; legs 0..1 as in begin(). feet: a weight of their own (-1: none).
 */
const FL = CH.fLx, FR = CH.fRx;
export function blend(P, pl, pr, Q, ql, qr, k, legs, feet = -1) {
  if (k <= 0) return;
  if (k >= 1) { P.set(Q); pl.copy(ql); pr.copy(qr); return; }
  const kl = feet >= 0 ? feet : lerp(k, ramp(k, 0, 0.6), legs), kr = feet >= 0 ? feet : lerp(k, ramp(k, 0.4, 1), legs);
  const dl = Math.hypot(Q[FL] - P[FL], Q[FL + 2] - P[FL + 2]), dr = Math.hypot(Q[FR] - P[FR], Q[FR + 2] - P[FR + 2]);
  for (let i = 0; i < NCH; i++) P[i] += (Q[i] - P[i]) * (i >= FL && i < FL + 5 ? kl : i >= FR && i < FR + 5 ? kr : k);
  P[FL + 1] += Math.sin(Math.PI * kl) * clamp(dl * 0.4, 0, 0.05) * legs;
  P[FR + 1] += Math.sin(Math.PI * kr) * clamp(dr * 0.4, 0, 0.05) * legs;
  pl.mix(ql, k); pr.mix(qr, k);
}
