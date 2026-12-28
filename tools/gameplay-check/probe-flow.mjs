// Late garage with the working test player: when does it stand still, does it end by itself, and can a person get out? (from the root of the worktree, 20 to 75 s)
//   SEED=n node --no-warnings tools/gameplay-check/probe-flow.mjs            25 minutes: every pause over 30 s and the last finished car
//   HOW=E SEED=n AT=440 node --no-warnings tools/gameplay-check/probe-flow.mjs   at second AT the stick is held for 3 s (N NE E SE S SW W NW, off = hands off), then 60 s hands off
import { pathToFileURL } from 'node:url';
const R = process.cwd() + '/tools/gameplay-check/'; const im = (p) => import(pathToFileURL(R + p).href);
let s = 20261224 + (+process.env.SEED || 0);
Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { bootGame, src } = await im('lib/world.mjs'), { createBot } = await im('lib/bot.mjs'), { stageSave } = await im('checks/specials.mjs');
const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9;
const G = await bootGame(await stageSave('late')), bot = createBot(G, { work: true, turn: 0.7 }), P = G.ctx.player; let n = 0, last = 0, out = [], shown = 0;
G.events.on('car:repaired', (e) => { if (e.facility === 'garage') { if (G.time - last > 30) out.push(`gap ${last.toFixed(0)}..${G.time.toFixed(0)} = ${(G.time - last).toFixed(0)} s`); n++; last = G.time; } });
G.ctx.player.teleport(0, 2.4); const T0 = Date.now();

const cars = () => G.ctx.cars.list.filter((c) => c.pos.z < 9 && Math.abs(c.pos.x) < 10).map((c) => `${c.mode} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`).join(' | ');
const how = process.env.HOW, dirs = { E: [1, 0], NE: [0.7, -0.7], N: [0, -1], NW: [-0.7, -0.7], W: [-1, 0], SW: [-0.7, 0.7], S: [0, 1], SE: [0.7, 0.7] };
if (how) {
  while (G.time < +(process.env.AT || 440)) G.step(1, 1 / 30, bot.step);
  const n0 = n, x = P.pos.x, z = P.pos.z; console.log(`HOW ${how}: player ${P.mode} ${x.toFixed(1)},${z.toFixed(1)}, last car finished at ${last.toFixed(0)} | ${cars()}`);
  if (dirs[how]) { [G.stick.x, G.stick.z] = dirs[how]; G.stick.mag = 1; G.step(3, 1 / 30); console.log(`  3 s of stick: ${Math.hypot(P.pos.x - x, P.pos.z - z).toFixed(2)} m to ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}`); }
  G.stick.x = G.stick.z = G.stick.mag = 0; G.step(60, 1 / 30); console.log(`  60 s hands off: ${n - n0} cars finished, player ${P.mode} | ${cars()}`);
} else {
  while (G.time < 1500 && Date.now() - T0 < 80000) { G.step(1, 1 / 30, bot.step); if (G.time - last > 50 && !shown) { shown = 1; console.log(`stands since ${last.toFixed(0)}: player ${P.mode} ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)} bot ${bot.mode} stick ${G.stick.x.toFixed(1)},${G.stick.z.toFixed(1)} | ${cars()}`); } }
  console.log(`seed ${process.env.SEED || 0}: ${G.time.toFixed(0)} s, ${n} cars, last finished at ${last.toFixed(0)} | ${out.join(', ') || 'no other pause over 30 s'}`);
}
process.exit(0);
