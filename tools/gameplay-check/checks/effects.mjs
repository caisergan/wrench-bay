// Everything that is sold, and what it really changes: numbers measured in the running game (t.row), not read from the config.
import { bootGame, presetSave } from '../lib/world.mjs';

const r1 = (n) => +n.toFixed(1), r2 = (n) => +n.toFixed(2), usd = (n) => '$' + Math.round(n);
/** Load an edited copy of a preset into the running world. */
async function load(G, preset, edit) {
  const s = await presetSave(preset);
  edit?.(s);
  for (const k in G.state) delete G.state[k];
  localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s));
  G.S.load();
  G.game.rebuild();
  G.step(0.2);
  return G.ctx;
}
const away = (ctx) => ctx.player.teleport(-15, 9);          // the player stands in the alley and does nothing
const share = (n, fn) => { let k = 0; for (let i = 0; i < n; i++) if (fn()) k++; return k / n; };

/** UNLOCKS and the garage's boosts of income. */
export async function garage(t) {
  const G = await bootGame(null), { S, C } = G;
  const ids = C.UNLOCKS.map((u) => u.id);
  const upTo = (id, plus) => (s) => { s.unlocked = ids.slice(0, ids.indexOf(id) + (plus ? 1 : 0)); s.town.open = false; };
  for (const u of C.UNLOCKS) {
    const key = 'UNLOCKS.' + u.id;
    const pair = async (measure) => { const out = []; for (const plus of [false, true]) out.push(await measure(await load(G, 'start', upTo(u.id, plus)), plus)); return out; };
    if (u.type === 'station') {
      const [a, b] = await pair((ctx) => share(400, () => ctx.facilities.garage.h('rollJobs', {}).includes(u.key)));
      t.row(key, `cars with ${u.key} jobs`, `share of cars with such a job ${r2(a)} -> ${r2(b)}`, a === 0 && b > 0.05 && !!G.ctx.stations.get(u.key));
    } else if (u.type === 'lift') {
      const [a, b] = await pair((ctx) => ctx.lifts.active.length);
      t.row(key, 'one more lift', `lifts ${a} -> ${b}`, b === a + 1);
    } else if (u.type === 'mechanic') {
      const [a, b] = await pair((ctx) => ctx.staff.mechanics.length);
      t.row(key, 'one more mechanic', `mechanics ${a} -> ${b}`, b === a + 1);
    } else if (u.type === 'valet') {
      const [a, b] = await pair((ctx) => { away(ctx); const n = G.state.stats.repaired; G.step(120); return G.state.stats.repaired - n; });
      t.row(key, 'parks the cars for you', `cars repaired in 2 min without the player ${a} -> ${b}`, a === 0 && b > 3);
    } else if (u.type === 'coffee') {
      const [a, b] = await pair((ctx) => ctx.facilities.garage.h('patience', { vip: false }));
      t.row(key, 'customers wait longer', `patience ${r1(a)} s -> ${r1(b)} s`, b > a * 1.4);
    } else if (u.type === 'billboard') {
      // a VIP that is on the lot already keeps every other one away (never two at once): count without it
      const noVip = (ctx) => { const f = ctx.facilities.garage; for (const c of f.cars.list.filter((c) => c.vip)) f.cars.remove(c); return f; };
      const [a, b] = await pair((ctx) => { const f = noVip(ctx); return [f.h('spawnInterval'), share(4000, () => f.h('rollLook', {}).vip)]; });
      t.row(key, 'more customers, more VIPs', `a car every ${r2(a[0])} s -> ${r2(b[0])} s, VIP share ${r2(a[1] * 100)} % -> ${r2(b[1] * 100)} %`, b[0] < a[0] * 0.8 && b[1] > a[1] * 1.2);
    }
  }
}

