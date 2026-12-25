// Star customer (src/game/special-star.js), with the real streets in the way: through every shop there is, left alone in every phase, a reload in
// every phase, what is kept free, who is where, and the twelve photos.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { stageSave } from './specials.mjs';

const now = (G) => G.ctx.specials.current;
async function saveOf(stage, drop = []) { const s = await stageSave(stage); for (const d of drop) delete s.town.props[d]; return s; }
async function load(G, s) {
  for (const k in G.state) delete G.state[k];
  localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2);
}
async function boot(save) { const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9; SPECIALS.every = [1e9, 1e9]; const G = await bootGame(save, { env: true }); return { G, bot: createBot(G, { specials: true }) }; }
/** One star job. each(c, job state, dt, r): every frame; return true there to stop. */
function play(G, bot, { opts = {}, each = null, max = 420 } = {}) {
  G.step(90, 1 / 30, () => !now(G)); if (G.ctx.player.onFoot) G.ctx.player.teleport(0, 2.4);
  Object.assign(bot.opts, { specials: true, abandon: false, drv: 'smooth' }); G.game.special('star', opts);
  const r = { paid: 0, won: null, phases: [], time: 0, reward: 0, photos: G.state.specials.photos.length }, off = G.events.on('car:repaired', (e) => { if (e.car.special === 'star') Object.assign(r, { paid: e.total, won: e.car.won, n: (r.n || 0) + 1 }); });
  G.step(max, 1 / 45, (dt) => { bot.step(dt); const c = now(G); if (!c) return true; const j = c.car.job.state(); if (r.phases.at(-1) !== j.phase) r.phases.push(j.phase); if (j.phase !== 'offer') r.time += dt; r.reward ||= c.car.reward; r.last = j; return each?.(c, j, dt, r) === true; });
  off(); G.stick.x = G.stick.z = G.stick.mag = 0; bot.opts.abandon = false; r.ended = !now(G); r.got = G.state.specials.photos.length - r.photos; return r;
}
const FULL = 'offer,work,down,board,seat,back,road,work,down,board,seat,back,road,tunnel,out,meet,over';

/** Through all the shops, and with only one of the two in town. */
export async function starShops(t) {
  const { G, bot } = await boot(await saveOf('town')), empty = { drv: 0, crew: 0 }; let ox = 0, oz = 0;
  const watch = (c, j, dt) => { const car = c.car, pl = G.ctx.player, v = Math.hypot(car.pos.x - ox, car.pos.z - oz) / dt; ox = car.pos.x; oz = car.pos.z; if (v > 0.6 && v < 40 && !['offerIn', 'snap', 'exiting', 'reversing', 'toPickup'].includes(car.mode) && pl.car !== car && !car.ownerIn) { empty.drv++; empty.where = `${j.phase} ${car.mode} ${v.toFixed(1)} m/s, player ${pl.mode}`; } if (car.bossOnly && car.jobs.some((j) => j.claim && typeof j.claim === 'object')) empty.crew++; };
  let r = play(G, bot, { each: watch });
  t.ok('repair, colour, wash: every step in turn', r.ended && r.phases.join() === FULL, r.phases.join());
  t.ok('it pays the sum on the bubble, once, and a photo', r.won && r.paid === r.reward && r.n === 1 && r.got === 1, JSON.stringify(r));
  t.ok('three shops take between 40 and 150 s', r.time > 40 && r.time < 150, r.time.toFixed(0) + ' s');
  t.ok('nobody but the player drives it, no crew touches it', empty.drv < 4 && !empty.crew, JSON.stringify(empty));
  await load(G, await saveOf('town', ['wash'])); r = play(G, bot);
  t.ok('without a wash it ends on the boss spot', r.ended && r.won && r.paid === r.reward && !r.phases.includes('tunnel') && r.phases.includes('meet') && r.last.steps.split(',').length === 2, r.phases.join());
  await load(G, await saveOf('town', ['paint'])); r = play(G, bot);
  t.ok('without a Spray Bay: repair and wash', r.ended && r.won && r.paid === r.reward && r.phases.includes('tunnel') && r.last.steps === 'repair+,wash+', r.last.steps);
  await load(G, await saveOf('town', ['paint', 'wash'])); G.game.special('star'); G.step(1);
  const turns = []; now(G) && G.ctx.cars.remove(now(G).car); G.step(0.5); for (let i = 0; i < 8; i++) { G.state.specials.turn = i % 4; turns.push(G.ctx.specials.nextKind()); }
  t.ok('with neither it is never offered', !turns.includes('star'), turns.join());
  await load(G, await saveOf('town')); const order = []; for (let i = 0; i < 4; i++) { G.state.specials.turn = i; order.push(G.ctx.specials.nextKind()); }
  t.ok('at most every fourth offer', order.filter((x) => x === 'star').length === 1, order.join());
}

