// The wide net: whole runs with many sets of random numbers, the watchdog (lib/watch.mjs) looks at every step. One table: which fault, where, how long.
//   nice -n 10 node tools/gameplay-check/watchdog.mjs                       all jobs of NET, sets 0 to 9, two processes (about half an hour)
//   ... watchdog.mjs passDriver streets1 --sets 0-4                         these only          --workers 1      --out file.json (also: read it again with --read file.json)
//   ... watchdog.mjs passDriver --sets 3 --why                              prints everybody near each fault
// A run is red when a check of the job fails, somebody stands for good in it (longer than 60 s and not behind the player), or somebody drives through somebody in the picture (deeper than half a metre or longer than 2 s; less is a scrape in a bend: in the table, not red).
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

export const NET = ['streets1', 'passJams', 'passDriver', 'passStops', 'offersLate1', 'offersLate2', 'offersLate3', 'offersGarage1', 'offersGarage2', 'townHour1', 'townHour2', 'clubHour1', 'clubHour2', 'clubHour3', 'trafficGas', 'trafficQuickfit', 'dayBusy', 'dayNormal', 'dayIdle'];
const DAY = { dayBusy: 'busy', dayNormal: 'normal', dayIdle: 'idle' };      // whole games of 75 minutes from the first screwdriver on (tools/balance/play.mjs, seed = set + 1): they find what 25 minutes do not
const REAL = { offersLate1: 'offersLate', offersGarage1: 'offersGarage' };      // (the first half of a stage has no number in the list of jobs)
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; }, has = (k) => args.includes('--' + k);
const takes = new Set(['--sets', '--workers', '--out', '--read']), names = args.filter((a, i) => !a.startsWith('--') && !takes.has(args[i - 1]));
const sets = opt('sets', '0-9').split(',').flatMap((s) => { const [a, b = a] = s.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
let runs = [];
if (opt('read')) runs = JSON.parse(readFileSync(opt('read'), 'utf8')); else {
  const queue = (names.length ? names : NET).flatMap((job) => sets.map((set) => ({ job, set }))), t0 = Date.now(), total = queue.length, out = opt('out', '/tmp/wb-watchdog.json');
  const day = (q) => new Promise((done) => {
    const file = `/tmp/wb-day-${process.pid}-${q.job}-${q.set}.json`, p = fork(fileURLToPath(new URL('../balance/play.mjs', import.meta.url)), [`who=${DAY[q.job]}`, `seed=${q.set + 1}`, `until=${opt('until', 75)}`, 'full', 'jams=0'], { execArgv: ['--no-warnings', '--import', new URL('./lib/watch-preload.mjs', import.meta.url).href], env: { ...process.env, WATCH_OUT: file }, silent: true }); let text = '';
    p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; }); const limit = setTimeout(() => p.kill('SIGKILL'), 9e5);
    p.on('exit', (c) => { clearTimeout(limit); const faults = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []; rmSync(file, { force: true }); done({ out: [{ name: 'the long game runs to its end', pass: c === 0, detail: `exit code ${c} ${text.slice(-300)}` }], faults }); });
  });
  const one = async () => {
    for (let q = queue.shift(); q; q = queue.shift()) {
      const start = Date.now(), msg = DAY[q.job] ? await day(q) : await new Promise((done) => { let m = null; const p = fork(fileURLToPath(new URL('./run.mjs', import.meta.url)), ['--job', REAL[q.job] || q.job], { execArgv: ['--no-warnings'], env: { ...process.env, SEED: String(q.set), WATCH: '1' } }); const limit = setTimeout(() => p.kill('SIGKILL'), 6e5); p.on('message', (x) => { m = x; }); p.on('exit', (c) => { clearTimeout(limit); done(m || { out: [{ name: 'the job runs', pass: false, detail: 'exit code ' + c }], faults: [] }); }); });
      const r = { ...q, checks: msg.out.filter((x) => !x.pass).map((x) => `${x.name}: ${x.detail}`.slice(0, 700)), faults: msg.faults || [], sec: (Date.now() - start) / 1000 }; runs.push(r); writeFileSync(out, JSON.stringify(runs));
      console.log(`${red(r) ? 'RED ' : 'ok  '} ${r.job} set ${r.set}  ${r.checks.length} checks red, ${r.faults.length} faults, ${r.sec.toFixed(0)} s  (${runs.length}/${total})`);
      if (has('why') || names.length) { for (const c of r.checks) console.log('     - ' + c.slice(0, 420)); for (const f of r.faults) { console.log('     * ' + say(f)); if (has('why')) for (const l of f.near) console.log('          ' + l); } }
    }
  };
  await Promise.all(Array.from({ length: +opt('workers', 2) }, one)); console.log(`${((Date.now() - t0) / 60000).toFixed(1)} minutes, raw: ${out}`);
}
function serious(f) { return (f.kind === 'stands' && f.long > 60 && !/player/.test(f.head)) || (f.kind === 'through' && f.seen && (f.deep > 0.5 || f.long > 2)) || f.kind === 'forced'; }
function red(r) { return r.checks.length > 0 || r.faults.some(serious); }
function say(f) { return `${f.kind}: ${f.who} / ${f.head} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)}) t ${f.t.toFixed(0)}, ${f.long.toFixed(1)} s${f.deep ? `, ${f.deep.toFixed(2)} m deep` : ''}${f.seen ? '' : ', nobody looks'}`; }
// ---- the table: the same fault at the same place is one line (whoever stands behind the first one is not a fault of his own)
const rows = new Map();
for (const r of runs) for (const f of r.faults) { if (f.kind === 'stands' && !f.first) continue; const k = `${f.kind} | ${f.who} / ${f.head} | ${Math.round(f.x / 6) * 6}, ${Math.round(f.z / 6) * 6}`; let e = rows.get(k); if (!e) rows.set(k, e = { n: 0, long: 0, deep: 0, seen: 0, bad: 0, where: new Set() }); e.n++; e.long = Math.max(e.long, f.long); e.deep = Math.max(e.deep, f.deep); if (f.seen) e.seen++; if (serious(f)) e.bad++; e.where.add(`${r.job} ${r.set}`); }
console.log(`\n${runs.length} runs, ${runs.filter(red).length} red (${runs.filter((r) => r.checks.length).length} by a check, ${runs.filter((r) => r.faults.some(serious)).length} by the watchdog)\n\n| Fault | Who / held by | Near | Times | Longest | Deepest | Seen | Runs |\n|---|---|---|---|---|---|---|---|`);
for (const [k, e] of [...rows].sort((a, b) => b[1].bad - a[1].bad || b[1].n - a[1].n)) { const [kind, who, at] = k.split(' | '); console.log(`| ${e.bad ? `**${kind}**` : kind} | ${who} | ${at} | ${e.n} | ${e.long.toFixed(0)} s | ${e.deep ? e.deep.toFixed(2) + ' m' : ''} | ${e.seen} | ${[...e.where].slice(0, 5).join(', ')}${e.where.size > 5 ? ' ...' : ''} |`); }
const checks = runs.flatMap((r) => r.checks.map((c) => `${r.job} set ${r.set}: ${c.slice(0, 300)}`)); if (checks.length) console.log(`\nRed checks:\n${checks.map((c) => '- ' + c).join('\n')}`);
process.exit(runs.some(red) ? 1 : 0);
