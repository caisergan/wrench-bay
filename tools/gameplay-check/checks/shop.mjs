// The market at Pump & Go (src/game/gas-shop.js): drivers who fetch something while their car is filled, shoppers at the fruit (level 5). In the right order, through nobody and
// nothing, everybody gets home, no car waits long for its driver, the money is the same.
import { bootGame, presetSave } from '../lib/world.mjs';
import { createGasBot } from '../lib/places-bot.mjs';
import { watchPeople } from '../lib/people.mjs';

const DT = 1 / 30, AT = { x: -51.9, z: 8.2 }, FAR = { x: 0, z: 2.4 }, l = (q, n = 4) => `${q.length}: ${[...new Set(q)].slice(0, n).join(' | ')}`;
async function boot(level, edit = null) {
  const s = await presetSave('late'); delete s.town.props.quickfit; s.town.props.gas = level; edit?.(s); const G = await bootGame(s, { env: true }); await 0; G.gas = () => G.ctx.gas; G.shop = () => G.ctx.gas.shop; return G;
}
/** Everybody who buys something, every frame: where they are, what they have done, in which order; and what stands or drives there. */
function follow(G, runs = false) {      // runs: the boss runs about and into them; where he pushes somebody (and three seconds later) is his doing
  const at = new Map(), order = [], inCar = [], inPump = [], jump = [], gone = [], waits = [], trips = [], left = [], street = []; let hand = 0;
  const ORDER = { out: ['east'], east: ['over'], over: ['line', 'east'], line: ['west'], west: ['back'], back: ['home', 'west'], home: ['in'], in: ['gone'] };
  return { order, inCar, inPump, jump, gone, waits, trips, left, street,
    look() {
      const shop = G.shop(), t = G.time, P = new Set(shop.people), level = G.ctx.gas.places.length;
      for (const w of P) {
        const d = !!w.v, st = d ? w.state : shop.shoppers.find((q) => q.w === w).step, near = G.ctx.near(w.pos, 0); let q = at.get(w); if (!q) at.set(w, (q = { st, t, t0: t, x: w.pos.x, z: w.pos.z, d, seq: [st] }));
        if (st !== q.st) { q.seq.push(st); if (d && !ORDER[q.st]?.includes(st)) order.push(`driver ${q.st} > ${st}`); q.st = st; q.t = t; }
        const s = Math.hypot(w.pos.x - q.x, w.pos.z - q.z); if (runs && !G.ctx.crowd.me.off && Math.hypot(w.pos.x - G.ctx.player.pos.x, w.pos.z - G.ctx.player.pos.z) < 1) q.push = t + 3; const his = q.push > t; if (s > 0.16 && !his && near && st !== 'out' && st !== 'in' && st !== 'come') jump.push(`${st} ${s.toFixed(2)} m at ${w.pos.x.toFixed(1)},${w.pos.z.toFixed(1)}`); q.x = w.pos.x; q.z = w.pos.z; q.last = t;
        if (st === 'come' || !near || his || st === 'out' || st === 'in') continue;
        for (const c of G.ctx.traffic.cars) { const a = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = w.pos.x - c.pos.x, dz = w.pos.z - c.pos.z, over = Math.min(c.width / 2 + 0.12 - Math.abs(dx * k - dz * a), c.half + 0.12 - Math.abs(dx * a + dz * k)); if (over > 0) inCar.push(`${d ? 'driver' : 'shopper'} ${st} ${over.toFixed(2)} m in a ${c.look?.type} at ${w.pos.x.toFixed(1)},${w.pos.z.toFixed(1)}${c.stopped ? '' : ` that comes, v ${c.speed.toFixed(1)}`} (${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(1)}${c.hold ? ', held' : ''})`); }
        if (!runs) for (const s of G.ctx.gas.places) if (s.hose && s.at !== 'rest') { const a = s.pump.outlet.getWorldPosition(new w.pos.constructor()), b = s.hose.nozzle.getWorldPosition(new w.pos.constructor()), x = b.x - a.x, z = b.z - a.z, u = Math.max(0, Math.min(1, ((w.pos.x - a.x) * x + (w.pos.z - a.z) * z) / (x * x + z * z || 1))); if (Math.hypot(a.x + x * u - w.pos.x, a.z + z * u - w.pos.z) < 0.2) inPump.push(`${st} through the hose at ${w.pos.x.toFixed(1)},${w.pos.z.toFixed(1)}`); }
      }
      for (const [w, q] of at) if (!P.has(w)) { at.delete(w); const secs = t - q.t0; trips.push({ d: q.d, secs, bag: q.d ? q.seq.includes('west') : q.seq.includes('home'), seq: q.seq }); if (q.d && q.st !== 'in') gone.push(q.seq.join(' ')); }
      for (const v of G.gas().cars) if (v.state === 'leave' && shop.away(v)) v.w0 = (v.w0 || 0) + DT; else if (v.w0 && !v.noted) { v.noted = 1; waits.push(v.w0); }
      for (const v of G.gas().cars) if (v.state === 'leave' && v.went && v.trip) left.push('gone without the driver');
      // (a car that waits for a pump: its tail does not stand in the way on the avenue's pavement. Somebody whom a car that turns in has pushed off it is pedestrians.js' matter)
      for (const v of G.gas().cars) if (v.state === 'come' && v.car.speed < 0.1 && v.car.pos.z < 0.6) for (const w of G.ctx.walkers.list) { const c = v.car, a = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = w.pos.x - c.pos.x, dz = w.pos.z - c.pos.z; if (!P.has(w) && G.ctx.near(w.pos, 0) && Math.abs(w.pos.x + 50.5) < 0.6 && !(runs && Math.hypot(w.pos.x - G.ctx.player.pos.x, w.pos.z - G.ctx.player.pos.z) < 3) && Math.abs(dx * k - dz * a) < c.width / 2 + 0.05 && Math.abs(dx * a + dz * k) < c.half + 0.05) street.push(`${w.state} at ${w.pos.x.toFixed(1)},${w.pos.z.toFixed(1)} in a ${c.look?.type} (${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(1)})`); }
      for (const w of G.ctx.walkers.list) if (w.bag && w.actName !== 'bag' && !(w.waving > 0) && G.ctx.near(w.pos, 0)) { if (w.bagless) hand++; w.bagless = true; } else w.bagless = false;
    }, get hand() { return hand; } };
}
const view = async (G) => { const { camTarget } = await import('../lib/stub-engine.mjs'); return () => camTarget.set(G.ctx.player.pos.x, 0, G.ctx.player.pos.z); };      // (the stand-in camera goes along)
/** Eight minutes: still = the boss stands by; bot = he fills one car after the other; walk = he runs about between them all. */
async function busy(t, level, how, minutes = 8) {
  const G = await boot(level), f = follow(G, how === 'walk'), w = watchPeople(G, how === 'walk' ? { only: (o) => o.v?.trip === o || G.shop().people.includes(o) } : {}), look = await view(G), bot = how === 'bot' && (await createGasBot(G)), name = `level ${level}, ${how}`; G.ctx.player.teleport(AT.x, AT.z); let turn = 0; const c0 = G.gas().counts.cars;
  if (process.env.CH) { G.C.GAS.shop.chance = +process.env.CH; if (process.env.CH === '0') G.C.GAS.shop.shoppers = 0; }
  G.step((+process.env.MIN || minutes) * 60, DT, (dt) => {
    look(); if (bot) bot.step(dt); else if (how === 'walk') { const p = G.ctx.player.pos; if ((turn -= dt) <= 0) { turn = 0.4 + Math.random(); const a = Math.random() < 0.5 || Math.hypot(p.x + 56, p.z - 2) > 6 ? Math.atan2(-56 - p.x + Math.random() * 6 - 3, 2 - p.z + Math.random() * 8 - 4) : Math.random() * 6.3; G.stick.x = Math.sin(a); G.stick.z = Math.cos(a); G.stick.mag = Math.random() < 0.3 ? 0 : 1; } } else G.stick.mag = 0;
    f.look(); w.look(dt); return false;
  });
  const d = f.trips.filter((q) => q.d), s = f.trips.filter((q) => !q.d && q.bag), S = G.shop(), max = (q) => (q.length ? Math.max(...q) : 0), mid = (q) => (q.length ? [...q].sort((a, b) => a - b)[q.length >> 1] : 0);
  if (process.env.WHY) console.log(name, 'cars', G.gas().counts.cars - c0, 'hits', G.gas().counts.hits, JSON.stringify(S.counts), 'drivers s', d.map((q) => q.secs.toFixed(0)).join(' '), 'shoppers s', s.map((q) => q.secs.toFixed(0)).join(' '), 'wait s', f.waits.map((q) => q.toFixed(1)).join(' '));
  t.ok(`${name}: drivers get out, buy, get in again, each with a bag${how === 'bot' ? '; the boss still fills one after the other' : ''}`, (how === 'bot' ? G.gas().counts.hits > 7 * minutes : d.length >= (how === 'walk' ? 3 : 6)) && d.every((q) => q.bag) && !f.order.length && !f.gone.length && !f.left.length, `${d.length} trips, ${G.gas().counts.hits} round numbers by the boss, ${l([...f.order, ...f.gone, ...f.left])}`);
  t.ok(`${name}: shoppers ${level < 5 ? 'only from level 5 on' : 'look, take, pay and go home with a bag'}`, level < 5 ? !S.counts.shoppers && !S.shoppers.length : s.length >= 8, `${s.length} of them`);
  t.ok(`${name}: nobody is in a car, a pump or a hose`, !f.inCar.length && !f.inPump.length, l([...f.inCar, ...f.inPump])); t.ok(`${name}: nobody on the pavement walks through a car that waits`, !f.street.length, l(f.street)); t.ok(`${name}: they walk, they do not hop about`, !f.jump.length, l(f.jump));
  t.ok(`${name}: a full car does not wait long for its driver`, max(f.waits) < 14 && (f.waits.length < 4 || mid(f.waits) < 5), `${f.waits.length} waited, middle ${mid(f.waits).toFixed(1)}, most ${max(f.waits).toFixed(1)} s`);
  t.ok(`${name}: nobody is away for long`, max(d.map((q) => q.secs)) < 45, `${max(d.map((q) => q.secs)).toFixed(0)} s, ${S.counts.round} had to walk round the pumps`); t.ok(`${name}: the bag stays in the hand on the way home`, f.hand < 5, f.hand);
  // (the boss runs at them for eight minutes: once in a while he has somebody against the wall for a moment, 0.2 s a line; they get out of there at once)
  if (how === 'walk' && w.through.length < 4 && w.through.every((q) => q.includes('+ player'))) w.through.length = 0; w.judge(t, name);
}
export const shopFirst = (t) => busy(t, 1, 'still'), shopSecond = (t) => busy(t, 3, 'still'), shopMarket = (t) => busy(t, 5, 'still'), shopBot = (t) => busy(t, 5, 'bot'), shopWalk = (t) => busy(t, 5, 'walk');