/** The player goes away in some phase, for good: the crew finishes it, normal pay, nothing stays blocked. */
const alone = (stage, cases) => async (t) => {
  const { G, bot } = await boot(await saveOf(stage));
  for (const [name, at, shop, drv] of cases) {
    const r = play(G, bot, { each: (c, j) => {
      const here = j.phase === at && (shop === null || (j.bay || '').startsWith(shop));
      if (here && !drv && !bot.opts.abandon) { bot.opts.abandon = true; if (G.ctx.player.onFoot) G.ctx.player.teleport(0, 9.4); }
      if (here && !drv && G.ctx.player.onFoot && G.ctx.player.pos.x < -14) G.ctx.player.teleport(0, 9.4);
      if (here && drv) bot.opts.drv = 'park';
    } });
    const bays = [...G.ctx.facilities.garage.bays.active, ...G.ctx.facilities.paint.bays.active];
    t.ok(`${stage}, left alone ${name}: it ends, with a normal price and no photo`, r.ended && r.won === false && r.paid > 0 && r.paid < r.reward && r.got === 0 && r.n === 1, `${JSON.stringify({ ...r, phases: r.phases.join() })}`);
    t.ok(`... within four minutes, and no bay stays blocked`, r.time < 240 && !bays.some((b) => b.car?.special), r.time.toFixed(0) + ' s');
    if (!G.ctx.player.onFoot) G.step(20); G.ctx.player.teleport(0, 2.4); G.step(25);
  }
};
export const starAlone = alone('town', [['on the lift', 'work', 'garage'], ['repaired on the lift', 'board', 'garage'], ['in the booth, no painters', 'work', 'paint']]);
export const starAlone2 = alone('late', [['in the booth, with painters', 'work', 'paint'], ['painted in the booth', 'board', 'paint'], ['at the wheel on the road', 'road', null, true]]);

/** A place kept free. */
export async function starRules(t) {
  const { G, bot } = await boot(await saveOf('late')), { STAR } = await src('config.js');
  let holdT = 0, long = 0, seen = { paint: 0, wash: 0 };
  play(G, bot, { each: (c, j, dt) => { const p = G.ctx.specials.holdBay(G.ctx.facilities.paint), w = G.ctx.specials.holdBay('wash'); if (p) seen.paint++; if (w) seen.wash++; holdT = p || w ? holdT + dt : 0; long = Math.max(long, holdT); } });
  t.ok('a booth and the wash are kept free once it is close, never for long', seen.paint > 5 && seen.wash > 5 && long <= STAR.hold + 0.1, JSON.stringify(seen) + ' ' + long.toFixed(1) + ' s');
}
/** A reload in the middle: the job is gone, the world runs on. */
export async function starReload(t) {
  const { G, bot } = await boot(await saveOf('late')), bad = [];
  for (const ph of ['offer', 'work', 'board', 'back', 'road', 'tunnel', 'meet']) {
    let n = 0; const r = play(G, bot, { each: (c, j) => (j.phase === ph && ++n > 8) }); G.S.save();
    const before = G.state.specials.photos.length; await load(G, JSON.parse(localStorage.getItem('wrench-bay-save-v1'))); G.step(20);
    if (r.phases.at(-1) !== ph || now(G) || !G.ctx.player.onFoot || G.state.specials.photos.length !== before) bad.push(`${ph}: ${r.phases.at(-1)} ${G.ctx.player.mode}`);
  }
  t.ok('a reload in every phase loads and runs on', !bad.length, bad.join(' | '));
}
/** The collection of signed photos, and who is left on the pavement afterwards. */
export async function starPhotos(t) {
  const { G, bot } = await boot(await saveOf('late')), { STARS } = await src('models/special/star.js'), { STAR } = await src('config.js');
  G.state.specials.photos = STARS.slice(0, 11).map((s) => s.id); const gems = G.state.gems, r = play(G, bot);
  t.ok('the last of twelve comes, and all twelve give gems, once', r.got === 1 && G.state.specials.photos.length === 12 && G.state.gems >= gems + STAR.gems && G.state.gems < gems + STAR.gems * 1.5, `${G.state.specials.photos.length} photos, +${G.state.gems - gems} gems`);
  const g2 = G.state.gems, again = play(G, bot); t.ok('... afterwards stars still come and pay, no second photo', again.won && again.got === 0 && G.state.gems < g2 + STAR.gems / 2, JSON.stringify(again.got));
  t.ok('twelve different looks, all with sunglasses and a scarf', new Set(STARS.map((s) => JSON.stringify(s.look))).size === 12 && STARS.every((s) => s.look.sunglasses && s.look.scarf != null));
  G.step(30); t.ok('fans and star are gone afterwards', !G.ctx.movers.some((m) => m.fan || m.ignore?.special), `${G.ctx.movers.length} movers`);
}
