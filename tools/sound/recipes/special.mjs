// The jobs only the player can do: the clues of a mystery fault, the siren, the clock, applause; and the project car from tarp to sale.
// The clues carry the game. Tick and knock are both metal in an engine, but a tick is thin and high, a knock thick and low, also on a phone.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, sweep, lerp, toPeak, strike, bubble, hz } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, rubber, puff, flick, hiss } from '../lib/things.mjs';
import { rub } from './yard.mjs';

const TAU = Math.PI * 2;
/** One puff out of an exhaust: a push of air through a pipe that rings at f. */
export const chuff = (r, d, f, { rough = 0.4, dark = 1800 } = {}) => { const n = eq(white(d, r), 'bp', f * 2.6, 0.7), p = strike(d, [[f, d * 0.5, 0.5], [f * 2.1, d * 0.42, 1], [f * 3.3, d * 0.3, 0.9], [f * 5.2, d * 0.2, 0.5]], { contact: 0.0019, grit: rough, r }); return eq(layers(d, [[toPeak(p), 0, 1], [decay(toPeak(n), 0.004, d * 0.6), 0, 0.5 + rough * 0.6]]), 'lp', dark); };
/** One pair of hands. */
export const clap = (r, f) => layers(0.05, [[decay(eq(eq(white(0.05, r), 'bp', f, 1.3), 'hp', 500), 0.0008, 0.03 * r.pm(0.3)), 0, 1], [decay(eq(white(0.02, r), 'bp', f * 2.3, 1), 0.0005, 0.01), 0, 0.35]]);

/** The tired starter of a wreck: it drags, sags at every compression, nearly stops. */
function crank(r, i) {
  const d = 0.72, b = buf(0.8), s = buf(d); let q = 0;
  for (let k = 0; k < s.length; k++) { const t = k / SR, slow = lerp(8.6, i ? 5.2 : 6.6, t / d), a = 0.5 + 0.5 * Math.sin(TAU * t * slow - 1.4), f = lerp(330, i ? 235 : 265, t / d) * (0.8 + 0.28 * a); q += f / SR; s[k] = (((q % 1) * 2 - 1) * 0.6 + (((q * 2.5) % 1) * 2 - 1) * 0.32 + (r() - 0.5) * 0.7) * (0.25 + 0.75 * a); }
  eq(eq(s, 'bp', 860, 0.7), 'lp', 3400); mix(b, shape(toPeak(s), [[0, 0], [0.02, 1], [d * 0.8, 0.85], [d, 0]]), 0.02, 0.8);
  mix(b, toPeak(steel(r, 820, { ring: 0.05, contact: 0.0006 })), 0, 0.55); for (const t of i ? [0.3, 0.52] : [0.24, 0.41, 0.6]) mix(b, chuff(r, 0.09, 190 * r.pm(0.08)), t, 0.3); mix(b, toPeak(steel(r, 1250, { ring: 0.04 })), d - 0.02, 0.3);
  return room(b, { wet: 0.12, rt: 0.26 });
}
/** The first firings: three stumbles, a gap, then it catches and pulls itself together. Ends in step with the running loop. */
function catches(r) {
  const b = buf(1.5), at = [0, 0.13, 0.31, 0.42, 0.62, 0.7, 0.78, 0.85, 0.91, 0.965, 1.015, 1.065, 1.115, 1.17, 1.225, 1.285, 1.345];
  at.forEach((t, k) => mix(b, chuff(r, 0.14, (205 + 60 * Math.min(1, k / 10)) * r.pm(0.06), { rough: k < 5 ? 0.8 : 0.45, dark: 2600 }), t, (k < 5 ? r.in(0.6, 1) : 0.85 - 0.028 * (k - 5)) * r.pm(0.1)));
  for (let k = 0; k < 14; k++) mix(b, toPeak(steel(r, r.in(1400, 2600), { ring: 0.03, dur: 0.06 })), 0.05 + r() * 1.1, r.in(0.03, 0.11));           // loose things rattle with it
  return room(press(b, 1.6), { wet: 0.12, rt: 0.28 });
}

