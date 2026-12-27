// One player, one seed: the real game from an empty save (or --save file) to the ferry. Started by curve.mjs; alone for a look:
//   node tools/balance/play.mjs who=normal seed=1 [full] [set=FAME.xp.vip:8;...] [policy=garage] [town2] [until=60] [save=file.json] [saves=dir] [from=minutes]
// Not full: `play` seconds for real, then up to `skip` seconds at the rates measured (what is bought meanwhile works from the next real stretch on).
// The first part, until the garage is complete, is always played for real.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { bootGame, src } from '../gameplay-check/lib/world.mjs';
import { createLedger, fakeClock, seeded } from './lib/ledger.mjs';
import { createPlayer, toysOf, DT } from './lib/player.mjs';
import { light } from './lib/light.mjs';
import { createPastimes } from './lib/pastimes.mjs';
import { offers, createTaste } from './lib/shop.mjs';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; }));
const who = A.who || 'normal', full = !!A.full, PLAY = +(A.play || 30), SKIP = +(A.skip || 75), UNTIL = +(A.until || 330) * 60, BLOCK = 240;
const clock = fakeClock(); seeded(A.seed || 1);
// what if: set=FAME.xp.vip:8;PROPERTIES.ferry.levels.0.price:3e6
if (A.set) { const K = await import('./lib/whatif.mjs'); K.apply(await src('config.js'), A.set); }
const G = await bootGame(A.save ? JSON.parse(readFileSync(A.save, 'utf8')) : null, { env: true }), { S, C, state } = G, L = createLedger(G), me = await createPlayer(G, who), taste = createTaste(A.policy || 'usual');
await light();
const t0 = performance.now(), out = { who, seed: +(A.seed || 1), full, policy: A.policy || 'usual', buys: [], minutes: [], marks: {}, saves: [], toys: {}, notes: [] };
let t = +(A.from || 0) * 60, next = null, lastBuy = t, minute = t, short = 0, block = 0, blocked = 0, booted = 0, nothing = 0; clock.t = t;
const cash = () => state.cash, mark = (k) => { if (!(k in out.marks)) out.marks[k] = +(t / 60).toFixed(2); };
if (A.town2) { S.nextShop(); G.game.rebuild(); out.town2 = true; }              // (save=somebody at the ferry: the next town from its first minute, as after the voyage)
if (A.save) G.ctx.player.teleport(0, 2.4);

