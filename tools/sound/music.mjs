// Two short sketches for the question "should a small radio play in the garage?". Only for the listening page, never in the game.
//   node tools/sound/music.mjs     -> docs/sound-overhaul/audio/radio-a.m4a, radio-b.m4a
// Everything in D major pentatonic (D E F# A B), like all other sounds, so nothing the player does can clash with it.
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, buf, mix, eq, rng, hz, white, pink, decay, shape, ends, warm, room, toPeak, decimate } from './lib/dsp.mjs';
import { kalimba } from './lib/things.mjs';
import { loudness } from './lib/loud.mjs';

const TAU = Math.PI * 2, r = rng('radio' + (process.argv[2] || ''));
/** Electric piano: a tine and a tone bar, a soft bell in the first moment. */
function rhodes(n, dur, vel) {
  const f = hz(n), b = buf(dur + 0.25), k = Math.log(0.001) / (2.6 * (260 / f) ** 0.4 * SR);
  for (let i = 0; i < b.length; i++) { const t = i / SR, e = Math.exp(k * i), ix = (0.35 + 1.1 * vel) * Math.exp(-t / 0.35) + 0.12; b[i] = e * Math.sin(TAU * f * t + ix * Math.sin(TAU * f * t)) + 0.07 * vel * Math.exp(-t / 0.05) * Math.sin(TAU * f * 14 * t); }
  shape(b, [[0, 0], [0.004, 1], [dur, 1], [dur + 0.25, 0]]); for (let i = 0; i < b.length; i++) b[i] *= 1 + 0.12 * Math.sin(TAU * 4.4 * i / SR); return b;
}
/** A plucked string (Karplus-Strong). bright 0..1, ring = seconds to -60 dB. */
function string(f, dur, { bright = 0.5, ring = 2, pick = 0.13 } = {}) {
  const P = SR / f, n = Math.floor(P - 0.5), b = buf(dur), d = new Float64Array(n + 1), g = 10 ** (-3 / (f * ring)), x = white(P / SR, r); let lp = 0, s = 0;
  for (let i = 0; i < x.length; i++) { lp += (x[i] - lp) * (0.12 + 0.6 * bright); x[i] = lp; } const c = Math.round(P * pick);
  for (let i = 0; i < x.length; i++) d[i % (n + 1)] = x[i] - (i >= c ? x[i - c] : 0);
  const fr = P - 0.5 - n, a = 0.5 + 0.42 * bright; let at = 0, z = 0;
  for (let i = 0; i < b.length; i++) { const j = (at + 1) % (n + 1), y = d[at] * fr + d[j] * (1 - fr); b[i] = d[j]; s = a * y + (1 - a) * z; z = y; d[at] = s * g; at = j; }
  return ends(b, 0.0005, 0.05);
}
const bass = (n, dur) => { const f = hz(n), b = buf(dur + 0.08), k = Math.log(0.001) / (1.3 * SR); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = Math.exp(k * i) * (Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 3) + 0.4 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 6)); } return shape(b, [[0, 0], [0.008, 1], [dur, 0.8], [dur + 0.08, 0]]); };
const brush = (d, f = 4200) => { const b = eq(white(d, r), 'bp', f, 0.5); return shape(b, [[0, 0], [d * 0.35, 1], [d, 0]], 0.8); };
const tick = () => decay(eq(white(0.05, r), 'hp', 6000), 0.001, 0.04);
const rim = () => decay(eq(white(0.05, r), 'bp', 1500, 1.4), 0.0006, 0.045);

