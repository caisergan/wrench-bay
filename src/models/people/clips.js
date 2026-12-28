// Keyframed motion: one-shots, idle fidgets, gestures and the paint-suit change. A clip is a list of [seconds, pose];
// a pose names only the channels it moves (see rig.js), everything else shows what is underneath. Eased between keys.
import { CH, isArm, isLeg } from './rig.js';
import { ramp } from './util.js';

function clip(dur, keys, { loop = false, fadeIn = 0.16, fadeOut = 0.18, feel = 0 } = {}) {
  const tracks = [];
  for (const name of new Set(keys.flatMap(([, p]) => Object.keys(p)))) {
    if (!(name in CH)) throw new Error('people clip: no channel ' + name);
    const k = keys.filter(([, p]) => name in p);
    tracks.push({ c: CH[name], arm: isArm[CH[name]], leg: isLeg[CH[name]], t: Float32Array.from(k, (q) => q[0]), v: Float32Array.from(k, (q) => q[1][name]) });
  }
  return { dur, loop, fadeIn, fadeOut, tracks, feel, arms: tracks.some((k) => k.arm) };
}
/** Blend clip c at time t into pose P with weight w; arms / legs scale the weight of those channels. */
export function sample(c, t, P, w, arms = 1, legs = 1) {
  if (c.loop) t %= c.dur;
  for (let i = 0; i < c.tracks.length; i++) {
    const k = c.tracks[i], T = k.t, n = T.length, m = w * (k.arm ? arms : k.leg ? legs : 1);
    if (m < 0.001) continue;
    let val;
    if (t <= T[0]) val = k.v[0]; else if (t >= T[n - 1]) val = k.v[n - 1];
    else { let j = 1; while (T[j] < t) j++; let u = (t - T[j - 1]) / (T[j] - T[j - 1]); u = u * u * (3 - 2 * u); val = k.v[j - 1] + (k.v[j] - k.v[j - 1]) * u; }
    P[k.c] += (val - P[k.c]) * m;
  }
}
/** Weight of a one-shot at time t: in, hold, out. */
export const envelope = (c, t) => ramp(t, 0, c.fadeIn) * (1 - ramp(t, c.dur - c.fadeOut, c.dur));

const both = (o) => { const r = {}; for (const k in o) { r[k.replace('*', 'L')] = o[k]; r[k.replace('*', 'R')] = o[k]; } return r; };

