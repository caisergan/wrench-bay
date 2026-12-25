// Is it worth being there? What a garage earns in 20 minutes with four kinds of players, and how long the way from the second mechanic to
// "garage complete" takes them. Several runs with other random numbers, four processes, about a minute.
//   node tools/gameplay-check/income.mjs [runs = 3] [stage | player ...]     stages: garage, town, late (dev tool presets with a finished garage), crew2
//   idle     stands on the lot, no special jobs exist (as before this step)     ignore   the same, but offers come and are ignored
//   active   parks and repairs cars, no special jobs                            special  the same and takes every special job
//   turn     like active and hits 70 % of the perfect turns (tips counted)      WORKERS=3 before the command: fewer processes at once
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ALL = ['idle', 'ignore', 'active', 'turn', 'special'], args = process.argv.slice(2);
if (args[0] === '--one') {
  const [, stage, who, seed] = args;
  let s = +seed * 7919 + 20261224;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { bootGame, src } = await import('./lib/world.mjs'), { createBot } = await import('./lib/bot.mjs'), { stageSave } = await import('./checks/specials.mjs');
  const C = await src('config.js');
  if (who === 'idle' || who === 'active' || who === 'turn') C.SPECIALS.first = 1e9;
  const G = await bootGame(await stageSave(stage), { env: true }), bot = who === 'active' || who === 'special' || who === 'turn' ? createBot(G, { work: true, specials: who === 'special', turn: who === 'active' ? 0 : 0.7 }) : null;
  const out = { sum: 0, cars: 0, special: 0, won: 0, offers: 0, minutes: null, tips: 0, jobs: 0, arcs: 0, hits: 0 };
  G.events.on('car:repaired', (e) => { if (e.facility !== 'garage') return; out.sum += e.total; out.cars++; if (e.car.special) { out.special += e.total; if (e.car.won) out.won++; } if (stage === 'crew2') G.state.cash += e.total; });
  G.events.on('turn:perfect', ({ tip }) => { out.sum += tip; out.tips += tip; });
  G.ctx.player.teleport(0, 2.4);
  if (stage !== 'crew2') { G.step(30, 1 / 30, bot?.step); Object.assign(out, { sum: 0, cars: 0, special: 0, won: 0, tips: 0 }); G.ctx.turn.reset(); }
  const t0 = G.time;
  // crew2: every bill is paid out at once and the next thing is bought as soon as it can be
  G.step(1200, 1 / 30, (dt) => {
    bot?.step(dt);
    if (stage !== 'crew2') return false;
    const u = C.UNLOCKS.find((x) => !G.S.isUnlocked(x.id));
    if (!u) { out.minutes = (G.time - t0) / 60; return true; }
    if (G.state.cash >= G.S.unlockPrice(u)) { G.state.cash -= G.S.unlockPrice(u); G.game.unlock(u.id); }
    return false;
  });
  { const n = G.ctx.turn.counts; out.jobs = n.jobs; out.arcs = n.arcs; out.hits = n.hits; }
  out.offers = G.game.specialState()?.offers || 0;
  process.send(out, () => process.exit(0));
} else {
  const runs = +(args.find((a) => /^\d+$/.test(a)) || 3), stages = args.filter((a) => !/^\d+$/.test(a));
  const WHO = ALL.filter((w) => w === 'idle' || !stages.some((x) => ALL.includes(x)) || stages.includes(w));      // naming players runs only those (and idle)
  const list = [], res = {}, t0 = Date.now(), places = stages.filter((x) => !ALL.includes(x));
  for (const st of places.length ? places : ['garage', 'late', 'crew2']) for (const who of WHO) for (let i = 1; i <= runs; i++) list.push([st, who, i]);
  const work = async () => { for (let j = list.shift(); j; j = list.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['--one', ...j.map(String)], { execArgv: ['--no-warnings'], silent: true }); p.on('message', (m) => ((res[j[0]] ||= {})[j[1]] ||= []).push(m)); p.on('exit', done); }); };
  await Promise.all(Array.from({ length: +process.env.WORKERS || 4 }, work));
  const avg = (l, k) => l.reduce((a, b) => a + b[k], 0) / l.length;
  for (const st in res) {
    const base = res[st].idle;
    for (const who of WHO) {
      const r = res[st][who], x = (k) => avg(r, k);
      if (st === 'crew2') console.log(`${st.padEnd(7)}${who.padEnd(8)} garage complete after ${x('minutes').toFixed(1)} min  (${r.map((q) => q.minutes?.toFixed(1)).join(', ')})`);
      else console.log(`${st.padEnd(7)}${who.padEnd(8)} $${Math.round(x('sum')).toLocaleString('en').padStart(8)}  = ${(x('sum') / avg(base, 'sum')).toFixed(2)} x idle  ${x('cars').toFixed(0)} cars, ${x('offers').toFixed(1)} offers, ${x('won').toFixed(1)} won, $${Math.round(x('special')).toLocaleString('en')} of it${x('hits') ? `, ${x('jobs').toFixed(0)} jobs by hand, ${(x('arcs') / x('jobs') * 100).toFixed(0)} % with a ring, ${x('hits').toFixed(0)} perfect, tips $${Math.round(x('tips')).toLocaleString('en')}` : ''}  (${r.map((q) => Math.round(q.sum / 1000) + 'K').join(', ')})`);
    }
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
