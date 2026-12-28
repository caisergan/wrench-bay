// What things are made of. Each function is one hit on one thing and returns a buffer; r = the generator of that variation.
import { SR, buf, len, mix, strike, modes, white, pink, eq, decay, ends, scale, hz, toPeak, bubble, sweep, shape } from './dsp.mjs';

/** Several hits / layers together: parts = [[buffer, at, gain], ...]. */
export function layers(dur, parts, wrap = false) { const b = buf(dur); for (const [s, at = 0, g = 1] of parts) mix(b, s, at, g, wrap); return b; }
/** A short burst of noise in a band: air, paper, grit. */
export const puff = (r, dur, f, q = 0.8, attack = 0.001) => decay(eq(white(dur, r), 'bp', f, q), attack, dur * 0.9);

// ---- the reward instruments
/** Toy glockenspiel: a thin steel bar, small hard mallet. */
export function glock(note, r, { dur = 1.1, hard = 1 } = {}) {
  const f = typeof note === 'string' ? hz(note) : note, t = 1.0 * (1175 / f) ** 0.55;
  const a = strike(dur, [[f, t, 1], [f * 1.0011, t * 0.8, 0.35], [f * 2.756, t * 0.45, 0.55 * hard], [f * 5.404, t * 0.18, 0.28 * hard], [f * 8.93, t * 0.07, 0.14 * hard]], { contact: 0.00028 });
  return ends(layers(dur, [[a], [strike(0.05, [[1150 * r.pm(0.06), 0.03, 1], [2600 * r.pm(0.06), 0.018, 0.7]], { contact: 0.0004 }), 0, 0.12]]), 0.0002, 0.08);
}
/** Marimba: a tuned wooden bar with its tube, soft mallet. */
export function marimba(note, r, { dur = 0.8, soft = 1 } = {}) {
  const f = typeof note === 'string' ? hz(note) : note, t = 0.62 * (587 / f) ** 0.6;
  const a = strike(dur, [[f, t, 1], [f * 3.932, t * 0.3, 0.42], [f * 9.1, t * 0.1, 0.2]], { contact: 0.0012 * soft * Math.min(1.3, (587 / f) ** 0.85) });
  return ends(layers(dur, [[a], [decay(eq(white(0.03, r), 'lp', 1400, 0.8), 0.0008, 0.025), 0, 0.1], [strike(0.06, [[310 * r.pm(0.04), 0.04, 1], [690 * r.pm(0.04), 0.025, 0.5]], { contact: 0.0014 }), 0, 0.16]]), 0.0003, 0.06);
}
/** Kalimba: a steel tongue on a small wooden box, plucked with the thumb. */
export function kalimba(note, r, { dur = 0.6 } = {}) {
  const f = typeof note === 'string' ? hz(note) : note, t = 0.6 * (587 / f) ** 0.5;
  const a = strike(dur, [[f, t, 1], [f * 1.0016, t * 0.7, 0.3], [f * 2.003, t * 0.45, 0.2], [f * 5.95, t * 0.2, 0.34], [f * 6.27, t * 0.14, 0.2], [f * 12.1, t * 0.04, 0.05]], { contact: 0.0006 });
  return ends(layers(dur, [[a], [strike(0.12, [[236, 0.07, 1], [418, 0.05, 0.8], [905, 0.025, 0.4]], { contact: 0.001 }), 0, 0.2], [puff(r, 0.012, 3800, 0.9, 0.0004), 0, 0.05]]), 0.0003, 0.06);
}
/** A coin on a coin: a tiny disc, two or three quick bounces, with a clear note. */
export function coin(note, r, { dur = 0.34, bounce = 2 } = {}) {
  const f = typeof note === 'string' ? hz(note) : note, b = buf(dur); let at = 0, g = 1;
  for (let i = 0; i <= bounce; i++) {
    mix(b, strike(dur - at, [[f, 0.26, 1], [f * 1.0024, 0.2, 0.5], [f * 1.505, 0.12, 0.3], [f * 2.31, 0.1, 0.34 * r.pm(0.3)], [f * 3.62, 0.05, 0.2 * r.pm(0.3)]], { contact: 0.00016 }), at, g);
    at += r.in(0.028, 0.04) * 0.72 ** i; g *= 0.5;
  }
  return ends(b, 0.0002, 0.05);
}

// ---- materials
/** Solid steel tool / die-cast part. f = its lowest mode; ring = how long it sings. */
export const steel = (r, f = 1250, { dur = 0.22, ring = 0.1, contact = 0.00035, grit = 0.2 } = {}) =>
  strike(dur, modes(f, [1, 1.61, 2.42, 3.37, 4.61, 6.1], ring, [1, 0.8, 0.62, 0.4, 0.26, 0.14], { damp: 0.75, r, spread: 0.035 }), { contact, grit, r });
/** Thin tin: a can, a cap, a sheet. Many modes, papery highs. */
export const tin = (r, f = 640, { dur = 0.2, ring = 0.09, contact = 0.0005 } = {}) =>
  strike(dur, modes(f, [1, 1.53, 1.88, 2.41, 2.97, 3.66, 4.7, 5.9, 7.4], ring, [0.8, 1, 0.7, 0.75, 0.5, 0.42, 0.3, 0.2, 0.1], { damp: 0.45, r, spread: 0.05 }), { contact, grit: 0.35, r });
/** Moulded plastic: short, dry. */
export const plastic = (r, f = 520, { dur = 0.12, ring = 0.036, contact = 0.0007 } = {}) =>
  strike(dur, modes(f, [1, 1.72, 2.63, 4.1, 6.3], ring, [1, 0.9, 0.55, 0.32, 0.16], { damp: 0.5, r, spread: 0.05 }), { contact, grit: 0.25, r });
/** Wood: a block, a bench, a drawer front. */
export const wood = (r, f = 480, { dur = 0.16, ring = 0.06, contact = 0.0008 } = {}) =>
  strike(dur, modes(f, [1, 2.57, 3.9, 5.2, 7.7], ring, [1, 0.6, 0.34, 0.22, 0.1], { damp: 0.7, r, spread: 0.04 }), { contact, grit: 0.15, r });
/** Rubber: a soft push, hardly any ring, a breath of air. */
export const rubber = (r, f = 150, { dur = 0.16, ring = 0.075, contact = 0.0032 } = {}) =>
  layers(dur, [[strike(dur, modes(f, [1, 1.9, 3.1, 4.6], ring, [1, 1, 0.9, 0.5], { damp: 0.35, r, spread: 0.05 }), { contact: contact * 0.55, grit: 0.4, r })], [puff(r, 0.05, 620, 0.7, 0.002), 0, 0.28]]);
/** Paper or card: one flick. */
export const flick = (r, f = 2600, dur = 0.03) => decay(eq(eq(white(dur, r), 'bp', f, 0.6), 'hp', 700), 0.0011, dur * 0.85);
/** Air let out of a hose. */
export function hiss(r, dur, { from = 5200, to = 3000, q = 0.6, pts = null } = {}) { const b = sweep(pink(dur, r), (t) => from + (to - from) * (t / dur), q); return shape(eq(b, 'hp', 600), pts || [[0, 0], [0.012, 1], [dur * 0.45, 0.5], [dur, 0]], 0.6); }
export { SR, len, scale, toPeak, bubble };
