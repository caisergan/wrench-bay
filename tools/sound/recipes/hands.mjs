// What the player's hands do: parts, and the five repairs as running loops. You should know the repair with your eyes shut.
import { SR, buf, mix, press, room, eq, white, pink, shape, lap, lerp, bubble, toPeak, strike } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, rubber, puff, flick, hiss } from '../lib/things.mjs';

const N = 5;
const air = (b) => room(press(b, 2.4), { wet: 0.13, rt: 0.24 });
/** A loop in the same small room: the echo of the end runs into the start. */
const airLoop = (b) => lap(press(b, 1.8), (w) => room(w, { wet: 0.13, rt: 0.24 }), 2);

const tap = {
  tire: (r) => layers(0.2, [[toPeak(rubber(r, 205 * r.pm(0.05), { ring: 0.08, contact: 0.002 })), 0, 1], [toPeak(wood(r, 430 * r.pm(0.05), { ring: 0.035, contact: 0.0014 })), 0.001, 0.35], [toPeak(rubber(r, 210, { ring: 0.05 })), r.in(0.075, 0.095), 0.28], [flick(r, 900, 0.03), 0, 0.15]]),
  oil: (r) => layers(0.24, [[toPeak(tin(r, 520 * r.pm(0.05), { ring: 0.08 })), 0, 0.9], [toPeak(wood(r, 240, { ring: 0.04, contact: 0.002 })), 0, 0.4],
    ...[0, 1, 2].map((k) => [toPeak(bubble(r.in(420, 820), { rise: 0.2, t60: 0.07 })), 0.05 + k * r.in(0.03, 0.045), 0.16 - k * 0.03])]),
  battery: (r) => layers(0.18, [[toPeak(plastic(r, 300 * r.pm(0.05), { ring: 0.05, contact: 0.0011 })), 0, 1], [toPeak(plastic(r, 690 * r.pm(0.05), { ring: 0.03 })), r.in(0.012, 0.02), 0.45], [toPeak(steel(r, 2600, { ring: 0.05 })), 0.014, 0.1]]),
  engine: (r) => layers(0.24, [[toPeak(steel(r, 880 * r.pm(0.05), { ring: 0.07, contact: 0.0007 })), 0, 0.8], [toPeak(steel(r, 1560 * r.pm(0.05), { ring: 0.08 })), r.in(0.02, 0.03), 0.42], [toPeak(steel(r, 2350 * r.pm(0.05), { ring: 0.06 })), r.in(0.045, 0.06), 0.24], [toPeak(wood(r, 280, { ring: 0.05, contact: 0.002 })), 0, 0.5]]),
  paint: (r) => layers(0.22, [[toPeak(tin(r, 830 * r.pm(0.05), { ring: 0.07 })), 0, 0.9], [toPeak(steel(r, 3100 * r.pm(0.08), { ring: 0.02, contact: 0.0002 })), r.in(0.04, 0.055), 0.2], [toPeak(steel(r, 3500 * r.pm(0.08), { ring: 0.02, contact: 0.0002 })), r.in(0.075, 0.095), 0.12]]),
};

