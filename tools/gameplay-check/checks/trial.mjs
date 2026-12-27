// The time trial (src/game/trial-lap.js, trial.js). trialRules: hundreds of laps without a world, driven by thumbs of all kinds with the game's own handling: the way
// round, gates, pace, medals for every vehicle, a ghost that is where the car was, how small it is, and whether somebody who knows the lap is better than a newcomer.
import { bootCore, bootGame, src } from '../lib/world.mjs';
import { stageSave } from './specials.mjs';
import { aimer } from '../lib/trial-thumb.mjs';

const DT = 1 / 60;
/** A thumb at the wheel. see: metres ahead it can see (a newcomer), Infinity = knows the way; lag: seconds late; slip: how far its direction is off (rad); gates: false = does not care for them. */
export async function thumbs(rnd = Math.random) {
  if (typeof document === 'undefined') await bootCore(); const R = await src('game/trial-lap.js'), { joystickDrive } = await src('game/player.js'), { input } = await src('core/input.js'), { TRIAL: T } = await src('config.js'), stick = input.vector;
  /** Drives n laps from a standing start; every: called each frame. -> { laps: [{ time, ghost, clean }], off, tracks } */
  return { R, T, drive({ speed = 8.6, n = 1, see = Infinity, lag = 0.12, slip = 0.05, gates = true, half = 0.85, watch = null } = {}) {
    const aim = aimer(R, rnd, { see, lag, slip, gates }), st = { dSpeed: 0, vYaw: -Math.PI / 2 }, q = R.place(-4.5, 0.98), body = { pos: { x: q.x, z: q.z }, yaw: q.yaw }, laps = [], ev = []; let push = 0, off = null, t = 0;
    const L = R.createLap({ speed, half, on: (k, e) => ev.push({ k, ...e }) }); L.begin(q.x, q.z);
    while (laps.length < n && !off && t < 90 * n) {
      t += DT; const now = aim(DT, L, body.pos, st.dSpeed);
      stick.x = Math.sin(now); stick.z = Math.cos(now); stick.mag = 1; push = 0;
      joystickDrive(DT, st, speed * L.boost, body, (o) => { const w = R.locate(o.x, o.z, L.s); if (!w || Math.abs(w.lat) < 2.7) return; const c = R.place(w.s, Math.sign(w.lat) * 2.7); push = Math.hypot(c.x - o.x, c.z - o.z) / DT; o.x = c.x; o.z = c.z; });      // (posts and walls behind the kerb)
      const r = L.step(DT, body.pos.x, body.pos.z, push); watch?.(L, body, t); if (r === 'line' && L.last) laps.push(L.last); if (r === 'off') off = { t, s: L.s, lat: L.lat };
    }
    stick.mag = 0; return { laps, off, ev, best: Math.min(...laps.map((l) => l.time)), mean: laps.reduce((x, l) => x + l.time, 0) / Math.max(1, laps.length) };
  } };
}
const f1 = (x) => x.toFixed(1), mid = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

