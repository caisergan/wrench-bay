// Test drive (src/game/special-drive.js), with the real streets in the way: where the gates stand, what smooth and rough driving gives, the car
// that is left standing, everybody else on the road, and saves in the middle.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { stageSave } from './specials.mjs';

const now = (G) => G.ctx.specials.current;
async function load(G, stage) {
  const s = typeof stage === 'string' ? await stageSave(stage) : stage;
  for (const k in G.state) delete G.state[k];
  localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2);
}
/** One drive from the offer to the end. each(c): called every frame. */
export function play(G, bot, course, drv, each = null, max = 190) {
  if (G.ctx.player.mode === 'foot') G.ctx.player.teleport(0, 2.4);
  G.step(60, 1 / 30, () => !now(G)); G.game.special('drive', { course }); bot.opts.drv = drv; bot.opts.specials = true;
  const r = { paid: 0, won: null, st: null, phases: [], time: 0 }, off = G.events.on('car:repaired', (e) => { if (e.car.special === 'drive') Object.assign(r, { paid: e.total, won: e.car.won }); });
  G.step(max, 1 / 45, (dt) => { bot.step(dt); const c = now(G); if (!c) return true; r.st = c.car.job.state(); if (r.phases.at(-1) !== c.phase) r.phases.push(c.phase); if (c.phase === 'drive') r.time += dt; each?.(c, dt, r); return false; });
  off(); G.stick.x = G.stick.z = G.stick.mag = 0; r.ended = !now(G); return r;      // (hands off the stick: else the player walks on into a waiting car)
}

export async function driveCourses(t) {
  const C = await src('config.js'), D = C.DRIVE, G = await bootGame(await stageSave('late'), { env: true }), { placeGate, coursesOpen } = await src('game/special-drive.js');
  const T = C.TOWN, ways = [];
  const line = (pts, r) => { for (let i = 1; i < pts.length; i++) ways.push([pts[i - 1], pts[i], r]); };
  const L = C.LAYOUT, P = C.PAINT;
  line([{ x: T.edge.westX, z: 14.4 }, ...L.carEntry], 1.0); line([...L.carExit, { x: T.edge.eastX, z: 12.8 }], 1.0); line([{ x: L.carEntry[1].x, z: L.queueLaneZ }, { x: L.queueSlots[0].x, z: L.queueLaneZ }], 1.0);
  line(P.carEntry, 1.0); line(P.carExit, 1.0); line([...C.WASH.approach, ...C.WASH.exit], 1.0);
  const toWay = (p, [a, b]) => { const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k); };
  let bad = '', n = 0, slid = 0;
  for (const c of D.courses) for (const g of c.gates) {
    const p = placeGate(G.ctx, g), at = `${c.id} ${g.x},${g.z}`; n++;
    if (!p) { bad += ` no room: ${at}`; continue; }
    slid = Math.max(slid, Math.hypot(p.x - g.x, p.z - g.z));
    for (const s of [-1, 1]) {
      const q = { x: p.x + Math.cos(p.yaw) * s * D.gate / 2, z: p.z - Math.sin(p.yaw) * s * D.gate / 2 };
      if (ways.some((w) => toWay(q, w) < w[2])) bad += ` in the way of cars: ${at}`;
      if (D.zebras.some((b) => q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ)) bad += ` on a crossing: ${at}`;
      if (T.parking.some((b) => Math.abs(q.x - b.x) < 1.9 && Math.abs(q.z - b.z) < 1.9)) bad += ` in a parking bay: ${at}`;
      for (const b of C.RESCUE.spots) { const k = C.rescueKeepRect(b); if (q.x > k.minX && q.x < k.maxX && q.z > k.minZ && q.z < k.maxZ) bad += ` at a rescue spot: ${at}`; }
      for (const id in C.PROPERTIES) { const b = C.PROPERTIES[id].pad; if (Math.hypot(q.x - b.x, q.z - b.z) < 1.2) bad += ` on a pad: ${at}`; }
    }
  }
  t.ok('every gate has room and stands where no car waits or drives, off crossings, bays and pads', !bad, bad || `${n} gates, moved at most ${slid.toFixed(1)} m`);
  t.ok('5 to 7 gates each, three courses at least', D.courses.length >= 3 && D.courses.every((c) => c.gates.length >= 5 && c.gates.length <= 7));
  for (const st of ['garage', 'town', 'late', 'max']) { await load(G, st); const o = coursesOpen(G.ctx); t.ok(`${st}: every open course can be driven`, o.length >= 2 && o.length === D.courses.filter((c) => G.S.districtOpen(c.needs)).length, o.map((c) => c.id).join()); }
  // before the town is open there is none
  const young = await stageSave('garage'); young.town.open = false; young.town.districts = []; await load(G, young); G.state.town.open = false; G.state.town.districts = [];
  t.ok('not offered before the town is open', G.ctx.specials.nextKind() !== 'drive' && coursesOpen(G.ctx).length === 0);
}

