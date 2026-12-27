// The sixteen golden wrenches (src/game/wrenches.js, places in TOWN.wrenches). findsPlaces*: each one lies on something in every state of the town, he can walk to it, the game's camera
// sees it from where he comes, it is off everybody's way. findsTraffic*: an hour of a busy town (in parts), no car's real shape comes near the place or him while he picks it up.
// findsTake, findsReload, findsCap: the find itself with the stick, saves in every step, the sixteenth, the next town, old saves.
import * as THREE from 'three';
import { bootGame, presetSave, src } from '../lib/world.mjs';
import { createWalker } from '../lib/diner-bot.mjs';

const DT = 1 / 30, R = 0.35;
const some = (l, n = 3) => `${l.length}: ${l.slice(0, n).join(' | ')}`;
async function stateOf(preset, props = {}, more = {}) {
  const s = await presetSave(preset); Object.assign(s.town, { open: true, districts: ['harbor', 'main'], wrenches: [], ...more }); Object.assign(s.town.props, props); return s;
}
const hits = (x, z, r, boxes) => boxes.some((b) => { const dx = x - Math.max(b.minX, Math.min(b.maxX, x)), dz = z - Math.max(b.minZ, Math.min(b.maxZ, z)); return dx * dx + dz * dz < r * r; });

/** Everywhere he can walk to from the garage's floor, on a grid of 0.2 m: walk(x, z). */
function ground(G) {
  const B = G.ctx.bounds, S = 0.2, w = Math.ceil((B.maxX - B.minX) / S), h = Math.ceil((B.maxZ - B.minZ) / S), O = G.ctx.obstacles, seen = new Uint8Array(w * h);
  // boxes by columns of 4 m: 24,000 cells against 300 boxes otherwise
  const cols = Array.from({ length: Math.ceil((B.maxX - B.minX) / 4) + 1 }, (_, i) => O.filter((b) => b.maxX + R > B.minX + i * 4 && b.minX - R < B.minX + i * 4 + 4));
  const at = (i, j) => ({ x: B.minX + (i + 0.5) * S, z: B.minZ + (j + 0.5) * S }), ok = (i, j) => { const p = at(i, j); return p.x > B.minX + R && p.x < B.maxX - R && p.z > B.minZ + R && p.z < B.maxZ - R && !hits(p.x, p.z, R, cols[Math.floor((p.x - B.minX) / 4)]); };
  const i0 = Math.floor((0 - B.minX) / S), j0 = Math.floor((2.4 - B.minZ) / S), q = [[i0, j0]]; seen[j0 * w + i0] = 1;
  for (let k = 0; k < q.length; k++) { const [i, j] = q[k]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = i + a, m = j + b; if (n < 0 || m < 0 || n >= w || m >= h || seen[m * w + n] || !ok(n, m)) continue; seen[m * w + n] = 1; q.push([n, m]); } }
  return { cells: q.length, near(x, z, d) { const out = []; for (let i = Math.max(0, Math.floor((x - d - B.minX) / S)); i <= Math.min(w - 1, (x + d - B.minX) / S); i++) for (let j = Math.max(0, Math.floor((z - d - B.minZ) / S)); j <= Math.min(h - 1, (z + d - B.minZ) / S); j++) { const p = at(i, j), e = Math.hypot(p.x - x, p.z - z); if (e < d && seen[j * w + i]) out.push({ ...p, d: e }); } return out.sort((a, b) => a.d - b.d); } };
}
/** Rays against everything that stands there (not people, cars, glass and the wrenches themselves). */
function eyes(G, env) {
  const ray = new THREE.Raycaster(); ray.camera = G.engine.camera; env.updateMatrixWorld(true); G.ctx.root.updateMatrixWorld(true);
  const skip = new Set(); for (const c of [...G.ctx.allCars, ...(G.ctx.traffic?.cars || []), ...G.ctx.vehicles.list]) c.group?.traverse((o) => skip.add(o)); const list = [];
  for (const root of [env, G.ctx.root]) root.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || skip.has(o) || o.material?.transparent || o.name === 'crowd') return; for (let p = o; p; p = p.parent) if (!p.visible || p.name === 'golden-wrench') return; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); list.push(o); });
  return (from, dir, far) => { ray.set(from, dir); ray.far = far; let d = Infinity; for (const o of list) { const h = ray.intersectObject(o, false); for (const q of h) if (q.distance < d) d = q.distance; } return d; };
}

