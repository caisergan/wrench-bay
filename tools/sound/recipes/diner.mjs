// The Greasy Spoon and the lunch run: the bell on the counter, china on tin and on wood, a terrace full of people who are fine, lunch boxes.
import { SR, buf, mix, press, room, eq, white, shape, decay, lap, toPeak, strike, modes, hz, ends } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, puff } from '../lib/things.mjs';
import { say, SOFT } from './voices.mjs';
import { clap } from './special.mjs';
import { syllable } from './places.mjs';

/** A plate of thick diner china: glazed clay, two close modes that rub against each other, over soon. */
export const china = (r, f, ring = 0.09, dur = 0.24) => toPeak(strike(dur, modes(f, [1, 1.008, 1.71, 2.36, 3.2, 4.4], ring, [1, 0.55, 0.62, 0.4, 0.22, 0.1], { damp: 0.75, r, spread: 0.006 }), { contact: 0.0004, grit: 0.15, r }));
const outside = (b, wet = 0.06) => room(b, { wet, rt: 0.2 });

/** The bell on the counter: a steel dome and a button. Always the same bell, so always the same note; only the hand is another one each time. */
function ting(r, i) {
  const f = hz('D7'), hard = [0.65, 0.3, 1][i], beat = [1.0012, 1.0026, 1.0019][i], dome = () => strike(0.62, [[f, [0.6, 0.45, 0.62][i], 1], [f * beat, 0.42, [0.5, 0.75, 0.35][i]], [f * 2.2449, 0.26, 0.4 * hard], [f * 3.3636, 0.1, 0.2 * hard]], { contact: 0.00022 + 0.00012 * (1 - hard) }), b = buf(0.62);
  mix(b, dome(), 0.004, 1); if (i === 2) mix(b, dome(), 0.036, 0.3);                                          // (the clapper touches it once more)
  toPeak(b); mix(b, toPeak(plastic(r, 1150 * r.pm(0.06), { ring: 0.012, contact: 0.0004 })), 0, 0.16 + 0.08 * hard); mix(b, toPeak(wood(r, 420 * r.pm(0.06), { ring: 0.03 })), 0.002, 0.12);
  return outside(b, 0.08);
}
/** Lunch box: the wire latch snaps up, the lid pops, falls open on the table. */
function latch(r, i) {
  const b = buf(0.46), open = [0.2, 0.235, 0.18][i];
  mix(b, toPeak(steel(r, 2250 * r.pm(0.06), { ring: 0.03, contact: 0.0003 })), 0, 0.75); mix(b, toPeak(plastic(r, 1100 * r.pm(0.05), { ring: 0.014 })), 0.001, 0.3);
  mix(b, toPeak(tin(r, 760 * r.pm(0.06), { ring: 0.06, contact: 0.0005 })), 0.062, 0.8); mix(b, puff(r, 0.05, 1500, 0.6, 0.004), 0.064, 0.22);
  mix(b, toPeak(tin(r, 540 * r.pm(0.06), { ring: 0.07, contact: 0.0009 })), open, 0.55); mix(b, toPeak(wood(r, 360 * r.pm(0.05), { ring: 0.04, contact: 0.0012 })), open, 0.4);
  return outside(press(b, 1.6), 0.1);
}
/** A full lunch box is put down: tin on wood, and what is inside moves over once. */
function box(r, i) {
  const b = buf(0.32); mix(b, toPeak(tin(r, 410 * r.pm(0.06), { ring: 0.07, contact: 0.0011 })), 0, 0.7); mix(b, toPeak(wood(r, 265 * r.pm(0.05), { ring: 0.06, contact: 0.0018 })), 0, 0.9);
  mix(b, toPeak(steel(r, 2500 * r.pm(0.08), { ring: 0.04, dur: 0.1 })), 0.034 + 0.008 * i, 0.16); mix(b, toPeak(wood(r, 620 * r.pm(0.08), { ring: 0.025 })), 0.058 + 0.006 * i, 0.26); mix(b, toPeak(tin(r, 900 * r.pm(0.06), { ring: 0.03 })), 0.092, 0.14);
  return outside(press(b, 1.9), 0.12);
}
/** Eight people clap for a second and a half, each with their own hands; they stop one after the other. */
function clapping(r) {
  const b = buf(1.75); for (let m = 0; m < 8; m++) {
    const f = [950, 1300, 1100, 1650, 1400, 1200, 1800, 1000][m], gap = [0.2, 0.17, 0.215, 0.158, 0.185, 0.176, 0.15, 0.206][m]; let t = [0, 0.03, 0.07, 0.1, 0.13, 0.17, 0.22, 0.27][m]; const stop = [1.3, 1.52, 1.22, 1.45, 1.36, 1.56, 1.18, 1.48][m];
    while (t < stop) { mix(b, clap(r, f * r.pm(0.08)), t, r.in(0.5, 1) * (t > 1.15 ? 0.7 : 1)); t += gap * r.pm(0.1); }
  }
  return room(b, { wet: 0.14, rt: 0.26 });
}
/** "Hey!", three of them, not quite together: a breath, then a bright vowel that lifts and lets go. */
function hey(r, i) {
  const b = buf(0.62), who = [[1, 3, 0], [4, 5, 1]][i];
  who.forEach((w, k) => {
    const at = [0, 0.03, 0.055][k], d = [0.44, 0.4, 0.47][k];
    mix(b, shape(eq(eq(white(0.09, r), 'bp', 1500, 0.8), 'hp', 500), [[0, 0], [0.03, 1], [0.09, 0]]), at, 0.1);
    mix(b, say(w, d, [[0, 1], [0.28, 3], [0.6, 3], [1, 1]], [[0, 'e'], [0.55, 'e'], [1, 'i']], [[0, 0], [0.14, 1], [0.5, 0.85], [1, 0]], r), at + 0.03, [1, 0.8, 0.75][k]);
  });
  return b;
}
/** A terrace at noon: light voices close together, somebody laughs once, forks and glasses. No word can be made out. */
function terrace(r) {
  const L = 4.4, b = buf(L), V = [146.8, 164.8, 185, 220, 246.9, 293.7, 220];
  V.forEach((f0, v) => { let t = r() * L; const end = t + L - 0.8; while (t < end) { const n = 3 + Math.floor(r() * 5); for (let w = 0; w < n && t < end; w++) { mix(b, syllable(f0 * r.pick([1, 1, 1.12, 0.89, 1.19]), r.in(0.08, 0.17), r.in(360, 800), r.in(950, 2100), r), t, r.in(0.35, 1) * (v > 4 ? 0.8 : 1), true); t += r.in(0.1, 0.2); } t += r.in(0.3, 1.3); } });
  [246.9, 246.9, 220, 220, 185].forEach((f, k) => mix(b, syllable(f, 0.1, 760, 1300, r), 2.9 + k * 0.155, 1.1 - 0.16 * k, true));                                                                 // ha-ha-ha
  lap(b, (w) => eq(w, 'lp', 2300)); toPeak(b, 0.6);
  for (const [t, f, g, what] of [[0.35, 1500, 0.8, china], [0.5, 1720, 0.45, china], [1.3, 3300, 0.5, null], [1.42, 3100, 0.35, null], [2.1, 1380, 0.6, china], [2.75, 2349, 0.45, null], [3.5, 1610, 0.7, china], [3.62, 3400, 0.4, null], [4.05, 1450, 0.4, china]])
    mix(b, what ? what(r, f, 0.07) : toPeak(steel(r, f, { ring: 0.05, contact: 0.0003, dur: 0.12 })), t, 0.13 * g, true);
  return lap(b, (w) => room(w, { wet: 0.35, rt: 0.35, dark: 2600 }), 2);
}

