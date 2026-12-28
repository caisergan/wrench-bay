// Loudness as a phone speaker gives it: everything under 250 Hz falls away, the ear's own weighting on top (the high shelf of
// ITU BS.1770), then the loudest 100 ms. One number in dB for a tick and for a loop alike, so classes can be compared.
function biquad(x, c) { const [b0, b1, b2, a1, a2] = c, y = new Float64Array(x.length); let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + z1; z1 = b1 * x[i] - a1 * v + z2; z2 = b2 * x[i] - a2 * v; y[i] = v; } return y; }
export function hpCoef(f, q, sr) { const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0]; }
export function shelfCoef(f, q, g, sr) { const A = 10 ** (g / 40), w = 2 * Math.PI * f / sr, c = Math.cos(w), s = 2 * Math.sqrt(A) * Math.sin(w) / (2 * q), a0 = A + 1 - (A - 1) * c + s; return [A * (A + 1 + (A - 1) * c + s) / a0, -2 * A * (A - 1 + (A + 1) * c) / a0, A * (A + 1 + (A - 1) * c - s) / a0, 2 * (A - 1 - (A + 1) * c) / a0, (A + 1 - (A - 1) * c - s) / a0]; }
export const highpass = (x, sr, f = 250) => biquad(x, hpCoef(f, 0.707, sr));
export function weighted(x, sr, phone = true) { const s = biquad(x, shelfCoef(1682, 0.707, 4, sr)); return biquad(phone ? biquad(s, hpCoef(250, 0.707, sr)) : s, hpCoef(38, 0.5, sr)); }
/** Loudest window (seconds) in dB. wrap = the sound is a loop. */
export function loudness(x, sr, { phone = true, win = 0.1, mean = false } = {}) {
  const y = weighted(x, sr, phone), n = Math.round(win * sr);
  if (mean) { let s = 0; for (const v of y) s += v * v; return 10 * Math.log10(s / y.length + 1e-12); }
  let s = 0, best = 0;
  for (let i = 0; i < y.length; i++) { s += y[i] * y[i]; if (i >= n) s -= y[i - n] * y[i - n]; if (s > best) best = s; }
  return 10 * Math.log10(best / n + 1e-12);
}
/** What each kind of sound should measure in the game (dB as above, before distance and the player's own volume), and how loud its peaks may get. */
export const CLASSES = {
  big: { loud: -13, peak: 0.9, prio: 9 },        // rare moments: unlock
  reward: { loud: -16, peak: 0.8, prio: 8 },     // car done, bought something
  action: { loud: -18, peak: 0.8, prio: 6 },     // what the player just did: part in the car, lift, repair finished
  alert: { loud: -18, peak: 0.6, prio: 7 },      // no, honk
  key: { loud: -22, peak: 0.6, prio: 7 },        // interface keys
  often: { loud: -23, peak: 0.6, prio: 4 },      // many times a minute: parts, money, ticks
  work: { loud: -22, peak: 0.6, prio: 5 },       // running repairs
  engine: { loud: -24, peak: 0.6, prio: 3 },     // running engines at full load
  start: { loud: -20, peak: 0.6, prio: 4 },
  voice: { loud: -23, peak: 0.6, prio: 4 },      // owners: hm, oh, yay, tsk
  step: { loud: -31, peak: 0.3, prio: 1 },
  room: { loud: -44, peak: 0.1, prio: 0 },       // the air of the place
};