const ride = (seed, styles) => async (t) => {
  for (let i = 0; i < seed; i++) Math.random();
  const C = await src('config.js'), D = C.DRIVE, G = await bootGame(await stageSave('town'), { env: true }), bot = createBot(G, { specials: true });
  for (const [course, drv] of styles) {
    let through = 0, crew = 0, n = 0; const fac = G.ctx.facilities.garage, t0 = G.state.stats.repaired;
    const r = play(G, bot, course, drv, (c, dt) => {
      const p = c.car.pos; n++;
      if (c.phase === 'drive' && Math.abs(p.x) + Math.abs(p.z) > 12) for (const o of G.ctx.allCars) if (o !== c.car && o.mode !== 'gone' && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 0.9) through += dt;
      if (fac.staff.mechanics.some((m) => m.workingAt)) crew++;
    });
    const st = r.st, name = `${course}, ${drv}`;
    if (drv === 'smooth') t.ok(`${name}: all gates, home, paid by sparks`, r.won && st.gate === st.of && st.left >= 3 && r.paid === Math.round(st.reward * D.share[st.left]), JSON.stringify([r.paid, st, r.time.toFixed(0) + ' s']));
    if (drv === 'rough') t.ok(`${name}: it costs, but one spark stays`, r.won && st.left >= 1 && st.left <= 2 && st.stops > 2 && r.paid === Math.round(st.reward * D.share[st.left]), JSON.stringify([r.paid, st]));
    if (drv === 'stop' || drv === 'park') t.ok(`${name}: left standing it is fetched after ${D.still} s and pays normally`, r.won === false && r.paid > 0 && r.paid < st.reward / 2 && r.phases.includes('fetch') && r.time < 90, JSON.stringify([r.paid, r.phases, st, r.time.toFixed(0) + ' s']));
    t.ok(`${name}: it ends, nobody drives through the car, the crew goes on`, r.ended && through < 0.25 && crew > n * 0.05 && G.state.stats.repaired > t0, `${r.phases} through ${through.toFixed(2)} s, crew ${(crew / n * 100).toFixed(0)} %`);
    G.step(12); const left = G.ctx.movers.filter((m) => m.ped && !m.hidden && !m.owner).length;
    t.ok(`${name}: nothing stays behind`, !G.ctx.root.children.some((o) => o.name === 'drive-gate') && !G.ctx.cars.clearWay && G.ctx.player.onFoot && left <= 2, `${left} people in the way of cars, player ${G.ctx.player.mode}`);
  }
};
export const driveSmooth = ride(0, [['west', 'smooth'], ['east', 'smooth'], ['main', 'smooth']]);
export const driveRough = ride(5, [['west', 'rough'], ['east', 'rough'], ['west', 'stop'], ['main', 'stop'], ['west', 'park']]);

export async function driveRules(t) {
  const { SPECIALS } = await src('config.js'); SPECIALS.first = 1e9;
  const G = await bootGame(await stageSave('town'), { env: true });
  // ---- a map target the player picked is back afterwards
  let bot = createBot(G, { specials: true }); G.ctx.player.teleport(0, 2.4); G.events.emit('ui:mapTarget', { id: 'wash' }); const want = G.ctx.town.picked;
  const r = play(G, bot, 'west', 'smooth', (c) => { if (c.phase === 'drive' && G.ctx.town.guideTarget && c.car.job.state().next) r2 ||= G.ctx.town.guideTarget.x !== want.x; });
  t.ok('the guide shows the next gate, then the place picked on the map again', r2 && G.ctx.town.picked?.id === want.id && r.won, JSON.stringify(G.ctx.town.picked));
  // ---- the stick moves again before the runner is there: the drive goes on
  await load(G, 'town'); bot = createBot(G, { specials: true }); let was = false;
  const q = play(G, bot, 'west', 'stop', (c) => { if (c.phase === 'fetch') { was = true; bot.opts.drv = 'smooth'; } });
  t.ok('whoever drives on before the runner is there finishes the drive', was && q.won && q.phases.filter((p) => p === 'drive').length === 2, q.phases.join());
  // ---- a save in the middle
  for (const phase of ['drive', 'fetch', 'leaving']) {
    await load(G, 'town'); bot = createBot(G, { specials: true }); G.game.special('drive'); bot.opts.drv = phase === 'fetch' ? 'stop' : 'smooth';
    G.step(160, 1 / 30, (dt) => { bot.step(dt); return now(G)?.phase === phase; });
    const got = now(G)?.phase; G.S.save(); const raw = localStorage.getItem('wrench-bay-save-v1');
    for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', raw); G.S.load(); G.game.rebuild(); const n = G.state.stats.repaired; G.stick.mag = 0; G.step(40); G.step(20, 1 / 30, () => G.state.stats.repaired > n);      // (the first car of an empty garage takes 24 to 41 s)
    t.ok(`saved during "${phase}": loads and runs on`, got === phase && G.ctx.player.onFoot && !G.ctx.allCars.some((c) => c.special) && G.state.stats.repaired > n && !G.ctx.cars.clearWay, `phase ${got}`);
  }
}
let r2 = false;
