// The jobs of the garage and the paint shop, one movement each. Same form as in acts.js. c.h: the height the hands work at.
import { CH } from './rig.js';
import { lerp, ramp } from './util.js';
import { add, handsZ, low, mix, posture, stance } from './pose.js';

const TAU = Math.PI * 2, Q = Math.PI / 4;
/** 0..1..0: in between a and b, out between c and d. */
const pulse = (u, a, b, c, d) => ramp(u, a, b) * (1 - ramp(u, c, d));
/** A tool that stands in the work itself (not in a hand): centre x, y, z, turned about z. */
function place(r, x, y, z, turn = 0) { r.place.x = x; r.place.y = y; r.place.z = z; r.place.turn = turn; }

export const PUSH_Z = 0.44;                               // pushing: this far ahead of the group are the palms
export const CROSS_R = 0.135;                             // hands on the arms of the wheel wrench
export const WORK = {
  /** Wheel nuts with a four-way wheel wrench: both hands pull it a quarter round, let go, take the next two arms. */
  tyre(r, T, c) {
    const h = c.h ?? 0.27, z = handsZ(h), u = (T / 1.05) % 1, pull = ramp(u, 0.05, 0.55), n = Math.floor(T / 1.05) % 4;
    // the wrench rests at a quarter turn while the hands go back one after the other: one of them always holds it
    const fr = lerp(-Q, Q, pull * (1 - ramp(u, 0.58, 0.76))), fl = lerp(-Q, Q, pull * (1 - ramp(u, 0.78, 0.96)));
    const or = 0.05 * Math.sin(Math.PI * ramp(u, 0.58, 0.76)), ol = 0.05 * Math.sin(Math.PI * ramp(u, 0.78, 0.96));
    const cr = Math.cos(fr), sr = Math.sin(fr), cl = Math.cos(fl), sl = Math.sin(fl);
    r.reachR.to(1, -cr * CROSS_R, h - sr * CROSS_R, z - or, cr, sr, 0, 0, -0.35, 1, -0.9, -0.6, -0.3);
    r.reachL.to(c.free, cl * CROSS_R, h + sl * CROSS_R, z - ol, -cl, -sl, 0, 0, -0.35, 1, 0.9, -0.6, -0.3);
    place(r, 0, h, z, lerp(-Q, Q, pull));
    r.tip.set(0, h, z + 0.1);
    posture(h);
    const k = pull * (1 - ramp(u, 0.6, 0.96));
    add(CH.spRz, 0.13 * (k - 0.4)); add(CH.spRy, -0.1 * (k - 0.5)); add(CH.headRz, -0.08 * (k - 0.5)); low(CH.hipX, -0.025 * (k - 0.4));
    if (n === 3) add(CH.headRy, 0.3 * pulse(u, 0.1, 0.4, 0.7, 1));                  // a glance at the next nut
  },
  /** Under the raised car's edge: the drain plug is turned from below, the other hand steadies, eyes up. */
  drain(r, T, c) {
    const h = c.h ?? 1.02, z = handsZ(h) + 0.03, u = (T / 1.05) % 1, k = ramp(u, 0.05, 0.5) * (1 - ramp(u, 0.58, 0.95)), a = 0.15 + 1.15 * k;
    const x = -0.2 * Math.cos(a), dz = -0.2 * Math.sin(a);
    r.reachR.to(1, x, h - 0.012, z + dz, -x, 0.06, -dz, 0.25, 1, 0.5, -1, -0.6, -0.1);
    r.reachL.to(c.free, 0.13, h - 0.03 + 0.01 * k, z - 0.05, -1, 0, 0.1, 0, 1, 0.35, 0.9, -0.7, 0);
    r.tip.set(0, h, z);
    posture(h);
    const deep = ramp(h, 1.2, 0.95);
    low(CH.hipY, -0.012 - 0.14 * deep); low(CH.hipZ, 0.02); low(CH.hipRx, 0.02 + 0.08 * deep); low(CH.fRz, -0.13); low(CH.fLz, 0.1); add(CH.spRx, 0.06 + 0.04 * k); mix(CH.spRy, 0.12 - 0.2 * k); mix(CH.headRx, -0.3 - 0.42 * deep); add(CH.headRz, 0.1); add(CH.headRy, -0.05 + 0.1 * k);
  },
  /** Fresh oil from a can: up to the filler, a slow steady tilt, back upright, a look at the level. */
  pour(r, T, c) {
    const h = Math.min(c.h ?? 0.72, 1.0), u = (T / 3.6) % 1, k = pulse(u, 0.06, 0.26, 0.68, 0.84), a = 0.05 + 1.3 * k + 0.05 * Math.sin(T * 5) * k;
    const co = Math.cos(a), s = Math.sin(a), z = handsZ(h) - 0.13 - 0.03 * k, y = h + 0.1 + 0.1 * k;
    r.reachR.to(1, -0.02, y, z, 0, co, s, 0, -s, co, -1, -0.35, -0.3);                       // thumb = the can's top, fingers = its front
    r.reachL.to(c.free, 0.055, y - 0.1 * co - 0.1 * s, z - 0.1 * s + 0.1 * co, -0.75, 0.2 * co, 0.3, -0.5, 0.5 * co, 0.6, 0.9, -0.7, -0.2);
    r.tip.set(-0.02, h, handsZ(h) + 0.06);
    posture(h + 0.1);
    add(CH.spRy, 0.05); add(CH.headRz, -0.16 * k); add(CH.headRx, 0.1 * (1 - k)); add(CH.spRz, 0.03 * k);
  },
  /** Bent over the bay: red clamp on, black clamp on, a wriggle on each until it sits. */
  battery(r, T, c) {
    const h = Math.min(c.h ?? 0.64, 1.02), z = handsZ(h) + 0.02, u = (T / 2.8) % 1, a = 1 - pulse(u, 0.0, 0.1, 0.12, 0.26), b = 1 - pulse(u, 0.42, 0.54, 0.58, 0.7);
    const wa = Math.sin(T * 17) * 0.12 * pulse(u, 0.24, 0.28, 0.38, 0.44), wb = Math.sin(T * 17) * 0.12 * pulse(u, 0.68, 0.72, 0.84, 0.9);
    r.reachR.to(1, -0.085, h + 0.1 + 0.11 * (1 - a), z - 0.03 - 0.05 * (1 - a), 0.55 + wa, 0.1, 0.8, 0.1, -1, 0.25, -0.9, -0.25, -0.5);
    r.reachL.to(c.free, 0.085, h + 0.1 + 0.11 * (1 - b), z - 0.03 - 0.05 * (1 - b), -0.55 + wb, 0.1, 0.8, -0.1, -1, 0.25, 0.9, -0.25, -0.5);
    r.tip.set(u < 0.5 ? -0.085 : 0.085, h, z);
    posture(h + 0.08);
    add(CH.headRy, 0.12 * (ramp(u, 0.4, 0.55) - ramp(u, 0.9, 1)) * 2 - 0.12); add(CH.spRz, 0.05 * (a - b)); add(CH.spRx, 0.05 * Math.max(a * (u < 0.45 ? 1 : 0), b * (u >= 0.45 ? 1 : 0)));
  },
  /** Leaning into the bay with a wrench; every few seconds up again and the back of the hand over the forehead. */
  engine(r, T, c) {
    const h = Math.min(c.h ?? 0.66, 1.1), t = T % 6, wipe = pulse(t, 4.1, 4.55, 5.35, 5.8), v = (t / 0.82) % 1, k = ramp(v, 0.05, 0.5) * (1 - ramp(v, 0.58, 0.95)) * (1 - wipe);
    const a = 0.1 + 1.1 * k, z = handsZ(h) + 0.03, x = -0.2 * Math.cos(a), dz = -0.2 * Math.sin(a), p = r.p, hy = lerp(h, 1.02, wipe);
    r.reachR.to(1, lerp(x, -0.2, wipe), lerp(h + 0.03, p.t(0.72), wipe), lerp(z + dz, 0.24, wipe), lerp(-x, 0.25, wipe), lerp(-0.08, 0.9, wipe), lerp(-dz, 0.4, wipe), 0.3, -1 + wipe, 0.6, -1, lerp(0.1, -0.7, wipe), -0.4);
    const s = Math.sin((t - 4.5) * 6.5) * 0.07 * wipe, kh = p.headH / 0.227;
    r.reachL.to(c.free, lerp(0.17, (0.09 + s) * kh, wipe), lerp(h - 0.01, p.headC + 0.03 * kh, wipe), lerp(z - 0.09, 0.25 * kh, wipe), lerp(-0.9, 0.1, wipe), lerp(0, 0.45, wipe), lerp(0.4, -0.7, wipe), lerp(-0.2, -1, wipe), lerp(-1, 0.25, wipe), lerp(0.3, 0.2, wipe), 1, lerp(0.05, -0.1, wipe), -0.2);
    r.tip.set(0, h, z);
    posture(hy);
    add(CH.spRy, (0.1 - 0.22 * k) * (1 - wipe)); add(CH.spRx, 0.05 * k); add(CH.headRx, -0.12 * wipe); add(CH.headRy, 0.08 * wipe + (0.05 - 0.1 * k) * (1 - wipe)); add(CH.spRz, 0.05 * k);
  },
  /** Rubbing down with a block: short quick strokes that wander along the panel, then a look with the flat of the hand. */
  sand(r, T, c) {
    const h = c.h ?? 0.8, z = handsZ(h) - 0.035, t = T % 4.2, feel = pulse(t, 3.0, 3.3, 3.8, 4.1), s = Math.sin(T * 15) * 0.055 * (1 - feel), wx = Math.sin(T * 1.1) * 0.08, wy = Math.sin(T * 0.8) * 0.05;
    r.reachR.to(1, -0.09 + s + wx - 0.05 * feel, h + wy - 0.1 * feel, z - 0.06 * feel, 1, 0, 0, -0.1, 1, 0.12, -0.9, -0.5, -0.2);
    r.reachL.to(c.free, 0.15 - Math.sin(t * 5) * 0.09 * feel, h + 0.03 + wy * 0.5, z - 0.01, -1, 0.1, 0, 0.1, 1, 0.3, 0.9, -0.6, -0.2);
    r.tip.set(-0.09 + wx, h + wy, z + 0.05);
    posture(h, 0.04);
    low(CH.hipX, 0.3 * wx); add(CH.spRy, 0.08 + s * 0.8 + wx * 0.5); add(CH.spRz, -s * 0.35); add(CH.headRz, 0.14 * feel); add(CH.headRx, 0.06 * feel);
  },
  /** Touching up a spot of paint: nose close to it, three fine strokes, a dip in the little pot. */
  touchUp(r, T, c) {
    const h = c.h ?? 0.8, z = handsZ(h) - 0.1, u = (T / 3.4) % 1, dip = pulse(u, 0.68, 0.78, 0.85, 0.96), w = Math.min(1, u / 0.66), st = Math.sin(w * TAU * 3) * (1 - dip);
    const px = 0.13, py = h - 0.16, pz = z - 0.06;
    r.reachR.to(1, lerp(-0.07 + 0.05 * st, px - 0.06, dip), lerp(h - 0.02 - 0.03 * w, py + 0.15 + 0.02 * Math.sin(T * 11), dip), lerp(z, pz, dip), lerp(0.25, 0.3, dip), lerp(0.45, -1, dip), lerp(1, 0.1, dip), lerp(0.5, 1, dip), lerp(-0.6, 0, dip), 0.35, -0.9, -0.7, -0.2);
    r.reachL.to(c.free, px, py, pz, -0.2, 1, 0.1, -1, 0, 0.6, 0.9, -0.6, -0.3);
    r.tip.set(-0.05, h, z + 0.12);
    posture(h);
    add(CH.spRx, 0.09 * (1 - dip)); add(CH.headRz, -0.12 * (1 - dip)); add(CH.headRy, 0.22 * dip); add(CH.headRx, 0.05); add(CH.spRy, 0.04);
  },
  /** Pushing a car: both palms on the panel, the whole body leaning into it, one leg far back. Standing still it heaves; when the thing rolls the legs walk on. */
  push(r, T, c) {
    const h = c.h ?? 0.72, z = PUSH_Z, go = 1 - c.legs, u = (T / 1.15) % 1, k = pulse(u, 0.04, 0.34, 0.6, 0.96) * c.legs, w = Math.sin(T * 9) * 0.012 * k;
    r.reachR.to(1, -0.17, h, z, 1, 0.15, 0, 0, -0.2, 1, -0.9, -0.55, -0.35);
    r.reachL.to(c.free, 0.17, h, z, -1, 0.15, 0, 0, -0.2, 1, 0.9, -0.55, -0.35);
    r.tip.set(0, h, z);
    stance(0.34, -0.03, 0.075 - 0.02 * k, 0.03);
    low(CH.fRpitch, 0.55); low(CH.fLpitch, 0); low(CH.hipZ, -0.06 + 0.055 * k); low(CH.hipX, w); low(CH.hipRx, 0.34); low(CH.hipRy, 0); low(CH.hipRz, 0);
    // rolling: the steps stay the gait's, but behind the body, which hangs forward between the hands and the feet
    add(CH.fLz, -0.17 * go); add(CH.fRz, -0.17 * go); add(CH.hipZ, -0.05 * go); add(CH.hipY, -0.045 * go); add(CH.hipRx, 0.3 * go);
    mix(CH.spRx, 0.36 + 0.07 * k); mix(CH.spRy, 0); add(CH.spRz, w); mix(CH.headRx, -0.42 + 0.3 * k); mix(CH.headRy, 0); mix(CH.headRz, w * 2);
  },
};
