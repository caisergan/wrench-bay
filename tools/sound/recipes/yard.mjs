// Things in the town that are used by hand or by a machine: bin, hammer, gate, winch, radio, booth doors, paint suit, polishing cloth, till,
// the shop-door bell. One-shots; the loops of the places are in places.mjs.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, sweep, lerp, toPeak, strike, hz, ends } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, rubber, puff, flick, hiss } from '../lib/things.mjs';

const TAU = Math.PI * 2;
const air = (b, wet = 0.13, rt = 0.24) => room(press(b, 2.2), { wet, rt });
/** Something dry rubs or slides: noise in a band that moves, with grain. pts = its envelope. */
export function rub(r, d, { from = 1500, to = 1500, q = 0.8, grain = 0.4, rate = 60, pts = null } = {}) {
  const b = sweep(white(d, r), (t) => lerp(from, to, t / d), q); let g = 1, want = 1; const step = SR / rate;
  for (let i = 0; i < b.length; i++) { if (i % Math.round(step) === 0) want = 1 - grain * r(); g += (want - g) * 0.004; b[i] *= g; }
  return shape(b, pts || [[0, 0], [d * 0.2, 1], [d * 0.8, 0.8], [d, 0]]);
}
/** A dry hinge or a cloth on lacquer: a tone that sticks and slips. f(t) -> Hz. */
export function squeak(d, f, r, { rough = 0.05, q = 6 } = {}) {
  const b = buf(d); let p = 0; for (let i = 0; i < b.length; i++) { p += f(i / SR) * (1 + rough * (r() - 0.5)) / SR; b[i] = ((p % 1) * 2 - 1) * 0.6 + Math.sin(TAU * p) * 0.6; }
  return sweep(b, (t) => f(t) * 1.6, q / 4);
}
/** An electric motor behind gears: whine with its harmonics and the teeth of the gear. f(t) -> Hz of the whine. */
export function gearMotor(d, f, r, { teeth = 0.5, noise = 0.35 } = {}) {
  const b = buf(d); let p = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; p += f(t) / SR; b[i] = Math.sin(TAU * p) + 0.55 * Math.sin(TAU * 2 * p + 0.4) + 0.4 * Math.sin(TAU * 3.02 * p) + 0.22 * Math.sin(TAU * 5 * p + 1) + teeth * (Math.sin(TAU * p / 6) > 0.75 ? 0.7 : 0) * Math.sin(TAU * p * 4) + noise * (r() * 2 - 1); }
  return eq(eq(b, 'hp', 300), 'lp', 4200);
}
const cloth = (r, d, f, g = 1) => { const b = rub(r, d, { from: f * r.pm(0.15), to: f * r.pm(0.2), q: 0.5, grain: 0.85, rate: 90 }); for (let k = 0; k < d * 60; k++) mix(b, flick(r, f * r.in(1, 1.8), 0.012), r() * d * 0.9, r.in(0.05, 0.3)); return toPeak(b, g); };

