// Driving and skill: the latch of a perfect turn, the cup of coffee on the roof, cones and tyres of a test drive, and the fire of the
// Flame Rod. Notes come from the baked instruments (src/audio/sounds.js): here is only what no note can do.
import { SR, buf, mix, press, room, eq, white, pink, shape, decay, sweep, lerp, toPeak, strike, modes, bubble, hz, warm } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, tin, rubber, puff } from '../lib/things.mjs';
import { rub, squeak } from './yard.mjs';

const TAU = Math.PI * 2;
/** A thick little mug with coffee in it: glazed clay rings short and high, the wet part hardly at all. */
const mug = (r, f, ring = 0.15) => layers(0.24, [
  [toPeak(strike(0.24, modes(f, [1, 1.006, 1.62, 2.44, 3.4, 4.6], ring, [1, 0.5, 0.42, 0.3, 0.16, 0.08], { damp: 0.8, r, spread: 0.004 }), { contact: 0.00035, grit: 0.12, r })), 0, 0.8],
  [toPeak(wood(r, 520 * r.pm(0.05), { ring: 0.03 })), 0, 0.42]]);

/** A traffic cone is hit: a hollow rubber "bop", it tips, its foot slaps the road twice. */
function cone(r, i) {
  const b = buf(0.42), bop = (at, f, g) => mix(b, layers(0.2, [
    [toPeak(rubber(r, f, { ring: 0.09, contact: 0.003, dur: 0.18 })), 0, 1], [toPeak(plastic(r, f * 2.1, { ring: 0.07, contact: 0.0014, dur: 0.16 })), 0, 0.75], [puff(r, 0.05, f * 3.4, 0.7, 0.002), 0, 0.25]]), at, g);
  bop(0, 262 * r.pm(0.05), 1); bop(0.125 + 0.02 * i, 196 * r.pm(0.06), 0.5); bop(0.225 + 0.024 * i, 220 * r.pm(0.06), 0.26);
  mix(b, rub(r, 0.16, { from: 900, to: 600, q: 0.7, grain: 0.7, rate: 70 }), 0.02, 0.16);
  return room(press(b, 1.9), { wet: 0.06, rt: 0.18 });
}
/** Little tyres brake hard: rubber that sticks and slips, two of them, sliding down from A to F sharp. A yelp, not a scream. */
function squeal(r, i) {
  const d = 0.36 + 0.05 * i, b = buf(d + 0.06), a = hz('A5'), z = hz('F#5'), f = (k) => (t) => { const u = Math.min(1, t / d); return k * lerp(a, z, u ** 1.4) * (1 + 0.012 * Math.sin(TAU * 23 * t)); };
  mix(b, shape(toPeak(squeak(d, f(1), r, { rough: 0.05 })), [[0, 0], [0.025, 1], [d * 0.55, 0.75], [d, 0]]), 0, 0.5); mix(b, shape(toPeak(squeak(d * 0.9, f(1.013), r, { rough: 0.07 })), [[0, 0], [0.05, 1], [d * 0.6, 0.6], [d * 0.9, 0]]), 0.012, 0.36);
  mix(b, rub(r, d, { from: 1500, to: 850, q: 0.6, grain: 0.6, rate: 120, pts: [[0, 0], [0.012, 1], [d * 0.6, 0.6], [d, 0]] }), 0, 0.5); mix(b, toPeak(rubber(r, 190)), d - 0.05, 0.35);
  return room(eq(b, 'lp', 3000), { wet: 0.08, rt: 0.2 });
}
/** Coffee goes over the rim: the mug knocks, a gulp of liquid slaps on the tin roof, drops run after it. */
function spill(r, i) {
  const b = buf(0.62); mix(b, mug(r, hz(['A6', 'B6', 'A6'][i]), 0.1), 0, 0.42);
  const s = sweep(white(0.3, r), (t) => lerp(1500, 520, Math.min(1, t / 0.24)), 0.7); mix(b, shape(toPeak(s), [[0, 0], [0.03, 0.5], [0.075, 1], [0.16, 0.42], [0.3, 0]]), 0.03, 0.5);
  mix(b, toPeak(bubble(330 * r.pm(0.08), { rise: 0.5, t60: 0.12 })), 0.05, 0.55); mix(b, toPeak(bubble(470 * r.pm(0.08), { rise: 0.4, t60: 0.09 })), 0.1, 0.38);
  let t = 0.2; for (let k = 0; k < 6; k++) { const f = r.in(620, 1250); mix(b, toPeak(bubble(f, { rise: 0.3, t60: 0.05 })), t, 0.34 * 0.82 ** k); mix(b, toPeak(tin(r, f * 1.7, { ring: 0.02, dur: 0.05 })), t, 0.1 * 0.8 ** k); t += r.in(0.035, 0.075); }
  return room(b, { wet: 0.08, rt: 0.2 });
}