export async function places(t, states) {
  const V = THREE.Vector3, off = new V(0, 29, 17.3), cam = new THREE.PerspectiveCamera(47, 430 / 932, 0.5, 140);
  for (const [name, preset, props] of states) {
    const G = await bootGame(await stateOf(preset, props), { env: true }), { buildEnvironment, setPlotCleared } = await src('models/environment.js'), M = await src('models/index.js'), { GOLD_WRENCH: K } = await src('models/world/town-props.js'); G.step(0.3); const env = new THREE.Scene(); buildEnvironment(env); for (const id in G.C.PROPERTIES) setPlotCleared(id, G.S.owns(id)); const { TOWN, FISHING, PROPERTIES, SERVICES } = G.C, W = TOWN.wrench;
    const see = eyes(G, env), floor = ground(G), bad = { lies: [], walk: [], seen: [], way: [] };
    for (const w of TOWN.wrenches) {
      const o = M.createGoldenWrench().rest(w).group; o.updateMatrixWorld(true); const at = (x, y, z) => new V(x, y, z).applyMatrix4(o.matrixWorld), down = new V(0, -1, 0).transformDirection(o.matrixWorld), L = K.length / 2, T = K.thick;
      // it lies: under both halves something carries it, and nothing is inside it
      const gap = Array.from({ length: 25 }, (_, i) => (i - 12) * 0.08).map((k) => see(at(0, T, k * L), down, 0.6) - T), low = Math.min(...gap.slice(0, 13)), high = Math.min(...gap.slice(12)), bush = w.id === 'w16';
      if (low > 0.03 || high > 0.03 || (!bush && Math.min(low, high) < -0.03)) bad.lies.push(`${w.id} ${low.toFixed(3)} / ${high.toFixed(3)}`);
      // he can stand there, with a hand's breadth to spare
      const spots = floor.near(w.x, w.z, W.reach - 0.08); if (spots.length < 3) bad.walk.push(`${w.id} ${spots.length} spots`);
      // seen: from where he picks it up and from three metres before it, wherever he comes from, on an upright phone
      const stands = [...spots.slice(0, 1), ...floor.near(w.x, w.z, 3).filter((_, i, l) => i % Math.max(1, Math.floor(l.length / 7)) === 0).slice(0, 8)]; let n = 0;
      for (const p of stands) {
        const c = TOWN.camClamp, tx = Math.max(c.minX, Math.min(c.maxX, p.x)), tz = Math.max(c.minZ, Math.min(w.id === 'w09' ? 21 : c.maxZ, p.z)), eye = new V(tx, 0, tz).add(off); cam.position.copy(eye); cam.lookAt(tx, 0, tz - 1.2); cam.updateMatrixWorld(true);
        let k = 0; for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) { const q = at(0, T + 0.004, u * L), s = q.clone().project(cam), d = q.clone().sub(eye), far = d.length(); if (Math.abs(s.x) < 0.95 && s.y < 0.8 && s.y > -0.86 && see(eye, d.normalize(), far) > far - 0.02) k++; } if (k >= 3) n++;
      }
      if (n < stands.length * 0.85 || !stands.length) bad.seen.push(`${w.id} ${n}/${stands.length}`);
      // nobody's way: roads with half a car's room (so the lap too), bays, pads, the fishing place, the box and the board of the trial
      const inBox = (b, m) => w.x > b.minX - m && w.x < b.maxX + m && w.z > b.minZ - m && w.z < b.maxZ + m, say = (s) => bad.way.push(`${w.id} ${s}`);
      for (const [id, r] of Object.entries(TOWN.roads)) if (r.axis === 'x' ? Math.abs(w.z - r.z) < r.halfWidth + 0.5 : Math.abs(w.x - r.x) < r.halfWidth + 0.5 && w.z > r.from && w.z < r.to) say('road ' + id);
      for (const p of TOWN.parking) { const al = Math.abs(Math.sin(p.yaw)) > 0.5; if (Math.abs(w.x - p.x) < (al ? 1.8 : 1) + 0.3 && Math.abs(w.z - p.z) < (al ? 1 : 1.8) + 0.3) say('bay ' + p.id); }
      for (const [id, p] of Object.entries({ ...PROPERTIES, ...SERVICES })) for (const q of [p.pad, p.upgradePad, p.managerPad]) if (q && Math.hypot(w.x - q.x, w.z - q.z) < 1.9) say('pad ' + id);
      if (Math.hypot(w.x - FISHING.stand.x, w.z - FISHING.stand.z) < 2 || (w.z > FISHING.stand.from - 1 && Math.abs(w.x) < 5)) say('fishing'); for (const [a, b, c, d] of TOWN.trialStart) if (inBox({ minX: a, maxX: b, minZ: c, maxZ: d }, 0.3)) say('trial');
    }
    t.ok(`${name}: every wrench lies on something, in nothing`, !bad.lies.length, some(bad.lies, 9)); t.ok(`${name}: he can walk up to all sixteen (${floor.cells} cells)`, !bad.walk.length, some(bad.walk, 9));
    t.ok(`${name}: the camera sees them from where he comes`, !bad.seen.length, some(bad.seen, 9)); t.ok(`${name}: off roads, bays, pads, fishing and the trial`, !bad.way.length, some(bad.way, 9));
    if (process.env.LONG) console.log(name, JSON.stringify(bad));
  }
}
const lv = (n) => ({ tow: Math.min(3, n), wash: Math.min(3, n), lounge: Math.min(2, n), paint: 1, vip: 1, junkyard: 1, showroom: 1, diner: n, gas: n, quickfit: n });
export const findsPlaces = (t) => places(t, [['empty town', 'garage', {}], ['level 1', 'town', lv(1)], ['level 2', 'late', lv(2)]]);
export const findsPlaces2 = (t) => places(t, [['level 3', 'late', lv(3)], ['level 4', 'late', lv(4)], ['level 5', 'max', lv(5)]]);