/** PAINT_UNLOCKS. */
export async function paint(t) {
  const G = await bootGame(null), { C } = G;
  const ids = C.PAINT_UNLOCKS.map((u) => u.id);
  const with_ = (list) => (s) => { s.town.props.paint = 1; s.town.unlocked = list; s.town.managers = []; };
  const jobs = (ctx, n = 500) => { const f = ctx.facilities.paint, out = []; for (let i = 0; i < n; i++) { const look = f.h('rollLook', {}); out.push(f.h('rollJobs', {}, look)); } return out; };
  for (const u of C.PAINT_UNLOCKS) {
    const key = 'PAINT_UNLOCKS.' + u.id, before = ids.slice(0, ids.indexOf(u.id));
    const pair = async (measure, b = before, a = [...before, u.id]) => [await measure(await load(G, 'town', with_(b))), await measure(await load(G, 'town', with_(a)))];
    if (u.type === 'tank') {
      const wants = (ctx) => { const l = jobs(ctx); return l.filter((j) => j.includes('spray:' + u.key)).length / l.length; };
      const [a, b] = await pair(wants);
      t.row(key, `customers ask for ${u.key}`, `share of customers ${r2(a)} -> ${r2(b)}`, a === 0 && b > 0.03 && !!G.ctx.facilities.paint.stations.byKey(u.key));
    } else if (u.type === 'bay') {
      const [a, b] = await pair((ctx) => ctx.facilities.paint.bays.active.length);
      t.row(key, 'one more booth', `booths ${a} -> ${b}`, b === a + 1);
    } else if (u.type === 'painter') {
      const [a, b] = await pair((ctx) => ctx.facilities.paint.staff.mechanics.length);
      t.row(key, 'one more painter', `painters ${a} -> ${b}`, b === a + 1);
    } else if (u.type === 'preptech') {
      const [a, b] = await pair((ctx) => { away(ctx); G.step(150); return G.state.town.stats.resprays; });
      t.row(key, 'parks the cars for you', `cars painted in 2.5 min without the player ${a} -> ${b}`, a === 0 && b > 2);
    } else if (u.type === 'irlamps') {
      const cure = (ctx) => {                                      // seconds a booth spends curing
        away(ctx); let cured = 0, n = 0; const was = new Map();
        G.step(150, 1 / 30, (dt) => { for (const b of ctx.facilities.paint.bays.active) { const c = b.phase === 'cure'; if (c) cured += dt; else if (was.get(b)) n++; was.set(b, c); } });
        return n ? cured / n : 0;
      };
      const all = ids.slice(0, ids.indexOf('irlamps'));
      const [a, b] = await pair(cure, all, [...all, 'irlamps']);
      t.row(key, 'paint cures twice as fast', `curing ${r1(a)} s -> ${r1(b)} s`, b > 0 && b < a * 0.6);
    } else if (u.type === 'stripes') {
      const two = (ctx) => { const l = jobs(ctx); return l.filter((j) => new Set(j).size > 1).length / l.length; };
      const [a, b] = await pair(two);
      t.row(key, 'two-tone jobs', `share of customers with a second colour ${r2(a)} -> ${r2(b)}`, a === 0 && b > 0.15);
    }
  }
}

