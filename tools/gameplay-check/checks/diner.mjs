// The Greasy Spoon and what all side businesses share: the till (game/business.js), guests, plates by hand (diner.js), the lunch run (lunch.js).
import { flow } from '../lib/flow.mjs';
import { bootGame, presetSave, src } from '../lib/world.mjs';
import { createDinerBot, createWalker } from '../lib/diner-bot.mjs';
import { watchPeople } from '../lib/people.mjs';
import { createGasBot, createPitBot } from '../lib/places-bot.mjs';

const HATCH = { x: -1.6, z: -25.4 }, FAR = { x: 0, z: 2.4 };
async function boot(level = 1, { preset = 'town', edit = null } = {}) {
  const s = await presetSave(preset); s.town.props.diner = level; for (const id of ['gas', 'quickfit']) delete s.town.props[id]; edit?.(s);
  const G = await bootGame(s); await 0; G.d = () => G.ctx.diner; return G;
}
const still = (G) => () => { G.stick.x = G.stick.z = G.stick.mag = 0; return false; };
const near = (a, b, k = 0.04) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * k);

/** The rate is the same with and without somebody watching, the till has an end, offline fills it at most, walking past empties it. */
export async function till(t) {
  const G = await boot(2), S = G.S, rate = () => S.tillRate('diner') * 60, held = () => G.d().till.amount;
  G.ctx.player.teleport(FAR.x, FAR.z); S.takeTill('diner'); G.step(2, 1 / 30, still(G)); let a = held(); G.step(120, 1 / 30, still(G));
  t.ok('nobody there: it earns the configured rate', near(held() - a, rate() * 2), `${Math.round(held() - a)} of ${Math.round(rate() * 2)} in 2 minutes`);
  G.ctx.player.teleport(4.4, -25.0); G.step(4, 1 / 30, still(G)); a = held(); G.step(120, 1 / 30, still(G));
  t.ok('with guests to look at: the same', near(held() - a, rate() * 2, 0.06), `${Math.round(held() - a)} of ${Math.round(rate() * 2)}`);
  t.ok('the heap grows with it', G.d().till.pile.bundles.length > 3, `${G.d().till.pile.bundles.length} bundles`);
  const cash = G.state.cash, v = Math.floor(G.state.town.tills.diner); G.ctx.player.teleport(-0.3, -26); G.step(1.5, 1 / 30, still(G));
  t.ok('walking past takes it', G.state.cash - cash >= v && G.state.town.tills.diner < v * 0.1, `+${Math.round(G.state.cash - cash)} of ${v}`);
  G.ctx.player.teleport(FAR.x, FAR.z); G.step(1); G.state.town.tills.diner = S.tillCap('diner') - 10; G.step(30, 1 / 30, still(G));
  t.ok('a full one is full', near(held(), S.tillCap('diner'), 0.001) && held() <= S.tillCap('diner') + 1, `${Math.round(held())} / ${S.tillCap('diner')}`);
  for (const [min, want] of [[3, 3], [600, 10]]) {
    const s = JSON.parse(JSON.stringify(G.state)); s.town.tills.diner = 0; s.lastSeen = Date.now() - min * 60000; const Q = await bootGame(s); Q.S.refreshOffline(true);
    t.ok(`closed for ${min} minutes: ${want} minutes in the till`, near(Q.state.town.tills.diner, rate() * want, 0.02), `${Math.round(Q.state.town.tills.diner)} of ${Math.round(rate() * want)}`);
  }
}