export async function trialRules(t) {
  const { R, T, drive } = await thumbs(), all = [];
  // ---- the way round
  let worst = 0; for (let s = 0; s < R.LENGTH; s += 0.37) for (const lat of [-3, -0.98, 0, 0.98, 2]) { const p = R.place(s, lat), q = R.locate(p.x, p.z, s); worst = Math.max(worst, Math.abs(((q.s - s + R.LENGTH * 1.5) % R.LENGTH) - R.LENGTH / 2), Math.abs(q.lat - lat)); } t.ok('a place on the way round is found again', worst < 0.01, `${worst.toFixed(4)} m, ${f1(R.LENGTH)} m round`);
  // ---- who drives how
  const kinds = { 'knows it': { see: Infinity }, 'newcomer': { see: 13, lag: 0.26 }, 'sleepy': { see: 13, lag: 0.34, slip: 0.12 }, 'no gates': { gates: false } }, res = {};
  for (const [name, o] of Object.entries(kinds)) { const r = []; for (let i = 0; i < 36; i++) r.push(drive({ n: 3, ...o })); res[name] = { first: mid(r.map((x) => x.laps[0]?.time ?? 99)), later: mid(r.flatMap((x) => x.laps.slice(1).map((l) => l.time))), clean: mid(r.flatMap((x) => x.laps.map((l) => l.clean))), off: r.filter((x) => x.off).length }; all.push(...r); }
  const say = Object.entries(res).map(([k, v]) => `${k}: ${f1(v.first)} then ${f1(v.later)} s, ${v.clean} of ${R.GATES.length} clean${v.off ? `, ${v.off} off the road` : ''}`).join(' | '), k = res['knows it'], n = res.newcomer;
  t.ok('nobody is thrown off the road for driving badly', Object.values(res).every((v) => !v.off), say);
  t.ok('the third lap of somebody who has learnt the way is two seconds better than his first, half of that because he knows it', n.first - k.later > 2 && n.later - k.later > 0.8, say);
  const m4 = [k.later, n.later, res['no gates'].later, res.sleepy.later].map((v) => R.medalFor(v, 8.6)); t.ok('gold for who knows it, silver or better for a newcomer who tries again, bronze without the gates, at most that for a sleepy one', m4[0] === 'gold' && ['gold', 'silver'].includes(m4[1]) && m4[2] === 'bronze' && [null, 'bronze'].includes(m4[3]), `${m4.join()} ${JSON.stringify(R.targets(8.6))} ${say}`);
  // ---- every vehicle asks for its own time: the same three thumbs in each
  const { RESCUE, PROJECT, CLASSICS } = await src('config.js'), PRO = (await src('config.js')).PRO_UPGRADES.truck, cars = [['truck 1', RESCUE.truck.speed[0], 0.85], ['truck 2', RESCUE.truck.speed[1], 0.85], ['truck 3 with all extras', RESCUE.truck.speed[2] * (1 + Math.max(...(PRO.values || PRO.value || [0.3]))), 0.85], ['classic', PROJECT.speed, 0.8]], bad = [], told = [];
  for (const [name, speed, half] of cars) { const r = (o) => mid(Array.from({ length: 9 }, () => drive({ n: 2, speed, half, ...o })).flatMap((x) => x.laps.map((l) => l.time))), a = r({}), b = r({ see: 1.5 * speed, lag: 0.26 }), c = r({ gates: false }), m = [a, b, c].map((v) => R.medalFor(v, speed)); told.push(`${name}: ${f1(a)} ${f1(b)} ${f1(c)} s = ${m.join(' ')}`); if (m[0] !== 'gold' || !m[1] || !['bronze', 'silver'].includes(m[2])) bad.push(name); }
  t.ok('the medal times fit every vehicle', !bad.length, told.join(' | '));
  // ---- the ghost
  let far = 0, spot = ''; const turn = [], offs = []; let longest = 0, count = 0; for (const o of [{}, { see: 13, lag: 0.26 }, { see: 13, lag: 0.34, slip: 0.12 }, { speed: 13 }]) for (let i = 0; i < 6; i++) {
    const trail = [], g = drive({ n: 1, ...o, watch: (L, b) => { if (L.t !== null) trail.push([L.t, b.pos.x, b.pos.z, b.yaw]); } }).laps[0], gh = R.ghostOf(g.ghost); longest = Math.max(longest, g.ghost.length); count++; if (!gh) { far = 99; continue; }
    for (const [tt, x, z, yaw] of trail) { if (tt > g.time - 0.05) break; const q = gh.at(tt, {}); const e = Math.hypot(q.x - x, q.z - z); offs.push(e); if (e > far) { far = e; const w = R.locate(x, z, q.s); spot = `s ${w?.s.toFixed(1)}, ${w?.lat.toFixed(1)} from the middle`; } if (q.speed > 3) turn.push(Math.abs(Math.atan2(Math.sin(q.yaw - yaw), Math.cos(q.yaw - yaw)))); } }
  t.ok('the ghost is where the car was, to a hand or two, and looks the same way', far < 1.2 && offs.sort((a, b) => a - b)[Math.floor(offs.length * 0.995)] < 0.35 && turn.sort((a, b) => a - b)[Math.floor(turn.length * 0.99)] < 0.35, `${far.toFixed(2)} m at most (${spot}), 995 of 1000 frames within ${offs[Math.floor(offs.length * 0.995)].toFixed(2)} m, 99 of 100 frames within ${turn[Math.floor(turn.length * 0.99)].toFixed(2)} rad, ${count} laps`);
  const book = {}; for (const id of ['tow', ...CLASSICS.map((c) => c.id)]) book[id] = { t: 99.99, m: 'silver', g: 'x'.repeat(T.ghost.most) }; t.ok('all ghosts together stay under 6 KB', JSON.stringify(book).length < 6000 && longest < T.ghost.most, `${JSON.stringify(book).length} letters at the very most, a real lap ${longest}`);
  t.ok('a spoiled ghost is no ghost', ['', 'abc', null, 7, 'x'.repeat(300), '"'.repeat(200), '!!'.repeat(80), 'x'.repeat(9999)].every((g) => R.ghostOf(g) === null));
  // ---- over, and not over
  const roll = (path, dt = 1 / 30, most = 60) => { const L = R.createLap(); let s = -4, x = null, out = null; for (let tt = 0; tt < most && !out; tt += dt) { const q = path(tt, s, dt); s = q.s ?? s; x = q.x !== undefined ? q : R.place(s, q.lat ?? 0.98); if (!L.on) { L.begin(x.x, x.z); L.on = true; } const r = L.step(dt, x.x, x.z, q.push || 0); if (r === 'off') out = { t: tt, what: 'off' }; else if (r === 'line' && L.last) out = { t: tt, what: 'lap', time: L.last.time }; } return out; };
  const go = (v) => (tt, s, dt) => ({ s: s + v * dt }), a30 = roll(go(9)), a60 = roll(go(9), 1 / 60), a17 = roll(go(9), 1 / 17); t.ok('a lap takes what it takes at every frame rate', [a30, a60, a17].every((q) => q?.what === 'lap' && Math.abs(q.time - R.LENGTH / 9) < 0.002), [a30, a60, a17].map((q) => q?.time?.toFixed(4)).join(' '));
  t.ok('leaving the street ends it, soon', roll((tt, s, dt) => ({ s: s + 9 * dt, lat: tt > 5 ? 5 : 0.98 }))?.t < 6 && roll((tt, s, dt) => ({ s: s + 9 * dt, lat: tt > 5 ? -7 : -0.98 }))?.t < 6); t.ok('too wide in a bend does not', roll((tt, s, dt) => ({ s: s + 9 * dt, lat: tt > 5 && tt < 7 ? -4.5 : -0.98 }))?.what === 'lap'); t.ok('standing still ends it', roll((tt, s, dt) => ({ s: tt < 5 ? s + 9 * dt : s }))?.t < 9.6); t.ok('driving back ends it', roll((tt, s, dt) => ({ s: s + (tt < 5 ? 9 : -5) * dt }))?.t < 7); t.ok('two seconds of waiting for somebody do not', roll((tt, s, dt) => ({ s: tt > 5 && tt < 8 ? s : s + 9 * dt }))?.what === 'lap');
  { let r = null; const cut = roll((tt, s, dt) => (tt < 3 ? { s: s + 9 * dt } : { x: 15 - 9 * 3, z: -22 + (tt - 3) * 9 })); r = cut; t.ok('through the block instead of round it is no lap', r?.what === 'off', JSON.stringify(r)); }
}

