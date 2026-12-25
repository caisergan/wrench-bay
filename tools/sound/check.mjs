// Measures every baked sound. "Clean" means measured, not that it sounds good: nobody here can hear.
//   node tools/sound/check.mjs             all files, plus: baking again gives the same bytes
//   node tools/sound/check.mjs --table     one line of numbers per sound
//   node tools/sound/check.mjs --selftest  breaks good files in 12 ways; every one must be caught
import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readAudio, readAudios, writeFlac, quantise } from './lib/file.mjs';
import { loudness, highpass, CLASSES } from './lib/loud.mjs';
import { hz } from './lib/dsp.mjs';
import { recipes } from './bake.mjs';

const LIMIT = { bytes: 4.9e6, decoded: 27e6 };                                   // the whole game (DESIGN.md)
const QUICK = new Set(['key', 'often', 'action', 'step', 'alert', 'reward', 'big']);
const dir = fileURLToPath(new URL('../../src/audio', import.meta.url));
const dB = (x) => 20 * Math.log10(x + 1e-12);
const energy = (x) => { let s = 0; for (const v of x) s += v * v; return s; };
const top = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };

/** Strong spectral peaks: [[Hz, dB under the strongest], ...]. Zero padded and interpolated: good to about a cent on a steady note. */
export function peaks(x, sr, { from = 180, to = 5000, floor = -14 } = {}) {
  let n = 1; while (n < x.length * 2) n *= 2; n = Math.max(n, 32768);
  const re = new Float64Array(n), im = new Float64Array(n), N = x.length; for (let i = 0; i < N; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / N));
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) { const h = l / 2, cs = new Float64Array(h), sn = new Float64Array(h); for (let k = 0; k < h; k++) { cs[k] = Math.cos(-2 * Math.PI * k / l); sn[k] = Math.sin(-2 * Math.PI * k / l); } for (let i = 0; i < n; i += l) for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cs[k] - im[q] * sn[k], xi = re[q] * sn[k] + im[q] * cs[k]; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; } }
  const m = (k) => dB(Math.hypot(re[k], im[k])), a = Math.floor(from * n / sr), z = Math.min(n / 2 - 2, Math.ceil(to * n / sr)), list = []; let best = -999;
  for (let k = a; k < z; k++) best = Math.max(best, m(k));
  const wide = Math.max(2, Math.round(n / N * 2));
  for (let k = a + wide; k < z; k++) { const c = m(k); if (c < best + floor) continue; let is = true; for (let j = 1; j <= wide && is; j++) if (m(k - j) > c || m(k + j) >= c) is = false; if (!is) continue; const l = m(k - 1), r = m(k + 1), d = (l - r) / (2 * (l - 2 * c + r)) || 0; list.push([(k + d) * sr / n, c - best]); }
  return list.sort((p, q) => q[1] - p[1]);
}
const PENTA = ['D', 'E', 'F#', 'A', 'B'].flatMap((n) => [2, 3, 4, 5, 6, 7, 8].map((o) => hz(n + o)));
export const cents = (f) => { let best = 1e9; for (const p of PENTA) { const c = 1200 * Math.log2(f / p); if (Math.abs(c) < Math.abs(best)) best = c; } return best; };

