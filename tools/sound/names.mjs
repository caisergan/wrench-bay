// Measures every NAME the game plays, layers and all (src/audio/sounds.js), where check.mjs measures single files:
//   loudness and peak of the whole, that every part is baked, that no name the game calls is missing, and that the clues of a mystery
//   fault can be told apart on a phone speaker.   node tools/sound/names.mjs [--table] [--selftest]
import { readFileSync, readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MADE, MIN_GAP, kindOf } from '../../src/audio/sounds.js';
import { readAudios } from './lib/file.mjs';
import { loudness, highpass } from './lib/loud.mjs';
import { hz } from './lib/dsp.mjs';

// --selftest: breaks the table in five ways, each in its own run; every one must be found
const BREAK = { 'a name is missing': [() => delete MADE.siren, /calls "siren"/], 'a part is not baked': [() => { MADE.tarp = () => ({ parts: [{ id: 'nothing' }] }); }, /nothing is not baked/], 'tick sounds like knock': [() => { MADE['fault-tick'] = MADE['fault-knock']; }, /octaves apart/], 'far too loud': [() => { MADE.gate = () => ({ parts: [{ id: 'gate', db: 9 }] }); }, /louder than/], 'a note far from any baked one': [() => { MADE.honour = () => ({ parts: [{ id: 'bell', note: 14 }] }); }, /away from the nearest/] };
if (process.argv.includes('--selftest')) {
  const res = await Promise.all(Object.keys(BREAK).map((k) => new Promise((done) => { let out = ''; const p = spawn('node', [fileURLToPath(import.meta.url)], { env: { ...process.env, WB_BREAK: k } }); p.stdout.on('data', (d) => { out += d; }); p.on('close', () => { const ok = BREAK[k][1].test(out); console.log(`${ok ? 'caught' : 'MISSED'}  ${k}`); done(ok); }); })));
  console.log(`self-test: ${res.filter(Boolean).length} of ${res.length} caught`); process.exit(res.every(Boolean) ? 0 : 1);
}
if (process.env.WB_BREAK) BREAK[process.env.WB_BREAK][0]();

const root = fileURLToPath(new URL('../../', import.meta.url)), bank = JSON.parse(readFileSync(root + 'src/audio/bank.json', 'utf8')), ids = Object.keys(bank), RATE = 48000, dB = (x) => 10 ** (x / 20);
const files = Object.fromEntries(readAudios(ids.map((id) => `${root}src/audio/files/${id}.flac`)).map((a, i) => [ids[i], a])), bad = [];
const SCALE = [0, 2, 4, 7, 9], stepHz = (s) => 587.33 * 2 ** ((12 * Math.floor(s / 5) + SCALE[((s % 5) + 5) % 5]) / 12);
/** One play of a name as the player does it, without the random part. take = which variation. */
function render(name, x = {}, take = 0) {
  const def = MADE[name]({ run: 0, ...x }); if (!def) return null; const out = new Float64Array(RATE * 5); let end = 0;
  for (const p of def.parts) {
    const e = bank[p.id]; if (!e) { bad.push(`${name}: ${p.id} is not baked`); continue; }
    let v = Array.isArray(p.v) ? p.v[0] + take % p.v[1] : p.v ?? take % e.v.length, rate = p.rate || 1;
    if (p.note !== undefined) { const f = stepHz(p.note); v = e.notes.map((n, i) => [Math.abs(Math.log2(hz(n) / f)), i]).sort((a, b) => a[0] - b[0])[0][1]; rate = f / hz(e.notes[v]); if (rate > 1.6 || rate < 0.62) bad.push(`${name}: step ${p.note} is ${rate.toFixed(2)} x away from the nearest baked note of ${p.id}`); }
    if (!e.v[v]) { bad.push(`${name}: ${p.id} has no variation ${v}`); continue; }
    const [s, n] = e.v[v], a = files[p.id].x, step = e.rate / RATE * rate, at = Math.round((p.at || 0) * RATE), len = Math.floor(n / step) - 1, g = e.gain * dB(p.db || 0);
    for (let i = 0; i < len && at + i < out.length; i++) { const q = i * step, k = Math.floor(q); out[at + i] += (a[s + k] * (1 - q + k) + a[s + k + 1] * (q - k)) * g; } end = Math.max(end, at + len);
  }
  return out.subarray(0, Math.min(end, out.length));
}
const has = (f) => process.argv.includes(f), BIG = new Set(['unlock', 'wrench-all', 'fame', 'perfect', 'special-won', 'classic-done', 'honour', 'homecoming', 'done', 'upgrade', 'classic-sold', 'classic-bang', 'call', 'drive-perfect', 'star-done', 'club-goodbye', 'terrace-clap', 'pit-done', 'pit-record', 'trial-medal', 'trial-record', 'catch-gold']), SHOW = { voice: { mood: 'yay', who: 1 }, step: { ground: 'concrete' }, done: { streak: 5 }, 'perfect-turn': { row: 8 }, 'gate-pass': { gate: 6, of: 7 }, 'step-done': { step: 3 }, 'star-fill': { n: 3 }, 'plate-take': { row: 4 }, 'plate-down': { row: 4 }, 'pump-perfect': { row: 8 }, 'pump-glug': { fill: 0.6 }, 'pit-done': { band: 3 }, 'trial-medal': { band: 3 } };
const rows = []; let mute = [];
for (const name in MADE) {
  const x = render(name, SHOW[name]); if (!x) { mute.push(name); continue; }
  const loud = loudness(x, RATE); let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v)); rows.push([name, loud, peak, x.length / RATE]);
  if (loud > (BIG.has(name) ? -12.5 : -15)) bad.push(`${name} is ${loud.toFixed(1)} dB, louder than its kind may be`); if (peak > 0.95) bad.push(`${name} peaks at ${peak.toFixed(2)}`); if (loud < -36) bad.push(`${name} is only ${loud.toFixed(1)} dB`);
}
if (has('--table')) for (const [n, l, p, s] of rows.sort((a, b) => b[1] - a[1])) console.log(`  ${n.padEnd(18)} ${l.toFixed(1)} dB  peak ${p.toFixed(2)}  ${s.toFixed(2)} s`);