export default {
  ting: { rate: 24000, cls: 'alert', trim: -7, tuned: true, n: 3, make: (i, r) => ting(r, i), fout: 0.1 },
  // china on the tin tray, china on the wooden table: it rocks once before it lies
  plate_tin: { rate: 24000, cls: 'often', trim: -1, n: 5, make: (i, r) => outside(layers(0.26, [[china(r, 1560 * r.pm(0.07), 0.08), 0, 0.8], [toPeak(tin(r, 610 * r.pm(0.06), { ring: 0.05, contact: 0.0007 })), 0.001, 0.6], [china(r, 1500 * r.pm(0.07), 0.05), r.in(0.034, 0.05), 0.3], [toPeak(tin(r, 700 * r.pm(0.06), { ring: 0.03 })), r.in(0.066, 0.085), 0.16]])) },
  plate_wood: { rate: 24000, cls: 'often', trim: 0, n: 5, make: (i, r) => outside(layers(0.24, [[china(r, 1390 * r.pm(0.06), 0.05), 0, 0.7], [toPeak(wood(r, 355 * r.pm(0.06), { ring: 0.045, contact: 0.0014 })), 0, 0.85], [china(r, 1330 * r.pm(0.06), 0.035), r.in(0.036, 0.052), 0.3], [toPeak(wood(r, 420 * r.pm(0.06), { ring: 0.025 })), r.in(0.037, 0.05), 0.24]])) },
  tin_latch: { rate: 24000, cls: 'action', trim: -5, n: 3, make: (i, r) => latch(r, i) },
  tin_wood: { rate: 24000, cls: 'action', trim: -4, n: 3, make: (i, r) => box(r, i) },
  // somebody of the crew has eaten well: "mmh", the mouth stays shut
  mmh: { rate: 16000, keep: 36, cls: 'voice', long: true, n: 4, make: (i, r) => say([0, 2, 5, 1][i], [0.56, 0.62, 0.5, 0.54][i], [[0, 1], [0.22, 3], [0.5, 2], [1, 0]], [[0, 'm'], [0.3, 'm'], [0.45, 'u'], [0.6, 'm'], [1, 'm']], SOFT, r), fout: 0.03 },
  clapping: { rate: 24000, keep: 32, cls: 'action', trim: -4, long: true, make: (_, r) => clapping(r), fout: 0.08 },
  hey: { rate: 16000, keep: 36, cls: 'voice', trim: 1, long: true, n: 2, make: (i, r) => hey(r, i), fout: 0.05 },
  terrace: { rate: 16000, keep: 34, cls: 'room', trim: 6, loop: true, make: (_, r) => terrace(r) },
};
