// One-shots with contact: hands go to a place, take or leave something there, come back. t = seconds since the start.
// Each entry: dur, in / out (seconds of blending), touch / release (when the hands are on it / let go) and fn(r, t, c),
// which writes over the pose that is already there. both: both hands stay on the carried stack. c.o: options, c.one: the
// left hand held a stack when it began, c.legs, c.free, c.h: height or null.
// r.load: how far the carried stack is moved from its place while the hands take it along (y, z).
import { CH } from './rig.js';
import { LOOPS, sample } from './clips.js';
import { clamp, lerp, ramp } from './util.js';
import { add, handsZ, level, low, mix, posture } from './pose.js';
import { PLAY_SHOTS } from './shots-play.js';

const pulse = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const NECK = 0.95, HOLD_Y = 0.914, HOLD_Z = 0.345;        // hands under the stack at the chest

/** Both hands (or the right one alone while the left holds a stack) at a height ahead, palms towards each other from below. */
function grasp(r, c, y, z, gap = 0.13) {
  const one = c.one;
  r.reachR.to(1, one ? -0.05 : -gap, y, z, -0.8, 0.3, 0.4, one ? 0.1 : 0.5, 0, 1, -0.8, -0.9, -0.3);
  if (!one) r.reachL.to(1, gap, y, z, 0.8, 0.3, 0.4, -0.5, 0, 1, 0.8, -0.9, -0.3);
}
/** Bend down with both feet where they are (no time to kneel). */
function stoop(h) {
  posture(h, 0.045);
  low(CH.fRz, -0.05); low(CH.fLz, 0.05); low(CH.fRpitch, 0.35 * ramp(h, 0.5, 0.2)); low(CH.fLpitch, 0.12 * ramp(h, 0.5, 0.2)); low(CH.kneeOut, 0.35 * ramp(h, 0.7, 0.35)); low(CH.fRyaw, 0.3); low(CH.fLyaw, 0.25);
}
const hipHand = (r, s, w = 1) => (s > 0 ? r.reachL : r.reachR).to(w, s * 0.215 * r.p.girth, r.p.t(0.63), 0.03, s * 0.1, 0.35, 1, -s * 0.55, -0.75, 0, s, 0.05, -0.45);
/** Local direction of the thing to show: opts.at (world point, worked out by person.js into c.dir) or opts.yaw. */
const dirOf = (c) => c.dir ?? { yaw: c.o.yaw ?? -0.9, pitch: c.o.pitch ?? 0 };

