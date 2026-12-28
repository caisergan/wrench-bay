// The street, the quay with a rod in your hand, and the time trial: a bus, other people's tyres, a ferry at its ropes, a float, a fish, a ghost.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, lap, sweep, lerp, toPeak, strike, bubble, hz } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, rubber, puff, hiss } from '../lib/things.mjs';
import { rub, squeak } from './yard.mjs';
import { chuff } from './special.mjs';

const TAU = Math.PI * 2;
/** A folding door on air: four leaves knock past each other, the rubber edge meets. */
function folds(b, r, at, d, shut) {
  mix(b, hiss(r, d, { from: 2400, to: 1500, pts: [[0, 0], [0.03, 0.8], [d * 0.8, 0.5], [d, 0]] }), at, 0.22);
  for (let k = 0; k < 4; k++) mix(b, layers(0.14, [[toPeak(plastic(r, 420 * r.pm(0.08), { ring: 0.04, contact: 0.0011 })), 0, 0.8], [toPeak(steel(r, 1250 * r.pm(0.08), { ring: 0.03 })), 0.002, 0.25]]), at + d * (0.12 + 0.24 * k) * r.pm(0.05), 0.34 * r.pm(0.15));
  mix(b, toPeak(rubber(r, shut ? 205 : 240, { ring: 0.07, contact: 0.004 })), at + d, shut ? 0.8 : 0.45); if (shut) mix(b, toPeak(plastic(r, 520, { ring: 0.04, contact: 0.001 })), at + d + 0.004, 0.35);
}
/** The brake lets its air out: "tsss", round at the front, gone in half a second. */
const airBrake = (r, d) => { const b = eq(sweep(pink(d, r), (t) => lerp(4300, 1700, (t / d) ** 0.6), 0.55), 'hp', 600); return shape(toPeak(b), [[0, 0], [0.01, 1], [0.12, 0.75], [d * 0.6, 0.3], [d, 0]], 0.4); };
function busStop(r) { const b = buf(1.35); mix(b, toPeak(rubber(r, 180, { ring: 0.09, contact: 0.004 })), 0, 0.4); mix(b, airBrake(r, 0.6), 0, 0.62); folds(b, r, 0.56, 0.52, false); return room(b, { wet: 0.1, rt: 0.26 }); }
/** Shut, brake off, and a big slow engine leans into it: its loop does not exist, a bus is nobody's car. */
function busGo(r) {
  const b = buf(2.05); folds(b, r, 0, 0.42, true); mix(b, airBrake(r, 0.4), 0.56, 0.42);
  let t = 0.72, k = 0; while (t < 1.9) { const u = (t - 0.72) / 1.2; mix(b, chuff(r, 0.13, 168 * (1 + 0.24 * u) * r.pm(0.03), { rough: 0.4, dark: 1500 }), t, (0.34 + 0.12 * (k % 3 === 0)) * Math.min(1, u * 5 + 0.3) * (1 - u) ** 0.7); t += 1 / lerp(17, 30, u); k++; }
  return room(b, { wet: 0.1, rt: 0.26 });
}
/** Somebody else's car goes by: only its tyres. small, middle, heavy differ in width and weight, not in loudness. */
function carBy(r, { body, air, turn, grit }) {
  const L = 1.6, b = lap(white(L, r), (w) => eq(eq(w, 'bp', body, 0.7), 'lp', 1900)), a = lap(white(L, r), (w) => eq(w, 'bp', air, 0.6)), o = buf(L); toPeak(b); toPeak(a);
  for (let i = 0; i < o.length; i++) { const u = i / o.length; o[i] = b[i] * (1 + 0.16 * Math.sin(TAU * turn * u) + 0.08 * Math.sin(TAU * 3 * u + 1)) + a[i] * 0.3 * (1 + 0.1 * Math.sin(TAU * 2 * u)); }
  for (let i = 0; i < grit; i++) mix(o, decay(eq(white(0.012, r), 'bp', r.in(900, 2400), 1), 0.0006, 0.01), r() * L, r.in(0.05, 0.2), true); return o;
}
/** The ferry lies down against the quay: a tyre fender groans, a rope as thick as an arm takes the weight, water is pressed out between them. */
function dock(r) {
  const b = buf(2.1), g = (at, d, f, up, lv) => { const s = squeak(d, (t) => f * (1 + up * Math.sin(Math.PI * t / d) + 0.03 * Math.sin(t * 37)), r, { rough: 0.35, q: 8 }); for (let i = 0; i < s.length; i++) s[i] *= 0.35 + 0.65 * Math.max(0, Math.sin(TAU * (15 + 9 * i / s.length) * i / SR)) ** 2; mix(b, shape(eq(toPeak(s), 'lp', 1600), [[0, 0], [0.12, 0.7], [d * 0.6, 1], [d, 0]]), at, lv); };
  mix(b, toPeak(rubber(r, 160, { ring: 0.16, contact: 0.006, dur: 0.3 })), 0, 0.75); g(0.03, 0.75, 293.66, 0.16, 0.42); g(0.95, 0.85, 220, 0.12, 0.34);
  mix(b, shape(toPeak(sweep(white(1.3, r), (t) => lerp(1300, 480, t / 1.3), 0.5)), [[0, 0], [0.2, 0.8], [0.5, 1], [1.3, 0]], 0.5), 0.12, 0.2); for (let k = 0; k < 12; k++) mix(b, bubble(r.in(340, 900), { rise: 0.3, amp: r.in(0.05, 0.16) }), 0.35 + r() * 1.2);
  for (let k = 0; k < 9; k++) mix(b, toPeak(wood(r, r.in(500, 900), { ring: 0.012 })), 0.98 + k * 0.075 * r.pm(0.3), r.in(0.04, 0.12)); return room(b, { wet: 0.2, rt: 0.4, size: 1.5 });
}

