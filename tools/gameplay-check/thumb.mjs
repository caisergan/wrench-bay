// How does pushing feel under a thumb? A person's stick instead of the bot's: decides every 0.15 s, 0.25 s late, a few degrees off, heads
// straight for the nearest free lift and goes round what is in the way only after leaning against it. node tools/gameplay-check/thumb.mjs [runs]
// One process per car and lane, four at a time.
// Prints per car and lane: seconds from the first shove to the lift, seconds leaning against something, how often it got nowhere in 60 s.
import { bootGame, presetSave } from './lib/world.mjs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const CELLS = ['bubble', 'surfvan', 'finback'].flatMap((id) => [[id, false], [id, true]]);
if (process.argv[2] !== '--one') {
  const todo = CELLS.slice(), runs = process.argv[2] || '4';
  const next = () => { const c = todo.shift(); if (c) fork(fileURLToPath(import.meta.url), ['--one', c[0], c[1] ? 'full' : '', runs]).on('exit', next); };
  for (let i = 0; i < 4; i++) next();
} else {
const RUNS = +process.argv[5], idle = (G) => { G.stick.x = G.stick.z = G.stick.mag = 0; };
{
  const id = process.argv[3], full = process.argv[4] === 'full';
  const T = [], S = [], why = []; let lost = 0;
  for (let run = 0; run < RUNS; run++) {
    let s = run * 7919 + 11; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const save = await presetSave('late'); save.cash = 1e5;
    save.town.classics = []; save.town.show = save.town.yard = null; save.town.vehicles = {}; delete save.town.props.showroom;
    save.town.project = { uid: 1, id, hex: 1, at: 'lot', jobs: ['tire', 'oil'].map((t) => ({ t, s: 0 })), runs: false, paint: null, cans: 0, gloss: null, done: false };
    if (full) save.unlocked = save.unlocked.filter((u) => !/valet/.test(u));                       // nobody parks the customers' cars: the lane is full
    const G = await bootGame(save), P = G.ctx.project, me = G.ctx.player, LOT = G.C.PROJECT.lot;
    me.teleport(LOT.x - 2.4, LOT.z); G.step(full ? 26 : 8, 1 / 15, () => idle(G)); me.teleport(LOT.x - 2.5, LOT.z);
    const q = []; let t = 0, stuck = 0, lean = 0, think = 0, round = 0, side = -1, way = null;
    G.step(60, 1 / 30, (dt) => {
      const c = P.car; if (!c || c.lift) return true;
      if (me.car === c) t += dt;
      if ((think -= dt) <= 0) {
        think = 0.15;
        let to = { x: c.pos.x, z: c.pos.z };                                  // up to the car first
        if (me.car === c) {
          const free = G.ctx.facilities.garage.bays.list.filter((l) => l?.canCapture).sort((a, b) => Math.hypot(a.x - c.pos.x, a.z - c.pos.z) - Math.hypot(b.x - c.pos.x, b.z - c.pos.z))[0];
          if (!free) to = { x: c.pos.x, z: c.pos.z }; else to = c.pos.z > 4.5 ? { x: free.x, z: 3 } : free;
          if (round > 0) { round -= 0.15; to = way; }
          else if (lean > 0.7) { lean = 0; round = 2.2; side = c.pos.x < -4 || side < 0 ? -1 : 1; way = { x: Math.max(-9.6, c.pos.x + side * 4), z: c.pos.z + 0.3 }; if (c.pos.x < -8.6) way = { x: -9.8, z: 4.5 }; }
        }
        const p = me.car ? c.pos : me.pos, a = Math.atan2(to.x - p.x, to.z - p.z) + (Math.random() - 0.5) * 0.28;
        q.push({ at: 0.25, x: Math.sin(a), z: Math.cos(a), mag: Math.hypot(to.x - p.x, to.z - p.z) < 0.15 ? 0 : 1 });
      }
      for (const k of q) k.at -= dt; while (q.length && q[0].at <= 0) Object.assign(G.stick, q.shift());
      if (me.car === c && G.stick.mag > 0.5 && Math.abs(c.speed) < 0.3) { lean += dt; stuck += dt; } else lean = Math.max(0, lean - dt * 2);
      return false;
    });
    if (P.car?.lift) { T.push(t); S.push(stuck); } else { lost++; const F = G.ctx.facilities.garage; why.push(`${G.ctx.project.state().next}; free lifts ${F.bays.list.filter((l) => l?.canCapture).length}, car ${P.car?.mode} at ${P.car?.pos.x.toFixed(1)} ${P.car?.pos.z.toFixed(1)}, player ${me.mode} ${me.pos.x.toFixed(1)} ${me.pos.z.toFixed(1)}`); }
  }
  const mean = (l) => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) : '-');
  console.log(`${id.padEnd(8)} ${full ? 'lane full ' : 'crew parks'}  ${mean(T)} s on average, longest ${T.length ? Math.max(...T).toFixed(1) : '-'} s, leaning ${mean(S)} s, lost ${lost} of ${RUNS} ${why.join(' | ')}`);
}
process.exit(0);
}
