// Writing and reading the baked files. FLAC, 16 bit, mono: the only packed format that decodeAudioData reads in Safari / WKWebView
// and in Chromium alike AND that has no encoder delay, so a sound starts on its first sample and a loop closes on the exact
// sample (AAC, MP3 and Opus all add silence at the front that each browser trims in its own way). To make it as small as the
// lossy ones, the lowest bits are dropped block by block, always about 42 dB under (50 for pure notes, less for noise, which hides it) what is playing in that block; FLAC stores
// such blocks with fewer bits.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const BLOCK = 1024, KEEP = 42, QUIET = 30;
/** -1..1 -> 16 bit integers with the inaudible bits set to zero. */
export function quantise(x, keep = KEEP) {
  const o = new Int16Array(x.length), pow = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / Math.max(1, b - a); };
  for (let a = 0; a < x.length; a += BLOCK) {
    const z = Math.min(x.length, a + BLOCK), q = BLOCK / 8; let low = Infinity;
    for (let s = a; s < z; s += q) { const p = pow(s, Math.min(z, s + q)); if (p > 1e-9 && p < low) low = p; }
    const noise = Math.min(pow(a, z) * 10 ** (-keep / 10), (low === Infinity ? 0 : low) * 10 ** (-QUIET / 10));
    let step = 1; while (step < 256 && (step * 2 / 32768) ** 2 / 12 < noise) step *= 2;
    for (let i = a; i < z; i++) o[i] = Math.max(-32768, Math.min(32768 - step, Math.round(x[i] * 32767 / step) * step));
  }
  return o;
}
function run(args, input) {
  const p = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', ...args].filter((a) => a !== '-nostdin' || !input), { input, maxBuffer: 1 << 28 });
  if (p.status !== 0) throw new Error('ffmpeg: ' + p.stderr);
  return p.stdout;
}
export function writeFlac(path, ints, rate) {
  run(['-y', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'flac', '-compression_level', '12', '-frame_size', String(BLOCK), path],
    Buffer.from(ints.buffer, ints.byteOffset, ints.byteLength));
}
/** A baked FLAC file -> { rate, ch, x }. Rate and channels come from its own header, so reading costs one process, not two. */
export function readAudio(path) {
  const file = readFileSync(path); if (file.toString('latin1', 0, 4) !== 'fLaC') throw new Error('not a FLAC file: ' + path);
  const rate = file.readUIntBE(18, 3) >> 4, ch = ((file[20] >> 1) & 7) + 1, raw = run(['-f', 'flac', '-i', 'pipe:0', '-f', 'f32le', '-c:a', 'pcm_f32le', 'pipe:1'], file);
  const f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), x = new Float64Array(f.length / ch); for (let i = 0; i < x.length; i++) x[i] = f[i * ch];
  return { rate, ch, x };
}

// Many files in one ffmpeg: starting it costs 0.1 s, the work itself next to nothing. But every file is a few threads, so not more than MOST in one go.
const MOST = 48, parts = (list) => Array.from({ length: Math.ceil(list.length / MOST) }, (_, i) => list.slice(i * MOST, (i + 1) * MOST));
function inTemp(fn) { const dir = mkdtempSync(tmpdir() + '/wb-flac-'); try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); } }
/** list = [{ path, ints, rate }, ...]: the same bytes as writeFlac() one by one. */
export function writeFlacs(list) {
  if (!list.length) return; if (list.length > MOST) return parts(list).forEach(writeFlacs);
  inTemp((dir) => {
    list.forEach(({ ints }, i) => writeFileSync(`${dir}/${i}`, Buffer.from(ints.buffer, ints.byteOffset, ints.byteLength)));
    run(['-y', ...list.flatMap(({ rate }, i) => ['-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', `${dir}/${i}`]),
      ...list.flatMap(({ path }, i) => ['-map', `${i}:a`, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'flac', '-compression_level', '12', '-frame_size', String(BLOCK), path])]);
  });
}
/** paths -> [{ rate, ch, x }, ...], the same as readAudio() one by one. */
export function readAudios(paths) {
  if (!paths.length) return []; if (paths.length > MOST) return parts(paths).flatMap(readAudios);
  return inTemp((dir) => {
    run(['-y', ...paths.flatMap((p) => ['-f', 'flac', '-i', p]), ...paths.flatMap((p, i) => ['-map', `${i}:a`, '-f', 'f32le', '-c:a', 'pcm_f32le', `${dir}/${i}`])]);
    return paths.map((p, i) => {
      const head = readFileSync(p).subarray(0, 24), raw = readFileSync(`${dir}/${i}`); if (head.toString('latin1', 0, 4) !== 'fLaC') throw new Error('not a FLAC file: ' + p);
      const rate = head.readUIntBE(18, 3) >> 4, ch = ((head[20] >> 1) & 7) + 1, f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), x = new Float64Array(f.length / ch); for (let k = 0; k < x.length; k++) x[k] = f[k * ch];
      return { rate, ch, x };
    });
  });
}
