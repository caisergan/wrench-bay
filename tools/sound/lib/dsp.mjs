// The building blocks every recipe uses. All synthesis runs at 96 kHz in Float64Array (mono), then gets decimated to the
// rate of the file, so saturation and hard edges do not alias. Everything random comes from a seeded generator: the same
// recipe gives the same samples every time.
export const SR = 96000;
const TAU = Math.PI * 2;
export const db = (x) => 10 ** (x / 20);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const len = (s) => Math.round(s * SR);
export const buf = (s) => new Float64Array(len(s));

// ---------------------------------------------------------------- random
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.in = (lo, hi) => lo + (hi - lo) * r();
  r.pm = (amt) => 1 + (r() * 2 - 1) * amt;          // 1 +- amt
  r.pick = (list) => list[Math.floor(r() * list.length)];
  r.gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7071; };
  return r;
}

// ---------------------------------------------------------------- pitch: D major pentatonic, A4 = 440
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const hz = (n) => { const m = /^([A-G]#?)(-?\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] - 9) / 12 + (+m[2] - 4)); };

// ---------------------------------------------------------------- mixing
/** Add src into dst at `at` seconds. wrap = dst is a loop: what runs over the end comes back in at the start. */
export function mix(dst, src, at = 0, gain = 1, wrap = false) {
  let i = Math.round(at * SR);
  const N = dst.length;
  if (wrap) { i = ((i % N) + N) % N; for (let k = 0; k < src.length; k++) { dst[i] += src[k] * gain; if (++i >= N) i = 0; } return dst; }
  for (let k = 0; k < src.length && i < N; k++, i++) if (i >= 0) dst[i] += src[k] * gain;
  return dst;
}
export const scale = (b, g) => { for (let i = 0; i < b.length; i++) b[i] *= g; return b; };
export function peak(b) { let p = 0; for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]); if (a > p) p = a; } return p; }
export const toPeak = (b, p = 1) => { const k = peak(b); return k > 0 ? scale(b, p / k) : b; };
export function rms(b) { let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / Math.max(1, b.length)); }

// ---------------------------------------------------------------- envelopes
/** Multiply by an envelope given as [[t, level], ...]; curve > 0 bends each segment towards an exponential. */
export function shape(b, pts, curve = 0) {
  let s = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    while (s < pts.length - 2 && t >= pts[s + 1][0]) s++;
    const [t0, v0] = pts[s], [t1, v1] = pts[Math.min(s + 1, pts.length - 1)];
    let k = t1 > t0 ? clamp((t - t0) / (t1 - t0), 0, 1) : 1;
    if (curve) k = v1 < v0 ? 1 - (1 - k) ** (1 + curve) : k ** (1 + curve * 0.5);
    b[i] *= v0 + (v1 - v0) * k;
  }
  return b;
}
/** Exponential decay with a soft attack: the envelope of a puff or a scrape. t60 = seconds to -60 dB. */
export function decay(b, attack, t60) {
  const a = Math.max(1, attack * SR), k = Math.log(0.001) / (t60 * SR);
  for (let i = 0; i < b.length; i++) b[i] *= (i < a ? 0.5 - 0.5 * Math.cos(Math.PI * i / a) : Math.exp(k * (i - a)));
  return b;
}
/** Fade both ends to exact zero (seconds). */
export function ends(b, fin = 0.0004, fout = 0.012) {
  const a = Math.min(b.length, Math.round(fin * SR)), z = Math.min(b.length, Math.round(fout * SR));
  for (let i = 0; i < a; i++) b[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / a);
  for (let i = 0; i < z; i++) b[b.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / z);
  return b;
}

// ---------------------------------------------------------------- noise
export function white(s, r) { const b = typeof s === 'number' ? buf(s) : s; for (let i = 0; i < b.length; i++) b[i] = r() * 2 - 1; return b; }
/** Pink-ish noise (-3 dB per octave). */
export function pink(s, r) {
  const b = buf(s); let a = 0, c = 0, d = 0;
  for (let i = 0; i < b.length; i++) { const w = r() * 2 - 1; a = 0.99886 * a + w * 0.0555; c = 0.969 * c + w * 0.1538; d = 0.55 * d + w * 0.533; b[i] = (a + c + d + w * 0.18) * 0.3; }
  return b;
}

