// The money of the whole game, from an empty save to the ferry, by three players: the real game in Node (play.mjs), three processes side by side, two to three minutes (WORKERS=2: fewer).
//   node tools/balance/curve.mjs [seed=1] [who=normal,busy,idle] [full] [out=/tmp/wb-balance] [svg=docs/...svg] [md] [table=normal]
//   full     every second is played, no jumps (two to three minutes): how good the jumps are
//   rules    is always printed: what the rules of the brief ask for against what came out
//   order    only the first hour after the garage opens, normal player, four orders of buying (does the choice matter?)
import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { picture } from './lib/picture.mjs';
const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; })), dir = A.out || '/tmp/wb-balance', seed = +(A.seed || 1), t0 = Date.now();
mkdirSync(dir, { recursive: true });
const SET = process.env.SET || '';                         // what if: SET='FAME.xp.vip:8;PROPERTIES.ferry.levels.0.price:3e6' node tools/balance/curve.mjs
const run = (args) => new Promise((done) => { const p = fork(fileURLToPath(new URL('./play.mjs', import.meta.url)), args, { execArgv: ['--no-warnings'], silent: true }); let e = '', m = null; p.stderr.on('data', (d) => { e += d; }); p.on('message', (x) => { m = x; }); p.on('exit', () => { if (!m) console.log(args.join(' '), 'FAILED\n' + e.slice(0, 600)); done(m); }); });
const hm = (m) => (m === undefined ? '-' : `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`), usd = (n) => (Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : Math.abs(n) >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n));
const pool = async (jobs) => { const res = []; let i = 0; await Promise.all(Array.from({ length: +process.env.WORKERS || 3 }, async () => { while (i < jobs.length) { const k = i++; res[k] = await run(jobs[k]); } })); return res.filter(Boolean); };

if (A.order) {
  const kinds = ['usual', 'garage', 'town', 'tools'], list = await pool(kinds.map((p) => ['who=normal', `seed=${seed}`, 'full', 'until=75', `policy=${p}`, ...(SET ? [`set=${SET}`] : [])]));
  console.log('order     town   garage  paint   yard     bought by 30 min          earned by 30 / 45 / 60 / 75 min   income a minute then');
  for (const r of list) { const at = (m) => r.minutes.find((q) => q.t === m), earned = (m) => r.buys.filter((b) => b.t <= m).reduce((a, b) => a + b.price, 0) + (at(m)?.cash || 0), inc = (m) => Object.values(at(m)?.r || {}).reduce((a, b) => a + b, 0), M = [30, 45, 60, 74], n = (k) => r.buys.filter((b) => b.t <= 30 && b.kind === k).length;
    console.log(r.policy.padEnd(9), hm(r.marks.town).padEnd(6), hm(r.marks.garage).padEnd(7), hm(r.marks['paint 1']).padEnd(7), hm(r.marks['junkyard 1']).padEnd(8), `${n('garage')} garage, ${n('tool')} tools, ${n('place')} places`.padEnd(30), M.map((m) => usd(earned(m))).join(' / ').padEnd(34), M.map((m) => usd(inc(m))).join(' / ')); }
} else {
  const who = (A.who || 'busy,normal,idle').split(','), list = await pool(who.map((w) => [`who=${w}`, `seed=${seed}`, `saves=${dir}/${w}-${seed}`, ...(A.full ? ['full'] : []), ...(A.skip ? [`skip=${A.skip}`] : []), ...(SET ? [`set=${SET}`] : [])]));
  writeFileSync(`${dir}/curve-${seed}.json`, JSON.stringify(list));
  report(list);
  if (A.svg) writeFileSync(A.svg, picture(list));
}
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);

