// An hour of a busy Platinum Club in three parts of 20 minutes (each its own job): every piece bought, guests as often as they come, the lounge full, both
// lifts busy, and a boss who works, only finishes, bumps, stands in the way or is away. Nothing may get stuck, stand inside another, or be there twice.
import { bootGame, presetSave, src } from '../lib/world.mjs';
import { createClubBot, clubSave } from '../lib/club-bot.mjs';

const ALL = ['vip_bar', 'vip_tech', 'vip_host', 'vip_paparazzi', 'vip_bay1', 'vip_detailer'];
/** What the boss does, minute by minute. */
const MOODS = {
  works: { drive: true, fix: true, polish: true, tray: true, bump: false, finishOnly: false },
  finishes: { drive: false, fix: false, polish: true, tray: true, bump: false, finishOnly: true },
  bumps: { drive: true, fix: true, polish: true, tray: true, bump: true, finishOnly: false },
  away: null, stands: 'on the turntable\'s edge, does nothing', wanders: 'runs to and fro through the club',
};
const segs = (a, b) => {                                                            // smallest distance of two capsules' middle lines
  const at = (c, k) => [c.ax + (c.bx - c.ax) * k, c.az + (c.bz - c.az) * k]; let m = 1e9;
  for (let i = 0; i <= 6; i++) { const [x, z] = at(a, i / 6), sx = b.bx - b.ax, sz = b.bz - b.az, k = Math.max(0, Math.min(1, ((x - b.ax) * sx + (z - b.az) * sz) / (sx * sx + sz * sz || 1e-6))); m = Math.min(m, Math.hypot(x - b.ax - sx * k, z - b.az - sz * k)); }
  return m - a.r - b.r;
};
const hour = (plan, pieces = ALL) => async (t) => {
  const G = await bootGame(await clubSave(presetSave, pieces, 'town')), f = G.ctx.facilities.vip, bot = createClubBot(G), V = G.C.VIP, done = [], { HAND, shirtOf } = await src('game/getin.js');
  for (const q of G.ctx.facilityList) q.cars.paused = q !== f;
  G.events.on('vip:done', (e) => done.push(e.stars));
  const age = new Map(), at = new Map(), inside = {}, long = {}, twice = {}, empty = {}, off = {}, wheel = new Map(); let lounge = 0, both = 0, phaseT = 0, phase = '', worst = 0, n = 0, still = 0;
  const watch = (car) => { if (wheel.has(car)) return; const m = car.model, set = m.setDriver, w = { on: null }; wheel.set(car, w); if (set) m.setDriver = (c = null, ...a) => { w.on = c !== null && c !== undefined; w.col = c; return set.call(m, c, ...a); }; else w.on = true; };
  const look = (dt) => {
    for (const c of f.cars.list) {
      watch(c); const w = wheel.get(c), v = c.qx === undefined ? 0 : Math.hypot(c.pos.x - c.qx, c.pos.z - c.qz) / dt; c.qx = c.pos.x; c.qz = c.pos.z;
      w.t = v > 0.4 && v < 30 && w.on === false && c.mode !== 'lift' && c.mode !== 'snap' ? (w.t || 0) + dt : 0; if (w.t > 0.15) empty[c.mode] = +Math.max(empty[c.mode] || 0, w.t).toFixed(2);      // (a frame or two while somebody gets in or out)
      const o = c.owner; if (w.on && o?.group?.visible && ['toLounge', 'lounge', 'down', 'look'].includes(o.state) && w.col === shirtOf(o.ownerLook) && w.col !== HAND && !['driven', 'valet', 'backing'].includes(c.mode)) twice[`${c.mode} ${o.state}`] = 1;
    }
    if (++n % 15) return;                                                            // the rest twice a second
    const caps = G.ctx.capsules.filter((c) => f.cars.list.includes(c.owner));
    for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) { const a = caps[i].owner, b = caps[j].owner; if (a === b) continue; const d = segs(caps[i], caps[j]); if (d < -0.12) { const k = [a.mode, b.mode].sort().join('+'); inside[k] = Math.min(inside[k] || 0, +d.toFixed(2)); } }
    // whoever wants to go somewhere gets there: nobody with a way before them stands on one spot for 25 s
    const people = [...f.owners.list, f.table.doorman, f.detailer, f.staff.valet, ...f.staff.mechanics].filter(Boolean);
    for (const p of people) {
      const q = at.get(p); if (!q || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > 0.25 || !p.path?.length) { at.set(p, { x: p.pos.x, z: p.pos.z, t: G.time }); } else if (G.time - q.t > 25) long[`${p.constructor.name} ${p.state}`] = Math.round(G.time - q.t);
      if (p.group.visible && !p.sitting && !['in', 'out', 'hopOut', 'boarding', 'alighting'].includes(p.state)) for (const c of caps) { const s = segs({ ax: p.pos.x, az: p.pos.z, bx: p.pos.x, bz: p.pos.z, r: 0 }, c); if (s < -0.45) off[`${p.constructor.name} ${p.state} in a car ${c.owner.mode}`] = (off[`${p.constructor.name} ${p.state} in a car ${c.owner.mode}`] || 0) + 0.5; }
    }
    lounge = Math.max(lounge, f.owners.list.filter((o) => o.sitting).length); both += f.bays.active.filter((b) => b.car).length === 2;
    if (f.table.phase !== phase) { phase = f.table.phase; phaseT = G.time; } else if (phase !== 'free' && G.time - phaseT > worst) worst = G.time - phaseT;
    for (const c of f.cars.list) { if (c.mode === 'queued' || c.mode === 'arriving') continue; if (!age.has(c)) age.set(c, G.time); still = Math.max(still, G.time - age.get(c)); }
  };
  const minutes = 20 / plan.length;
  for (const mood of plan) {
    const M = MOODS[mood], t0 = G.time; if (M && typeof M === 'object') Object.assign(bot.opts, M);
    if (G.ctx.player.onFoot) { if (mood === 'away') G.ctx.player.teleport(0, 2.4); else G.ctx.player.teleport(38.4, 1.6); }
    G.step(minutes * 60, 1 / 30, (dt) => {
      look(dt); const pl = G.ctx.player;
      if (typeof M === 'object' && M) bot.step(dt);
      else if (!pl.onFoot) { Object.assign(bot.opts, MOODS.works); bot.step(dt); }          // (still at the wheel: brings it in first)
      else if (mood === 'wanders') { const k = (G.time - t0) * 0.45; G.stick.x = Math.sin(k) + 0.3 * Math.sin(k * 3.1); G.stick.z = Math.cos(k * 0.7); G.stick.mag = 1; if (pl.pos.x < 28 || pl.pos.x > 44 || pl.pos.z > 10.5 || pl.pos.z < -10.5) pl.teleport(38.4, 1.6); }
      else if (mood === 'stands') { G.stick.mag = 0; if (Math.hypot(pl.pos.x - 36.6, pl.pos.z - 5.4) > 2) pl.teleport(36.6, 5.4); } else G.stick.mag = 0;
      return false;
    });
  }
  // the end: no more guests, the boss works; everything runs out
  Object.assign(bot.opts, MOODS.works); f.cars.paused = true; G.step(200, 1 / 30, (dt) => { bot.step(dt); look(dt); return !f.cars.list.length && !f.owners.list.length; });
  const J = (o) => JSON.stringify(o), none = (o) => !Object.keys(o).length;
  t.ok(`20 minutes, ${plan.join(', ')}: many guests served`, done.length > (plan.includes('away') || plan.includes('stands') ? 22 : 28), `${done.length} cars, stars ${[0, 1, 2, 3].map((k) => done.filter((d) => d === k).length).join('/')}`);
  t.ok('both lifts were busy, guests on the sofas', both > 60 && lounge >= 2, `both busy ${Math.round(both / 2)} s, at most ${lounge} seated`);
  t.ok('no car waits for ever: from taken to gone', still < 260 && worst < 75, `longest visit ${still.toFixed(0)} s, longest phase on the turntable ${worst.toFixed(0)} s`);
  t.ok('nobody is stuck on their way', none(long), J(long));
  t.ok('no car inside another', none(inside), J(inside));
  t.ok('nobody stands inside a car', Object.values(off).every((s) => s < 1.5), J(off));
  t.ok('nobody in two places, no empty car moves', none(twice) && none(empty), J([twice, empty]));
  t.ok('in the end the club is empty and at rest', !f.cars.list.length && !f.owners.list.length && f.table.phase === 'free' && f.table.doorman.state === 'home', `${f.cars.list.map((c) => c.mode)}, ${f.owners.list.map((o) => o.state)}, ${f.table.phase}, ${f.table.doorman.state}`);
};
export { hour };
export const clubHour1 = hour(['works', 'away', 'finishes', 'bumps']);
export const clubHour2 = hour(['away', 'stands', 'finishes', 'wanders', 'works']);
export const clubHour3 = hour(['wanders', 'bumps', 'away', 'works', 'stands', 'finishes', 'away', 'works']);
