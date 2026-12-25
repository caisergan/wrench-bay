// Perfect turn (src/game/turn.js): what a hit gives, that nobody who stands still or misses loses anything, where there is no ring.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { stageSave } from './specials.mjs';

async function load(G, save) {
  const s = typeof save === 'string' ? await stageSave(save) : save;
  for (const k in G.state) delete G.state[k];
  localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2);
}
/** A car with these jobs on lift 2, every part there, the player on its mat, nobody else works. */
function atMat(G, problems, special = null) {
  const w = G.ctx, cars = w.cars, L = w.lifts.list[1];
  cars.paused = true; for (const c of cars.list.slice()) cars.remove(c);
  for (const m of w.staff.mechanics) m.update = () => {};
  const c = cars.spawn({ problems, vip: false, type: 'sedan' }, true); cars.leaveLane(c); c.special = special; c.pos.set(L.x, 0, L.z + 1); L.capture(c, 'valet', null);
  G.step(1.2); for (const j of c.jobs) j.state = 'ready'; stand(G); return c;
}
const stand = (G) => { const w = G.ctx.lifts.list[1].workPos; G.ctx.player.teleport(w.x + 0.2, w.z); };
const DT = 1 / 60;
/** Work until the ring's end is at this place of the zone (0 = its start, 1 = its end), then walk off the mat. */
function leaveAt(G, where) {
  const T = G.ctx.turn; let hit = null; const off = G.events.on('turn:perfect', (e) => { hit = e; });
  G.step(8, DT, () => { const n = T.now; return !!n && !n.lost && n.k >= n.from + (n.to - n.from) * where; });
  const k = T.now?.k; G.stick.z = -1; G.stick.mag = 1; G.step(0.3, DT); G.stick.z = 0; G.stick.mag = 0; off();
  return { hit, k };
}

export async function perfectTurn(t) {
  const { TURN } = await src('config.js');
  const save = await stageSave('garage'); for (const k in save.upgrades) save.upgrades[k] = 1;
  const G = await bootGame(save), T = () => G.ctx.turn, pile = () => { const p = G.ctx.lifts.list[1].pile; return p.amount + p.incoming; };
  // ---- a hit
  let c = atMat(G, ['engine', 'engine']), money = pile(), r = leaveAt(G, 0.5);
  t.ok('a hit finishes the job at once', !!r.hit && c.jobs[0].state === 'done' && c.jobs[1].state !== 'done' && r.k < 0.97, `left at ${r.k?.toFixed(2)}, jobs ${c.jobs.map((j) => j.state)}`);
  t.ok('it is work by the own hand and pays a small tip', c.handJobs === 1 && r.hit?.tip > 0 && pile() - money === r.hit.tip, `tip ${r.hit?.tip}, pile +${pile() - money}`);
  t.ok('the first one gives one hint, ever', G.state.specials.hints.turn === 1);
  // ---- standing still costs and gives nothing; the ring changes no time
  const time = (zone) => { c = atMat(G, ['engine']); if (!zone) c.jobs[0].turn = null; let n = 0; G.step(8, DT, () => { n++; return c.jobs[0].state === 'done'; }); return n * DT; };
  const a = time(true), b = time(false);
  t.ok('standing still takes exactly as long as without a ring', Math.abs(a - b) < DT * 1.5 && T().row === 0, `${a.toFixed(3)} s and ${b.toFixed(3)} s`);
  // ---- too early, too late: a pause as ever
  c = atMat(G, ['engine', 'engine']); c.jobs[0].turn = { from: 0.7, to: 0.84, late: 0.02, hard: false, lost: false }; r = leaveAt(G, -0.6); const k0 = c.jobs[0].progress; G.step(1.5, DT);
  t.ok('too early: the job waits where it was', !r.hit && c.jobs[0].state === 'ready' && c.jobs[0].progress === k0 && k0 > 0.5, k0.toFixed(2));
  stand(G); G.step(0.4, DT); const n0 = T().now; t.ok('... its stretch is gone, and it can be finished', n0?.lost === true && (G.step(4, DT), c.jobs[0].state === 'done'));
  c = atMat(G, ['engine', 'engine']); G.step(8, DT, () => !!T().now?.lost); r = leaveAt(G, 9);
  t.ok('too late: no prize, nothing lost', !r.hit && ['ready', 'done'].includes(c.jobs[0].state));
  c = atMat(G, ['engine']); G.step(0.5, DT); G.stick.z = -1; G.stick.mag = 1; G.step(0.12, DT); G.stick.mag = G.stick.z = 0; stand(G); G.step(0.3, DT);
  t.ok('leaving in the first half keeps the stretch', T().now && !T().now.lost, JSON.stringify(T().now));
  // ---- in a row
  T().reset(); const sizes = [], tips = [];
  for (let i = 0; i < 5; i++) { c = atMat(G, ['engine']); G.step(0.4, DT); const n = T().now; sizes.push(+(n.to - n.from).toFixed(3)); tips.push(leaveAt(G, 0.5).hit?.tip || 0); }
  t.ok('after three in a row: narrower and twice the tip', sizes.slice(0, 3).every((s) => s === TURN.arc) && sizes[3] === TURN.narrow && sizes[4] === TURN.narrow && Math.abs(tips[3] / tips[2] - TURN.tipRow / TURN.tip) < 0.2, `${sizes} tips ${tips}`);
  c = atMat(G, ['engine']); G.step(6, DT); t.ok('letting one go by ends the row', T().row === 0);
  // ---- where there is none
  const none = (name, p, sp, prep) => { prep?.(); c = atMat(G, p, sp); let seen = false; G.step(4, DT, () => { if (T().now) seen = true; }); t.ok('no ring ' + name, !seen && c.finished, c.jobs.map((j) => j.state).join()); };
  none('on an express job', ['engine'], 'express');
  none('on a job under 0.9 s', ['tire'], null, () => { G.state.upgrades.repair = 8; });
  G.state.upgrades.repair = 1; const first = await stageSave('garage'); first.unlocked = first.unlocked.slice(0, 2); first.stats.unlocks = 2; await load(G, first);
  none('in the first steps', ['tire', 'oil']);
}

/** What it is worth to somebody who tries every one and hits 70 %. Tips are counted, so chance hides nothing; the time saved comes on top. */
export async function perfectPay(t) {
  const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9;
  const G = await bootGame(await stageSave('garage')), share = {};
  for (const st of ['early', 'garage', 'late']) {
    await load(G, st); const bot = createBot(G, { work: true, turn: 0.7 }); let sum = 0, tips = 0;
    const offs = [G.events.on('car:repaired', (e) => { if (e.facility === 'garage') sum += e.total; }), G.events.on('turn:perfect', (e) => { tips += e.tip; })];
    G.ctx.player.teleport(0, 2.4); G.step(st === 'early' ? 1500 : 420, 1 / 30, bot.step);      // early: a hit is a big share of the income, 7 minutes gave 3 to 13 % by chance (nine long runs: 5.8 % on average)
    offs.forEach((f) => f());
    const n = G.ctx.turn.counts; share[st] = { tips: tips / sum * 100, rings: n.arcs / n.jobs * 100, hits: n.hits };
  }
  const say = Object.entries(share).map(([k, v]) => `${k}: +${v.tips.toFixed(1)} % in tips, a ring on ${v.rings.toFixed(0)} % of the jobs, ${v.hits} hits`).join('; ');
  t.ok('skill pays, but not much: under 9 % at every stage', Object.values(share).every((v) => v.tips < 9), say);
  t.ok('most jobs of a young garage have a ring', share.early.rings > 70 && share.early.hits > 5, say);
}
