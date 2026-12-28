// Finds the moment a garage stands still for good with the player at a wheel, prints the 30 seconds before it and whether a person could still steer out.
//   node --no-warnings tools/gameplay-check/probe-stuck.mjs        (from the root of the worktree, about 45 s; SEED=n = other random numbers)
import { pathToFileURL } from 'node:url';
const R = process.cwd() + '/tools/gameplay-check/';
let s = 20261224 + (+process.env.SEED || 0);
Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const im = (p) => import(pathToFileURL(R + p).href);
const { bootGame, src } = await im('lib/world.mjs'), { createBot } = await im('lib/bot.mjs'), { stageSave } = await im('checks/specials.mjs');
const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9;
const G = await bootGame(await stageSave('late')), bot = createBot(G, { work: true, turn: 0.7 }); let rep = 0;
G.events.on('car:repaired', (e) => { if (e.facility === 'garage') rep++; });
G.ctx.player.teleport(0, 2.4); 
const P = G.ctx.player; let still = 0, tr = [];
const near = () => G.ctx.cars.list.filter((c) => Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z) < 5.5).map((c) => `${c.mode}(${c.pos.x.toFixed(2)},${c.pos.z.toFixed(2)} yaw ${c.yaw.toFixed(2)} v ${(c.speed || 0).toFixed(1)} waits ${c.waits} by ${c.by?.mode || c.by?.state || c.by || '-'} type ${c.type || c.model?.type || ''})`).join(' ');
let lx = 0, lz = 0, froze = 0;
for (let i = 0; i < 2400 && !froze; i++) { G.step(0.5, 1 / 30, bot.step); const d = Math.hypot(P.pos.x - lx, P.pos.z - lz); lx = P.pos.x; lz = P.pos.z; tr.push(`${G.time.toFixed(1)} s stick ${G.stick.x.toFixed(2)},${G.stick.z.toFixed(2)} ${near()}`); if (tr.length > 60) tr.shift(); still = d < 0.02 && (P.vehicle || P.riding || P.car) ? still + 0.5 : 0; if (still > 20) froze = 1; }
console.log('frozen', froze, 'at', G.time.toFixed(0)); for (const l of tr.slice(0, 24)) console.log(l.slice(0, 900));
console.log('--- a person tries eight ways, 3 s each');
for (let k = 0; k < 8 && froze; k++) { const a = k * Math.PI / 4, x = P.pos.x, z = P.pos.z; G.stick.x = Math.sin(a); G.stick.z = Math.cos(a); G.stick.mag = 1; G.step(3, 1 / 30); console.log(`stick ${G.stick.x.toFixed(1)},${G.stick.z.toFixed(1)}: moved ${Math.hypot(P.pos.x - x, P.pos.z - z).toFixed(2)} m to ${P.pos.x.toFixed(2)},${P.pos.z.toFixed(2)} | ${near().slice(0, 420)}`); }
process.exit(0);
