// Waiting, watching, clapping, fishing, the cat: loops of customers, crew and the player's pastimes. Same form as in
// acts.js. r.feel: the face that goes with it (-1 angry .. 1 happy).
import { CH } from './rig.js';
import { lerp, ramp } from './util.js';
import { add, level, low, mix, posture } from './pose.js';

const pulse = (u, a, b, c, d) => ramp(u, a, b) * (1 - ramp(u, c, d));
const TAU = Math.PI * 2;

/** Arms folded over the chest: the right forearm on top, both hands tucked in. */
export function folded(r, free = 1, lift = 0) {
  const p = r.p, g = p.girth, y = p.t(0.775) + lift;
  r.reachR.to(1, 0.075 * g, y + 0.03, 0.175 + 0.035 * g, 0.1, 1, 0.15, 1, 0.1, -0.25, -0.75, -0.75, 0.25);
  r.reachL.to(free, -0.065 * g, y - 0.035, 0.155 + 0.035 * g, -0.1, 1, 0.1, -1, 0.05, -0.2, 0.75, -0.8, 0.2);
}
/** Weight on the left leg, the right one resting a little ahead. */
function casual(k = 1) {
  level(0.01); low(CH.hipX, 0.03 * k); low(CH.hipRz, 0.06 * k); mix(CH.spRz, -0.08 * k); low(CH.hipY, -0.012); low(CH.fRx, 0.05); low(CH.fRz, 0.06); low(CH.fRyaw, 0.38);
}
const rodDir = (pitch, yaw) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
/** Fishing rod: right hand at the butt, left hand ahead of it (off = how far it is lifted away, reel = angle of cranking). */
function rod(r, c, x, y, z, pitch, yaw, reel = null) {
  const [dx, dy, dz] = rodDir(pitch, yaw), a = 0.15;
  r.reachR.to(1, x, y, z, dx, dy, dz, 0.9, -0.1, 0.35, -0.9, -0.5, -0.4);
  if (reel == null) r.reachL.to(c.free, x + dx * a, y + dy * a, z + dz * a, dx, dy, dz, -0.9, -0.1, 0.35, 0.9, -0.6, -0.2);
  else r.reachL.to(c.free, x + dx * 0.1 + 0.075, y + dy * 0.1 - 0.02 + Math.cos(reel) * 0.045, z + dz * 0.1 + Math.sin(reel) * 0.045, -1, 0.1, 0.2, 0, -0.35, 1, 0.9, -0.5, -0.3);
}

