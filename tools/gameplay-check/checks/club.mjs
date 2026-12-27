// The Platinum Club (game/club*.js): stars, who brings how many, leaving and loading in every phase. The bot is lib/club-bot.mjs.
import { bootGame, presetSave } from '../lib/world.mjs';
import { createClubBot, clubSave } from '../lib/club-bot.mjs';

const ALL = ['vip_bar', 'vip_tech', 'vip_host', 'vip_bay1', 'vip_detailer', 'vip_paparazzi'];
async function boot(pieces, opts = {}, preset = 'late', edit = null) {
  const save = await clubSave(presetSave, pieces, preset); edit?.(save);
  const G = await bootGame(save), done = [], f = () => G.ctx.facilities.vip;
  for (const q of G.ctx.facilityList) q.cars.paused = true;
  G.events.on('vip:done', (e) => done.push(e));
  return { G, f, done, bot: createClubBot(G, opts) };
}
/** One car from the street until it has left again; each(car, dt) every step. away: the player stays in the garage. */
function visit({ G, f, done, bot }, { jobs = 3, type = null, away = false, each = null, max = 170 } = {}) {
  const n = done.length, car = f().cars.spawn({ jobs, type }, true), t0 = G.time; let gone = false;
  if (!away) G.ctx.player.teleport(38.4, 1.6); else { G.stick.mag = 0; G.ctx.player.teleport(0, 2.4); }
  G.step(max, 1 / 30, (dt) => { if (!away) bot.step(dt); else G.stick.mag = 0; each?.(car, dt); if (car.mode === 'gone') return (gone = true); return false; });
  return { car, gone, e: done[n], time: G.time - t0, stars: car.stars, floor: G.ctx.piles.filter((p) => p !== f().tray && p.trigger.x > 27 && p.trigger.x < 46 && p.amount > 0).length };
}
const say = (r) => `${r.e ? r.e.stars + ' stars, $' + r.e.total : 'never paid'}, ${JSON.stringify(r.stars)}, ${r.time.toFixed(0)} s, ${r.gone ? 'left' : 'STILL ' + r.car.mode}`;