export default {
  // ---- clues
  fault_tick: { cls: 'often', trim: 1, n: 5, make: (i, r) => layers(0.07, [[toPeak(steel(r, 3000 * r.pm(0.03), { ring: 0.02, contact: 0.00016, dur: 0.06 })), 0, 1], [toPeak(steel(r, 5400 * r.pm(0.04), { ring: 0.012, contact: 0.00012, dur: 0.04 })), 0.0012, 0.4]]) },
  fault_knock: { rate: 24000, cls: 'action', n: 4, make: (i, r) => room(press(layers(0.26, [[toPeak(steel(r, 345 * r.pm(0.09), { ring: 0.075, contact: 0.0022, grit: 0.1, dur: 0.24 })), 0, 0.9], [toPeak(wood(r, 160 * r.pm(0.05), { ring: 0.1, contact: 0.003 })), 0, 0.9], [toPeak(wood(r, 430 * r.pm(0.1), { ring: 0.045, contact: 0.0016 })), 0.001, 0.8], [toPeak(steel(r, 620 * r.pm(0.05), { ring: 0.05, contact: 0.0014, dur: 0.12 })), 0.012, 0.25]]), 2.6), { wet: 0.1, rt: 0.2 }) },
  // the relay pulls in, the motor behind it does nothing: click, a breath of a hum
  fault_click: { cls: 'action', trim: -1, n: 3, make: (i, r) => { const b = layers(0.2, [[toPeak(plastic(r, 980 * r.pm(0.04), { ring: 0.022, contact: 0.0004 })), 0, 1], [toPeak(steel(r, 1900 * r.pm(0.04), { ring: 0.03, contact: 0.0003 })), 0.0015, 0.6], [toPeak(plastic(r, 760 * r.pm(0.04), { ring: 0.02 })), 0.115, 0.42]]), h = buf(0.12); for (let k = 0; k < h.length; k++) h[k] = Math.sin(TAU * 293.66 * k / SR) + 0.6 * Math.sin(TAU * 587.33 * k / SR); return mix(b, shape(h, [[0, 0], [0.02, 1], [0.12, 0]]), 0.002, 0.05); } },
  fault_air: { rate: 24000, keep: 30, cls: 'often', trim: -1, n: 6, make: (i, r) => shape(eq(sweep(white(0.17, r), (t) => 5200 - 9000 * t, 0.6), 'hp', 1100), [[0, 0], [0.012, 1], [0.07, 0.55], [0.17, 0]], 0.5) },
  fault_putter: { rate: 16000, cls: 'often', trim: 0, n: 5, make: (i, r) => chuff(r, 0.13, 215 * r.pm(0.06), { rough: 0.3, dark: 1500 }) },
  fault_cough: { rate: 24000, cls: 'action', trim: -1, n: 4, make: (i, r) => { const b = buf(0.42); let t = 0; for (let k = 0; k < 3 + (i % 2); k++) { mix(b, chuff(r, 0.16, 180 * r.pm(0.1), { rough: 1, dark: 3200 }), t, k ? r.in(0.45, 0.8) : 1); t += r.in(0.05, 0.085); } mix(b, shape(eq(white(0.3, r), 'bp', 900, 0.6), [[0, 0], [0.02, 0.7], [0.12, 0.4], [0.3, 0]]), 0, 0.3); return room(press(b, 2), { wet: 0.1, rt: 0.22 }); } },
  fault_crackle: { cls: 'often', trim: -1, n: 6, make: (i, r) => { const b = buf(0.075); let t = 0; for (let k = 0; k < 5 + i % 3; k++) { mix(b, strike(0.01, [[2100 * r.pm(0.3), 0.004, 1], [4300 * r.pm(0.3), 0.003, 1], [7600, 0.002, 0.7]], { contact: 0.00012 }), t, k ? r.in(0.25, 0.9) : 1); t += r.in(0.002, 0.014); } return b; } },
  // a drop into a small puddle: the tap, then the bubble it leaves
  fault_drip: { rate: 24000, cls: 'often', trim: 1, n: 5, make: (i, r) => { const f = [880, 740, 987.8, 880, 740][i]; return layers(0.15, [[toPeak(puff(r, 0.012, 2600, 0.8, 0.0006)), 0, 0.3], [toPeak(bubble(f * r.pm(0.02), { rise: 0.3, t60: 0.09 })), 0.009, 1], [toPeak(bubble(f * 1.5, { rise: 0.3, t60: 0.04 })), 0.05, 0.22]]); } },
  // wrong part: a rubber block jumps off again. Never a buzzer.
  nope: { rate: 24000, cls: 'action', trim: -1, n: 2, make: (i, r) => { const b = buf(0.44), w = (at, d, f0, f1, g) => { const s = buf(d); let p = 0; for (let k = 0; k < s.length; k++) { const u = k / s.length; p += (lerp(f0, f1, u ** 0.6) * (1 + 0.05 * Math.sin(u * 40) * (1 - u))) / SR; s[k] = Math.sin(TAU * p) + 0.45 * Math.sin(TAU * 2 * p) + 0.22 * Math.sin(TAU * 3 * p); } mix(b, shape(s, [[0, 0], [0.008, 1], [d * 0.4, 0.5], [d, 0]], 0.5), at, g); };
    mix(b, toPeak(rubber(r, 230 * r.pm(0.05), { ring: 0.07 })), 0, 0.7); w(0.004, 0.17, hz('A4'), hz(i ? 'E4' : 'F#4'), 0.42); mix(b, toPeak(rubber(r, 210)), 0.16, 0.3); w(0.165, 0.22, hz('E4'), hz(i ? 'B3' : 'D4'), 0.34); return room(b, { wet: 0.1, rt: 0.22 }); } },

  // ---- the rush job
  // one soft whoop of a toy siren, from A up to E and home again
  siren: { rate: 24000, cls: 'alert', trim: -6, long: true, n: 2, make: (i, r) => { const d = 0.8, b = buf(d), lo = hz(i ? 'B4' : 'A4'), hi = hz(i ? 'F#5' : 'E5'); let p = 0; for (let k = 0; k < b.length; k++) { const u = k / b.length, e = u < 0.45 ? 0.5 - 0.5 * Math.cos(Math.PI * u / 0.45) : u < 0.55 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.55) / 0.45); p += lo * (hi / lo) ** e / SR; b[k] = Math.sin(TAU * p) + 0.4 * Math.sin(TAU * 2 * p + 0.3) + 0.25 * Math.sin(TAU * 3 * p) + 0.08 * Math.sin(TAU * 5 * p); }
    return room(eq(shape(b, [[0, 0], [0.05, 0.7], [0.36, 1], [0.6, 0.6], [d, 0]]), 'lp', 3200), { wet: 0.16, rt: 0.35 }); }, fout: 0.05 },
  // the clock of the ring: a small wooden tick-tock
  clock: { cls: 'often', trim: 1, n: 6, make: (i, r) => layers(0.07, [[toPeak(wood(r, (i % 2 ? 1480 : 1175) * r.pm(0.01), { ring: 0.026 * r.pm(0.25), contact: 0.0004 * r.pm(0.3) })), 0, 1], [toPeak(wood(r, 620 * r.pm(0.1), { ring: 0.02 })), 0.001, r.in(0.15, 0.4)], [toPeak(plastic(r, 2600 * r.pm(0.05), { ring: 0.01, contact: 0.0002 })), 0, 0.25]]) },
  // five people, each with their own hands and beat; they come together a little and trail off
  applause: { rate: 24000, keep: 32, cls: 'action', trim: -3, long: true, make: (_, r) => { const b = buf(2.5); for (let m = 0; m < 5; m++) { const f = [900, 1250, 1050, 1600, 1350][m], gap = [0.2, 0.17, 0.215, 0.16, 0.185][m]; let t = [0, 0.05, 0.11, 0.16, 0.24][m]; const stop = [2.1, 2.3, 1.95, 2.2, 2.4][m]; while (t < stop) { mix(b, clap(r, f * r.pm(0.08)), t, r.in(0.55, 1) * (t > 1.7 ? 0.7 : 1)); t += gap * r.pm(0.09); } } return room(b, { wet: 0.2, rt: 0.36 }); }, fout: 0.1 },

  // ---- the project car
  // the tarp: a heavy cloth is pulled, billows, two flaps in the wind, and falls
  tarp: { rate: 24000, keep: 32, cls: 'action', trim: 0, make: (_, r) => { const b = buf(1.05), flap = (at, g, f) => mix(b, layers(0.2, [[decay(eq(white(0.2, r), 'bp', f, 0.6), 0.008, 0.15), 0, 1], [toPeak(rubber(r, 170, { ring: 0.05, contact: 0.005 })), 0.004, 0.5]]), at, g);
    mix(b, rub(r, 0.4, { from: 800, to: 2600, q: 0.6, grain: 0.6, rate: 70, pts: [[0, 0], [0.008, 1], [0.25, 0.9], [0.4, 0]] }), 0, 0.8); flap(0, 0.6, 1300); flap(0.2, 1, 900); flap(0.38, 0.8, 1100); flap(0.53, 0.55, 850); mix(b, rub(r, 0.35, { from: 1500, to: 600, q: 0.5, grain: 0.8, rate: 40 }), 0.62, 0.35); return room(b, { wet: 0.1, rt: 0.24 }); }, fout: 0.08 },
  wreck_crank: { rate: 24000, cls: 'start', n: 2, make: (i, r) => crank(r, i), fout: 0.05 },
  // backfire: a round pop in a pipe, a cloud after it
  wreck_bang: { cls: 'reward', make: (_, r) => { const b = buf(0.6); mix(b, press(layers(0.4, [[toPeak(chuff(r, 0.3, 170, { rough: 1, dark: 5200 })), 0, 1], [decay(eq(white(0.12, r), 'bp', 1100, 0.5), 0.0006, 0.08), 0, 0.8], [toPeak(tin(r, 420, { ring: 0.12, contact: 0.0008, dur: 0.3 })), 0.004, 0.35]]), 3.4)); mix(b, shape(eq(pink(0.5, r), 'bp', 700, 0.6), [[0, 0], [0.04, 1], [0.5, 0]], 0.8), 0.03, 0.3); return room(b, { wet: 0.22, rt: 0.4 }); }, fout: 0.08 },
  wreck_runs: { rate: 24000, cls: 'start', trim: 1, long: true, make: (_, r) => catches(r), fout: 0.12 },
  // the sale sign turns over on its hook: wood on wood, twice
  sign: { cls: 'action', trim: -3, n: 3, make: (i, r) => room(press(layers(0.26, [[toPeak(wood(r, 760 * r.pm(0.05), { ring: 0.045, contact: 0.0006 })), 0, 1], [toPeak(wood(r, 930 * r.pm(0.05), { ring: 0.035, contact: 0.0005 })), r.in(0.085, 0.11), 0.55], [toPeak(steel(r, 2700 * r.pm(0.06), { ring: 0.04 })), 0.02, 0.12]]), 1.8), { wet: 0.12, rt: 0.24 }) },
};