/** UPGRADES, PRO_UPGRADES, BOOSTS. */
export async function upgrades(t) {
  const G = await bootGame(null), { S, C, state } = G;
  const lv = (table, key, l) => (s) => { if (table === 'pro') s.town.pro = { [key]: l }; else s.upgrades[key] = l; };
  const pair = async (table, key, measure, max) => [await measure(await load(G, 'town', lv(table, key, 0))), await measure(await load(G, 'town', lv(table, key, max)))];
  /** Top speed of the player running along the street. */
  const run = (ctx) => { ctx.player.teleport(-20, 9.6); Object.assign(G.stick, { x: 1, z: 0, mag: 1 }); G.step(1.2); const v = ctx.player.speed; G.stick.mag = 0; G.step(0.3); return v; };
  const pay = () => S.repairPayout(['tire', 'engine'], {}).total;
  const restock = (ctx) => { const st = ctx.stations.get('engine'); st.stack.clear(); st.restockT = 0; let n = 0; G.step(60, 1 / 30, (dt) => { n += dt; return st.stack.count >= 3; }); return n / 3; };
  /** Fastest walk of the first mechanic, and work done per second at a lift. */
  const crew = (ctx) => { away(ctx); let walk = 0; const m = ctx.staff.mechanics[0], v = ctx.staff.valet; let vw = 0; G.step(60, 1 / 30, () => { walk = Math.max(walk, m.cur); vw = Math.max(vw, v.cur); }); return [walk, ctx.facilities.garage.h('staffRate'), vw, ctx.facilities.paint.h('staffRate')]; };

  let [a, b] = await pair('up', 'speed', run, 8);
  t.row('UPGRADES.speed', 'you walk faster', `${r2(a)} m/s -> ${r2(b)} m/s at level 8`, b > a * 1.5);
  [a, b] = await pair('up', 'capacity', (ctx) => ctx.player.capacity(), 8);
  t.row('UPGRADES.capacity', '+1 part in hand per level', `${a} -> ${b} parts at level 8`, b === a + 8);
  [a, b] = await pair('up', 'repair', (ctx) => ctx.facilities.garage.h('playerRate') + ctx.facilities.garage.h('staffRate'), 8);
  t.row('UPGRADES.repair', 'you and the crew repair faster', `you + a mechanic ${r2(a)} -> ${r2(b)} work a second at level 8`, b > a * 2);
  [a, b] = await pair('up', 'supply', restock, 8);
  t.row('UPGRADES.supply', 'shelves refill faster', `an engine part every ${r1(a)} s -> ${r1(b)} s at level 8`, b < a * 0.5);
  [a, b] = await pair('up', 'price', pay, 8);
  t.row('UPGRADES.price', '+20 % price per level', `the same car pays ${usd(a)} -> ${usd(b)} at level 8`, b > a * 2.4);

  const full = (ctx) => { away(ctx); const g = ctx.stations.get('tire'), p = ctx.facilities.paint.stations.byKey('red'); let mg = 0, mp = 0; G.step(90, 1 / 20, () => { mg = Math.max(mg, g.stack.ready); mp = Math.max(mp, p.stack.ready); }); return [mg, mp]; };
  [a, b] = await pair('pro', 'stock', full, 6);
  t.row('PRO_UPGRADES.stock', '+1 part per shelf and paint tank per level', `a full shelf holds ${a[0]} -> ${b[0]} parts, a tank ${a[1]} -> ${b[1]} at level 6`, b[0] === a[0] + 6 && b[1] === a[1] + 6);
  [a, b] = await pair('pro', 'crew', crew, 6);
  t.row('PRO_UPGRADES.crew', '+10 % staff work and walking per level', `mechanic walks ${r2(a[0])} -> ${r2(b[0])} m/s, works ${r2(a[1])} -> ${r2(b[1])}, valet ${r2(a[2])} -> ${r2(b[2])} m/s, painter works ${r2(a[3])} -> ${r2(b[3])} at level 6`,
    [0, 1, 2, 3].every((i) => Math.abs(b[i] / a[i] - 1.6) < 0.03));
  [a, b] = await pair('pro', 'tips', pay, 6);
  t.row('PRO_UPGRADES.tips', '+3 % on every payout per level', `the same car pays ${usd(a)} -> ${usd(b)} at level 6`, Math.abs(b / a - 1.18) < 0.02);
  [a, b] = await pair('pro', 'truck', (ctx) => ctx.vehicles.get('tow').maxSpeed(), 5);
  t.row('PRO_UPGRADES.truck', '+6 % truck speed per level (you at the wheel)', `top speed ${r1(a)} -> ${r1(b)} m/s at level 5`, Math.abs(b / a - 1.3) < 0.01);
  [a, b] = await pair('pro', 'renown', () => S.addFame(100), 5);
  t.row('PRO_UPGRADES.renown', '+15 % fame per level', `100 fame counts ${a} -> ${b} at level 5`, Math.abs(b / a - 1.75) < 0.01);

  const boost = async (kind, measure) => { const ctx = await load(G, 'town'); const x = measure(ctx); S.activateBoost(kind); return [x, measure(ctx)]; };
  [a, b] = await boost('income', pay);
  t.row('BOOSTS.income', '2x income', `the same car pays ${usd(a)} -> ${usd(b)}`, Math.abs(b / a - 2) < 0.02);
  [a, b] = await boost('speed', run);
  t.row('BOOSTS.speed', 'you move faster', `${r2(a)} m/s -> ${r2(b)} m/s`, b > a * 1.4);
  void state; void C;
}