/** Every rule on one sound. e = its bank entry, a = { rate, x }, opt = { tuned, cls }. Returns { bad: [...], row }. */
export function examine(id, e, a, spec = {}) {
  const bad = [], cls = CLASSES[e.cls], say = (t) => bad.push(t), v = e.v.map(([s, n]) => a.x.subarray(s, s + n));
  if (a.rate !== e.rate) say(`rate ${a.rate}, bank says ${e.rate}`);
  if (a.ch !== undefined && a.ch !== 1) say('not mono');
  const last = e.v[e.v.length - 1]; if (last[0] + last[1] > a.x.length) { say(`file too short: ${a.x.length} samples, bank wants ${last[0] + last[1]}`); return { bad, row: null }; }
  const louds = [], share = [], att = []; let pk = 0;
  v.forEach((x, i) => {
    const w = e.v.length > 1 ? ` (variation ${i + 1})` : '', p = top(x); pk = Math.max(pk, p * e.gain);
    if (p < 0.02) { say('silent' + w); return; }
    if (x.some((s) => Math.abs(s) >= 0.9999)) say('clipped' + w);
    let m = 0; for (const s of x) m += s; m /= x.length; if (Math.abs(m) > 0.004) say(`DC ${m.toFixed(4)}${w}`);
    if (e.loop) {
      // the seam against the rest: how sharply the wave bends there, and how loud the last and the first 20 ms are
      const at = (k) => x[((k % x.length) + x.length) % x.length], bend = (k) => Math.abs(at(k - 1) - 2 * at(k) + at(k + 1)), all = []; for (let k = 2; k < x.length - 2; k++) all.push(bend(k)); all.sort((p, q) => p - q);
      const lim = Math.max(all[Math.floor(all.length * 0.998)], 0.004), seam = Math.max(bend(-1), bend(0)); if (seam > lim * 1.6) say(`loop seam: a jump of ${seam.toFixed(3)}, the loop itself bends ${lim.toFixed(3)}`);
      const [s] = e.v[i], pad = Math.min(s, a.x.length - s - x.length); let d = 0; for (let k = 1; k <= pad; k++) d = Math.max(d, Math.abs(a.x[s - k] - at(-k)), Math.abs(a.x[s + x.length + k - 1] - at(k - 1))); if (pad < 16 || d > 0.05) say('no lead-in / lead-out around the loop');
    } else {
      if (Math.abs(x[0]) > 0.02 * p || Math.abs(x[1] - x[0]) > 0.12 * p) say('click at the start' + w);
      if (Math.abs(x[x.length - 1]) > 0.01 * p || top(x.subarray(-Math.round(0.002 * a.rate))) > 0.03 * p) say('cut off at the end' + w);
      const need = ['reward', 'big'].includes(e.cls) || spec.long ? 0.1 : 0.3; let k = 0; while (Math.abs(x[k]) < need * p) k++; att.push(k / a.rate * 1000); if (QUICK.has(e.cls) && k / a.rate > 0.025) say(`late: ${need * 100} % of its peak after ${(k / a.rate * 1000).toFixed(0)} ms${w}`);
    }
    const body = Float64Array.from(x), dbl = e.loop ? (() => { const o = new Float64Array(x.length * 2); o.set(x); o.set(x, x.length); return o; })() : body;
    louds.push(loudness(dbl, a.rate) + dB(e.gain));
    share.push(energy(highpass(highpass(body, a.rate), a.rate)) / energy(body));
  });
  const want = cls.loud + (spec.trim || 0), quiet = Math.min(...louds), loud = Math.max(...louds), s = Math.min(...share);
  if (loud > want + 1) say(`too loud: ${loud.toFixed(1)} dB, its class wants ${want}`);
  if (quiet < want - 1 && pk < cls.peak * 0.97) say(`too quiet: ${quiet.toFixed(1)} dB, its class wants ${want}`);
  if (quiet < want - 7) say(`too quiet even at its highest peak: ${quiet.toFixed(1)} dB, wanted ${want}`);
  if (pk > cls.peak * 1.03) say(`peak ${pk.toFixed(2)} above ${cls.peak}`);
  if (e.cls !== 'room' && s < 0.22) say(`only ${(s * 100).toFixed(0)} % of it is above 250 Hz: a phone plays the rest as nothing`);
  let off = null;
  if (e.notes) e.notes.forEach((n, i) => { const f = hz(n), skip = Math.round(0.02 * a.rate), p = peaks(v[i].subarray(skip, skip + Math.round(0.4 * a.rate)), a.rate, { from: f * 0.8, to: f * 1.25, floor: -8 })[0], c = p ? 1200 * Math.log2(p[0] / f) : 999; off = Math.max(off || 0, Math.abs(c)); if (Math.abs(c) > 10) say(`${n} is ${c.toFixed(0)} cents off`); if (Math.abs(cents(f)) > 1) say(n + ' is not in the scale'); });
  else if (Array.isArray(spec.tuned)) v.forEach((x, i) => { for (const n of spec.tuned) { const f = hz(n), [t, d] = spec.beeps[i].reduce((p, q) => (q[1] > p[1] ? q : p)), one = x.subarray(Math.round((t + 0.02) * a.rate), Math.round((t + d) * a.rate)), p = peaks(one, a.rate, { from: f * 0.94, to: f * 1.06, floor: -3 })[0], c = p ? 1200 * Math.log2(p[0] / f) : 999; off = Math.max(off || 0, Math.abs(c)); if (Math.abs(c) > 10) say(`${n} is ${c.toFixed(0)} cents off (variation ${i + 1})`); } });
  else if (spec.tuned) v.forEach((x, i) => { for (const [f, d] of peaks(x, a.rate)) { const c = cents(f); if (d > -9) off = Math.max(off || 0, Math.abs(c)); if (Math.abs(c) > 10 && d > -9) say(`a strong ${f.toFixed(0)} Hz (${d.toFixed(0)} dB) is ${c.toFixed(0)} cents outside the scale (variation ${i + 1})`); } });
  let alike = null;
  if (!e.notes && !e.loop && v.length > 1) for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) {
    // best match of the two waves, shifted up to 3 ms
    const n = Math.min(v[i].length, v[j].length, Math.round(0.5 * a.rate)), ei = Math.sqrt(energy(v[i].subarray(0, n)) * energy(v[j].subarray(0, n))); let best = 0;
    for (let q = -Math.round(0.003 * a.rate); q <= 0.003 * a.rate; q++) { let c = 0; for (let k = Math.max(0, -q); k < n && k + q < n; k += 1) c += v[i][k] * v[j][k + q]; best = Math.max(best, Math.abs(c) / ei); }
    alike = Math.max(alike || 0, best); if (best > 0.985) say(`variations ${j + 1} and ${i + 1} are the same sound (${best.toFixed(3)})`);
  }
  if (!e.loop && !e.notes && ['often', 'step'].includes(e.cls) && v.length < 5) say(`only ${v.length} variations of something heard all the time`);
  return { bad, row: { id, cls: e.cls, n: v.length, sec: v.reduce((t, x) => t + x.length, 0) / a.rate, loud, want, peak: pk, share: s, att: att.length ? Math.max(...att) : null, off, alike } };
}