// ---- names the game calls
const src = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? src(`${d}/${f.name}`) : f.name.endsWith('.js') ? [`${d}/${f.name}`] : [])), called = new Set();
for (const f of ['game', 'ui'].flatMap((d) => src(root + 'src/' + d))) for (const m of readFileSync(f, 'utf8').matchAll(/sfx(?:At)?\(([^;]{0,130})/g)) { const first = m[1].split(/, (?:this|ctx|car|v\.|s,|c\.|b,|at|pl|T\.|o\.|t\.|g\.|_v|centre|\{)/)[0]; for (const q of first.matchAll(/'([a-zA-Z-]+)'/g)) called.add(q[1]); }
for (const n of ['tick', 'knock', 'click', 'wobble', 'sag', 'blueSmoke', 'blackSmoke', 'flicker', 'drips', 'fine']) called.add('fault-' + n); called.delete('fault-'); for (const n of ['fine', 'south', 'opaque']) called.delete(n);
for (const n of called) if (!MADE[n]) bad.push(`the game calls "${n}", nothing plays`);
const OWN = new Set(['clickUp', 'step', 'voice', 'gull', 'farHorn', 'espresso', 'pump-glug', 'car-by']), idle = Object.keys(MADE).filter((n) => !called.has(n) && !OWN.has(n));      // OWN: the soundscape and the key itself
for (const n in MIN_GAP) if (!MADE[n]) bad.push(`MIN_GAP knows "${n}", nothing plays`);

// ---- the clues on a phone speaker: where the middle of the energy lies, how long it lasts, how far apart that is
const clue = (name) => { const r = { hz: [], ms: [], low: [] }; for (let k = 0; k < 5; k++) { const x = highpass(highpass(render(name, {}, k), RATE, 300), RATE, 300), n = 16384, y = new Float64Array(n); y.set(x.subarray(0, Math.min(n, x.length))); let tot = 0, sum = 0, lo = 0;
  for (let b = 0; b < 72; b++) { const f = 250 * 2 ** (b / 12); if (f > 14000) break; let re = 0, im = 0; const w = 2 * Math.PI * f / RATE; for (let i = 0; i < x.length && i < n; i++) { re += y[i] * Math.cos(w * i); im += y[i] * Math.sin(w * i); } const p = (re * re + im * im) * f; tot += p; sum += p * Math.log2(f); if (f < 1200) lo += p; }
  let e = 0, all = 0; for (const v of x) all += v * v; let i = 0; while (e < all * 0.9) { e += x[i] * x[i]; i++; } r.hz.push(2 ** (sum / tot)); r.ms.push(i / RATE * 1000); r.low.push(lo / tot); } return r; };
const span = (a) => [Math.min(...a), Math.max(...a)], CLUES = ['tick', 'knock', 'click', 'blueSmoke', 'blackSmoke', 'flicker', 'drips', 'sag'], C = Object.fromEntries(CLUES.map((n) => [n, clue('fault-' + n)])), oct = (a, b) => { const [p, q] = [span(C[a].hz), span(C[b].hz)]; return Math.max(Math.log2(p[0] / q[1]), Math.log2(q[0] / p[1])); };
if (has('--table')) for (const n of CLUES) console.log(`  clue ${n.padEnd(11)} middle ${span(C[n].hz).map((v) => v.toFixed(0)).join('-')} Hz, 90 % within ${span(C[n].ms).map((v) => v.toFixed(0)).join('-')} ms, ${(100 * Math.min(...C[n].low)).toFixed(0)} % under 1.2 kHz`);
const gap = oct('tick', 'knock'); if (gap < 1.5) bad.push(`tick and knock are only ${gap.toFixed(1)} octaves apart on a phone`);
// every car type of the game has an engine and a horn that are baked
const types = [...readFileSync(root + 'src/audio/sounds.js', 'utf8').matchAll(/(\w+): K\(/g)].map((m) => m[1]), seen = new Set(); for (const t of types) { const k = kindOf(t), key = JSON.stringify(k); if (seen.has(key)) bad.push(`${t} sounds exactly like another car`); seen.add(key); for (const id of [`engine_${k.kind}_idle`, `engine_${k.kind}_low`, `engine_${k.kind}_high`, 'start_' + k.kind, 'honk_' + k.horn]) if (!bank[id]) bad.push(`${t}: ${id} is not baked`); }
bad.forEach((b) => console.log('PROBLEM ' + b));
console.log(`${rows.length} names measured, silent on purpose: ${mute.join(', ')}; ${called.size} names called by the game; ${types.length} cars; tick and knock ${gap.toFixed(1)} octaves apart on a phone. ${bad.length} problems`);
if (idle.length) console.log('never called by the game (yet): ' + idle.join(', '));
process.exit(bad.length ? 1 : 0);
