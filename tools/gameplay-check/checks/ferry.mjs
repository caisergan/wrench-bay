// The ferry (src/game/ferry.js, TOWN.md 4.15). ferryTurns1..4: ten turns with other random numbers: the player on the square, on foot along the quay, round the block in his tow truck, in the
// time trial. Every frame: nobody in anybody (real shapes), nobody in the water, nobody on the ramp or under the barrier while it moves, whoever is aboard belongs to the ship, nobody is left
// between ship and quay, all are gone when it is out of sight. ferryBlocked: the player on the ramp's place, in the way out, in the lane, under the barrier, in the truck, in a customer's car:
// everything waits for him, asks with the horn, goes on when he leaves; he is never carried off. ferryWay: the ship's way touches nothing. ferryReload: a save in every part of the turn.
import { bootGame, src } from '../lib/world.mjs';
import { stageSave } from './specials.mjs';
import { steerer, RING } from './pass.mjs';
import { race } from './trial.mjs';

const DT = 1 / 30, some = (l, n = 4) => `${l.length}: ${l.slice(0, n).join(' | ')}`;
async function boot(edit = null) { const s = await stageSave('late'); edit?.(s); const G = await bootGame(s, { env: true }); if (G.ctx.rescue) G.ctx.rescue.paused = true; G.ctx.specials.counts.offers = 0; G.C.SPECIALS.crew = 99; return G; }
const eyes = (G) => { const p = (G.ctx.player.vehicle || G.ctx.player.car || G.ctx.player).pos; G.engine.camTarget.set(Math.max(-57, Math.min(57, p.x)), 0, Math.max(-33, Math.min(20, p.z))); };
/** Metres two capsules stand in each other. */
const deep = (a, b) => { let m = -9; for (let i = 0; i <= 6; i++) { const x = a.ax + ((a.bx - a.ax) * i) / 6, z = a.az + ((a.bz - a.az) * i) / 6, sx = b.bx - b.ax, sz = b.bz - b.az, l = sx * sx + sz * sz || 1e-6, u = Math.max(0, Math.min(1, ((x - b.ax) * sx + (z - b.az) * sz) / l)); m = Math.max(m, a.r + b.r - Math.hypot(x - b.ax - sx * u, z - b.az - sz * u)); } return m; };
const wet = (x, z) => (x < 50.15 && z > 17.05) || z > 23.9;

