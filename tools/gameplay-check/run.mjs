// Gameplay check: nothing is sold that does not work. Runs the real game code in Node (lib/world.mjs), about half a minute.
//   node tools/gameplay-check/run.mjs              every job, prints failures and totals
//   node tools/gameplay-check/run.mjs saves lounge only these jobs
//   WORKERS=3 node tools/gameplay-check/run.mjs     fewer processes at once (default 4)
//   node tools/gameplay-check/run.mjs --two        two processes instead of four (a busy Mac)
//   node tools/gameplay-check/run.mjs --part 1/2   a fixed half of the jobs; 1/2 and 2/2 together are everything (also 1/3 ...)
//   node tools/gameplay-check/run.mjs --not guideTown   without these (guideTown measures time: run it alone, nothing else beside it)
//   node tools/gameplay-check/run.mjs --table      also the table "what is sold -> measured effect" (Markdown)
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { JOBS } from './checks/index.mjs';

const args = process.argv.slice(2);
if (args[0] === '--job') {
  // ---- one job in its own process: the game keeps its state in modules
  let s = 20261224 + (+process.env.SEED || 0);   // the same random numbers every run (SEED=1, 2 ... others)
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [], rows = [], errors = [];
  console.error = (...a) => errors.push(a.map((x) => x?.stack || String(x)).join(' ').slice(0, 400));
  console.warn = () => {};
  const t = {
    ok(name, pass, detail = '') { out.push({ name, pass: !!pass, detail: String(detail) }); },
    near(name, got, want, tol = 0.02) { t.ok(name, Math.abs(got - want) <= Math.abs(want) * tol + 1e-9, `got ${+got.toFixed(3)}, want ${+want.toFixed(3)}`); },
    /** One thing for sale and the effect that was measured. key = 'TABLE.id'. */
    row(key, promise, effect, pass) { rows.push({ key, promise, effect, pass: !!pass }); t.ok('effect of ' + key, pass, effect); },
  };
  if (process.env.WATCH) globalThis.__watch = (await import('./lib/watch.mjs')).createWatch();      // (watchdog.mjs)
  try { await JOBS[args[1]](t); } catch (err) { t.ok('the job runs to its end', false, err.stack); }
  t.ok('no errors in the console', !errors.length, errors.slice(0, 3).join(' | '));
  process.send({ out, rows, faults: globalThis.__watch?.faults }, () => process.exit(0));
} else {
  const pi = args.indexOf('--part'), part = pi >= 0 ? args[pi + 1].split('/').map(Number) : null;
  const names = args.filter((a, i) => !a.startsWith('--') && (pi < 0 || i !== pi + 1) && args[i - 1] !== '--not');
  const unknown = names.filter((n) => !JOBS[n]); if (unknown.length) { console.log('no such job: ' + unknown.join(', ')); process.exit(1); }
  if (part && !(part[0] >= 1 && part[0] <= part[1])) { console.log('--part 1/2 or 2/2'); process.exit(1); }
  const ni = args.indexOf('--not'), not = ni >= 0 ? args[ni + 1].split(',') : [];
  const queue = (names.length ? names : Object.keys(JOBS)).filter((_, i) => !part || i % part[1] === part[0] - 1).filter((n) => !not.includes(n)), t0 = Date.now();      // (the list is sorted by length, so every other job is a fair half)
  const rows = [];
  let pass = 0, fail = 0;
  const work = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const start = Date.now();
      const res = await new Promise((done) => {
        const p = fork(fileURLToPath(import.meta.url), ['--job', job], { execArgv: ['--no-warnings'] });
        let msg = null;
        p.on('message', (m) => { msg = m; });
        p.on('exit', (code) => done(msg || { out: [{ name: 'the job runs', pass: false, detail: 'exit code ' + code }], rows: [] }));
      });
      const bad = res.out.filter((r) => !r.pass);
      pass += res.out.length - bad.length; fail += bad.length;
      rows.push(...res.rows);
      console.log(`${bad.length ? 'FAIL' : 'ok  '} ${job.padEnd(10)} ${res.out.length - bad.length}/${res.out.length}  ${((Date.now() - start) / 1000).toFixed(1)} s`);
      for (const b of bad) console.log(`     - ${b.name}: ${b.detail}`);
    }
  };
  await Promise.all(Array.from({ length: +process.env.WORKERS || 4 }, work));
  if (!names.length) {
    // every entry of every shop table must have been measured by some job (in parts: said by the last part, from what the others left in the temp folder)
    const { forSale } = await import('./checks/index.mjs');
    let whole = true;
    if (part) {
      const file = (k) => join(tmpdir(), `wrench-gameplay-${part[1]}-${k}.json`), stamp = [...new Set(Object.keys(JOBS))].join();
      writeFileSync(file(part[0]), JSON.stringify({ stamp, keys: rows.map((r) => r.key) }));
      for (let k = 1; k <= part[1]; k++) { if (k === part[0]) continue; const got = existsSync(file(k)) && JSON.parse(readFileSync(file(k), 'utf8')); if (!got || got.stamp !== stamp || Date.now() - statSync(file(k)).mtimeMs > 36e5) whole = false; else for (const key of got.keys) rows.push({ key, promise: '', effect: '(measured in part ' + k + ')', pass: true }); }
      if (!whole) console.log(`part ${part[0]} of ${part[1]}: whether everything for sale was measured is checked with the last part`);
    }
    const missing = (await forSale()).filter((k) => !rows.some((r) => r.key === k));
    if (!whole) { /* the other part is still to come */ } else if (missing.length) { fail++; console.log('FAIL for sale, but no job measures an effect: ' + missing.join(', ')); } else pass++;
  }
  if (args.includes('--table')) {
    console.log('\n| For sale | Promise | Measured | |\n|---|---|---|---|');
    for (const r of rows.sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true }))) console.log(`| ${r.key} | ${r.promise} | ${r.effect} | ${r.pass ? 'ok' : '**no**'} |`);
  }
  console.log(`\n${fail ? 'FAILED' : 'PASSED'}: ${pass} ok, ${fail} failed, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(fail ? 1 : 0);
}