export const SOCIAL = {
  /** Waiting with patience: hands folded in front, eyes wander, now and then a rock on the heels. */
  wait(r, T, c) {
    const p = r.p, u = (T / 7.2) % 1, left = pulse(u, 0.08, 0.14, 0.3, 0.37), right = pulse(u, 0.42, 0.49, 0.62, 0.7), rock = pulse(u, 0.74, 0.78, 0.92, 0.96) * Math.sin((u - 0.74) * 58);
    if (!c.sit) { level(0.0); low(CH.hipX, 0.018 * (left - right)); low(CH.hipRz, 0.03 * (left - right)); low(CH.hipZ, 0.018 * rock); low(CH.fLpitch, Math.max(0, rock) * 0.22); low(CH.fRpitch, Math.max(0, rock) * 0.22); }
    r.reachR.to(1, -0.022, p.t(0.65), 0.215, 0.5, 0.1, 0.8, 0.8, -0.6, 0, -0.9, -0.4, -0.3);
    r.reachL.to(c.free, 0.03, p.t(0.645), 0.245, -0.5, 0.1, 0.8, -0.8, -0.6, 0, 0.9, -0.4, -0.3);
    mix(CH.spRx, 0.0); mix(CH.spRy, 0.14 * (left - right)); mix(CH.headRy, 0.62 * left - 0.66 * right); mix(CH.headRx, -0.1 - 0.05 * left); mix(CH.headRz, 0.05 * (right - left)); mix(CH.spRz, 0);
  },
  /** Out of patience: arms folded, foot tapping, looks away and shakes the head. */
  annoyed(r, T, c) {
    const u = (T / 5.4) % 1, away = pulse(u, 0.42, 0.48, 0.7, 0.76), no = pulse(u, 0.78, 0.82, 0.93, 0.98) * Math.sin(T * 9), on = 1 - pulse(u, 0.44, 0.5, 0.66, 0.72), tap = Math.max(0, Math.sin(T * 13)) * on;
    folded(r, c.free);
    if (!c.sit) { casual(); low(CH.fRz, 0.09); low(CH.fRpitch, -0.42 * tap); }
    mix(CH.spRx, 0.02); mix(CH.spRy, 0.06 - 0.14 * away); mix(CH.headRx, 0.05 - 0.2 * away); mix(CH.headRy, 0.12 - 0.75 * away + 0.24 * no); mix(CH.headRz, -0.06 + 0.1 * away);
    r.feel = -0.8;
  },
  /** The crew looks on while the boss does it alone: arms folded, at ease, a nod of respect now and then. */
  armsFolded(r, T, c) {
    const u = (T / 6.4) % 1, nod = pulse(u, 0.4, 0.43, 0.56, 0.6) * Math.sin((u - 0.4) * 6.4 * 9), lean = Math.sin(T * 0.55);
    folded(r, c.free);
    if (!c.sit) casual(0.75 + 0.25 * lean);
    mix(CH.spRx, -0.05); mix(CH.spRy, 0.05 * lean); mix(CH.headRx, 0.02 + 0.16 * Math.max(0, nod)); mix(CH.headRy, 0.1 * Math.sin(T * 0.8)); mix(CH.headRz, 0.09 * lean);
    r.feel = 0.35;
  },
  /** Coffee: the cup rests at the chest, a careful sip, a breath. Also seated and on the way. */
  sip(r, T, c) {
    const p = r.p, k = p.headH / 0.227, u = (T / 4.4) % 1, up = pulse(u, 0.1, 0.26, 0.42, 0.56), tilt = pulse(u, 0.24, 0.32, 0.38, 0.46);
    const x = lerp(-0.13, -0.025 * k, up), y = lerp(p.t(0.8), p.headC - 0.135 * k, up), z = lerp(0.265, 0.315 * k, up);
    r.reachR.to(1, x, y, z, 0.1, 1 - 0.35 * tilt, -0.75 * tilt, 0.9, 0, 0.45, -0.9, lerp(-0.7, -0.35, up), -0.15);
    if (!c.sit) { casual(0.8); r.reachL.to(c.free * (1 - up), 0.215 * p.girth, p.t(0.63), 0.03, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45); }
    mix(CH.spRx, 0.04 - 0.06 * tilt); mix(CH.spRy, 0); mix(CH.headRx, 0.05 * up - 0.16 * tilt - 0.06 * (1 - up)); mix(CH.headRy, 0.2 * Math.sin(T * 0.7) * (1 - up)); mix(CH.headRz, 0);
    r.feel = 0.3 * pulse(u, 0.5, 0.6, 0.85, 1);
  },
  /** Ice cream: the same way to the mouth as the cup. */
  cone(r, T, c) { SOCIAL.sip(r, T, c); },
  /** A paper bag in the arm, the other hand free to swing. */
  bag(r, T, c) { const p = r.p; r.reachR.to(1, -0.12, p.t(0.8), 0.24, 0.1, 1, 0, 0.9, 0, 0.45, -0.9, -0.7, -0.15); if (!c.sit) casual(0.8); mix(CH.spRx, 0.03); r.feel = 0.2; },
  /** A suitcase at the end of a long arm. */
  case(r, T, c) { const p = r.p; r.reachR.to(1, -0.255 * p.girth, p.t(0.4), 0.02, 0, 0, 1, 1, 0, 0, -0.5, -0.1, -0.8); if (!c.sit) casual(0.8); mix(CH.spRz, -0.03); r.feel = 0.1; },
  /** On the sofa in front of the TV: sunk back, following the picture; once in a while up on the edge of the seat. */
  watchTv(r, T, c) {
    const p = r.p, u = (T / 9.5) % 1, keen = pulse(u, 0.56, 0.62, 0.8, 0.86), laugh = pulse(u, 0.22, 0.25, 0.34, 0.4), ha = Math.sin(T * 17) * laugh;
    mix(CH.spRx, lerp(-0.1, 0.36, keen) + 0.03 * ha); mix(CH.spRy, 0.04 * Math.sin(T * 0.5)); mix(CH.spRz, 0.05 * (1 - keen)); mix(CH.headRx, lerp(-0.02, -0.34, keen) - 0.12 * laugh); mix(CH.headRy, 0.1 * Math.sin(T * 0.9)); mix(CH.headRz, 0.09 * (1 - keen));
    if (c.sit) { P0(r, CH.hipRx, -0.04 * (1 - keen)); }
    const ky = p.t(0.6), y = lerp(ky + 0.01, p.t(0.72), keen), z = lerp(0.3, 0.33, keen);
    r.reachR.to(1, lerp(-0.13, -0.025, keen), y, z, 1, 0, -0.2, lerp(0.1, 0.5, keen), -0.1 + 0.6 * keen, 1, -0.9, -0.4, -0.3);
    r.reachL.to(c.free, lerp(0.13, 0.025, keen), y, z, -1, 0, -0.2, lerp(-0.1, -0.5, keen), -0.1 + 0.6 * keen, 1, 0.9, -0.4, -0.3);
    r.feel = Math.max(laugh, keen * 0.6);
  },
  /** Head down over the phone, the thumb scrolls. */
  readPhone(r, T, c) {
    const p = r.p, k = p.headH / 0.227, u = (T / 1.6) % 1, sw = pulse(u, 0.1, 0.18, 0.3, 0.5), up = pulse((T / 8) % 1, 0.8, 0.84, 0.94, 0.98), y = p.t(0.86);
    r.reachR.to(1, -0.035, y, 0.27 * k, -1, 0, 0, 0.1, 0.72, 0.62, -0.85, -0.8, -0.1);
    r.reachL.to(c.free, 0.055, y - 0.005 + 0.035 * sw, 0.31 * k, -0.3, 0.9, 0.1, -0.85, 0.3, 0.1, 0.85, -0.8, -0.1);
    if (!c.sit) casual();
    mix(CH.spRx, 0.07); mix(CH.spRy, 0); mix(CH.headRx, lerp(0.34, -0.08, up)); mix(CH.headRy, lerp(-0.04, 0.35, up)); mix(CH.headRz, 0.05);
  },
  /** Valet on duty: feet together, chest out, hands behind the back. */
  attention(r, T, c) {
    const p = r.p, u = (T / 6) % 1, look = pulse(u, 0.3, 0.36, 0.48, 0.54) - pulse(u, 0.62, 0.68, 0.8, 0.86), g = p.girth;
    level(-0.03, 0, 0.26);
    r.reachR.to(1, -0.03, p.t(0.62), -0.155 - 0.045 * g, 1, 0.1, 0, 0.4, -1, 0, -0.9, 0.0, -0.9);
    r.reachL.to(c.free, 0.045, p.t(0.6), -0.175 - 0.045 * g, -1, 0.1, 0, -0.4, -1, 0, 0.9, 0.0, -0.9);
    low(CH.hipY, 0.004); mix(CH.spRx, -0.07); mix(CH.spRy, 0); mix(CH.spRz, 0); mix(CH.headRx, -0.07); mix(CH.headRy, 0.4 * look); mix(CH.headRz, 0);
  },
  /** Shaking the spray can beside the ear, the ball rattles. */
  shakeCan(r, T, c) {
    const p = r.p, u = (T / 2.6) % 1, on = pulse(u, 0.0, 0.05, 0.72, 0.8), s = Math.sin(T * 26) * on;
    r.reachR.to(1, -0.27, p.t(0.97) + 0.05 * s, 0.22 - 0.03 * s, 0.1, 1, -0.25 + 0.25 * s, 0.7, 0, 0.7, -1, -0.6, 0);
    r.reachL.to(c.free, 0.215 * p.girth, p.t(0.63), 0.03, 0.1, 0.35, 1, -0.55, -0.75, 0, 1, 0.05, -0.45);
    if (!c.sit) casual();
    mix(CH.spRx, 0.02); mix(CH.spRy, -0.08); mix(CH.spRz, -0.05 + 0.015 * s); mix(CH.headRx, -0.02); mix(CH.headRy, -0.3 * (1 - on) - 0.1); mix(CH.headRz, 0.12 * on);
  },
  /** Clapping in front of the chest, a nod with it. Palms meet every 0.31 s. */
  applaud(r, T, c) {
    const p = r.p, a = Math.abs(Math.sin((T / 0.62) * TAU * 0.5)), gap = 0.012 + 0.1 * a ** 1.3, y = p.t(0.93) + 0.02 * Math.sin(T * 2);
    r.reachR.to(1, -gap, y + 0.01, 0.3, 0.1, 0.85, -0.35, 0.3, 0.5, 1, -0.9, -0.6, 0);
    r.reachL.to(c.free, gap, y - 0.01, 0.3, -0.1, 0.85, -0.35, -0.3, 0.5, 1, 0.9, -0.6, 0);
    if (!c.sit) { level(0.01); low(CH.hipY, -0.012 - 0.01 * a); }
    mix(CH.spRx, 0.02); mix(CH.spRy, 0.05 * Math.sin(T * 1.4)); mix(CH.spRz, 0.02 * Math.sin(T * 2.5)); mix(CH.headRx, -0.12 + 0.04 * a); mix(CH.headRy, 0.12 * Math.sin(T * 1.1)); mix(CH.headRz, 0.06 * Math.sin(T * 2.5));
    r.feel = 1;
  },
  /** Fishing, waiting: rod held at the belt, eyes on the float. */
  fishWait(r, T, c) {
    const s = Math.sin(T * 1.3), p = r.p;
    rod(r, c, -0.05, p.t(0.68) + 0.006 * s, 0.21, 0.62 + 0.03 * s, 0.03);
    casual(0.7 + 0.3 * Math.sin(T * 0.4));
    mix(CH.spRx, 0.03); mix(CH.spRy, 0.05); mix(CH.headRx, 0.1 + 0.03 * Math.sin(T * 0.7)); mix(CH.headRy, 0.05 * Math.sin(T * 0.45)); mix(CH.headRz, 0.05 * Math.sin(T * 0.3));
  },
  /** A bite: the tip is dragged down in jerks, the knees bend, the arms hold against it. */
  fishBite(r, T, c) {
    const j = Math.max(0, Math.sin(T * 11)) * (0.6 + 0.4 * Math.sin(T * 3.7)), p = r.p;
    rod(r, c, -0.05, p.t(0.72) - 0.02 * j, 0.24 + 0.02 * j, 0.42 - 0.3 * j, 0.03 + 0.08 * Math.sin(T * 5));
    low(CH.fLx, 0.05); low(CH.fRx, 0.05); low(CH.fLz, 0.09); low(CH.fRz, -0.08); low(CH.fRyaw, 0.35); low(CH.hipY, -0.055); low(CH.hipZ, -0.03); low(CH.hipRx, 0.1);
    mix(CH.spRx, 0.14 + 0.05 * j); mix(CH.spRy, 0.05); mix(CH.headRx, -0.05); mix(CH.headRy, 0);
    r.feel = 0.25;
  },
  /** Pulling it in: a heave back with the whole body, then down again while the left hand reels. */
  fishPull(r, T, c) {
    const u = (T / 1.25) % 1, k = ramp(u, 0.02, 0.42) * (1 - ramp(u, 0.5, 0.98)), p = r.p;
    rod(r, c, -0.05, p.t(0.74) + 0.05 * k, 0.24 - 0.03 * k, 0.45 + 0.72 * k, 0.03, u > 0.4 ? T * 15 : T * 5);
    low(CH.fLx, 0.05); low(CH.fRx, 0.06); low(CH.fLz, 0.13); low(CH.fRz, -0.1); low(CH.fRyaw, 0.4); low(CH.fLpitch, -0.28 * k); low(CH.hipY, -0.075 + 0.02 * k); low(CH.hipZ, 0.02 - 0.11 * k); low(CH.hipRx, 0.14 - 0.2 * k);
    mix(CH.spRx, 0.16 - 0.34 * k); mix(CH.spRy, 0.05); mix(CH.spRz, 0.04 * Math.sin(T * 4)); mix(CH.headRx, -0.08 + 0.12 * k); mix(CH.headRy, 0);
    r.feel = 0.2;
  },
  /** Look what I caught: held up high in the left hand (hang it on sockets.handL), the rod upright at the side. */
  fishShow(r, T, c) {
    const p = r.p, b = Math.abs(Math.sin(T * 4.2)), s = Math.sin(T * 2.1);
    r.reachR.to(1, -0.27, p.t(0.7), 0.17, -0.08, 1, 0.12, 0.6, 0, 0.8, -1, -0.5, -0.3);
    r.reachL.to(1, 0.47, p.t(1.13) + 0.02 * b, 0.22, -0.3, 0.6, -0.4, 0.2, 1, 0.2, 1, -0.3, -0.1);
    level(0.02); low(CH.hipY, -0.02 + 0.018 * b); low(CH.hipX, 0.02 * s); low(CH.hipRz, 0.03 * s);
    mix(CH.spRx, -0.09); mix(CH.spRy, 0.1); mix(CH.spRz, -0.05 - 0.02 * s); mix(CH.headRx, -0.12); mix(CH.headRy, 0.38 * pulse((T / 3) % 1, 0.1, 0.2, 0.5, 0.65)); mix(CH.headRz, -0.08);
    r.feel = 1;
  },
  /** Down on one knee, holding out a bowl to the cat. */
  feedCat(r, T, c) {
    const s = Math.sin(T * 2.6), p = r.p, h = 0.13;
    posture(0.2);
    r.reachR.to(1, -0.04, h + 0.012 * s, 0.43, -1, 0, 0.1, 0.1, 0, 1, -0.9, -0.2, -0.5);
    r.reachL.to(c.free, 0.13, 0.35, 0.2, -1, 0.1, 0.1, -0.2, -0.3, 1, 1, -0.3, -0.3);
    add(CH.headRz, 0.14 + 0.04 * Math.sin(T * 1.1)); add(CH.headRx, -0.06); add(CH.spRy, 0.12);
    r.tip.set(-0.04, h, 0.5); r.feel = 0.9;
  },
  /** Stroking the cat along its back, head to tail; the back is c.h high (0.24). */
  petCat(r, T, c) {
    const h = c.h ?? 0.24, u = (T / 1.35) % 1, k = ramp(u, 0.0, 0.66), over = pulse(u, 0.64, 0.74, 0.88, 1), b = 1 - ramp(u, 0.7, 1), s = k * b;
    posture(Math.max(0.2, h));
    r.reachR.to(1, 0.1 - 0.2 * s, h + 0.022 + 0.075 * over + 0.012 * Math.sin(Math.PI * s), 0.42, 0.15, 0.1, -1, 1, -0.15, 0.15, -0.9, -0.1, -0.5);
    r.reachL.to(c.free, 0.13, 0.35, 0.2, -1, 0.1, 0.1, -0.2, -0.3, 1, 1, -0.3, -0.3);
    add(CH.headRz, 0.16 + 0.05 * Math.sin(T * 0.9)); add(CH.spRy, 0.1 - 0.12 * s); add(CH.headRx, -0.06);
    r.tip.set(0.1 - 0.2 * s, h, 0.42); r.feel = 1;
  },
  /** Something won, held up high in the right hand: opts.prop 'trophy' (default) or 'goldWrench', false = your own thing. */
  holdUp(r, T, c) {
    const p = r.p, u = (T / 1.7) % 1, b = pulse(u, 0.0, 0.16, 0.24, 0.42) + 0.6 * pulse(u, 0.42, 0.54, 0.6, 0.76), s = Math.sin(T * 1.85);
    r.reachR.to(1, -0.31, p.t(1.2) + 0.075 * b, 0.13, -0.12, 1, 0.08, 0.55, 0, 0.8, -1, -0.35, -0.05);
    r.reachL.to(c.free, 0.27, p.t(0.83) + 0.06 * b, 0.23, -0.35, 0.8, 0.1, -0.4, 0.75, 0.3, 1, -0.6, -0.1);
    if (!c.sit) { level(0.035); low(CH.hipY, -0.035 + 0.035 * b); low(CH.hipX, 0.02 * s); low(CH.hipRz, 0.03 * s); }
    mix(CH.spRx, -0.1); mix(CH.spRy, -0.06); mix(CH.spRz, 0.05 + 0.03 * s); mix(CH.headRx, -0.16); mix(CH.headRy, -0.1 + 0.25 * s); mix(CH.headRz, 0.06);
    r.feel = 1;
  },
};
/** Add to a channel of the seated lower body. */
function P0(r, c, v) { r.pose[c] += v; }