/** Winch and wheel-lift: up it labours, down it lets itself go. */
function winch(r, up) {
  const d = up ? 1.05 : 0.85, b = buf(d + 0.18), m = gearMotor(d, (t) => (up ? lerp(310, hz('F#4'), Math.min(1, t / 0.16)) * (1 - 0.012 * Math.sin(t * 9)) : lerp(380, hz('A4'), Math.min(1, t / 0.12))), r, { teeth: 0.8 });
  mix(b, shape(toPeak(m), [[0, 0], [0.05, 1], [d - 0.1, up ? 0.9 : 0.8], [d, 0]]), 0.02, 0.5);
  for (let t = 0.07, k = 0; t < d - 0.08; t += (up ? 0.092 : 0.074) * r.pm(0.05), k++) mix(b, layers(0.07, [[toPeak(steel(r, 1500 * r.pm(0.04), { ring: 0.025, contact: 0.0004, dur: 0.07 })), 0, 0.6], [toPeak(wood(r, 420, { ring: 0.02 })), 0, 0.4]]), t, 0.42 * r.pm(0.15));       // the drum's pawl
  mix(b, toPeak(plastic(r, 900, { ring: 0.02 })), 0, 0.5); mix(b, toPeak(steel(r, up ? 620 : 760, { ring: 0.09, contact: 0.0009, dur: 0.18 })), d - 0.03, up ? 0.9 : 0.6);
  return room(press(b, 1.6), { wet: 0.08, rt: 0.2 });
}
/** The dispatcher's radio: squelch opens, two soft tones, squelch closes. Heard through a small speaker. */
function radio(r, i) {
  const b = buf(0.62), sq = (at, d, g) => mix(b, shape(eq(white(d, r), 'bp', 2100, 0.9), [[0, 0], [0.004, 1], [d * 0.7, 0.6], [d, 0]]), at, g);
  mix(b, toPeak(plastic(r, 1300, { ring: 0.012 })), 0, 0.5); sq(0.004, 0.09, 0.55);
  (i ? ['B5', 'D6'] : ['A5', 'D6']).forEach((n, k) => { const f = hz(n), d = 0.115, s = buf(d); for (let j = 0; j < s.length; j++) { const p = TAU * f * j / SR; s[j] = Math.sin(p) + 0.28 * Math.sin(3 * p) + 0.1 * Math.sin(5 * p); } mix(b, ends(s, 0.004, 0.02), 0.12 + k * 0.135, 0.5); });
  sq(0.42, 0.06, 0.35); mix(b, toPeak(plastic(r, 1050, { ring: 0.012 })), 0.485, 0.35);
  return eq(eq(b, 'hp', 420), 'lp', 4200);
}
/** The south doors of the booth fold shut along their track, meet on the rubber, the latch bites. */
function boothShut(r) {
  const b = buf(1.35), d = 1.08; mix(b, rub(r, d, { from: 700, to: 1050, q: 0.6, grain: 0.5, rate: 40, pts: [[0, 0], [0.1, 0.8], [0.85, 1], [d, 0.2]] }), 0, 0.3);
  for (let t = 0.06; t < d - 0.05; t += 0.115 * r.pm(0.12)) mix(b, toPeak(steel(r, 1150 * r.pm(0.08), { ring: 0.02, dur: 0.05 })), t, 0.13 * r.pm(0.3));          // rollers over the joints of the track
  mix(b, toPeak(rubber(r, 190, { ring: 0.09, contact: 0.004 })), 1.08, 0.9); mix(b, toPeak(tin(r, 330, { ring: 0.1, contact: 0.0016 })), 1.082, 0.4); mix(b, hiss(r, 0.12, { from: 2600, to: 1200 }), 1.08, 0.2);
  mix(b, toPeak(steel(r, 1500, { ring: 0.05, contact: 0.0004 })), 1.19, 0.5); mix(b, toPeak(wood(r, 380, { ring: 0.03 })), 1.19, 0.35);
  return air(b);
}
function boothOpen(r) {
  const b = buf(1.05), d = 0.86; mix(b, toPeak(steel(r, 1350, { ring: 0.05, contact: 0.0004 })), 0, 0.6); mix(b, hiss(r, 0.22, { from: 1800, to: 4200 }), 0.03, 0.34); mix(b, toPeak(rubber(r, 230, { ring: 0.05 })), 0.02, 0.4);
  mix(b, rub(r, d, { from: 1050, to: 720, q: 0.6, grain: 0.5, rate: 40, pts: [[0, 0], [0.12, 1], [0.6, 0.8], [d, 0]] }), 0.1, 0.3);
  for (let t = 0.17; t < 0.9; t += 0.11 * r.pm(0.12)) mix(b, toPeak(steel(r, 1150 * r.pm(0.08), { ring: 0.02, dur: 0.05 })), t, 0.12 * r.pm(0.3));
  mix(b, toPeak(wood(r, 300, { ring: 0.05, contact: 0.0016 })), 0.93, 0.4);
  return air(b);
}
/** The paper-thin overall: one leg, the other, arms, the zip up. Off: zip down, a shake. */
function suit(r, on) {
  const b = buf(on ? 0.98 : 0.62), zip = (at, up) => { const d = 0.2; for (let t = 0; t < d; t += 1 / lerp(up ? 130 : 210, up ? 240 : 120, t / d)) mix(b, toPeak(plastic(r, lerp(up ? 1900 : 3000, up ? 3200 : 1800, t / d) * r.pm(0.03), { ring: 0.006, contact: 0.00016, dur: 0.02 })), at + t, 0.3 * r.pm(0.2)); };
  if (on) { mix(b, cloth(r, 0.24, 2500), 0, 0.5); mix(b, cloth(r, 0.24, 2900), 0.25, 0.42); mix(b, cloth(r, 0.16, 3300), 0.49, 0.34); zip(0.63, true); mix(b, toPeak(plastic(r, 760, { ring: 0.03 })), 0.88, 0.5); } else { zip(0, false); mix(b, cloth(r, 0.36, 2500), 0.2, 0.5); mix(b, toPeak(puff(r, 0.09, 900, 0.6, 0.012)), 0.5, 0.25); }
  return air(b, 0.1, 0.2);
}
/** A little brass bell: the hum below, strike tone, and the partials that make it a bell and not a bar. */
export function brass(note, r, { dur = 1, hard = 1 } = {}) {
  const f = hz(note), t = 1.05 * (1175 / f) ** 0.5;
  return ends(layers(dur, [[strike(dur, [[f, t, 1], [f * 1.0022, t * 0.8, 0.45], [f * 2, t * 0.55, 0.3], [f * 2.76, t * 0.42, 0.42 * hard], [f * 4.07, t * 0.22, 0.2 * hard], [f * 5.4, t * 0.16, 0.16 * hard]], { contact: 0.0003 })], [toPeak(steel(r, 3300, { ring: 0.012, contact: 0.0002, dur: 0.03 })), 0, 0.07]]), 0.0002, 0.12);
}