// ---- the rod
/** The rod whips through the air, line runs off the reel in thin clicks until the float is down (0.75 s, as in play/fishing.js). */
function cast(r, i) {
  const b = buf(0.78), d = [0.2, 0.18, 0.22][i], s = sweep(white(d, r), (t) => { const u = t / d; return u < 0.55 ? lerp(700, 2600, (u / 0.55) ** 1.6) : lerp(2600, 1200, (u - 0.55) / 0.45); }, 2.4);
  mix(b, shape(toPeak(s), [[0, 0], [d * 0.55, 1], [d, 0]]), 0, 0.9); mix(b, shape(eq(white(d, r), 'bp', 900, 0.6), [[0, 0], [d * 0.5, 1], [d, 0]]), 0, 0.3);
  let t = d * 0.75; while (t < 0.72) { const u = t / 0.72; mix(b, toPeak(plastic(r, 2100 * r.pm(0.05), { ring: 0.006, contact: 0.00018, dur: 0.02 })), t, 0.17 * (1 - u) ** 0.5 * r.pm(0.2)); t += 1 / lerp(95, 38, u); }
  return b;
}
/** Something small goes into calm water: a tap, the hole closes with one round note, a drop comes after. */
const plop = (r, i) => { const f = [440, 392, 494, 415][i]; return layers(0.3, [[puff(r, 0.02, 1900, 0.7, 0.0008), 0, 0.35], [toPeak(bubble(f * r.pm(0.02), { rise: 0.55, t60: 0.13 })), 0.012, 1], [toPeak(bubble(f * 1.9 * r.pm(0.05), { rise: 0.3, t60: 0.05 })), 0.085, 0.24], [toPeak(bubble(f * 2.4 * r.pm(0.05), { rise: 0.3, t60: 0.04 })), 0.14 + 0.02 * i, 0.14]]); };
/** The float goes under: one quick "blup" with a hard front, high enough to stand over the waves. The game plays it twice. */
const dip = (r, i) => { const f = [740, 740, 698][i] * r.pm(0.01), d = 0.095, s = buf(0.12); let p = 0; for (let k = 0; k < d * SR; k++) { const u = k / (d * SR); p += TAU * f * (1 + 0.62 * u ** 1.3) / SR; s[k] = (Math.sin(p) + 0.3 * Math.sin(2 * p)) * Math.min(1, k / (0.0016 * SR)) * Math.exp(-4.2 * u) * (1 - u ** 6); } return layers(0.13, [[toPeak(s), 0, 1], [toPeak(wood(r, 1650 * r.pm(0.05), { ring: 0.012, contact: 0.0004 })), 0, 0.34], [puff(r, 0.03, 2300, 0.8, 0.001), 0.003, 0.16]]); };
/** You pull: the line jumps out of the water and goes tight like a string, the rod bends and creaks. */
function strikeLine(r, i) {
  const d = 0.42, b = buf(d + 0.06), s = buf(d), lo = hz('A3'), hi = hz(['A4', 'B4', 'A4'][i]); let p = 0; for (let k = 0; k < s.length; k++) { const t = k / SR, f = lerp(lo, hi, Math.min(1, t / 0.085) ** 0.6) * (1 + 0.012 * Math.sin(TAU * 21 * t)); p += f / SR; for (let h = 1; h < 9; h++) s[k] += Math.sin(TAU * p * h + h) / h * Math.exp(-t * (3 + h * 2.2)); }
  mix(b, shape(toPeak(s), [[0, 0], [0.012, 0.8], [0.09, 1], [0.24, 0.45], [d, 0]]), 0, 0.75); mix(b, shape(toPeak(sweep(white(0.16, r), (t) => 1200 + 14000 * t, 1.1)), [[0, 0], [0.01, 1], [0.08, 0.6], [0.16, 0]]), 0, 0.42);
  mix(b, rub(r, 0.2, { from: 520, to: 760, q: 3, grain: 0.9, rate: 130 }), 0.08, 0.5); mix(b, toPeak(wood(r, 700, { ring: 0.03 })), 0, 0.3); return room(b, { wet: 0.05, rt: 0.18 });
}
/** The reel: a pawl on a small wheel, eighteen teeth in the loop, every sixth a little heavier. The game slows it down under load, and it gets lower by itself. */
function reel(r) {
  const L = 1, n = 18, b = buf(L); for (let k = 0; k < n; k++) mix(b, layers(0.06, [[toPeak(steel(r, 1950 * r.pm(0.025), { ring: 0.02, contact: 0.00028, dur: 0.05 })), 0, 0.7], [toPeak(plastic(r, 880 * r.pm(0.03), { ring: 0.022, contact: 0.0005 })), 0.001, 0.8], [toPeak(wood(r, 470, { ring: 0.02 })), 0.001, 0.35]]), (k + 0.5) * L / n, (k % 6 === 0 ? 1 : 0.74) * r.pm(0.1), true);
  const w = buf(L); for (let i = 0; i < w.length; i++) { const p = TAU * i / w.length; w[i] = Math.sin(440 * p) + 0.5 * Math.sin(880 * p + 1) + 0.3 * Math.sin(1320 * p); } mix(b, toPeak(w), 0, 0.03); return mix(b, lap(white(L, r), (q) => eq(q, 'bp', 1300, 0.8)), 0, 0.05);
}
/** Up through the surface: water tears open, a wing of it falls back, single drops run off. */
function splash(r, i) {
  const b = buf(1.05), s = sweep(white(0.55, r), (t) => lerp(2700, 750, Math.min(1, t / 0.4)), 0.5); mix(b, shape(toPeak(s), [[0, 0], [0.008, 0.8], [0.05, 1], [0.2, 0.45], [0.55, 0]], 0.4), 0, 0.72); mix(b, toPeak(bubble(300 * r.pm(0.1), { rise: 0.6, t60: 0.16 })), 0.01, 0.45);
  mix(b, shape(toPeak(eq(white(0.3, r), 'bp', 1500, 0.5)), [[0, 0], [0.05, 1], [0.3, 0]], 0.4), 0.2 + 0.03 * i, 0.3); let t = 0.2; for (let k = 0; k < 17; k++) { const f = r.in(620, 1700); mix(b, bubble(f, { rise: 0.3, amp: r.in(0.12, 0.42) * (1 - k / 22), t60: 0.05 }), t); mix(b, puff(r, 0.01, f * 2, 0.9, 0.0005), t, 0.12); t += r.in(0.015, 0.075); }
  return room(b, { wet: 0.06, rt: 0.2 });
}
/** An old boot, a hubcap: a hollow "bonk" that sinks a little, and water that glugs out of it. */
function bonk(r, i) {
  const b = buf(0.62), d = 0.16, s = buf(d), a = hz(['A4', 'F#4'][i]), z = hz(['F#4', 'D4'][i]); let p = 0; for (let k = 0; k < s.length; k++) { const u = k / s.length; p += TAU * lerp(a, z, u ** 0.5) / SR; s[k] = (Math.sin(p) + 0.5 * Math.sin(2.01 * p) + 0.22 * Math.sin(3.4 * p)) * Math.exp(-5 * u); }
  mix(b, shape(toPeak(s), [[0, 0], [0.002, 1], [d, 0]]), 0, 0.8); mix(b, toPeak(wood(r, i ? 520 : 640, { ring: 0.04, contact: 0.0008 })), 0, 0.6); mix(b, toPeak(rubber(r, 240, { ring: 0.07 })), 0, 0.4);
  [0.15, 0.25, 0.37].forEach((t, k) => mix(b, toPeak(bubble([430, 520, 640][k] * r.pm(0.06), { rise: 0.55, t60: 0.1 })), t, [0.42, 0.34, 0.22][k])); for (let k = 0; k < 5; k++) mix(b, bubble(r.in(800, 1500), { rise: 0.3, amp: r.in(0.08, 0.2), t60: 0.04 }), 0.3 + r() * 0.22); return room(b, { wet: 0.08, rt: 0.2 });
}

