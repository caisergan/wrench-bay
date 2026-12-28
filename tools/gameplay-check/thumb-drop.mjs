// How easy is it to put the wreck down in the lay-by, for a person? The same clumsy stick as in thumb.mjs (late, a few degrees off) drives the
// tow truck with the wreck on the hook from three sides, aims at the frame and stops when the wreck seems to stand in it.
//   node tools/gameplay-check/thumb-drop.mjs [runs]      one process per run, four at a time, about 25 s
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const FROM = { alley: { x: -14.6, z: 3 }, west: { x: -19, z: 12.8 }, east: { x: 17, z: 12.8 } };
if (process.argv[2] !== '--one') {
  const runs = +(process.argv[2] || 4), got = {}, todo = Object.keys(FROM).flatMap((f) => Array.from({ length: runs }, (_, r) => [f, r])); let open = todo.length;
  const next = () => { const c = todo.shift(); if (c) fork(fileURLToPath(import.meta.url), ['--one', c[0], String(c[1])]).on('message', (m) => (got[c[0]] ||= []).push(m)).on('exit', () => {
    next(); if (--open) return;
    for (const f in got) { const ok = got[f].filter((m) => m.t >= 0); console.log(`${f.padEnd(6)} down in ${(ok.reduce((a, m) => a + m.t, 0) / ok.length).toFixed(1)} s on average, longest ${Math.max(...ok.map((m) => m.t)).toFixed(1)} s, first try ${ok.filter((m) => m.tries === 1).length} of ${got[f].length}, not in 60 s: ${got[f].length - ok.length}`); }
  }); };
  for (let i = 0; i < 4; i++) next();
} else {
  const from = process.argv[3], run = +process.argv[4]; let s = run * 7919 + 5;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { bootGame, presetSave } = await import('./lib/world.mjs'), { createBot } = await import('./lib/bot.mjs'), { createProjectBot } = await import('./lib/project-bot.mjs');
  const save = await presetSave('late'); save.cash = 1e5; save.town.show = save.town.yard = null; save.town.vehicles = {};
  save.town.project = { uid: 1, id: ['bubble', 'surfvan', 'finback'][run % 3], hex: 1, at: 'kerb', jobs: [{ t: 'tire', s: 0 }], runs: false, paint: null, cans: 0, gloss: null, done: false };
  const G = await bootGame(save), P = G.ctx.project, bot = createProjectBot(G, createBot(G), {}), LOT = G.C.PROJECT.lot;
  G.step(120, 1 / 30, (dt) => { if (!bot.step(dt)) G.stick.mag = 0; return P.haul?.state === 'towing'; });
  const v = G.ctx.vehicles.get('tow'), tow = P.haul?.tow, F = FROM[from], east = from === 'east', dir = east ? -1 : 1;
  if (!tow || P.haul.state !== 'towing') { process.send({ t: -1, tries: 0 }, () => process.exit(0)); }
  v.pos.set(F.x, 0, F.z); v.yaw = from === 'alley' ? 0 : east ? -Math.PI / 2 : Math.PI / 2; v.speed = 0; tow.place?.(F.x - Math.sin(v.yaw) * 3.6, F.z - Math.cos(v.yaw) * 3.6, v.yaw);
  let t = 0, tries = 1, think = 0, stage = 0, wait = 0; const q = [];
  G.step(60, 1 / 30, (dt) => {
    t += dt; if (P.car) return true;
    if ((think -= dt) <= 0) {
      think = 0.15;
      const seen = tow.pos.x, over = Math.abs(seen - LOT.x) < 0.8, past = (seen - LOT.x) * dir > 1.6; let to, mag = 1;
      if (stage === 0) { to = { x: LOT.x - dir * 6.2, z: LOT.z }; if (Math.hypot(to.x - v.pos.x, to.z - v.pos.z) < 1.8) stage = 1; }
      if (stage === 1) { to = { x: v.pos.x + dir * 5, z: LOT.z }; mag = 0.6; if (over) { mag = 0; wait += 0.15; if (wait > 3) { stage = 2; wait = 0; tries++; } } else if (past) { stage = 2; tries++; } }
      if (stage === 2) { to = { x: LOT.x + dir * 12, z: 13 }; if (Math.hypot(to.x - v.pos.x, to.z - v.pos.z) < 2) stage = 3; }
      if (stage === 3) { to = { x: LOT.x - dir * 12, z: 13.6 }; if (Math.hypot(to.x - v.pos.x, to.z - v.pos.z) < 2) stage = 0; }
      const a = Math.atan2(to.x - v.pos.x, to.z - v.pos.z) + (Math.random() - 0.5) * 0.28;
      q.push({ at: 0.25, x: Math.sin(a), z: Math.cos(a), mag });
    }
    for (const k of q) k.at -= dt; while (q.length && q[0].at <= 0) Object.assign(G.stick, q.shift());
    return false;
  });
  process.send({ t: P.car ? t : -1, tries }, () => process.exit(0));
}
