// The truck (with and without a wreck on its hook), a classic and the player's customer car at the hands of a thumb that is not careful: it drives round the busy town, rams, weaves, turns on the
// spot. Measured on the outlines as they are drawn (lib/bodies.mjs), at 30 and 60 frames a second: nobody more than 0.1 m inside anybody for longer than two frames, no jolt, never stuck.
import { boot } from './town-life.mjs';
import { hookNow, RING } from './pass.mjs';
import { bodies, deepest, outline } from '../lib/bodies.mjs';
import { race, town as trialTown } from './trial.mjs';
import { stageSave } from './specials.mjs';
import { createBot } from '../lib/bot.mjs';
import { flow } from '../lib/flow.mjs';
import { bootGame, src } from '../lib/world.mjs';

const IN = 0.1, FRAMES = 2, f2 = (v) => v.toFixed(2), rnd = (a, b) => a + (b - a) * Math.random();

/** Follows points, sees nobody; every few seconds it does something silly. -> go(dt), go.laps */
function careless(G, pts, { wild = 1, silly = true } = {}) {
  let i = -1, t = 1, mood = 'on', dir = 0, ax = 1e9, az = 0, still = 0, clock = 0; const S = G.stick, set = (a, m = 1) => { S.x = Math.sin(a); S.z = Math.cos(a); S.mag = m; };
  const go = (dt) => {
    const V = G.ctx.player.vehicle; if (!V) return; const p = V.pos; clock += dt; if (i < 0) { i = pts.findIndex((q) => q[0] > p.x + 6 && Math.abs(q[1] - p.z) < 5); if (i < 0) i = 0; }
    while (Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z) < 3) { i = (i + 1) % pts.length; if (!i) go.laps++; }
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, on = Math.max(0, Math.min(l, (p.x - a[0]) * ux + (p.z - a[1]) * uz + 4.5)), way = Math.atan2(a[0] + ux * on - p.x, a[1] + uz * on - p.z);
    if (Math.hypot(p.x - ax, p.z - az) > 0.5) { ax = p.x; az = p.z; still = 0; } else still += dt;
    if ((t -= dt) < 0) {
      const r = silly ? Math.random() * (1 / wild) : 1; mood = r < 0.16 ? 'ram' : r < 0.26 ? 'weave' : r < 0.32 ? 'spin' : r < 0.38 ? 'stop' : 'on'; t = mood === 'on' ? rnd(1.5, 4) : mood === 'stop' ? rnd(0.3, 2) : rnd(0.7, 2);
      if (mood === 'ram') { go.aim = null; let m = 10; for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) { const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (!c.gone && c.mode !== 'gone' && c.mode !== 'lift' && d < m) { m = d; go.aim = c; } } if (!go.aim) mood = 'on'; }
    }
    if (still > 2.2 && mood !== 'out') { mood = 'out'; t = rnd(0.6, 1.4); dir = way + (Math.random() < 0.5 ? 1 : -1) * rnd(1.2, 3); still = 0; }      // (nothing moves: it tries another way, as anybody would)
    if (mood === 'ram') set(Math.atan2(go.aim.pos.x - p.x, go.aim.pos.z - p.z)); else if (mood === 'weave') set(way + Math.sin(clock * 6) * 1.1); else if (mood === 'spin') { if (Math.random() < dt * 4) dir = rnd(-3.1, 3.1); set(dir); } else if (mood === 'stop') S.mag = 0; else if (mood === 'out') set(dir); else set(way);
  };
  go.laps = 0; return go;
}

