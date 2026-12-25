// Coming back after 1, 8 and 24 hours: what waits (offline earnings and full tills), next to what the same town earns in play and to the price of the next place.
//   node tools/balance/away.mjs [curve=/tmp/wb-balance/curve-1.json] [who=normal]        a few seconds a save, one after the other
import { readFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; }));
if (A.one) {
  const { bootGame } = await import('../gameplay-check/lib/world.mjs'), { fakeClock } = await import('./lib/ledger.mjs'); fakeClock();
  const out = {}; for (const h of [1, 8, 24]) { const s = JSON.parse(readFileSync(A.save, 'utf8')); s.town.tills = {}; s.lastSeen = Date.now() - h * 36e5; s.boosts = {}; const G = await bootGame(s); G.S.refreshOffline(true); out[h] = [G.S.pendingOffline()?.amount || 0, Object.values(G.state.town.tills).reduce((a, b) => a + b, 0)]; }
  process.send(out, () => process.exit(0));
} else {
  const r = JSON.parse(readFileSync(A.curve || '/tmp/wb-balance/curve-1.json', 'utf8')).find((q) => q.who === (A.who || 'normal')), usd = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n)), t0 = Date.now();
  const res = await Promise.all(r.saves.filter((_, i) => i % 2 === 0).map((s) => new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['one', `save=${s.file}`], { execArgv: ['--no-warnings'], silent: true }); let m = null; p.on('message', (x) => { m = x; }); p.on('exit', () => done([s, m])); })));
  console.log('| Save | After 1 h | After 8 h | After 24 h | Earns in play, a minute | That is | Bought in the 20 minutes after it |\n|---|---|---|---|---|---|---|');
  for (const [s, m] of res) { if (!m) { console.log(s.name, 'FAILED'); continue; } const row = r.minutes.find((q) => q.t >= s.t), inc = Object.values(row.r).reduce((a, b) => a + b, 0), all = (h) => m[h][0] + m[h][1], next = r.buys.filter((b) => b.t > s.t && b.t <= s.t + 20).reduce((a, b) => a + b.price, 0); console.log(`| ${s.name} (${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}) | ${usd(all(1))} | ${usd(all(8))} | ${usd(all(24))} | ${usd(inc)} | ${(all(1) / inc).toFixed(0)} / ${(all(8) / inc).toFixed(0)} / ${(all(24) / inc).toFixed(0)} min of play | ${usd(next)} |`); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
