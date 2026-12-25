// Fine cars and famous people: the camera, whispers on the pavement, a cracked star, the polishing cloth, and the air of the Platinum Club.
import { SR, buf, mix, press, room, eq, white, pink, shape, sweep, lerp, lap, toPeak, strike, decay, hz } from '../lib/dsp.mjs';
import { layers, plastic, wood, steel, rubber, puff } from '../lib/things.mjs';
import { rub } from './yard.mjs';
import { syllable } from './places.mjs';

const TAU = Math.PI * 2;
/** An old press camera: the mirror flies up, the curtain runs, everything falls back. */
function shutter(r) {
  const b = buf(0.24), gap = r.in(0.05, 0.064);
  mix(b, toPeak(plastic(r, 1250 * r.pm(0.05), { ring: 0.022, contact: 0.0004 })), 0, 0.85); mix(b, toPeak(steel(r, 2700 * r.pm(0.05), { ring: 0.02, dur: 0.06 })), 0.001, 0.4);
  mix(b, rub(r, 0.045, { from: 2600, to: 3800, q: 0.8, grain: 0.5, rate: 300 }), 0.01, 0.3);
  mix(b, toPeak(plastic(r, 900 * r.pm(0.05), { ring: 0.026, contact: 0.0005 })), gap, 1); mix(b, toPeak(steel(r, 1900 * r.pm(0.05), { ring: 0.026, dur: 0.07 })), gap + 0.002, 0.45); mix(b, toPeak(wood(r, 420, { ring: 0.025 })), gap, 0.4);
  return room(press(b, 1.7), { wet: 0.06, rt: 0.18 });
}
/** The flash: a breath of light, then the tiny whine of the lamp loading again, far above everything else and nearly gone before it ends. */
function flash(r) {
  const d = 0.72, b = buf(d), w = buf(d - 0.04); let p = 0;
  for (let i = 0; i < w.length; i++) { const u = i / w.length; p += lerp(2349, 5274, 1 - (1 - u) ** 2.2) / SR; w[i] = Math.sin(TAU * p) + 0.18 * Math.sin(TAU * 2 * p); }
  mix(b, puff(r, 0.07, 2400, 0.5, 0.003), 0, 0.9); mix(b, shape(toPeak(w), [[0, 0], [0.08, 1], [0.35, 0.55], [d - 0.04, 0]], 0.4), 0.04, 0.1);
  return b;
}
/** People who have seen somebody famous: breath only, no voice, four of them behind their hands. */
function whisper(r) {
  const b = buf(1.25), V = [[[480, 1500, 2600], [420, 900, 2400]], [[640, 1250, 2700], [460, 1900, 2800]], [[430, 880, 2500], [560, 1700, 2600]], [[600, 1150, 2500], [440, 2050, 2900]]];
  [[0, 0, 1], [0.17, 1, 0.8], [0.34, 2, 0.75], [0.6, 3, 0.6], [0.72, 0, 0.5]].forEach(([at, who, g]) => {
    let t = at; for (let k = 0; k < 2 + (who % 2); k++) {
      const d = r.in(0.1, 0.17), src = white(d, r), s = buf(d); V[who][k % 2].forEach((f, j) => { const y = eq(Float64Array.from(src), 'bp', f * r.pm(0.06), 4); for (let i = 0; i < s.length; i++) s[i] += y[i] * [1, 0.9, 0.55][j]; });
      mix(b, shape(toPeak(s), [[0, 0], [0.025, 1], [d * 0.6, 0.7], [d, 0]]), t, g); if (k === 0) mix(b, shape(eq(white(0.06, r), 'bp', 5200, 0.9), [[0, 0], [0.02, 1], [0.06, 0]]), Math.max(0, t - 0.035), 0.3 * g);
      t += d * 0.86;
    }
  });
  return room(eq(b, 'lp', 7000), { wet: 0.14, rt: 0.3 });
}
/** The careful star is gone: a dull bump first, then a hairline runs through thin glass. */
function crack(r, i) {
  const b = buf(0.6); mix(b, toPeak(rubber(r, 170 * r.pm(0.05), { ring: 0.1, contact: 0.0045 })), 0, 0.85); mix(b, toPeak(wood(r, 300 * r.pm(0.05), { ring: 0.05, contact: 0.002 })), 0, 0.75);
  const glass = (at, f, g, ring) => mix(b, toPeak(strike(0.24, [[f, ring, 1], [f * 1.47, ring * 0.8, 0.7], [f * 2.09, ring * 0.5, 0.5], [f * 2.71, ring * 0.35, 0.3]], { contact: 0.00016, grit: 0.3, r })), at, g);
  [[0.05, 2637, 0.4, 0.13], [0.078, 3136, 0.26, 0.1], [0.098 + 0.012 * i, 2960, 0.3, 0.11], [0.15, 3951, 0.16, 0.08], [0.215 + 0.03 * i, 3520, 0.1, 0.07]].forEach(([t, f, g, q]) => glass(t, f * r.pm(0.015), g, q));
  for (let k = 0; k < 7; k++) mix(b, decay(eq(white(0.006, r), 'bp', r.in(3200, 6500), 1.5), 0.0002, 0.005), 0.045 + r() * 0.16, r.in(0.15, 0.4));
  return room(press(b, 1.5), { wet: 0.12, rt: 0.28 });
}
/** A soft cloth goes round on lacquer that is already smooth. No squeak: this is heard for a whole lap. */
const wipe = (r, i) => { const d = r.in(0.2, 0.25), up = i % 2; return eq(rub(r, d, { from: up ? 1250 : 1900, to: up ? 2000 : 1150, q: 0.5, grain: 0.22, rate: 50, pts: [[0, 0], [d * 0.32, 1], [d * 0.6, 0.8], [d, 0]] }), 'lp', 3400); };
/** The grand room: a few low voices with long pauses, glasses that touch now and then, all of it far off under a high ceiling. */
function clubRoom(r) {
  const L = 4.8, b = buf(L);
  [98, 110, 146.8, 185].forEach((f0, v) => { let t = r() * L; const end = t + L - 1; while (t < end) { const n = 2 + Math.floor(r() * 4); for (let w = 0; w < n && t < end; w++) { mix(b, syllable(f0 * r.pick([1, 1, 1.12, 0.89]), r.in(0.11, 0.24), r.in(300, 620), r.in(800, 1600), r), t, r.in(0.35, 0.9), true); t += r.in(0.15, 0.28); } t += r.in(0.7, 1.7); } });
  lap(b, (w) => eq(w, 'lp', 1500)); toPeak(b, 0.6);
  [['A6', 0.5, 1], ['D7', 0.56, 0.6], ['B6', 2.15, 0.7], ['F#6', 3.4, 0.9], ['A6', 3.47, 0.7], ['E7', 4.3, 0.4]].forEach(([n, t, g]) => { const f = hz(n); mix(b, toPeak(strike(0.5, [[f, 0.34, 1], [f * 1.003, 0.3, 0.5], [f * 2.32, 0.12, 0.3]], { contact: 0.0003 })), t, 0.15 * g, true); });
  return lap(b, (w) => room(w, { wet: 0.75, rt: 0.95, dark: 2400, size: 1.7 }), 2);
}

export default {
  shutter: { cls: 'action', trim: -4, n: 3, make: (i, r) => shutter(r) },
  flash: { cls: 'start', trim: -8, make: (_, r) => flash(r), fout: 0.05 },
  whisper: { rate: 24000, keep: 32, cls: 'voice', trim: -3, long: true, make: (_, r) => whisper(r), fout: 0.06 },
  star_crack: { cls: 'action', trim: -3, n: 2, make: (i, r) => crack(r, i), fout: 0.05 },
  wipe: { rate: 24000, keep: 28, cls: 'often', trim: -7, long: true, n: 7, make: (i, r) => wipe(r, i) },
  club_room: { rate: 16000, keep: 34, cls: 'room', trim: 5, loop: true, make: (_, r) => clubRoom(r) },
};
