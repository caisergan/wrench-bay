#!/usr/bin/env node
// Automatic checks for every car, person and vehicle. See README.md.
//   node tools/asset-check/run.mjs [cars|people|vehicles] [--type id,id] [--check api,budget] [--root dir] [--all] [--json] [-v]
import { resolve, join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { loadModels, REPO, HERE } from './lib/load.mjs';
import { CHECKS } from './checks/index.mjs';
import { runAsset, assetList, groups } from './lib/runner.mjs';

const args = process.argv.slice(2), opt = {}, words = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (['--type', '--check', '--root'].includes(a)) opt[a.slice(2)] = args[++i];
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

const t0 = Date.now(), findings = [], ran = {};
for (const as of assets) {
  const res = await runAsset(M, baseline, as, checks, { all: !!opt.all || !!types });
  for (const c of res.ran) ran[c] = (ran[c] ?? 0) + 1;
  findings.push(...res.findings);
  if (!opt.json) print(as, res);
}
for (const c of checks.filter((k) => k.whole)) {   // checks on many assets at once
  if (types) continue;
  for (const f of await c.whole({ M, assets })) { findings.push(f); if (!opt.json) line(f); }
  ran[c.id] = 1;
}
const fails = findings.filter((f) => f.level === 'fail'), warns = findings.filter((f) => f.level === 'warn');
if (opt.json) console.log(JSON.stringify({ root, assets: assets.length, seconds: (Date.now() - t0) / 1000, ran, fails: fails.length, warnings: warns.length, findings }, null, 1));
else {
  const by = {};
  for (const f of fails) (by[f.check] ??= new Set()).add(f.asset);
  console.log(`\n${assets.length} assets in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${fails.length} failures, ${warns.length} warnings`);
  for (const c of checks) console.log(`  ${c.id.padEnd(9)} ${by[c.id] ? `FAIL on ${by[c.id].size}: ${[...by[c.id]].slice(0, 12).join(', ')}${by[c.id].size > 12 ? ', ...' : ''}` : ran[c.id] ? `ok (${ran[c.id]})` : 'not run'}`);
}
process.exitCode = fails.length ? 1 : 0;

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
