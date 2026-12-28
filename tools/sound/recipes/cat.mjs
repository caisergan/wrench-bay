// The garage cat: one small grown cat, always the same throat. Low for a cat (it never goes above E5), so it is warm and never shrill.
// Voice: the harmonics of its cords one by one, each as loud as the mouth lets it through at that moment, and a little breath.
// Purr: 26 pushes a second, in and out with the breath. The deep part is for the hand; what a phone plays is the soft crackle on top.
import { SR, buf, mix, room, eq, white, shape, decay, lap, lerp, toPeak, strike, bubble, hz, sweep } from '../lib/dsp.mjs';
import { layers, wood, plastic, rubber, puff } from '../lib/things.mjs';
import { rub } from './yard.mjs';

const TAU = Math.PI * 2;
/** The mouth: three resonances [Hz, level] and how open it is. */
const MOUTH = { m: [[340, 0.8], [1150, 0.12], [2500, 0.03], 0.42], i: [[520, 1], [2050, 0.42], [3000, 0.16], 0.8], e: [[820, 1], [1850, 0.5], [2950, 0.16], 1], a: [[980, 1], [1500, 0.62], [2850, 0.14], 1], o: [[640, 1], [1080, 0.42], [2700, 0.07], 0.8], u: [[460, 1], [860, 0.22], [2600, 0.04], 0.55] };
const at = (list, u) => { let i = 0; while (i < list.length - 2 && u >= list[i + 1][0]) i++; const [a, x] = list[i], [b, y] = list[Math.min(i + 1, list.length - 1)], k = b > a ? Math.min(1, Math.max(0, (u - a) / (b - a))) : 1; return [x, y, k * k * (3 - 2 * k)]; };
/** notes = [[0..1, note or Hz], ...], mouth = [[0..1, vowel], ...], env, roll = [until 0..1, depth]: the "rr" of a greeting, breath 0..1. */
function call(d, notes, mouth, env, r, { roll = null, breath = 0.1, soft = 1.12 } = {}) {
  const N = Math.round(d * SR), out = buf(d), H = 15, amp = new Float64Array(H + 1), step = new Float64Array(H + 1), to = new Float64Array(H + 1), list = notes.map(([t, n]) => [t, typeof n === 'number' ? n : hz(n)]), G = 96; let p = 0, j = 0, want = 0;
  const air = white(d, r), hush = buf(d); let open = 0;
  for (let i = 0; i < N; i++) {
    const u = i / N;
    if (i % G === 0) {
      const [f0, f1, k] = at(list, u), f = f0 * (f1 / f0) ** k, [x, y, q] = at(mouth, u), A = MOUTH[x], B = MOUTH[y]; open = lerp(A[3], B[3], q); want = (r() - 0.5) * 0.4 + want * 0.6;
      for (let h = 1; h <= H; h++) { let g = 0.02; for (let n = 0; n < 3; n++) { const F = lerp(A[n][0], B[n][0], q), L = lerp(A[n][1], B[n][1], q), w = 95 + F * 0.085; g += L / Math.sqrt(1 + ((h * f - F) / w) ** 2); } to[h] = f * h > 7000 ? 0 : g * open / h ** (soft - 0.45); step[h] = (to[h] - amp[h]) / G; }
      call.f = f;
    }
    j += (want - j) * 0.0009; p += call.f * (1 + 0.02 * j + 0.005 * Math.sin(TAU * 6.1 * i / SR)) / SR; let s = 0; for (let h = 1; h <= H; h++) { amp[h] += step[h]; s += amp[h] * Math.sin(TAU * p * h + h * h * 0.35); }
    const rr = roll && u < roll[0] ? 1 - roll[1] * (0.5 + 0.5 * Math.cos(TAU * 27 * i / SR)) * Math.min(1, (roll[0] - u) / 0.12) : 1; out[i] = s * rr; hush[i] = air[i] * open * rr;
  }
  toPeak(out); mix(out, toPeak(eq(eq(hush, 'bp', 1700, 0.7), 'lp', 5200)), 0, breath); return room(shape(out, env.map(([t, l]) => [t * d, l])), { wet: 0.07, rt: 0.2 });
}
const LONG = [[0, 0], [0.09, 0.5], [0.3, 1], [0.65, 0.8], [1, 0]], SHORT = [[0, 0], [0.12, 0.85], [0.4, 1], [1, 0]];
const MEOW = [
  (r) => call(0.68, [[0, 'A4'], [0.3, 'D5'], [0.6, 594], [1, 'A4']], [[0, 'm'], [0.14, 'i'], [0.38, 'a'], [0.7, 'o'], [1, 'u']], LONG, r),                                  // "meow", the usual one
  (r) => call(0.36, [[0, 'B4'], [0.35, 'D5'], [1, 'A4']], [[0, 'm'], [0.2, 'i'], [0.55, 'e'], [1, 'o']], SHORT, r),                                                              // "mew"
  (r) => call(0.52, [[0, 'A4'], [0.4, 'B4'], [1, 'E5']], [[0, 'm'], [0.2, 'e'], [0.6, 'a'], [1, 'i']], [[0, 0], [0.12, 0.6], [0.5, 1], [0.8, 0.8], [1, 0]], r),               // a question
  (r) => call(0.92, [[0, 'A4'], [0.22, 'D5'], [0.45, 'E5'], [0.7, 'D5'], [1, 'F#4']], [[0, 'm'], [0.12, 'i'], [0.32, 'e'], [0.55, 'a'], [0.8, 'o'], [1, 'u']], LONG, r),        // where is my dinner
  (r) => call(0.4, [[0, 'F#4'], [0.4, 'A4'], [1, 'F#4']], [[0, 'm'], [0.3, 'a'], [0.7, 'o'], [1, 'm']], SHORT, r, { breath: 0.3, soft: 1.45 }),                                     // half asleep
  (r) => call(0.74, [[0, 'F#4'], [0.28, 'A4'], [0.55, 'D5'], [1, 'B4']], [[0, 'm'], [0.3, 'u'], [0.5, 'a'], [0.75, 'e'], [1, 'u']], LONG, r, { roll: [0.36, 0.75] }),                // "mrr-ow"
];
const CHIRP = [[0.27, 'D4', 'A4', 'D5'], [0.32, 'E4', 'A4', 'B4'], [0.24, 'F#4', 'B4', 'E5'], [0.36, 'D4', 'F#4', 'A4']];
/** Yawn: the breath goes in wide open, a thin tone rides on its end, the jaws close with a tiny smack. */
function yawn(r, i) {
  const b = buf(1.2), d = 0.85, a = sweep(white(d, r), (t) => (t < 0.45 ? lerp(700, 1500, t / 0.45) : lerp(1500, 620, (t - 0.45) / 0.4)), 1.6); mix(b, shape(toPeak(a), [[0, 0], [0.28, 0.8], [0.5, 1], [d, 0]]), 0, 0.5);
  mix(b, call(0.42, i ? [[0, 'B4'], [0.4, 'A4'], [1, 'D4']] : [[0, 'A4'], [0.5, 'F#4'], [1, 'D4']], [[0, 'i'], [0.4, 'a'], [1, 'u']], [[0, 0], [0.3, 0.8], [0.6, 1], [1, 0]], r, { breath: 0.35, soft: 1.6 }), 0.42, 0.5);
  [0.93, 1.02].forEach((t, k) => { mix(b, toPeak(bubble(760 * r.pm(0.1), { rise: 0.5, t60: 0.03 })), t, 0.16 - 0.06 * k); mix(b, puff(r, 0.02, 1900, 0.8, 0.002), t, 0.14 - 0.05 * k); }); return room(b, { wet: 0.06, rt: 0.2 });
}
/** Out for 1.4 s, in for 1.15 s: the way in is thinner and a little quicker. 67 pushes, none like the one before. */
function purr(r) {
  const L = 2.6, b = buf(L), OUT = 1.42; let t = 0; const T = []; while (t < L - 0.02) { const out = t < OUT; T.push([t, out]); t += 1 / (out ? 25.5 : 27.5); } const k = L / t;
  for (const [t0, out] of T) {
    const u = out ? t0 / OUT : (t0 - OUT) / (L - OUT), g = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))) ** 0.45 * (out ? 1 : 0.72), f = (out ? 1 : 1.16) * r.pm(0.04);
    mix(b, strike(0.07, [[78 * f, 0.05, 0.7], [152 * f, 0.045, 0.75], [318 * f, 0.036, 1.05], [520 * f, 0.026, 0.95], [840 * f, 0.016, 0.6], [1320 * f, 0.01, 0.26]], { contact: 0.0011, grit: 0.35, r }), t0 * k, g * r.pm(0.14), true);
    mix(b, decay(eq(white(0.026, r), 'bp', (out ? 640 : 900) * r.pm(0.1), 0.8), 0.003, 0.02), t0 * k, (out ? 0.05 : 0.07) * g, true);
  }
  const breath = lap(white(L, r), (w) => eq(w, 'bp', 1100, 0.6)); for (let i = 0; i < breath.length; i++) { const s = i / SR, u = s < OUT ? s / OUT : (s - OUT) / (L - OUT); breath[i] *= Math.sin(Math.PI * u) ** 1.5 * (s < OUT ? 0.6 : 1); } mix(b, toPeak(breath), 0, 0.02 * 1.4);
  return lap(b, (w) => eq(w, 'lp', 2600));
}
/** At the bowl: a dry biscuit breaks between small teeth, then a tongue. */
const munch = (r, i) => { const b = buf(0.24); let t = 0; for (let k = 0; k < 4 + (i % 3); k++) { mix(b, layers(0.03, [[toPeak(wood(r, r.in(1300, 2300), { ring: 0.012, contact: 0.0004 })), 0, 0.8], [decay(eq(white(0.012, r), 'bp', r.in(1900, 3300), 1), 0.0005, 0.01), 0, 0.6]]), t, k ? r.in(0.3, 0.85) : 1); t += r.in(0.012, 0.034); } mix(b, puff(r, 0.05, 1200, 0.7, 0.012), 0.13, 0.22); mix(b, toPeak(bubble(620 * r.pm(0.12), { rise: 0.4, t60: 0.03 })), 0.15, 0.16); return b; };
const paw = (r, f, g) => layers(0.09, [[toPeak(rubber(r, f, { ring: 0.035, contact: 0.004, dur: 0.09 })), 0, g], [puff(r, 0.03, 900, 0.6, 0.003), 0, 0.2 * g]]);

