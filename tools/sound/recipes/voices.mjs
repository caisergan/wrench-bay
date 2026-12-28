// Owners: six little voices without words. hm (waiting), oh (surprised), yay (happy), and a tongue click for the impatient.
// Source: vocal cords (a soft pulse with a little breath), then four resonances of a mouth that moves from one vowel to the next.
// Pitch starts and rests on notes of the scale. One file per mood: voice 0 take 0, voice 0 take 1, voice 1 take 0 ...
import { SR, buf, mix, eq, white, shape, lerp, toPeak, strike, hz, room } from '../lib/dsp.mjs';
import { layers } from '../lib/things.mjs';

const TAU = Math.PI * 2, SCALE = ['D2', 'E2', 'F#2', 'A2', 'B2', 'D3', 'E3', 'F#3', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5'].map(hz);
/** root = step in SCALE, size = how small the mouth is (1 = a grown man), breath, rasp = uneven cords. */
const PEOPLE = [
  { root: 7, size: 1.1, breath: 0.1, rasp: 0.012 },         // a calm man
  { root: 10, size: 1.32, breath: 0.16, rasp: 0.008 },         // a woman
  { root: 5, size: 0.98, breath: 0.12, rasp: 0.03 },         // a big man with a rough voice
  { root: 12, size: 1.45, breath: 0.14, rasp: 0.006 },       // a bright young voice
  { root: 9, size: 1.22, breath: 0.24, rasp: 0.01 },         // soft, breathy
  { root: 8, size: 1.16, breath: 0.1, rasp: 0.02 },          // a chatty one in the middle
];
const VOWEL = { m: [[300, 1], [1050, 0.3], [2200, 0.12], [3200, 0.04]], o: [[470, 1], [860, 0.7], [2450, 0.14], [3300, 0.06]], u: [[340, 1], [760, 0.4], [2300, 0.08], [3300, 0.04]], i: [[330, 1], [2150, 0.6], [2850, 0.3], [3500, 0.12]], e: [[500, 1], [1800, 0.55], [2500, 0.28], [3500, 0.1]], a: [[740, 1], [1220, 0.75], [2550, 0.22], [3500, 0.1]] };
/** Something said: d seconds, notes = [[at 0..1, step above the root], ...], mouth = [[at 0..1, vowel], ...], env = [[at 0..1, level], ...]. */
export function say(who, d, notes, mouth, env, r) {
  const p = PEOPLE[who], src = buf(d), at = (list, u) => { let i = 0; while (i < list.length - 2 && u >= list[i + 1][0]) i++; const [a, x] = list[i], [b, y] = list[Math.min(i + 1, list.length - 1)], k = b > a ? Math.min(1, Math.max(0, (u - a) / (b - a))) : 1; return [x, y, k * k * (3 - 2 * k)]; };
  let ph = 0, j = 0, want = 0; const air = white(d, r);
  for (let i = 0; i < src.length; i++) {
    const u = i / src.length, [x, y, k] = at(notes, u), fx = SCALE[p.root + x], f = fx * (SCALE[p.root + y] / fx) ** k; if (i % 700 === 0) want = r() - 0.5; j += (want - j) * 0.002;
    ph += f * (1 + p.rasp * j * 4 + 0.006 * Math.sin(TAU * 5.4 * i / SR)) / SR; const w = ph % 1;          // the cords open slowly and close fast
    src[i] = (w < 0.5 ? (w / 0.5) ** 2 * (3 - w / 0.25) : w < 0.62 ? 1 - ((w - 0.5) / 0.12) ** 2 : 0) * (1 + p.rasp * 8 * j) + air[i] * p.breath * 0.05;
  }
  for (let i = src.length - 1; i > 0; i--) src[i] = (src[i] - src[i - 1] * 0.995) * 20;       // lips: the highs come out better
  const out = buf(d);
  for (let n = 0; n < 4; n++) {           // four moving resonators
    let y1 = 0, y2 = 0, x2 = 0, a1 = 0, a2 = 0, g = 0;
    for (let i = 0; i < src.length; i++) {
      if ((i & 63) === 0) { const [x, y, k] = at(mouth, i / src.length), [f0, l0] = VOWEL[x][n], [f1, l1] = VOWEL[y][n], f = lerp(f0, f1, k) * p.size, bw = 70 + f * 0.055, q = Math.exp(-Math.PI * bw / SR); a1 = 2 * q * Math.cos(TAU * f / SR); a2 = -q * q; g = lerp(l0, l1, k) * (1 - q); }
      x2 = i > 1 ? src[i - 2] : 0; const v = g * (src[i] - x2) + a1 * y1 + a2 * y2; y2 = y1; y1 = v; out[i] += v * (n % 2 ? -1 : 1);
    }
  }
  return room(shape(toPeak(out), env.map(([t, l]) => [t * d, l])), { wet: 0.1, rt: 0.22 });
}
export const SOFT = [[0, 0], [0.12, 1], [0.6, 0.85], [1, 0]], QUICK = [[0, 0], [0.07, 1], [0.45, 0.8], [1, 0]];
const MOOD = {
  hm: [(w, r) => say(w, 0.34, [[0, 0], [0.4, 0], [0.9, 1]], [[0, 'm'], [1, 'm']], SOFT, r), (w, r) => say(w, 0.4, [[0, 1], [0.35, 1], [0.85, 0]], [[0, 'm'], [0.5, 'm'], [0.75, 'u'], [1, 'm']], SOFT, r)],
  oh: [(w, r) => say(w, 0.3, [[0, 2], [0.3, 3], [1, 1]], [[0, 'o'], [0.6, 'o'], [1, 'u']], QUICK, r), (w, r) => say(w, 0.42, [[0, 1], [0.35, 3], [0.7, 3], [1, 2]], [[0, 'u'], [0.35, 'o'], [1, 'o']], SOFT, r)],
  yay: [(w, r) => say(w, 0.42, [[0, 2], [0.3, 4], [0.75, 4], [1, 3]], [[0, 'i'], [0.25, 'e'], [0.7, 'e'], [1, 'i']], [[0, 0], [0.1, 0.9], [0.4, 1], [0.7, 0.8], [1, 0]], r), (w, r) => say(w, 0.36, [[0, 1], [0.25, 3], [0.6, 4], [1, 4]], [[0, 'i'], [0.3, 'a'], [0.8, 'e'], [1, 'e']], QUICK, r)],
};
const voices = {};
for (const m in MOOD) voices['voice_' + m] = { rate: 16000, keep: 36, cls: 'voice', long: true, n: 12, make: (i, r) => MOOD[m][i % 2](i >> 1, r), fout: 0.03, info: { takes: 2 } };
export default {
  ...voices,
  // tongue off the teeth, twice
  voice_tsk: { rate: 24000, cls: 'voice', trim: -1, n: 3, make: (i, r) => { const b = buf(0.36), one = (at, g) => { const f = 2300 * r.pm(0.12); mix(b, layers(0.05, [[strike(0.05, [[f, 0.012, 1], [f * 1.7, 0.009, 0.7], [f * 2.6, 0.006, 0.4]], { contact: 0.0003, grit: 0.5, r }), 0, 1]]), at, g); mix(b, shape(eq(white(0.04, r), 'bp', 4600, 0.8), [[0, 0], [0.003, 1], [0.04, 0]]), at, 0.12 * g); }; one(0, 1); one(r.in(0.15, 0.19), 0.85); if (i === 2) one(0.31, 0.6); return b; } },
};