export const ONE_SHOTS = {
  // crouch, jump with both arms thrown up, land soft, settle
  cheer: clip(0.95, [
    [0, { hop: 0, hipY: 0, spRx: 0.02, headRx: -0.05, ...both({ 'a*lift': 0.1, 'a*out': 0.15, 'a*bend': 0.4, 'f*y': 0, 'f*z': 0, 'f*pitch': 0 }) }],
    [0.13, { hop: 0, hipY: -0.085, spRx: 0.26, headRx: 0.05, ...both({ 'a*lift': -0.3, 'a*out': 0.3, 'a*bend': 0.55, 'f*pitch': 0, 'f*y': 0 }) }],
    [0.34, { hop: 0.27, hipY: 0.0, spRx: -0.16, headRx: -0.28, ...both({ 'a*lift': 2.6, 'a*out': 0.72, 'a*bend': 0.12, 'f*pitch': 0.5, 'f*y': 0.02 }), fLz: -0.09, fRz: 0.04 }],
    [0.52, { hop: 0, hipY: -0.02, spRx: 0.0, headRx: -0.15, ...both({ 'a*lift': 2.55, 'a*out': 0.78, 'a*bend': 0.25, 'f*pitch': 0.1, 'f*y': 0, 'f*z': 0 }) }],
    [0.62, { hop: 0, hipY: -0.07, spRx: 0.1, ...both({ 'a*lift': 2.4, 'a*out': 0.7, 'a*bend': 0.5, 'f*pitch': 0 }) }],
    [0.95, { hop: 0, hipY: 0, spRx: 0.02, headRx: -0.05, ...both({ 'a*lift': 0.1, 'a*out': 0.15, 'a*bend': 0.3, 'f*z': 0, 'f*y': 0 }) }],
  ], { fadeIn: 0.14, fadeOut: 0.2, feel: 1 }),
  nod: clip(0.7, [[0, { headRx: 0 }], [0.16, { headRx: 0.3, spRx: 0.05 }], [0.34, { headRx: -0.02 }], [0.5, { headRx: 0.2, spRx: 0.03 }], [0.7, { headRx: 0, spRx: 0 }]]),
  shakeHead: clip(0.95, [[0, { headRy: 0, headRx: 0.08 }], [0.17, { headRy: 0.5 }], [0.39, { headRy: -0.5 }], [0.6, { headRy: 0.35 }], [0.8, { headRy: -0.15 }], [0.95, { headRy: 0, headRx: 0 }]]),
  shrug: clip(1.0, [[0, { ...both({ 'a*lift': 0.1, 'a*out': 0.14, 'a*bend': 0.3, 'a*twist': 0.2 }), headRz: 0 }], [0.28, { ...both({ 'a*lift': 0.35, 'a*out': 0.62, 'a*bend': 1.75, 'a*twist': -0.75 }), headRz: 0.18, headRx: -0.06, spRx: -0.06 }], [0.66, { ...both({ 'a*lift': 0.35, 'a*out': 0.6, 'a*bend': 1.7, 'a*twist': -0.7 }), headRz: 0.16 }], [1.0, { ...both({ 'a*lift': 0.1, 'a*out': 0.14, 'a*bend': 0.3, 'a*twist': 0.2 }), headRz: 0, spRx: 0 }]]),
  // a friendly "maybe another time": palms up, shoulders and heels up with it, head to the side, a smile
  friendlyShrug: clip(1.5, [
    [0, { ...both({ 'a*lift': 0.1, 'a*out': 0.14, 'a*bend': 0.3, 'a*twist': 0.2, 'f*pitch': 0 }), headRz: 0, headRx: -0.05, spRx: 0, hipY: 0, hipX: 0 }],
    [0.16, { ...both({ 'a*lift': 0.18, 'a*out': 0.1, 'a*bend': 0.9, 'a*twist': 0.1 }), hipY: -0.025, spRx: 0.05 }],
    [0.42, { ...both({ 'a*lift': 0.42, 'a*out': 0.74, 'a*bend': 1.75, 'a*twist': -0.85, 'f*pitch': 0.16 }), headRz: 0.24, headRx: -0.1, spRx: -0.09, hipY: 0.012, hipX: 0.02 }],
    [0.72, { ...both({ 'a*lift': 0.4, 'a*out': 0.7, 'a*bend': 1.62, 'a*twist': -0.8, 'f*pitch': 0.05 }), headRz: 0.2, hipY: 0 }],
    [1.0, { ...both({ 'a*lift': 0.42, 'a*out': 0.74, 'a*bend': 1.75, 'a*twist': -0.85, 'f*pitch': 0.12 }), headRz: -0.14, headRx: -0.08, spRx: -0.07, hipY: 0.008, hipX: -0.015 }],
    [1.5, { ...both({ 'a*lift': 0.1, 'a*out': 0.14, 'a*bend': 0.3, 'a*twist': 0.2, 'f*pitch': 0 }), headRz: 0, headRx: -0.05, spRx: 0, hipY: 0, hipX: 0 }]], { fadeIn: 0.18, fadeOut: 0.22, feel: 0.9 }),
  // the valet's bow: heels together, hands along the seams, down from the hip, a moment, up
  bow: clip(1.5, [
    [0, { hipRx: 0, spRx: 0, headRx: -0.05, hipZ: 0, ...both({ 'a*lift': 0.05, 'a*out': 0.06, 'a*bend': 0.15, 'a*twist': 0.5, 'f*x': -0.025, 'f*z': 0, 'f*yaw': 0.24 }) }],
    [0.42, { hipRx: 0.5, spRx: 0.34, headRx: 0.12, hipZ: -0.09, ...both({ 'a*lift': 0.42, 'a*bend': 0.2 }) }],
    [0.8, { hipRx: 0.5, spRx: 0.34, headRx: 0.12, hipZ: -0.09, ...both({ 'a*lift': 0.42, 'a*bend': 0.2 }) }],
    [1.25, { hipRx: 0, spRx: -0.05, headRx: -0.1, hipZ: 0, ...both({ 'a*lift': 0.05, 'a*bend': 0.15 }) }],
    [1.5, { hipRx: 0, spRx: 0, headRx: -0.05, hipZ: 0, ...both({ 'a*lift': 0.05, 'a*out': 0.08, 'a*bend': 0.2, 'a*twist': 0.4, 'f*x': 0, 'f*z': 0, 'f*yaw': 0.14 }) }]], { fadeIn: 0.14, fadeOut: 0.2, feel: 0.4 }),
  // my car is ready: hands to the chest, two hops on the toes, arms open
  delighted: clip(1.7, [
    [0, { hop: 0, hipY: 0, spRx: 0.03, headRx: -0.05, headRz: 0, ...both({ 'a*lift': 0.2, 'a*out': 0.15, 'a*bend': 0.8, 'a*twist': 0.3, 'f*pitch': 0, 'f*y': 0 }) }],
    [0.2, { hipY: -0.05, spRx: 0.12, headRx: 0.02, ...both({ 'a*lift': 0.75, 'a*out': 0.12, 'a*bend': 2.2, 'a*twist': 0.55 }) }],
    [0.38, { hop: 0.1, hipY: 0.01, spRx: 0, headRx: -0.2, headRz: 0.12, ...both({ 'f*pitch': 0.55, 'a*lift': 0.85 }) }],
    [0.54, { hop: 0, hipY: -0.045, spRx: 0.08, ...both({ 'f*pitch': 0, 'a*lift': 0.72 }) }],
    [0.72, { hop: 0.12, hipY: 0.01, spRx: -0.04, headRx: -0.22, headRz: -0.12, ...both({ 'f*pitch': 0.55, 'a*lift': 0.9, 'a*out': 0.15, 'a*bend': 2.1, 'a*twist': 0.5 }) }],
    [0.9, { hop: 0, hipY: -0.04, spRx: 0.03, ...both({ 'f*pitch': 0, 'a*lift': 1.0, 'a*out': 0.5, 'a*bend': 1.3, 'a*twist': 0 }) }],
    [1.12, { hipY: 0.004, spRx: -0.12, headRx: -0.24, headRz: 0, ...both({ 'a*lift': 1.55, 'a*out': 0.95, 'a*bend': 0.45, 'a*twist': -0.3 }) }],
    [1.36, { hipY: -0.004, spRx: -0.1, headRx: -0.2, ...both({ 'a*lift': 1.5, 'a*out': 0.9, 'a*bend': 0.5 }) }],
    [1.7, { hop: 0, hipY: 0, spRx: 0, headRx: -0.05, ...both({ 'a*lift': 0.15, 'a*out': 0.15, 'a*bend': 0.4, 'a*twist': 0.2, 'f*pitch': 0, 'f*y': 0 }) }]], { fadeIn: 0.18, fadeOut: 0.24, feel: 1 }),
  // end of a long shift: fists in the back, arch, a yawn at the sky, everything sags
  tired: clip(3.0, [
    [0, { spRx: 0, hipZ: 0, hipRx: 0, headRx: -0.05, headRz: 0, hipY: 0, ...both({ 'a*lift': 0.05, 'a*out': 0.15, 'a*bend': 0.3, 'a*twist': 0.2 }) }],
    [0.45, { spRx: -0.05, ...both({ 'a*lift': -0.62, 'a*out': 0.62, 'a*bend': 1.5, 'a*twist': 0.75 }) }],
    [1.0, { spRx: -0.34, hipZ: 0.055, hipRx: -0.06, headRx: -0.34, headRz: 0.1, hipY: 0.004, ...both({ 'a*lift': -0.66, 'a*out': 0.6, 'a*bend': 1.55 }) }],
    [1.7, { spRx: -0.36, hipZ: 0.055, headRx: -0.38, headRz: -0.14, ...both({ 'a*lift': -0.66, 'a*out': 0.6, 'a*bend': 1.55 }) }],
    [2.2, { spRx: 0.24, hipZ: -0.02, hipRx: 0.04, headRx: 0.24, headRz: 0, hipY: -0.02, ...both({ 'a*lift': 0.3, 'a*out': 0.1, 'a*bend': 0.18, 'a*twist': 0.2 }) }],
    [2.6, { spRx: 0.24, headRx: 0.26, ...both({ 'a*lift': 0.28 }) }],
    [3.0, { spRx: 0, hipZ: 0, hipRx: 0, headRx: -0.05, hipY: 0, ...both({ 'a*lift': 0.05, 'a*out': 0.1, 'a*bend': 0.28 }) }]], { fadeIn: 0.25, fadeOut: 0.35, feel: -0.25 }),
};
/** Small things people do while they stand about. */
export const FIDGETS = {
  lookAround: clip(3.2, [[0, { headRy: 0, spRy: 0 }], [0.5, { headRy: 0.75, spRy: 0.1, headRx: -0.1 }], [1.2, { headRy: 0.8, spRy: 0.1 }], [1.85, { headRy: -0.7, spRy: -0.1 }], [2.6, { headRy: -0.75, spRy: -0.1 }], [3.2, { headRy: 0, spRy: 0 }]], { fadeIn: 0.3, fadeOut: 0.4 }),
  stretch: clip(2.6, [
    [0, { ...both({ 'a*lift': 0.1, 'a*out': 0.15, 'a*bend': 0.3 }), spRx: 0, hipY: 0 }],
    [0.28, both({ 'a*lift': 0.05, 'a*out': 0.06, 'a*bend': 2.4 })], [0.5, both({ 'a*lift': 1.5, 'a*bend': 2.4 })],      // (elbows bent first: nobody gets poked)
    [0.8, { ...both({ 'a*lift': 2.8, 'a*out': 0.0, 'a*bend': 0.8 }), spRx: 0, headRx: -0.18, hipY: 0.004 }],
    [1.35, { ...both({ 'a*lift': 3.05, 'a*out': 0.0, 'a*bend': 0.12 }), spRx: 0.02, headRx: -0.18, spRz: 0.05 }],
    [1.75, { ...both({ 'a*lift': 2.95, 'a*out': 0.0, 'a*bend': 0.2 }), spRz: -0.04, spRx: 0 }],
    [2.0, both({ 'a*lift': 2.0, 'a*out': 0.05, 'a*bend': 2.0 })],
    [2.3, both({ 'a*lift': 0.05, 'a*out': 0.06, 'a*bend': 2.35 })],
    [2.6, { ...both({ 'a*lift': 0.1, 'a*out': 0.1, 'a*bend': 0.3 }), spRx: 0, headRx: 0, spRz: 0, hipY: 0 }]], { fadeIn: 0.25, fadeOut: 0.35 }),
  tapFoot: clip(1.9, [[0, { fRz: 0, fRpitch: 0 }], [0.2, { fRz: 0.05, fRy: 0.02, fRpitch: 0 }], [0.32, { fRy: 0, fRpitch: -0.35 }], [0.48, { fRpitch: 0 }], [0.66, { fRpitch: -0.35 }], [0.82, { fRpitch: 0 }], [1.0, { fRpitch: -0.35 }], [1.16, { fRpitch: 0 }], [1.34, { fRpitch: -0.35 }], [1.5, { fRpitch: 0, fRy: 0, fRz: 0.05 }], [1.68, { fRy: 0.025, fRz: 0.02 }], [1.9, { fRy: 0, fRz: 0 }]], { fadeIn: 0.12, fadeOut: 0.12 }),
  scratch: clip(2.1, [[0, { aLlift: 0.1, aLout: 0.15, aLbend: 0.3, aLtwist: 0.2, headRz: 0 }], [0.25, { aLlift: 0.05, aLbend: 2.35 }], [0.5, { aLlift: 2.35, aLout: 0.02, aLbend: 1.6, aLtwist: 0.35, headRz: -0.1, headRx: 0.06 }], [0.65, { aLbend: 1.85 }], [0.85, { aLbend: 1.55 }], [1.05, { aLbend: 1.85 }], [1.25, { aLbend: 1.55 }], [1.45, { aLbend: 1.65, aLlift: 2.35, aLout: 0.02, headRz: -0.1 }], [1.8, { aLlift: 0.05, aLbend: 2.35 }], [2.1, { aLlift: 0.1, aLout: 0.15, aLbend: 0.3, headRz: 0, headRx: 0 }]], { fadeIn: 0.2, fadeOut: 0.3 }),
};
/** What people do by themselves while they wait (not everybody yawns, so `tired` is only played on purpose). */
export const FIDGET_LIST = Object.values(FIDGETS);

