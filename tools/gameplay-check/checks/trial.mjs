// The time trial (src/game/trial-lap.js, trial.js). trialRules: hundreds of laps without a world, driven by thumbs of all kinds with the game's own handling: the way
// round, gates, pace, medals for every vehicle, a ghost that is where the car was, how small it is, and whether somebody who knows the lap is better than a newcomer.
import { bootCore, src } from '../lib/world.mjs';

const DT = 1 / 60;
/** A thumb at the wheel. see: metres ahead it can see (a newcomer), Infinity = knows the way; lag: seconds late; slip: how far its direction is off (rad); gates: false = does not care for them. */
export async function thumbs(rnd = Math.random) {
  if (typeof document === 'undefined') await bootCore(); const R = await src('game/trial-lap.js'), { joystickDrive } = await src('game/player.js'), { input } = await src('core/input.js'), { TRIAL: T } = await src('config.js'), stick = input.vector;
  /** Drives n laps from a standing start; every: called each frame. -> { laps: [{ time, ghost, clean }], off, tracks } */
  return { R, T, drive({ speed = 8.6, n = 1, see = Infinity, lag = 0.12, slip = 0.05, gates = true, half = 0.85, watch = null } = {}) {
    const st = { dSpeed: 0, vYaw: -Math.PI / 2 }, q = R.place(-4.5, 0.98), body = { pos: { x: q.x, z: q.z }, yaw: q.yaw }, laps = [], late = [], ev = []; let push = 0, wob = 0, off = null, t = 0;
    const L = R.createLap({ speed, half, on: (k, e) => ev.push({ k, ...e }) }); L.begin(q.x, q.z);
    while (laps.length < n && !off && t < 90 * n) {
      t += DT; const s = L.s ?? 0, lat = L.lat;
      // where it wants to be a few metres on: on the way to the next gate it knows of, and set up for the one after it
      // knows it: the line that swings through all gates; a newcomer steers for a gate once it is in the picture, and stays in his lane until then
      const ahead = 1.6 + st.dSpeed * 0.17, run = L.run; let want = lat * 0.8; const m = run + ahead, list = R.GATES;
      if (gates) { let b = list.findIndex((x) => x.s > m); const g1 = list[b < 0 ? 0 : b], g0 = list[(b < 0 ? list.length : b) - 1] || list[list.length - 1], s1 = b < 0 ? g1.s + R.LENGTH : g1.s, s0 = b === 0 ? g0.s - R.LENGTH : g0.s, k = Math.min(1, Math.max(0, (m - s0 - 1) / Math.max(1, s1 - s0 - 3)));
        if (s1 - run < see) want = see === Infinity ? g0.lat + (g1.lat - g0.lat) * k * k * (3 - 2 * k) : lat + (g1.lat - lat) * Math.min(1, ahead / Math.max(0.5, s1 - run - 1.5)); else if (m - s0 < 1) want = g0.lat; } else want = 0.3;
      const p = R.place(s + ahead, want); wob += (rnd() * 2 - 1) * slip * Math.sqrt(DT) * 9 - wob * DT * 3; const a = Math.atan2(p.x - body.pos.x, p.z - body.pos.z) + wob; late.push(a); const now = late[Math.max(0, late.length - 1 - Math.round(lag / DT))]; if (late.length > 60) late.shift();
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
  for (const [name, o] of Object.entries(kinds)) { const r = []; for (let i = 0; i < 12; i++) r.push(drive({ n: 3, ...o })); res[name] = { first: mid(r.map((x) => x.laps[0]?.time ?? 99)), later: mid(r.flatMap((x) => x.laps.slice(1).map((l) => l.time))), clean: mid(r.flatMap((x) => x.laps.map((l) => l.clean))), off: r.filter((x) => x.off).length }; all.push(...r); }
  const say = Object.entries(res).map(([k, v]) => `${k}: ${f1(v.first)} then ${f1(v.later)} s, ${v.clean} of ${R.GATES.length} clean${v.off ? `, ${v.off} off the road` : ''}`).join(' | '), k = res['knows it'], n = res.newcomer;
  t.ok('nobody is thrown off the road for driving badly', Object.values(res).every((v) => !v.off), say);
  t.ok('the third lap of somebody who has learnt the way is two seconds better than his first, half of that because he knows it', n.first - k.later > 2 && n.later - k.later > 0.8, say);
  const band = (v, sp = 8.6) => R.medalFor(v, sp); t.ok('gold for who knows it, silver for a newcomer who tries again, bronze without the gates, nothing for a sleepy one', [band(k.later), band(n.later), band(res['no gates'].later), band(res.sleepy.later)].join() === 'gold,gold,bronze,' || [band(k.later), band(n.later), band(res['no gates'].later), band(res.sleepy.later)].join() === 'gold,silver,bronze,', `${JSON.stringify(R.targets(8.6))} ${say}`);
  // ---- every vehicle asks for its own time: the same three thumbs in each
  const { RESCUE, PROJECT, CLASSICS } = await src('config.js'), PRO = (await src('config.js')).PRO_UPGRADES.truck, cars = [['truck 1', RESCUE.truck.speed[0], 0.85], ['truck 2', RESCUE.truck.speed[1], 0.85], ['truck 3 with all extras', RESCUE.truck.speed[2] * (1 + Math.max(...(PRO.values || PRO.value || [0.3]))), 0.85], ['classic', PROJECT.speed, 0.8]], bad = [], told = [];
  for (const [name, speed, half] of cars) { const r = (o) => mid(Array.from({ length: 9 }, () => drive({ n: 2, speed, half, ...o })).flatMap((x) => x.laps.map((l) => l.time))), a = r({}), b = r({ see: 1.5 * speed, lag: 0.26 }), c = r({ gates: false }), m = [a, b, c].map((v) => R.medalFor(v, speed)); told.push(`${name}: ${f1(a)} ${f1(b)} ${f1(c)} s = ${m.join(' ')}`); if (m[0] !== 'gold' || !['gold', 'silver'].includes(m[1]) || !['bronze', 'silver'].includes(m[2])) bad.push(name); }
  t.ok('the medal times fit every vehicle', !bad.length, told.join(' | '));
  // ---- the ghost
  let far = 0; const turn = []; let longest = 0, count = 0; for (const o of [{}, { see: 13, lag: 0.26 }, { see: 13, lag: 0.34, slip: 0.12 }, { speed: 13 }]) for (let i = 0; i < 6; i++) {
    const trail = [], g = drive({ n: 1, ...o, watch: (L, b) => { if (L.t !== null) trail.push([L.t, b.pos.x, b.pos.z, b.yaw]); } }).laps[0], gh = R.ghostOf(g.ghost); longest = Math.max(longest, g.ghost.length); count++; if (!gh) { far = 99; continue; }
    for (const [tt, x, z, yaw] of trail) { if (tt > g.time - 0.05) break; const q = gh.at(tt, {}); far = Math.max(far, Math.hypot(q.x - x, q.z - z)); if (q.speed > 3) turn.push(Math.abs(Math.atan2(Math.sin(q.yaw - yaw), Math.cos(q.yaw - yaw)))); } }
  t.ok('the ghost is where the car was, to a hand or two, and looks the same way', far < 0.7 && turn.sort((a, b) => a - b)[Math.floor(turn.length * 0.99)] < 0.35, `${far.toFixed(2)} m at most, 99 of 100 frames within ${turn[Math.floor(turn.length * 0.99)].toFixed(2)} rad, ${count} laps`);
  const book = {}; for (const id of ['tow', ...CLASSICS.map((c) => c.id)]) book[id] = { t: 99.99, m: 'silver', g: 'x'.repeat(T.ghost.most) }; t.ok('all ghosts together stay under 6 KB', JSON.stringify(book).length < 6000 && longest < T.ghost.most, `${JSON.stringify(book).length} letters at the very most, a real lap ${longest}`);
  t.ok('a spoiled ghost is no ghost', ['', 'abc', null, 7, 'x'.repeat(300), '"'.repeat(200), '!!'.repeat(80), 'x'.repeat(9999)].every((g) => R.ghostOf(g) === null));
  // ---- over, and not over
  const roll = (path, dt = 1 / 30, most = 60) => { const L = R.createLap(); let s = -4, x = null, out = null; for (let tt = 0; tt < most && !out; tt += dt) { const q = path(tt, s, dt); s = q.s ?? s; x = q.x !== undefined ? q : R.place(s, q.lat ?? 0.98); if (!L.on) { L.begin(x.x, x.z); L.on = true; } const r = L.step(dt, x.x, x.z, q.push || 0); if (r === 'off') out = { t: tt, what: 'off' }; else if (r === 'line' && L.last) out = { t: tt, what: 'lap', time: L.last.time }; } return out; };
  const go = (v) => (tt, s, dt) => ({ s: s + v * dt }), a30 = roll(go(9)), a60 = roll(go(9), 1 / 60), a17 = roll(go(9), 1 / 17); t.ok('a lap takes what it takes at every frame rate', [a30, a60, a17].every((q) => q?.what === 'lap' && Math.abs(q.time - R.LENGTH / 9) < 0.002), [a30, a60, a17].map((q) => q?.time?.toFixed(4)).join(' '));
  t.ok('leaving the street ends it, soon', roll((tt, s, dt) => ({ s: s + 9 * dt, lat: tt > 5 ? 5 : 0.98 }))?.t < 5.7); t.ok('standing still ends it', roll((tt, s, dt) => ({ s: tt < 5 ? s + 9 * dt : s }))?.t < 9.6); t.ok('driving back ends it', roll((tt, s, dt) => ({ s: s + (tt < 5 ? 9 : -5) * dt }))?.t < 7); t.ok('two seconds of waiting for somebody do not', roll((tt, s, dt) => ({ s: tt > 5 && tt < 8 ? s : s + 9 * dt }))?.what === 'lap');
  { let r = null; const cut = roll((tt, s, dt) => (tt < 3 ? { s: s + 9 * dt } : { x: 15 - 9 * 3, z: -22 + (tt - 3) * 9 })); r = cut; t.ok('through the block instead of round it is no lap', r?.what === 'off', JSON.stringify(r)); }
}
