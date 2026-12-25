// One-shots of the diner and the pit stop. Same form as CONTACT in shots.js, which takes them in.
import { CH } from './rig.js';
import { GRIPS, WHEEL_AT } from './grips.js';
import { clamp, lerp, ramp } from './util.js';
import { add, handsZ, level, low, mix, posture } from './pose.js';

const pulse = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const NECK = 0.95, AY = 0.95, AZ = 0.4;                                    // chest; the carry anchor
/** The middle of a wheel on its hub is this far ahead of the group for wheelOff and wheelOn (its height: opts.height). */
export const WHEEL_REACH = 0.44;
function bend(h) { posture(h, 0.05); low(CH.fRz, -0.07); low(CH.fLz, 0.06); low(CH.fRx, 0.06); low(CH.fLx, 0.06); low(CH.kneeOut, 0.35 * ramp(h, 0.7, 0.35)); low(CH.fRyaw, 0.32); low(CH.fLyaw, 0.25); }
/** Both hands on the wheel whose middle is at height y, z ahead; the carried wheel goes along. */
function hold(r, c, x, y, z) { const dy = y - AY - WHEEL_AT[1], dz = z - AZ - WHEEL_AT[2]; r.load.set(x, dy, dz); GRIPS.wheel(r, 1, 1, x, AY + dy, AZ + dz, 0, c.o.wide); }
const CAP = { k: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

export const PLAY_SHOTS = {
  /** A dish from the tray to the table (opts.height of its top) with the right hand; the left one keeps the tray. In the hand from touch to release. */
  serve: { dur: 0.72, in: 0.13, out: 0.2, touch: 0.15, release: 0.44, height: 0.68, fn(r, t, c) {
    const h = c.h ?? 0.68, k = ramp(t, 0.17, 0.42), away = ramp(t, 0.46, 0.66), arc = Math.sin(Math.PI * k) * 0.09, d = k * (1 - away);
    bend(lerp(NECK, h + 0.16, d));
    r.reachR.to(1, lerp(-0.13, -0.17, k), lerp(1.0, h + 0.06, k) + arc + 0.12 * away, lerp(0.46, handsZ(h) + 0.05, k) - 0.1 * away, 0.35, 0.55, 0.5, 0.35, -0.1, 1, -0.95, -0.35, -0.35);
    add(CH.spRy, 0.16 * k * (1 - away)); add(CH.headRx, 0.06); add(CH.headRy, -0.16 * k * (1 - away)); r.feel = 0.8 * k;
  } },
  /** A wheel off its hub at opts.height: grip, two short jerks, off, up to the belly. setCarrying(true, { grip: 'wheel', wide: radius }) together with it, wheel on the anchor at touch. */
  wheelOff: { both: true, dur: 0.95, in: 0.2, out: 0.18, touch: 0.26, height: 0.8, fn(r, t, c) {
    const h = clamp(c.h ?? 0.8, 0.22, 1.25), jerk = pulse(t, 0.28, 0.33, 0.35, 0.4) + 0.6 * pulse(t, 0.4, 0.45, 0.46, 0.51), k = ramp(t, 0.5, 0.86), pull = ramp(t, 0.46, 0.62);
    bend(lerp(NECK, h + 0.02, ramp(t, 0, 0.24) * (1 - k)));
    hold(r, c, 0.012 * Math.sin(t * 40) * jerk, lerp(h, AY + WHEEL_AT[1], k), lerp(WHEEL_REACH, AZ + WHEEL_AT[2], k) - 0.02 * jerk - 0.05 * Math.sin(Math.PI * pull) * (1 - k));
    low(CH.hipZ, -0.03 * jerk - 0.045 * pull * (1 - k)); add(CH.spRx, -0.1 * jerk - 0.12 * pull * (1 - k)); add(CH.headRx, 0.08 * jerk);
  } },
  /** The new one on: down to the hub, push, a pat of the hand on it. Off the anchor at release. */
  wheelOn: { both: true, dur: 1.0, in: 0.2, out: 0.2, touch: 0, release: 0.46, height: 0.8, fn(r, t, c) {
    const h = clamp(c.h ?? 0.8, 0.22, 1.25), k = ramp(t, 0.04, 0.34), push = pulse(t, 0.32, 0.42, 0.46, 0.6), up = ramp(t, 0.74, 0.98), pat = pulse(t, 0.6, 0.66, 0.68, 0.74), gone = ramp(t, 0.48, 0.6);
    bend(lerp(NECK, h + 0.02, k * (1 - up)));
    const y = lerp(AY + WHEEL_AT[1], h, k), z = lerp(AZ + WHEEL_AT[2], WHEEL_REACH, k) - 0.04 * (1 - ramp(t, 0.3, 0.42)) * k;
    hold(r, c, 0, y, z); r.load.multiplyScalar(1);
    if (gone > 0) r.reachR.to(gone, lerp(-0.2, -0.05, gone), h + 0.02, z - 0.13 + 0.05 * pat - 0.12 * up, 0.7, 0.7, 0, 0, 0.6, 0.8, -0.95, -0.5, -0.2);
    if (gone > 0) r.reachL.to(gone * c.free, 0.2, lerp(h, NECK - 0.2, up), z - 0.14 - 0.1 * up, 0, 0.6, 0.8, -0.3, -0.3, 0.9, 1, -0.6, -0.3);
    low(CH.hipZ, 0.04 * push + 0.02 * pat); add(CH.spRx, 0.08 * push);
  } },
  /** The cap off, high into the air, a turn or two, caught and back on. Everybody with a hat; without one it is a wave with a jump. r.cap: where the cap is (person.js). */
  capToss: { dur: 2.25, in: 0.16, out: 0.24, touch: 0.24, release: 0.6, fn(r, t, c) {
    const p = r.p, k = p.headH / 0.227, top = p.headC + 0.2 * k, off = ramp(t, 0.24, 0.46), wind = pulse(t, 0.3, 0.46, 0.5, 0.6), up = ramp(t, 0.5, 0.6), back = ramp(t, 1.5, 1.86), UP = 0.6, FLY = 0.82, f = clamp((t - UP) / FLY, 0, 1), air = t > UP && t < UP + FLY;
    // the hand: brim, down beside the hip, thrown up, waits up there, home
    const hx = lerp(lerp(-0.17 * k, -0.33, off), -0.17 * k, back), low1 = lerp(top, 0.86, off * (1 - up)), hy = lerp(lerp(low1, 1.33, up), top, back) - 0.07 * pulse(t, 1.42, 1.48, 1.5, 1.62), hz = lerp(lerp(0.15 * k, 0.24, off), 0.15 * k, back);
    r.reachR.to(1 - ramp(t, 1.95, 2.2), hx, hy, hz, lerp(0.3, 0, off), lerp(0.2, 1, off), 1, lerp(0.7, 0.1, off * (1 - back)), lerp(0.7, up, off), 0.35, -1, lerp(-0.1, -0.45, off), -0.1);
    r.reachL.to(c.free * pulse(t, 0.5, 0.62, 1.5, 1.8), 0.29, lerp(p.t(0.7), p.t(1.06), up), 0.18, -0.3, 0.9, 0.1, -0.4, 0.7, 0.3, 1, -0.5, -0.1);
    const jump = pulse(t, 0.54, 0.64, 0.7, 0.84);
    level(0.02, 0.05 * wind - 0.012 * up + 0.03 * pulse(t, 1.4, 1.5, 1.52, 1.7)); low(CH.fLpitch, 0.4 * jump); low(CH.fRpitch, 0.4 * jump); low(CH.hop, 0.05 * Math.sin(Math.PI * ramp(t, 0.58, 0.86)));
    mix(CH.spRx, 0.12 * wind - 0.12 * up * (1 - back)); mix(CH.spRy, -0.14 * off * (1 - back)); mix(CH.spRz, 0.05 * off * (1 - back)); mix(CH.headRx, lerp(-0.1, -0.5, up * (1 - ramp(t, 1.42, 1.7)))); mix(CH.headRy, -0.2 * off * (1 - back)); mix(CH.headRz, 0);
    if (t > 0.24 && t < 1.9) {
      CAP.k = off * (1 - ramp(t, 1.62, 1.88));
      const fly = 4 * f * (1 - f), y0 = 1.33 + 0.08;
      CAP.x = air ? lerp(hx, -0.33, f) + 0.09 : hx + 0.09; CAP.y = (air ? y0 + 0.82 * fly : hy + 0.08); CAP.z = hz + 0.04;
      CAP.rx = air ? f * Math.PI * 4 : 0; CAP.ry = lerp(0, 0.6, off * (1 - back)); CAP.rz = 0.25 * off * (1 - back) * (air ? 1 - fly : 1);
      r.cap = CAP;
    }
    r.feel = 1;
  } },
};