// ---------------------------------------------------------------- in the town
const F = 1 / 30, rest = (G) => { G.stick.x = G.stick.z = G.stick.mag = 0; }, push = (G, a, m = 1) => { G.stick.x = Math.sin(a); G.stick.z = Math.cos(a); G.stick.mag = m; };
export async function town({ speedLevel = 2, trial = null, stage = 'late' } = {}) {
  const save = await stageSave(stage); save.town.props.tow = speedLevel; save.town.managers = []; if (trial) save.trial = trial; const G = await bootGame(save, { env: true }); rest(G); if (G.ctx.rescue) G.ctx.rescue.paused = true; G.ctx.specials.counts.offers = 0; G.C.SPECIALS.crew = 99;
  G.step(0.5, F); G.game.drive('tow'); G.step(3, F, () => G.ctx.player.vehicle?.mode === 'driven'); return G;
}
/** Into the box, through the lights, n laps with such a thumb. */
export async function race(G, n, opts = {}, each = null) {
  const R = await src('game/trial-lap.js'), tr = G.ctx.trial, V = G.ctx.player.vehicle, laps = [], off = G.events.on('trial:lap', (e) => laps.push(e)), aim = aimer(R, Math.random, { cars: () => [...G.ctx.allCars.filter((c) => c.mode !== 'gone'), ...G.ctx.traffic.cars.filter((c) => !c.gone)].map((c) => ({ x: c.pos.x, z: c.pos.z, v: c.speed || 0 })), ...opts }); G.step(20, F, () => ![...G.ctx.traffic.cars, ...G.ctx.allCars].some((c) => !c.gone && Math.hypot(c.pos.x - tr.BOX.x, c.pos.z - tr.BOX.z) < 6)); tr.set(); rest(G); G.step(1, F, () => tr.phase === 'ready'); const was = tr.phase; let t0 = 0; push(G, -Math.PI / 2);
  G.step(6, F, (dt) => { t0 += dt; each?.(dt); return tr.phase === 'run'; }); G.step(60 * n, F, (dt) => { if (tr.phase !== 'run') return true; push(G, aim(dt, tr.lap, V.pos, V.speed)); each?.(dt); return laps.length >= n; }); off(); rest(G); return { laps, was, lights: t0, phase: tr.phase, at: { x: V.pos.x, z: V.pos.z } };
}
export async function trialLap(t) {
  const G = await town(), R = await src('game/trial-lap.js'), { roomFor } = await src('game/way.js'), { TRIAL: T } = await src('config.js'), tr = G.ctx.trial, bad = [], bumps = []; const V = G.ctx.player.vehicle;
  for (const g of R.GATES) for (const s of [-1, 1]) { const x = g.x + Math.cos(g.yaw) * s * T.gate / 2, z = g.z - Math.sin(g.yaw) * s * T.gate / 2; if (!roomFor(G.ctx, x, z, 0.24)) bad.push(`gate ${g.i} at ${x.toFixed(1)},${z.toFixed(1)}`); if (G.C.DRIVE.zebras.some((b) => x > b.minX - 0.6 && x < b.maxX + 0.6 && z > b.minZ - 0.6 && z < b.maxZ + 0.6)) bad.push(`gate ${g.i} on a crossing`); }
  t.ok('no cone in a wall, on a crossing', !bad.length, bad.join(' | ')); t.ok('the arch stands, its post is solid', !!tr.props?.arch && G.ctx.obstacles.includes(tr.props.solid));
  let was = 0; const off = G.events.on('trial:lap', () => {}); void off; let slips = 0, most = 0, onRoad = 0; const each = () => { if (tr.lap) { if (tr.lap.pace < was) slips++; was = tr.lap.pace; } if (tr.phase === 'run') { onRoad = Math.max(onRoad, G.ctx.streets.list.length); most = Math.max(most, tr.gates.length); } };
  const a = await race(G, 3, {}, each); t.ok('stopping in the box starts it: three lamps, green', a.was === 'ready' && a.lights > 1.5 && a.lights < 3.5, `${a.was}, ${a.lights.toFixed(1)} s`); const say = a.laps.map((l) => `${l.time} s ${l.medal || '-'} ${l.clean}/${l.gates}${l.record ? ' best' : ''}`).join(' | ');
  t.ok('three laps one after the other', a.laps.length === 3, `${say} ${a.phase} at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)}`); const tg = R.targets(V.maxSpeed()); t.ok('in the real town with people and cars the times are what the medals reckon with', Math.min(...a.laps.map((l) => l.time)) <= tg.silver, `${say}, wants ${JSON.stringify(tg)}`);
  t.ok('two gates stand on the road, no more', most <= 2, `${most}`); t.ok('the best lap is kept with its ghost', G.state.trial.best.tow?.t === Math.min(...a.laps.map((l) => l.time)) && !!R.ghostOf(G.state.trial.best.tow.g), JSON.stringify(G.state.trial.best).slice(0, 80)); t.ok('the prize comes once a day', G.state.trial.paid >= 1 && G.state.trial.day !== '');
  // ---- over: everything as before
  push(G, 0); G.step(3, F, () => tr.phase === 'idle'); rest(G); G.step(2, F); t.ok('off the street it is over, everything is as before', tr.phase === 'idle' && V.slowK === 1 && !tr.gates.length && !tr.ghost, JSON.stringify(tr.state())); void bumps;
  // ---- half on the pavement, on either side, all of it: people step back, nobody is in the car's side, nobody is shoved along
  const k = []; for (const [lat, swing] of [[-1.9, 0], [-1.4, 1], [1.9, 0], [-2.4, 0]]) k.push(await kerbRide(G, lat, swing)); t.ok('on the pavement: people step back, nobody walks into the car', k.every((r) => r.laps === 1 && r.near > 0.08) && k.reduce((x, r) => x + r.met, 0) > 8, k.map((r) => r.say).join(' | ')); t.ok('they step, they do not slide, and go on as before', k.every((r) => r.slid <= 6 && !r.left), k.map((r) => `${r.slid} ${r.left}`).join(' | '));
}