/** Ten minutes of a busy town (six of them are the hour): how near does a car's real shape (whoever drives it) come to a wrench, and to him while he picks it up? */
async function hour(t, seed, preset, props) {
  for (let i = 0; i < seed; i++) Math.random(); const G = await bootGame(await stateOf(preset, props), { env: true }), W = G.C.TOWN.wrenches, reach = G.C.TOWN.wrench.reach, near = W.map(() => 99), him = W.map(() => 99), folk = W.map(() => 0); let k = 0, seen = 0;
  const floor = ground(G), stand = W.map((w) => floor.near(w.x, w.z, reach - 0.08)[0]), STOPS = W.map((_, i) => i);
  // he is where the wrench is (traffic lives round him), 18 s each, out of the way; the wrenches stay (busy: nobody takes them)
  G.ctx.wrenches.update = () => {}; let left = 0, at = -1;
  G.step(10 * 60, 1 / 20, (dt) => {
    if ((left -= dt) <= 0) { left = 18; at = (at + 1) % STOPS.length; const w = stand[at]; G.ctx.player.teleport(w.x, w.z); } G.stick.mag = 0; const c0 = W[at]; G.engine.camTarget.set(c0.x, 0, c0.z);
    if (++k % 2) return false; const caps = G.ctx.capsules; seen = Math.max(seen, caps.length);
    for (let i = 0; i < W.length; i++) for (const c of caps) {
      if (c.owner === G.ctx.player) continue; const dist = (p) => { const sx = c.bx - c.ax, sz = c.bz - c.az, u = Math.max(0, Math.min(1, ((p.x - c.ax) * sx + (p.z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); return Math.hypot(p.x - c.ax - sx * u, p.z - c.az - sz * u) - c.r; };
      if (Math.abs(c.ax - W[i].x) > 6 || Math.abs(c.az - W[i].z) > 6 || c.r < 0.5) continue; near[i] = Math.min(near[i], dist(W[i])); him[i] = Math.min(him[i], dist(stand[i]) - R);
    }
    for (let i = 0; i < W.length; i++) for (const o of G.ctx.crowd?.list || []) if (o !== G.ctx.player && o.pos && Math.hypot(o.pos.x - W[i].x, o.pos.z - W[i].z) < 0.45) folk[i] += 0.1;
    return false;
  });
  const bad = W.map((w, i) => [w.id, near[i], him[i]]).filter(([, a, b]) => a < 0.25 || b < 0.05).map(([id, a, b]) => `${id} ${a.toFixed(2)} m, him ${b.toFixed(2)} m`), f = W.map((w, i) => [w.id, folk[i]]).filter(([, s]) => s > 12).map(([id, s]) => `${id} ${s.toFixed(0)} s`);
  t.ok(`${preset}: ten minutes, no car near a wrench or him`, !bad.length, some(bad, 9)); t.ok(`${preset}: nobody stands on one`, !f.length, some(f, 9)); t.ok(`${preset}: there were cars`, seen > 5, seen);
  if (process.env.LONG) console.log(W.map((w, i) => `${w.id} ${near[i].toFixed(1)}/${him[i].toFixed(1)}/${folk[i].toFixed(0)}s`).join('  '));
}
export const findsHour1 = (t) => hour(t, 0, 'late', lv(5)), findsHour2 = (t) => hour(t, 31, 'town', {}), findsHour3 = (t) => hour(t, 77, 'max', {});
export const findsHour4 = (t) => hour(t, 5, 'late', lv(3)), findsHour5 = (t) => hour(t, 12, 'late', lv(1)), findsHour6 = (t) => hour(t, 40, 'max', {});

// ------------------------------------------------------------------ the find itself
const saved = () => JSON.parse(localStorage.getItem('wrench-bay-save-v1'));
async function reload(G, change) { const s = saved(); change?.(s); for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.stick.mag = G.stick.x = G.stick.z = 0; G.game.rebuild(); G.step(0.1); }
/** Where he stands to pick it up, and a place some metres off to come from. */
function spots(G, floor, w) { const r = G.C.TOWN.wrench.reach, stand = floor.near(w.x, w.z, r - 0.08)[0], from = floor.near(w.x, w.z, 5).filter((p) => p.d > r + 1.2)[0]; return { stand, from }; }
/** The checks' camera stands still: here it goes along with him (ctx.near asks it). */
function follow(G) { const step = G.step; G.step = (s, dt = DT, fn = null) => step(s, dt, (d) => { const p = G.ctx.player.pos; G.engine.camTarget.set(p.x, 0, p.z); return fn ? fn(d) : false; }); return G; }
const goldInHand = (G) => { let n = 0; G.ctx.player.ch.sockets.handR.traverse((o) => { if (o.name === 'golden-wrench') n++; }); return n; };

export async function findsTake(t) {
  const G = follow(await bootGame(await stateOf('town'), { env: true })), W = G.C.TOWN.wrenches, C = G.C.TOWN, pl = () => G.ctx.player, F = () => G.ctx.wrenches, floor = ground(G), walk = await createWalker(G);
  const late = [], money = [], held = [], moved = [], slow = []; let toasts = 0; G.events.on('wrench:found', (e) => { if (e.total !== 16) late.push('total ' + e.total); });
  if (G.ctx.rescue) G.ctx.rescue.paused = true;
  const vips = () => G.state.stats.vips;      // (the crew finishes a VIP meanwhile: its gem is not the wrench's)
  for (let i = 0; i < 15; i++) {
    const w = W[i], p = spots(G, floor, w), g0 = G.state.gems, x0 = G.state.town.fameXp, l0 = G.S.fameLevel(), v0 = vips(), n0 = G.log.toasts.length; pl().teleport(p.from.x, p.from.z); G.step(0.3);
    let steps = 0, hand = 0, far = 0, at = null, t1 = 0; G.step(20, DT, () => { if (!F().busy) walk.to(p.stand.x, p.stand.z, 0.08); else walk.halt(); return F().busy; });
    if (!F().busy) { late.push(`${w.id} not found from ${p.from.x.toFixed(1)},${p.from.z.toFixed(1)}`); continue; }
    if (!G.state.town.wrenches.includes(w.id) || !saved().town.wrenches.includes(w.id)) late.push(w.id + ' not saved at once');
    at = { x: pl().pos.x, z: pl().pos.z }; const a0 = at; G.step(6, DT, (dt) => { t1 += dt; steps++; hand += goldInHand(G); far += Math.hypot(pl().pos.x - at.x, pl().pos.z - at.z); at = { x: pl().pos.x, z: pl().pos.z }; return !F().busy; });
    const lv = (G.S.fameLevel() - l0) * G.C.FAME.gemsPerLevel + (vips() - v0) * G.C.ECONOMY.vipGems; if (G.state.gems - g0 !== C.wrenchGems + lv || !(G.state.town.fameXp > x0)) money.push(`${w.id} gems ${G.state.gems - g0}`);
    if (hand < 20) held.push(`${w.id} ${hand} frames in the hand`); if (goldInHand(G)) held.push(w.id + ' stays in the hand'); const net = Math.hypot(at.x - a0.x, at.z - a0.z); if (far > 0.45 || far - net > 0.05) moved.push(`${w.id} ${far.toFixed(2)} m, ${(far - net).toFixed(2)} m of it back`); if (t1 > 2.6) slow.push(`${w.id} ${t1.toFixed(1)} s`);
    if (G.log.toasts.slice(n0).some((q) => String(q).includes(`Golden wrench ${i + 1}/16`))) toasts++;
    if (F().left.some((o) => o.id === w.id)) late.push(w.id + ' still lies there');
  }
  t.ok('he walks up to fifteen with the stick and has them, saved at once', !late.length, some(late, 5)); t.ok('gems and fame for each', !money.length, some(money)); t.ok('each one is in his hand, and gone from it after', !held.length, some(held));
  t.ok('he comes to a stand, never back', !moved.length, some(moved)); t.ok('the moment is short (under 2.6 s)', !slow.length, some(slow)); t.ok('"Golden wrench 1/16" and so on', toasts === 15, toasts); t.ok('no cap yet', !G.state.goldCap && pl().ch.look.hat === 'cap');
  // the cat knows where the last one is
  const last = F().left; t.ok('one is left', last.length === 1, last.length);
  // the sixteenth
  const w = last[0], p = spots(G, floor, w), g0 = G.state.gems, l0 = G.S.fameLevel(); pl().teleport(p.from.x, p.from.z); G.step(20, DT, () => { walk.to(p.stand.x, p.stand.z, 0.08); return F().busy; }); walk.halt(); let t1 = 0; G.step(9, DT, (dt) => { t1 += dt; return !F().busy; });
  t.ok('the sixteenth: a golden cap', G.state.goldCap && saved().goldCap && pl().ch.look.hat === 'goldcap', pl().ch.look.hat); t.ok('... and the gems of the set', G.state.gems - g0 - (G.S.fameLevel() - l0) * G.C.FAME.gemsPerLevel === C.wrenchGems + C.wrenchSetGems, G.state.gems - g0);
  t.ok('a bigger moment, but not a long one', t1 > 3 && t1 < 6, t1.toFixed(1)); t.ok('it is said', G.log.toasts.some((q) => /All 16 golden wrenches! A golden cap/.test(q))); t.ok('nothing is left', !F().left.length && !F().find('w01'));
}

export async function findsRules(t) {
  const G = follow(await bootGame(await stateOf('town'), { env: true })), W = G.C.TOWN.wrenches, pl = () => G.ctx.player, F = () => G.ctx.wrenches, floor = ground(G), go = (id) => { const p = spots(G, floor, W.find((o) => o.id === id)).stand; pl().teleport(p.x, p.z); };
  const until = (s, fn) => { let hit = false; G.step(s, DT, () => (hit = !!fn())); return hit; }; if (G.ctx.rescue) G.ctx.rescue.paused = true;
  // a push of the stick ends it at once
  go('w01'); until(1, () => F().act?.step === 'show'); G.stick.x = Math.sign(pl().pos.x - W[0].x) || 1; G.stick.mag = 1; let s = 0; until(2, () => { s += DT; return !F().busy; }); const x = pl().pos.x; G.step(0.5, DT); t.ok('a push of the stick ends the moment at once', s < 0.3 && Math.abs(pl().pos.x - x) > 0.5, `${s.toFixed(2)} s, ${(pl().pos.x - x).toFixed(1)} m`); G.stick.mag = G.stick.x = 0;
  t.ok('... and nothing stays in the hand', !goldInHand(G) && G.state.town.wrenches.length === 1);
  // running past with the stick held: he is never held longer than the reach for it
  { const w = W.find((o) => o.id === 'w10'); pl().teleport(-60.6, 7.0); G.stick.z = 1; G.stick.mag = 1; let stop = 0; until(4, () => { if (pl().speed < 0.5 && G.state.town.wrenches.length > 1) stop += DT; return pl().pos.z > 10.6; }); G.stick.mag = G.stick.z = 0; t.ok('who runs by takes it and runs on', G.state.town.wrenches.includes(w.id) && stop < 0.8, `${stop.toFixed(2)} s`); G.step(3); }
  // both arms full: it goes along all the same, the load stays
  const { makePart } = await src('game/stack.js'); pl().stack.add(makePart('tire'), pl().pos.clone()); G.step(0.6); go('w04'); G.step(0.2); t.ok('with full hands it goes into the pocket', G.state.town.wrenches.includes('w04') && !F().busy && pl().stack.count === 1); G.step(1); t.ok('... and is gone', !G.ctx.root.getObjectByName('golden-wrench') || F().left.length); pl().stack.takeTop?.()?.removeFromParent?.(); G.step(0.3);
  // somebody at the wheel does not pick up anything
  G.game.drive?.('tow'); until(8, () => pl().mode === 'vehicle'); const v = pl().vehicle; if (v) { v.pos.x = 20.5; v.pos.z = 5.2; G.step(0.4); } t.ok('nobody picks one up from a driving seat', !!v && !G.state.town.wrenches.includes('w06')); pl().exitVehicle(); until(5, () => pl().mode === 'foot');
  // soft notes when one is near, once for each time he comes
  const n0 = G.log.sfx['wrench-near'] || 0; { const w = W.find((o) => o.id === 'w02'), p = floor.near(w.x, w.z, 4.6).filter((q) => q.d > 3.6)[0]; pl().teleport(p.x, p.z); G.step(5); } t.ok('two soft notes when one is near, once', (G.log.sfx['wrench-near'] || 0) - n0 === 1, (G.log.sfx['wrench-near'] || 0) - n0);
  // the cat looks towards the nearest one that is left
  { const C = G.ctx.cat; G.state.cat.stage = 4; G.state.cat.fed = 400; await reload(G, (q) => { Object.assign(q.cat, { stage: 4, fed: 400, met: 1, coat: 'ginger' }); }); pl().teleport(0, 2.4); G.step(1); G.ctx.cat.want('tell'); until(15, () => G.ctx.cat.acts_.act?.wrench); const w = G.ctx.cat.acts_.act?.wrench, c = G.ctx.cat.cat.group.position, best = F().left.slice().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; t.ok('the cat means the nearest one that still lies there', !!w && w.id === best.id, `${w?.id} ${best.id}`); void C; }
}

export async function findsReload(t) {
  const G = follow(await bootGame(await stateOf('town'), { env: true })), W = G.C.TOWN.wrenches, pl = () => G.ctx.player, F = () => G.ctx.wrenches, floor = ground(G), bad = []; if (G.ctx.rescue) G.ctx.rescue.paused = true;
  const go = (id) => { const p = spots(G, floor, W.find((o) => o.id === id)).stand; pl().teleport(p.x, p.z); }, at = (step, more) => { let hit = false; G.step(8, DT, () => { const a = F().act; return (hit = a?.step === step && a.t > more); }); return hit; };
  // a save in every step; all but the last one
  const steps = [['reach', 0.02], ['reach', 0.25], ['show', 0.05], ['show', 0.7], ['show', 1.4]]; let k = 0;
  for (const [step, more] of steps) for (let r = 0; r < 3; r++) {
    const w = W[k++]; if (r) { const p = floor.near(w.x, w.z, 9).filter((q) => q.d > 6)[0]; pl().teleport(p.x, p.z); G.step(0.3); } go(w.id); const hit = at(step, more), ids = saved().town.wrenches; await reload(G);
    if (!hit || ids.length !== k || G.state.town.wrenches.length !== k || F().left.some((o) => o.id === w.id) || F().busy || goldInHand(G)) bad.push(`${w.id} ${step} ${more}: ${hit} ${ids.length} of ${k}`);
  }
  t.ok('a save in every step: found stays found, once', !bad.length, some(bad, 5)); t.ok('fifteen', k === 15 && G.state.town.wrenches.length === 15 && !G.state.goldCap, k);
  const last = W[15].id, before = JSON.stringify(saved());
  for (const [step, more] of [['reach', 0.1], ['show', 1], ['cap', 0.4], ['cap', 1.2]]) {
    await reload(G, (s) => { const o = JSON.parse(before); for (const q in s) delete s[q]; Object.assign(s, o); }); go(last); const hit = at(step, more); await reload(G);
    t.ok(`the sixteenth, saved in "${step}": the cap is there`, hit && G.state.town.wrenches.length === 16 && G.state.goldCap && pl().ch.look.hat === 'goldcap' && !F().busy);
  }
  // the fisher's little fish and the golden cap go together
  await reload(G, (s) => { s.fish.cap = true; }); G.step(1); const top = pl().ch.bones.headTop; t.ok('golden cap and the little fish go together', pl().ch.look.hat === 'goldcap' && top.children.length > 0, top.children.length);
  // the paint suit takes the cap off and gives the golden one back
  { const M = await src('models/index.js'); pl().ch.setSuit(true, M.paintSuitLook?.() || {}); G.step(2); pl().ch.setSuit(false); G.step(2); t.ok('after the paint suit it is the golden cap again', pl().ch.look.hat === 'goldcap'); }
  // the next town: sixteen new ones, the cap stays; the second set brings its gems and no second cap
  G.S.nextShop(); G.step(0.3); t.ok('the next town hides sixteen again, the cap comes along', G.state.goldCap && !G.state.town.wrenches.length && F().left.length === 16 && pl().ch.look.hat === 'goldcap');
  // old saves
  await reload(G, (s) => { delete s.goldCap; Object.assign(s.town, { open: true, districts: ['harbor', 'main'], wrenches: ['w03', 'w07', 'w12'] }); }); t.ok('an old save with three of them keeps them', G.state.town.wrenches.length === 3 && F().left.length === 13 && !G.state.goldCap && pl().ch.look.hat === 'cap');
  await reload(G, (s) => { delete s.goldCap; s.town.wrenches = W.map((w) => w.id); }); t.ok('an old save with all of them has the cap', G.state.goldCap === true && pl().ch.look.hat === 'goldcap' && !F().left.length);
  await reload(G, (s) => { s.goldCap = false; Object.assign(s.town, { open: false, districts: [], wrenches: [] }); }); const w = W[0]; pl().teleport(w.x, w.z + 1.1); G.step(2); t.ok('nothing to find before the town is open', !G.state.town.wrenches.length);
}