// ---- the lap
/** Air pushed aside by a car under the arch. */
const whoosh = (r, i) => { const d = 0.56, a = 0.2 + 0.03 * i, b = sweep(pink(d, r), (t) => (t < a ? lerp(420, 1750, (t / a) ** 1.5) : lerp(1750, 380, ((t - a) / (d - a)) ** 0.6)), 0.7); return shape(toPeak(b), [[0, 0], [a * 0.5, 0.35], [a, 1], [a + 0.12, 0.42], [d, 0]], 0.3); };
/** The ghost: breath on a glass, D over A, a step lower when it has gone by. No engine. */
function ghost(r, i) {
  const d = 1.25, b = buf(d), n = white(d, r); [['A5', 1], ['D6', 0.8], ['F#6', 0.35]].forEach(([k, g], v) => { const f = hz(k), y = sweep(Float64Array.from(n), (t) => f * (t < 0.5 ? 1.008 : 1.008 - 0.1 * Math.min(1, (t - 0.5) / 0.35)), 26 - 5 * v); mix(b, toPeak(y), 0, g); });
  mix(b, toPeak(sweep(white(d, r), (t) => lerp(900, 2100, Math.sin(Math.PI * Math.min(1, t / 1.1))), 0.8)), 0, 0.42); return room(shape(toPeak(b), [[0, 0], [0.18, 0.4], [0.46 + 0.05 * i, 1], [0.7, 0.6], [d, 0]]), { wet: 0.35, rt: 0.5, size: 1.6 });
}