// ---- PROPERTIES: every level of every place that is for sale
const lv = (id, l) => (s) => { s.town.managers = []; if (l) s.town.props[id] = l; else delete s.town.props[id]; };

/** Car wash: 3 minutes of traffic at each level. */
export async function wash(t) {
  const G = await bootGame(null), { S, C, state } = G;
  const seen = [];
  for (let l = 0; l <= 3; l++) {
    const ctx = await load(G, 'town', lv('wash', l));
    away(ctx);
    let fame = 0; const off = G.events.on('fame:changed', (e) => { if (e.delta && Math.abs(e.delta - C.FAME.xp.washT3 * (1 + S.proValue('renown'))) < 1e-6) fame++; });
    const n0 = state.stats.repaired, w0 = state.town.stats.washes;
    G.step(180);
    off?.();
    const coins = ctx.piles.find((p) => Math.abs(p.trigger.x - C.WASH.pile.x) < 0.1 && Math.abs(p.trigger.z - C.WASH.pile.z) < 0.1);
    seen.push({ cars: state.stats.repaired - n0, washed: state.town.stats.washes - w0, coins: coins ? coins.amount + coins.incoming : 0, fee: S.washFee(1), fame });
  }
  const w = (i) => `${seen[i].washed} of ${seen[i].cars} cars washed in 3 min, ${usd(seen[i].coins)} on the pile`;
  t.row('PROPERTIES.wash.1', 'cars leaving the garage pay for a wash', w(1), seen[0].coins === 0 && seen[1].washed > 0 && seen[1].coins > 0);
  t.row('PROPERTIES.wash.2', 'pays double, clean cars wash too', `${w(2)}; fee ${usd(seen[1].fee)} -> ${usd(seen[2].fee)}`, seen[2].fee >= seen[1].fee * 2 && seen[2].washed > seen[1].washed);
  t.row('PROPERTIES.wash.3', 'more money, more fame', `${w(3)}; fee ${usd(seen[2].fee)} -> ${usd(seen[3].fee)}, fame from ${seen[2].fame} -> ${seen[3].fame} washes`, seen[3].fee >= seen[2].fee * 1.9 && !seen[2].fame && seen[3].fame >= seen[3].washed * 0.8);
}

/** Lounge: patience, and tips on the tray (4 minutes at each level). */
export async function lounge(t) {
  const G = await bootGame(null), { C, state } = G;
  const seen = [];
  for (let l = 0; l <= 2; l++) {
    const ctx = await load(G, 'town', lv('lounge', l));
    away(ctx);
    let bill = 0; const off = G.events.on('car:repaired', (e) => { if (e.speedy && e.facility === 'garage') bill += e.total; });
    G.step(l ? 240 : 30);
    off?.();
    const tips = G.game.lounge?.tips;
    const onTray = tips ? tips.amount + tips.incoming : 0;
    seen.push({ patience: ctx.facilities.garage.h('patience', { vip: false }), bill, tray: onTray, stat: state.town.stats.tips });
    if (l) {
      const c0 = state.cash;
      ctx.player.teleport(C.LOUNGE.tipTray.x + 0.8, C.LOUNGE.tipTray.z + 0.6); G.step(2);
      t.ok(`lounge ${l}: walking past the tray collects it`, state.cash - c0 >= Math.round(onTray) && onTray > 0, `${state.cash - c0} of ${onTray}`);
    }
  }
  for (const l of [1, 2]) {
    const L = seen[l], want = C.LOUNGE.tiers[l];
    t.row(`PROPERTIES.lounge.${l}`, `wait ${Math.round((want.patience - 1) * 100)} % longer, happy customers tip ${want.tip * 100} %`,
      `patience ${r1(seen[0].patience)} s -> ${r1(L.patience)} s; ${usd(L.tray)} on the tray from ${usd(L.bill)} of bills (${r1(L.tray / L.bill * 100)} %)`,
      Math.abs(L.patience / seen[0].patience - want.patience) < 0.01 && L.tray > 0 && L.tray / L.bill > want.tip * 0.75 && L.tray / L.bill <= want.tip * 1.02);
  }
}

