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
  t.ok(`${name}: finished by hand`, took > 0, took > 0 ? `${took.toFixed(0)} s` : 'stuck at ' + at(G) + ' ' + JSON.stringify(P.state()).slice(0, 300));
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
    t.ok(`${name}: the yard pays the base price at once`, s > 0 && paid === want && S.cash >= cash + paid * 0.99 && !S.town.project, `${paid} of ${want}`);
  } else {
    const c = G.ctx.showroom.cars[0], price = G.ctx.showroom.price(c.r);
    t.ok(`${name}: the showroom asks 1.6 times as much`, Math.abs(price - want * 1.6) <= 1);
    G.step(100, 1 / 20); t.ok(`${name}: nobody buys a car that is not for sale`, G.ctx.showroom.cars.length === 1);
    const s = G.ctx.showroom.slots[c.r.slot]; G.ctx.player.teleport(s.x, s.z + 3.1); G.step(1.2, 1 / 30, () => { G.stick.mag = 0; });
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
