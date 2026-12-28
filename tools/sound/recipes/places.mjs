// The places of the town, as quiet loops: car wash (three stations), spray booth, lounge, espresso machine, harbour, fountain, air outside.
// Each belongs to something you can see running (src/game/soundscape.js); gulls and the far horn are single calls over the water.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, lap, sweep, lerp, toPeak, bubble, hz, scale } from '../lib/dsp.mjs';
import { plastic, wood, steel, rubber, puff, hiss } from '../lib/things.mjs';
import { rub, gearMotor } from './yard.mjs';

const TAU = Math.PI * 2;
/** Noise through a band, as a loop without a seam, breathing in slow waves that fit the loop: waves = [[times round, depth, phase], ...]. */
function bed(L, r, chain, waves = [], src = white) {
  const b = lap(src(L, r), chain);
  for (let i = 0; i < b.length; i++) { let g = 1; for (const [n, d, p = 0] of waves) g += d * Math.sin(TAU * n * i / b.length + p); b[i] *= Math.max(0, g); }
  return toPeak(b);
}
/** Drops falling on something: tiny ticks and bubbles strewn over a loop. */
function patter(L, r, n, [lo, hi], g = 1, bubbles = 0.3) {
  const b = buf(L); for (let i = 0; i < n; i++) { const f = lo * (hi / lo) ** r(), a = r.in(0.15, 1) ** 2 * g; mix(b, r() < bubbles ? bubble(f * 0.6, { rise: r.in(0.1, 0.4), amp: a }) : decay(eq(white(0.012, r), 'bp', f, 1.4), 0.0005, 0.01), r() * L, r() < bubbles ? 1 : a * 1.6, true); }
  return b;
}
/** Wash: fans of water from the arches, drumming on the tin roof of a toy car. */
function washWater(r) {
  const L = 2, b = bed(L, r, (w) => eq(eq(w, 'bp', 2700, 0.45), 'hp', 700), [[3, 0.12], [8, 0.08, 1]]);
  scale(b, 0.55); mix(b, bed(L, r, (w) => eq(eq(w, 'bp', 700, 0.7), 'lp', 1800), [[2, 0.2, 2], [5, 0.12]]), 0, 0.4); mix(b, patter(L, r, 260, [900, 4200], 0.35, 0.25));
  return b;
}
/** Wash: two big soft brushes turning; the wet cloth strips slap the car, 5 turns in the loop. */
function washBrush(r) {
  const L = 2, b = buf(L), n = 10;
  for (let k = 0; k < n; k++) { const at = (k + 0.18 * (k % 2)) * L / n; for (let j = 0; j < 5; j++) mix(b, shape(eq(eq(white(0.13, r), 'bp', r.in(650, 1500), 0.7), 'lp', 3600), [[0, 0], [0.018, 1], [0.06, 0.5], [0.13, 0]]), at + r.in(0, 0.075), r.in(0.35, 0.8), true); mix(b, toPeak(rubber(r, 210 * r.pm(0.1), { ring: 0.03 })), at + 0.03, 0.16 * r.pm(0.3), true); }
  toPeak(b); mix(b, bed(L, r, (w) => eq(w, 'bp', 1900, 0.5), [[5, 0.35], [10, 0.25, 1]]), 0, 0.2);
  const m = gearLoop(L, 146.8, r); return mix(b, m, 0, 0.12);
}
/** A motor that runs round a loop: its tone fits a whole number of times. */
function gearLoop(L, f, r) { const n = Math.round(f * L), m = buf(L); for (let i = 0; i < m.length; i++) { const p = TAU * n * i / m.length; m[i] = Math.sin(p * 2) + 0.6 * Math.sin(p * 3 + 1) + 0.4 * Math.sin(p * 4) + 0.25 * Math.sin(p * 6 + 2); } return toPeak(m); }
/** Wash: the blower. Broad air with the blades in it, on an A. */
function washBlow(r) {
  const L = 2, b = bed(L, r, (w) => eq(eq(eq(w, 'bp', 950, 0.4), 'peak', 1760, 5, 9), 'lp', 5200), [[4, 0.06], [7, 0.05, 2]]), n = 440 * L, t = buf(L);
  for (let i = 0; i < t.length; i++) { const p = TAU * n * i / t.length; t[i] = Math.sin(p) + 0.6 * Math.sin(2 * p + 1) + 0.24 * Math.sin(3 * p); }
  return mix(b, toPeak(t), 0, 0.17);
}
/** Booth: the big quiet fan in the ceiling and air through the filters, on a D. */
function boothFan(r) {
  const L = 2, b = bed(L, r, (w) => eq(eq(w, 'bp', 520, 0.45), 'lp', 1800), [[2, 0.07], [5, 0.06, 1]], pink), n = Math.round(293.66 * L), t = buf(L);
  for (let i = 0; i < t.length; i++) { const u = i / t.length, p = TAU * n * u; t[i] = (Math.sin(p) + 0.5 * Math.sin(2 * p + 1) + 0.2 * Math.sin(3 * p)) * (1 + 0.12 * Math.sin(TAU * 21 * u)); }
  return mix(b, toPeak(t), 0, 0.14);
}
/** Booth: the spray gun, long even passes: the trigger opens at each turn, the hiss gets thinner as the gun swings away. */
function gun(r) {
  const L = 1.6, b = buf(L);
  for (let k = 0; k < 2; k++) { const d = 0.74, s = white(d, r), y = pink(d, r); eq(eq(s, 'hp', 1500), 'peak', 3800, 0.7, 5); eq(s, 'lp', 8200); eq(y, 'bp', 1100, 0.6); mix(s, y, 0, 0.9);
    for (let i = 0; i < s.length; i++) s[i] *= 0.72 + 0.28 * Math.sin(Math.PI * i / s.length);
    mix(b, shape(s, [[0, 0], [0.03, 1], [d - 0.06, 0.9], [d, 0]]), k * L / 2, 0.3, true); mix(b, toPeak(plastic(r, 1300, { ring: 0.012 })), k * L / 2 + d, 0.12, true); }
  return b;
}
/** Lounge: people talking so far away that no word is left. Mumbled syllables of eight voices, each with its own pitch, all in the scale. */
function murmur(r) {
  const L = 4, b = buf(L), V = [110, 123.5, 146.8, 164.8, 185, 220, 246.9, 220];
  V.forEach((f0, v) => { let t = r() * L; const end = t + L - 0.7; while (t < end) { const words = 2 + Math.floor(r() * 5); for (let w = 0; w < words && t < end; w++) { mix(b, syllable(f0 * r.pick([1, 1, 1.12, 0.89]), r.in(0.09, 0.2), r.in(330, 720), r.in(850, 1900), r), t, r.in(0.35, 1) * (v > 4 ? 0.8 : 1), true); t += r.in(0.12, 0.24); } t += r.in(0.25, 1.1); } });
  return lap(b, (w) => room(eq(w, 'lp', 1700), { wet: 0.6, rt: 0.5, dark: 1500 }), 2);
}
export function syllable(f, d, f1, f2, r) {
  const b = buf(d); let p = r(); const down = r.in(-0.08, 0.05);
  for (let i = 0; i < b.length; i++) { const u = i / b.length; p += f * (1 + down * u) / SR; b[i] = ((p % 1) * 2 - 1) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8; }
  const a = eq(Float64Array.from(b), 'bp', f1, 4), c = eq(b, 'bp', f2, 5); for (let i = 0; i < a.length; i++) a[i] += c[i] * 0.45; return a;
}
/** Espresso: the pump hums, milk steams, a cup is set down. */
function espresso(r) {
  const b = buf(3.1); mix(b, toPeak(steel(r, 900, { ring: 0.05, contact: 0.0005 })), 0, 0.35); mix(b, toPeak(wood(r, 330, { ring: 0.03 })), 0.002, 0.3);
  mix(b, shape(toPeak(gearMotor(1.25, () => 246.9, r, { teeth: 0.2, noise: 0.5 })), [[0, 0], [0.05, 0.8], [1.1, 1], [1.25, 0]]), 0.18, 0.22);
  const s = eq(sweep(pink(1.15, r), (t) => 2600 + 2200 * Math.min(1, t / 0.7), 0.7), 'hp', 700); for (let i = 0; i < s.length; i++) s[i] *= 0.8 + 0.2 * Math.sin(i / SR * 160) * Math.sin(i / SR * 23);
  mix(b, shape(toPeak(s), [[0, 0], [0.06, 1], [0.8, 0.8], [1.0, 0.35], [1.15, 0]]), 1.4, 0.42); for (let k = 0; k < 26; k++) mix(b, bubble(r.in(500, 1300), { rise: 0.3, amp: r.in(0.04, 0.12) }), 1.55 + r() * 0.8);
  [[2.66, 2600, 0.36], [2.72, 2350, 0.22]].forEach(([t, f, g]) => mix(b, toPeak(steel(r, f, { ring: 0.09, contact: 0.0003 })), t, g)); mix(b, toPeak(wood(r, 420, { ring: 0.03 })), 2.66, 0.25);
  return room(b, { wet: 0.2, rt: 0.35 });
}
/** Harbour: small waves against a stone quay. Slow swells that never come evenly, gurgles between the stones. */
function quay(r) {
  const L = 4.8, b = scale(bed(L, r, (w) => eq(eq(w, 'bp', 480, 0.5), 'lp', 1500), [[1, 0.25], [3, 0.2, 2]], pink), 0.34);
  for (const [at, g] of [[0.2, 1], [1.8, 0.65], [3.2, 0.85]]) {
    const d = 1.25, s = sweep(white(d, r), (t) => lerp(1700, 520, (t / d) ** 0.7), 0.55); mix(b, shape(toPeak(s), [[0, 0], [0.22, 0.55], [0.36, 1], [0.7, 0.4], [d, 0]], 0.4), at, 0.4 * g, true);
    for (let k = 0; k < 11; k++) mix(b, bubble(r.in(320, 1100), { rise: r.in(0.15, 0.4), amp: r.in(0.05, 0.2) * g }), at + 0.3 + r() * 0.8, 1, true);
  }
  return b;
}
/** A gull a long way up: the cry breaks upwards and falls away, two or three times. */
function gull(r, i) {
  const cries = [[[0, 0.34, 1], [0.42, 0.24, 0.7], [0.72, 0.2, 0.5]], [[0, 0.42, 1], [0.56, 0.3, 0.6]], [[0, 0.16, 0.6], [0.2, 0.15, 0.75], [0.39, 0.15, 0.9], [0.6, 0.38, 1]]][i], b = buf(1.25);
  for (const [at, d, g] of cries) { const s = buf(d), top = hz('B5') * r.pm(0.03), low = hz('F#5'); let p = 0; for (let k = 0; k < s.length; k++) { const u = k / s.length, f = u < 0.22 ? lerp(low, top, (u / 0.22) ** 0.6) : lerp(top, hz('E5'), ((u - 0.22) / 0.78) ** 1.5); p += f * (1 + 0.012 * Math.sin(k / SR * TAU * 27)) / SR; s[k] = Math.sin(TAU * p) * 0.5 + Math.sin(TAU * 2 * p) * 0.8 + Math.sin(TAU * 3 * p + 0.5) * 0.5 + Math.sin(TAU * 4 * p) * 0.25 + (r() - 0.5) * 0.22; } mix(b, shape(eq(s, 'bp', 1900, 0.8), [[0, 0], [0.03, 1], [d * 0.6, 0.8], [d, 0]]), at, g); }
  return room(eq(b, 'lp', 4200), { wet: 0.35, rt: 0.6, size: 2, tail: 0.1 });
}
/** The ferry's horn: two pipes, D and A, that speak slowly. Most of it lies above 250 Hz, so a phone has it too. */
function ship(r) {
  const d = 1.5, b = buf(d + 0.1);
  [['D3', 1], ['A3', 0.8]].forEach(([n, g], v) => { const f = hz(n), s = buf(d); let p = v * 0.37; for (let i = 0; i < s.length; i++) { const t = i / SR; p += f * (1 - 0.02 * Math.exp(-t / 0.06) - 0.03 * Math.max(0, t - d + 0.16)) / SR; let y = 0; for (let h = 1; h <= 14; h++) y += Math.sin(TAU * p * h + h * 0.7) / h ** 0.75 * (1 + 1.4 * Math.exp(-(((f * h - 600) / 260) ** 2))); s[i] = y; } mix(b, shape(s, [[0, 0], [0.09, 0.85], [0.3, 1], [d - 0.2, 0.95], [d, 0]]), 0, g); });
  mix(b, shape(eq(white(d, r), 'bp', 900, 0.5), [[0, 0], [0.05, 1], [0.2, 0.4], [d, 0]]), 0, 0.5);
  return room(eq(toPeak(b), 'lp', 2600), { wet: 0.25, rt: 0.7, size: 2, tail: 0.35 });
}