function selftest(bank, all) {
  const tmp = mkdtempSync(tmpdir() + '/wb-sound-'), res = [];
  const breakIt = (name, id, fn, word) => {
    const a = readAudio(`${dir}/files/${id}.flac`), e = structuredClone(bank[id]); fn(a.x, e, a.rate);
    writeFlac(`${tmp}/x.flac`, quantise(a.x.map((v) => Math.max(-1, Math.min(1, v))), 90), a.rate);
    const { bad } = examine(id, e, readAudio(`${tmp}/x.flac`), all[id]), hit = bad.some((b) => word.test(b)); res.push(hit); console.log(`${hit ? 'caught' : 'MISSED'}  ${name.padEnd(34)} ${bad.find((b) => word.test(b)) || bad[0] || '(nothing found)'}`);
  };
  const part = (x, e, i) => x.subarray(e.v[i][0], e.v[i][0] + e.v[i][1]);
  breakIt('DC offset', 'seat', (x) => { for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.9 + 0.02; }, /DC/);
  breakIt('click at the start', 'click', (x, e) => { part(x, e, 0)[0] = 0.5; }, /start/);
  breakIt('cut off at the end', 'unlock', (x, e) => { e.v[0][1] = Math.round(e.v[0][1] * 0.4); }, /end/);
  breakIt('loop with a jump', 'engine_sedan_low', (x, e) => { e.v[0][1] -= 97; }, /seam|lead-in/);
  breakIt('loop that closes on a thump', 'work_oil', (x, e) => { const p = part(x, e, 0); for (let i = 0; i < 300; i++) p[i] += 0.5 * Math.exp(-i / 60); }, /seam/);
  breakIt('note 25 cents sharp', 'glock', (x, e) => { const p = part(x, e, 1), c = p.slice(), k = 2 ** (25 / 1200); for (let i = 0; i < p.length; i++) { const j = i * k, n = Math.floor(j); p[i] = (c[n] || 0) * (1 - j + n) + (c[n + 1] || 0) * (j - n); } }, /cents off/);
  breakIt('horn outside the scale', 'honk_sedan', (x, e) => { const p = part(x, e, 0), c = p.slice(), k = 2 ** (50 / 1200); for (let i = 0; i < p.length; i++) { const j = i * k, n = Math.floor(j); p[i] = (c[n] || 0) * (1 - j + n) + (c[n + 1] || 0) * (j - n); } }, /cents off/);
  breakIt('two variations the same', 'pay', (x, e) => { part(x, e, 3).set(part(x, e, 2).map((v) => v * 0.8)); }, /same sound/);
  breakIt('10 dB too quiet', 'riffle', (x) => { for (let i = 0; i < x.length; i++) x[i] *= 0.3; }, /too quiet/);
  breakIt('clipped', 'done', (x) => { for (let i = 0; i < x.length; i++) x[i] *= 3; }, /clipped/);
  breakIt('only bass', 'onlift', (x, e, sr) => { for (let i = 0; i < e.v.length; i++) { const p = part(x, e, i); for (let k = 0; k < p.length; k++) p[k] = 0.9 * Math.sin(2 * Math.PI * 70 * k / sr) * Math.sin(Math.PI * k / p.length); } }, /above 250 Hz/);
  breakIt('starts late', 'tap_tire', (x, e, sr) => { const p = part(x, e, 0), c = p.slice(), d = Math.round(0.05 * sr); p.fill(0); p.set(c.subarray(0, p.length - d), d); }, /late/);
  rmSync(tmp, { recursive: true }); const ok = res.every(Boolean); console.log(`self-test: ${res.filter(Boolean).length} of ${res.length} caught`); return ok;
}

