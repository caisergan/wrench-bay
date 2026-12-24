// Walking and running. While a foot is planted it moves backwards at exactly the ground speed, so it cannot slide; the
// step length grows with speed and the rhythm follows from both. Everything else (hips, trunk, arms, head) hangs on
// the same phase.
import { CH } from './rig.js';
import { lerp, ramp } from './util.js';

const TAU = Math.PI * 2;
//          m/s  share of the cycle a foot is down, how far it travels under the body while it is
const G = [[0, 0.66, 0], [0.4, 0.65, 0.2], [1, 0.6, 0.34], [1.7, 0.53, 0.42], [2.4, 0.45, 0.47], [3.4, 0.38, 0.52], [4.8, 0.33, 0.55], [7.5, 0.27, 0.6]];
function look(v, k) {
  if (v >= G[G.length - 1][0]) return G[G.length - 1][k];
  let i = 1; while (G[i][0] < v) i++;
  const a = G[i - 1], b = G[i];
  return a[k] + (b[k] - a[k]) * (v - a[0]) / (b[0] - a[0]);
}
export const duty = (v) => look(v, 1);
export const stroke = (v, leg) => look(v, 2) * (0.25 + 0.75 * leg);
/** Seconds for a full cycle (two steps). */
export const period = (v, leg, short = 1) => (v < 0.05 ? 0.7 : Math.max(0.16, (stroke(v, leg) * short) / (v * duty(v))));
/** How long a step is against the usual one: a heavy load shortens it. */
export const stepScale = (heavy, happy, angry) => 1 - 0.3 * heavy + 0.05 * happy * (1 - heavy) - 0.06 * angry;

/** foot: writes z, y, pitch of one foot for its own phase ph (0 = it touches down). */
const foot = { z: 0, y: 0, pitch: 0 };
function step(ph, d, L, v, lift, run) {
  if (ph < d) {
    const u = ph / d, on = 1 - ramp(u, 0, 0.2), off = ramp(u, 0.55, 1);
    foot.z = L * (0.5 - u); foot.y = 0;
    foot.pitch = -0.3 * on * (1 - run * 0.6) + off * lerp(0.55, 0.85, run);
  } else {
    const u = (ph - d) / (1 - d), m = -L * (1 - d) / d, u2 = u * u, u3 = u2 * u;       // leaves and lands at ground speed
    foot.z = (2 * u3 - 3 * u2 + 1) * -L / 2 + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * L / 2 + (u3 - u2) * m;
    const up = Math.sin(Math.PI * u ** 0.85);
    foot.y = lift * up * up ** 0.2;
    const a = lerp(0.55, 0.85, run), top = a + 0.35 * run;
    foot.pitch = u < 0.3 ? lerp(a, top, u / 0.3) : lerp(top, -0.3 * (1 - run * 0.6), ramp(u, 0.3, 0.95));
  }
}