/** Minutes of play; watches that nobody walks through a table, that every guest is served in the end and that dishes are neither lost nor doubled. */
function watch(G, seconds, act) {
  const bad = { table: [], lost: [], long: 0, two: [] }, waits = new Map(), tables = G.d().seats.map((s) => s.table), people = watchPeople(G); let i = 0;
  G.step(seconds, 1 / 30, (dt) => {
    act(dt); people.look(dt); const D = G.d(); if (!D.live) waits.clear();      // (the same guest objects sit down again next time)
    if (!D.live || ++i % 5) return false;
    for (const w of [...D.guests.filter((g) => g.state === 'in' || g.state === 'toSeat' || g.state === 'out'), ...D.staff]) for (const q of D.seats) if (Math.hypot(w.pos.x - q.table.x, w.pos.z - q.table.z) < 0.5) bad.table.push(`${w.state} at ${w.pos.x.toFixed(1)},${w.pos.z.toFixed(1)}`);
    for (const g of D.guests) { if (g.wants) { const n = (waits.get(g) || 0) + dt * 5; waits.set(g, n); bad.long = Math.max(bad.long, n); } else waits.delete(g); }
    const seated = D.seats.filter((s) => s.guest && Math.hypot(s.guest.pos.x - s.x, s.guest.pos.z - s.z) < 0.1).map((s) => s.guest); if (new Set(seated).size !== seated.length) bad.two.push('a guest on two seats');
    // wishes = plates in the kitchen, on the hatch, on trays
    const want = D.guests.filter((g) => g.wants).length, have = D.kitchen.length + D.plates.filter((p) => p.dish).length + D.staff.filter((w) => w.dish).length + G.ctx.player.stack.items.filter((o) => String(o.userData.partType).startsWith('dish:')).length + G.ctx.player.stack.pending;
    if (want !== have) bad.lost.push(`${want} wishes, ${have} plates`);
    return false;
  });
  return { bad, tables, people };
}
const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 4).join(' | ')}`;
function judge(t, name, { bad, people }, most) {
  people.judge(t, name);
  t.ok(`${name}: nobody walks through a table or sits twice`, !bad.table.length && !bad.two.length, some([...bad.table, ...bad.two])); t.ok(`${name}: as many plates as wishes`, bad.lost.length < 3, some(bad.lost));
  t.ok(`${name}: nobody waits longer than ${most} s`, bad.long < most, `${bad.long.toFixed(0)} s`);
}
/** Staff alone at the smallest and the biggest diner. */
export async function dinerStaff(t) {
  for (const l of [1, 5]) { const G = await boot(l); G.ctx.player.teleport(4.4, -24.4); const w = watch(G, 240, still(G)), c = G.d().counts; judge(t, `staff alone, level ${l}`, w, 60); t.ok(`... they serve always, slowly (level ${l})`, c.meals > (l > 1 ? 24 : 12) && !c.served && c.tips === 0, JSON.stringify(c)); }
}
/** What each level brings: money, guests at once, meals the staff serve. */
export async function dinerLevels(t) {
  let was = { rate: 0, seats: 0, meals: 0 };
  for (let l = 1; l <= 5; l++) {
    const G = await boot(l); G.ctx.player.teleport(4.4, -24.4); G.step(30, 1 / 30, still(G)); const c = G.d().counts.meals; G.step(150, 1 / 30, still(G));
    const q = { rate: Math.round(G.S.tillRate('diner') * 60), seats: G.d().seats.length, meals: (G.d().counts.meals - c) / 2.5 };
    t.row('PROPERTIES.diner.' + l, G.C.PROPERTIES.diner.levels[l - 1].label, `$${q.rate} a minute, ${q.seats} seats, ${q.meals.toFixed(1)} meals a minute by ${G.d().staff.length} waitress${G.d().staff.length > 1 ? 'es' : ''}`, q.rate > was.rate && (q.seats > was.seats || q.meals > was.meals)); was = q;
  }
}
/** Ten minutes by hand, well and clumsily. */
export async function dinerHand(t) {
  let G = await boot(1), bot = await createDinerBot(G); G.ctx.player.teleport(HATCH.x, HATCH.z); const cash = G.state.cash; judge(t, 'by hand', watch(G, 300, (dt) => bot.step(dt)), 45); let c = G.d().counts;
  t.ok('... a tip for each', c.served > 30 && c.tips > 0, JSON.stringify(c));
  // how often four guests wish for something at the same moment is luck: they go on until they had four plates in the hands often enough
  let full = 0, had = 0; const hand = () => G.ctx.player.stack.items.filter((o) => String(o.userData.partType).startsWith('dish:')).length, tips = c.tips;
  G.step(1500, 1 / 30, (dt) => { bot.step(dt); const n = hand(); if (n >= 4 && had < 4) { full++; had = 4; } if (!n) { had = 0; if (full >= 8) return true; } return false; }); c = { ...G.d().counts, tips };
  t.ok('... four in one go: the terrace claps', c.runs > 3 && full >= 8 && c.runs >= full * 0.5, `${c.runs} times, ${full} trays with four plates after the five minutes`);
  const avg = (await src('core/state.js')).averagePayout(); t.row?.('toy.diner', 'carry plates', `${Math.round(c.tips / 5)} $ a minute in tips = ${(c.tips / 5 / avg).toFixed(1)} average cars`, true);
  G = await boot(3); bot = await createDinerBot(G, { clumsy: true }); G.ctx.player.teleport(HATCH.x, HATCH.z); judge(t, 'clumsily', watch(G, 300, (dt) => bot.step(dt)), 60); c = G.d().counts;
  t.ok('... they are served all the same, no harm done', c.meals > 40 && G.state.cash > cash * 0.5, JSON.stringify(c));
}
/** The player walks off, drives off or the game is closed in every phase; the diner grows while guests sit. */
export async function dinerLeave(t) {
  const G = await boot(2), P = G.ctx.player; let bot = await createDinerBot(G); const dishes = () => P.stack.items.filter((o) => String(o.userData.partType).startsWith('dish:')).length;
  for (const n of [1, 3]) {
    P.teleport(HATCH.x, HATCH.z); G.step(60, 1 / 30, (dt) => { bot.step(dt); return dishes() >= n; }); G.stick.mag = 0; P.teleport(FAR.x, -10); G.step(1, 1 / 30, still(G));
    t.ok(`left with ${n} plates: the cook has them back`, !dishes() && !P.stack.layout && !P.stack.grip, `${dishes()} in hand, tray ${!!P.stack.layout}`);
  }
  P.teleport(HATCH.x, HATCH.z); G.step(20, 1 / 30, (dt) => { bot.step(dt); return dishes() >= 2; }); const lunch = G.ctx.diner.lunch; P.teleport(G.C.LUNCH.mat.x, G.C.LUNCH.mat.z); G.step(3, 1 / 30, still(G));
  t.ok('lunch boxes ride on the tray too', lunch.carried() > 0 && P.stack.layout, `${lunch.carried()} boxes, ${dishes()} plates`); P.teleport(FAR.x, -10); G.step(1, 1 / 30, still(G));
  t.ok('... and stay in the hands when the plates go back', lunch.carried() > 0 && !dishes() && !P.stack.layout, `${lunch.carried()} boxes, ${dishes()} plates`);
  P.stack.clear();
  for (const at of ['think', 'wait', 'served', 'eat', 'pay', 'out']) {
    P.teleport(HATCH.x, HATCH.z); G.step(60, 1 / 30, (dt) => { bot.step(dt); return G.d().guests.some((g) => g.state === at); }); const s = JSON.parse(JSON.stringify(G.state)); P.teleport(FAR.x, FAR.z); G.step(2, 1 / 30, still(G));
    const Q = await bootGame(s); Q.ctx.player.teleport(HATCH.x, HATCH.z); Q.step(20, 1 / 30, still(Q)); const D = Q.ctx.diner; t.ok(`closed while a guest is at "${at}": it goes on`, D.live && D.guests.some((g) => g.sitting) && D.counts.meals + D.plates.filter((p) => p.dish).length > 0, JSON.stringify(D.counts)); bot = await createDinerBot(G);
  }
  for (let l = 3; l <= 5; l++) {
    G.ctx.player.teleport(4.2, -31.05); G.step(8, 1 / 30, still(G)); const had = G.ctx.diner.guests.filter((g) => g.sitting).length; if (l === 4) G.ctx.player.teleport(4.2, -33.6); G.game.buy('diner'); G.step(1, 1 / 30, still(G)); const p = G.ctx.player.pos, { circleHitsBoxes } = await src('game/collision.js');
    t.ok(`level ${l} while ${had} guests sit: they stay, the player is not walled in`, G.ctx.diner.guests.filter((g) => g.sitting).length >= had - 3 && !circleHitsBoxes(p.x, p.z, 0.33, G.ctx.obstacles), `${G.ctx.diner.guests.filter((g) => g.sitting).length} sit, player at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    judge(t, `after level ${l}`, watch(G, 40, (dt) => bot.step(dt)), 60);
  }
}
/** Lunch: one after the other, no customer left alone for it, the buff can be measured, not hungry = the box waits; also with special jobs in the garage and in the truck. */
export async function lunchRun(t) {
  const G = await boot(1), L = G.C.LUNCH, w = await createWalker(G), P = () => G.ctx.player, st = () => G.ctx.diner.lunch.state(), crew = () => [...G.ctx.staff.mechanics, G.ctx.staff.valet]; G.step(15, 1 / 30, still(G));
  P().teleport(L.mat.x, L.mat.z); G.step(2.5, 1 / 30, still(G)); t.ok('three boxes in the hands', P().stack.countOf('lunch') === 3 && st().shelf === 0, JSON.stringify(st()));
  const t0 = G.time; G.step(40, 1 / 30, () => { w.to(L.table.x, L.table.z + 1.5, 0.3); return !P().stack.count; }); t.ok('... on the table', st().table + (st().eater === null ? 0 : 1) >= 2 && !P().stack.count, `${JSON.stringify(st())} after ${(G.time - t0).toFixed(0)} s on foot`);
  P().teleport(FAR.x, 4); let most = 0, alone = 0; G.step(110, 1 / 30, () => { G.stick.mag = 0; most = Math.max(most, crew().filter((m) => m.meal).length); return false; });
  t.ok('they eat one after the other', st().eaten === 3 && most === 1, `${JSON.stringify(st())}, at most ${most} at once`); t.ok('each works faster now', crew().filter((m) => m.fedT > 0 && m.pace === L.buff).length === 3, `${crew().map((m) => m.pace)}`);
  t.ok('a new box every 30 s', st().shelf === 3, `${st().shelf}`);
  P().teleport(L.mat.x, L.mat.z); G.step(2.5, 1 / 30, still(G)); P().teleport(L.table.x, L.table.z + 1.5); G.step(4, 1 / 30, still(G)); P().teleport(FAR.x, 4); G.step(65, 1 / 30, still(G)); t.ok('the fourth of the crew has his too, valet included', G.ctx.staff.valet.fedT > 0 && st().eaten === 4, JSON.stringify(st())); t.ok('not hungry: the boxes wait on the table', st().table === 2 && st().eater === null, JSON.stringify(st()));
  const s = JSON.parse(JSON.stringify(G.state)); let Q = await bootGame(s); Q.step(1, 1 / 30, still(Q)); const q = Q.ctx.diner.lunch.state(); t.ok('boxes and the buff are in the save', q.table === 2 && q.fed.filter((n) => n > 0).length >= 3, JSON.stringify(q));
  Q.ctx.player.teleport(4.4, 9.8); Q.step(200, 1 / 30, () => { Q.stick.mag = 0; alone = Math.max(alone, Q.ctx.staff.mechanics.filter((m) => m.meal).length); return false; }); t.ok('hungry again: they come for the rest', Q.ctx.diner.lunch.state().table < 2 && alone <= 1, JSON.stringify(Q.ctx.diner.lunch.state()));
  // in the truck
  Q.ctx.player.teleport(L.mat.x, L.mat.z); Q.step(2.5, 1 / 30, still(Q)); const n = Q.ctx.player.stack.countOf('lunch'); Q.game.drive('tow'); Q.step(3, 1 / 30, still(Q)); const v = Q.ctx.player.vehicle; t.ok('boxes ride along in the truck', !!v && n > 0 && Q.ctx.player.stack.countOf('lunch') === n, `${n} boxes, ${v?.id}`);
}
/** What a fed crew is worth: cars a minute with and without lunch, enough customers waiting. */
export async function lunchWorth(t) {
  const run = async (fed) => { const G = await boot(1); G.ctx.player.teleport(4.4, 9.8); let n = 0; G.events.on('car:repaired', (e) => { if (e.facility === 'garage') n++; }); G.step(20, 1 / 30, still(G)); const g = G.ctx.facilities.garage; n = 0; let feed = 0;
    G.step(420, 1 / 30, (dt) => { G.stick.mag = 0; if (fed) for (const m of [...G.ctx.staff.mechanics, G.ctx.staff.valet]) m.fedT = 100; if ((feed -= dt) <= 0) { feed = 1; if (g.cars.lane.length < 3) g.cars.spawn({ type: 'sedan', problems: ['tire', 'oil', 'battery'] }, true); } return false; }); return n / 7; };      // (always the same car, or chance would hide it)
  const a = (await run(false) + await run(false)) / 2, b = (await run(true) + await run(true)) / 2; t.row?.('LUNCH.buff', 'the crew works faster after lunch', `${a.toFixed(1)} -> ${b.toFixed(1)} cars a minute with a queue`, b > a * 1.05); t.ok('lunch is worth the walk', b > a * 1.05, `${a.toFixed(1)} -> ${b.toFixed(1)} cars a minute`);
}
/** The first visit: the guide shows plates, guest, box and table, each once, and a rescue call that waits does not lead away. */
export async function dinerGuide(t) {
  const G = await boot(1, { edit: (s) => { s.town.props.tow = 1; delete s.town.hints.rescueDone; for (const k in s.town.hints) if (k.startsWith('diner_')) delete s.town.hints[k]; } }), g = G.ctx.guide, bot = await createDinerBot(G), w = await createWalker(G), kinds = [], away = []; await new Promise((r) => setTimeout(r, 300)); G.game.rescue(); G.step(12, 1 / 30, still(G));
  const look = () => { const k = g.target?.kind; if (k && k !== kinds.at(-1)) kinds.push(k); if (g.target?.id === 'rescue' && G.ctx.player.stack.layout) away.push(G.time.toFixed(0)); };
  G.ctx.player.teleport(0.8, -24.4); G.step(5, 1 / 30, () => { G.stick.mag = 0; look(); return false; }); G.step(50, 1 / 30, (dt) => { if (G.ctx.diner.counts.served < 2) bot.step(dt); else G.stick.mag = 0; look(); return G.ctx.diner.counts.served >= 2 && g.target?.kind === 'diner-box'; });
  G.step(12, 1 / 30, () => { w.to(G.C.LUNCH.mat.x, G.C.LUNCH.mat.z, 0.2); look(); return G.ctx.player.stack.countOf('lunch') >= 2; }); G.step(30, 1 / 30, () => { w.to(G.C.LUNCH.table.x, G.C.LUNCH.table.z + 1.4, 0.3); look(); return !G.ctx.player.stack.count; });
  const got = ['plates', 'serve', 'box', 'table'].filter((k) => kinds.includes('diner-' + k)); t.ok('plates, guest, box, table: each step is shown', got.length === 4, kinds.join(' > ')); t.ok('the waiting rescue call does not lead away while plates are carried', away.length < 6, `${away.length}`);
  G.ctx.player.teleport(HATCH.x, HATCH.z); kinds.length = 0; G.step(6, 1 / 30, () => { G.stick.mag = 0; look(); return false; }); t.ok('and never again', !kinds.some((k) => k.startsWith('diner-')), kinds.join(' > '));
}
/** Ten minutes of a busy town, twice with other random numbers (townHour1, townHour2): the player goes from place to place, visitors come and go. */
export async function town(t, seed) {
  const s = await presetSave('late'); Object.assign(s.town.props, { diner: 5, gas: 1, quickfit: 1 }); for (let i = 0; i < seed; i++) Math.random();
  const G = await bootGame(s, { env: true }); await 0; G.d = () => G.ctx.diner; const bot = await createDinerBot(G), T = G.ctx.traffic, STOPS = [['diner', HATCH], ['gas', { x: -52.6, z: 6.4 }], ['garage', FAR], ['diner', { x: 4.4, z: -24.6 }], ['quickfit', { x: 54, z: 5 }]];
  let at = -1, left = 0, next = 0; const born = new Map(), stuck = [], over = [], gas = await createGasBot(G, { miss: 0.2, late: 0.1 }), pit = await createPitBot(G, { slow: 0.2 * seed % 0.5 }); let trips = 0, cars = 0;
  const f = flow(G); const r = watch(G, 600, (dt) => {
    f(dt); if ((left -= dt) <= 0) { at = (at + 1) % STOPS.length; left = 45; G.ctx.player.teleport(STOPS[at][1].x, STOPS[at][1].z); trips++; }
    const id = STOPS[at][0]; if (id === 'diner' && at === 0) bot.step(dt); else if (id === 'gas' && trips % 3) gas.step(dt); else if (id === 'quickfit' && trips % 3 !== 2) pit.step(dt); else G.stick.mag = 0;
    for (const c of T.cars) if (!born.has(c)) { born.set(c, G.time); cars++; } next += dt;
    for (const c of T.cars) {
      if (c.stopped || G.ctx.near(c.pos, 0) === false) born.set(c, G.time); if (G.time - (born.get(c) ?? G.time) > 60) { stuck.push(`${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); born.set(c, 1e9); }
      for (const o of [...G.ctx.allCars, ...T.cars]) if (o !== c && o.mode !== 'gone' && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 1.15) over.push(`${o.constructor.name} ${o.mode || ''} at ${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`);
    }
  });
  judge(t, '10 minutes', r, 90); f.ok(t, 'the garage meanwhile'); t.ok(`${cars} visitors, ${trips} trips: nobody stuck`, !stuck.length && cars > 9, some(stuck)); t.ok('no car in another', !over.length, some(over));
  const c = G.d().counts, l = G.d().guests; t.ok('no guests pile up', l.length <= 18, `${l.length}, ${JSON.stringify(c)}`);
}
export const townHour1 = (t) => town(t, 1);
export const townHour2 = (t) => town(t, 77);
/** Boxes on the table while a gold VIP, an express job and a mystery car are in the garage: everybody eats, every car is finished, no lift stays blocked. */
export async function lunchBusy(t) {
  const G = await boot(1), L = G.C.LUNCH, garage = G.ctx.facilities.garage, st = () => G.ctx.diner.lunch.state(); await new Promise((r) => setTimeout(r, 300)); G.step(15, 1 / 30, still(G));
  for (const kind of ['vip', 'express', 'mystery']) {
    if (kind === 'vip' && garage.cars.lane.length > 3) garage.cars.remove(garage.cars.lane.at(-1));      // (a full lane takes nobody)
    const car = kind === 'vip' ? garage.cars.spawn({ vip: true }, true) : (G.ctx.player.teleport(0, 3), G.game.special(kind), null); if (kind === 'vip') t.ok('a gold VIP comes', !!car); let most = 0; const ate = st().eaten; for (const m of [...G.ctx.staff.mechanics, G.ctx.staff.valet]) m.fedT = 0;
    G.step(3, 1 / 30, still(G)); G.ctx.player.teleport(L.mat.x, L.mat.z); G.step(2.5, 1 / 30, still(G)); G.ctx.player.teleport(L.table.x, L.table.z + 1.5); G.step(3, 1 / 30, still(G)); G.ctx.player.teleport(4.4, 9.8);      // (out of the way: at the waiting special's side the boss gets in, and nobody carries boxes from its wheel)
    G.step(150, 1 / 30, () => { G.stick.mag = 0; most = Math.max(most, G.ctx.diner.lunch.eater ? 1 : 0); return false; });
    const old = garage.bays.list.filter((b) => b?.car && b.car.liftT > 140).length; t.ok(`${kind}: they eat, the garage goes on`, st().eaten - ate >= 2 && !old && (!car || car.mode === 'gone' || car.finished), `${st().eaten - ate} ate, ${car ? car.mode : JSON.stringify(G.game.specialState?.() ?? null).slice(0, 90)}`);
  }
  let n = 0; G.events.on('car:repaired', () => n++); G.step(90, 1 / 30, still(G)); t.ok('... and cars are still being finished', n >= 6, `${n} in 90 s`);
}