export const CONTACT = {
  /** Take something off a shelf (opts.height) and bring it to the chest. With a stack in the arms: the right hand only. */
  pick: { dur: 0.66, in: 0.2, out: 0.18, touch: 0.25, height: 0.8, fn(r, t, c) {
    const h = c.h ?? 0.8, k = ramp(t, 0.28, 0.58), y = lerp(h, c.one ? h + 0.12 : HOLD_Y, k), z = lerp(handsZ(h) + 0.03, HOLD_Z, k), go = ramp(t, 0, 0.26);
    stoop(lerp(NECK, h, go * (1 - k)));
    grasp(r, c, y, z);
  } },
  /** Set something down at opts.height. The stack goes down with the hands. */
  putDown: { both: true, dur: 0.65, in: 0.14, out: 0.2, touch: 0, release: 0.32, height: 0.5, fn(r, t, c) {
    const h = c.h ?? 0.5, k = ramp(t, 0.02, 0.3) * (1 - ramp(t, 0.36, 0.62)), y = lerp(HOLD_Y, h, k), z = lerp(HOLD_Z, handsZ(h) + 0.02, k);
    stoop(lerp(NECK, h, k));
    grasp(r, { one: false }, y, z, 0.14);
    r.load.set(0, y - HOLD_Y, z - HOLD_Z);
  } },
  /** Pass something into the car or over a counter: a step of the body forward, arms out, let go. */
  handOver: { both: true, dur: 0.66, in: 0.12, out: 0.2, touch: 0, release: 0.28, height: 0.95, fn(r, t, c) {
    const h = Math.max(0.6, c.h ?? 0.95), k = ramp(t, 0.02, 0.28) * (1 - ramp(t, 0.34, 0.64)), y = lerp(HOLD_Y, h, k), z = lerp(HOLD_Z, handsZ(h) + 0.09, k);
    stoop(lerp(NECK, h, k));
    low(CH.hipZ, 0.05 * k); add(CH.spRx, 0.16 * k); add(CH.headRx, -0.1 * k);
    grasp(r, { one: false }, y, z, 0.14);
    r.load.set(0, y - HOLD_Y, z - HOLD_Z);
  } },
  /** Into the scrap bin: swing back to the hip, heave, let go at the top. */
  throwBin: { both: true, dur: 0.8, in: 0.14, out: 0.22, touch: 0, release: 0.4, fn(r, t, c) {
    const back = pulse(t, 0.02, 0.2, 0.24, 0.38), up = ramp(t, 0.24, 0.4), end = ramp(t, 0.5, 0.78), y = HOLD_Y - 0.2 * back + 0.24 * up * (1 - end), z = HOLD_Z - 0.09 * back + 0.09 * up * (1 - end), x = -0.09 * back;
    low(CH.fRz, -0.12); low(CH.fLz, 0.09); low(CH.fRyaw, 0.4); low(CH.fRy, 0); low(CH.fLy, 0); low(CH.fRpitch, 0.55 * up * (1 - end)); low(CH.hipY, -0.03 - 0.06 * back + 0.045 * up * (1 - end)); low(CH.hipZ, -0.05 * back + 0.06 * up * (1 - end));
    mix(CH.spRx, 0.08 + 0.2 * back + 0.04 * up * (1 - end)); mix(CH.spRy, -0.42 * back + 0.1 * up * (1 - end)); mix(CH.headRx, -0.05 - 0.05 * up); mix(CH.headRy, 0.2 * back);
    r.reachR.to(1, x - 0.14, y, z, -0.8, 0.3, 0.4, 0.5, 0.4 * up, 1, -0.8, -0.9, -0.3);
    r.reachL.to(1, x + 0.14, y, z, 0.8, 0.3, 0.4, -0.5, 0.4 * up, 1, 0.8, -0.9, -0.3);
    r.load.set(x, y - HOLD_Y, z - HOLD_Z);
  } },
  /** Snatch the money from the pile (opts.height) and into the pocket. Works on the run. */
  grabCash: { dur: 0.7, in: 0.22, out: 0.18, touch: 0.28, height: 0.35, fn(r, t, c) {
    const h = c.h ?? 0.35, k = ramp(t, 0, 0.28), b = ramp(t, 0.3, 0.56), y = lerp(h, r.p.t(0.62), b), low1 = k * (1 - b);
    if (c.legs > 0.5) stoop(lerp(NECK, Math.min(NECK, h + 0.2), low1)); else mix(CH.spRx, lerp(0.12, 0.55, low1 * ramp(h, 0.9, 0.4)));
    add(CH.spRy, 0.22 * low1);
    r.reachR.to(1, lerp(0.02, -0.2 * r.p.girth, b), y, lerp(handsZ(h), 0.11, b), 0.6, 0.2, 0.7, lerp(0.3, 0.25, b), lerp(-0.5, -1, b), lerp(1, -0.1, b), -1, -0.2, -0.5);
  } },
  /** Push a door open with the flat right hand (opts.side 'L' = the left one) and walk on through it. */
  pushDoor: { dur: 0.95, in: 0.17, out: 0.25, touch: 0.17, release: 0.66, fn(r, t, c) {
    const s = c.o.side === 'L' ? 1 : -1, k = ramp(t, 0.0, 0.17), g = ramp(t, 0.17, 0.62), away = ramp(t, 0.62, 0.9), y = r.p.t(0.95);
    (s > 0 ? r.reachL : r.reachR).to(1 - away, s * (0.12 + 0.16 * g), y, lerp(0.33, 0.4, k) - 0.1 * g, -s, 0.35 * g, 0, 0, 1, 0.1 + 0.2 * g, s, -0.55, -0.25);
    add(CH.spRx, 0.14 * k * (1 - g)); add(CH.spRy, -s * 0.2 * k * (1 - away)); add(CH.headRy, s * 0.14 * k * (1 - away)); low(CH.hipZ, 0.03 * k * (1 - g));
  } },
  /** A look at the watch on the left wrist, a small sigh. */
  checkWatch: { dur: 1.8, in: 0.2, out: 0.3, touch: 0.35, fn(r, t, c) {
    const p = r.p, k = ramp(t, 0.02, 0.3), tap = pulse(t, 0.7, 0.8, 1.2, 1.35), sigh = pulse(t, 1.15, 1.35, 1.5, 1.75);
    r.reachL.to(c.free, -0.03, p.t(0.93), 0.285, 0.0, -0.25, 1, -1, 0.05, 0.1, 0.9, -0.35, 0.1);
    r.reachR.to(tap, -0.07, p.t(0.985), 0.3, 0.3, 0.7, -0.3, 0.8, -0.5, 0, -0.9, -0.6, 0);
    add(CH.spRx, 0.05 * k + 0.06 * sigh); mix(CH.headRx, 0.3 * k - 0.35 * sigh); mix(CH.headRy, -0.05 + 0.2 * Math.sin(t * 9) * sigh); mix(CH.headRz, 0.06 * k);
    r.feel = -0.35 * sigh;
  } },
  /** Point at something: opts.at = a world point, or opts.yaw (to the left) and opts.pitch. The nearer arm, eyes along it. */
  pointAt: { dur: 1.6, in: 0.24, out: 0.28, touch: 0.32, fn(r, t, c) {
    const d = dirOf(c), s = d.yaw > 0.15 ? 1 : -1, p = r.p, jab = 0.012 * Math.sin(Math.max(0, t - 0.35) * 14) * pulse(t, 0.35, 0.45, 0.8, 1), turn = clamp(d.yaw - s * 0.5, -0.5, 0.5), a = clamp(d.yaw - turn, -1.7, 1.7);
    mix(CH.spRy, turn); mix(CH.spRx, 0.03); mix(CH.headRy, clamp(d.yaw - turn, -1, 1)); mix(CH.headRx, clamp(-d.pitch * 0.8, -0.4, 0.5)); mix(CH.headRz, 0);
    const cp = Math.cos(d.pitch), dx = Math.sin(a + turn) * cp, dy = Math.sin(d.pitch), dz = Math.cos(a + turn) * cp, l = p.upper + p.fore + p.palm - 0.015 + jab;
    (s > 0 ? r.reachL : r.reachR).to(1, s * p.shX * Math.cos(turn) + dx * l, p.shY + dy * l, -s * p.shX * Math.sin(turn) + dz * l, 0, 1, 0.05, dx, dy, dz, s, -0.5, -0.2);
    hipHand(r, -s, c.free);
    low(CH.hipRy, turn * 0.25);
  } },
  /** This way, please: a small bow, the open hand sweeps to the side (opts.yaw or opts.at) and stays there. */
  pointWay: { dur: 2.0, in: 0.24, out: 0.35, touch: 0.6, fn(r, t, c) {
    const d = dirOf(c), s = d.yaw > 0 ? 1 : -1, k = ramp(t, 0.12, 0.58), bow = pulse(t, 0.05, 0.4, 0.7, 1.1), a = lerp(0, clamp(Math.abs(d.yaw), 0.5, 1.6), k), l = lerp(0.24, 0.36, k), R = s > 0 ? r.reachL : r.reachR, O = s > 0 ? r.reachR : r.reachL, p = r.p;
    R.to(1, s * (p.shX * k + Math.sin(a) * l), p.t(0.83 + 0.03 * k), 0.03 + Math.cos(a) * l, s * Math.cos(a), 0.45, -Math.sin(a), s * Math.sin(a), 0.12, Math.cos(a), s * 0.6, -1, -0.4);
    O.to(1, s * 0.02, p.t(0.7), 0.225, s * 0.2, 0.9, 0.1, s, 0, 0.1, -s * 0.9, -0.7, 0);
    level(0); low(CH.hipRx, 0.13 * bow); mix(CH.spRx, 0.02 + 0.24 * bow); mix(CH.spRy, s * 0.22 * k); mix(CH.headRy, s * 0.55 * k * (1 - 0.7 * pulse(t, 1.0, 1.2, 1.5, 1.8))); mix(CH.headRx, -0.12 + 0.08 * bow); mix(CH.headRz, -s * 0.08 * k); mix(CH.spRz, 0);
    r.feel = 0.8;
  } },
  /** Hand to the brow, held straight, cut down. */
  salute: { dur: 1.5, in: 0.2, out: 0.2, touch: 0.24, fn(r, t, c) {
    const p = r.p, k = p.headH / 0.227, up = ramp(t, 0, 0.22) * (1 - ramp(t, 1.12, 1.32)), over = 0.015 * Math.sin(Math.min(1, t / 0.3) * Math.PI);
    r.reachR.to(1, lerp(-0.27, -0.185 * k, up), lerp(p.t(0.6), p.headC + 0.085 * k + over, up), lerp(0.03, 0.175 * k, up), lerp(0.1, -0.1, up), lerp(0, -0.45, up), lerp(1, 0.7, up), lerp(0, 0.85, up), lerp(-1, 0.5, up), lerp(0, 0.1, up), -1, lerp(-0.4, 0.05, up), -0.05);
    level(-0.025); low(CH.hipY, 0.004); mix(CH.spRx, -0.06); mix(CH.spRy, 0); mix(CH.spRz, 0); mix(CH.headRx, -0.12); mix(CH.headRy, 0); mix(CH.headRz, -0.03);
    r.feel = 0.45;
  } },
  /** A thoughtful look closer at opts.height: bent down with a hand on the knee, chin in hand; opts.up: from a crouch up below the raised car. */
  lookCloser: { dur: 2.2, in: 0.28, out: 0.35, touch: 0.45, height: 0.4, fn(r, t, c) {
    const p = r.p, up = c.o.up ? 1 : 0, h = c.h ?? 0.4, d = up ? 0.7 : ramp(h, 1.0, 0.35), chin = pulse(t, 0.8, 1.05, 2.2, 2.3), tilt = 0.17 * Math.sin(Math.max(0, t - 0.3) * 3.4), k = p.headH / 0.227;
    low(CH.fRz, -0.09); low(CH.fLz, 0.09); low(CH.fRx, 0.03); low(CH.fLx, 0.04); low(CH.fRy, 0); low(CH.fLy, 0); low(CH.fRyaw, 0.35); low(CH.fLyaw, 0.1);
    low(CH.hipY, -0.13 * d); low(CH.hipZ, lerp(-0.09 * d, -0.02, up)); low(CH.hipRx, lerp(0.52 * d, 0.22, up)); low(CH.hipX, 0);
    mix(CH.spRx, lerp(0.1 + 0.36 * d, 0.16, up)); mix(CH.spRy, 0.06); mix(CH.spRz, 0.03); mix(CH.headRx, lerp(-0.42 * d, -0.55, up)); mix(CH.headRy, tilt * 0.8); mix(CH.headRz, tilt);
    // left hand on the left knee
    r.reachL.to(c.free, 0.13, 0.36 + (1 - d) * 0.12, 0.17, -1, 0.1, 0.2, -0.1, -0.5, 1, 1, 0, -0.5);
    // the right one on its knee, then to the chin (the head leans forward: its place comes from the chest)
    const cz = lerp(0.36 * d + 0.16, 0.24, up), cy = p.headC - lerp(0.26 * d, 0.03, up) - 0.2 * k;
    r.reachR.to(1, lerp(-0.12, -0.03, chin), lerp(0.34 + (1 - d) * 0.12, cy, chin), lerp(0.06, cz, chin), lerp(1, 0.6, chin), lerp(0.1, 0.8, chin), 0.2, 0.1, lerp(-0.5, 0.7, chin), lerp(1, 0.1, chin), -1, -0.6, -0.3);
  } },
  /** Hands together in the air, beside the faces. The other one stands 0.62 m ahead and 0.4 m to the right, looks this way and plays it at the same moment. */
  highFive: { dur: 1.0, in: 0.17, out: 0.24, touch: 0.34, fn(r, t, c) {
    const p = r.p, k = ramp(t, 0.2, 0.34), wind = ramp(t, 0, 0.2), b = pulse(t, 0.34, 0.42, 0.55, 0.8), y = lerp(p.t(1.08), 1.24, wind);
    r.reachR.to(1, lerp(-0.3, -0.2, k) - 0.03 * b, y, lerp(0.1, 0.31, k) - 0.06 * b, 1, 0.1, 0, 0, 1, 0.12, -1, -0.5, -0.1);
    low(CH.hipY, 0.012 * k); low(CH.fRpitch, 0.4 * k * (1 - b)); low(CH.hipZ, 0.04 * k); mix(CH.spRx, 0.04 + 0.06 * k); mix(CH.spRy, 0.1 * k - 0.16 * (1 - k)); mix(CH.headRx, -0.14); mix(CH.headRy, -0.3);
    r.feel = 1;
  } },
  /** Goodbye: a big wave, a nod with it. */
  goodbye: { dur: 1.9, in: 0.2, out: 0.3, fn(r, t, c) { sample(LOOPS.wave, t, r.pose, 1, 1, c.legs); r.reachR.clear(); if (c.free > 0.5) r.reachL.clear(); add(CH.headRx, 0.16 * pulse(t, 1.1, 1.3, 1.4, 1.6)); r.feel = 1; } },
  /** Casting: the rod back over the shoulder and forward; the line leaves at `release`. Over fishWait. */
  cast: { dur: 1.15, in: 0.2, out: 0.3, release: 0.62, fn(r, t, c) {
    const p = r.p, back = ramp(t, 0.02, 0.36) * (1 - ramp(t, 0.42, 0.64)), a = lerp(0.62, 2.0, back) - 0.25 * pulse(t, 0.55, 0.66, 0.7, 0.95), x = lerp(-0.05, -0.2, back), y = lerp(p.t(0.7), p.t(1.04), back), z = lerp(0.24, 0.16, back), dy = Math.sin(a), dz = Math.cos(a);
    r.reachR.to(1, x, y, z, 0, dy, dz, 0.9, -0.1, 0.35, -1, -0.4, -0.2);
    r.reachL.to(c.free, x + 0.05 * back, y + dy * lerp(0.15, -0.1, back), z + dz * 0.15 + 0.05 * back, 0, dy, dz, -0.9, -0.1, 0.35, 0.9, -0.6, 0.1);
    low(CH.fRz, -0.12); low(CH.fLz, 0.08); low(CH.fRyaw, 0.4); low(CH.hipZ, -0.05 * back + 0.03 * ramp(t, 0.42, 0.64)); mix(CH.spRx, 0.06 - 0.14 * back); mix(CH.spRy, -0.24 * back); mix(CH.headRx, -0.05); mix(CH.headRy, 0.18 * back);
  } },
  ...PLAY_SHOTS,
};
