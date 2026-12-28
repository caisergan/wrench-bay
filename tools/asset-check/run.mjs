#!/usr/bin/env node
// Automatic checks for every car, person and vehicle. See README.md.
//   node tools/asset-check/run.mjs [cars|people|vehicles] [--type id,id] [--check api,budget] [--root dir] [--all] [--json] [-v] [--jobs n]
import { resolve, join } from 'node:path';
import { fork } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync } from 'node:fs';
import { loadModels, REPO, HERE } from './lib/load.mjs';
import { CHECKS } from './checks/index.mjs';
import { runAsset, assetList, groups } from './lib/runner.mjs';

const args = process.argv.slice(2), opt = {}, words = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (['--type', '--check', '--root', '--jobs'].includes(a)) opt[a.slice(2)] = args[++i];
  else if (a.startsWith('-')) opt[a.replace(/^-+/, '')] = true;
  else words.push(a);
}
const GROUPS = groups();
const group = words[0] ?? null;
if (opt.help || opt.h || (group && !GROUPS.includes(group)) || words.length > 1) {
  console.log(`node tools/asset-check/run.mjs [group or set] [--type id,id] [--check name,name] [--root checkout] [--all] [--json] [-v]\ngroups and sets: ${GROUPS.join(', ')}\nchecks: ${CHECKS.map((c) => c.id).join(', ')}`);
  process.exit(2);
}
const wanted = opt.check ? opt.check.split(',') : null;
for (const w of wanted ?? []) if (!CHECKS.some((c) => c.id === w)) { console.error(`no check called "${w}": ${CHECKS.map((c) => c.id).join(', ')}`); process.exit(2); }
const checks = CHECKS.filter((c) => !wanted || wanted.includes(c.id));

const root = opt.root ? resolve(opt.root) : REPO;
const M = await loadModels(root);
const file = join(HERE, 'baseline.json');
const baseline = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
if (!baseline) console.error('no baseline.json: run make-baseline.mjs first (api and size checks are limited)');

const types = opt.type ? opt.type.split(',') : null;
const assets = assetList(M, group, types);
if (types) for (const t of types) if (!assets.some((a) => a.id === t || a.id.startsWith(t + '-') || a.set === t)) { console.error(`no asset called "${t}"`); process.exit(2); }

const all = !!opt.all || !!types, whole = types ? [] : checks.filter((c) => c.whole), kinds = [...new Set(assets.map((a) => (a.kind === 'model' ? a.set : a.kind)))];
const each = checks.some((c) => c.run) ? assets : [];
/** One piece of work: { i } = asset number i, { whole, kind } = a check over all assets of one kind. */
async function work(job) {
  if (job.whole) return { findings: await CHECKS.find((c) => c.id === job.whole).whole({ M, assets: assets.filter((a) => (a.kind === 'model' ? a.set : a.kind) === job.kind) }), ran: [job.whole] };
  return runAsset(M, baseline, assets[job.i], checks, { all });
}
if (process.send) {   // a worker: do the jobs that arrive, one at a time
  process.on('message', async (job) => { if (job === 'end') process.exit(0); process.send({ job, res: await work(job) }); });
  process.send({ ready: true });
} else await main();

async function main() {
const t0 = Date.now(), findings = [], ran = {}, done = new Map();
const jobs = [...whole.flatMap((c) => kinds.map((kind) => ({ whole: c.id, kind }))), ...each.map((_, i) => ({ i }))];
let shown = 0;
const flush = (job, res) => {
  for (const c of res.ran) ran[c] = (ran[c] ?? 0) + 1;
  findings.push(...res.findings);
  if (opt.json) return;
  if (job.whole) { done.set(job.whole + job.kind, res); return; }
  done.set(job.i, res);
  while (done.has(shown)) print(assets[shown], done.get(shown++));   // always in the same order
};
const n = Math.min(+opt.jobs || Math.min(4, Math.ceil(cpus().length / 2)), Math.ceil(jobs.length / 3));
if (n <= 1) for (const j of jobs) flush(j, await work(j));
else await Promise.all(Array.from({ length: n }, () => new Promise((ok, bad) => {
  const w = fork(fileURLToPath(import.meta.url), args);
  w.on('message', (m) => { if (m.job) flush(m.job, m.res); w.send(jobs.shift() ?? 'end'); });
  w.on('exit', (code) => (code ? bad(new Error(`a worker stopped with code ${code}`)) : ok()));
})));
for (const [k, res] of done) if (typeof k === 'string') for (const f of res.findings) if (f.level !== 'info' || opt.v) line(f);
const fails = findings.filter((f) => f.level === 'fail'), warns = findings.filter((f) => f.level === 'warn');
if (opt.json) console.log(JSON.stringify({ root, assets: assets.length, seconds: (Date.now() - t0) / 1000, ran, fails: fails.length, warnings: warns.length, findings }, null, 1));
else {
  const by = {};
  for (const f of fails) (by[f.check] ??= new Set()).add(f.asset);
  console.log(`\n${assets.length} assets in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${fails.length} failures, ${warns.length} warnings`);
  for (const c of checks) console.log(`  ${c.id.padEnd(9)} ${by[c.id] ? `FAIL on ${by[c.id].size}: ${[...by[c.id]].slice(0, 12).join(', ')}${by[c.id].size > 12 ? ', ...' : ''}` : ran[c.id] ? `ok (${ran[c.id]})` : 'not run'}`);
}
process.exitCode = fails.length ? 1 : 0;
}

function line(f) { console.log(`${f.level === 'fail' ? 'FAIL' : f.level === 'warn' ? 'warn' : '    '} ${f.asset.padEnd(14)} ${f.check.padEnd(9)} ${f.msg}`); }
function print(as, res) {
  const shown = res.findings.filter((f) => f.level !== 'info' || opt.v), per = {};
  for (const f of shown) {
    const k = f.check + f.level;
    per[k] = (per[k] ?? 0) + 1;
    if (per[k] <= 8 || opt.v) line(f);
  }
  for (const [k, n] of Object.entries(per)) if (n > 8 && !opt.v) console.log(`     ${as.id.padEnd(14)} ... and ${n - 8} more (${k.replace(/(fail|warn|info)$/, ' $1')}; -v shows all)`);
  if (!res.findings.some((f) => f.level === 'fail')) console.log(`ok   ${as.id.padEnd(14)} ${res.ran.join(' ')}`);
}