export default {
  bus_stop: { rate: 24000, keep: 30, cls: 'start', trim: -4, make: (_, r) => busStop(r), fout: 0.05 },
  bus_go: { rate: 16000, keep: 32, cls: 'start', trim: -4, make: (_, r) => busGo(r), fout: 0.12 },
  car_by_small: { rate: 16000, keep: 28, cls: 'engine', trim: -8, loop: true, make: (_, r) => carBy(r, { body: 820, air: 2100, turn: 17, grit: 26 }) },
  car_by_mid: { rate: 16000, keep: 28, cls: 'engine', trim: -8, loop: true, make: (_, r) => carBy(r, { body: 600, air: 1650, turn: 13, grit: 30 }) },
  car_by_big: { rate: 16000, keep: 28, cls: 'engine', trim: -7, loop: true, make: (_, r) => carBy(r, { body: 400, air: 1150, turn: 9, grit: 44 }) },
  dock: { rate: 16000, keep: 34, cls: 'start', trim: -5, make: (_, r) => dock(r), fout: 0.12 },

  rod_cast: { rate: 24000, cls: 'start', trim: -4, n: 2, make: (i, r) => cast(r, i) },
  plop: { rate: 24000, cls: 'start', trim: -4, n: 4, make: (i, r) => plop(r, i) },
  dip: { rate: 24000, cls: 'action', trim: 0, n: 3, make: (i, r) => dip(r, i) },
  strike: { rate: 24000, cls: 'action', trim: -3, long: true, n: 3, make: (i, r) => strikeLine(r, i), fout: 0.04 },
  reel: { rate: 24000, cls: 'work', trim: -3, loop: true, make: (_, r) => reel(r) },
  splash: { rate: 24000, keep: 32, cls: 'action', trim: -3, n: 2, make: (i, r) => splash(r, i), fout: 0.06 },
  bonk: { rate: 24000, cls: 'action', trim: -3, n: 2, make: (i, r) => bonk(r, i), fout: 0.04 },

  whoosh: { rate: 24000, keep: 32, cls: 'start', trim: -3, n: 2, make: (i, r) => whoosh(r, i) },
  ghost: { rate: 16000, keep: 32, cls: 'start', trim: -6, n: 1, make: (i, r) => ghost(r, i), fout: 0.1 },
};
