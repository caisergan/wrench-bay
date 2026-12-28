// Pictures of the baked sounds: one sheet per call, each file as a waveform over a spectrogram (60 Hz to 14 kHz, log scale).
//   node tools/sound/look.mjs <out.png> click cash work_*        [--sec 1.2]  (--sec cuts long ones)
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { readAudio } from './lib/file.mjs';
import { FONT } from './lib/font.mjs';

const args = process.argv.slice(2), si = args.indexOf('--sec'), cut = si >= 0 ? +args.splice(si, 2)[1] : 1e9, out = args.shift();
const dir = new URL('../../src/audio/files/', import.meta.url).pathname, bank = JSON.parse(readFileSync(new URL('../../src/audio/bank.json', import.meta.url), 'utf8'));
const files = args.flatMap((a) => (a.includes('/') ? [a] : readdirSync(dir).map((f) => f.replace('.flac', '')).filter((id) => id === a || (a.endsWith('*') && id.startsWith(a.slice(0, -1))))));
const W = 620, H = 150, WAVE = 34, cols = Math.min(2, files.length), rows = Math.ceil(files.length / cols), IW = cols * (W + 8), IH = rows * (H + WAVE + 14), px = Buffer.alloc(IW * IH * 3, 16);
const put = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= IW || y >= IH) return; const i = (y * IW + x) * 3; px[i] = r; px[i + 1] = g; px[i + 2] = b; };
const text = (s, x, y) => { for (const c of s.toUpperCase()) { const g = FONT[c] || FONT[' ']; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (g[r] >> (2 - k) & 1) for (let q = 0; q < 4; q++) put(x + k * 2 + (q & 1), y + r * 2 + (q >> 1), 240, 230, 200); x += 8; } };
const n = 2048, win = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
function fft(re, im) { for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, xr = re[q] * c - im[q] * s, xi = re[q] * s + im[q] * c; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; } } }
const heat = (v) => { const k = Math.max(0, Math.min(1, v)); return [255 * Math.min(1, k * 1.7), 255 * Math.max(0, Math.min(1, k * 1.6 - 0.45)), 255 * (k < 0.4 ? k * 1.3 : Math.max(0, 0.52 - (k - 0.4)) + Math.max(0, k - 0.8) * 3)]; };
files.forEach((f, idx) => {
  const a = readAudio(f.includes('/') ? f : `${dir}${f}.flac`), sr = a.rate, N = Math.min(a.x.length, Math.round(cut * sr)), X = (idx % cols) * (W + 8), Y = Math.floor(idx / cols) * (H + WAVE + 14);
  text(`${f.split('/').pop()}  ${(N / sr).toFixed(2)}S  ${bank[f]?.v.length || 1}X`, X + 2, Y + 1);
  for (let x = 0; x < W; x++) {
    const c = Math.floor(x / W * N), z = Math.max(c + 1, Math.floor((x + 1) / W * N)); let lo = 0, hi = 0; for (let i = c; i < z; i++) { lo = Math.min(lo, a.x[i]); hi = Math.max(hi, a.x[i]); }
    for (let y = Math.round((1 - hi) * WAVE / 2); y <= Math.round((1 - lo) * WAVE / 2); y++) put(X + x, Y + 13 + y, 120, 200, 190);
    const re = new Float64Array(n), im = new Float64Array(n), m = Math.min(n, Math.max(512, Math.round(sr * 0.016) * 2)); for (let i = 0; i < m; i++) { const j = c - m / 2 + i; re[i] = (j >= 0 && j < a.x.length ? a.x[j] : 0) * win[Math.floor(i * n / m)]; } fft(re, im);
    for (let y = 0; y < H; y++) { const fr = 60 * (14000 / 60) ** (1 - y / H), k = Math.min(n / 2 - 1, fr * n / sr), i = Math.floor(k), p = Math.hypot(re[i], im[i]) / m * 4, d = 20 * Math.log10(p + 1e-9), [r, g, b] = heat((d + 78) / 70); put(X + x, Y + 13 + WAVE + y, r, g, b); }
  }
  for (const fr of [250, 1000, 4000]) { const y = Math.round((1 - Math.log(fr / 60) / Math.log(14000 / 60)) * H); for (let x = 0; x < W; x += 6) put(X + x, Y + 13 + WAVE + y, 90, 110, 120); text(fr >= 1000 ? fr / 1000 + 'K' : '' + fr, X + 2, Y + 13 + WAVE + y + 2); }
});
const p = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${IW}x${IH}`, '-i', 'pipe:0', '-frames:v', '1', out], { input: px, maxBuffer: 1 << 28 });
if (p.status) { console.error(String(p.stderr)); process.exit(1); }
console.log(`${files.length} sounds -> ${out} (${IW}x${IH})`);