/** Gestures done with the arms alone (no contact), as loops. */
export const LOOPS = {
  wave: clip(0.72, [
    [0, { aRlift: 2.6, aRout: 0.55, aRbend: 0.2, aRtwist: 0, aRhz: -0.15, spRz: -0.05, spRx: -0.06, headRx: -0.12, headRz: 0.06, aLout: 0.3, aLlift: 0.1, aLbend: 0.5, hipX: 0.015 }],
    [0.36, { aRlift: 2.6, aRout: 1.25, aRbend: 0.3, aRhz: 0.25, spRz: 0.03, hipX: 0.0, aLout: 0.36 }],
    [0.72, { aRlift: 2.6, aRout: 0.55, aRbend: 0.2, aRtwist: 0, aRhz: -0.15, spRz: -0.05, spRx: -0.06, headRx: -0.12, headRz: 0.06, aLout: 0.3, aLlift: 0.1, aLbend: 0.5, hipX: 0.015 }],
  ], { loop: true }),
  // the free hand while talking on the phone
  talk: clip(3.4, [
    [0, { aLlift: 0.2, aLout: 0.2, aLbend: 0.7, aLtwist: 0.3, spRy: 0 }], [0.4, { aLlift: 0.55, aLout: 0.45, aLbend: 1.35, aLtwist: -0.45, spRy: 0.06 }], [0.75, { aLlift: 0.6, aLout: 0.3, aLbend: 1.2, aLtwist: -0.1 }],
    [1.1, { aLlift: 0.55, aLout: 0.55, aLbend: 1.3, aLtwist: -0.6, spRy: -0.05 }], [1.7, { aLlift: 0.2, aLout: 0.18, aLbend: 0.7, aLtwist: 0.3 }], [2.5, { aLlift: 0.2, aLout: 0.22, aLbend: 0.75, spRy: 0.04 }], [3.4, { aLlift: 0.2, aLout: 0.2, aLbend: 0.7, aLtwist: 0.3, spRy: 0 }],
  ], { loop: true }),
};