/** The boss stands exactly where they want to cross, before the door, at the hatch: they find another way, and the car goes. */
export async function shopInTheWay(t) {
  for (const [what, level, at] of [['on their way across', 1, (d) => ({ x: -54.5, z: d.z ?? 2.05 })], ['on their way across', 5, (d) => ({ x: -54.5, z: d.z ?? 0.45 })], ['at the car door', 5, (d) => ({ x: -53.5, z: d.v.car.pos.z - 0.45 })], ['at the hatch', 5, () => ({ x: -57.54, z: -1.16 })], ['in the lane behind the pumps', 5, () => ({ x: -58.0, z: 3.6 })]]) {
    const G = await boot(level), f = follow(G, true), look = await view(G); G.C.GAS.shop.chance = 1; G.ctx.player.teleport(AT.x, AT.z); let put = 0;
    G.step(210, DT, () => { look(); G.stick.mag = 0; const d = G.shop().drivers[0]; if (put <= 0 && put > -1) G.ctx.player.teleport(AT.x, AT.z); if (d && !(put > 0) && ['over', 'west', 'home'].includes(d.state)) { put = 18; const q = at(d); G.ctx.player.teleport(q.x, q.z); } put -= DT; f.look(); return false; });
    const d = f.trips.filter((q) => q.d); t.ok(`level ${level}, the boss stands ${what}: the drivers get home all the same`, d.length >= 4 && !f.order.length && !f.gone.length && !f.left.length && !f.inCar.length && Math.max(...d.map((q) => q.secs)) < 45, `${d.length} trips, ${d.map((q) => q.secs.toFixed(0)).join(' ')} s, ${G.shop().counts.round} round the pumps, ${l([...f.order, ...f.gone, ...f.left, ...f.inCar])}`);
  }
}
/** The till earns the same with and without them. */
export async function shopMoney(t) {
  const earn = async (on) => { const G = await boot(5, (s) => { s.town.tills = { ...s.town.tills, gas: 0 }; }); if (!on) { G.C.GAS.shop.chance = 0; G.C.GAS.shop.shoppers = 0; } else { G.C.GAS.shop.chance = 0.5; G.C.GAS.shop.shoppers = 2; } G.ctx.player.teleport(AT.x, AT.z); const look = await view(G), a = G.gas().till.amount; G.step(240, DT, () => { look(); G.stick.mag = 0; return false; }); return { v: G.gas().till.amount - a, bags: G.shop().counts.bags }; };
  const a = await earn(false), b = await earn(true); t.near('the till has earned the same after four minutes', b.v, a.v, 0.005); t.ok('... and they did buy something', !a.bags && b.bags > 5, `${b.bags} bags`);
}
/** In every step: the boss leaves, the game is closed, the place gets a new level. Nobody is left over, and it goes on. */
async function leaves(t, part) {
  const at = (G, n) => (n.startsWith('s:') ? G.shop().shoppers.find((q) => q.step === n.slice(2)) : G.shop().drivers.find((d) => d.state === n));
  for (const [n, how, level] of [...['out', 'east', 'over', 'line', 'west', 'back', 'home', 'in'].flatMap((n) => [[n, 'walk', 5], [n, 'reload', 3], [n, 'level', 1], [n, 'level', 4]]), ...['s:come', 's:crate', 's:take', 's:line', 's:home'].flatMap((n) => [[n, 'walk', 5], [n, 'reload', 5]])].filter((_, i) => i % 4 === part)) {
    let G = await boot(level); const look = await view(G), still = () => { look(); G.stick.mag = 0; return false; }; G.C.GAS.shop.chance = 1; G.ctx.player.teleport(AT.x, AT.z); G.step(150, DT, () => { still(); return !!at(G, n); }); const was = !!at(G, n); G.step(0.3, DT, still); let left = 0;
    if (how === 'level') G.game.buy('gas'); else { if (how === 'reload') { G = await bootGame(JSON.parse(JSON.stringify(G.state))); await 0; G.gas = () => G.ctx.gas; G.shop = () => G.ctx.gas.shop; } G.ctx.player.teleport(FAR.x, FAR.z); G.step(4, DT, still); left = G.shop().people.length + G.ctx.movers.filter((m) => m.owner?.constructor.name === 'Driver').length + G.ctx.crowd.list.filter((o) => o.constructor.name === 'Driver').length + G.ctx.walkers.list.filter((w) => w.state === 'script' && Math.hypot(w.pos.x + 56, w.pos.z) < 9).length; }
    G.ctx.player.teleport(AT.x, AT.z); const f = follow(G), c = G.gas().counts.cars, b = G.shop().counts.bags; G.step(60, DT, () => { still(); f.look(); return false; });
    t.ok(`${n} at level ${level}, ${how === 'walk' ? 'the boss leaves' : how === 'reload' ? 'the game is closed' : 'a new level'}: nobody left over, it goes on`, was && !left && !f.gone.length && !f.left.length && !f.order.length && !f.inCar.length && G.gas().counts.cars > c + 1 && G.shop().counts.bags > b, JSON.stringify([was, left, f.gone, f.left, f.order, f.inCar.slice(0, 2), G.gas().counts.cars - c, G.shop().counts.bags - b, G.shop().state()]).slice(0, 420));
  }
}
export const shopLeave1 = (t) => leaves(t, 0), shopLeave2 = (t) => leaves(t, 1), shopLeave3 = (t) => leaves(t, 2), shopLeave4 = (t) => leaves(t, 3);
