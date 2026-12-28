// Pump & Go and the pit lane of Quick-Fit: hose and nozzle, fuel that fills a tank, the globe on the roof; wheels, the fast gun, the clock on the wall.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, lap, lerp, toPeak, strike, modes, bubble, hz } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, rubber, puff, hiss } from '../lib/things.mjs';
import { rub } from './yard.mjs';

const TAU = Math.PI * 2;
/** A little tyre hits something: rubber, and the air in it that rings like a drum. */
const tyre = (r, f, { ring = 0.1, dur = 0.24, hollow = 0.6 } = {}) => layers(dur, [
  [toPeak(rubber(r, f, { ring, contact: 0.003, dur })), 0, 1], [toPeak(strike(dur, [[f * 1.35, ring * 1.3, 1], [f * 1.36, ring, 0.5], [f * 2.52, ring * 0.7, 0.6], [f * 3.9, ring * 0.35, 0.3]], { contact: 0.0016 })), 0.001, hollow], [puff(r, 0.05, f * 4, 0.7, 0.002), 0, 0.22]]);
const stud = (r, f) => toPeak(steel(r, f * r.pm(0.06), { ring: 0.035, contact: 0.0003, dur: 0.08 }));

/** The nozzle leaves its hook, or goes back: an aluminium mouth on a steel fork, then the hose swings against the pump. */
function nozzle(r, i) {
  const b = buf(0.46), at = [0.15, 0.175, 0.135][i];
  mix(b, toPeak(steel(r, 860 * r.pm(0.05), { ring: 0.07, contact: 0.0007 })), 0, 0.85); mix(b, toPeak(plastic(r, 610 * r.pm(0.05), { ring: 0.04, contact: 0.0009 })), 0.004, 0.6); mix(b, toPeak(steel(r, 2150 * r.pm(0.06), { ring: 0.03 })), 0.046, 0.26);
  mix(b, tyre(r, 225 * r.pm(0.06), { ring: 0.05, hollow: 0.3 }), at, 0.6); mix(b, toPeak(tin(r, 480 * r.pm(0.06), { ring: 0.05, contact: 0.0014 })), at + 0.003, 0.2); mix(b, tyre(r, 250 * r.pm(0.06), { ring: 0.04, hollow: 0.3 }), at + 0.095, 0.24);
  return room(press(b, 1.7), { wet: 0.08, rt: 0.2 });
}
/** The nozzle shuts by itself: a strong spring, the lever falls, the hose jumps. */
const clack = (r) => room(press(layers(0.22, [
  [toPeak(steel(r, 1180 * r.pm(0.05), { ring: 0.045, contact: 0.0005 })), 0, 0.85], [toPeak(plastic(r, 500 * r.pm(0.05), { ring: 0.04, contact: 0.0008 })), 0.001, 0.9], [toPeak(wood(r, 350 * r.pm(0.05), { ring: 0.035, contact: 0.0013 })), 0.001, 0.5],
  [toPeak(steel(r, 1900 * r.pm(0.06), { ring: 0.03, dur: 0.08 })), r.in(0.026, 0.036), 0.4], [toPeak(rubber(r, 210 * r.pm(0.06), { ring: 0.05 })), 0.02, 0.35], [hiss(r, 0.05, { from: 3200, to: 1800 }), 0.004, 0.18]]), 2), { wet: 0.08, rt: 0.2 });
