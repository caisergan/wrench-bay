// The Platinum Club (game/club*.js): stars, who brings how many, leaving and loading in every phase. The bot is lib/club-bot.mjs.
import { bootGame, presetSave } from '../lib/world.mjs';
import { createClubBot, clubSave } from '../lib/club-bot.mjs';

const ALL = ['vip_bar', 'vip_tech', 'vip_host', 'vip_bay1', 'vip_detailer', 'vip_paparazzi'];
async function boot(pieces, opts = {}) {
  const G = await bootGame(await clubSave(presetSave, pieces)), done = [], f = () => G.ctx.facilities.vip;
  for (const q of G.ctx.facilityList) q.cars.paused = true;
  G.events.on('vip:done', (e) => done.push(e));
  return { G, f, done, bot: createClubBot(G, opts) };
}
/** One car from the street until it has left again; each(car, dt) every step. away: the player stays in the garage. */
function visit({ G, f, done, bot }, { jobs = 3, type = null, away = false, each = null, max = 170 } = {}) {
  const n = done.length, car = f().cars.spawn({ jobs, type }, true), t0 = G.time; let gone = false;
  if (!away) G.ctx.player.teleport(38.4, 1.6); else { G.stick.mag = 0; G.ctx.player.teleport(0, 2.4); }
  G.step(max, 1 / 30, (dt) => { if (!away) bot.step(dt); else G.stick.mag = 0; each?.(car, dt); if (car.mode === 'gone') return (gone = true); return false; });
  return { car, gone, e: done[n], time: G.time - t0, stars: car.stars, floor: G.ctx.piles.filter((p) => p !== f().tray && p.trigger.x > 27 && p.amount > 0).length };
}
const say = (r) => `${r.e ? r.e.stars + ' stars, $' + r.e.total : 'never paid'}, ${JSON.stringify(r.stars)}, ${r.time.toFixed(0)} s, ${r.gone ? 'left' : 'STILL ' + r.car.mode}`;

/** By hand: three stars, none, one at a time; the pay grows with them. */
export async function clubStars(t) {
  const B = await boot([]), { G, f, bot } = B, tray = () => f().tray.amount, cash = () => G.state.cash;
  let c0 = cash(), r = visit(B, { type: 'limo' });
  t.ok('all by hand: three stars', r.e?.stars === 3 && r.gone, say(r));
  t.ok('... one flowing round, by hand', r.e?.flow && r.e?.byHand, JSON.stringify([r.e?.flow, r.e?.byHand]));
  t.ok('... the money goes from hand to hand, nothing on the floor', cash() - c0 === r.e?.total && !tray() && !r.floor, `cash +${cash() - c0}, tray ${tray()}, bill ${r.e?.total}`);
  const three = r;
  Object.assign(bot.opts, { bump: true, polish: false });
  r = visit(B, { type: 'limo', each: (c) => { if (c.mode === 'lift' && c.patience > 0.2) c.patience = 0.2; } });
  t.ok('bumped, slow, not polished: no star, and it still leaves with a nod and pays', r.e?.stars === 0 && r.gone && r.e.total > 0, say(r));
  t.ok('three stars pay clearly more than none', three.e.total / three.car.kinds.reduce((a, k) => a + G.C.PROBLEMS[k].price, 0) > 1.4 * r.e.total / r.car.kinds.reduce((a, k) => a + G.C.PROBLEMS[k].price, 0), `${three.e.total} and ${r.e.total}`);
  Object.assign(bot.opts, { bump: true, polish: true });
  r = visit(B, {}); t.ok('one bump: only the careful star is gone', r.stars.careful === false && r.stars.fast === true && r.stars.spotless === true, say(r));
  t.ok('nobody is left behind', !f().owners.list.length && !f().cars.list.length && f().table.phase === 'free', `${f().owners.list.length} owners, ${f().table.phase}`);
}
/** The club opens while a gold VIP is on the garage lot: it finishes there as ever, and no new one comes to the garage. */
export async function clubOpens(t) {
  const s = await presetSave('late'); delete s.town.props.vip; s.town.unlocked = s.town.unlocked.filter((id) => !id.startsWith('vip_')); s.town.managers = ['garage'];
  const G = await bootGame(s), g = G.ctx.facilities.garage; let paid = 0, seen = 0; G.ctx.player.teleport(0, 2.4);
  G.step(20); g.cars.lane.slice().forEach((c) => g.cars.remove(c));
  const vip = g.cars.spawn({ vip: true }, true); G.events.on('car:repaired', (e) => { if (e.car === vip) paid = e.total; });
  G.game.buy('vip'); G.step(12); t.ok('the club stands and is open', !!G.ctx.facilities.vip, Object.keys(G.ctx.facilities).join());
  G.step(170); t.ok('the gold VIP on the garage lot is finished there', paid > 0 && vip.mode === 'gone', `${vip.mode}, paid ${paid}`);
  for (let i = 0; i < 2000; i++) if (g.h('rollLook', {}).vip) seen++;
  t.ok('no new gold VIP in the garage lane (2000 customers)', seen === 0, `${seen}`);
}
/** Without the boss: staff bring two together, the third only by the player's hand; before they are hired cars simply wait. */
export async function clubStaff(t) {
  const B = await boot(ALL), { G, f, bot } = B;
  let r = visit(B, { away: true });
  t.ok('staff alone: two stars, never the third', r.e?.stars === 2 && r.stars.spotless === null && r.gone, say(r));
  t.ok('... the money lies on the tray', f().tray.amount === r.e?.total && !r.floor, `tray ${f().tray.amount}, bill ${r.e?.total}`);
  Object.assign(bot.opts, { drive: false, fix: false, finishOnly: true });
  r = visit(B, {});
  t.ok('the last side by hand: three stars', r.e?.stars === 3 && r.e.byHand && r.gone, say(r));
  r = visit(B, { away: true, each: (c) => { if (c.mode === 'lift' && c.patience > 0.2 && c.stars.fast === null) c.patience = 0.2; } });
  t.ok('too slow: the detailer does all four sides, so it is two again', r.stars.fast === null && r.stars.spotless === true && r.e?.stars === 2, say(r));
}
export async function clubNobody(t) {
  const B = await boot([]), { G, f } = B; G.ctx.player.teleport(0, 2.4);
  for (let i = 0; i < 4; i++) { f().cars.spawn({}, true); G.step(35); }
  const l = f().cars.lane;
  t.ok('no staff, no boss: at most two wait, nobody leaves, no sand runs', l.length === 2 && f().cars.list.length === 2 && l.every((c) => c.stars.fast === null && !c.patienceOn && !c.patienceGone), `${l.length} in the lane`);
  G.step(240);
  t.ok('... and after four minutes nobody is angry', f().owners.list.length === 2 && f().owners.list.every((o) => o.actName !== 'annoyed'), f().owners.list.map((o) => o.state + ' ' + o.actName).join());
  const r = createClubBot(G); G.ctx.player.teleport(38.4, 1.6); G.step(110, 1 / 30, r.step);
  t.ok('the boss comes back: both get their stars', B.done.length === 2 && B.done.every((e) => e.stars === 3), B.done.map((e) => e.stars).join());
}
const PHASES = [['arriving', (c) => c.mode === 'arriving' && c.pos.x > 0], ['in the lane', (c) => c.mode === 'queued'], ['at the wheel', (c) => c.mode === 'driven' && c.pos.z < 6], ['on the lift', (c) => c.mode === 'lift' && c.jobs.some((j) => j.state === 'done')],
  ['backing', (c) => c.mode === 'backing'], ['half polished', (c) => c.mode === 'table' && c.shine > 0.4], ['turning', (c, T) => T.phase === 'show'], ['goodbye', (c, T) => T.phase === 'bye']];
