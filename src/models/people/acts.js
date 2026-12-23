// Actions with contact: the hands are pulled to points in space, so a wrench turns round its bolt, the spray gun stays
// level and square to the panel and both hands sit under a carried stack. Heights are authored for the standard adult.
// Each act: (r = rig, P = pose, w = weight, T = seconds in the act, legs = weight for the lower body, free = weight of
// the left hand). They blend over whatever is in P.
import { CH } from './rig.js';
import { LOOPS, sample } from './clips.js';
import { lerp, ramp } from './util.js';

let P, W, LG;
const mix = (c, v) => { P[c] += (v - P[c]) * W; };
const low = (c, v) => { P[c] += (v - P[c]) * LG; };
const begin = (pose, w, legs) => { P = pose; W = w; LG = w * legs; };
/** Feet apart, one behind the other, knees soft: a stable working stance. */
function stance(back, front, drop, wide = 0.03) {
  low(CH.fRz, -back); low(CH.fLz, front); low(CH.fRx, wide); low(CH.fLx, wide); low(CH.fRyaw, 0.4); low(CH.fLyaw, 0.12); low(CH.hipY, -drop); low(CH.fRy, 0); low(CH.fLy, 0);
}

const WR = 0.2;                                          // fist to bolt along the wrench
export const ACTS = {
  /** Cranking a bolt in front of the chest: a slow strong pull, a quick ratchet back. */
  wrench(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    const u = (T / 0.92) % 1, pull = ramp(u, 0.04, 0.46), back = ramp(u, 0.56, 0.95), k = pull * (1 - back);       // 0 up .. 1 pulled down
    const a = 0.12 + 1.2 * k, by = r.p.t(1.1), bx = 0.03, bz = 0.37;
    const hx = bx - Math.cos(a) * WR, hy = by - Math.sin(a) * WR, hz = bz - 0.05;
    r.reachR.to(w, hx, hy, hz, bx - hx, by - hy, bz - hz, 0.35, 0.1, 1, -0.9, -0.55, -0.25);
    r.reachL.to(w * free, 0.15, r.p.t(1.0), 0.36, -1, 0.15, 0, 0, 1, 0.35, 0.9, -0.7, -0.2);
    stance(0.1, 0.07, 0.035 + 0.03 * k);
    low(CH.hipX, -0.02 * k); low(CH.hipRx, 0.05);
    mix(CH.spRx, 0.13 + 0.09 * k); mix(CH.spRy, 0.14 - 0.34 * k); mix(CH.spRz, 0.07 * k);
    mix(CH.headRx, 0.1 - 0.05 * k); mix(CH.headRy, -0.1 + 0.24 * k);
  },
  /** Long level strokes across the panel, the whole body swinging with the gun; the other hand on the hip. */
  spray(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    const s = Math.sin(T * 2.1), x = s * (1.15 - 0.15 * s * s), row = Math.sin(T * 0.7) * 0.07;
    r.reachR.to(w, -0.11 + 0.15 * x, r.p.t(0.97) + row, 0.36, 0, 1, 0, 0, 0, 1, -0.75, -0.8, -0.2);
    r.reachL.to(w * free, 0.215 * r.p.girth, r.p.t(0.63), 0.03, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45);
    stance(0.11, 0.08, 0.045 + 0.01 * Math.abs(x), 0.045);
    low(CH.hipX, 0.045 * x); low(CH.hipRy, 0.06 * x);
    mix(CH.spRx, 0.09); mix(CH.spRy, 0.1 * x + 0.06); mix(CH.spRz, -0.09 * x); mix(CH.headRy, 0.08 * x); mix(CH.headRx, 0.05 - row);
  },
  /** Round and round with a cloth on an upright panel, leaning on it with the other hand. */
  polish(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    const a = T * 5.4, c = Math.cos(a), s = Math.sin(a), big = 0.11;
    r.reachR.to(w, -0.12 + c * big, r.p.t(0.94) + s * big * 0.9, 0.365, 1, 0, 0, -0.1, 1, 0.12, -0.9, -0.6, -0.2);
    r.reachL.to(w * free, 0.2, r.p.t(1.0), 0.35, -1, 0.1, 0, 0.1, 1, 0.3, 0.9, -0.7, -0.2);
    stance(0.12, 0.09, 0.04 - 0.015 * s, 0.04);
    low(CH.hipX, 0.02 * c); low(CH.hipZ, 0.02); low(CH.hipRx, 0.08);
    mix(CH.spRx, 0.2 - 0.03 * s); mix(CH.spRy, 0.1 + 0.12 * c); mix(CH.spRz, -0.05 * c); mix(CH.headRx, -0.02); mix(CH.headRy, -0.12 - 0.05 * c);
  },
  /** A sandwich held in both hands: up, a bite, down, chew. */
  eat(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    const u = (T / 2.3) % 1, up = ramp(u, 0.04, 0.24) * (1 - ramp(u, 0.46, 0.66)), bite = ramp(u, 0.24, 0.32) * (1 - ramp(u, 0.36, 0.46));
    const chew = u > 0.44 && u < 0.98 ? Math.sin(T * 13) * 0.025 : 0, p = r.p, k = p.headH / 0.227;
    const y = lerp(p.t(0.79), p.headC - 0.135 * k, up), z = lerp(0.26, 0.272 - 0.02 * bite, up), x = 0.075;
    r.reachR.to(w, -x, y, z, 0, -0.25, 1, 0.75, 0.6, 0, -0.95, -0.7, -0.1);
    r.reachL.to(w * free, x, y, z, 0, -0.25, 1, -0.75, 0.6, 0, 0.95, -0.7, -0.1);
    mix(CH.spRx, 0.07 + 0.05 * up); mix(CH.headRx, 0.1 + 0.12 * bite - 0.05 * up + chew);
  },
  /** On the phone: at the right ear, elbow out, the other hand talks along. */
  phone(r, pose, w, T, legs, free, sit) {
    begin(pose, w, legs);
    const p = r.p, k = p.headH / 0.227, sway = Math.sin(T * 0.9);
    sample(LOOPS.talk, T, pose, w, free, 0);
    r.reachR.to(w, -0.262 * k, p.headC - 0.055 * k, 0.045 * k, 0, 0.35, -1, 0.05, 1, 0.3, -1, -0.45, 0.25);
    mix(CH.headRz, 0.13); mix(CH.headRy, 0.12 * sway); mix(CH.headRx, 0.03 + 0.04 * Math.sin(T * 2.3)); mix(CH.spRz, 0.05);
    if (!sit) { low(CH.hipX, 0.022 * sway); low(CH.hipRz, 0.035 * sway); }
  },
  /** Handheld radio: held up to the mouth to talk, then to the ear to listen. */
  radio(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    const p = r.p, k = p.headH / 0.227, u = (T / 3.2) % 1, ear = ramp(u, 0.56, 0.66) * (1 - ramp(u, 0.92, 1));
    const x = lerp(-0.1, -0.255, ear) * k, y = lerp(p.headC - 0.15 * k, p.headC - 0.05 * k, ear), z = lerp(0.29, 0.08, ear) * k;
    r.reachR.to(w, x, y, z, lerp(0.35, 0.0, ear), 0.9, lerp(-0.35, 0.3, ear), 0.7, lerp(0.2, 0.8, ear), lerp(-0.25, -0.2, ear), -1, -0.6, 0.1);
    r.reachL.to(w * free, 0.215 * p.girth, p.t(0.63), 0.03, 0.1, 0.35, 1, 0.55, -0.75, 0, 1, 0.05, -0.45);
    mix(CH.headRx, lerp(0.12 + 0.03 * Math.sin(T * 9), -0.02, ear)); mix(CH.headRz, 0.12 * ear); mix(CH.headRy, lerp(-0.08, 0.16, ear)); mix(CH.spRx, 0.04);
  },
  wave(r, pose, w, T, legs, free) {
    begin(pose, w, legs);
    sample(LOOPS.wave, T, pose, w, 1, legs);
  },
};

