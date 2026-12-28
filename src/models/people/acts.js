// Looping actions with contact: the hands are pulled to points in space, so a wrench turns round its bolt, the spray gun
// stays level and square to the panel and both hands sit under a carried stack.
// Every act: (r = rig, T = seconds in the act, c = { legs, free, sit, h, o }) writes its FULL pose (person.js blends it):
//   legs  0..1 how much of the lower body it owns (0 while walking or seated)     free  0..1 the left hand is free (no stack)
//   h     the asked working height in metres or null = the usual one              o     the caller's options
import { CH } from './rig.js';
import { LOOPS, sample } from './clips.js';
import { lerp, ramp } from './util.js';
import { add, handsZ, low, mix, posture, stance } from './pose.js';
import { WORK } from './acts-work.js';
import { SOCIAL } from './acts-social.js';
import { PLAY } from './acts-play.js';

const WR = 0.2;                                          // fist to bolt along the wrench
export const ACTS = {
  /** Cranking a bolt in front of the chest: a slow strong pull, a quick ratchet back. */
  wrench(r, T, c) {
    const u = (T / 0.92) % 1, pull = ramp(u, 0.04, 0.46), back = ramp(u, 0.56, 0.95), k = pull * (1 - back);       // 0 up .. 1 pulled down
    const h = c.h, a = 0.12 + 1.2 * k, by = h ?? r.p.t(1.0), bx = 0.03, bz = h == null ? 0.41 : handsZ(h) - 0.01;
    const hx = bx - Math.cos(a) * WR, hy = by - Math.sin(a) * WR, hz = bz - 0.05;
    r.reachR.to(1, hx, hy, hz, bx - hx, by - hy, bz - hz, 0.35, 0.1, 1, -0.9, -0.55, -0.25);
    r.reachL.to(c.free, 0.17, by - 0.07, bz - 0.05, -1, 0.15, 0, 0, 1, 0.35, 0.9, -0.7, -0.2);
    r.tip.set(bx, by, bz);
    if (h == null) { stance(0.1, 0.07, 0.035 + 0.03 * k); low(CH.hipRx, 0.05); mix(CH.spRx, 0.13 + 0.09 * k); mix(CH.spRz, 0.07 * k); mix(CH.headRx, 0.1 - 0.05 * k); }
    else { posture(h - 0.06); add(CH.spRx, 0.06 * k); add(CH.spRz, 0.06 * k); }
    low(CH.hipX, -0.02 * k);
    mix(CH.spRy, 0.14 - 0.34 * k); mix(CH.headRy, -0.1 + 0.24 * k);
  },
  /** Long level strokes across the panel, the whole body swinging with the gun; the other hand on the hip. */
  spray(r, T, c) {
    const s = Math.sin(T * 2.1), x = s * (1.15 - 0.15 * s * s), row = Math.sin(T * 0.7) * 0.07, h = c.h, y = h ?? r.p.t(0.97), z = h == null ? 0.36 : handsZ(h) - 0.05;
    r.reachR.to(1, -0.11 + 0.15 * x, y + row, z, 0, 1, 0, 0, 0, 1, -0.75, -0.8, -0.2);
    const low1 = h == null ? 0 : ramp(h, 0.75, 0.5);                                   // on one knee the left hand rests on the other one
    r.reachL.to(c.free, lerp(0.215 * r.p.girth, 0.15, low1), lerp(r.p.t(0.63), 0.36, low1), lerp(0.03, 0.22, low1), lerp(0.1, -1, low1), 0.35, 1, -0.55, -0.75, low1, 1, 0.05, -0.45);
    if (h == null) { stance(0.11, 0.08, 0.045 + 0.01 * Math.abs(x), 0.045); mix(CH.spRx, 0.09); mix(CH.headRx, 0.05 - row); }
    else { posture(h, 0.045); add(CH.headRx, -row); }
    low(CH.hipX, 0.045 * x); low(CH.hipRy, 0.06 * x);
    mix(CH.spRy, 0.1 * x + 0.06); mix(CH.spRz, -0.09 * x); mix(CH.headRy, 0.08 * x);
  },
  /** Round and round with a cloth on an upright panel, leaning on it with the other hand. */
  polish(r, T, c) {
    const a = T * 5.4, co = Math.cos(a), s = Math.sin(a), big = 0.11, h = c.h, y = h ?? r.p.t(0.94), z = h == null ? 0.365 : handsZ(h) - 0.05;
    r.reachR.to(1, -0.12 + co * big, y + s * big * 0.9, z, 1, 0, 0, -0.1, 1, 0.12, -0.9, -0.6, -0.2);
    r.reachL.to(c.free, 0.2, y + 0.06, z - 0.015, -1, 0.1, 0, 0.1, 1, 0.3, 0.9, -0.7, -0.2);
    if (h == null) { stance(0.12, 0.09, 0.04 - 0.015 * s, 0.04); low(CH.hipZ, 0.02); low(CH.hipRx, 0.08); mix(CH.spRx, 0.2 - 0.03 * s); mix(CH.headRx, -0.02); }
    else { posture(h, 0.04); add(CH.spRx, 0.04 - 0.03 * s); }
    low(CH.hipX, 0.02 * co);
    mix(CH.spRy, 0.1 + 0.12 * co); mix(CH.spRz, -0.05 * co); mix(CH.headRy, -0.12 - 0.05 * co);
  },
  /** A sandwich held in both hands: up, a bite, down, chew. */
  eat(r, T, c) {
    const u = (T / 2.3) % 1, up = ramp(u, 0.04, 0.24) * (1 - ramp(u, 0.46, 0.66)), bite = ramp(u, 0.24, 0.32) * (1 - ramp(u, 0.36, 0.46));
    const chew = u > 0.44 && u < 0.98 ? Math.sin(T * 13) * 0.025 : 0, p = r.p, k = p.headH / 0.227;
    const y = lerp(p.t(0.79), p.headC - 0.135 * k, up), z = lerp(0.26, 0.272 - 0.02 * bite, up), x = 0.075;
    r.reachR.to(1, -x, y, z, 0, -0.25, 1, 0.75, 0.6, 0, -0.95, -0.7, -0.1);
    r.reachL.to(c.free, x, y, z, 0, -0.25, 1, -0.75, 0.6, 0, 0.95, -0.7, -0.1);
    mix(CH.spRx, 0.07 + 0.05 * up); mix(CH.headRx, 0.1 + 0.12 * bite - 0.05 * up + chew);
  },
  /** On the phone: at the right ear, elbow out, the other hand talks along. */
  phone(r, T, c) {
    const p = r.p, k = p.headH / 0.227, sway = Math.sin(T * 0.9);
    sample(LOOPS.talk, T, r.pose, 1, c.free, 0);
    r.reachR.to(1, -0.292 * k, p.headC - 0.06 * k, 0.05 * k, 0, 0.35, -1, 0.05, 1, 0.3, -1, -0.45, 0.25);
    mix(CH.headRz, 0.13); mix(CH.headRy, 0.12 * sway); mix(CH.headRx, 0.03 + 0.04 * Math.sin(T * 2.3)); mix(CH.spRz, 0.05);
    if (!c.sit) { low(CH.hipX, 0.022 * sway); low(CH.hipRz, 0.035 * sway); }
  },
  /** Handheld radio: held up to the mouth to talk, then to the ear to listen. */
  radio(r, T, c) {
    const p = r.p, k = p.headH / 0.227, u = (T / 3.2) % 1, ear = ramp(u, 0.56, 0.66) * (1 - ramp(u, 0.92, 1));
    const x = lerp(-0.1, -0.29, ear) * k, y = lerp(p.headC - 0.15 * k, p.headC - 0.05 * k, ear), z = lerp(0.29, 0.08, ear) * k;
    r.reachR.to(1, x, y, z, lerp(0.35, 0.0, ear), 0.9, lerp(-0.35, 0.3, ear), 0.7, lerp(0.2, 0.8, ear), lerp(-0.25, -0.2, ear), -1, -0.6, 0.1);
    if (!c.sit) r.reachL.to(c.free, 0.215 * p.girth, p.t(0.63), 0.03, 0.1, 0.35, 1, 0.55, -0.75, 0, 1, 0.05, -0.45);
    mix(CH.headRx, lerp(0.12 + 0.03 * Math.sin(T * 9), -0.02, ear)); mix(CH.headRz, 0.12 * ear); mix(CH.headRy, lerp(-0.08, 0.16, ear)); mix(CH.spRx, 0.04);
  },
  wave(r, T, c) { sample(LOOPS.wave, T, r.pose, 1, 1, c.legs); },
  ...WORK,
  ...SOCIAL,
  ...PLAY,
};