// ---- the five repairs
/** Impact gun: the air motor spins up, then a hammer hits an anvil 21 times a second, four wheel nuts one after the other. */
function impactGun(r) {
  const L = 2.8, b = buf(L), whirr = buf(L), starts = [0, 0.69, 1.4, 2.09];
  starts.forEach((s, nut) => {
    const base = [1180, 1240, 1150, 1270][nut], n = [9, 8, 10, 8][nut], gap = 1 / 21; let t = s + 0.085;
    for (let k = 0; k < n; k++) {
      const tight = k / n;                                          // the tighter the nut, the shorter and brighter the hit
      const h = layers(0.16, [[toPeak(steel(r, base * (1 + 0.05 * tight) * r.pm(0.012), { ring: 0.075, contact: 0.0004, grit: 0.4, dur: 0.16 })), 0, 0.8], [toPeak(steel(r, base * 2.35 * r.pm(0.02), { ring: 0.05, dur: 0.12 })), 0.001, 0.3 + 0.2 * tight], [toPeak(wood(r, 330, { ring: 0.03, contact: 0.0014 })), 0, 0.45]]);
      mix(b, h, t, (0.62 + 0.38 * Math.min(1, k / 2)) * r.pm(0.08), true); t += gap * r.pm(0.05);
    }
    // the vanes: a whirring tone that winds up, sags under load, and air from the exhaust
    const d = t - s + 0.07, m = buf(d); let p = 0;
    for (let i = 0; i < m.length; i++) { const x = i / SR, up = Math.min(1, x / 0.08), f = x < 0.085 ? lerp(260, 760, up) : 560 + 40 * Math.sin(x * 130); p += f / SR; m[i] = ((p % 1) * 2 - 1) * 0.5 + (((p * 2.01) % 1) * 2 - 1) * 0.25; }
    eq(eq(m, 'bp', 1150, 0.7), 'lp', 3600); mix(m, eq(pink(d, r), 'bp', 2600, 0.6), 0, 0.9);
    shape(m, [[0, 0], [0.03, 0.8], [0.085, 1], [0.11, 0.55], [d - 0.07, 0.5], [d - 0.02, 0.12], [d, 0]]);
    mix(whirr, m, s, 0.36, true); mix(whirr, hiss(r, 0.13, { from: 4200, to: 2600 }), t - 0.02, 0.26, true);
  });
  return airLoop(eq(mix(b, whirr), 'lp', 8500));
}
/** Oil: a steady trickle under a glugging bottle. */
function pour(r) {
  const L = 2.8, b = buf(L);
  for (let i = 0; i < 420; i++) mix(b, bubble(620 * 2 ** (r() * 2.1), { rise: r.in(0.05, 0.3), amp: 0.05 * r.in(0.3, 1) }), r() * L, 1, true);       // the trickle: hundreds of tiny bubbles
  mix(b, lap(white(L, r), (w) => eq(eq(w, 'bp', 1900, 0.5), 'lp', 3200)), 0, 0.028);
  let t = 0.03; const n = 9, step = L / n;
  for (let k = 0; k < n; k++) {                                                                       // glug: air goes back into the bottle, one gulp at a time
    const f = 330 * r.pm(0.09) * (1 + 0.05 * Math.sin(k * 1.7)), d = 0.13, g = buf(d); let p = 0;
    for (let i = 0; i < g.length; i++) { const u = i / g.length; p += Math.PI * 2 * f * (0.82 + 0.55 * u ** 1.4) / SR; g[i] = Math.sin(p) + 0.42 * Math.sin(2 * p + 0.5) + 0.2 * Math.sin(3 * p); }
    shape(g, [[0, 0], [0.016, 1], [0.06, 0.6], [d, 0]], 0.7);
    mix(b, g, t, 0.3 * r.pm(0.2), true);
    for (let j = 0; j < 5; j++) mix(b, bubble(r.in(480, 1150), { rise: 0.25, amp: r.in(0.06, 0.16) }), t + r.in(0.03, 0.13), 1, true);
    t += step * r.pm(0.14);
  }
  return airLoop(b);
}
/** Battery: a small spanner on the clamp, the clamp snaps onto its post, sparks. Twice, not the same way. */
function clamps(r) {
  const L = 2.8, b = buf(L);
  const zap = (d) => { const z = buf(d); let t = 0; while (t < d) { mix(z, strike(0.01, [[2300 * r.pm(0.3), 0.004, 1], [4800 * r.pm(0.3), 0.003, 1], [7200, 0.002, 0.6]], { contact: 0.00012 }), t, r.in(0.25, 1)); t += r.in(0.002, 0.011); }
    const hum = buf(d); for (let i = 0; i < hum.length; i++) hum[i] = Math.sign(Math.sin(i / SR * Math.PI * 2 * 118)) * (r() * 0.6 + 0.4); eq(hum, 'bp', 1500, 0.7); mix(toPeak(z), toPeak(hum), 0, 0.35); return shape(z, [[0, 1], [d * 0.6, 0.7], [d, 0]]); };
  const clicks = (at, n, f) => { for (let k = 0; k < n; k++) mix(b, toPeak(steel(r, f * r.pm(0.03), { ring: 0.03, contact: 0.0003, dur: 0.08 })), at + k * 0.062 * r.pm(0.06), 0.42 * r.pm(0.15), true); };
  const clamp = (at, f) => { const s = buf(0.12); let p = 0; for (let i = 0; i < s.length; i++) { const u = i / s.length; p += (620 + 520 * u) / SR; s[i] = ((p % 1) - 0.5) * (0.5 + 0.5 * Math.sin(u * 260)); }           // the spring creaks open
    mix(b, shape(eq(s, 'bp', 1900, 1.2), [[0, 0], [0.03, 1], [0.12, 0]]), at, 0.35, true);
    mix(b, toPeak(steel(r, f, { ring: 0.07, contact: 0.0006 })), at + 0.17, 0.85, true); mix(b, toPeak(plastic(r, 380, { ring: 0.05, contact: 0.001 })), at + 0.17, 0.6, true); mix(b, toPeak(steel(r, f * 1.7, { ring: 0.05 })), at + 0.198, 0.25, true); };
  clamp(0, 940); mix(b, zap(0.1), 0.25, 0.4, true); mix(b, zap(0.05), 0.4, 0.26, true);
  clicks(0.62, 6, 2100); clicks(1.12, 5, 2250);
  clamp(1.5, 1060); mix(b, zap(0.14), 1.74, 0.42, true);
  clicks(2.06, 7, 2150); mix(b, toPeak(plastic(r, 520)), 2.62, 0.4, true);
  return airLoop(b);
}
/** Engine kit: a ratchet, three pulls, and the bolt that lets go or bites with a clunk. */
function ratchet(r) {
  const L = 2.7, b = buf(L);
  const zip = (at, n, rate, f, g) => { let t = at; for (let k = 0; k < n; k++) { const u = k / (n - 1); mix(b, layers(0.07, [[toPeak(steel(r, f * r.pm(0.025), { ring: 0.026, contact: 0.00025, dur: 0.07 })), 0, 1], [toPeak(steel(r, f * 0.52, { ring: 0.03, dur: 0.07 })), 0.0015, 0.5]]), t, g * (0.6 + 0.4 * Math.sin(Math.PI * u)) * r.pm(0.12), true); t += r.pm(0.05) / (rate * (0.75 + 0.5 * Math.sin(Math.PI * u))); } return t; };
  const clunk = (at, f, g) => mix(b, layers(0.26, [[toPeak(steel(r, f, { ring: 0.1, contact: 0.0009, dur: 0.26 })), 0, 0.9], [toPeak(wood(r, 215, { ring: 0.07, contact: 0.002 })), 0, 0.7], [toPeak(steel(r, f * 1.9, { ring: 0.05 })), 0.022, 0.28]]), at, g, true);
  let t = zip(0, 10, 27, 2700, 0.44); clunk(t + 0.05, 640, 0.95);
  t = zip(0.76, 11, 29, 2850, 0.44); clunk(t + 0.05, 600, 0.9);
  t = zip(1.52, 8, 25, 2600, 0.44); clunk(t + 0.04, 690, 0.8); clunk(t + 0.2, 640, 1);
  mix(b, eq(shape(white(0.12, r), [[0, 0], [0.05, 1], [0.12, 0]]), 'bp', 900, 3), t + 0.4, 0.2, true);     // the hand slides back
  return airLoop(b);
}
/** Paint: shake the can (the ball inside), then spray in two strokes. */
function rattleCan(r) {
  const L = 3, b = buf(L);
  let t = 0.01; for (let k = 0; k < 9; k++) { const way = k % 2; mix(b, layers(0.09, [[toPeak(tin(r, (way ? 1750 : 1500) * r.pm(0.03), { ring: 0.035, contact: 0.0002, dur: 0.09 })), 0, 1], [toPeak(steel(r, 3600 * r.pm(0.05), { ring: 0.02, contact: 0.00016, dur: 0.05 })), 0.001, 0.4], [toPeak(steel(r, 3300 * r.pm(0.05), { ring: 0.015, contact: 0.00016, dur: 0.05 })), r.in(0.012, 0.018), 0.22]]), t, 0.85 * r.pm(0.14) * (k === 0 ? 0.6 : 1), true); t += (way ? 0.088 : 0.074) * r.pm(0.07); }
  const spray = (at, d) => { const s = white(d, r), body = pink(d, r); eq(eq(s, 'hp', 2300), 'peak', 5200, 0.8, 6); eq(s, 'lp', 11000); eq(body, 'bp', 1500, 0.6); mix(s, body, 0, 0.8);
    for (let i = 0; i < s.length; i++) s[i] *= 0.88 + 0.12 * Math.sin(i / SR * 38) * Math.sin(i / SR * 13);       // the hand moves past
    mix(b, shape(s, [[0, 0], [0.012, 1], [0.06, 0.8], [d - 0.05, 0.75], [d, 0]]), at, 0.24, true); mix(b, toPeak(plastic(r, 1500, { ring: 0.012 })), at - 0.008, 0.25, true); mix(b, toPeak(plastic(r, 1250, { ring: 0.012 })), at + d - 0.02, 0.16, true); };
  spray(0.92, 0.84); spray(1.93, 0.92);
  return airLoop(b);
}