export default {
  meow: { rate: 16000, keep: 40, cls: 'voice', trim: 1, long: true, n: 6, make: (i, r) => MEOW[i](r), fout: 0.04 },
  chirp: { rate: 16000, keep: 40, cls: 'voice', trim: 0, long: true, n: 4, make: (i, r) => { const [d, a, b, c] = CHIRP[i]; return call(d, [[0, a], [0.55, b], [1, c]], [[0, 'm'], [0.35, 'u'], [0.75, 'e'], [1, 'i']], [[0, 0], [0.12, 0.7], [0.75, 1], [1, 0]], r, { roll: [0.72, 0.85], breath: 0.14 }); }, fout: 0.03 },
  yawn: { rate: 16000, keep: 36, cls: 'voice', trim: -3, long: true, n: 2, make: (i, r) => yawn(r, i), fout: 0.05 },
  purr: { rate: 16000, keep: 40, cls: 'work', trim: -7, low: 60, loop: true, make: (_, r) => purr(r) },
  munch: { rate: 24000, cls: 'often', trim: -5, n: 6, make: (i, r) => munch(r, i) },
  // off: two hind paws push, air under the belly. down: front paws, hind paws, and that is all one hears of a cat
  cat_up: { rate: 24000, cls: 'start', trim: -9, n: 3, make: (i, r) => { const b = buf(0.3); mix(b, paw(r, 300 * r.pm(0.06), 1), 0, 1); mix(b, paw(r, 330 * r.pm(0.06), 1), 0.014, 0.7); mix(b, rub(r, 0.05, { from: 2100, to: 1400, q: 0.8, grain: 0.7, rate: 300 }), 0, 0.22); mix(b, shape(eq(white(0.2, r), 'bp', 850, 0.6), [[0, 0], [0.07, 1], [0.2, 0]]), 0.04, 0.16); return b; } },
  cat_down: { rate: 24000, cls: 'start', trim: -7, n: 3, make: (i, r) => { const b = buf(0.24); [[0, 285, 0.9], [0.022, 300, 0.7], [0.075 + 0.01 * i, 245, 1], [0.093 + 0.012 * i, 255, 0.75]].forEach(([t, f, g]) => mix(b, paw(r, f * r.pm(0.05), 1), t, g)); mix(b, toPeak(plastic(r, 2300, { ring: 0.006, contact: 0.0002, dur: 0.02 })), 0.004, 0.08); return b; } },
};