/** Both hands under the stack on the carry anchor at (x, y, z); one = 1: the left hand alone, under its middle. */
export function carryHands(r, w, wR, x, y, z, one) {
  r.reachR.to(wR, x - 0.15, y - 0.036, z - 0.055, -1, -0.05, 0.4, 0.4, 0, 1, -0.75, -1, -0.35);
  r.reachL.to(w, x + lerp(0.15, 0.02, one), y - 0.036, z - 0.055 * (1 - one), 1, -0.05, 0.4, -0.4, 0, 1, 0.75, -1, -0.35);
}

/** Seconds down and up; the hips' height; how far the hips are ahead of the seat point; how far ahead of it the feet stand. */
export const SIT = { down: 0.6, up: 0.55, hips: 0.505, feet: 0.13, stand: 0.38 };
/**
 * Sitting down on (k 0 -> 1) or getting up from (k 1 -> 0) a seat 0.44 m high whose front edge is
 * near. The trunk leans forward over the feet, the hips travel back and down, then the back straightens. P[rootZ] = how far
 * ahead of the root the person stood or will stand (the feet stay there on the floor while the root goes back to the seat).
 */
export function sitPose(r, k, t, idle) {
  const p = r.p, P = r.pose;
  if (k >= 1) { seated(r, P, p, t, idle); return; }
  const m = (c, v, w) => { P[c] += (v - P[c]) * w; };
  const drop = SIT.hips - 0.02 - p.shin * 0.97 - p.ankle, full = ramp(k, 0.72, 1), sw = Math.sin(t * 1.7) * 0.03 * full, sw2 = Math.sin(t * 1.7 + 2.4) * 0.03 * full;
  const go = ramp(k, 0, 0.86), fall = ramp(k, 0.08, 0.94), bow = ramp(k, 0.04, 0.5) * (1 - ramp(k, 0.6, 1)), all = ramp(k, 0, 0.42);
  const z0 = P[CH.rootZ];
  m(CH.hipY, SIT.hips - p.hipY, fall); m(CH.hipZ, SIT.feet - z0, go); m(CH.hipX, 0, all); m(CH.hipRy, 0, all); m(CH.hipRz, 0, all);
  m(CH.hipRx, -0.12 + 0.55 * bow, all); m(CH.spRx, 0.1 + 0.36 * bow, all); m(CH.spRy, 0.05 * Math.sin(t * 0.6), all); m(CH.spRz, 0, all); m(CH.headRx, -0.03 - 0.4 * bow, all);
  const fz = SIT.feet + p.thigh + 0.035 - z0, y = Math.max(0, drop), fa = ramp(k, 0.55, 1), fb = ramp(k, 0.4, 0.85), hang = ramp(k, 0.75, 1);
  const la = Math.min(0.03, Math.abs(P[CH.fLz] - fz) * 0.4), lb = Math.min(0.03, Math.abs(P[CH.fRz] - fz) * 0.4);
  m(CH.fLz, fz + sw, fa); m(CH.fRz, fz + sw2, fb);
  m(CH.fLy, y + Math.abs(sw) * 0.3, Math.max(hang, y > 0.01 ? fall : 0)); m(CH.fRy, y + Math.abs(sw2) * 0.3, Math.max(hang, y > 0.01 ? fall : 0));
  P[CH.fLy] += la * Math.sin(Math.PI * fa); P[CH.fRy] += lb * Math.sin(Math.PI * fb);
  m(CH.fLpitch, 0.12 - sw * 3, hang); m(CH.fRpitch, 0.12 - sw2 * 3, hang); m(CH.fLx, 0.012, all); m(CH.fRx, 0.012, all); m(CH.fLyaw, 0.14, all); m(CH.fRyaw, 0.14, all);
  if (idle > 0.01) {
    // the hands push on the knees on the way, then lie in the lap
    const lap = ramp(k, 0.7, 1), on = ramp(k, 0.12, 0.4) * idle, ky = lerp(P[CH.hipY] + p.hipY + 0.09, p.t(0.62), lap), kz = lerp(P[CH.hipZ] + 0.2, 0.27 - z0, lap);
    r.reachR.to(on, lerp(-0.13, -0.1, lap), ky, kz, 1, 0, -0.25, 0.25, -0.1, 1, -0.8, -0.3, -0.5);
    r.reachL.to(on, lerp(0.13, 0.1, lap), ky, kz, -1, 0, -0.25, -0.25, -0.1, 1, 0.8, -0.3, -0.5);
  }
}
/** Settled on the seat (the end of sitPose, without its way there): this is where people are nearly all the time. */
function seated(r, P, p, t, idle) {
  const sw = Math.sin(t * 1.7) * 0.03, sw2 = Math.sin(t * 1.7 + 2.4) * 0.03, fz = SIT.feet + p.thigh + 0.035, y = Math.max(0, SIT.hips - 0.02 - p.shin * 0.97 - p.ankle);
  P[CH.hipY] = SIT.hips - p.hipY; P[CH.hipZ] = SIT.feet; P[CH.hipX] = 0; P[CH.hipRx] = -0.12; P[CH.hipRy] = 0; P[CH.hipRz] = 0;
  P[CH.spRx] = 0.1; P[CH.spRy] = 0.05 * Math.sin(t * 0.6); P[CH.spRz] = 0; P[CH.headRx] = -0.03;
  P[CH.fLz] = fz + sw; P[CH.fRz] = fz + sw2; P[CH.fLy] = y + Math.abs(sw) * 0.3; P[CH.fRy] = y + Math.abs(sw2) * 0.3; P[CH.fLpitch] = 0.12 - sw * 3; P[CH.fRpitch] = 0.12 - sw2 * 3;
  P[CH.fLx] = P[CH.fRx] = 0.012; P[CH.fLyaw] = P[CH.fRyaw] = 0.14;
  if (idle > 0.01) {
    r.reachR.to(idle, -0.1, p.t(0.62), 0.27, 1, 0, -0.25, 0.25, -0.1, 1, -0.8, -0.3, -0.5);
    r.reachL.to(idle, 0.1, p.t(0.62), 0.27, -1, 0, -0.25, -0.25, -0.1, 1, 0.8, -0.3, -0.5);
  }
}
/** Impatient: fists on the hips. */
export function akimbo(r, w) {
  const x = 0.215 * r.p.girth, y = r.p.t(0.63);
  r.reachR.to(w, -x, y, 0.03, -0.1, 0.35, 1, 0.55, -0.75, 0, -1, 0.05, -0.45);
  r.reachL.to(w, x, y, 0.03, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45);
}