export default {
  wash_water: { rate: 24000, keep: 30, cls: 'work', trim: -6, loop: true, make: (_, r) => washWater(r) },
  wash_brush: { rate: 24000, keep: 32, cls: 'work', trim: -5, loop: true, make: (_, r) => washBrush(r) },
  wash_blow: { rate: 24000, keep: 32, cls: 'work', trim: -5, loop: true, make: (_, r) => washBlow(r) },
  booth_fan: { rate: 16000, keep: 32, cls: 'work', trim: -12, loop: true, make: (_, r) => boothFan(r) },
  work_spray: { rate: 24000, keep: 30, cls: 'work', trim: -2, loop: true, make: (_, r) => gun(r) },
  // the lamps come on: a relay, a hum that swells, the metal ticks as it warms up
  cure: { rate: 24000, cls: 'start', trim: -4, make: (_, r) => { const b = buf(1.3), h = buf(1.2); let p = 0; for (let i = 0; i < h.length; i++) { const t = i / SR; p += hz('D4') * (1 - 0.06 * Math.exp(-t / 0.25)) / SR; h[i] = Math.sin(TAU * p) + 0.6 * Math.sin(TAU * 2 * p) + 0.3 * Math.sin(TAU * 4 * p + 1) + 0.12 * Math.sin(TAU * 6 * p); }
    mix(b, shape(toPeak(h), [[0, 0], [0.4, 1], [0.75, 0.6], [1.2, 0]]), 0.05, 0.4); mix(b, toPeak(plastic(r, 620, { ring: 0.03 })), 0, 0.8); mix(b, toPeak(steel(r, 1700, { ring: 0.03 })), 0.004, 0.4); for (const t of [0.24, 0.43, 0.58, 0.83, 1.02]) mix(b, toPeak(steel(r, r.in(2500, 4300), { ring: 0.03, contact: 0.0002, dur: 0.08 })), t, r.in(0.1, 0.24)); return room(b, { wet: 0.12, rt: 0.28 }); }, fout: 0.08 },
  // a valve of the wash opens
  wash_on: { rate: 24000, cls: 'start', trim: -6, n: 2, make: (i, r) => { const b = buf(0.5); mix(b, toPeak(steel(r, 540 * r.pm(0.05), { ring: 0.06, contact: 0.001 })), 0, 0.6); mix(b, toPeak(rubber(r, 230)), 0, 0.5); mix(b, hiss(r, 0.44, { from: 1600, to: 3600, pts: [[0, 0], [0.05, 1], [0.2, 0.5], [0.44, 0]] }), 0.02, 0.5); return room(press(b, 1.6), { wet: 0.12, rt: 0.26 }); }, fout: 0.05 },
  murmur: { rate: 16000, keep: 34, cls: 'room', trim: 6, loop: true, make: (_, r) => murmur(r) },
  espresso: { rate: 16000, cls: 'start', trim: -9, make: (_, r) => espresso(r), fout: 0.08 },
  quay: { rate: 16000, keep: 30, cls: 'room', trim: 5, loop: true, make: (_, r) => quay(r) },
  fountain: { rate: 24000, keep: 30, cls: 'room', trim: 7, loop: true, make: (_, r) => { const b = bed(1.6, r, (w) => eq(eq(w, 'bp', 2300, 0.6), 'hp', 700), [[2, 0.1], [5, 0.1, 1]]); scale(b, 0.3); mix(b, patter(1.6, r, 150, [700, 2600], 0.5, 0.75)); return b; } },
  // under the open sky: a little wind, nothing else
  outside: { rate: 16000, keep: 28, cls: 'room', trim: -1, loop: true, make: (_, r) => { const b = bed(4, r, (w) => eq(eq(w, 'bp', 430, 0.4), 'lp', 1600), [[1, 0.35], [2, 0.2, 2], [5, 0.08]], pink); return mix(b, bed(4, r, (w) => eq(w, 'bp', 2400, 0.6), [[1, 0.7, 1], [3, 0.25]]), 0, 0.07); } },
  gull: { rate: 16000, cls: 'start', trim: -6, n: 3, make: (i, r) => gull(r, i), fout: 0.1 },
  ferry: { rate: 16000, keep: 38, cls: 'reward', trim: -2, long: true, make: (_, r) => ship(r), fout: 0.3 },
};
