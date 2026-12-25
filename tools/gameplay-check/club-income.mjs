// What the Platinum Club brings at every point of its chain, by staff alone and with the player working there, and when each piece has paid for itself.
// Town stage (when it is bought) unless another preset is named. The garage and the paint shop stand still for the club's runs (they earn the same
// whether the player is in the club or idle), so a run takes seconds. About a minute with two processes.
//   node tools/gameplay-check/club-income.mjs [runs = 2] [town | late] [from=5]      from: only from this piece of the chain on
//        WORKERS=2 before the command: processes at once (default 2)
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), MIN = 15;
if (args[0] === '--one') {
  const [, stage, n, who, seed] = args;
  let s = +seed * 7919 + 20261224;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { bootGame, presetSave, src } = await import('./lib/world.mjs'), { createClubBot, clubSave } = await import('./lib/club-bot.mjs'), C = await src('config.js');
  C.SPECIALS.first = 1e9;
  const base = who === 'base', G = await bootGame(await clubSave(presetSave, base ? [] : C.VIP_UNLOCKS.slice(0, +n).map((u) => u.id), stage), { env: base });
  const out = { sum: 0, cars: 0, stars: [0, 0, 0, 0], gems: 0, fame: 0 }, f = G.ctx.facilities.vip, xp = () => G.state.town.fameXp;
  for (const q of G.ctx.facilityList) q.cars.paused = base ? q === f : q !== f;
  // a bill counts as if every guest came with the average car and faults: a few big limos more or less do not blur what a piece brings
  const T = C.VIP_CAR_TYPES, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, ks = Object.values(T), tier = ks.reduce((a, k) => a + k.tier * k.weight, 0) / ks.reduce((a, k) => a + k.weight, 0), prices = mean(G.S.unlockedPartTypes().map((k) => C.PROBLEMS[k].price)) * mean(C.VIP.jobs);
  G.events.on('vip:done', (e) => { out.sum += e.total / (e.car.tier * e.car.kinds.reduce((a, k) => a + C.PROBLEMS[k].price, 0)) * tier * prices; out.cars++; out.stars[e.stars]++; out.gems += e.gems; });
  if (base) { G.events.on('car:repaired', (e) => { out.sum += e.total; out.cars++; }); G.events.on('respray:done', (e) => { out.sum += e.cash; }); }
  const bot = who === 'boss' ? createClubBot(G, { react: 1 }) : null;
  if (bot) G.ctx.player.teleport(38.4, 1.6); else G.ctx.player.teleport(0, 2.4);
  const run = (sec) => G.step(sec, 1 / 30, bot?.step);
  run(60); Object.assign(out, { sum: 0, cars: 0, stars: [0, 0, 0, 0], gems: 0 }); const x0 = xp();
  run(MIN * 60); out.fame = xp() - x0;
  process.send(out, () => process.exit(0));
} else {
  const { src } = await import('./lib/world.mjs'), C = await src('config.js'), runs = +(args.find((a) => /^\d+$/.test(a)) || 2), stage = args.find((a) => /^[a-z]+$/.test(a)) || 'town', first = +(args.find((a) => a.startsWith('from=')) || 'from=0').slice(5);
  const list = [], res = {}, t0 = Date.now(), U = C.VIP_UNLOCKS, usd = (n) => '$' + Math.round(n).toLocaleString('en');
  for (let i = 1; i <= runs; i++) { list.push([stage, 0, 'base', i]); for (let n = first; n <= U.length; n++) for (const who of ['staff', 'boss']) if (who === 'boss' || n > 2) list.push([stage, n, who, i]); }      // (nobody parks a car before the host is there)
  const work = async () => { for (let j = list.shift(); j; j = list.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['--one', ...j.map(String)], { execArgv: ['--no-warnings'], silent: true }); p.on('message', (m) => (res[j[2] + j[1]] ||= []).push(m)); p.on('exit', done); }); };
  await Promise.all(Array.from({ length: +process.env.WORKERS || 2 }, work));
  const avg = (k, get) => (res[k] ? res[k].reduce((a, r) => a + get(r), 0) / res[k].length / MIN : 0), base = avg('base0', (r) => r.sum);
  const save = await (await import('./lib/world.mjs')).presetSave(stage), S = await src('core/state.js'); Object.assign(S.state, save); const mult = S.shopMult();      // (prices grow with the town)
  console.log(`${stage}: garage and paint shop alone, player idle: ${usd(base)} a minute\n`);
  console.log('| Club with | Price | Staff alone, a minute | You there, a minute | all places against without the club: staff / you | cars with you, stars | stars staff | pays back: staff / you |\n|---|---|---|---|---|---|---|---|');
  for (let n = first; n <= U.length; n++) {
    const a = avg('staff' + n, (r) => r.sum), b = avg('boss' + n, (r) => r.sum), a0 = n ? avg('staff' + (n - 1), (r) => r.sum) : 0, b0 = n ? avg('boss' + (n - 1), (r) => r.sum) : 0, price = (n ? U[n - 1].price : C.PROPERTIES.vip.levels[0].price) * mult;
    const st = [0, 1, 2, 3].map((k) => (res['boss' + n] || []).reduce((q, r) => q + r.stars[k], 0)), sf = [0, 1, 2, 3].map((k) => (res['staff' + n] || []).reduce((q, r) => q + r.stars[k], 0)), back = (d) => (d > base * 0.005 ? (price / d).toFixed(0) + ' min' : '-');
    console.log(`| ${n ? '+ ' + U[n - 1].id : 'nothing'} | ${usd(price)} | ${usd(a)} | ${usd(b)} | ${((base + a) / base).toFixed(2)} / ${((base + b) / base).toFixed(2)} | ${avg('boss' + n, (r) => r.cars).toFixed(1)} a min, ${st.join('/')} (0/1/2/3 stars) | ${avg('staff' + n, (r) => r.cars).toFixed(1)} a min, ${sf.join('/')} | ${back(a - a0)} / ${back(b - b0)} |`);
  }
  console.log(`\nwith you, all pieces: ${avg('boss' + U.length, (r) => r.gems).toFixed(1)} gems and ${avg('boss' + U.length, (r) => r.fame).toFixed(0)} fame points a minute; staff alone ${avg('staff' + U.length, (r) => r.gems).toFixed(1)} and ${avg('staff' + U.length, (r) => r.fame).toFixed(0)}`);
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