/** The player goes away in every phase (at the wheel: stands still there): the car leaves in the end, with staff; without, it waits for them. */
export async function clubLeave(t) {
  const B = await boot(ALL.filter((id) => id !== 'vip_paparazzi')), { G, f, bot } = B, bad = [];
  for (const [name, at] of PHASES) {
    let left = 0;
    const r = visit(B, { max: 200, each: (c) => {
      if (!left && at(c, f().table)) left = G.time;
      if (left) { G.stick.mag = 0; if (G.ctx.player.onFoot) G.ctx.player.teleport(0, 2.4); else if (G.time - left > 12) bot.step(1 / 30); }
    } });
    if (!left || !r.gone || !r.e || r.floor) bad.push(`${name}: ${say(r)}`);
  }
  t.ok('left alone in every phase: the car is finished and paid, nothing stays', !bad.length, bad.join(' | '));
  t.ok('nobody left behind', !f().owners.list.length && f().table.phase === 'free' && f().table.doorman.state === 'home', `${f().owners.list.length} owners, ${f().table.phase}, ${f().table.doorman.state}`);
}
/** Save and load in every phase: the world runs on, money on the tray is still there. */
export async function clubReload(t) {
  const B = await boot(ALL), { G, bot } = B, bad = [], f = () => G.ctx.facilities.vip;
  for (const [name, at] of PHASES) {
    for (const q of G.ctx.facilityList) q.cars.paused = true;
    let hit = false;
    const car = f().cars.spawn({ jobs: 2 }, true); G.ctx.player.teleport(38.4, 1.6);
    G.step(120, 1 / 30, (dt) => { bot.step(dt); return (hit = at(car, f().table)); });
    f().tray.add(1000); G.stick.mag = 0; G.step(1 / 30); const tray = Math.round(f().tray.amount + f().tray.incoming); G.S.save();        // (the boss may have picked up what lay there before)
    G.S.load(); G.events.emit('shop:changed'); G.step(6);
    if (!hit || !G.ctx.player.onFoot || f().table.phase !== 'free' || Math.round(f().tray.amount) !== tray || tray < 1000) bad.push(`${name}: ${hit} ${G.ctx.player.mode} ${f().table.phase} tray ${tray} -> ${f().tray.amount}`);
  }
  t.ok('a reload in every phase: runs on, the tray keeps its money', !bad.length, bad.join(' | '));
}