/** Fuel runs down the neck of the tank: a round stream full of little bubbles; the pump hums behind it on a D. The gulps on top are single (glug): the game lets them climb and slow down. */
function flow(r) {
  const L = 2, b = lap(white(L, r), (w) => eq(eq(eq(w, 'bp', 640, 1.1), 'peak', 1250, 2, 4), 'lp', 2600)); toPeak(b, 0.2);
  for (let i = 0; i < b.length; i++) b[i] *= 1 + 0.22 * Math.sin(TAU * 5 * i / b.length) + 0.14 * Math.sin(TAU * 13 * i / b.length + 1);
  for (let i = 0; i < 230; i++) mix(b, bubble(430 * 2 ** (r() * 1.7), { rise: r.in(0.08, 0.35), amp: 0.2 * r.in(0.3, 1) }), r() * L, 1, true);
  const n = Math.round(293.66 * L), h = buf(L); for (let i = 0; i < h.length; i++) { const p = TAU * n * i / h.length; h[i] = Math.sin(p) + 0.5 * Math.sin(2 * p + 1) + 0.16 * Math.sin(3 * p); } return mix(b, toPeak(h), 0, 0.035);
}
/** One gulp of air comes up the neck: a hollow note that lifts. */
function glug(r) {
  const d = 0.13, g = buf(0.17), s = buf(d), f = 335 * r.pm(0.06), lift = r.in(0.4, 0.62); let p = 0; for (let i = 0; i < s.length; i++) { const u = i / s.length; p += TAU * f * (0.84 + lift * u ** 1.4) / SR; s[i] = Math.sin(p) + 0.45 * Math.sin(2 * p + 0.5) + 0.2 * Math.sin(3 * p); }
  mix(g, shape(toPeak(s), [[0, 0], [0.014, 1], [0.055, 0.6], [d, 0]], 0.7), 0, 1); for (let k = 0; k < 4; k++) mix(g, bubble(r.in(560, 1200), { rise: 0.25, amp: r.in(0.15, 0.4) }), r.in(0.03, 0.1)); return g;
}
/** The globe on the roof: the tube ticks, stutters, catches; then light comes up like warm air, D A F sharp. */
function globe(r) {
  const b = buf(1.75), plink = (t, g) => { mix(b, toPeak(strike(0.12, [[2349, 0.05, 1], [3951, 0.03, 0.6], [5274, 0.02, 0.4]], { contact: 0.00012, grit: 0.3, r })), t, g); mix(b, decay(eq(white(0.02, r), 'bp', 4200, 1), 0.0003, 0.012), t, g * 0.5); };
  plink(0, 0.55); plink(0.1, 0.35); plink(0.155, 0.6); plink(0.3, 0.3);
  const d = 1.45, h = buf(d); [['D4', 1], ['A4', 0.75], ['D5', 0.45], ['F#5', 0.4]].forEach(([n, g], v) => { const f = hz(n); for (let i = 0; i < h.length; i++) { const t = i / SR, p = TAU * f * t, k = Math.min(1, t / 0.6); h[i] += g * (Math.sin(p) + 0.5 * k * Math.sin(2 * p + v) + 0.28 * k * k * Math.sin(3 * p + 1) + 0.12 * k * k * Math.sin(4 * p)) * (1 + 0.05 * Math.sin(TAU * (3 + v) * t)); } });
  mix(b, shape(toPeak(h), [[0, 0], [0.08, 0.16], [0.55, 1], [0.8, 0.85], [d, 0]]), 0.16, 0.62); return room(b, { wet: 0.14, rt: 0.35 });
}