/** A truck half on the pavement (lat, swerving by `swing`), people ahead of it on that pavement who walk its way, against it or stand: how near does anybody come to its side? */
async function kerbRide(G, lat0, swing) {
  const R = await src('game/trial-lap.js'), tr = G.ctx.trial, V = G.ctx.player.vehicle, w = G.ctx.walkers, out = Math.sign(lat0) * 2.35, met = new Set(), last = new Map(); let t = 0, more = 0, near = 9, who = '', slid = 0, laps = 0;
  const off = G.events.on('trial:lap', () => laps++), free = () => ![...G.ctx.traffic.cars, ...G.ctx.allCars].some((c) => !c.gone && Math.hypot(c.pos.x - tr.BOX.x, c.pos.z - tr.BOX.z) < 6); V.pos.x = 30; V.pos.z = -21; rest(G); G.step(1, F); G.step(20, F, free); tr.set(); G.step(1, F, () => tr.phase === 'ready'); push(G, -Math.PI / 2); G.step(6, F, () => tr.phase === 'run');
  G.step(60, F, (dt) => {
    if (tr.phase !== 'run' || laps) return true; t += dt; G.engine.camTarget.set(V.pos.x, 0, V.pos.z); const s = tr.lap.s;
    if ((more += dt) > 1.6) { more = 0; const q = R.place(s + 17 + Math.random() * 6, out), e = R.place(s + (Math.random() < 0.5 ? 34 : 6), out), line = (a, b) => Math.abs(a.x - b.x) < 0.1 || Math.abs(a.z - b.z) < 0.1; if (Math.abs(q.x) < 52 && G.ctx.crowd.free(q.x, q.z)) { const p = w.person(q); if (p && line(q, e)) p.follow([{ x: e.x, z: e.z }], (o) => o.free()); } }
    const q = R.place(s + 3.2, lat0 + swing * Math.sin(t * 2.4)); push(G, Math.atan2(q.x - V.pos.x, q.z - V.pos.z));
    const S = Math.sin(V.yaw), C = Math.cos(V.yaw); for (const o of w.list) { const dx = o.pos.x - V.pos.x, dz = o.pos.z - V.pos.z, d = Math.max(Math.abs(dx * C - dz * S) - V.width / 2, Math.abs(dx * S + dz * C) - V.length / 2), l = last.get(o), m = l ? Math.hypot(o.pos.x - l.x, o.pos.z - l.z) : 0; if (d < 1.2) met.add(o); if (d < 4 && m > 4.2 * dt && m < 1) slid++; last.set(o, { x: o.pos.x, z: o.pos.z }); if (d < near) { near = d; who = `${o.state} ${o.pos.x.toFixed(1)},${o.pos.z.toFixed(1)}`; } }
  });
  off(); rest(G); push(G, 0); G.step(9, F, () => tr.phase === 'idle'); rest(G); G.step(1, F); return { laps, met: met.size, near, who, slid, left: G.ctx.crowd.list.filter((o) => Object.hasOwn(o, 'giveWay')).length, say: `${lat0}: ${met.size} met, nearest ${near.toFixed(2)} m (${who}), ${slid} frames pushed` };
}