if (!isMainThread) {
  const bank = JSON.parse(readFileSync(dir + '/bank.json', 'utf8')), all = await recipes(), audio = readAudios(workerData.ids.map((id) => `${dir}/files/${id}.flac`));
  for (const [i, id] of workerData.ids.entries()) { const a = audio[i]; parentPort.postMessage({ id, samples: a.x.length, ...examine(id, bank[id], a, all[id]) }); }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t0 = performance.now(), bank = JSON.parse(readFileSync(dir + '/bank.json', 'utf8')), all = await recipes(), has = (f) => process.argv.includes(f); let fail = 0;
  if (has('--selftest')) process.exit(selftest(bank, all) ? 0 : 1);
  const ids = Object.keys(bank), files = readdirSync(dir + '/files').map((f) => f.replace('.flac', '')); let bytes = 0, mem = 0;
  for (const id of Object.keys(all)) if (!bank[id]) { fail++; console.log(`${id}: a recipe without a baked file`); }
  for (const f of files) if (!bank[f]) { fail++; console.log(`${f}: a file the bank does not know`); }
  // the second bake runs first and alone, then the files are measured, on as many threads (WORKERS, else 4)
  const tmp = mkdtempSync(tmpdir() + '/wb-sound-'); mkdirSync(tmp + '/files');
  await new Promise((ok) => spawn('node', [fileURLToPath(new URL('./bake.mjs', import.meta.url)), '--out', tmp]).on('close', ok));
  const res = {}, W = +process.env.WORKERS || 4; await Promise.all([...Array(W)].map((_, w) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { ids: ids.filter((x, i) => i % W === w) } }).on('message', (m) => { res[m.id] = m; }).on('error', no).on('exit', ok))));
  for (const id of ids) {
    const m = res[id]; if (!m) { fail++; console.log(id + ': not measured'); continue; }
    const { bad, row } = m; bytes += statSync(`${dir}/files/${id}.flac`).size; mem += m.samples * 4;
    if (bad.length) { fail++; console.log(`${id}: ${bad.slice(0, 3).join('; ')}`); }
    if (has('--table') && row) console.log(`  ${id.padEnd(20)} ${row.cls.padEnd(7)} ${row.n}x ${row.sec.toFixed(2)}s  ${row.loud.toFixed(1)} dB (${row.want})  peak ${row.peak.toFixed(2)}  ${(row.share * 100).toFixed(0)}% >250Hz  ${row.att === null ? '' : `attack ${row.att.toFixed(1)} ms`}  ${row.off === null ? '' : `${row.off.toFixed(1)} ct`}  ${row.alike === null ? '' : `alike ${row.alike.toFixed(2)}`}`);
  }
  let diff = readFileSync(tmp + '/bank.json').equals(readFileSync(dir + '/bank.json')) ? 0 : 1; for (const id of ids) try { if (!readFileSync(`${tmp}/files/${id}.flac`).equals(readFileSync(`${dir}/files/${id}.flac`))) diff++; } catch { diff++; } rmSync(tmp, { recursive: true });
  if (diff) { fail++; console.log(`baking again gives ${diff} different files: bake and commit`); }
  if (bytes > LIMIT.bytes || mem > LIMIT.decoded) { fail++; console.log('over the budget'); }
  console.log(`${ids.length} sounds, ${fail} with problems. ${(bytes / 1e6).toFixed(2)} MB of ${LIMIT.bytes / 1e6}, ${(mem / 1e6).toFixed(1)} MB decoded of ${LIMIT.decoded / 1e6}. ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(fail ? 1 : 0);
}