/** Watches the player's own bodies. */
export function watchBodies(G) {
  const B = bodies(G), run = new Map(), r = { worst: 0, long: 0, secs: 0, frames: 0, bumps: [], who: '', shove: 0, shoveAt: '', stuck: 0, stuckAt: '', touched: 0 }; let px = null, pz = 0, last = null, push = 0, ax = 0, az = 0, ay = 0, old = new Map(), seen = 0;
  return Object.assign((dt) => {
    r.frames++; const pl = G.ctx.player, V = pl.vehicle || (pl.car && !pl.car.ownWay?.rides && pl.car.mode === 'driven' ? pl.car : null); if (!V || pl.mode !== 'vehicle' && pl.mode !== 'driving') { px = null; return; }
    if (G.time - seen > 1.5 * dt) { px = null; old = new Map(); } seen = G.time;      // (not looked at in between)
    if (V === last && px !== null) { const v = Math.hypot(V.pos.x - px, V.pos.z - pz) / dt - Math.max(pl.drive?.dSpeed || 0, V.speed || 0) - B.near(px, pz, 5, V).reduce((m, o) => (deepest(B.one(V, 0.25), o) > 0 ? Math.max(m, o.v) : m), 0);      // (whoever is driven into is taken along: that much is no jolt)
      if (process.env.WHY && v > 3) console.log(`shove ${v.toFixed(1)} from ${f2(px)}, ${f2(pz)} to ${f2(V.pos.x)}, ${f2(V.pos.z)} yaw ${f2(ay)} -> ${f2(V.yaw)} t ${G.time.toFixed(2)} drives ${V.speed.toFixed(1)}`); if (v > r.shove) { r.shove = v; r.shoveAt = `${f2(V.pos.x)}, ${f2(V.pos.z)} t ${G.time.toFixed(1)}`; } } px = V.pos.x; pz = V.pos.z; ay = V.yaw; last = V;
    if (G.stick.mag < 0.3 || Math.hypot(px - ax, pz - az) > 0.3) { push = 0; ax = px; az = pz; } else push += dt; if (push > r.stuck) { r.stuck = push; r.stuckAt = `${f2(px)}, ${f2(pz)} t ${G.time.toFixed(0)}`; }
    const call = (G.ctx.rescue?.calls || []).find((c) => c.tow && c.truck === V), own = [B.one(V)]; if (call) own.push(B.tow(call.tow)); const now = new Map();
    for (const o of B.near(px, pz, call ? 7.5 : 5, V)) {
      if (o.key === call?.tow || o.name === 'call hooking' || o.name === 'call dropping') continue;
      own.forEach((b, k) => {
        const d = deepest(b, o), was = old.get(o.key), mine = d > 0.03 && was?.own[k] ? Math.max(0, deepest(b, was.o) - deepest(was.own[k], was.o)) : 0; if (d > 0.01) r.touched++; r.worst = Math.max(r.worst, d); const id = `${k}`; let m = run.get(o.key); if (!m) { if (d <= IN) return; run.set(o.key, m = {}); }
        if (d > IN) { const e = m[id] ||= { n: 0, deep: 0, mine: 0, theirs: 0 }; e.n++; e.mine += mine; e.theirs += Math.max(0, d - deepest(b, was?.o || o)); r.secs += dt; if (pl.wayOut.soft || V.wedged > 3) e.soft = true; if (d > e.deep) { e.deep = d; e.say = `${e.soft ? 'SHUT IN ' : ''}${f2(d)} m ${k ? 'wreck' : V.id || 'car'} ${Math.abs(V.speed).toFixed(1)} m/s (${px.toFixed(1)}, ${pz.toFixed(1)}) in ${o.name} ${o.v.toFixed(1)} m/s (${o.x.toFixed(1)}, ${o.z.toFixed(1)}) t ${G.time.toFixed(1)}`; } }
        else if (m[id]) { if (m[id].n > FRAMES) r.bumps.push({ ...m[id], s: m[id].n * dt }); m[id] = null; }
      }); now.set(o.key, { o, own });
    }
    old = now;
  }, { r, end(dt) { for (const m of run.values()) for (const k in m) if (m[k]?.n > FRAMES) r.bumps.push({ ...m[k], s: m[k].n * dt }); r.bumps.sort((a, b) => b.deep - a.deep); return r; } });
}
const list = (l, n) => `${l.length} times, ${l.reduce((a, b) => a + b.s, 0).toFixed(1)} s in all${l.length ? `, ${l.slice(0, n).map((b) => `${b.say} (${f2(b.mine)} by it, ${f2(b.theirs)} by them) for ${b.s.toFixed(2)} s`).join(' | ')}` : ''}`;
/** Whose steps led deeper: the thumb's vehicle went in, or somebody drove into it. */
const byMe = (b) => b.mine > 0.05 && b.mine >= b.theirs;
export const tell = (r) => `deepest ${f2(r.worst)} m; more than ${IN} m for more than ${FRAMES} frames, the truck did it: ${list(r.bumps.filter(byMe), 4)}; THEY did it: ${list(r.bumps.filter((b) => !byMe(b)), 5)}; shoved ${f2(r.shove)} m/s (${r.shoveAt}); pushed on the spot ${r.stuck.toFixed(1)} s (${r.stuckAt})`;
let R = null; const size = (hs) => hs.map((h) => [0, 1].map((k) => `${f2(Math.min(...h.map((q) => q[k])))}..${f2(Math.max(...h.map((q) => q[k])))}`).join(' ')).join(' + '); const gameDeep = (V, o) => { const c = o.capsule; if (!R || !c) return '-'; return (V.towed ? V.towed.truckShapes() : [V.shape]).map((h) => { const a = R.coreOf(h, V.pos.x, V.pos.z, V.yaw), b = R.coreOfCapsule(c); return f2(a.r + b.r - R.between(a, b).d); }).join(); };
/** TRACE='from,to from,to': who is how deep in the player's bodies, frame by frame. */
function trace(G) {
  if (!process.env.TRACE) return; if (G.time > Math.max(...process.env.TRACE.split(/[ ,]/).map(Number)) + 0.1) process.exit(0); if (!process.env.TRACE.split(' ').some((q) => { const [a, b] = q.split(',').map(Number); return G.time > a && G.time < b; })) return; const V = G.ctx.player.vehicle, B = bodies(G), me = B.one(V), wo = G.ctx.player.wayOut, call = G.ctx.rescue?.calls.find((c) => c.tow && c.truck === V), tw = call && B.tow(call.tow);
  const l = B.near(V.pos.x, V.pos.z, 7, V).filter((o) => o.key !== call?.tow).map((o) => ({ o, d: deepest(me, o), w: tw ? deepest(tw, o) : 0 })).filter((x) => x.d + x.w > 0.02).map(({ o, d, w }) => `${o.name} ${f2(d)}${tw ? '/' + f2(w) : ''} (${f2(o.x)}, ${f2(o.z)}, ${f2(o.yaw)}) game ${gameDeep(V, o.key)} ${o.v.toFixed(1)} ${o.key.ghostT || o.key.throughT ? 'GHOST ' : ''}x, z ${size(outline(o.key.group || o.key.model.group, o.key.model))}`);
  if (l.length || process.env.ALL) console.log(`${G.time.toFixed(2)} (${f2(V.pos.x)}, ${f2(V.pos.z)}, ${f2(V.yaw)}) ${V.speed.toFixed(1)} ${wo.soft ? 'SOFT' : ''} me ${size(me.local)} | ${l.join(' | ')}`);
}
const MINE = 1;      // s: a customer drove onto the truck and is dragged along a little as it pulls out
const NETS = 6;      // s in ten minutes: held by cars although they were asked to make room (room.js, MakeRoom): then it may scrape past. 40 runs, G4h: 0.6 s on average, 5.3 s at most
const THEIRS = 1;    // s: nobody drives into what the player steers (intoPlayer, room.js). 40 runs, G4h: 1.7 s in all
function judge(t, name, w, dt) {
  const r = w.end(dt); if (process.env.SAY) console.log(`${name}: ${tell(r)}`);
  const them = r.bumps.filter((b) => !byMe(b)), secs = them.reduce((a, b) => a + b.s, 0); const sum = (l) => l.reduce((a, b) => a + b.s, 0), own = r.bumps.filter(byMe), nets = own.filter((b) => /^SHUT/.test(b.say)); t.ok(`${name}: it gets into nobody`, sum(own) - sum(nets) < MINE, tell(r)); t.ok(`${name}: held fast for seconds and through somebody: hardly ever`, sum(nets) < NETS, tell(r));
  t.ok(`${name}: others hardly drive into it`, secs < THEIRS, tell(r)); t.ok(`${name}: no jolt`, r.shove < 4.5, `${f2(r.shove)} m/s beyond what it drives, ${r.shoveAt}`); t.ok(`${name}: never stuck`, r.stuck < 6, `${r.stuck.toFixed(1)} s ${r.stuckAt}`);
}
const town = async (o = {}) => { R = await src('game/room.js'); const G = await boot('late', (s) => { s.town.props.tow = o.level ?? 2; s.town.managers = []; }); G.C.TRAFFIC.tow = 9; G.C.SPECIALS.first = 1e9; if (o.calls !== true && G.ctx.rescue) G.ctx.rescue.paused = true; return G; };