const taps = {};
for (const k in tap) taps['tap_' + k] = { cls: 'often', n: N, trim: 1, make: (i, r) => air(tap[k](r)) };

export default {
  ...taps,
  // the part sits in the car: die-cast metal takes it
  seat: { cls: 'action', n: 5, trim: -1, make: (i, r) => air(layers(0.24, [
    [toPeak(steel(r, 470 * r.pm(0.05), { ring: 0.08, contact: 0.0012 })), 0, 0.8], [toPeak(wood(r, 230 * r.pm(0.05), { ring: 0.06, contact: 0.002 })), 0, 0.7], [toPeak(steel(r, 1450 * r.pm(0.05), { ring: 0.03, contact: 0.0004 })), r.in(0.014, 0.02), 0.3]])) },
  // a car rolls onto the lift: two axles over the edge of the steel plates
  onlift: { cls: 'action', n: 3, trim: -2, make: (i, r) => { const b = buf(0.5); [[0, 1], [r.in(0.13, 0.16), 0.75]].forEach(([t, g]) => { mix(b, toPeak(rubber(r, 160 * r.pm(0.06), { ring: 0.1, contact: 0.004 })), t, 0.9 * g); mix(b, toPeak(tin(r, 390 * r.pm(0.05), { ring: 0.12, contact: 0.0016 })), t + 0.004, 0.45 * g); }); mix(b, puff(r, 0.16, 800, 0.6, 0.03), 0, 0.12); return air(b); } },
  // a repair is finished: the tool goes down on the bench (the note on top is played by the game and climbs)
  tok: { cls: 'action', n: 5, trim: -3, make: (i, r) => air(layers(0.22, [[toPeak(wood(r, 410 * r.pm(0.06), { ring: 0.06, contact: 0.0009 })), 0, 1], [toPeak(steel(r, 1250 * r.pm(0.05), { ring: 0.06 })), 0.003, 0.35], [toPeak(steel(r, 1420 * r.pm(0.05), { ring: 0.05 })), r.in(0.045, 0.06), 0.18]])) },

  work_tire: { keep: 34, cls: 'work', loop: true, make: (k, r) => impactGun(r) },
  work_oil: { keep: 38, cls: 'work', loop: true, make: (k, r) => pour(r) },
  work_battery: { cls: 'work', loop: true, make: (k, r) => clamps(r) },
  work_engine: { cls: 'work', loop: true, make: (k, r) => ratchet(r) },
  work_paint: { keep: 32, cls: 'work', loop: true, make: (k, r) => rattleCan(r) },
};
