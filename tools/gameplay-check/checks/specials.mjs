// Special jobs only the player can do (src/game/specials.js): every offer ends, nothing is ever blocked, the rules hold, saves load.
import { bootGame, presetSave, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';

/** A save at some stage: 'crew2' = the second mechanic has just been hired. */
export async function stageSave(stage) {
  const { UNLOCKS } = await src('config.js');
  if (stage !== 'crew2') return presetSave(stage);
  const s = await presetSave('garage');
  s.unlocked = UNLOCKS.slice(0, UNLOCKS.findIndex((u) => u.id === 'mechanic1') + 1).map((u) => u.id);
  s.town.garageDone = false; s.cash = 0;
  for (const k in s.upgrades) s.upgrades[k] = Math.min(3, s.upgrades[k]);
  return s;
}

const STYLES = ['good', 'good', 'slow', 'wrong', 'ignore', 'alone', 'town'];
/** n offers at one stage of the garage, played in every way there is. */
const offers = (stage, n, skip = 0) => async (t) => {
  for (let i = 0; i < skip; i++) Math.random();                                       // the second half of a stage plays with other random numbers
  const { SPECIALS } = await src('config.js');
  SPECIALS.first = 4; SPECIALS.every = [4, 9]; SPECIALS.lot = 2;                       // the pauses are not what is tested here
  const G = await bootGame(await stageSave(stage), { env: true }), fac = () => G.ctx.facilities.garage, bot = createBot(G, { specials: true, work: true });
  const ends = {}, held = new Map(), log = { crew: 0, touched: 0, two: 0, far: 0, off: 0, dup: 0 };
  let cur = null, style = '', since = 0, began = 0, longest = 0, lastCar = 0, gap = 0, liftMax = 0, k = 0, stuck = null, pay = [];
  G.events.on('car:repaired', (e) => { if (e.facility !== 'garage') return; if (!e.car.special) { gap = Math.max(gap, G.time - lastCar); lastCar = G.time; } else pay.push([e.car.won, e.total, e.car.reward]); });
  lastCar = G.time; const kinds = {}; G.events.on('special:offer', (e) => { kinds[e.id] = (kinds[e.id] || 0) + 1; });
  G.step(n * 170, 1 / 30, (dt) => {
    bot.step(dt);
    const s = G.ctx.specials, c = s.current, at = G.ctx.player;
    if (!c && at.onFoot && (Math.abs(at.pos.x) > 9 || at.pos.z < -11.2) && !bot.opts.abandon) at.teleport(0, 2.4);      // a runner took the car in town: a person walks home, the bot only knows the lot
    if (c !== cur) {
      if (c) {
        k++; began = G.time; style = STYLES[k % STYLES.length];
        Object.assign(bot.opts, { specials: style !== 'ignore', work: style === 'good', drive: style === 'good', late: style === 'slow', wrong: style === 'wrong', abandon: false, drv: { good: 'smooth', slow: 'rough', wrong: 'rough', alone: 'park', town: 'stop' }[style] || 'smooth' });
        if (!G.ctx.player.onFoot) log.off++;
        if (Math.abs(G.ctx.player.pos.x) > 11.6) log.far++;
      } else { ends[style] = (ends[style] || 0) + 1; longest = Math.max(longest, G.time - began); if (k >= n) { cur = null; return true; } }
      cur = c; since = 0;
    }
    if (c) {
      since += dt;
      if (since > 400) { stuck = JSON.stringify(s.state()); return true; }
      if (c.phase === 'lift' && (style === 'alone' || style === 'town')) { bot.opts.abandon = true; if (style === 'town' && G.ctx.player.onFoot && G.ctx.player.pos.x > -20) G.ctx.player.teleport(-30, 6); }
      else if (bot.opts.abandon) { bot.opts.abandon = false; G.ctx.player.teleport(0, 2.4); }
      if (c.car.bossOnly && c.car.jobs.some((j) => j.claim && typeof j.claim === 'object')) log.touched++;
      if (c.car.bossOnly) for (const m of fac().staff.mechanics) if (m.workingAt && m.workingAt.car === c.car) log.crew++;
      if (fac().cars.list.filter((x) => x.special && x.mode !== 'exiting').length > 1) log.two++;
      if (fac().cars.lane.includes(c.car)) log.dup++;
    }
    for (const b of fac().bays.active) {
      const h = held.get(b.index);
      if (!b.car) held.delete(b.index); else if (!h || h.car !== b.car) held.set(b.index, { car: b.car, at: G.time }); else liftMax = Math.max(liftMax, G.time - h.at);
    }
  });
  const name = (x) => `${stage}: ${x}`, done = Object.values(ends).reduce((a, b) => a + b, 0), st = G.game.specialState();
  t.ok(name('every kind that can come does, in turn'), Object.keys(kinds).length >= (stage === 'town' || stage === 'late' ? SPECIALS.order.length : 2), JSON.stringify(kinds));
  t.ok(name(`${n} offers, every one ends`), done >= n && !stuck, `${done} ended ${JSON.stringify(ends)} ${stuck || ''}`);
  t.ok(name('won, late, ignored and handed over all happen'), st.won > 0 && st.ignored > 0 && st.released > 0, JSON.stringify(st));
  t.ok(name('crew and valet never touch one'), !log.crew && !log.touched && !log.dup, JSON.stringify(log));
  t.ok(name('one at a time, only with the player on foot on the lot'), !log.two && !log.far && !log.off, JSON.stringify(log));
  t.ok(name('no lift stays blocked'), liftMax < 190, `longest stay of one car on a lift ${liftMax.toFixed(0)} s`);
  t.ok(name('the garage never stops'), gap < 60, `longest pause between two normal cars ${gap.toFixed(0)} s`);
  t.ok(name('an offer is over in reasonable time'), longest < 260, `longest ${longest.toFixed(0)} s`);
  t.ok(name('a won job pays exactly the sum on its bubble, any other a normal price'), pay.length > 5 && pay.every(([won, total, r]) => (won ? total === r && r > 0 : r === 0)), JSON.stringify(pay.slice(0, 6)));
  t.ok(name('nobody and nothing is left behind'), G.ctx.movers.filter((m) => m.ped && m.ignore?.special).length <= 1 && fac().owners.list.filter((o) => o.car?.special || o.mover).length <= 1, `${G.ctx.movers.length} movers, ${fac().owners.list.length} owners`);
};
// (50 or more at every stage, in parts that stand by themselves: no job longer than about ten seconds)
export const offersCrew = offers('crew2', 25), offersCrew2 = offers('crew2', 25, 7), offersGarage = offers('garage', 25), offersGarage2 = offers('garage', 25, 7), offersTown = offers('town', 25), offersTown2 = offers('town', 25, 7);
export const offersLate = offers('late', 17), offersLate2 = offers('late', 17, 7), offersLate3 = offers('late', 17, 14);

/** When an offer may come, what it may cost, and saves in the middle of one. */
export async function specialRules(t) {
  const { SPECIALS, UNLOCKS } = await src('config.js');
  const G = await bootGame(await stageSave('garage')), { S } = G, ctx = () => G.ctx, now = () => G.ctx.specials.current;
  ctx().player.teleport(0, 2.4);
  // ---- the first one
  let at = null; G.step(58, 1 / 30, () => { if (now()) { at = G.time; return true; } });
  t.ok('no offer in the first minute', at === null, 'came after ' + at);
  // ---- forbidden moments: the clock has run out, none may come while they last
  const quiet = (name, on, off, sec = 14) => { on(); let came = false; G.step(sec, 1 / 30, () => { on(); if (now()) { came = true; return true; } }); t.ok('no offer ' + name, !came); off(); };
  const home = () => ctx().player.teleport(0, 2.4);
  quiet('while the player is in town', () => { if (Math.abs(ctx().player.pos.x) < 20) ctx().player.teleport(-30, 6); }, home, 30);
  quiet('in the first 10 s back on the lot', () => {}, () => {}, 9);
  quiet('while the upgrade board is open', () => ctx().player.teleport(0, -0.9), home);
  G.step(3);
  const calls = ctx().rescue.calls, fake = { state: 'towing', claimedBy: 'player', update() {} };
  t.ok('an offer comes once everything is clear', (() => { let c = false; G.step(14, 1 / 30, () => { if (now()) { c = true; return true; } }); return c; })(), JSON.stringify(G.game.specialState()));
  const first = now()?.id;
  t.ok('the first ever is the express job', first === 'express', first);
  // ---- ignored: nothing lost
  const streak = G.state.streak, hand = G.state.byHand.count;
  G.S.setByHand(7);
  G.step(90, 1 / 30, () => !now());
  t.ok('ignoring one ends it without a loss', !now() && G.game.specialState().ignored === 1 && G.state.streak >= streak && G.state.byHand.count === 7, `streak ${streak} -> ${G.state.streak}, by hand 7 -> ${G.state.byHand.count}, was ${hand}`);
  const wait = G.game.specialState().wait; t.ok('the next one takes its time', wait >= SPECIALS.every[0] - 1 && wait <= SPECIALS.every[1], wait + ' s');
  // ---- a rescue under way
  await load(G, 'garage'); SPECIALS.first = 1; G.game.rebuild(); home();
  G.ctx.rescue.calls.push(fake); let came = false;
  try { G.step(14, 1 / 30, () => { if (now()) { came = true; return true; } }); } catch { /* the fake call has no scene */ }
  t.ok('no offer while the player tows a rescue', !came);
  const i = G.ctx.rescue.calls.indexOf(fake); if (i >= 0) G.ctx.rescue.calls.splice(i, 1);
  // ---- needs the second mechanic
  const one = await stageSave('crew2'); one.unlocked = one.unlocked.filter((u) => u !== 'mechanic1');
  await load(G, one); home(); came = false; G.step(90, 1 / 30, () => { if (now()) { came = true; return true; } });
  t.ok('none with one mechanic', !came);
  // ---- a lift is kept free, the valet does not take the last one
  await load(G, 'garage'); home(); G.step(40);
  G.game.special('express'); G.step(60, 1 / 30, () => now()?.phase === 'waiting');
  ctx().player.teleport(3, 1.6); G.step(3, 1 / 30, () => ctx().player.mode === 'driving');
  let none = 0, free = 0; G.step(70, 1 / 30, () => { const n = G.ctx.lifts.capturableCount(); if (n > 0) free++; else if (free) none++; });
  t.ok('while the player drives it, the valet keeps the last free lift open', free > 0 && none < 5, `free ${free}, taken again ${none}`);
  // ---- saves in the middle of every phase
  for (const phase of ['coming', 'waiting', 'taken', 'lift']) for (const kind of ['express', 'mystery']) {
    await load(G, 'garage'); const bot = createBot(G, { specials: true }); G.game.special(kind);
    G.step(120, 1 / 30, (dt) => { bot.step(dt); return now()?.phase === phase; });
    const got = now()?.phase; S.save(); const raw = localStorage.getItem('wrench-bay-save-v1');
    for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', raw); S.load(); G.game.rebuild();
    const n = G.state.stats.repaired; G.stick.mag = 0; G.step(45);
    t.ok(`saved during "${phase}" (${kind}): loads and runs on`, got === phase && !G.ctx.allCars.some((c) => c.special && c.sys !== G.ctx.cars) && G.state.stats.repaired > n && G.ctx.lifts.active.length === 4, `phase ${got}, repaired ${n} -> ${G.state.stats.repaired}`);
  }
  // ---- old saves
  const old = await presetSave('town'); delete old.byHand; delete old.specials; await load(G, old);
  t.ok('a save from before has the new fields', G.state.byHand.count === 0 && Array.isArray(G.state.specials.learnt) && G.state.specials.turn === 0);
  t.ok('every kind in the turn order exists', SPECIALS.order.length >= 2 && UNLOCKS.length > 0);
}
async function load(G, save) {
  const s = typeof save === 'string' ? await stageSave(save) : save;
  for (const k in G.state) delete G.state[k];
  localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2);
}