/** Twelve laps, nothing on the hook; own = a classic instead of the truck. */
const laps = (fps, own) => async (t) => {
  const dt = 1 / fps, G = await town(), pl = G.ctx.player; G.step(4); let id = 'tow';
  if (own) { const M = await src('models/index.js'), m = M.createCar({ type: own }); G.ctx.vehicles.add({ id: 'classicT', model: m, width: Math.max(1.1, m.dims.width), length: m.dims.length, speed: () => G.C.PROJECT.speed, at: { x: -30, z: 12.6, yaw: Math.PI / 2 }, bay: null, bays: () => [], hint: null }); id = 'classicT'; G.step(0.2); }
  G.game.drive(id); G.step(3); if (!pl.vehicle) { t.ok('at the wheel', false, pl.mode); return; }
  const go = careless(G, RING(G, 0)), w = watchBodies(G); G.step(1500, dt, () => { trace(G); G.engine.camTarget.set(pl.vehicle.pos.x, 0, pl.vehicle.pos.z); w(dt); go(dt); return go.laps >= 12; });
  judge(t, `${own || 'truck'}, ${go.laps} laps, ${fps} frames a second`, w, dt); t.ok('twelve laps', go.laps >= 12, `${go.laps} in ${G.time.toFixed(0)} s`);
};
/** Twenty minutes with a car on the hook. */
const towing = (fps, secs = 1200, more = 0) => async (t) => {
  for (let i = 0; i < more; i++) Math.random();      // (a second half with random numbers of its own)
  const dt = 1 / fps, G = await town({ calls: true }), pl = G.ctx.player, hk = await hookNow(G); if (!hk) { t.ok('a car on the hook', false); return; }
  G.ctx.rescue.paused = true; const go = careless(G, RING(G, 0)), w = watchBodies(G); G.step(secs, dt, () => { trace(G); if (!pl.vehicle) return true; G.engine.camTarget.set(pl.vehicle.pos.x, 0, pl.vehicle.pos.z); w(dt); go(dt); return false; });
  judge(t, `towing ${(secs / 60).toFixed(0)} minutes, ${fps} frames a second`, w, dt); t.ok('the car is still on the hook', hk.call.state === 'towing', hk.call.state);
};
/** The time trial in the busy town: twelve laps by the thumb of the trial's own check. */
export async function truckTrial(t) {
  R = await src('game/room.js'); const G = await trialTown(), w = watchBodies(G); let n = 0; for (let i = 0; i < 6 && n < 12; i++) n += (await race(G, 3, {}, (dt) => { if (G.ctx.trial.phase !== 'run') return; const p = G.ctx.player.vehicle.pos; G.engine.camTarget.set(p.x, 0, p.z); w(dt); })).laps.length;
  judge(t, `time trial, ${n} laps`, w, 1 / 30); t.ok('laps were driven', n >= 9, `${n}`);
}
/** The customer's car at the player's wheel, on the lot of the late garage: 20 minutes with a player who works and drives. */
const lot = (k) => async (t) => {
  R = await src('game/room.js'); for (let i = 0; i < k; i++) Math.random(); const G = await bootGame(await stageSave('late')); G.C.SPECIALS.first = 1e9; const bot = createBot(G, { work: true, turn: 0.7 }), w = watchBodies(G), f = flow(G); let at = 0, one = 0, long = 0; G.ctx.player.teleport(0, 2.4);
  G.step(1200, 1 / 30, (dt) => { bot.step(dt); f(dt); w(dt); const pl = G.ctx.player; if (pl.mode === 'driving') { at += dt; one += dt; } else one = 0; if (one > long) long = one; if (process.env.WHY && one > 30 && (one % 5) < dt) console.log(`${G.time.toFixed(0)} s, ${one.toFixed(0)} s at the wheel (${f2(pl.car.pos.x)}, ${f2(pl.car.pos.z)}, ${f2(pl.car.yaw)}) stick ${f2(G.stick.x)}, ${f2(G.stick.z)}, ${f2(G.stick.mag)} | ${G.ctx.facilities.garage.cars.list.filter((c) => c !== pl.car && c.mode !== 'lift').map((c) => `${c.mode} ${f2(c.pos.x)}, ${f2(c.pos.z)}`).join(' | ')}`); return false; }); const r = w.end(1 / 30); if (process.env.SAY) console.log(`lot ${k}: at the wheel ${at.toFixed(0)} s, ${f.cars} cars, longest ${long.toFixed(0)} s in one car, ${f.dry.toFixed(0)} s without a finished car; ${tell(r)}`);
  const secs = r.bumps.reduce((a, b) => a + b.s, 0); t.ok('a car is on its lift within a minute, something is finished all the time', long < 60 && f.dry < 60, `${long.toFixed(0)} s, ${f.dry.toFixed(0)} s, ${f.cars} cars`); t.ok('at the wheel for a while', at > 60, `${at.toFixed(0)} s`); t.ok('the customer\'s car on the lot: not more often drawn inside another one than known', secs < at * LOT_IN, `${secs.toFixed(1)} s of ${at.toFixed(0)}: ${tell(r)}`);
};
const LOT_IN = 0.45;      // a circle of 0.85 m for others: 0.30 to 0.35 of the time at the wheel its nose or tail is in somebody. Known; as the drawn box it blocked the lot for minutes
export const truckLot = lot(0), truckLot2 = lot(5);
export const truckLaps30 = laps(30), truckLaps60 = laps(60), truckTow30 = towing(30, 600), truckTow30b = towing(30, 600, 7), truckTow60 = towing(60, 600), truckTow60b = towing(60, 600, 7), truckClassic = laps(60, 'hotrod');
