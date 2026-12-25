// The project car (src/game/project.js): the whole way for every classic, with and without the places it can use, a reload at every step,
// nothing stays blocked, nothing gets lost.
import { bootGame, presetSave, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { createProjectBot } from '../lib/project-bot.mjs';

const copy = (o) => JSON.parse(JSON.stringify(o));
/** The 'late' stage with only these places besides garage, wash and lounge. */
async function stage({ tow = 2, paint = 1, showroom = 1, cash = 5e6, crew = true } = {}) {
  const s = await presetSave('late'), p = s.town.props;
  s.cash = cash;
  s.town.props = { wash: p.wash, lounge: p.lounge, junkyard: 1, ...(tow ? { tow } : {}), ...(paint ? { paint } : {}), ...(showroom ? { showroom } : {}) };
  s.town.classics = []; s.town.project = s.town.show = s.town.yard = null; s.town.vehicles = {};
  if (!crew) s.town.unlocked = s.town.unlocked.filter((id) => !/painter|prep/.test(id));
  return s;
}
/** Step until done(), the time is over, or nothing about the project has changed for `idle` seconds. Returns the seconds it took, or -1. */
function play(G, bot, done, limit = 420, idle = 75) {
  let t = 0, hit = false, key = '', since = 0, look = 0;
  G.step(limit, 1 / 30, (dt) => {
    t += dt; if (!bot || !bot.step(dt)) G.stick.mag = 0;
    if (bot && (look -= dt) <= 0) {
      look = 1; const s = G.ctx.project.state(), k = JSON.stringify([s.next, s.haul, s.truck, s.rec?.jobs, s.rec?.gloss, s.car?.mode, s.v?.mode, G.ctx.player.mode]);
      if (k !== key) { key = k; since = t; } else if (t - since > idle) return true;
    }
    hit = done(); return hit;
  });
  return hit ? t : -1;
}
const at = (G) => { const s = G.ctx.project.state(); return s.rec ? (s.rec.done ? 'done' : s.rec.gloss ? 'polish' : s.rec.paint ? 'painted' : s.rec.at) + (s.haul ? ':' + s.haul : '') : 'none'; };

/** Every bay is free again a while after the project left it; the garage and the Spray Bay went on serving. */
function blocked(G, seconds = 80) {
  const seen = new Set(), bays = [...G.ctx.facilities.garage.bays.list, ...(G.ctx.facilities.paint?.bays.list || [])].filter(Boolean);
  G.step(seconds, 1 / 20, () => { G.stick.mag = 0; for (const b of bays) if (b.free) seen.add(b); });
  return bays.filter((b) => !seen.has(b)).length;
}

/** One classic, all the way to the money, by a player with the stick. */
async function way(t, id, opts) {
  const name = `${id}, ${Object.entries(opts).map(([k, v]) => (v ? k : 'no ' + k)).join(', ') || 'everything'}`;
  const save = await stage(opts);
  save.town.yard = { stands: [{ id, hex: 0x7fa6a8 }, null, null], t: 300 };
  const G = await bootGame(save), S = G.S.state, P = G.ctx.project;
  G.step(1);
  const bot = createProjectBot(G, createBot(G), { sell: false }); bot.want = id;
  const served = S.stats.repaired;
  const took = play(G, bot, () => (P.rec?.id === id && P.rec.done && !P.steps.moment) || !!G.ctx.showroom?.cars.length);
  t.ok(`${name}: finished by hand`, took > 0, took > 0 ? `${took.toFixed(0)} s` : 'stuck at ' + at(G) + ` boss ${G.ctx.player.mode} ${G.ctx.player.pos.x.toFixed(1)},${G.ctx.player.pos.z.toFixed(1)}, at the wreck: ${[...G.ctx.allCars, ...G.ctx.vehicles.list].filter((c) => Math.hypot(c.pos.x + 0.6, c.pos.z - 9.65) < 4.5).map((c) => `${c.mode} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`)} ` + JSON.stringify(P.state()).slice(0, 300));
  if (took < 0) return;
  t.ok(`${name}: in the collection`, S.town.classics.includes(id) && Math.abs(G.S.collectionMult() - 1.02) < 1e-9);
  const rec = P.rec || S.town.show.cars[0];
  t.ok(`${name}: colour as the places allow`, opts.paint === 0 ? !rec.paint : rec.paint?.key === 'red', JSON.stringify(rec.paint));
  t.ok(`${name}: on a turntable only with a showroom`, opts.showroom === 0 ? !!P.rec : !P.rec && G.ctx.showroom.cars.length === 1);
  t.ok(`${name}: the garage went on`, S.stats.repaired - served > took / 40, `${S.stats.repaired - served} cars in ${took.toFixed(0)} s`);
  const left = blocked(G);
  t.ok(`${name}: no lift or booth stays blocked`, left === 0, left + ' bays never free');
  // sell it
  const { saleValue } = await src('game/project-steps.js'), want = saleValue(rec);
  if (opts.showroom === 0) {
    const cash = S.cash; let paid = 0; const off = G.events.on('classic:sold', (e) => { paid = e.value; });
    bot.sell = true;
    const s = play(G, bot, () => paid > 0, 150);
    off?.();
    if (id === 'woody') t.row('PROPERTIES.junkyard.1', 'buy a wreck, restore it by hand, sell it', `Woody Wagon: $6000 -> $${paid} at the yard after ${took.toFixed(0)} s of a perfect player; +2 % on every payout`, paid > 12000);
    t.ok(`${name}: the yard pays the base price at once`, s > 0 && paid === want && S.cash >= cash + paid * 0.99 && !S.town.project, `${paid} of ${want}`);
  } else {
    const c = G.ctx.showroom.cars[0], price = G.ctx.showroom.price(c.r);
    if (id === 'finback') t.row('PROPERTIES.showroom.1', `three turntables, ${G.C.PROJECT.showroomMult} x the price, more visitors for cars you keep`, `$${want} -> $${price}; customers come ${((1 / G.ctx.facilities.garage.mods.spawn.show - 1) * 100).toFixed(0)} % more often with one car in it`, price > want * (G.C.PROJECT.showroomMult - 0.01) && G.ctx.facilities.garage.mods.spawn.show < 1);
    t.ok(`${name}: the showroom asks ${G.C.PROJECT.showroomMult} times as much`, Math.abs(price - want * G.C.PROJECT.showroomMult) <= 1);
    G.step(100, 1 / 20); t.ok(`${name}: nobody buys a car that is not for sale`, G.ctx.showroom.cars.length === 1);
    const s = G.ctx.showroom.slots[c.r.slot]; G.ctx.player.teleport(s.x, s.z + 3); G.step(1.6, 1 / 30, () => { G.stick.mag = 0; });
    t.ok(`${name}: the sign says for sale`, c.r.sell === true);
    G.ctx.player.teleport(0, 2.4);
    const sold = play(G, null, () => !G.ctx.showroom.cars.length, 150);
    t.ok(`${name}: a buyer comes and pays on the desk`, sold > 0 && Math.abs(S.town.show.desk - price) <= 1, `${sold.toFixed(0)} s, ${S.town.show.desk} of ${price}`);
  }
  G.step(40, 1 / 20);
  t.ok(`${name}: the yard sells the next wreck`, P.can && G.ctx.yard.stands.some((k) => k.pad));
}
const FULL = {}, NO_PAINT = { paint: 0 }, BARE = { tow: 0, paint: 0, showroom: 0 }, NO_SHOW = { showroom: 0 }, NO_TRUCK = { tow: 0 };
export const projectBubble = (t) => way(t, 'bubble', BARE);
export const projectWoody = (t) => way(t, 'woody', NO_SHOW);
export const projectSurfvan = (t) => way(t, 'surfvan', NO_TRUCK);
export const projectHotrod = (t) => way(t, 'hotrod', NO_PAINT);
export const projectFinback = (t) => way(t, 'finback', FULL);
export const projectGt = (t) => way(t, 'gt', { ...FULL, crew: false });

/** A reload at every step: the save as it is at that moment goes through load() into a new world and the way is finished from there. */
export async function projectReload(t) {
  const save = await stage(); save.town.yard = { stands: [{ id: 'bubble', hex: 0x7fa6a8 }, null, null], t: 300 };
  const G = await bootGame(save), P = () => G.ctx.project, S = G.S.state;
  G.step(1);
  let bot = createProjectBot(G, createBot(G), { sell: false }); bot.want = 'bubble';
  const STEPS = [
    ['rolls out of the yard', (s) => s.rolling], ['waits at the kerb', (s) => s.haul === 'waiting'], ['on the hook', (s) => s.haul === 'towing'], ['stands on the lot', (s) => s.rec.at === 'lot'],
    ['is pushed', (s) => s.car?.mode === 'driven'], ['on the lift', (s) => s.rec.at === 'lift' && s.rec.jobs.filter((j) => j.s === 2).length >= 2], ['starts', (s) => s.start > 0.5], ['runs', (s) => s.v?.mode === 'driven'],
    ['in the booth', (s) => s.rec.at === 'booth'], ['colour chosen', (s) => s.rec.at === 'booth' && s.rec.jobs[0]?.t === 'spray:red'], ['dries', (s) => !!s.rec.paint && s.rec.at === 'booth'], ['painted', (s) => !!s.rec.paint && s.v?.mode === 'driven'],
    ['half polished', (s) => s.rec.gloss?.filter((g) => g >= 1).length === 2], ['its moment', (s) => s.moment],
  ];
  for (const [name, is] of STEPS) {
    const took = play(G, bot, () => { const s = P().state(); return !!s.rec && is(s); }, 240);
    t.ok(`reached: ${name}`, took >= 0, JSON.stringify(P().state()).slice(0, 260));
    if (took < 0) return;
    G.S.save();
    const before = copy(S.town.project), done = before.jobs.filter((j) => j.s === 2).length;
    // what a reload does: read the save, build the world again
    G.S.load(); G.events.emit('shop:changed', {}); G.step(1.5);
    bot = createProjectBot(G, createBot(G), { sell: false });
    const s = P().state(), r = s.rec;
    const kept = before.done ? S.town.show.cars.length === 1 || r?.done : r && r.id === 'bubble' && r.uid === before.uid && r.runs === before.runs && JSON.stringify(r.paint) === JSON.stringify(before.paint)
      && (!before.gloss || JSON.stringify(r.gloss) === JSON.stringify(before.gloss)) && (r.runs !== before.runs || r.jobs.filter((j) => j.s === 2).length >= done);
    t.ok(`${name}: nothing lost by a reload`, kept, JSON.stringify([before, r]).slice(0, 400));
    t.ok(`${name}: it is somewhere and there is a next step`, before.done || (!!(s.haul || s.car || s.v) && !!s.next), JSON.stringify(s).slice(0, 300));
  }
  const end = play(G, bot, () => G.ctx.showroom.cars.length === 1, 200);
  t.ok('finished after 14 reloads', end >= 0, JSON.stringify(P().state()).slice(0, 260));
  G.S.save(); G.S.load(); G.events.emit('shop:changed', {}); G.step(1);
  t.ok('the showroom keeps it over a reload', G.ctx.showroom.cars.length === 1 && G.ctx.showroom.cars[0].v.bay === 'tt' + G.ctx.showroom.cars[0].r.slot && !S.town.project);
}

/** Who waits for whom: customers, crew, rescue calls, the hired driver, the yard's offers, the ferry. */
export async function projectRules(t) {
  const save = await stage(); save.town.yard = { stands: [{ id: 'bubble', hex: 0x7fa6a8 }, null, null], t: 300 };
  const G = await bootGame(save), S = G.S.state, P = G.ctx.project, g = G.ctx.facilities.garage, idle = () => { G.stick.mag = 0; };
  G.step(1);
  // offers: three different ones, one missing in the collection, never everything out of reach
  const { chooseOffers, wreckPrice } = await src('game/yard.js'), all = G.C.CLASSICS.map((c) => c.id), had = S.town.classics, cash = S.cash;
  let good = 0, n = 0;
  for (const have of [[], ['bubble'], ['bubble', 'woody', 'surfvan'], all.slice(1), all.slice(0, 5), all]) for (const money of [0, 2500, 9000, 50000, 3e5, 1e9]) {
    S.town.classics = have; S.cash = money; const o = chooseOffers();
    n++; if (new Set(o).size === 3 && (have.length === 6 || o.some((id) => !have.includes(id))) && (money < 2000 || o.some((id) => wreckPrice(id) <= money))) good++;
  }
  S.town.classics = had; S.cash = cash;
  t.ok('three offers, one of them missing in the collection, one of them affordable', good === n, `${good} of ${n}`);
  const { saleValue } = await src('game/project-steps.js'), fame = S.town.fameXp; S.town.fameXp = 0;
  t.ok('nobody loses money on a restored car, even without fame and colour', G.C.CLASSICS.every((c) => saleValue({ id: c.id }) > wreckPrice(c.id))); S.town.fameXp = fame;
  // on a lift: the crew serves customers first, but finishes it when it has been left alone while cars wait
  const garage = createBot(G), bot = createProjectBot(G, garage, { sell: false }); bot.want = 'bubble';
  t.ok('the wreck waits for the truck', play(G, bot, () => P.haul?.state === 'waiting') > 0);
  const LOT = G.C.PROJECT.lot, down = (h, x = LOT.x) => P.haul.haul.dropOk(null, { pos: { x, z: LOT.z }, h });
  t.ok('its place takes it from both ends, not across and not from the next bed', down(LOT.yaw) && down(-LOT.yaw) && !down(0) && !down(LOT.yaw, LOT.x + 3));
  const C0 = G.ctx.facilities.garage.cars, slots = G.C.LAYOUT.queueSlots; for (let i = 0; i < 3 && C0.lane.length < 3; i++) G.game.spawnCar();
  C0.makeWay(1); const room = C0.lane.length > 1 && C0.lane.every((c, i) => c.slotX === slots[i].x - (i >= 1 ? 2.5 : 0));
  C0.makeWay(null); t.ok('waiting drivers make room for a wreck and close up again', room && C0.lane.every((c, i) => c.slotX === slots[i].x), `${C0.lane.length} cars`);
  t.ok('a wreck gets onto a lift', play(G, bot, () => P.rec?.at === 'lift' && P.car.mode === 'lift') > 0);
  const away = (x, z) => { G.step(6, 1 / 30, () => { idle(); return G.ctx.player.onFoot; }); G.ctx.player.teleport(x, z); };
  const lift = P.car.lift; t.ok('the crew would rather serve customers', P.car.crewLast() > 0);
  away(9, 9.4);
  let gone = 0; G.step(300, 1 / 20, () => { idle(); gone += 1 / 20; return lift.free; });
  t.ok('left alone, it does not keep a lift: the crew finishes it and parks it', lift.free && P.rec.runs && !!P.v, `${gone.toFixed(0)} s, ${JSON.stringify(P.state()).slice(0, 200)}`);
  G.step(25, 1 / 20, idle); t.ok('the crew parks it on its place', P.v?.bay === 'lot' && P.v.mode === 'parked', JSON.stringify(P.state().v));
  // in a booth without a colour
  t.ok('it gets into a booth', play(G, bot, () => P.rec?.at === 'booth' && P.car?.mode === 'lift') > 0);
  const booth = P.car.lift; away(-30, 9.5);
  gone = 0; G.step(260, 1 / 20, () => { idle(); gone += 1 / 20; return booth.free; });
  t.ok('no colour chosen: it is parked outside and the booth is free', booth.free && !P.rec.paint && !!P.v, `${gone.toFixed(0)} s ${JSON.stringify(P.state()).slice(0, 200)}`);
  // the ferry
  S.town.show = { cars: [{ uid: 77, id: 'woody', hex: 1, paint: null, done: true, slot: 1, sell: false, t: 0 }], desk: 0 };
  const uid = P.rec.uid; G.S.nextShop(); G.step(2, 1 / 30, idle);
  t.ok('the ferry takes your classics along', S.town.project?.uid === uid && S.town.show?.cars.length === 1 && !S.town.props.junkyard);
  t.ok('they wait until the next town has a yard', !G.ctx.project.next() && !G.ctx.yard);
  S.town.open = true; S.town.districts = ['harbor', 'main']; S.town.props = { junkyard: 1, showroom: 1 }; G.events.emit('shop:changed', {}); G.step(3, 1 / 30, idle);
  t.ok('and then they are there', !!G.ctx.project.next() && G.ctx.showroom.cars.length === 1, JSON.stringify(G.ctx.project.state()).slice(0, 200));
}
/** Three cars in the showroom, one taken back from under a buyer's nose, one sold; the rescue service and the project share a truck. */
export async function projectShare(t) {
  const save = await stage({ tow: 3 }); save.town.show = { cars: ['bubble', 'woody', 'gt'].map((id, i) => ({ uid: 50 + i, id, hex: 0x7fa6a8, paint: { key: 'red', hex: 0xe5484d }, done: true, slot: i, sell: i === 0, t: 3 })), desk: 1234 };
  save.town.yard = { stands: [{ id: 'bubble', hex: 0x7fa6a8 }, null, null], t: 300, uid: 60 };
  const G = await bootGame(save), S = G.S.state, P = G.ctx.project, R = G.ctx.showroom, idle = () => { G.stick.mag = 0; };
  G.step(1, 1 / 30, idle);
  t.ok('three cars stand there, the desk kept its cash', R.cars.length === 3 && R.pile.amount + R.pile.incoming === 1234 && R.freeBays().length === 0);
  t.ok('three different ones: 6 % more visitors', Math.abs(1 / G.ctx.facilities.garage.mods.spawn.show - 1.06) < 1e-9);
  const c = R.cars[0]; let b = false; G.step(60, 1 / 30, () => { idle(); return (b = c.buyer?.phase === 'look' && c.buyer.w.path.length < 4); });
  t.ok('a buyer comes for the one that is for sale and walks round it', b, JSON.stringify(R.state()).slice(0, 300));
  const d = c.v.doorSpot(new (G.ctx.player.pos.constructor)()); G.ctx.player.teleport(d.x, d.z); G.step(3, 1 / 30, () => { idle(); return G.ctx.player.mode === 'vehicle' && !c.buyer; });
  t.ok('you can take it back until the buyer sits in it', G.ctx.player.vehicle === c.v && !c.buyer && R.cars.length === 3);
  c.v.canLeave = () => false; G.step(40, 1 / 20, idle); t.ok('it is not sold while you drive it', R.cars.includes(c)); c.v.canLeave = () => true;
  G.ctx.player.exitVehicle(); G.step(1, 1 / 30, idle); G.ctx.player.teleport(34, -26); c.v.driver = null; c.v.mode = 'parked'; c.v.pos.set(c.v.opts.bays()[0].x, 0, c.v.opts.bays()[0].z); c.v.bay = 'tt0';
  c.r.t = 1; const sold = play(G, null, () => R.cars.length === 2, 90);
  t.ok('sold: the cash is on the desk, the place is free', sold > 0 && S.town.show.desk > 1234 + 20000 && R.freeBays().length === 1, S.town.show.desk);
  // the hired driver may be out with the truck: the wreck still comes home
  const bot = createProjectBot(G, createBot(G), { sell: false }); bot.want = 'bubble';
  let both = false, seen = 0; const watch = () => { const hook = G.ctx.rescue.hauls.some((h) => h.state === 'towing' && h.truck?.id === 'tow'), call = G.ctx.rescue.calls.some((k) => k.state === 'towing' && k.truck?.id === 'tow'); if (hook && call) both = true; if (call) seen++; return P.rec?.at === 'lot'; };
  t.ok('the wreck comes home although the hired driver uses the truck too', play(G, bot, watch, 300) > 0, JSON.stringify(P.state()).slice(0, 250));
  t.ok('never two things on one hook', !both, `${seen} steps with a rescue on it`);
}