/** Both hands under the stack on the carry anchor at (0, y, z); one = 1: the left hand alone, under its middle. */
export function carryHands(r, w, wR, y, z, one) {
  r.reachR.to(wR, -0.15, y - 0.036, z - 0.055, -1, -0.05, 0.4, 0.4, 0, 1, -0.75, -1, -0.35);
  r.reachL.to(w, lerp(0.15, 0.02, one), y - 0.036, z - 0.055 * (1 - one), 1, -0.05, 0.4, -0.4, 0, 1, 0.75, -1, -0.35);
}

/** Sitting on a seat 0.44 m high whose front edge is near: legs over the edge, hands in the lap. */
export function sitPose(r, pose, w, T, idle) {
  begin(pose, w, 1);
  const p = r.p, hips = 0.505, drop = hips - 0.02 - p.shin * 0.97 - p.ankle, sw = Math.sin(T * 1.7) * 0.03, sw2 = Math.sin(T * 1.7 + 2.4) * 0.03;
  mix(CH.hipY, hips - p.hipY); mix(CH.hipZ, 0.13); mix(CH.hipX, 0); mix(CH.hipRx, -0.12); mix(CH.hipRy, 0); mix(CH.hipRz, 0);
  mix(CH.spRx, 0.1); mix(CH.spRy, 0.05 * Math.sin(T * 0.6)); mix(CH.spRz, 0); mix(CH.headRx, -0.03);
  const fz = 0.13 + p.thigh + 0.035, y = Math.max(0, drop);
  mix(CH.fLz, fz + sw); mix(CH.fRz, fz + sw2); mix(CH.fLy, y + Math.abs(sw) * 0.3); mix(CH.fRy, y + Math.abs(sw2) * 0.3);
  mix(CH.fLpitch, 0.12 - sw * 3); mix(CH.fRpitch, 0.12 - sw2 * 3); mix(CH.fLx, 0.012); mix(CH.fRx, 0.012); mix(CH.fLyaw, 0.14); mix(CH.fRyaw, 0.14);
  if (idle > 0.01) {
    r.reachR.to(w * idle, -0.1, p.t(0.62), 0.27, 1, 0, -0.25, 0.25, -0.1, 1, -0.8, -0.3, -0.5);
    r.reachL.to(w * idle, 0.1, p.t(0.62), 0.27, -1, 0, -0.25, -0.25, -0.1, 1, 0.8, -0.3, -0.5);
  }
}
/** Impatient: fists on the hips. */
export function akimbo(r, w) {
  const x = 0.215 * r.p.girth, y = r.p.t(0.63);
  r.reachR.to(w, -x, y, 0.03, -0.1, 0.35, 1, 0.55, -0.75, 0, -1, 0.05, -0.45);
  r.reachL.to(w, x, y, 0.03, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45);
}