/** Guests sit on the sofas, get up before they walk, and nobody shares a seat. */
export async function clubSeats(t) {
  const B = await boot([]), { G, f, bot } = B, sat = new Set(), slid = [], twice = []; let most = 0;
  Object.assign(bot.opts, { fix: false, polish: false });                       // the car stays on the lift: its owner has time
  G.ctx.player.teleport(38.4, 1.6); f().cars.spawn({ jobs: 2 }, true); G.step(1.5); t.ok('two guests one behind the other', !!f().cars.spawn({ jobs: 2 }, true));      // (never two in the same place: spawn() would refuse the second)
  const was = new Map(), look = () => {
    const l = f().owners.list, up = l.filter((o) => o.sitting); most = Math.max(most, up.length);
    for (const o of up) { sat.add(o); if (o.path.length) slid.push(`${o.state} walks sitting`); if (up.some((q) => q !== o && q.spot === o.spot)) twice.push(o.spot?.i); }
    for (const o of l) { const p = was.get(o); if (p && p.sit && !o.sitting && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > 0.12) slid.push(`${o.state} left the seat in one jump`); was.set(o, { sit: o.sitting, x: o.pos.x, z: o.pos.z }); }
    return false;
  };
  G.step(60, 1 / 30, (dt) => { bot.step(dt); return look(); });
  t.ok('guests sit down on the sofas', most >= 2, `${most} seated at once`);
  Object.assign(bot.opts, { fix: true, polish: true });
  G.step(150, 1 / 30, (dt) => { bot.step(dt); look(); return !f().cars.list.length && !f().owners.list.length; });
  t.ok('both sat, got up and drove off', sat.size === 2 && B.done.length === 2 && !f().owners.list.length, `${sat.size} sat, ${B.done.length} done, ${f().owners.list.map((o) => o.state).join()}`);
  t.ok('nobody walks while sitting or shares a seat', !slid.length && !twice.length, [...new Set([...slid, ...twice])].join(' | '));
}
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
/** The boss is in the garage: a quiet word that the last side waits, no bell, not again and again; who comes over at once still finds the car there. */
export async function clubWish(t) {
  const B = await boot(ALL), { G, f, bot } = B, { ui } = await import('../lib/stub-ui.mjs'), chip = ui.chip, sfx = ui.sfx, said = []; let rang = 0, on = false;
  ui.chip = (id, o) => { if (id === 'away-vip') { if (o && !on) said.push({ t: G.time, text: o.text, until: o.until }); on = !!o; } return chip?.(id, o); };
  ui.sfx = (n, ...a) => { if (n === 'call') rang++; return sfx?.(n, ...a); };
  f().cars.paused = false; away(G); G.step(400, 1 / 30, () => said.length > 0);
  t.ok('away: a chip says that the last side waits', said.length === 1 && /last side/.test(said[0].text) && !said[0].until, JSON.stringify(said));
  // over there on foot, at the pace a player runs
  const car = f().table.car, T = G.C.VIP.turntable, way = Math.hypot(T.x, T.z - 2.4) / (G.C.PLAYER.speed * G.S.upgradeValue('speed')) * 1.15; G.step(way, 1 / 30, () => { G.stick.mag = 0; return false; }); G.ctx.player.teleport(T.x + 1.6, T.z - 2.6);
  Object.assign(bot.opts, { drive: false, fix: false, finishOnly: true, tray: false }); G.step(20, 1 / 30, (dt) => { bot.step(dt); return car.stars.spotless === true; });
  t.ok('whoever comes over at once gets the third star', car.stars.spotless === true && car.byHand, `${way.toFixed(1)} s on the way, ${JSON.stringify(car.stars)}`);
  away(G); said.length = 0; G.step(600, 1 / 30, () => { G.stick.mag = 0; return false; });
  t.ok('ten minutes away: at most two more words, the bell never rings for the club', said.length <= 2 && rang === 0, `${said.length} chips, ${rang} bells`);
  ui.chip = chip; ui.sfx = sfx;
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
    let car = null; G.step(10, 1 / 30, () => !!(car = f().cars.spawn({ jobs: 2 }, true))); G.ctx.player.teleport(38.4, 1.6);      // (not while another hall's customer comes out of the tunnel)
    G.step(120, 1 / 30, (dt) => { bot.step(dt); return (hit = at(car, f().table)); });
    f().tray.add(1000); G.stick.mag = 0; G.step(1 / 30); const tray = Math.round(f().tray.amount + f().tray.incoming); G.S.save();        // (the boss may have picked up what lay there before)
    G.S.load(); G.events.emit('shop:changed'); G.step(6);
    if (!hit || !G.ctx.player.onFoot || f().table.phase !== 'free' || Math.round(f().tray.amount) !== tray || tray < 1000) bad.push(`${name}: ${hit} ${G.ctx.player.mode} ${f().table.phase} tray ${tray} -> ${f().tray.amount}`);
  }
  t.ok('a reload in every phase: runs on, the tray keeps its money', !bad.length, bad.join(' | '));
}

