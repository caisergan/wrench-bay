// The side businesses against the rest of the town: what garage, Spray Bay and club earn by staff at three stages (player idle), what each toy brings a minute (well played,
// and as a person might), and the table of the whole town: place, level, price, income, pay-back. About a minute with two processes.
//   node tools/gameplay-check/place-income.mjs [table]      table: only the table, from the rates written down below (no simulation)
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), MIN = 8;
/** Stages: town = fame 8 (the diner comes), mid = fame 12, half way in everything (Pump & Go), late = fame 16 (Quick-Fit, one level under its second). */
async function stageOf(name, presetSave, places = {}) {
  const a = await presetSave('town'), b = name === 'town' ? a : await presetSave('late'), s = b;
  if (name === 'mid') { for (const k of ['upgrades']) for (const u in s[k]) s[k][u] = Math.round(((a[k]?.[u] || 0) + s[k][u]) / 2); for (const u in s.town.pro || {}) s.town.pro[u] = Math.round(((a.town.pro?.[u] || 0) + s.town.pro[u]) / 2); s.town.fame = 12; s.town.unlocked = (s.town.unlocked || []).filter((u) => !['vip_paparazzi', 'vip_bay1', 'vip_detailer'].includes(u)); }
  for (const id of ['diner', 'gas', 'quickfit']) delete s.town.props[id]; Object.assign(s.town.props, places); return s;
}
if (args[0] === '--one') {
  const [, stage, what, how] = args; let s = 20261225; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { bootGame, presetSave, src } = await import('./lib/world.mjs'), C = await src('config.js'); C.SPECIALS.first = 1e9;
  const G = await bootGame(await stageOf(stage, presetSave, what === 'base' ? {} : { [what]: 1 }), { env: true }), out = { sum: 0, tips: 0, n: 0, fame: G.state.town.fame, avg: G.S.averagePayout(), mult: G.S.tillRate && 0 }; await 0;
  if (what === 'base') { G.events.on('car:repaired', (e) => { out.sum += e.total; }); G.events.on('respray:done', (e) => { out.sum += e.cash; }); G.events.on('vip:done', (e) => { out.sum += e.total; }); G.ctx.player.teleport(0, 2.4); G.step(60); out.sum = 0; G.step(MIN * 60 * 1.5); out.sum /= MIN * 1.5; } else {
    const D = await import('./lib/diner-bot.mjs'), P = await import('./lib/places-bot.mjs'), well = how === 'well', at = { diner: [-1.6, -25.4], gas: [-52.6, 6.6], quickfit: [52.6, 7.4] }[what];
    const bot = what === 'diner' ? await D.createDinerBot(G, well ? {} : { load: 3, patience: 2 }) : what === 'gas' ? await P.createGasBot(G, well ? {} : { miss: 0.2, late: 0.15 }) : await P.createPitBot(G, { slow: well ? 0 : 0.45 }); G.ctx.player.teleport(...at); G.step(20, 1 / 30, bot.step); const c = G.ctx[what].counts, t0 = c.tips, n0 = c.served ?? c.hand ?? c.runs; G.step(MIN * 60, 1 / 30, bot.step); out.tips = (c.tips - t0) / MIN; out.n = ((c.served ?? c.hand ?? c.runs) - n0) / MIN;
  }
  process.send(out, () => process.exit(0));
} else {
  const { src } = await import('./lib/world.mjs'), C = await src('config.js'), usd = (n) => '$' + (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n)), res = {}; const mult = (f) => 1 + C.FAME.pricePerLevel * f;
  if (args[0] !== 'table') {
    const list = [['town', 'base'], ['mid', 'base'], ['late', 'base'], ['town', 'diner', 'well'], ['town', 'diner', 'person'], ['mid', 'gas', 'well'], ['mid', 'gas', 'person'], ['late', 'quickfit', 'well'], ['late', 'quickfit', 'person']];
    const work = async () => { for (let j = list.shift(); j; j = list.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['--one', ...j], { execArgv: ['--no-warnings'] }); p.on('message', (m) => { res[j.join(' ')] = m; }); p.on('exit', done); }); };
    await Promise.all(Array.from({ length: +process.env.WORKERS || 2 }, work));
    for (const k of ['town', 'mid', 'late']) console.log(`${k.padEnd(5)} fame ${res[k + ' base'].fame}: garage, Spray Bay and club by staff ${usd(res[k + ' base'].sum)} a minute, an average car ${usd(res[k + ' base'].avg)}`);
    for (const [st, id] of [['town', 'diner'], ['mid', 'gas'], ['late', 'quickfit']]) for (const how of ['well', 'person']) { const r = res[`${st} ${id} ${how}`], b = res[st + ' base'].sum; console.log(`${id.padEnd(9)}by hand, ${how.padEnd(7)} ${usd(r.tips)} a minute (${r.n.toFixed(1)} times) = ${((b + r.tips) / b).toFixed(2)} x idle at that stage`); }
  }
  console.log('\n| Place | Level | Price | Fame | Earns a minute (at that fame) | Pays itself back |\n|---|---|---|---|---|---|');
  let all = 0, cost = 0; for (const id of ['diner', 'gas', 'quickfit']) { const B = C.BUSINESS[id].income; C.PROPERTIES[id].levels.forEach((l, i) => { const m = mult(l.fame), more = (B[i] - (B[i - 1] || 0)) * m; cost += l.price; console.log(`| ${C.PROPERTIES[id].name} | ${i + 1} | ${usd(l.price)} | ${l.fame} | ${usd(B[i] * m)} (+${usd(more)}) | ${(l.price / more).toFixed(0)} min |`); }); all += B[4]; }
  console.log(`\nall three at level 5: ${usd(all * mult(16))} a minute at fame 16, ${usd(all * mult(22))} at fame 22; all levels cost ${usd(cost)}`);
}