function keep(name) { if (!A.saves) return; mkdirSync(A.saves, { recursive: true }); S.save(); const f = `${A.saves}/${name}.json`; writeFileSync(f, JSON.stringify(state)); out.saves.push({ name, t: +(t / 60).toFixed(1), file: f }); }
function shopping() {
  for (let i = 0; i < 6; i++) {
    const { out: list, locked } = offers(G), ferry = list.find((o) => o.kind === 'ferry');
    if (!next || !list.some((o) => o.id === next.id)) next = ferry || taste(list);
    else if (ferry) next = ferry;
    if (!next) { nothing++; return; } next = list.find((o) => o.id === next.id);
    const rate = L.total(), soon = cash() + rate * (t < 1800 ? 240 : t < 3600 ? 480 : 720);
    // a wreck wants its money too: while somebody walks to the yard, only what leaves enough is bought
    if (cash() < next.price) return;
    if (next.kind === 'ferry') { mark('ferry'); out.buys.push({ t: +(t / 60).toFixed(2), id: 'ferry', price: next.price, wait: +((t - lastBuy) / 60).toFixed(2), choice: 1, cash: cash() }); return 'done'; }
    const choice = list.filter((o) => o.price <= soon).length, q = next, ok = q.buy(); if (ok === false) { next = taste(list.filter((o) => o.id !== q.id && o.price <= cash())); if (!next) return; continue; }
    out.buys.push({ t: +(t / 60).toFixed(2), id: q.id, kind: q.kind, price: q.price, wait: +((t - lastBuy) / 60).toFixed(2), choice, near: list.length, fameWait: locked.filter((o) => o.reason === 'fame' && o.price <= cash()).length, cash: Math.round(cash()), rate: Math.round(rate * 60) });
    lastBuy = t; next = null; me.chores(6);
    if (state.town.open) mark('town'); if (C.UNLOCKS.every((u) => S.isUnlocked(u.id))) { if (!('garage' in out.marks)) { mark('garage'); keep('garage'); } }
    if (q.kind === 'place') { mark(q.id); }
    if (S.ownsAllProperties()) mark('all places');
  }
}
/** Which toy next: the one played least so far (the garage counts for two, it is where one comes home to). A begun project car is finished first. */
const had = {}, HOMELY = { garage: 2, rescue: 2 };
function choose() {
  if (A.toy) return A.toy; if (who === 'idle') return 'garage';
  const list = toysOf(G).filter((k) => !(k === me.block && t < blocked)); me.bots.project.buy = me.toy !== 'project'; if (list.includes('project') && state.town.project && me.toy === 'project') return 'project';      // (this one is finished, but no new wreck is bought before something else had its turn)
  const least = Math.min(...Object.values(had), 1e9); for (const k of list) had[k] ??= least === 1e9 ? 0 : least;       // (a new toy starts level with the others)
  if (list.includes('rescue')) list.splice(list.indexOf('garage'), 1);                      // (calls come while one is in the garage)
  return list.sort((a, b) => had[a] - had[b] || Math.random() - 0.5)[0];
}
for (const k of ['project:bought', 'classic:restored', 'classic:sold']) G.events.on(k, (e) => { (out.cars ||= []).push(`${(t / 60).toFixed(1)} ${k.split(':')[1]} ${e.id}${e.value ? ' $' + Math.round(e.value / 1000) + 'K' + (e.showroom ? ' showroom' : ' yard') : ''}`); });
// Two cars that wait for each other for good are a matter of the street, not of money: who has stood on his way for 40 s is put where he wants to go. Counted: `jams` (each one is a fault of the street; jams=0 leaves it alone).
const still = new Map(); let jams = 0;
function unjam(dt) {
  if (A.jams === '0') return; const g = G.ctx.facilities.garage, queued = g.cars.lane.filter((c) => c.mode === 'queued').length;
  for (const c of still.keys()) if (!G.ctx.allCars.includes(c)) still.delete(c);
  for (const c of G.ctx.allCars) {
    if (!['reversing', 'valet', 'exiting', 'toPickup', 'offerIn', 'arriving'].includes(c.mode) || (c.mode === 'arriving' && (queued > 2 || c.fac !== g))) { still.delete(c); continue; }
    const q = still.get(c); if (!q || Math.hypot(q.x - c.pos.x, q.z - c.pos.z) > 0.4) { still.set(c, { x: c.pos.x, z: c.pos.z, t: 0 }); continue; }
    if ((q.t += dt) > 40) { q.t = 20; c.asks = false; const e = c.path?.[c.path.length - 1]; if (e) { c.pos.set(e.x, 0, e.z); c.path.splice(0, c.path.length - 1); } if (!q.told) { q.told = true; jams++; if (A.debug || jams < 4) (out.jamAt ||= []).push(`${(t / 60).toFixed(1)} ${c.mode} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`); } }
  }
}
let fameL = S.fameLevel();
function boost() { if (who === 'idle') return 0; const b = state.boosts; if (Date.now() >= b.incomeReadyAt && (who === 'busy' || Math.random() < 0.02)) S.activateBoost('income'); return who === 'busy' ? C.BOOSTS.income.duration / (C.BOOSTS.income.duration + C.BOOSTS.income.cooldown) : 0.27; }
function second(dt) {                                   // once a second of the game's time
  unjam(dt);
  if (S.owns('vip') && cash() >= C.PROPERTIES.ferry.levels[0].price * S.shopMult()) mark('ferry money'); if (S.fameLevel() >= C.PROPERTIES.ferry.levels[0].fame) mark('fame for the ferry');
  L.sweep(); L.tick(dt); if (shopping() === 'done') return true;
  if (S.fameLevel() !== fameL) { fameL = S.fameLevel(); mark('fame ' + fameL); if ([5, 7, 9, 11, 13, 15, 17, 19].includes(fameL)) keep('fame' + String(fameL).padStart(2, '0')); }
  while (minute <= t) { const r = L.rates(), row = { t: Math.round(minute / 60), cash: Math.round(cash()), gems: Math.round(state.gems), fame: fameL + S.fameProgress().frac, fameRate: +(L.fameRate() * 60).toFixed(1), toy: me.toy, nothing: offers(G).out.length === 0, r: {} }; for (const k in r) row.r[k] = Math.round(r[k] * 60); out.minutes.push(row); minute += 60; }
  if (state.missions) { /* claimed once a day by hand, not here */ }
  if (me.block) { blocked = t + 600; if (me.toy === me.block && me.go('garage')) block = 0; }
  if (!me.needed() && (had[me.toy] = (had[me.toy] || 0) + dt / (HOMELY[me.toy] || 1), block -= dt) <= 0) { const n = choose(); if (me.go(n)) block = BLOCK * (0.7 + Math.random() * 0.6); }
  return false;
}
// Pastimes, now and then, from the finished garage on (lib/pastimes.mjs): the town goes on with its staff alone meanwhile. fun=0: nobody has any.
const fun = await createPastimes(G, L, who, A.fun === undefined ? 1 : +A.fun), away = (T) => {
  if (full) { me.away = true; let done = false, a = 0; G.step(T, DT, (dt) => { clock.t += dt; t += dt; me.step(dt); if ((a += dt) >= 1) { done = second(a); a = 0; } return done; }); me.away = false; return done; }
  for (const b = boost(); T > 0; T -= 5) { L.skip(5, b, false); t += 5; clock.t += 5; if (shopping() === 'done') return true; } return second(0);
};
let acc = 0, sweepT = 0;
while (t < UNTIL) {
  let end = false; const canSkip = !full && 'garage' in out.marks, len = canSkip ? PLAY : 60;
  G.step(len, DT, (dt) => { clock.t += dt; t += dt; me.step(dt); acc += dt; if ((sweepT += dt) > 60) { sweepT = 0; if (who !== 'idle') me.chores(4); } if (acc >= 1) { boost(); end = second(acc); acc = 0; return end; } return false; });
  if (end) break;
  if ('garage' in out.marks && me.toy !== 'project' && !me.script && G.ctx.player.onFoot) { const f = fun.next(t); if (f) { if (away(f.time)) break; f.end(); } }
  if (canSkip && me.toy !== 'project') {
    let T = SKIP; const b = boost();
    while (T > 0) { const d = Math.min(T, 5); L.skip(d, b); t += d; clock.t += d; T -= d; block -= d; had[me.toy] = (had[me.toy] || 0) + d / (HOMELY[me.toy] || 1); if (shopping() === 'done') { end = true; break; } }
    second(0); if (end) break;
  }
  if (A.debug) { const p = G.ctx.player, f = G.ctx.facilities.garage; if (me.toy === 'project') { const q = G.ctx.project.state(); console.log('   ', JSON.stringify({ next: q.next, haul: q.haul, at: q.rec?.at, id: q.rec?.id, car: q.car?.mode, v: q.v?.mode, key: me.bots.project.key, booths: G.ctx.facilities.paint.bays.active.map((b) => b.phase + (b.canCapture ? ' free' : '')) })); } console.log((t / 60).toFixed(1), Math.round(cash()), next?.id, next?.price, p.mode, p.pos.x.toFixed(1), p.pos.z.toFixed(1), me.toy, me.script, me.garage.mode, 'stack', p.stack.items.map((i) => i.userData.partType).join(), 'bays', f.bays.active.map((b) => b.phase + ':' + (b.car ? b.car.jobs.map((j) => j.type + '-' + j.state + (j.claim ? 'c' : '')).join('+') : '')).join(' '), 'lane', f.cars.lane.length); }
  if (++booted > 5000) break;
}
out.end = +(t / 60).toFixed(1); out.sums = Object.fromEntries(Object.entries(L.sums).map(([k, v]) => [k, Math.round(v)])); out.toys = Object.fromEntries(Object.entries(me.blocks).map(([k, v]) => [k, Math.round(v)])); out.notes = me.log; out.helped = me.helped || 0; out.idle = +(me.idle / me.t).toFixed(2); out.gems = L.gems; out.fun = fun.done; out.jams = jams; out.rescues = me.rescues || 0; out.classics = state.town.classics.length; out.special = G.game.specialState?.();
out.leak = Math.round(L.out - out.buys.reduce((a, b) => a + (b.id === 'ferry' ? 0 : b.price), 0) - L.wrecks); out.cashIn = Math.round(L.in); out.took = +((performance.now() - t0) / 1000).toFixed(1); out.played = +(L.played / 60).toFixed(0); void short;
if (process.send) process.send(out, () => process.exit(0));
else {
  if (A.out) writeFileSync(A.out, JSON.stringify(out));
  console.log(who, 'seed', out.seed, full ? 'full' : 'skipping', '| marks', JSON.stringify(out.marks)); console.log('buys', out.buys.length, '| end', out.end, 'min, played', out.played, 'min in', out.took, 's | idle', out.idle, 'walking', (me.walk / me.t).toFixed(2), '| toys', JSON.stringify(out.toys), '| rescues', out.rescues, 'classics', out.classics, 'helped', out.helped, '|', out.notes.slice(0, 4).join(' / ')); console.log('cash in', out.cashIn, 'counted', Object.values(out.sums).reduce((a, b) => a + b, 0) + Math.round(L.wrecks), 'leak', out.leak); if (out.cars) console.log('project cars:', out.cars.join(', ')); console.log('income by source', JSON.stringify(out.sums));
  if (A.buys) for (const b of out.buys) console.log(String(b.t).padStart(7), b.id.padEnd(18), ('$' + b.price).padStart(9), 'wait', String(b.wait).padStart(5), 'choice', b.choice, 'rate/min', b.rate, 'cash', b.cash);
  process.exit(0);
}