/** Every way out, somebody who only drives through, a car on the hook, a classic, a quick start, a second prize. */
export async function trialLeave(t) {
  const G = await town(), tr = G.ctx.trial, V = G.ctx.player.vehicle, pl = G.ctx.player, bad = [], log = [], free = () => tr.phase === 'idle' && (V.slowK ?? 1) === 1 && !tr.gates.length && !G.ctx.walkers.clear0;
  for (const k of ['ready', 'go', 'lap', 'over']) G.events.on('trial:' + k, () => log.push(`${k} ${G.time.toFixed(1)}`));
  const clearBox = () => G.step(20, F, () => ![...G.ctx.traffic.cars, ...G.ctx.allCars].some((c) => !c.gone && Math.hypot(c.pos.x - tr.BOX.x, c.pos.z - tr.BOX.z) < 6)), back = () => { rest(G); G.step(1.6, F); V.pos.x = 30; V.pos.z = -21; G.step(0.4, F); };
  // ---- driving through, fast and slowly, does nothing
  let hit = 0; for (const m of [1, 0.35]) { clearBox(); V.pos.x = 30; V.pos.z = -21.02; V.yaw = -Math.PI / 2; G.step(9, F, () => { push(G, -Math.PI / 2, m); if (tr.phase !== 'idle') hit++; return V.pos.x < 4; }); } t.ok('driving through without stopping: nothing happens', !hit, `${hit} frames`);
  // ---- out of every phase
  const into = async (phase) => { back(); clearBox(); tr.set(); G.step(1, F, () => tr.phase === 'ready'); if (tr.phase !== 'ready') log.push(`not ready at ${V.pos.x.toFixed(1)},${V.pos.z.toFixed(1)} v ${V.speed.toFixed(1)} ${V.mode} near ${[...G.ctx.traffic.cars, ...G.ctx.allCars].filter((c) => !c.gone && Math.hypot(c.pos.x - tr.BOX.x, c.pos.z - tr.BOX.z) < 8).map((c) => `${c.kind || c.mode} ${c.pos.x.toFixed(1)}`)}`); if (phase === 'ready') return; push(G, -Math.PI / 2); G.step(5, F, () => tr.phase === 'run'); if (phase === 'run') return; const R = await src('game/trial-lap.js'), aim = aimer(R); G.step(phase === 'line' ? 3 : 12, F, (dt) => { if (!tr.lap) return true; push(G, aim(dt, tr.lap, V.pos, V.speed)); return phase === 'line' ? tr.lap.t !== null : tr.lap.s > 70 && tr.lap.s < 80; }); };
  for (const phase of ['ready', 'run', 'line', 'half']) { await into(phase); const was = tr.phase; if (was === 'idle') { bad.push(`${phase}: not reached ${JSON.stringify(tr.state())} ${V.pos.x.toFixed(1)},${V.pos.z.toFixed(1)} ${log.slice(-5).join()}`); continue; } let s = 0; push(G, phase === 'half' ? -Math.PI / 2 : 0); const x = V.pos.x, z = V.pos.z; G.step(6, F, (dt) => { s += dt; return tr.phase === 'idle'; }); const e = s; G.step(1, F); if (!free() || (phase === 'ready' && (e > 0.6 || Math.hypot(V.pos.x - x, V.pos.z - z) < 1))) bad.push(`${phase}: ${e.toFixed(1)} s ${JSON.stringify(tr.state())}`); }
  t.ok('the stick leads away: he drives on, in every phase', !bad.length, bad.join(' | ')); bad.length = 0;
  for (const phase of ['run', 'half']) { await into(phase); rest(G); let s = 0; G.step(9, F, (dt) => { s += dt; return tr.phase === 'idle'; }); if (!free() || s > 6) bad.push(`${phase} ${s.toFixed(1)} s`); } t.ok('nobody at the glass: after a few seconds it is over', !bad.length, bad.join()); bad.length = 0;
  // ---- the end of a lap does not begin the next start by itself, and he can start again after driving round
  back(); clearBox(); tr.set(); G.step(1, F, () => tr.phase === 'ready'); t.ok('he can start again', tr.phase === 'ready', tr.phase);
  // ---- a quick start: pushed with the lights
  const quick = []; const off = G.events.on('trial:go', (e) => quick.push(e.quick)); rest(G); G.step(5, F, (dt) => { void dt; if (tr.state().t > G.C.TRIAL.lamp * 3 + G.C.TRIAL.hold - 0.25) push(G, -Math.PI / 2); return tr.phase === 'run'; }); const p1 = tr.lap?.pace; back(); G.step(0.5, F, () => tr.phase === 'idle'); G.step(6, F, () => tr.phase === 'idle'); clearBox(); tr.set(); G.step(1, F, () => tr.phase === 'ready'); push(G, -Math.PI / 2); G.step(5, F, () => tr.phase === 'run'); const p2 = tr.lap?.pace; off(); t.ok('pushing just as it turns green is a quick start, holding on from the first lamp is an ordinary one', quick.join() === 'true,false' && p1 === 1 && p2 === 0, `${quick.join()} ${p1} ${p2}`);
  // ---- not with somebody on the hook, not in a customer's car, no special job meanwhile
  t.ok('no special job is offered meanwhile', G.ctx.trial.busy === true); push(G, 0); G.step(6, F, () => tr.phase === 'idle'); back(); const tow0 = G.ctx.rescue.towOf; G.ctx.rescue.towOf = () => ({ state: 'towing' }); clearBox(); tr.set(); rest(G); G.step(2, F); t.ok('with a car on the hook the arch leaves him alone', tr.phase === 'idle' && !tr.state().key, tr.phase); G.ctx.rescue.towOf = tow0;
  // ---- a restored classic: a time, a medal and a ghost of its own
  const { classicModel } = await src('game/project.js'); const best0 = JSON.stringify(G.state.trial.best); back(); V.pos.x = -30; V.pos.z = -26.4; for (const c of G.C.CLASSICS) { const r = { id: c.id, uid: 900, hex: 0x33aa88, done: true }; let m = null; try { m = classicModel(r); } catch (e) { bad.push(c.id + ' ' + e.message); continue; } if (c.id !== 'gt') continue; const v = G.ctx.vehicles.add({ id: 'classic900', model: m, width: Math.max(1.1, m.dims.width), length: m.dims.length, speed: () => G.C.PROJECT.speed, at: { x: 30, z: -21, yaw: -Math.PI / 2 }, bay: null }); v.classic = r; pl.vehicle = null; pl.mode = 'foot'; G.step(0.2, F); V.mode = 'parked'; V.driver = null; G.game.drive('classic900'); G.step(3, F, () => pl.vehicle === v && v.mode === 'driven'); }
  const v = pl.vehicle; if (v?.id !== 'classic900') t.ok('a classic can be driven in the check', false, `${v?.id} ${pl.mode}`); else { const r = await race(G, 2); t.ok('a restored classic has a time, a medal and a ghost of its own', r.laps.length === 2 && G.state.trial.best.gt?.t > 0 && r.laps.every((l) => l.key === 'gt') && JSON.stringify({ ...G.state.trial.best, gt: undefined }) === JSON.stringify({ ...JSON.parse(best0), gt: undefined }), `${r.laps.map((l) => `${l.time} ${l.medal} ${l.clean}`).join(' | ')} ${r.phase}`); t.ok('its ghost is there', !!tr.ghost); }
}
/** Saved in every phase, loaded into a new world; odd saves; before Main Street is open there is nothing. */
export async function trialReload(t) {
  const G = await town(), tr = () => G.ctx.trial, bad = []; let k = 0; const load = async (save) => { for (const q in G.state) delete G.state[q]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(save)); G.S.load(); rest(G); G.game.rebuild(); G.step(0.5, F); if (G.ctx.rescue) G.ctx.rescue.paused = true; };
  const r = await race(G, 1), kept = JSON.stringify(G.state.trial.best); t.ok('a first lap is driven', r.laps.length === 1);
  for (const phase of ['ready', 'run', 'half']) { G.game.drive('tow'); G.step(3, F, () => G.ctx.player.vehicle?.mode === 'driven'); G.step(20, F, () => ![...G.ctx.traffic.cars, ...G.ctx.allCars].some((c) => !c.gone && Math.hypot(c.pos.x - tr().BOX.x, c.pos.z - tr().BOX.z) < 6)); tr().set(); G.step(1, F, () => tr().phase === 'ready'); if (phase !== 'ready') { push(G, -Math.PI / 2); G.step(phase === 'run' ? 3 : 5, F, () => phase === 'run' && tr().phase === 'run'); } const was = tr().phase, s = JSON.parse(JSON.stringify(G.state)); await load(s); G.step(1, F); k++; if (was === 'idle' || tr().busy || !tr().props || JSON.stringify(G.state.trial.best) !== kept) bad.push(`${phase} (${was}) ${JSON.stringify(tr().state())}`); }
  for (const trial of [undefined, {}, { best: null }, { best: { tow: null, gt: { t: 20 }, woody: { t: 21, m: 'gold', g: 'nonsense' } }, day: 7 }]) { const s = await stageSave('late'); s.trial = trial; if (!trial) delete s.trial; await load(s); G.step(0.5, F); k++; G.game.drive('tow'); G.step(3, F, () => G.ctx.player.vehicle?.mode === 'driven'); tr().set(); G.step(2, F); if (!tr().props || !G.state.trial.best || Object.values(G.state.trial.best).some((b) => !b || typeof b.g !== 'string')) bad.push('odd save ' + JSON.stringify(trial)); }
  t.ok(`${k} saves, each comes back sound`, !bad.length, bad.slice(0, 3).join(' | ')); t.ok('no null and no negative number in it', !/null|:-/.test(JSON.stringify(G.state.trial)), JSON.stringify(G.state.trial).slice(0, 200));
  await load(await stageSave('garage')); G.step(1, F); t.ok('before Main Street is open there is no arch', G.S.districtOpen('main') || !tr().props, `main ${G.S.districtOpen('main')}`);
}
/** What a phone shows of it (430 x 932, the engine's own camera sums): the car is in the picture, a gate is seen in good time, the arch does not cover the car. */
export async function trialSeen(t) {
  const G = await town({ speedLevel: 2 }), THREE = await import('three'), E = await src('core/engine.js'), tr = G.ctx.trial, V = G.ctx.player.vehicle, cam = new THREE.PerspectiveCamera(47, 430 / 932, 0.5, 200), T = G.C.TRIAL, C = G.C.TOWN.camClamp;
  // engine.js updateCamera(): lead and zoom come at 2.2 a second, the target at 5
  let lx = 0, lz = 0, gx = 0, gz = 0, zoom = 1, zg = 1, tx = V.pos.x, tz = V.pos.z; G.ctx.cam.lead = (x = 0, z = 0, k = 1) => { gx = x; gz = z; zg = k; }; const p = new THREE.Vector3(), cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const frame = (dt) => { const k = 1 - Math.exp(-dt * 2.2), q = 1 - Math.exp(-dt * 5); lx += (gx - lx) * k; lz += (gz - lz) * k; zoom += (zg - zoom) * k; tx += (cl(V.pos.x + lx, C.minX, C.maxX) - tx) * q; tz += (cl(V.pos.z + lz, C.minZ, C.maxZ) - tz) * q; cam.position.set(tx, 0, tz).addScaledVector(E.CAMERA_OFFSET, zoom); cam.lookAt(tx, 0, tz - 1.2); cam.updateMatrixWorld(true); };
  const at = (x, y, z) => { p.set(x, y, z).project(cam); return { x: p.x, y: p.y }; }, inn = (q, m = 0) => Math.abs(q.x) < 1 - m && q.y < 0.74 && q.y > -0.8;      // (the HUD above, the thumb below)
  const corner = (a, b, y = 0.8) => { const s = Math.sin(V.yaw), c = Math.cos(V.yaw); return at(V.pos.x + c * a + s * b, y, V.pos.z - s * a + c * b); };
  const first = new Map(), ahead = [], out = []; let frames = 0, shot = null, edge = 0; const R = await src('game/trial-lap.js');
  const r = await race(G, 3, {}, (dt) => {
    frame(dt); if (tr.phase === 'ready' && tr.state().lamps === 3 && !shot) shot = { lamps: [-0.62, 0, 0.62].map((q) => at(tr.props.arch.group.position.x, 3.55, tr.props.arch.group.position.z + q)), roof: [-0.56, 0.56].map((q) => at(tr.props.arch.group.position.x - q, 3.4, tr.props.arch.group.position.z)), nose: corner(0, V.length / 2), board: at(T.board.x, T.board.y + 0.7, T.board.z), box: corner(0, 0) };
    if (tr.phase !== 'run' || tr.lap.t === null) return; frames++; const q = [[-0.85, 1.8], [0.85, 1.8], [-0.85, -1.8], [0.85, -1.8]].map(([a, b]) => corner(a, b)); edge = Math.max(edge, ...q.map((o) => Math.abs(o.x))); if (!q.every((o) => inn(o, 0.01))) out.push(`${tr.lap.s.toFixed(0)}`);
    for (const g of R.GATES) { const c = Math.cos(g.yaw), s = Math.sin(g.yaw), w = T.gate / 2, seen = [-1, 1].every((e) => inn(at(g.x + c * e * w, 0.3, g.z - s * e * w), 0.02)); const d = ((g.s - tr.lap.run + R.LENGTH * 1.5) % R.LENGTH) - R.LENGTH / 2; if (seen && d > 0 && d < 60 && !first.has(g.i)) first.set(g.i, G.time); if (d <= 0 && first.has(g.i)) { if (d > -3) ahead.push([g.i, G.time - first.get(g.i)]); first.delete(g.i); } }
  });
  const by = {}; for (const [i, s] of ahead) (by[i] ||= []).push(s); const list = Object.entries(by).map(([i, l]) => [i, Math.min(...l)]), worst = Math.min(...list.map((q) => q[1])), say = list.map(([i, s]) => `${i}: ${s.toFixed(1)}`).join(', ');
  t.ok('the whole car is always in the picture', out.length < frames * 0.01, `${out.length} of ${frames} frames, at ${[...new Set(out)].slice(0, 12).join(' ')}; nearest the edge ${edge.toFixed(2)}`); t.ok('every gate is in the picture a good second before one is there', worst > 1.05, `${say} (${r.laps.map((l) => l.time).join(' ')})`);
  t.ok('at the start the three lamps, the car and the board are in the picture', shot && shot.lamps.every((q) => inn(q)) && inn(shot.nose) && inn(shot.board), JSON.stringify(shot, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v))); t.ok('... and the arch does not cover the car', shot && Math.max(...shot.roof.map((q) => q.x)) < shot.nose.x - 0.02, '');
}