/** Paint shop and ferry. */
export async function paintAndFerry(t) {
  const G = await bootGame(null), { S, state } = G;
  let ctx = await load(G, 'town', lv('paint', 0));
  const none = !ctx.facilities.paint;
  ctx = await load(G, 'town', lv('paint', 1));
  G.step(40);
  t.row('PROPERTIES.paint.1', 'a paint shop with its own customers', `customers in 40 s: ${none ? 0 : '?'} -> ${ctx.facilities.paint?.cars.list.length}`, none && ctx.facilities.paint?.cars.list.length > 0);
  // the ticket: "Not yet" and a reload must not cost it
  const { ui } = await import('../lib/stub-ui.mjs');
  let asked = 0, sail = null; ui.showFerry = (go) => { asked++; sail = go; };
  ctx = await load(G, 'max');
  const at = G.C.PROPERTIES.ferry.pad, c0 = state.cash;
  ctx.player.teleport(at.x, at.z + 3); G.step(0.3); ctx.player.teleport(at.x, at.z); G.step(4);
  t.ok('ferry: paying asks to sail', asked === 1 && state.town.props.ferry === 1 && state.cash <= c0 - 2e6 + 1e5, `asked ${asked}, paid ${c0 - state.cash}`);
  const again = () => { G.ctx.player.teleport(at.x, at.z + 3); G.step(0.3); G.ctx.player.teleport(at.x, at.z); G.step(1); };
  again();
  t.ok('ferry: after "Not yet" the pad asks again, for free', asked === 2 && !!sail, `asked ${asked}`);
  S.save(); S.load(); G.game.rebuild(); again();
  t.ok('ferry: and after a reload', asked === 3, `asked ${asked}`);
  const level = state.shopLevel;
  sail(); G.step(0.5); t.ok('ferry: it comes for him, nothing has happened yet', !!G.ctx.ferry.trip && state.shopLevel === level);
  G.step(120, 1 / 30, () => G.ctx.ferry.trip?.stage === 'open'); G.ctx.player.teleport(47.4, 21.3); G.step(30, 1 / 30, () => state.shopLevel > level); G.step(20);      // (the whole way: checks/ferry-sail.mjs)
  t.ok('ferry: sailing goes to the next town', state.shopLevel === level + 1 && !state.town.open);
  const b = S.repairPayout(['tire'], {}).total / S.collectionMult(), a = G.C.PROBLEMS.tire.price;
  t.row('PROPERTIES.ferry.1', 'everything pays 3x in the next town', `a tyre job pays ${usd(a)} -> ${usd(b)} (without fame, upgrades and collection)`, Math.abs(b / a - 3) < 0.05);
}