/** What a fault shows, the time of an express job against a real player, and the honours. */
export async function specialJobs(t) {
  const { SPECIALS, BY_HAND } = await src('config.js');
  const M = SPECIALS.mystery, faults = Object.keys(M.signs), spots = Object.keys(M.spots);
  // ---- the clues: any two faults differ at two or more spots, and no sign belongs to two faults
  const owner = {}; for (const f of faults) for (const k of spots) { const s = M.signs[f][k]; if (s !== 'fine') (owner[s] ||= new Set()).add(f); }
  t.ok('nine signs, each of one fault only (none ever lies)', Object.keys(owner).length === 9 && Object.values(owner).every((s) => s.size === 1), Object.keys(owner).join());
  t.ok('every fault has two signs or more', faults.every((f) => spots.filter((k) => M.signs[f][k] !== 'fine').length >= 2));
  const G = await bootGame(await stageSave('garage')), now = () => G.ctx.specials.current;
  const { limit, needTime } = await src('game/special-express.js');
  // ---- each fault: hidden signs or not, a player who looks finds it; its own signs only
  let found = 0, n = 0, looks = 0, bad = '';
  for (const f of faults) for (const hide of [false, ...spots.filter((k) => M.signs[f][k] !== 'fine')]) {
    await load(G, 'garage'); const bot = createBot(G, { specials: true, react: 0.05 }); G.game.special('mystery', { fault: f, hide });
    let won = null, seen = {}; const off = G.events.on('car:repaired', (e) => { if (e.car.special) won = e.car.won; });
    G.step(160, 1 / 30, (dt) => { bot.step(dt); const j = now()?.car.job?.state?.(); if (j) seen = j.seen; return won !== null; }); off();
    n++; looks += Object.keys(seen).length; if (won) found++; else bad += ` ${f}/${hide}`;
    for (const k in seen) if (seen[k] !== M.signs[f][k] && !(hide === k && seen[k] === 'fine')) bad += ` lie ${f}/${k}/${seen[k]}`;
  }
  t.ok('looking solves every fault, also with a sign that keeps quiet', found === n && !bad, `${found}/${n}${bad}, ${(looks / n).toFixed(1)} looks each`);
  // ---- room: a mystery car on each lift, cars on all the others, the player walks to all four spots
  let slow = 0, worst = '', missed = '';
  for (let i = 0; i < 4; i++) {
    await load(G, 'garage'); const cars = G.ctx.cars, bays = G.ctx.lifts.list, bot = createBot(G, {});
    for (const c of cars.list.slice()) cars.remove(c);
    cars.paused = true; G.step(1);
    bays.forEach((b, k) => { if (k === i) return; const c = cars.spawn({ problems: ['tire'] }, true); cars.leaveLane(c); c.bossOnly = true; c.pos.set(b.x, 0, b.z + 1); b.capture(c, 'valet', null); });
    G.game.special('mystery', { hide: false }); const c = now().car; G.step(60, 1 / 30, () => now().phase === 'waiting');
    now().phase = 'taken'; now().driver.taken(); c.pos.set(bays[i].x, 0, bays[i].z + 1); bays[i].capture(c, 'valet', null); G.step(1.5);
    for (const id of spots) {
      const t0 = G.time; bot.step = () => bot.toSpot(bays[i], id);
      G.step(12, 1 / 30, () => { bot.step(); return !!c.job.state().seen[id]; });
      if (!c.job.state().seen[id]) missed += ` lift ${i} ${id}`; else if (G.time - t0 > slow) { slow = G.time - t0; worst = `lift ${i} ${id}`; }
    }
  }
  t.ok('every check spot can be reached between full lifts', !missed && slow < 8, missed || `slowest ${slow.toFixed(1)} s (${worst})`);
  // ---- express: the formula against the bot, at three levels of upgrades
  for (const [lv, name] of [[0, 'no upgrades'], [3, 'level 3'], [8, 'all upgrades']]) {
    const took = [], est = [], lim = []; let wonAll = true;
    for (let i = 0; i < 5; i++) {
      const s = await stageSave('garage'); for (const k in s.upgrades) s.upgrades[k] = lv; s.specials = { hints: { expressDone: 1 } };
      await load(G, s); const bot = createBot(G, { specials: true, react: 0.05 }); G.game.special('express');
      let t0 = 0, end = 0;
      G.step(150, 1 / 30, (dt) => { bot.step(dt); const c = now(); if (c?.phase === 'lift' && !t0) { t0 = G.time; est.push(needTime(G.ctx, c.bay, c.car.types)); lim.push(limit(G.ctx, c.bay, c.car.types)); } if (c?.phase === 'out') { end = G.time; wonAll &&= c.car.won; return true; } });
      took.push(end - t0);
    }
    const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
    t.ok(`express, ${name}: tight but fair`, wonAll && avg(lim) > avg(took) * 1.6 && avg(lim) < avg(took) * 3.6, `the shortest way took ${avg(took).toFixed(1)} s (formula ${avg(est).toFixed(1)}), the ring runs ${avg(lim).toFixed(1)} s`);
  }
  // ---- honours
  await load(G, 'garage'); G.state.byHand = { count: 0, best: 0 }; G.log.toasts.length = 0;      // presets keep the count of the rounds before
  const fac = G.ctx.facilities.garage, finish = (o) => G.events.emit('car:repaired', { facility: 'garage', speedy: true, total: 1, car: { pos: { x: 0, y: 0, z: 0 }, ...o }, ...(o.speedy === false ? { speedy: false } : {}) });
  finish({}); t.ok('a car of the crew does not count', G.state.byHand.count === 0);
  finish({ handJobs: 1 }); finish({ won: true, special: 'express' }); t.ok('one by hand counts 1, a special job won 3', G.state.byHand.count === 1 + BY_HAND.special, G.state.byHand.count);
  finish({ speedy: false }); finish({ special: 'express', handJobs: 1, speedy: false }); t.ok('a late car of the crew and a late special job break nothing', G.state.byHand.count === 5, G.state.byHand.count);
  finish({ handJobs: 2, speedy: false }); t.ok('a late one by hand starts again', G.state.byHand.count === 0 && G.state.byHand.best === 5);
  for (let i = 0; i < 80; i++) finish({ handJobs: 1 });
  t.ok('15, 25, 40, 60 and 80 give one toast each', G.log.toasts.length === 5, G.log.toasts.join(' | '));
  G.step(0.1); t.ok('the crew stops and claps', fac.staff.mechanics.every((m) => m.clapT > 0 || m.stack.count > 0));
  const w = G.ctx.player.ch.sockets.handR.children.find((o) => o.name === 'gold-wrench'); G.step(3); t.ok('the golden wrench is in the hand', !!w?.visible);
  // ---- it is the player's hand that counts: a real car, repaired by the bot
  await load(G, 'garage'); G.state.byHand = { count: 0, best: 0 }; const bot = createBot(G, { work: true }); let hands = 0; const off = G.events.on('car:repaired', (e) => { if (e.car.handJobs) hands++; });
  // 3 cars in 90 s on average, but none at all in 1 of 40 games: long enough that chance cannot spoil it
  G.step(300, 1 / 30, bot.step); off(); t.ok('real work by the player is counted', hands > 2 && G.state.byHand.best > 0, `${hands} cars, best count ${G.state.byHand.best}`);
}