const usd = (n) => '$' + Math.round(n).toLocaleString('en'), away = (G) => { G.stick.mag = 0; G.ctx.player.teleport(0, 2.4); };
/** VIP_UNLOCKS: every piece against the club without it, the boss in the garage. Town stage: that is when it is bought. */
const pair = async (id, measure, others = []) => { const a = await measure(await boot(others, {}, 'town')); return [a, await measure(await boot([...others, id], {}, 'town'))]; };
const sold = (t, id, promise, effect, pass) => t.row('VIP_UNLOCKS.' + id, promise, effect, pass);
export async function clubBar(t) {
  // two guests at once, four faults each, one tech: the second car stands on its lift until he is done with the first
  const pairInTime = (B) => { const { G, f } = B; away(G); const cars = [0, 1].map(() => { const c = f().cars.spawn({ jobs: 4 }, true); G.step(1.5); return c; }); G.step(110, 1 / 30, () => cars.every((c) => c.finished)); return { sand: Math.round(f().h('patience', cars[0])), n: cars.filter((c) => c.stars.fast === true).length }; };
  const [a, b] = await pair('vip_bar', pairInTime, ['vip_tech', 'vip_host', 'vip_bay1']);
  sold(t, 'vip_bar', 'guests wait longer: more time for the fast star', `sand ${a.sand} s -> ${b.sand} s; two cars with four faults each, one tech: ${a.n} -> ${b.n} in time`, b.sand > a.sand * 1.3 && b.n > a.n);
}
export async function clubCrew(t) {
  let a, b;
  const fixed = (B) => { const { G, f } = B; away(G); const c = f().cars.spawn({ jobs: 3 }, true); f().cars.isWaiting(c); G.step(8); const car = f().cars.lane[0], bay = f().bays.active[0]; car.pos.set(bay.x, 0, bay.z); f().cars.lane.splice(0, 1); bay.capture(car, 'valet', null); G.step(60, 1 / 30, () => car.finished); return car.kinds.length - car.remaining.length; };
  [a, b] = await pair('vip_tech', fixed); sold(t, 'vip_tech', 'repairs without you', `faults repaired without the boss ${a} -> ${b} of 3`, a === 0 && b === 3);
  const parked = (B) => { const { G, f } = B; away(G); const c = f().cars.spawn({}, true); G.step(45, 1 / 30, () => c.mode === 'lift'); G.step(0.5); return { up: c.mode === 'lift', star: c.stars.careful === true }; };      // (up to 25 s for the way through the town, when somebody slower drives ahead)
  [a, b] = await pair('vip_host', parked); sold(t, 'vip_host', 'parks the cars, without a scratch', `car on the lift without the boss: ${a.up} -> ${b.up}, careful star ${b.star}`, !a.up && b.up && b.star);
}
export async function clubMore(t) {
  let a, b;
  const both = (B) => { const { G, f } = B; away(G); f().cars.spawn({}, true); G.step(2); f().cars.spawn({}, true); let most = 0; G.step(40, 1 / 30, () => { most = Math.max(most, f().bays.active.filter((q) => q.car?.mode === 'lift').length); return false; }); return most; };
  [a, b] = await pair('vip_bay1', both, ['vip_tech', 'vip_host']); sold(t, 'vip_bay1', 'a second gold lift', `cars on the lifts at once ${a} -> ${b}`, a === 1 && b === 2);
  const shine = (B) => { const { G, f } = B; away(G); const c = f().cars.spawn({ jobs: 2 }, true); let n = 0; G.step(120, 1 / 30, () => { if (c.mode === 'table') n = c.done.filter((d) => d >= 1).length; return c.mode === 'gone'; }); return n; };
  [a, b] = await pair('vip_detailer', shine, ['vip_tech', 'vip_host']); sold(t, 'vip_detailer', 'polishes, leaves the last side to you', `sides polished without the boss ${a} -> ${b} of 4`, a === 0 && b === 3);
  const guests = (B) => { const { G, f } = B; away(G); f().cars.paused = false; let n = 0; G.step(300, 1 / 30, () => { for (const c of [...f().cars.lane]) if (c.mode === 'queued') { n++; f().cars.remove(c); } return false; }); return n; };
  [a, b] = await pair('vip_paparazzi', guests); sold(t, 'vip_paparazzi', 'more guests', `guests in 5 minutes ${a} -> ${b}`, a > 3 && b > a * 1.4);
}
/** The club itself, its manager (his way to the tray and the safe), what it earns while the game is closed. */
export async function clubManager(t) {
  const bare = await presetSave('late'); delete bare.town.props.vip; bare.town.unlocked = bare.town.unlocked.filter((id) => !id.startsWith('vip_')); bare.town.managers = ['garage'];
  const none = await bootGame(bare), was = !!none.ctx.facilities.vip, off0 = none.S.offlineRate();
  let B = await boot([]), { G, f } = B; f().cars.paused = false; G.step(60);
  t.row('PROPERTIES.vip.1', 'its own entrance: luxury cars, care pays', `guests in a minute: ${was ? '?' : 0} -> ${f().cars.list.length}`, !was && f().cars.list.length > 0);
  const got = [];
  for (const on of [false, true]) {
    B = await boot(ALL, {}, 'late', (s) => { s.town.managers = on ? ['garage', 'vip'] : ['garage']; }); ({ G, f } = B); away(G); let paid = 0;
    G.events.on('vip:done', (e) => { paid += e.total; }); f().cars.paused = false; G.step(on ? 130 : 45); f().cars.paused = true; G.step(on ? 100 : 70);      // (without him nothing ever reaches a safe: a short look is enough)
    G.step(90, 1 / 30, () => !f().cars.list.length);      // (the money lies on the tray some seconds before the goodbye: nobody may be in between)
    const safe = G.state.town.safes.vip || 0; got.push({ safe, tray: Math.round(f().tray.amount), paid, off: G.S.offlineRate(), left: f().cars.list.length });
    if (!on) continue;
    G.S.save(); G.S.load(); G.game.rebuild(); G.step(0.2); t.near('the safe survives a reload', G.state.town.safes.vip, safe, 0.001);
    const at = G.C.MANAGERS.vip.safe, c0 = G.state.cash; G.ctx.player.teleport(at.x + 0.95, at.z + 0.9); G.step(1.5);
    t.ok('the player empties the safe in one go', safe > 0 && G.state.cash - c0 >= safe, `${G.state.cash - c0} of ${safe}`);
  }
  const [a, b] = got;
  t.ok('tray + safe = everything paid', [a, b].every((o) => o.paid > 0 && !o.left && Math.abs(o.safe + o.tray - o.paid) < 2), JSON.stringify(got));
  t.ok('a club that runs itself earns while the game is closed', a.off > off0 * 1.02, `${usd(off0 * 60)} -> ${usd(a.off * 60)} a minute`);
  t.row('MANAGERS.vip', 'cash to one safe, full income while away', `in the safe after 4 min ${usd(a.safe)} -> ${usd(b.safe)} of ${usd(b.paid)}; offline income of the town ${usd(a.off * 60)} -> ${usd(b.off * 60)} a minute`, !a.safe && b.safe > b.paid * 0.8 && b.off > a.off);
}
/** The first visit while the very first rescue call waits (it never runs out): the club's own steps come first, the call keeps its chip and its edge pointer. */
export async function clubGuide(t) {
  const B = await boot([], {}, 'late', (s) => { s.town.props.tow = 1; delete s.town.hints.rescueDone; for (const k in s.town.hints) if (k.startsWith('club_')) delete s.town.hints[k]; for (const k of ['junkyard', 'showroom']) delete s.town.props[k]; delete s.town.project; });
  const { G, f } = B, g = G.ctx.guide, seen = {}, lost = []; G.ctx.player.teleport(0, 2.4);
  await new Promise((r) => setTimeout(r, 300)); G.game.rescue(); G.step(14);
  const first = !G.state.town.hints.rescueDone && g.target?.id;
  t.ok('before: the guide leads to the truck, a call waits', first === 'rescue', `${first}`);
  const r = visit(B, { each: (c) => {
    const at = g.target?.id || 'nothing', busy = f().bays.active.some((b) => b.car) || !!f().table.car || G.ctx.player.car?.fac === f(); seen[at] = (seen[at] || 0) + 1;
    if (busy && G.ctx.player.pos.x > 27.6 && at !== 'club' && at !== 'nothing' && at !== 'bays' && g.target.kind !== 'bay') lost.push(`${at} while ${c.mode}`);
  } });
  t.ok('at the club its own steps are shown', seen.club > 100, JSON.stringify(seen));
  t.ok('... and nothing else while its car is looked after', !lost.length, `${lost.length} frames: ${[...new Set(lost)].slice(0, 4).join(' | ')}`);
  G.ctx.player.teleport(0, 2.4); G.step(3);
  t.ok('back in the garage the call has the guide again', g.target?.id === 'rescue', `${g.target?.id}, ${r.gone}`);
}