/** Tow truck: calls come in, level 2 is faster and pays more, level 3 answers calls alone. */
export async function dispatcher(t) {
  const G = await bootGame(null), { C, state } = G;
  const lv = (l) => (s) => { s.town.props.tow = l; s.town.pro = {}; s.town.managers = []; s.town.vehicles = {}; if (!l) delete s.town.props.tow; };
  const seen = [];
  for (let l = 0; l <= 3; l++) {
    const ctx = await load(G, 'town', lv(l));
    ctx.player.teleport(18, 9.3);                      // in the garden: not in the truck's way
    const o = { calls: 0, pay: 0, speed: ctx.vehicles.get('tow')?.maxSpeed() || 0 };
    const offs = [G.events.on('rescue:call', () => { o.calls++; }), G.events.on('car:repaired', (e) => { if (e.car?.rescue) { o.pay = Math.max(o.pay, e.car.payMult); o.fast = e.car.rescue.fast; } })];
    G.step(l === 3 ? 300 : 20, 1 / 30, () => l === 3 && o.pay > 0);
    offs.forEach((f) => f?.());
    o.rescues = state.town.stats.rescues;
    seen.push(o);
  }
  const R = C.RESCUE;
  t.row('PROPERTIES.tow.1', 'a truck and rescue calls', `calls in 20 s ${seen[0].calls} -> ${seen[1].calls}, truck ${r1(seen[1].speed)} m/s`, seen[0].calls === 0 && seen[1].calls > 0 && seen[1].speed > 0);
  t.row('PROPERTIES.tow.2', 'faster, better paid rescues', `truck ${r1(seen[1].speed)} -> ${r1(seen[2].speed)} m/s; pay x${R.payMult[0]} -> x${R.payMult[1]}, calls after ${R.interval[0]}-${R.interval[1]} s -> x${R.intervalMultLv2}`, seen[2].speed > seen[1].speed && R.payMult[1] > R.payMult[0]);
  t.row('PROPERTIES.tow.3', 'calls get answered for you', `rescues without the player ${seen[2].rescues} -> ${seen[3].rescues}, the car paid x${r2(seen[3].pay)}${seen[3].fast ? ' (with the fast bonus)' : ''}`,
    seen[2].rescues === 0 && seen[3].rescues > 0 && seen[3].pay >= R.payMult[2]);
}

/** MANAGERS: the cash of every bay ends up in the safe, nothing gets lost, the player collects it there. */
export async function managers(t) {
  const G = await bootGame(null), { S, C, state } = G;
  const sum = (fac) => fac.bays.list.filter(Boolean).reduce((n, b) => n + b.pile.amount + b.pile.incoming, 0);
  for (const id of ['garage', 'paint']) {
    const got = [];
    for (const on of [false, true]) {
      const ctx = await load(G, 'late', (s) => { s.town.managers = on ? [id] : []; });
      away(ctx);
      const off = S.offlineRate();
      let paid = 0;
      const offs = [G.events.on('car:repaired', (e) => { if (e.facility === id) paid += e.total; }), G.events.on('respray:done', (e) => { if (e.facility === id) paid += e.cash; })];
      G.step(120);
      offs.forEach((f) => f?.());
      const o = { paid, floor: sum(ctx.facilities[id]), safe: state.town.safes[id] || 0, off };
      if (on) {
        t.near(`${id}: floor + hands + safe = everything paid`, o.floor + o.safe, paid, 0.001);
        // a reload keeps what the manager has
        S.save(); S.load(); G.game.rebuild(); G.step(0.2);
        t.near(`${id}: the safe survives a reload`, state.town.safes[id], o.safe, 0.001);
        const m = G.ctx.managers.list[id], c0 = state.cash;
        const inSafe = m.pile.amount;
        G.ctx.player.teleport(C.MANAGERS[id].safe.x - 0.95, C.MANAGERS[id].safe.z + 0.9); G.step(1.5);
        t.ok(`${id}: the player empties the safe in one go`, inSafe > 0 && state.cash - c0 >= inSafe, `${state.cash - c0} of ${inSafe}`);
      }
      got.push(o);
    }
    const [a, b] = got;
    t.row('MANAGERS.' + id, id === 'paint' ? 'cash to one safe, full income while away' : 'cash to one safe',
      `in the safe after 2 min ${usd(a.safe)} -> ${usd(b.safe)} of ${usd(b.paid)}${id === 'paint' ? `; offline income of the town ${usd(a.off * 60)} -> ${usd(b.off * 60)} a minute` : ''}`, a.safe === 0 && b.safe > b.paid * 0.5 && (id !== 'paint' || b.off > a.off));
  }
}