// ---------------------------------------------------------------- filters (RBJ biquads, transposed direct form II)
function coef(type, f, q, g) {
  const w = TAU * clamp(f, 5, SR * 0.49) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (g / 40);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'peak') { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  else { // shelves
    const s = 2 * Math.sqrt(A) * al, hi = type === 'hs' ? 1 : -1, k = hi * c;
    b0 = A * (A + 1 + (A - 1) * k + s); b1 = -2 * hi * A * (A - 1 + (A + 1) * k); b2 = A * (A + 1 + (A - 1) * k - s);
    a0 = A + 1 - (A - 1) * k + s; a1 = 2 * hi * (A - 1 - (A + 1) * k); a2 = A + 1 - (A - 1) * k - s;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
/** In place. type: lp hp bp peak hs ls. `n` = how many times (steeper). */
export function eq(b, type, f, q = 0.707, g = 0, n = 1) {
  const [b0, b1, b2, a1, a2] = coef(type, f, q, g);
  for (let k = 0; k < n; k++) { let z1 = 0, z2 = 0; for (let i = 0; i < b.length; i++) { const x = b[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; b[i] = y; } }
  return b;
}
/** Band pass / low pass whose frequency moves: fn(t) -> Hz (state variable filter). */
export function sweep(b, fn, q = 1, type = 'bp') {
  let lo = 0, ba = 0, g = 0; const k = 1 / q;
  for (let i = 0; i < b.length; i++) {
    if ((i & 31) === 0) g = Math.tan(Math.PI * clamp(fn(i / SR), 10, SR * 0.45) / SR);
    const h = (b[i] - (k + g) * ba - lo) / (1 + g * (g + k)), bp = g * h + ba, l = g * bp + lo;
    ba = g * h + bp; lo = g * bp + l;
    b[i] = type === 'lp' ? l : type === 'hp' ? h : bp * k;
  }
  return b;
}
/** Soft saturation: warm and round, never past 1. */
export function warm(b, drive = 1.5, bias = 0) { const o = Math.tanh(bias), k = 1 / (Math.tanh(drive + bias) - o); for (let i = 0; i < b.length; i++) b[i] = (Math.tanh(b[i] * drive + bias) - o) * k; return b; }

/** Take the needle off a hit: what sticks out above the body is pressed back softly, so it can be louder without being spiky. */
export const press = (b, drive = 2) => { const p = peak(b) || 1; for (let i = 0; i < b.length; i++) b[i] /= p; return warm(b, drive); };

/** Run a filter chain over a loop: one lap to warm up, the next lap is kept, so the seam is not a seam. fn works in place or returns a new buffer. */
export function lap(b, fn, laps = 2) {
  const N = b.length, w = new Float64Array(N * laps);
  for (let k = 0; k < laps; k++) w.set(b, k * N);
  const o = fn(w) || w;
  b.set(o.subarray(N * (laps - 1), N * laps));
  return b;
}

// ---------------------------------------------------------------- struck objects
/**
 * Something solid is hit: a short push (contact seconds; soft things push longer, which kills the high modes by itself) into a
 * bank of resonances. modes = [[Hz, t60 seconds, level], ...]. grit = noise in the push (rough surfaces).
 */
export function strike(dur, modes, { contact = 0.0008, grit = 0, r = null, exc = null } = {}) {
  const N = len(dur), out = new Float64Array(N);
  let x = exc;
  if (!x) {
    const n = Math.max(2, Math.round(contact * SR)); x = new Float64Array(grit ? n * 3 : n); let s = 0;
    for (let i = 0; i < n; i++) { x[i] = Math.sin(Math.PI * (i + 0.5) / n) ** 2; s += x[i]; }
    for (let i = 0; i < x.length; i++) { x[i] /= s; if (grit) x[i] += (r() * 2 - 1) * grit * Math.exp(-3 * i / n) * 2 / Math.sqrt(n) / 6; }
  }
  for (const [f, t60, amp] of modes) {
    if (f > SR * 0.45) continue;
    const w = TAU * f / SR, rr = Math.exp(Math.log(0.001) / (t60 * SR)), a1 = 2 * rr * Math.cos(w), a2 = -rr * rr, g = amp * Math.sin(w);
    let y1 = 0, y2 = 0; const X = x.length;
    for (let i = 0; i < N; i++) { const y = a1 * y1 + a2 * y2 + (i < X ? g * x[i] : 0); y2 = y1; y1 = y; out[i] += y; if (i > X && (i & 1023) === 0 && Math.abs(y1) + Math.abs(y2) < 1e-9) break; }
  }
  return out;
}
/** Modes from ratios: f0 x ratio, t60 falling with frequency (t = t60 x ratio^-damp), level list. spread = mistuning per mode. */
export const modes = (f0, ratios, t60, levels, { damp = 0.8, r = null, spread = 0 } = {}) =>
  ratios.map((k, i) => [f0 * k * (r && spread ? r.pm(spread) : 1), t60 * k ** -damp, levels[i] ?? levels[levels.length - 1] * 0.7 ** (i - levels.length + 1)]);

// ---------------------------------------------------------------- liquids
/** One bubble: a sine that rises a little and dies (Minnaert). f Hz, larger = deeper and longer. */
export function bubble(f, { rise = 0.12, amp = 1, t60 = null } = {}) {
  const d = t60 ?? 0.9 * (400 / f) ** 0.7 * 0.12, b = buf(d), k = Math.log(0.001) / b.length; let p = 0;
  for (let i = 0; i < b.length; i++) { const u = i / b.length; p += TAU * f * (1 + rise * u * u * 3) / SR; b[i] = amp * Math.sin(p) * Math.exp(k * i) * Math.min(1, i / (0.0015 * SR)); }
  return b;
}

// ---------------------------------------------------------------- a small room (workshop, wooden walls)
/** Early reflections and a short dark tail (4 cross-fed delays). Returns dry + wet; the tail needs `tail` seconds of space. */
export function room(b, { wet = 0.16, rt = 0.28, dark = 3800, size = 1, tail = 0, seed = 7 } = {}) {
  const N = b.length + len(tail), out = new Float64Array(N); out.set(b);
  const r = rng(seed), e = new Float64Array(N);
  for (let k = 0; k < 9; k++) { const d = Math.round((0.0035 + 0.0215 * ((k + r() * 0.6) / 9) ** 1.3) * size * SR), g = 0.62 * 0.86 ** k * (r() < 0.5 ? -1 : 1); for (let i = 0; i < b.length && i + d < N; i++) e[i + d] += b[i] * g; }
  const L = [1423, 1831, 2269, 2903].map((x) => Math.round(x * size * SR / 48000)), D = L.map((n) => new Float64Array(n)), at = [0, 0, 0, 0], lp = [0, 0, 0, 0];
  const fb = L.map((n) => 10 ** (-3 * n / SR / rt)), a = Math.exp(-TAU * dark / SR), w = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const v = [D[0][at[0]], D[1][at[1]], D[2][at[2]], D[3][at[3]]], s = (v[0] + v[1] + v[2] + v[3]) / 2;
    w[i] = e[i] * 0.9 + (v[0] - v[1] + v[2] - v[3]) * 0.5;
    for (let j = 0; j < 4; j++) { const x = (v[j] - s) * fb[j] + e[i] * 0.5; lp[j] = x + (lp[j] - x) * a; D[j][at[j]] = lp[j]; if (++at[j] >= L[j]) at[j] = 0; }
  }
  eq(w, 'hp', 220); eq(w, 'lp', dark * 1.6);
  for (let i = 0; i < N; i++) out[i] += w[i] * wet;
  return out;
}

// ---------------------------------------------------------------- down to the rate of the file
const firs = {};
function fir(M) {      // windowed sinc, cut at 0.46 of the new rate
  if (firs[M]) return firs[M];
  const half = 24 * M, h = new Float64Array(half * 2 + 1), fc = 0.46 / M; let s = 0;
  for (let i = -half; i <= half; i++) { const x = i === 0 ? 2 * fc : Math.sin(TAU * fc * i) / (Math.PI * i); h[i + half] = x * (0.42 + 0.5 * Math.cos(Math.PI * i / half) + 0.08 * Math.cos(TAU * i / half)); s += h[i + half]; }
  for (let i = 0; i < h.length; i++) h[i] /= s;
  return (firs[M] = h);
}
export function decimate(b, rate, loop = false) {
  const M = SR / rate; if (M !== Math.round(M)) throw new Error('rate must divide ' + SR);
  if (M === 1) return Float64Array.from(b);
  const h = fir(M), H = (h.length - 1) / 2, N = b.length, n = loop ? N / M : Math.ceil(N / M), o = new Float64Array(n);
  if (n !== Math.round(n)) throw new Error('loop length must divide');
  for (let i = 0; i < n; i++) { let s = 0; const c = i * M; for (let k = 0; k < h.length; k++) { let j = c + k - H; if (loop) j = ((j % N) + N) % N; else if (j < 0 || j >= N) continue; s += h[k] * b[j]; } o[i] = s; }
  return o;
}