/** A: slow afternoon. Kalimba over an electric piano, brushes, 72 beats a minute with a lazy swing. */
function slowAfternoon() {
  const beat = 60 / 72, bar = beat * 4, T = bar * 10 + 1.5, b = buf(T), sw = (x) => { const w = Math.floor(x), f = x - w; return (w + (f === 0.5 ? 0.62 : f)) * beat; };
  const chords = [['D3', 'F#3', 'A3', 'B3', 'E4'], ['B2', 'F#3', 'A3', 'D4', 'E4'], ['E3', 'A3', 'B3', 'D4', 'F#4'], ['A2', 'A3', 'B3', 'D4', 'E4']], order = [0, 1, 2, 3, 0, 1, 2, 3, 0, 0];
  const tune = [[[0.5, 'A5'], [1, 'B5'], [2, 'A5'], [2.5, 'F#5'], [3.5, 'E5']], [[0, 'F#5'], [1.5, 'D5'], [2.5, 'E5'], [3, 'F#5']], [[0, 'E5'], [1, 'A5'], [1.5, 'B5'], [3, 'A5']], [[0, 'E5'], [2, 'D5'], [2.5, 'E5']], [[0.5, 'A5'], [1, 'B5'], [2, 'D6'], [2.5, 'B5'], [3.5, 'A5']], [[0, 'B5'], [1.5, 'A5'], [2.5, 'F#5'], [3, 'E5']], [[0, 'A5'], [1, 'F#5'], [1.5, 'E5'], [3, 'D5']], [[0, 'E5'], [1.5, 'D5'], [2, 'B4'], [3, 'A4']], [[0, 'D5'], [1, 'F#5'], [2, 'A5'], [3, 'D6']], [[0, 'D5']]];
  for (let m = 0; m < 10; m++) {
    const at = m * bar, c = chords[order[m]], last = m === 9;
    for (const [q, len, v] of last ? [[0, 4, 0.7]] : [[0, 2.2, 0.7], [2.5, 1.3, 0.45]]) c.slice(1).forEach((n, i) => mix(b, rhodes(n, len * beat, v), at + sw(q) + i * 0.011 + r.in(0, 0.006), 0.085 * v / 0.7));
    mix(b, bass(c[0], beat * 1.4), at, 0.2); if (!last) { mix(b, bass(c[0], beat * 0.5), at + sw(1.5), 0.12); mix(b, bass(['A2', 'F#3', 'B2', 'E3'][order[m]], beat), at + sw(2), 0.15); }
    for (const [q, n] of tune[m]) mix(b, kalimba(n, r, { dur: 1.1 }), at + sw(q) + r.in(-0.008, 0.012), 0.2 * r.pm(0.14));
    if (!last && m > 0) for (let q = 0; q < 4; q++) { mix(b, brush(beat * 0.55), at + q * beat, q % 2 ? 0.1 : 0.05); mix(b, tick(), at + sw(q + 0.5), 0.035); }
  }
  return b;
}
/** B: harbour radio. A twangy guitar with tremolo over a rolling 6/8, a small organ behind it. */
function harbourRadio() {
  const e = 60 / 54 / 3, bar = e * 6, T = bar * 15 + 2, b = buf(T), lead = buf(T), pad = buf(T);
  const ch = { D: ['D3', 'A3', 'D4', 'F#4', 'D4', 'A3'], B: ['B2', 'F#3', 'B3', 'D4', 'B3', 'F#3'], A: ['A2', 'E3', 'A3', 'B3', 'E4', 'A3'], E: ['E3', 'B3', 'D4', 'E4', 'D4', 'B3'] }, hold = { D: ['F#3', 'A3', 'D4'], B: ['F#3', 'B3', 'D4'], A: ['E3', 'A3', 'B3'], E: ['E3', 'A3', 'B3'] }, order = 'DDBBEADADDBBEADD'.split('');
  const line = [[], [], [[0, 'F#4', 4], [4, 'E4', 1], [5, 'D4', 1]], [[0, 'B4', 5], [5, 'A4', 1]], [[0, 'A4', 3], [3, 'F#4', 3]], [[0, 'E4', 6]], [[0, 'F#4', 4], [4, 'A4', 2]], [[0, 'E4', 6]], [[0, 'F#4', 3], [3, 'A4', 3]], [[0, 'D5', 5], [5, 'B4', 1]], [[0, 'B4', 3], [3, 'D5', 2], [5, 'B4', 1]], [[0, 'A4', 4], [4, 'F#4', 2]], [[0, 'E4', 3], [3, 'F#4', 1], [4, 'E4', 2]], [[0, 'B3', 3], [3, 'E4', 3]], [[0, 'D4', 6]]];
  for (let m = 0; m < 15; m++) {
    const at = m * bar, k = order[m], last = m === 14;
    ch[k].forEach((n, i) => { if (!last || i < 4) mix(b, string(hz(n), last ? 2.4 : e * 2.6, { bright: 0.42, ring: 1.7 }), at + i * e + r.in(-0.006, 0.006), (i % 3 ? 0.2 : 0.27) * r.pm(0.1)); });
    for (const n of hold[k]) { const f = hz(n), d = bar + 0.2, o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR, p = TAU * f * t + 0.18 * Math.sin(TAU * 5.6 * t); o[i] = Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p) + 0.14 * Math.sin(4 * p); } mix(pad, shape(o, [[0, 0], [0.25, 1], [d - 0.25, 1], [d, 0]]), at, m < 1 ? 0.008 : 0.02); }
    for (const [q, n, len] of line[m]) mix(lead, string(hz(n), len * e + 0.5, { bright: 0.8, ring: 3.2, pick: 0.09 }), at + q * e, 0.5);
    if (m > 0 && !last) { mix(b, rim(), at + 3 * e, 0.15); for (let q = 0; q < 6; q++) mix(b, q % 3 ? tick() : brush(e * 1.2, 3600), at + q * e, q % 3 ? 0.028 : 0.06); }
  }
  // tremolo and a spring behind the lead guitar; a finger that wobbles the string
  const v = new Float64Array(lead.length); for (let i = 0; i < v.length; i++) { const t = i / SR, j = i - 60 * (1 + Math.sin(TAU * 4.8 * t)), a = Math.floor(j); v[i] = j > 0 ? ((lead[a] || 0) * (1 - j + a) + (lead[a + 1] || 0) * (j - a)) * (0.72 + 0.28 * Math.sin(TAU * 5.4 * t)) : 0; }
  mix(b, room(v, { wet: 0.5, rt: 1.5, dark: 3000, size: 1.7 })); return mix(b, pad);
}
/** Out of a small radio on a shelf: no bass, no treble, a warm valve, a breath of static, the hall around it. */
function radio(b) {
  eq(eq(eq(b, 'hp', 210), 'peak', 1100, 0.7, 3), 'lp', 5200); toPeak(b); warm(b, 1.7, 0.1);
  const n = eq(pink(b.length / SR, r), 'bp', 2400, 0.4); mix(b, n, 0, 0.004);
  const o = room(b, { wet: 0.2, rt: 0.42, dark: 3200, size: 1.25 }); eq(o, 'hp', 60); ends(o, 0.02, 1.2); return o;
}
const dir = fileURLToPath(new URL('../../docs/sound-overhaul/audio/', import.meta.url));
const all = { 'radio-a': slowAfternoon, 'radio-b': harbourRadio }, only = process.argv[2];
if (!only) { const c = Object.keys(all).map((n) => spawn('node', [fileURLToPath(import.meta.url), n], { stdio: 'inherit' })); await Promise.all(c.map((x) => new Promise((ok) => x.on('close', ok)))); }      // side by side
else for (const [name, make] of [[only, all[only]]]) {
  const x = decimate(radio(make()), 32000), g = 10 ** ((-21 - loudness(x, 32000, { mean: true })) / 20); let p = 0; const f = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { f[i] = x[i] * g; p = Math.max(p, Math.abs(f[i])); }
  const z = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '32000', '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', `${dir}${name}.m4a`], { input: Buffer.from(f.buffer) });
  if (z.status) throw new Error(String(z.stderr)); console.log(`${name}: ${(x.length / 32000).toFixed(1)} s, peak ${p.toFixed(2)}`);
}