/** Getting into the paint suit, on progress 0..1 (backwards = taking it off). Hat off, legs, sleeves, hood. */
export const SUIT_UP = clip(1, [
  [0, { spRx: 0.05, hipY: 0, headRx: 0, fLy: 0, fLz: 0, ...both({ 'a*lift': 0.3, 'a*out': 0.2, 'a*bend': 0.5, 'a*twist': 0.2 }) }],
  [0.21, { spRx: 0.3, hipRx: 0.09, hipY: -0.085, hipZ: -0.04, headRx: 0.15, fLy: 0.09, fLz: 0.05, fLpitch: 0.2, ...both({ 'a*lift': 0.75, 'a*out': 0.12, 'a*bend': 0.25 }) }],
  [0.3, { spRx: 0.28, hipY: -0.06, fLy: 0, fLz: 0, fLpitch: 0, fRy: 0.08, fRz: 0.04, ...both({ 'a*lift': 0.6, 'a*bend': 0.9 }) }],
  [0.42, { spRx: 0.1, hipRx: 0.04, hipY: -0.01, hipZ: 0, headRx: 0.1, fRy: 0, fRz: 0, ...both({ 'a*lift': 0.35, 'a*out': 0.28, 'a*bend': 1.55, 'a*twist': 0.3 }) }],
  [0.54, { spRx: -0.06, spRy: 0.2, aLlift: 1.45, aLout: 0.25, aLbend: 0.15, aLtwist: 0, aRlift: 0.6, aRout: 0.3, aRbend: 1.5 }],
  [0.68, { spRy: -0.2, aRlift: 1.45, aRout: 0.25, aRbend: 0.15, aRtwist: 0, aLlift: 0.5, aLout: 0.3, aLbend: 1.3 }],
  [0.82, { spRy: 0, spRx: -0.1, headRx: 0.12, ...both({ 'a*lift': 2.35, 'a*out': 0.45, 'a*bend': 1.75, 'a*twist': 0.1 }) }],
  [0.9, { headRx: 0.05, spRx: 0.0, ...both({ 'a*lift': 1.5, 'a*out': 0.3, 'a*bend': 1.9, 'a*twist': 0.3 }) }],
  [1, { spRx: 0.02, hipRx: 0, headRx: -0.05, hipY: 0, ...both({ 'a*lift': 0.2, 'a*out': 0.15, 'a*bend': 0.5, 'a*twist': 0.25 }) }],
]);