export default {
  wrench: { cls: 'often', n: 5, trim: -3, make: (i, r) => air(layers(0.09, [[toPeak(steel(r, 2500 * r.pm(0.05), { ring: 0.026, contact: 0.00025, dur: 0.08 })), 0, 1], [toPeak(steel(r, 1300 * r.pm(0.05), { ring: 0.03, dur: 0.08 })), 0.0015, 0.5]])) },
  // old parts into the scrap bin: the sheet-metal box takes them, they tumble once more
  trash: { rate: 24000, cls: 'action', n: 3, trim: -3, make: (i, r) => { const b = buf(0.5); let t = 0; for (const g of [1, 0.55, 0.34]) { mix(b, toPeak(tin(r, 330 * r.pm(0.12), { ring: 0.12, contact: 0.0012, dur: 0.3 })), t, 0.75 * g); mix(b, toPeak(steel(r, 850 * r.pm(0.2), { ring: 0.06 })), t + 0.004, 0.5 * g); mix(b, toPeak(rubber(r, 210)), t, 0.4 * g); t += r.in(0.085, 0.125); } return air(b, 0.18, 0.28); } },
  // the building site: two hammer blows on a nail in wood, or a few strokes of a hand saw
  build: { rate: 24000, cls: 'action', n: 4, trim: -3, make: (i, r) => {
    const b = buf(0.62);
    if (i === 3) { for (let k = 0; k < 3; k++) mix(b, rub(r, 0.15, { from: k % 2 ? 1500 : 1900, to: k % 2 ? 1900 : 2600, q: 1.1, grain: 0.75, rate: 330, pts: [[0, 0], [0.012, 1], [0.12, 0.8], [0.15, 0]] }), 0.01 + k * 0.19, 0.8 - 0.1 * k); return room(b, { wet: 0.1, rt: 0.24 }); }
    [[0, 0.85], [r.in(0.2, 0.24), 1], ...(i === 1 ? [[0.43, 0.8]] : [])].forEach(([t, g], k) => { mix(b, toPeak(wood(r, 300 * r.pm(0.06) * (1 + 0.06 * k), { ring: 0.07, contact: 0.0011 })), t, 0.9 * g); mix(b, toPeak(steel(r, 1900 * r.pm(0.05) * (1 + 0.07 * k), { ring: 0.04, contact: 0.0003 })), t, 0.34 * g); });
    return room(press(b, 2), { wet: 0.1, rt: 0.24 });
  } },
  // the chain drops, a bolt slides back, the gate swings on dry hinges and stops
  gate: { rate: 24000, cls: 'reward', trim: -3, make: (i, r) => {
    const b = buf(1.5); let t = 0; for (let k = 0; k < 9; k++) { mix(b, toPeak(steel(r, r.in(1500, 2700), { ring: 0.045, dur: 0.1 })), t, 0.34 * r.pm(0.3)); t += r.in(0.022, 0.05); }
    mix(b, rub(r, 0.12, { from: 1300, to: 2100, q: 1.4, grain: 0.6, rate: 200 }), 0.36, 0.5); mix(b, toPeak(steel(r, 700, { ring: 0.1, contact: 0.0007, dur: 0.3 })), 0.48, 0.9);
    mix(b, shape(toPeak(squeak(0.62, (x) => 664 + 78 * Math.sin(x * 4.4) + 26 * Math.sin(x * 31), r)), [[0, 0], [0.12, 0.8], [0.45, 1], [0.62, 0]]), 0.56, 0.16);
    mix(b, toPeak(wood(r, 230, { ring: 0.09, contact: 0.002, dur: 0.25 })), 1.17, 0.9); mix(b, toPeak(tin(r, 480, { ring: 0.12, dur: 0.25 })), 1.172, 0.4);
    return room(press(b, 1.8), { wet: 0.13, rt: 0.3 });
  }, fout: 0.06 },
  // a light plastic thing falls over (the warning triangle)
  thud: { rate: 24000, cls: 'action', n: 3, trim: -4, make: (i, r) => { const b = buf(0.34); [[0, 1], [r.in(0.08, 0.11), 0.45], [r.in(0.16, 0.19), 0.2]].forEach(([t, g]) => { mix(b, toPeak(plastic(r, 420 * r.pm(0.08), { ring: 0.05, contact: 0.001 })), t, g); mix(b, toPeak(rubber(r, 200)), t, 0.4 * g); }); return air(b, 0.08); } },
  winch_up: { rate: 24000, cls: 'action', trim: -5, long: true, make: (i, r) => winch(r, true), fout: 0.05 },
  winch_down: { rate: 24000, cls: 'action', trim: -6, long: true, make: (i, r) => winch(r, false), fout: 0.05 },
  radio: { rate: 24000, cls: 'alert', trim: -4, n: 2, make: (i, r) => radio(r, i) },
  booth_shut: { rate: 24000, keep: 34, cls: 'start', trim: -4, make: (i, r) => boothShut(r), fout: 0.05 },
  booth_open: { rate: 24000, keep: 34, cls: 'start', trim: -4, make: (i, r) => boothOpen(r), fout: 0.05 },
  slide_door: { rate: 24000, keep: 30, cls: 'start', trim: -7, n: 3, make: (i, r) => { const b = buf(0.4); mix(b, rub(r, 0.33, { from: 1500, to: 2100, q: 0.7, grain: 0.3, rate: 50, pts: [[0, 0], [0.05, 1], [0.24, 0.7], [0.33, 0]] }), 0, 0.5); mix(b, toPeak(rubber(r, 260 * r.pm(0.06), { ring: 0.04 })), 0.31, 0.45); return air(b, 0.1); } },
  suit_on: { rate: 24000, keep: 32, cls: 'start', trim: -5, make: (i, r) => suit(r, true) },
  suit_off: { rate: 24000, keep: 32, cls: 'start', trim: -5, make: (i, r) => suit(r, false) },
  // a cloth over wet lacquer, one short stroke; every other one squeaks
  polish: { rate: 24000, keep: 30, cls: 'often', trim: -4, n: 7, make: (i, r) => { const d = r.in(0.15, 0.19), b = rub(r, d, { from: 2300, to: 3300, q: 0.6, grain: 0.3, rate: 80, pts: [[0, 0], [0.018, 1], [d * 0.6, 0.7], [d, 0]] }); toPeak(b, 0.6);
    const up = i % 2 ? 1 : -1, f0 = 1500 * r.pm(0.12); mix(b, shape(toPeak(squeak(d * 0.7, (t) => f0 * (1 + up * 1.6 * t), r, { rough: 0.02 })), [[0, 0], [0.02, 1], [d * 0.5, 0.6], [d * 0.7, 0]]), 0.012, i % 3 ? 0.62 : 0.15); return b; } },
  // the till: keys, the bell, the drawer rolls out and stops
  till: { cls: 'reward', trim: -4, tuned: false, make: (i, r) => { const b = buf(0.85); [0, 0.055].forEach((t) => mix(b, toPeak(plastic(r, 700 * r.pm(0.1), { ring: 0.03 })), t, 0.5)); mix(b, toPeak(brass('A6', r, { dur: 0.6 })), 0.13, 0.62); mix(b, rub(r, 0.16, { from: 900, to: 1400, q: 0.8, grain: 0.6, rate: 120 }), 0.16, 0.5); mix(b, toPeak(wood(r, 260, { ring: 0.07, contact: 0.0014 })), 0.32, 0.9); mix(b, toPeak(steel(r, 1500, { ring: 0.05 })), 0.322, 0.3); for (let k = 0; k < 3; k++) mix(b, toPeak(steel(r, r.in(3000, 4200), { ring: 0.05, dur: 0.1 })), 0.33 + k * 0.03, 0.12); return air(b); }, fout: 0.08 },
  bell: { rate: 24000, keep: 50, cls: 'reward', trim: -1, notes: ['A5', 'D6', 'F#6'], make: (n, r) => room(brass(n, r, { dur: 1 }), { wet: 0.1, rt: 0.3 }), fout: 0.14 },
};