function report(list) {
  const N = list.find((r) => r.who === 'normal') || list[0], keys = Object.keys(N.marks);
  console.log(`seed ${seed}${A.full ? ', played in full' : ''}   (hours:minutes)`);
  console.log('milestone'.padEnd(16), list.map((r) => r.who.padStart(8)).join('')); for (const k of keys) console.log(k.padEnd(16), list.map((r) => hm(r.marks[k]).padStart(8)).join(''));
  console.log('\ngarage complete to ferry'.padEnd(27), list.map((r) => `${r.who} ${hm(r.marks.ferry - r.marks.garage)}`).join(', '), ' (aim: normal 2:30 to 3:30)');
  for (const r of list) {
    const L = (a, b) => r.buys.filter((x) => x.t > a && x.t <= b && x.id !== 'ferry'), most = (l) => l.reduce((a, x) => (x.wait > a.wait ? x : a), { wait: 0, id: '-' }), end = r.marks.ferry || r.end, bands = [[0, 30, 4], [30, 60, 8], [60, 1e9, 12]];
    const only = r.minutes.filter((m) => m.t < end); let bare = 0, gap = 0, gapAt = 0; for (const m of only) { bare = m.nothing && !r.buys.some((b) => Math.floor(b.t) === m.t) && m.t < (r.marks['fame for the ferry'] ?? 1e9) ? bare + 1 : 0; if (bare > gap) { gap = bare; gapAt = m.t; } } const few = r.buys.filter((b) => b.choice < 2 && b.id !== 'ferry');
    console.log(`\n${r.who}: longest way to a purchase ${bands.map(([a, b, lim]) => { const m = most(L(a, b)); return `${a === 60 ? 'later' : 'min ' + a + '-' + b}: ${m.wait.toFixed(1)} (aim ${lim}, ${m.id}${m.t ? ' at ' + hm(m.t) : ''})`; }).join('; ')}`);
    console.log(`  purchases ${r.buys.length}, one every ${(end / r.buys.length).toFixed(1)} min; with fewer than two things in reach: ${few.length}${few.length ? ` (from ${hm(few[0].t)})` : ''}; longest stretch with nothing at all on sale (everything waits for fame): ${gap} min${gap ? ` (until ${hm(gapAt)})` : ''}; cash when the ferry leaves ${usd(r.minutes.at(-1).cash)}`);
    const fT = r.marks['fame for the ferry'], mT = r.marks['ferry money']; console.log(`  ferry: money for it at ${hm(mT)}, fame for it at ${hm(fT)}; last hour ${r.buys.filter((b) => b.t > end - 60).length} purchases, the hour before ${r.buys.filter((b) => b.t > end - 120 && b.t <= end - 60).length}`);
    const tot = Object.values(r.sums).reduce((a, b) => a + b, 0); console.log('  earned ' + usd(tot) + ': ' + Object.entries(r.sums).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / tot * 100).toFixed(0)} %`).join(', '));
    const row = (m) => r.minutes.find((q) => q.t === m), g = (r.minutes.at(-1).gems - 25) / end * 20; console.log(`  gems ${r.minutes.at(-1).gems}, ${g.toFixed(0)} every 20 min; by hour ${[60, 120, 180, 240].map((m) => row(m)?.gems).filter((x) => x !== undefined).join(', ')} | projects ${r.classics}, rescues ${r.rescues}${r.notes.length ? ', notes: ' + r.notes.slice(0, 2).join(' / ') : ''} | jams freed ${r.jams}${r.jamAt ? ' (' + r.jamAt.join('; ') + ')' : ''} | played ${r.played} of ${Math.round(end)} min in ${r.took} s`);
  }
  if (A.table) { const r = list.find((q) => q.who === A.table) || N; console.log(`\n| Time | Bought (${r.who}) | Price | Wait | In reach | Income a minute |\n|---|---|---|---|---|---|`); for (const b of r.buys) console.log(`| ${hm(b.t)} | ${b.id} | ${usd(b.price)} | ${b.wait.toFixed(1)} | ${b.choice} | ${usd(b.rate || 0)} |`); }
}
