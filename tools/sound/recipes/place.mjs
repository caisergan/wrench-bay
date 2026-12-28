// The place itself: the player's feet and the air of the garage.
import { SR, buf, mix, press, room, eq, pink, white, lap, toPeak } from '../lib/dsp.mjs';
import { layers, plastic, rubber, puff } from '../lib/things.mjs';

const TAU = Math.PI * 2;
export default {
  // vinyl shoes: a small pat, brighter and with a trace of the hall on concrete, gritty and dry on asphalt
  step_concrete: { cls: 'step', n: 8, make: (i, r) => room(press(layers(0.1, [
    [toPeak(plastic(r, 360 * r.pm(0.09), { ring: 0.024, contact: 0.0012 })), 0, 0.8], [toPeak(rubber(r, 190 * r.pm(0.08), { ring: 0.04, contact: 0.003 })), 0, 0.6], [toPeak(puff(r, 0.026, 2100 * r.pm(0.15), 0.7, 0.002)), 0.002, 0.24]]), 2.2), { wet: 0.16, rt: 0.2, tail: 0.03 }) },
  step_asphalt: { cls: 'step', n: 8, trim: -1, make: (i, r) => { const b = layers(0.1, [[toPeak(rubber(r, 175 * r.pm(0.08), { ring: 0.032, contact: 0.0034 })), 0, 0.8], [toPeak(puff(r, 0.04, 1500 * r.pm(0.15), 0.6, 0.004)), 0, 0.34]]);
    for (let k = 0; k < 9; k++) mix(b, toPeak(puff(r, 0.004, r.in(1900, 4200), 1.2, 0.0004)), 0.002 + r() * 0.042, r.in(0.05, 0.22)); return press(b, 2); } },
  // the hall: air, a fan somewhere, lamps humming on a D so they never fight the music
  hall: { cls: 'room', rate: 16000, loop: true, keep: 28, make: (_, r) => {
    const L = 6, a = pink(L, r), w = white(L, r), o = buf(L); lap(a, (x) => eq(eq(x, 'lp', 520, 0.6), 'hp', 90)); lap(w, (x) => eq(x, 'bp', 1300, 0.5)); toPeak(a); toPeak(w);
    for (let i = 0; i < o.length; i++) { const t = i / SR, u = t / L; o[i] = a[i] * (1 + 0.22 * Math.sin(TAU * 2 * u) + 0.14 * Math.sin(TAU * 8 * u)) + w[i] * 0.16 * (1 + 0.4 * Math.sin(TAU * u + 1)); for (const [h, g] of [[881, 0.05], [1762, 0.045], [2643, 0.014], [3524, 0.012]]) o[i] += g * Math.sin(TAU * h * u) * (1 + 0.15 * Math.sin(TAU * 3 * u + h)); }
    return o;
  } },
};