/** Fire out of eight open pipes, as long as a blip of the gas (kit-fire.js: up in 0.1 s, let go at 0.5 s, over at 0.8 s). The engine itself runs
 *  underneath in the game: here is only the burning air, torn by the firings, and the sparks in it. */
function roar(r, i) {
  const d = 0.98, b = buf(d), n = sweep(pink(d, r), (t) => (t < 0.12 ? lerp(420, 1500, t / 0.12) : t < 0.5 ? lerp(1500, 1150, (t - 0.12) / 0.38) : lerp(1150, 430, Math.min(1, (t - 0.5) / 0.4))), 0.5), low = eq(pink(d, r), 'bp', 330, 0.8);
  let p = 0, flap = 1, want = 1; for (let k = 0; k < b.length; k++) {
    const t = k / SR, rev = t < 0.16 ? lerp(46, 118, t / 0.16) : t < 0.5 ? 118 : lerp(118, 52, Math.min(1, (t - 0.5) / 0.35)); p += rev * (1 + 0.04 * i) / SR;
    if (k % 2600 === 0) want = r.in(0.62, 1); flap += (want - flap) * 0.0011;
    b[k] = (n[k] * 1.1 + low[k] * 1.3) * flap * (0.55 + 0.45 * Math.max(0, Math.sin(TAU * p)) ** 1.6);
  }
  warm(toPeak(b), 2.6, 0.12); for (const [f, q, g] of [[540, 1.4, 5], [1250, 1.6, 4]]) eq(b, 'peak', f, q, g);
  shape(b, [[0, 0], [0.035, 0.45], [0.11, 1], [0.48, 0.82], [0.66, 0.34], [0.9, 0.05], [d, 0]]);
  mix(b, toPeak(rubber(r, 150, { ring: 0.1, contact: 0.004 })), 0.012, 0.5);                                         // the gas catches: a soft "whup"
  for (let k = 0; k < 16; k++) mix(b, decay(eq(white(0.012, r), 'bp', r.in(1500, 3600), 1.2), 0.0004, 0.008), r.in(0.08, 0.72), r.in(0.08, 0.3));      // sparks
  return room(eq(b, 'lp', 5200), { wet: 0.1, rt: 0.26 });
}
/** One pipe pops: dry and round, a cork and not a shot. */
function pop(r, i) {
  const f = [230, 262, 205, 285, 245, 220][i] * r.pm(0.03);
  return room(press(layers(0.2, [
    [toPeak(strike(0.18, [[f, 0.07, 0.8], [f * 2.1, 0.055, 1], [f * 3.4, 0.035, 0.7], [f * 5.3, 0.02, 0.35]], { contact: 0.0011, grit: 0.8, r })), 0, 1],
    [decay(eq(white(0.07, r), 'bp', 1250 * r.pm(0.15), 0.6), 0.0006, 0.05), 0, 0.62], [decay(eq(pink(0.16, r), 'bp', 620, 0.7), 0.012, 0.13), 0.012, 0.4]]), 2.8), { wet: 0.12, rt: 0.26 });
}

export default {
  // a clockwork latch snaps home: the body of every perfect turn, heard more often than anything else a player is praised with
  latch: { cls: 'often', trim: -3, n: 7, make: (i, r) => layers(0.075, [
    [toPeak(wood(r, 860 * r.pm(0.09), { ring: 0.03 * r.pm(0.25), contact: 0.0005, dur: 0.07 })), r.in(0.003, 0.006), 1], [toPeak(steel(r, 2350 * r.pm(0.09), { ring: 0.024, contact: 0.00025, dur: 0.07 })), 0, r.in(0.35, 0.55)], [toPeak(plastic(r, 1500 * r.pm(0.08), { ring: 0.012, contact: 0.0003 })), 0.007, 0.3]]) },
  mug: { cls: 'start', trim: -3, n: 3, make: (i, r) => mug(r, hz(['A6', 'B6', 'D7'][i])) },
  cone: { rate: 24000, cls: 'action', trim: -3, n: 3, make: (i, r) => cone(r, i) },
  squeal: { rate: 24000, cls: 'action', trim: -6, n: 2, make: (i, r) => squeal(r, i), fout: 0.04 },
  spill: { rate: 24000, cls: 'action', trim: -3, n: 3, make: (i, r) => spill(r, i), fout: 0.04 },
  flame_roar: { rate: 24000, keep: 32, cls: 'action', trim: 0, long: true, n: 2, make: (i, r) => roar(r, i), fout: 0.08 },
  flame_pop: { rate: 24000, keep: 36, cls: 'action', trim: -3, n: 6, make: (i, r) => pop(r, i) },
};