/** Blend the gait into pose P with weight w. ph 0..1 cycle phase, v m/s, turn 0..1 stepping on the spot, carry, heavy, happy, angry 0..1. */
export function gait(P, w, ph, v, leg, turn, carry, heavy = 0, happy = 0, angry = 0) {
  const d = duty(v), L = stroke(v, leg) * stepScale(heavy, happy, angry), run = ramp(v, 1.5, 4.2), walk = ramp(v, 0.1, 1.2);
  const lift = Math.max(lerp(0.035, 0.05, walk) + 0.085 * run, turn * 0.05) * leg, zo = -0.02 * run;
  const c = Math.cos(TAU * ph), c1 = Math.cos(TAU * (ph - d / 2)), bob = Math.cos(2 * TAU * (ph - d / 2));
  const mix = (ch, val) => { P[ch] += (val - P[ch]) * w; };
  step(ph, d, L, v, lift, run);
  mix(CH.fLz, foot.z + zo); mix(CH.fLy, foot.y); mix(CH.fLpitch, foot.pitch * walk); mix(CH.fLx, -0.022 * run); mix(CH.fLyaw, 0.06);
  step((ph + 0.5) % 1, d, L, v, lift, run);
  mix(CH.fRz, foot.z + zo); mix(CH.fRy, foot.y); mix(CH.fRpitch, foot.pitch * walk); mix(CH.fRx, -0.022 * run); mix(CH.fRyaw, 0.06);
  // the body rides over the planted leg when walking, drops into it and flies between steps when running
  const calm = 1 - 0.45 * carry;
  mix(CH.hipY, (-0.018 - 0.03 * run) * leg + (lerp(0.012 * walk, 0, Math.min(1, run * 2.5)) - 0.034 * run) * bob * calm + 0.012 * run);
  mix(CH.hipX, 0.022 * walk * (1 - 0.75 * run) * c1 * calm);
  mix(CH.hipZ, 0.02 * run);
  mix(CH.hipRy, -lerp(0.13 * walk, 0.24, run) * c * calm);
  mix(CH.hipRz, lerp(0.05 * walk, 0.045, run) * c1 * calm);
  mix(CH.hipRx, (0.03 * walk + 0.1 * run) * (1 - 0.7 * carry));
  mix(CH.spRy, lerp(0.24 * walk, 0.5, run) * c * calm);
  mix(CH.spRz, -lerp(0.045 * walk, 0.04, run) * c1 * calm);
  mix(CH.spRx, (0.03 * walk + 0.13 * run) * (1 - carry) - 0.05 * carry - 0.02 * run * bob);
  mix(CH.headRy, -(lerp(0.24 * walk, 0.5, run) - lerp(0.13 * walk, 0.24, run)) * c * calm * 0.9);
  mix(CH.headRx, -0.12 - 0.14 * run * (1 - carry) + 0.03 * run * bob);
  mix(CH.headRz, 0.02 * walk * c1);
  // arms: against the legs; bent and pumping when running
  const A = lerp(0.42 * walk, 0.95, run), base = lerp(0.05, 0.12, run), be = lerp(0.3 + 0.12 * walk, 1.5, run), be2 = lerp(0.18 * walk, 0.28, run);
  mix(CH.aLlift, base - A * c); mix(CH.aRlift, base + A * c);
  mix(CH.aLbend, be - be2 * c); mix(CH.aRbend, be + be2 * c);
  mix(CH.aLout, lerp(0.12, 0.2, run)); mix(CH.aRout, lerp(0.12, 0.2, run));
  mix(CH.aLtwist, lerp(0.25, 0.32, run)); mix(CH.aRtwist, lerp(0.25, 0.32, run));
  if (heavy < 0.01 && happy < 0.01 && angry < 0.01) return;
  const up = w * walk, add = (ch, val) => { P[ch] += val * up; };
  if (heavy > 0.01) {                       // leaning back against the load, wide short steps, the body rolls from leg to leg
    add(CH.hipRx, -0.1 * heavy); add(CH.spRx, -0.1 * heavy); add(CH.headRx, 0.1 * heavy); add(CH.fLx, 0.03 * heavy); add(CH.fRx, 0.03 * heavy); add(CH.fLyaw, 0.16 * heavy); add(CH.fRyaw, 0.16 * heavy);
    add(CH.hipX, 0.025 * c1 * heavy); add(CH.spRz, -0.05 * c1 * heavy); add(CH.hipY, -0.025 * heavy);
  }
  if (happy > 0.01) {                       // a spring in the step, chest up, arms swinging wide, head from side to side
    const h = happy * (1 - heavy);
    add(CH.hipY, (0.014 - 0.02 * bob) * h); add(CH.spRx, -0.06 * h); add(CH.headRx, -0.05 * h); add(CH.headRz, 0.09 * c1 * h); add(CH.spRz, 0.04 * c1 * h);
    add(CH.aLlift, -0.32 * c * h * (1 - run)); add(CH.aRlift, 0.32 * c * h * (1 - run)); add(CH.aLout, 0.12 * h); add(CH.aRout, 0.12 * h); add(CH.aLbend, 0.25 * h * (1 - run)); add(CH.aRbend, 0.25 * h * (1 - run));
  }
  if (angry > 0.01) {                       // head down and forward, elbows out, fists pumping, hard heels
    add(CH.spRx, 0.17 * angry); add(CH.hipRx, 0.04 * angry); add(CH.headRx, 0.02 * angry); add(CH.hipRz, 0.05 * c1 * angry); add(CH.spRz, -0.09 * c1 * angry); add(CH.hipY, -0.012 * angry * (1 + bob));
    add(CH.aLout, 0.3 * angry); add(CH.aRout, 0.3 * angry); add(CH.aLbend, 0.85 * angry * (1 - run)); add(CH.aRbend, 0.85 * angry * (1 - run)); add(CH.aLtwist, 0.2 * angry); add(CH.aRtwist, 0.2 * angry);
    P[CH.fLy] += P[CH.fLy] * 0.7 * angry * w; P[CH.fRy] += P[CH.fRy] * 0.7 * angry * w;
  }
}
