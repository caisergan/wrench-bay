// What is a project car worth? Income a minute of an active player without one, and what one project brings a minute, at four stages.
//   node tools/gameplay-check/project-income.mjs [stage:car ...]     four processes (WORKERS=2: fewer), about half a minute
//   STUCK=9 node ... yard:bubble     only looks whether somebody gets stuck: nine other seeds a stage, without the measurement before it
// Without arguments it also works out how long it is from "garage complete" to the ferry with and without projects (pace.mjs).
// Per run: 4.5 minutes of work without a project (all workshops, the bot parks and repairs), then one project from the pad to the sale.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const HUMAN = 1.8;                // people walk, steer and look: this much longer than the bot (special jobs measured 1.7)
/** Stages on the way: what a player owns when each classic comes into reach. */
const STAGES = {
  yard: { props: { tow: 1, wash: 1, lounge: 1, paint: 1, junkyard: 1 }, fame: 6, up: 4, pro: 0, chain: 4, managers: [] },
  mid: { props: { tow: 2, wash: 2, lounge: 1, paint: 1, junkyard: 1 }, fame: 8, up: 6, pro: 2, chain: 7, managers: ['garage'] },
  show: { props: { tow: 2, wash: 3, lounge: 2, paint: 1, junkyard: 1, showroom: 1 }, fame: 11, up: 7, pro: 3, chain: 99, managers: ['garage', 'paint'] },
  late: { props: { tow: 3, wash: 3, lounge: 2, paint: 1, junkyard: 1, showroom: 1 }, fame: 17, up: 9, pro: 5, chain: 99, managers: ['garage', 'paint'] },
  max: { props: { tow: 3, wash: 3, lounge: 2, paint: 1, junkyard: 1, showroom: 1 }, fame: 23, up: 99, pro: 99, chain: 99, managers: ['garage', 'paint'] },
};
const PLAN = ['yard:bubble', 'yard:woody', 'mid:surfvan', 'show:hotrod', 'late:finback', 'max:gt'];
const args = process.argv.slice(2);
if (args[0] === '--one') {
  let s = +args[2] * 7919 + 20261224;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { bootGame, presetSave, src } = await import('./lib/world.mjs'), { createBot } = await import('./lib/bot.mjs'), { createProjectBot } = await import('./lib/project-bot.mjs');
  const [st, id] = args[1].split(':'), Q = STAGES[st], save = await presetSave('late'), C = await src('config.js');
  let xp = 0; for (let L = 0; L < Q.fame; L++) xp += Math.round(C.FAME.base * (L + 1) ** C.FAME.exp);
  Object.assign(save.town, { props: { ...Q.props }, fameXp: xp + 1, managers: Q.managers, classics: C.CLASSICS.slice(0, C.CLASSICS.findIndex((c) => c.id === id)).map((c) => c.id), unlocked: C.PAINT_UNLOCKS.slice(0, Q.chain).map((u) => u.id), yard: { stands: [{ id, hex: 0x7fa6a8 }, null, null], t: 300 } });
  for (const k in save.town.pro) save.town.pro[k] = Math.min(Q.pro, C.PRO_UPGRADES[k].max);
  for (const k in C.UPGRADES) save.upgrades[k] = Math.min(Q.up, C.UPGRADES[k].max);
  save.cash = 1e6;
  const G = await bootGame(save), garage = createBot(G, { work: true, specials: true }), sum = { v: 0 };
  G.events.on('car:repaired', (e) => { sum.v += e.total || 0; }); G.events.on('respray:done', (e) => { sum.v += e.cash || 0; });
  G.ctx.player.teleport(0, 2.4);
  G.step(40, 1 / 30, garage.step);
  const xpNow = () => G.S.state.town.fameXp; let x0 = xpNow();
  const LONG = process.env.STUCK ? 10 : 270; sum.v = 0; G.step(LONG, 1 / 30, garage.step);
  const base = sum.v / 4.5, xpMin = (xpNow() - x0) / 4.5; x0 = xpNow();
  const bot = createProjectBot(G, garage, { sell: true, paint: 'red' }); bot.want = id;
  sum.v = 0; let t = 0, value = 0, shown = null;
  G.events.on('classic:sold', (e) => { value = e.value; });
  let key = '', since = 0, look = 0, stuck = '';
  G.step(420, 1 / 30, (dt) => {
    t += dt; if (!bot.step(dt)) garage.step(dt);
    if ((look -= dt) <= 0) {                      // nothing has changed for 45 s: say where
      look = 1; const q = G.ctx.project.state(), m = G.ctx.player, k = JSON.stringify([q.next, q.haul, q.rec?.jobs, q.rec?.gloss, q.car?.mode, q.v?.mode, m.mode]);
      if (k !== key) { key = k; since = t; } else if (t - since > 45) { stuck = `${q.next} | ${q.haul || ''} car ${q.car?.mode} v ${q.v?.mode} | ${m.mode} ${m.pos.x.toFixed(1)} ${m.pos.z.toFixed(1)} carries ${m.stack.items.map((i) => i.userData.partType)} | ${bot.key} ${JSON.stringify(bot.path?.[0])}`; return true; }
    }
    const c = G.ctx.showroom?.cars[0]; if (c && !shown) { shown = t; value = G.ctx.showroom.price(c.r); }
    return value > 0;
  });
  const price = G.ctx.yard ? C.CLASSICS.find((c) => c.id === id).price : 0, minutes = t / 60 * HUMAN;
  const restore = C.FAME.xp.restore * (1 + (G.S.state.town.pro.renown | 0) * C.PRO_UPGRADES.renown.per), xpSide = (xpNow() - x0 - restore) / (t / 60);
  process.send({ base, value, price, bot: t, minutes, side: sum.v / (t / 60), xp: xpMin, xpAll: xpSide + restore / minutes, fame: Q.fame, stuck, seed: args[2] }, () => process.exit(0));
} else {
  const plan = args.length ? args : PLAN, runs = +process.env.STUCK || 2, list = plan.flatMap((k) => Array.from({ length: runs }, (_, i) => [k, i + (process.env.STUCK ? 11 : 1)])), res = {}, t0 = Date.now();
  const work = async () => { for (let j = list.shift(); j; j = list.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['--one', ...j.map(String)], { execArgv: ['--no-warnings'] }); p.on('message', (m) => { (res[j[0]] ||= []).push(m); }); p.on('exit', done); }); };
  await Promise.all(Array.from({ length: Number(process.env.WORKERS) || 4 }, work));
  const f = (n) => '$' + Math.round(n).toLocaleString('en');
  console.log('stage:car       active/min  crew alone meanwhile/min   price -> sale          one project (bot / person)   profit/min   together vs active');
  for (const k of plan) {
    const r = res[k], a = (q) => r.reduce((x, y) => x + y[q], 0) / r.length, gain = (a('value') - a('price')) / a('minutes');
    console.log(`${k.padEnd(14)} ${f(a('base')).padStart(9)}  ${f(a('side')).padStart(12)}   ${f(a('price')).padStart(9)} -> ${f(a('value')).padEnd(11)} ${a('bot').toFixed(0).padStart(4)} s / ${a('minutes').toFixed(1)} min   ${f(gain).padStart(10)}   ${((gain + a('side')) / a('base')).toFixed(2)} x${r.some((q) => !q.value) ? '  (NOT SOLD)' : ''}`);
    for (const q of r) if (q.stuck) console.log(`     stuck (seed ${q.seed}): ${q.stuck}`);
  }
  if (!args.length) (await import('./pace.mjs')).pace(plan.map((k) => { const r = res[k], a = (q) => r.reduce((x, y) => x + y[q], 0) / r.length; return { fame: r[0].fame, base: a('base'), xp: a('xp'), both: (a('value') - a('price')) / a('minutes') + a('side'), xpAll: a('xpAll') }; }));
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