/** Off: the holes drag over the studs, the tyre comes free with a hollow "pop" and lands in two arms. */
function wheelOff(r) {
  const b = buf(0.36); mix(b, tyre(r, 262 * r.pm(0.05), { ring: 0.08 }), 0.006, 0.85); for (let k = 0; k < 4; k++) mix(b, stud(r, 1750), 0.012 * k * r.pm(0.3), 0.42 - 0.06 * k);
  mix(b, rub(r, 0.1, { from: 1700, to: 1000, q: 0.8, grain: 0.7, rate: 260 }), 0, 0.3); mix(b, toPeak(rubber(r, 215 * r.pm(0.06), { ring: 0.05 })), r.in(0.13, 0.16), 0.36); return room(press(b, 1.7), { wet: 0.08, rt: 0.2 });
}
/** On: the studs find their holes, then the whole weight sits against the hub. Deeper than off. */
function wheelOn(r) {
  const b = buf(0.4); [0, 0.013, 0.022].forEach((t, k) => mix(b, stud(r, 1450), t, 0.5 - 0.08 * k)); mix(b, tyre(r, 178 * r.pm(0.05), { ring: 0.12, dur: 0.32, hollow: 0.8 }), 0.012, 1); mix(b, toPeak(steel(r, 430 * r.pm(0.05), { ring: 0.09, contact: 0.0013 })), 0.013, 0.5); mix(b, toPeak(wood(r, 300, { ring: 0.05, contact: 0.002 })), 0.013, 0.4);
  return room(press(b, 2), { wet: 0.1, rt: 0.22 });
}
/** The old one hits the floor: a bounce and a half. */
function wheelDrop(r, i) {
  const b = buf(0.62), gap = [0.215, 0.235, 0.2, 0.225][i]; [[0, 1, 218], [gap, 0.5, 236], [gap * 1.52, 0.2, 250]].forEach(([t, g, f]) => mix(b, tyre(r, f * r.pm(0.03), { ring: 0.11, dur: 0.28, hollow: 0.85 }), t, g));
  mix(b, rub(r, 0.2, { from: 700, to: 500, q: 0.7, grain: 0.6, rate: 60 }), gap * 1.55, 0.09); return room(press(b, 1.9), { wet: 0.1, rt: 0.24 });
}
/** The gun of a pit crew: up in no time, 31 hits a second, every nut in half a breath. */
function pitGun(r, i) {
  const d = [0.5, 0.6, 0.72][i], b = buf(d + 0.1), base = 1640 * r.pm(0.03), end = d - 0.04;
  for (let t = 0.042, k = 0; t < end; t += r.pm(0.05) / 31, k++) { const u = t / end; mix(b, layers(0.12, [[toPeak(steel(r, base * (1 + 0.07 * u) * r.pm(0.012), { ring: 0.05, contact: 0.0003, grit: 0.4, dur: 0.12 })), 0, 0.8], [toPeak(steel(r, base * 2.2 * r.pm(0.02), { ring: 0.035, dur: 0.08 })), 0.0008, 0.36], [toPeak(wood(r, 390, { ring: 0.024, contact: 0.0012 })), 0, 0.42]]), t, (0.7 + 0.3 * Math.min(1, k / 2)) * r.pm(0.08)); }
  const m = buf(d + 0.08); let p = 0; for (let k = 0; k < m.length; k++) { const x = k / SR, f = x < 0.042 ? lerp(420, 1120, x / 0.042) : x < end ? 880 + 50 * Math.sin(x * 190) : lerp(880, 420, Math.min(1, (x - end) / 0.1)); p += f / SR; m[k] = ((p % 1) * 2 - 1) * 0.5 + (((p * 2.01) % 1) * 2 - 1) * 0.25; }
  eq(eq(m, 'bp', 1600, 0.7), 'lp', 4600); mix(m, eq(pink(d + 0.08, r), 'bp', 3200, 0.6), 0, 0.8); mix(b, shape(m, [[0, 0], [0.008, 0.8], [0.042, 1], [0.06, 0.5], [end, 0.5], [end + 0.06, 0.16], [d + 0.08, 0]]), 0, 0.42); mix(b, hiss(r, 0.1, { from: 4800, to: 3000 }), end, 0.24);
  return room(press(eq(b, 'lp', 9000), 1.8), { wet: 0.09, rt: 0.2 });
}
/** The clock's own small speaker: a round tone, no edge. */
const beep = (note, d) => { const f = hz(note), b = buf(d + 0.03); for (let i = 0; i < b.length; i++) { const p = TAU * f * i / SR; b[i] = Math.sin(p) + 0.26 * Math.sin(2 * p + 0.4) + 0.14 * Math.sin(3 * p); } return room(shape(b, [[0, 0], [0.006, 1], [d * 0.5, 0.82], [d, 0.7], [d + 0.03, 0]]), { wet: 0.08, rt: 0.2 }); };

export default {
  nozzle: { rate: 24000, cls: 'action', trim: -5, n: 3, make: (i, r) => nozzle(r, i) },
  clack: { cls: 'action', trim: -3, n: 4, make: (i, r) => clack(r) },
  pump_flow: { rate: 24000, keep: 34, cls: 'work', trim: -5, loop: true, make: (_, r) => flow(r) },
  glug: { rate: 16000, cls: 'often', trim: -2, n: 6, make: (i, r) => glug(r) },
  globe: { rate: 16000, cls: 'reward', trim: -4, long: true, make: (_, r) => globe(r), fout: 0.1 },

  wheel_off: { rate: 24000, cls: 'action', trim: -4, n: 3, make: (i, r) => wheelOff(r) },
  wheel_on: { rate: 24000, cls: 'action', trim: -2, n: 3, make: (i, r) => wheelOn(r) },
  wheel_drop: { rate: 24000, cls: 'action', trim: -4, n: 3, make: (i, r) => wheelDrop(r, i) },
  pit_gun: { rate: 24000, keep: 34, cls: 'action', trim: -4, long: true, n: 3, make: (i, r) => pitGun(r, i), fout: 0.04 },
  beep: { rate: 24000, cls: 'alert', trim: -4, notes: ['A4', 'D5', 'A5', 'D6'], make: (n) => beep(n, 0.13), fout: 0.03 },
  beep_long: { rate: 24000, cls: 'alert', trim: -2, notes: ['D6'], make: (n) => beep(n, 0.48), fout: 0.04 },
};
