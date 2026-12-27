// Is a toy the best way to earn? What a minute of fishing and of laps brings a good player who does nothing else, against a minute of his own hands in the garage (hands.mjs), at every stage.
//   node tools/balance/toys.mjs [dir=tools/balance/saves] [catches=60] [hands=/tmp/hands.json: what hands.mjs json=... wrote, for the garage's column]
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bootGame, src } from '../gameplay-check/lib/world.mjs';
import { fisher } from '../gameplay-check/checks/fish.mjs';
import { fakeClock, seeded } from './lib/ledger.mjs';
const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; })), dir = A.dir || fileURLToPath(new URL('./saves', import.meta.url)), DT = 1 / 30, N = +(A.catches || 60);
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort((a, b) => (a === 'garage.json' ? -1 : b === 'garage.json' ? 1 : a < b ? -1 : 1)), hands = A.hands ? JSON.parse(readFileSync(A.hands, 'utf8')) : null;
fakeClock(); seeded(A.seed || 1);
if (process.env.SET) (await import('./lib/whatif.mjs')).apply(await src('config.js'), process.env.SET);
const usd = (n) => (n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n)), save = (f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
const load = (G, s) => { for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); };
const G = await bootGame({ ...save(files[0]), fish: { best: { perch: 20 }, n: 5, dry: 0, bucket: [], cap: false } }, { env: true }), { pickCatch, catchPay } = await src('game/fishing.js'), { townIncome } = await src('core/missions.js'), F = G.C.FISHING, S = F.stand, T = G.C.TRIAL;
// ---- how fast a good player catches (the same at every stage)
G.stick.mag = 0; G.ctx.player.teleport(S.x, S.z - 0.2); G.step(1); const go = fisher(G, { lag: 0.3, spread: 0.3 }); let n = 0, sec = 0; const off = G.events.on('fishing:catch', () => { n++; }); G.step(N * 60, DT, (dt) => { go(dt); sec += dt; return n >= N; }); off?.();
const each = sec / n, ids = Object.keys(F.kinds), all = Object.fromEntries(ids.map((i) => [i, 1])), M = 20000, draw = Array.from({ length: M }, () => pickCatch({ n: 9, dry: 0, best: all })), bottles = draw.filter((i) => i === 'bottle').length / M;
console.log(`fishing: one every ${each.toFixed(1)} s (${n} landed); gems: ${(bottles * F.gems.bottle * 3600 / each).toFixed(1)} an hour from bottles, once ${F.gems.all} for the full board; laps: ${T.prize.gems} gem a day; the cheapest pack in the shop costs 10`);
console.log('stage       town/min   fishing/min   garage by hand/min   fishing : garage   a day\'s gold lap   = minutes of hands in the garage');
for (const f of files) {
  load(G, save(f)); const town = townIncome(), per = draw.slice(0, 3000).reduce((a, i) => a + catchPay(i), 0) / 3000 * 60 / each;
  let g = 0; if (hands) { const avg = (l, k) => l.reduce((a, q) => a + (q.r[k] || 0), 0) / l.length, H = hands[`${f} busy garage`], I = hands[`${f} idle none`]; if (H && I) for (const k of ['garage', 'special', 'turn']) g += avg(H, k) - avg(I, k); }
  const gold = town * T.prize.minutes[2]; console.log(f.slice(0, -5).padEnd(11), usd(town).toString().padStart(8), usd(per).toString().padStart(13), (g ? usd(g) : '-').toString().padStart(20), (g ? (per / g).toFixed(2) : '-').padStart(18), usd(gold).toString().padStart(17), (g ? (gold / g).toFixed(1) : '-').padStart(18));
}
process.exit(0);