function watch(G) {
  const F = G.ctx.ferry, bad = { car: [], foot: [], wet: [], ramp: [], gate: [], left: [], jump: [], gone: [], line: [] }, seen = new Map(), log = (l, s) => { const k = s.slice(0, 22); if (!l.some((q) => q.startsWith(k))) l.push(`${s} t${G.time.toFixed(0)}`); };
  const n = { turns: 0, deck: 0, off: 0, on: 0, walkOff: 0, walkOn: 0, quay: [], wait: 0 }; let was = F.phase, t0 = 0, r0 = F.ramp, g0 = F.gate, wasCars = new Set(), wasFolk = new Set();
  return { bad, n, look(dt) {
    const ours = [...F.moving, ...F.queue].filter((c) => !c.gone), up = F.ramp !== r0, bar = F.gate !== g0; r0 = F.ramp; g0 = F.gate; n.wait = Math.max(n.wait, F.state().blockT);
    for (const c of ours) {
      for (const o of G.ctx.capsules) { if (o.owner === c || (ours.includes(o.owner) && o.owner.id < c.id)) continue; const d = deep(c.capsule, o); if (d > 0.1) log(bad.car, `${c.ferry} ${c.kind} in ${o.owner?.kind || o.owner?.mode || o.owner?.id || 'body'} ${d.toFixed(2)} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`); }
      // (walls, the ticket house, the cliff: not the water under the deck, not the barrier)
      for (const b of G.ctx.obstacles) { if (b.maxZ - b.minZ > 2 && b.maxZ > 23.4) continue; if (Math.abs(b.minX - 53.7) < 0.06 && b.maxX - b.minX < 0.3 && b.maxZ - b.minZ > 1) continue; const q = c.capsule; for (let i = 0; i <= 6; i++) { const a = q.ax + ((q.bx - q.ax) * i) / 6, e = q.az + ((q.bz - q.az) * i) / 6, d = q.r - Math.hypot(Math.max(b.minX - a, 0, a - b.maxX), Math.max(b.minZ - e, 0, e - b.maxZ)); if (d > 0.05) log(bad.car, `${c.ferry} ${c.kind} in a wall ${d.toFixed(2)} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`); } }
      const p = seen.get(c), x = c.pos.x, z = c.pos.z; if (p && Math.hypot(p.x - x, p.z - z) > 0.4) log(bad.jump, `car ${Math.hypot(p.x - x, p.z - z).toFixed(2)}`); seen.set(c, { x, z });
      if (x < 51.4 && F.moving.includes(c)) { if (F.ramp < 1 || F.phase !== 'quay') log(bad.wet, `car at ${x.toFixed(1)}, ramp ${F.ramp.toFixed(2)}, ${F.phase}`); if (x < 50.5 && (z - 0.75 < 18.45 || z + 0.75 > 22.15)) log(bad.wet, `car beside the ramp at ${z.toFixed(2)}`); if (c.group.position.y < -0.01 || c.group.position.y > 0.4) log(bad.wet, `car at height ${c.group.position.y.toFixed(2)}`); }
      else if (wet(x, z)) log(bad.wet, `car in the water ${x.toFixed(1)},${z.toFixed(1)}`);
      if (c.ferry !== 'off' && x > 52.3 && x < 55.3 && z > 20 && x - 1.4 < 53.75 && F.gate < 0.7) log(bad.gate, `car at the barrier ${x.toFixed(2)}, open ${F.gate.toFixed(2)}`);
    }
    for (const w of G.ctx.walkers.list) {
      if (w.carry) { if (w.group.parent !== F.ship.deck) log(bad.left, 'aboard, not on the ship'); const p = w.group.position; if (up && p.z < -5.45) log(bad.ramp, `somebody on the ramp ${p.z.toFixed(1)}`); if (Math.abs(p.x) > 2.45 || p.z < -7.15 || p.z > 1.3) log(bad.wet, `aboard at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); if ((F.phase === 'in' || F.phase === 'out') && p.z < -5.5) log(bad.left, `on the ramp at sea ${p.z.toFixed(1)}`); continue; }
      const { x, z } = w.pos; if (w.state === 'off' || x < 44 || z < 15) { seen.delete(w); continue; } if (wet(x, z)) log(bad.wet, `on foot in the water ${x.toFixed(1)},${z.toFixed(1)}`); if (up && x < 51.2 && z > 18.4 && z < 22.2) log(bad.ramp, `somebody under the ramp ${x.toFixed(1)},${z.toFixed(1)}`); if (bar && Math.abs(x - 53.8) < 0.2 && z > 20 && z < 22.5) log(bad.gate, 'somebody under the barrier');
      for (const o of G.ctx.capsules) { const d = deep({ ax: x, az: z, bx: x, bz: z, r: 0.2 }, o); if (d > 0.1) log(bad.foot, `in ${o.owner?.kind || o.owner?.mode || o.owner?.id} ${d.toFixed(2)} at ${x.toFixed(1)},${z.toFixed(1)}`); }
      const p = seen.get(w); if (p && p.on && Math.hypot(p.x - x, p.z - z) > 0.35) log(bad.jump, `foot ${Math.hypot(p.x - x, p.z - z).toFixed(2)} at ${x.toFixed(1)},${z.toFixed(1)}`); seen.set(w, { x, z, on: true });
    }
    for (const w of seen.keys()) if (w.crowd && (w.carry || !G.ctx.walkers.list.includes(w))) seen.delete(w);      // (the same body, somebody else)
    for (const q of [G.ctx.player, G.ctx.player.vehicle, G.ctx.player.car]) if (q?.pos && wet(q.pos.x, q.pos.z) && Math.abs(q.pos.x) > 1) log(bad.wet, `the player ${q.pos.x.toFixed(1)},${q.pos.z.toFixed(1)}`);
    if (F.phase !== 'quay' && F.ramp > 0) log(bad.ramp, `ramp down ${F.phase}`);
    // numbers: who came off, who went aboard
    const cars = new Set(F.aboard.cars.map((c) => `${c.off}${c.own.model.group.id}`)), folk = new Set(F.aboard.folk.map((o) => o.w)); if (F.phase === 'quay') { for (const k of cars) if (!wasCars.has(k) && k.startsWith('false')) n.on++; for (const k of wasCars) if (!cars.has(k) && k.startsWith('true')) n.off++; for (const w of folk) if (!wasFolk.has(w)) n.walkOn++; for (const w of wasFolk) if (!folk.has(w)) n.walkOff++; } if (F.ship.group.visible) n.deck = Math.max(n.deck, cars.size); wasCars = cars; wasFolk = folk;
    if (F.phase !== was) { if (F.phase === 'quay') t0 = G.time; if (was === 'quay' && F.phase === 'out') { n.turns++; if (t0) n.quay.push(G.time - t0); if (F.moving.some((c) => c.ferry && c.ferry !== 'off') || F.aboard.folk.some((o) => o.coming)) log(bad.left, 'left behind on their way'); } if (F.phase === 'away' && (F.aboard.cars.length || F.aboard.folk.length || F.ship.group.visible)) log(bad.gone, `${F.aboard.cars.length} cars, ${F.aboard.folk.length} people`); was = F.phase; }
  }, judge(t, name, turns, all = true) {
    const say = { car: 'no car in another', foot: 'nobody in a car', wet: 'nobody in or on the water', ramp: 'nobody on the ramp or under it while it moves', gate: 'nobody under the barrier', left: 'nobody left behind or loose', jump: 'no jump', gone: 'all gone when it is out of sight' }; for (const k in say) t.ok(`${name}: ${say[k]}`, !bad[k].length, some(bad[k]));
    t.ok(`${name}: it keeps coming`, n.turns >= turns, `${n.turns} turns`); t.ok(`${name}: about 100 s at the quay`, n.quay.every((q) => q > 85 && q < 135), n.quay.map((q) => q.toFixed(0)).join()); t.ok(`${name}: cars and people off and on`, n.deck > 0 && n.walkOff + n.walkOn >= turns && (!all || (n.off >= turns - 1 && n.on > 0)), `cars ${n.off} off, ${n.on} on; people ${n.walkOff} off, ${n.walkOn} on`);
  } };
}
const go = (G, x, z, mag = 0.8) => { const p = G.ctx.player.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), s = G.stick; s.mag = d < 0.25 ? 0 : mag; s.x = dx / (d || 1); s.z = dz / (d || 1); return d < 0.25; };

/** On the square: strolls between pad, luggage, waiting place and the water's edge. */
export async function ferryTurns1(t) {
  const G = await boot(null), w = watch(G), B = G.C.TOWN.parking.find((p) => p.id === 'ferry'), R = G.C.RESCUE.truck, cap = { ax: B.x, az: B.z - (R.length - R.width) / 2, bx: B.x, bz: B.z + (R.length - R.width) / 2, r: R.width / 2, owner: { id: 'truck in the bay' } }; G.ctx.capsuleSources.push((out) => out.push(cap)); const P = [[57.4, 19.2], [55.0, 22.7], [51.4, 22.6], [52.9, 20.0], [52.6, 16.6], [56.6, 20.2]]; G.ctx.player.teleport(57.4, 19.2); let i = 0, rest = 0;
  G.step(585, DT, (dt) => { eyes(G); if (rest > 0) { rest -= dt; G.stick.mag = 0; } else if (go(G, ...P[i])) { i = (i + 1) % P.length; rest = 4 + 9 * Math.random(); } else if (Math.random() < dt / 12) i = (i + 1) % P.length; w.look(dt); }); w.judge(t, 'on the square', 2); t.ok('two cars go aboard now and then', w.n.on >= 2, w.n.on);
}
/** Along the quay, away and back again: it falls asleep and wakes up in every part. */
export async function ferryTurns2(t) {
  for (let i = 0; i < 31; i++) Math.random(); const G = await boot(), w = watch(G); G.ctx.player.teleport(46, 11.4); let to = 40, far = false; const waked = new Set(); let on = true;
  G.step(585, DT, (dt) => { eyes(G); const p = G.ctx.player.pos, quick = far ? 1 : 0.6; if (Math.abs(p.x - to) > 0.4 && Math.abs(p.z - 11.4) > 0.3 ? go(G, p.x, 11.4, 0.7) && false : go(G, to, to < 48 ? 11.4 : 20.6, quick)) { far = !far && Math.random() < 0.6; to = far ? -18 : [36, 47, 52.8][Math.floor(Math.random() * 3)]; } const a = G.ctx.ferry.state().awake; if (a && !on) waked.add(G.ctx.ferry.phase); on = a; w.look(dt); }); w.judge(t, 'along the quay', 2); t.ok('it was woken up on the way', waked.size >= 1, [...waked].join());
}
/** Round the block in the tow truck, past it again and again. */
export async function ferryTurns3(t) {
  for (let i = 0; i < 77; i++) Math.random(); const G = await boot((s) => { s.town.props.tow = 2; s.town.managers = []; }), w = watch(G); G.step(0.5); G.game.drive('tow'); G.step(3, DT, () => G.ctx.player.vehicle?.mode === 'driven'); const T = G.ctx.vehicles.get('tow'); T.pos.set(20, 0, 14.5); T.yaw = G.ctx.player.drive.vYaw = Math.PI / 2; const s = steerer(G, RING(G, 1), true);
  G.step(585, DT, (dt) => { eyes(G); s(G.time % 60 < 45 ? 0.8 : 0.3); w.look(dt); }); w.judge(t, 'round the block', 2, false);
}
/** The time trial passes the quay. */
export async function ferryTurns4(t) {
  for (let i = 0; i < 123; i++) Math.random(); const G = await boot((s) => { s.town.props.tow = 2; s.town.managers = []; }), w = watch(G); G.step(0.5); G.game.drive('tow'); G.step(3, DT, () => G.ctx.player.vehicle?.mode === 'driven'); let laps = 0;
  while (G.time < 560) { const r = await race(G, 3, {}, (dt) => { eyes(G); w.look(dt); }); laps += r.laps.length; if (!r.laps.length) { G.step(4, DT, (dt) => { eyes(G); w.look(dt); }); } } w.judge(t, 'time trial', 2, false); t.ok('laps are driven', laps >= 6, laps);
}

export async function ferryBlocked(t) {
  const G = await boot((s) => { s.town.props.tow = 2; s.town.managers = []; }), F = G.ctx.ferry, pl = G.ctx.player, w = watch(G), honks = []; const loud = G.ctx.sfxAt; G.ctx.sfxAt = (n, ...a) => { if (n === 'horn') honks.push(G.time); return loud(n, ...a); };
  const run = (s, fn = null) => { let hit = false; G.step(s, DT, (dt) => { eyes(G); G.stick.mag = 0; w.look(dt); return (hit = !!fn?.(dt)); }); return hit; };
  // where the ramp comes down
  pl.teleport(51, 20.3); F.skip('quay'); run(14); t.ok('he stands where the ramp comes down: it stays up', F.ramp === 0 && F.step === 'down', `${F.step} ${F.ramp}`); t.ok('... a short horn after a while', honks.length >= 1 && honks.length <= 4, honks.length); t.ok('... nobody has pushed him away', Math.hypot(pl.pos.x - 51, pl.pos.z - 20.3) < 0.3, `${pl.pos.x.toFixed(1)}`);
  // in the way of those who come off
  pl.teleport(52.8, 18.6); t.ok('he goes: the ramp comes down', run(6, () => F.ramp === 1)); run(12); const off = F.moving.length; t.ok('in the way out: the car waits before him', off >= 1 && F.moving.every((c) => c.pos.z > 18.6 || c.pos.x < 52), F.moving.map((c) => `${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} v${c.speed.toFixed(2)}`).join()); const x0 = pl.pos.x; run(8); t.ok('... and does not push', Math.abs(pl.pos.x - x0) < 0.2 && Math.hypot(pl.pos.x - 52.8, pl.pos.z - 18.6) < 0.4, `${pl.pos.x.toFixed(2)},${pl.pos.z.toFixed(2)}`); t.ok('... asks with the horn', honks.length >= 2, honks.length);
  // under the barrier
  pl.teleport(53.8, 21.2); t.ok('he goes: the turn goes on', run(60, () => F.step === 'open')); run(6); t.ok('at the closed barrier: it is solid, he stands beside it', Math.abs(pl.pos.x - 53.8) > 0.3 || F.step !== 'open', `${pl.pos.x.toFixed(2)} ${F.step}`);
  run(9); t.ok('in the lane: the car that wants on waits before him', F.moving.every((c) => c.pos.x > 54), F.moving.map((c) => c.pos.x.toFixed(1)).join()); pl.teleport(57.4, 19.2);
  // the ship waits when somebody is in the way
  t.ok('people go aboard', run(60, () => F.aboard.folk.some((o) => !o.off))); pl.teleport(53.8, 21.2); t.ok('under the open barrier', run(100, () => F.step === 'shut')); run(9); t.ok('... it does not come down on him', F.gate > 0.9 && F.phase === 'quay', `${F.gate} ${F.phase}`); pl.teleport(51, 20.3); run(9); t.ok('at the foot of the ramp: it stays down, nobody is carried off', F.ramp === 1 && F.phase === 'quay' && pl.pos.x > 50.4, `${F.ramp} ${F.phase} ${pl.pos.x.toFixed(2)}`); pl.teleport(57.4, 19.2); t.ok('he goes: it sails', run(20, () => F.phase === 'out')); t.ok('... without him', pl.pos.x > 56);
  // the truck
  G.game.drive('tow'); run(3, () => pl.vehicle?.mode === 'driven'); const T = pl.vehicle, put = (o, x, z, yaw) => { o.pos.set(x, 0, z); o.yaw = pl.drive.vYaw = yaw; pl.drive.dSpeed = 0; }; t.ok('he sits in the truck', !!T);
  if (T) { put(T, 58, 21.2, -Math.PI / 2); F.skip('away'); let held = 0; run(70, () => { held = Math.max(held, F.queue.filter((c) => c.pos.x > 60.5).length); return F.phase === 'in'; }); t.ok('truck in the lane: nobody turns in', held === 0, held); put(T, 52.6, 20.3, -Math.PI / 2); F.skip('quay'); run(9); t.ok('truck at the ramp: it stays up', F.ramp === 0, F.ramp); put(T, 57, 14, Math.PI / 2); T.pos.set(30, 0, 14.5); t.ok('he drives off: the ramp comes down', run(9, () => F.ramp === 1)); }
  if (pl.vehicle) { const { vehicle } = pl; pl.exitVehicle?.(); void vehicle; } w.judge({ ok: (n, p, d) => { if (!/keeps coming|100 s|off and on/.test(n)) t.ok(n, p, d); } }, 'in the way', 0);
}

export async function ferryWay(t) {
  const { IN, OUT } = await src('game/ferry-way.js'), B = [['the quay', -99, 50.15, 0, 17.1, 0.3], ['the square', 50.1, 99, 0, 23.9, 0.3], ['the fishing boat', 30.4, 32.6, 18.6, 24.2, 0.4], ['the pier', 27.7, 30.3, 17, 24.95, 1], ['the buoy', 52.3, 52.9, 25.4, 26, 1], ['the cliff', 62.5, 99, 0, 60, 3]];
  for (const [n, T] of [['in', IN], ['out', OUT]]) {
    const near = {}; let p = null, dv = 0, dy = 0; for (let s = 0; s <= T.time; s += 0.05) { const a = { ...T.at(s) }; if (p) { dv = Math.max(dv, Math.hypot(a.x - p.x, a.z - p.z) / 0.05); dy = Math.max(dy, Math.abs(a.yaw - p.yaw) / 0.05); } p = a; for (const [lx, lz] of [[0, 5.5], [1.6, 4.55], [2.65, 2], [2.65, -1], [2.65, -5.5], [-1.6, 4.55], [-2.65, 2], [-2.65, -1], [-2.65, -5.5]]) { const x = a.x + lx * Math.cos(a.yaw) + lz * Math.sin(a.yaw), z = a.z - lx * Math.sin(a.yaw) + lz * Math.cos(a.yaw); for (const [m, x0, x1, z0, z1] of B) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); if (!(near[m] <= d)) near[m] = d; } } }
    for (const b of B) t.ok(`${n}: clear of ${b[0]}`, near[b[0]] >= b[5], `${near[b[0]].toFixed(2)} m`); t.ok(`${n}: calm`, dv < 7 && dy < 0.6, `${dv.toFixed(1)} m/s, ${dy.toFixed(2)} rad/s`); t.ok(`${n}: long enough to look at`, T.time > 15 && T.time < 40, T.time.toFixed(0));
  }
  const e = IN.at(IN.time), D = OUT.at(0); t.ok('it ends and begins at the berth', Math.hypot(e.x - 43.93, e.z - 20.3) < 0.05 && Math.hypot(D.x - 43.93, D.z - 20.3) < 0.05, `${e.x.toFixed(2)},${e.z.toFixed(2)}`);
}
export async function ferryReload(t) {
  for (const [part, wait] of [['away', 5], ['in', 12], ['in', 28], ['quay', 6], ['quay', 24], ['out', 4]]) {
    const G = await boot(); G.ctx.player.teleport(56, 20.2); G.ctx.ferry.skip(part); G.step(wait, DT, () => { eyes(G); }); G.S.save(); const s = JSON.parse([...G.store.entries()].find(([k]) => k.startsWith('wrench-bay-save'))[1]); const H = await bootGame(s, { env: true }), w = watch(H); H.ctx.player.teleport(56, 20.2); H.step(20, DT, (dt) => { eyes(H); w.look(dt); });
    t.ok(`a save ${part} ${wait}: it is there again, one ship`, H.ctx.ferry.phase === 'quay' && H.ctx.ferry.ship.group.visible && H.ctx.root.children.filter((o) => o === H.ctx.ferry.ship.group).length === 1, H.ctx.ferry.phase); const all = Object.values(w.bad).flat(); t.ok(`a save ${part} ${wait}: nothing out of place`, !all.length, some(all));
  }
}
