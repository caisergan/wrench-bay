// Writes every sound of the game: recipes (tools/sound/recipes/*.mjs) -> src/audio/files/*.flac + src/audio/bank.json.
//   node tools/sound/bake.mjs               everything (4 workers; WORKERS=2 before the command uses fewer)
//   node tools/sound/bake.mjs --only click,cash
//   node tools/sound/bake.mjs --out <dir>   somewhere else (check.mjs bakes twice and compares)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decimate, rng, peak, scale, ends, eq, lap } from './lib/dsp.mjs';
import { loudness, CLASSES } from './lib/loud.mjs';
import { quantise, writeFlacs } from './lib/file.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const PAD = 64;          // samples of the loop repeated before and after it, so a player that reads one sample too far still hears the loop
const GAP = 0.012;       // silence between two variations in one file

export async function recipes() {
  const all = {};
  for (const f of readdirSync(here + 'recipes').filter((n) => n.endsWith('.mjs')).sort()) Object.assign(all, (await import('./recipes/' + f)).default);
  return all;
}

/**
 * One recipe -> one file. spec = { cls, rate, n | notes, loop, trim (dB against its class), make(i or note, r) -> samples at 96 kHz }.
 * Every variation gets the loudness of its class; the file itself is stored as loud as it goes, the bank says how loud to play it.
 */
function bakeOne(id, spec, dir, out) {
  const rate = spec.rate || 32000, cls = CLASSES[spec.cls]; if (!cls) throw new Error(id + ': class ' + spec.cls);
  const keys = spec.notes || [...Array(spec.n || 1).keys()], list = keys.map((k, i) => {
    const raw = spec.make(k, rng(id + ':' + k), i), low = (b) => eq(b, 'hp', spec.low || 45);          // no DC, no rumble nobody hears
    return decimate(spec.loop ? lap(raw, low) : ends(low(raw), 0.0003, spec.fout || 0.02), rate, !!spec.loop);
  });
  const target = cls.loud + (spec.trim || 0), twice = (x) => { const o = new Float64Array(x.length * 2); o.set(x); o.set(x, x.length); return o; };
  let top = 0;
  for (const x of list) {
    const g = 10 ** ((target - loudness(spec.loop ? twice(x) : x, rate)) / 20);
    for (let i = 0; i < x.length; i++) x[i] *= g;
    top = Math.max(top, peak(x));
  }
  if (top > cls.peak) { const k = cls.peak / top; list.forEach((x) => scale(x, k)); top = cls.peak; }        // too spiky for its class: the peak wins
  const k = 0.96 / top, gap = Math.round(GAP * rate), v = []; let at = spec.loop ? PAD : 0, total = 0;
  for (const x of list) total += x.length + (spec.loop ? PAD * 2 : gap);
  const all = new Float64Array(total);
  for (const x of list) {
    if (spec.loop) { for (let i = -PAD; i < x.length + PAD; i++) all[at + i] = x[(i + x.length) % x.length] * k; } else for (let i = 0; i < x.length; i++) all[at + i] = x[i] * k;
    v.push([at, x.length]);
    at += x.length + (spec.loop ? PAD * 2 : gap);
  }
  out.push({ path: `${dir}/files/${id}.flac`, ints: quantise(all, spec.keep), rate });
  const e = { cls: spec.cls, rate, gain: +(1 / k).toPrecision(4), v };
  if (spec.loop) e.loop = true;
  if (spec.notes) e.notes = spec.notes;
  if (spec.info) Object.assign(e, spec.info);
  return e;
}

if (!isMainThread && workerData?.dir) {
  const all = await recipes(), files = [];
  parentPort.on('message', (id) => {
    if (!id) { writeFlacs(files); parentPort.postMessage({ written: true }); return; }
    const t = performance.now(); parentPort.postMessage({ id, entry: bakeOne(id, all[id], workerData.dir, files), ms: performance.now() - t });
  });
  parentPort.postMessage({ ready: true });
} else if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const dir = arg('--out') || fileURLToPath(new URL('../../src/audio', import.meta.url)), only = arg('--only')?.split(',');
  const all = await recipes(), ids = Object.keys(all).filter((id) => !only || only.some((o) => o === id || (o.endsWith('*') && id.startsWith(o.slice(0, -1)))));
  if (!ids.length) { console.error('no such sound'); process.exit(1); }
  mkdirSync(dir + '/files', { recursive: true });
  const bankFile = dir + '/bank.json', bank = only && existsSync(bankFile) ? JSON.parse(readFileSync(bankFile, 'utf8')) : {};
  const t0 = performance.now(), todo = ids.slice(), times = []; let bad = 0;
  await Promise.all([...Array(Math.min(+process.env.WORKERS || 4, ids.length))].map(() => new Promise((done) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { dir } }), next = () => w.postMessage(todo.shift() || null);      // null = write the files
    w.on('message', (m) => { if (m.written) { w.terminate(); done(); return; } if (m.entry) { bank[m.id] = m.entry; times.push([m.ms, m.id]); } next(); });
    w.on('error', (e) => { bad++; console.error(e); done(); });
  })));
  if (bad) process.exit(1);
  if (!only) for (const f of readdirSync(dir + '/files')) if (!all[f.replace(/\.flac$/, '')]) unlinkSync(`${dir}/files/${f}`);
  const out = {}; for (const id of Object.keys(all)) if (bank[id]) out[id] = bank[id];
  writeFileSync(bankFile, '{\n' + Object.entries(out).map(([k, e]) => ` ${JSON.stringify(k)}: ${JSON.stringify(e)}`).join(',\n') + '\n}\n');
  times.sort((a, b) => b[0] - a[0]);
  console.log(`${ids.length} sounds in ${((performance.now() - t0) / 1000).toFixed(1)} s, slowest: ${times.slice(0, 3).map(([ms, id]) => `${id} ${(ms / 1000).toFixed(1)}`).join(', ')}`);
}
