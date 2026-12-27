// Town life (TOWN.md 4.10): ordinary traffic, buses, people, gulls, ferry. The town runs at its busiest; what is watched: nobody inside anybody, nothing stuck,
// nobody who appears or vanishes in the picture, nobody who stops on a crossing, and that none of it costs the player anything.
import { bootGame, presetSave, src } from '../lib/world.mjs';

const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 4).join(' | ')}`;
export function deep(a, b) {
  let m = 1e9; for (let i = 0; i <= 6; i++) { const x = a.ax + ((a.bx - a.ax) * i) / 6, z = a.az + ((a.bz - a.az) * i) / 6, sx = b.bx - b.ax, sz = b.bz - b.az, t = Math.max(0, Math.min(1, ((x - b.ax) * sx + (z - b.az) * sz) / (sx * sx + sz * sz || 1e-6))); m = Math.min(m, Math.hypot(x - b.ax - sx * t, z - b.az - sz * t)); }
  return Math.max(0, a.r + b.r - m);
}
export async function boot(preset = 'late', edit = null) {
  const s = await presetSave(preset); if (preset === 'late') Object.assign(s.town.props, { gas: 5, quickfit: 5, diner: 5 }); edit?.(s);
  const G = await bootGame(s, { env: true }); G.hits = (await src('game/collision.js')).circleHitsBoxes; G.zebras = G.C.DRIVE.zebras; await 0; return G;
}
// Who is at the head of the queue a car stands in? The boss on foot in the road: the wait is theirs (40 s). Somebody at a corner who needs a gap in the street behind it: 25 s in full traffic. Anybody else: 20 s.
const queue = (c, is) => { for (let i = 0, o = c; o && i < 7; i++, o = o.by) if (is(o)) return true; return false; }, forMe = (c) => queue(c, (o) => o.onFoot === true), atCorner = (c) => queue(c, (o) => o.wait > 3), atPump = (c) => !c.street && queue(c.by, (o) => o.stopped && !o.street);      // (atPump: behind a car that is being filled at Pump & Go, 26 s with one attendant for two)
/** Watches every car on the streets while the town runs. act(dt) moves the player. */
export function watchStreets(G) {
  const bad = { box: [], car: [], pop: [], gone: [], me: [], stuck: [], zebra: [] }, was = new Map(), r = { came: 0, kinds: {}, seen: 0, most: 0, laps: 0 }; let n = 0;
  const cam = G.engine.camTarget, near = (p, m) => G.ctx.near(p, m);
  return {
    bad, r,
    look(dt) {
      const T = G.ctx.traffic, list = T.cars; n++;
      for (const c of list) {
        let q = was.get(c); if (!q) { was.set(c, q = { t: G.time, x: c.pos.x, z: c.pos.z, still: 0, zt: 0, in: false }); r.came++; r.kinds[c.kind || 'visitor'] = (r.kinds[c.kind || 'visitor'] || 0) + 1; if (G.time < 0.5 || G.time - (G.jump ?? -9) < 0.5) c.moved = true; else if (near(c.pos, 0) && !c.o.there) bad.pop.push(`${c.kind} at ${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); }
        const seen = near(c.pos, -0.5); if (seen && !q.in) { q.in = true; r.seen++; } q.seen = seen;
        const k = c.capsule; if (n % 3) continue;
        if (!c.stopped && c.stay < 0 && Math.hypot(q.x - c.pos.x, q.z - c.pos.z) < 0.3) { q.still += dt * 3; if (forMe(c)) q.mine = true; if (atPump(c)) q.pump = true; if (q.pump) r.pump = Math.max(r.pump || 0, q.still); if (q.still > (q.mine ? 40 : q.pump ? 45 : atCorner(c) ? 25 : 20) && (c.street || near(c.pos, 14))) {      // (a place where nobody is sleeps, with its visitors)
          bad.stuck.push(`${c.kind || 'visitor'} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} behind ${c.by?.kind || c.by?.id || c.by?.constructor?.name} ${c.yields ? 'yields' : ''}`); q.still = -60; } } else { q.still = Math.min(q.still, 0); q.mine = q.pump = false; q.x = c.pos.x; q.z = c.pos.z; }
        /* (on the ferry's deck: ferry.mjs) */ if (!(c.ferry && c.pos.x < 53)) for (const [x, z] of [[k.ax, k.az], [k.bx, k.bz], [c.pos.x, c.pos.z]]) if (G.hits(x, z, k.r - 0.06, G.ctx.obstacles)) bad.box.push(`${c.kind} ${x.toFixed(1)},${z.toFixed(1)}`);
        if (Math.abs(c.pos.x) < 64) for (const o of G.ctx.capsules) if (o.owner !== c && (!o.owner?.capsule || o.owner.kind === undefined || o.owner.id > c.id)) { const d = deep(k, o); if (d > (o.owner?.fac ? 0.5 : o.owner?.driver !== undefined ? 0.2 : 0.14)) bad.car.push(`${d.toFixed(2)} ${c.kind || 'visitor'} ${c.speed.toFixed(1)} m/s + ${o.owner?.kind || o.owner?.mode || o.owner?.constructor?.name + ' ' + Object.keys(o.owner || {}).slice(0, 6)} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} / ${((o.ax + o.bx) / 2).toFixed(1)},${((o.az + o.bz) / 2).toFixed(1)}${c.kind ? '' : ` leg ${c.leg} ${c.stopped}, ${o.owner?.leg} ${o.owner?.stopped}`} t ${G.time.toFixed(0)}`); }
        const p = G.ctx.player; if (p.onFoot && c.speed > 0.6 && deep(k, { ax: p.pos.x, az: p.pos.z, bx: p.pos.x, bz: p.pos.z, r: 0.2 }) > 0) bad.me.push(`${c.kind} ${c.speed.toFixed(1)} m/s at ${p.pos.x.toFixed(0)},${p.pos.z.toFixed(0)}`);
        // standing on a crossing
        if (c.speed < 0.1 && !c.stopped && G.zebras.some((b) => k.ax > b.minX - 0.3 && k.ax < b.maxX + 0.3 && k.az > b.minZ && k.az < b.maxZ || k.bx > b.minX - 0.3 && k.bx < b.maxX + 0.3 && k.bz > b.minZ && k.bz < b.maxZ || c.pos.x > b.minX && c.pos.x < b.maxX && c.pos.z > b.minZ && c.pos.z < b.maxZ)) { q.zt += dt * 3; if (q.zt > 3 && !q.zs) { q.zs = 1; bad.zebra.push(`${c.kind || 'visitor'} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} behind ${c.by?.kind || c.by?.mode || c.by?.constructor?.name}`); } }
      }
      r.most = Math.max(r.most, list.length);
      for (const [c, q] of was) if (c.gone) { if (near(c.pos, 0) && !c.moved && !c.landed && /* landed: it stands on the ferry now */ !(Math.abs(c.pos.x) > 64) && !G.ctx.allCars.some((o) => Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 0.6)) bad.gone.push(`${c.kind} at ${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); was.delete(c); }
      // TRACE=from,to,x,z: once a second what everybody near a place is doing
      if (process.env.TRACE) { const [a, b, x, z] = process.env.TRACE.split(',').map(Number); if (G.time > a && G.time < b && Math.floor(G.time) !== Math.floor(G.time - dt)) console.log(G.time.toFixed(0), [...list, ...G.ctx.allCars].filter((c) => Math.hypot(c.pos.x - x, c.pos.z - z) < 11).map((c) => `${c.id}${c.kind || c.mode || 'visitor'} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} v${c.speed.toFixed(1)} b${c.blockT.toFixed(1)}${c.ghostT > 0 ? ' GHOST' : ''}${c.bodyT > 0 ? ` body ${c.bodyT.toFixed(1)}` : ''}${c.giveT > 0 ? ` gives ${c.giveT.toFixed(1)}` : ''}${c.gaveT > 0 ? ' made room' : ''}${c.backT > 0 ? ' back' : ''}${c.pedBy && c.waits ? ' waits' : ''}${c.yields ? ' yields' : ''}${c.by ? ' by ' + (c.by.id ?? '') + (c.by.mode || c.by.kind || c.by.constructor.name) : ''}`).join(' | ')); for (const v of G.ctx.vehicles.list) if (process.env.TRACE && Math.floor(G.time) !== Math.floor(G.time - dt) && G.time > +process.env.TRACE.split(',')[0] && G.time < +process.env.TRACE.split(',')[1] && v.mode === 'auto' && Math.hypot(v.pos.x - x, v.pos.z - z) < 14) { const r = v.driver, w = r?.td?.blocker || G.ctx.dispatcher?.td?.blocker; console.log(`   truck ${v.pos.x.toFixed(1)},${v.pos.z.toFixed(1)} yaw ${v.yaw.toFixed(2)} v ${v.speed.toFixed(1)}, held by ${w ? `${w.id ?? ''}${w.kind || w.mode || w.constructor?.name} ${w.pos?.x.toFixed(1)},${w.pos?.z.toFixed(1)}` : '-'} ${r?.state ?? r?.constructor?.name ?? ''}`); } }
      // WHY=1: what everybody near the first few bad moments was doing
      if (process.env.WHY) for (const k in bad) if (bad[k].length > (r['why' + k] || 0) && (r['n' + k] = (r['n' + k] || 0) + 1) < 4) { r['why' + k] = bad[k].length + 40; const m = bad[k][bad[k].length - 1].match(/at (-?[\d.]+),(-?[\d.]+)/), x = +m?.[1] || 0, z = +m?.[2] || 0; console.log(`${k} t ${G.time.toFixed(1)} ${bad[k][bad[k].length - 1]}`); for (const c of list) if (Math.hypot(c.pos.x - x, c.pos.z - z) < 22) console.log(`   ${c.id} ${c.kind || 'visitor'} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(2)} v ${c.speed.toFixed(1)} leg ${c.leg}/${c.legs.length} ${c.stopped ? 'stopped ' : ''}wait ${c.wait.toFixed(1)} block ${c.blockT.toFixed(1)} tw ${c.truckWait} by ${c.by?.kind || c.by?.mode || c.by?.id || c.by?.constructor?.name} yields ${c.yields} joins ${c.rail.joins.map((j) => (j.s - c.s).toFixed(1))} lane ${c.laneT > 0} back ${c.backT > 0} by still ${c.byStill.toFixed(1)}`); for (const c of G.ctx.allCars) if (Math.hypot(c.pos.x - x, c.pos.z - z) < 16) console.log(`   customer ${c.fac.id} ${c.mode} ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} v ${c.speed.toFixed(1)} block ${c.blockT.toFixed(1)} tw ${c.truckWait} body ${c.bodyT.toFixed(1)} by ${c.pedBy?.id}/${c.blockedBy?.id} ghost ${c.ghostT.toFixed(1)} id ${c.id}`); for (const o of G.ctx.vehicles.list) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 16) console.log(`   vehicle ${o.id} ${o.mode} ${o.driver?.constructor?.name || o.driver} ${o.pos.x.toFixed(1)},${o.pos.z.toFixed(1)} v ${(o.speed || 0).toFixed(1)}`); const V = G.ctx.player.vehicle || G.ctx.player; console.log(`   player ${V.id || ''} ${V.pos.x.toFixed(1)},${V.pos.z.toFixed(1)} v ${(V.speed || 0).toFixed(1)}`); }
      void cam;
    },
    judge(t, name, { stuck = true, zebra = true } = {}) {
      t.ok(`${name}: cars come and go, none appears or vanishes in the picture`, r.came > 0 && !bad.pop.length && !bad.gone.length, `${r.came} came, ${r.seen} seen, at most ${r.most} at once, ${JSON.stringify(r.kinds)}; ${some([...bad.pop, ...bad.gone])}`);
      t.ok(`${name}: never into another car or something solid`, !bad.car.length && !bad.box.length, some([...bad.car, ...bad.box]));
      t.ok(`${name}: nobody is run over`, !bad.me.length, some(bad.me)); if (stuck) t.ok(`${name}: nothing stuck longer than 20 s (a corner 25, behind the boss 40, in the line at a pump 45)`, !bad.stuck.length, `${some(bad.stuck)}; at a pump ${(r.pump || 0).toFixed(0)} s at most`); if (zebra) t.ok(`${name}: nobody stops on a crossing`, !bad.zebra.length, some(bad.zebra));
    },
  };
}
/** Six corners of the town in turn, everything open. */
const CORNERS = [[0, 2.4], [0, -19.6], [-46, 0], [46, 6], [30, 11.2], [-30, 11.2], [44, -19.6], [-44, -19.6]];
async function round(t, name, seconds, from) {
  const G = await boot(), w = watchStreets(G); let i = from, left = 0;
  G.step(seconds, 1 / 30, (dt) => { if ((left -= dt) <= 0) { const [x, z] = CORNERS[i++ % CORNERS.length]; for (const c of G.ctx.traffic.cars) c.moved = true; G.ctx.player.teleport(x, z); G.engine.camTarget.set?.(x, 0, z); left = seconds / 4 + 0.01; for (const c of G.ctx.streets.list.slice()) c.leave(); } G.stick.mag = 0; w.look(dt); return false; });
  w.judge(t, name); return { G, w };
}
export const streets1 = (t) => round(t, 'the busiest town, four places', 600, 0);
export const streets2 = (t) => round(t, 'the busiest town, four other places', 600, 4);

/** Visitors of Quick-Fit and Pump & Go join a busy street: five minutes each, nobody waits at the kerb for ever. */
export async function streetsKerb(t) {
  for (const [id, x, z, least] of [['quickfit', 52.6, 7.4, 3], ['gas', -52.6, 6.6, 8]]) {
    const G = await boot('late', (s) => { s.town.props.quickfit = 1; s.town.props.gas = 1; }), w = watchStreets(G); G.C.TRAFFIC.spawnEvery = 2.4; G.ctx.player.teleport(x, z); G.engine.camTarget.set(x, 0, z); G.stick.mag = 0;
    G.step(300, 1 / 30, (dt) => { w.look(dt); return false; }); const calls = G.ctx.rescue.calls.map((c) => c.spot.id).join(); w.judge(t, id, { zebra: false }); t.ok(`${id}: cars come and go in thick traffic`, G.ctx[id].counts.cars >= least || /h4|h6|h7/.test(calls), `${G.ctx[id].counts.cars} cars, calls ${calls}`);
  }
}
/** The garage's customers with an empty and a full street: as many cars a minute. Mechanics and valet do the work, the boss stands by. */
export async function rate(max, seconds) {
  const G = await boot('late', (s) => { s.town.props = { ...s.town.props, gas: 0, quickfit: 0 }; delete s.town.props.gas; delete s.town.props.quickfit; }); G.C.TRAFFIC.max = max; let n = 0; G.events.on('car:repaired', () => n++); G.ctx.player.teleport(9, 9.8); G.engine.camTarget.set(9, 0, 9.8);
  const arrive = new Map(), took = []; G.stick.mag = 0; G.step(40, 1 / 30); n = 0; G.step(seconds, 1 / 30, () => { for (const c of G.ctx.facilities.garage.cars.list) { if (c.mode === 'arriving' && !arrive.has(c)) arrive.set(c, G.time); else if (c.mode !== 'arriving' && arrive.get(c) > 0) { took.push(G.time - arrive.get(c)); arrive.set(c, -1); } } return false; });
  return { n: (n / seconds) * 60, way: took.reduce((a, b) => a + b, 0) / Math.max(1, took.length), cars: took.length };
}
export async function streetsGarage(t) {
  const off = await rate(0, 900), on = await rate(9, 900);
  t.ok('customers are not kept from the garage: cars a minute with and without traffic', Math.abs(on.n / off.n - 1) < 0.06, `${off.n.toFixed(2)} without, ${on.n.toFixed(2)} with (${((on.n / off.n - 1) * 100).toFixed(1)} %)`);
  t.ok('... and their way from the tunnel to the lane takes as long', on.way < off.way + 0.6, `${off.way.toFixed(2)} s without, ${on.way.toFixed(2)} s with, ${off.cars} and ${on.cars} cars`);
}
/** Somebody who stands in the road, parks the truck across it, drives against the arrows. */
export async function streetsPlayer(t) {
  let G = await boot(), w = watchStreets(G), i = 0, left = 0; const at = [[4, 12.8], [-24, 14.4], [22, -21.2], [-47.2, 2], [0, 13.6]]; const pl = () => G.ctx.player, cam = () => { const p = (pl().vehicle || pl()).pos; G.engine.camTarget.set(p.x, 0, p.z); };
  G.step(200, 1 / 30, (dt) => { if ((left -= dt) <= 0) { left = 40.1; for (const c of G.ctx.traffic.cars) c.moved = true; const [x, z] = at[i++ % at.length]; pl().teleport(x, z); } cam(); G.stick.mag = 0; w.look(dt); return false; });
  w.judge(t, 'the boss stands in the road', { zebra: false });
  // up and down across the street
  G = await boot(); w = watchStreets(G); pl().teleport(8, 11); let to = 1; G.step(90, 1 / 30, (dt) => { const p = pl().pos; if (p.z > 15.6) to = -1; if (p.z < 10.8) to = 1; G.stick.x = 0; G.stick.z = to; G.stick.mag = 0.8; cam(); w.look(dt); return false; }); w.judge(t, 'the boss runs to and fro across the street', { zebra: false });
}
async function wheel(t, name, list, seconds, drive) {
  const G = await boot('late', (s) => { s.town.props.tow = 2; s.town.managers = []; }), w = watchStreets(G), pl = G.ctx.player, v = G.ctx.vehicles.get('tow'); if (G.ctx.rescue) G.ctx.rescue.paused = true;
  const d = v.doorSpot(new pl.pos.constructor()); pl.teleport(d.x, d.z); G.step(6, 1 / 30, () => pl.vehicle === v); if (pl.vehicle !== v) { t.ok(`${name}: at the wheel`, false, `${v.mode} ${pl.mode}`); return; }
  const k = { left: 0, i: 0 }; G.step(seconds, 1 / 30, (dt) => { if ((k.left -= dt) <= 0 && k.i < list.length) { const [x, z, yaw, n] = list[k.i++]; k.left = n; for (const c of G.ctx.traffic.cars.slice()) { c.moved = true; if (Math.hypot(c.pos.x - x, c.pos.z - z) < 20) c.leave(); } G.jump = G.time; v.pos.set(x, 0, z); v.yaw = yaw; v.speed = v.vx = v.vz = 0; pl.drive.vYaw = yaw; pl.drive.dSpeed = 0; } drive(G, v, k); G.engine.camTarget.set(v.pos.x, 0, v.pos.z); w.look(dt); return false; });
  w.judge(t, name, { zebra: false }); return { G, w, v };
}
const E1 = Math.PI / 2;
export async function streetsParks(t) {
  const still = (G) => { G.stick.mag = 0; };
  await wheel(t, 'the truck stands in the outer lane, in the inner one, on Main Street', [[-25, 14.58, E1, 50], [8, 12.62, E1, 50], [10, -21.02, -E1, 50]], 150, still);
}
export async function streetsAgainst(t) {
  const r = await wheel(t, 'the truck drives against the arrows', [[45, 12.62, -E1, 45], [-45, -22.98, E1, 45], [-47.02, 8, Math.PI, 2.2], [47.02, -10, 0, 2.2]], 95, (G, v, k) => { const s = [[-1, 0], [1, 0], [0, -1], [0, 1]][k.i - 1] || [0, 0]; G.stick.x = s[0]; G.stick.z = s[1]; G.stick.mag = 0.8; const c = G.ctx.traffic.cars.find((q) => Math.hypot(q.pos.x - v.pos.x, q.pos.z - v.pos.z) < 8 && (q.pos.x - v.pos.x) * s[0] + (q.pos.z - v.pos.z) * s[1] > 0 && Math.abs(s[0] ? q.pos.z - v.pos.z : q.pos.x - v.pos.x) < 1.5); if (c) { const mid = s[0] ? (v.pos.z < 0 ? -22 : 13.6) : -48, q = s[0] ? c.pos.z : c.pos.x, me = s[0] ? v.pos.z : v.pos.x, way = q > mid ? mid - 0.95 - me : mid + 0.95 - me; if (s[0]) G.stick.z = Math.max(-1, Math.min(1, way)); else G.stick.x = Math.max(-1, Math.min(1, way)); } });
  void r;
}
/** People on the pavement for ten minutes in four places: nobody through anybody, nobody stuck, none appears in the picture, nobody run over. */
async function folk(t, name, seconds, from) {
  const { watchPeople } = await import('../lib/people.mjs'), G = await boot('late', (s) => { s.town.props.diner = 0; s.town.props.gas = 0; s.town.props.quickfit = 0; delete s.town.props.diner; delete s.town.props.gas; delete s.town.props.quickfit; }), w = watchStreets(G), p = watchPeople(G, { patience: 18, only: (o) => G.ctx.near(o.pos, 0.5) }), bad = { pop: [], hit: [] }, was = new Map(), done = { cross: 0, sit: 0, stay: 0, bus: 0 }; let i = from, left = 0, most = 0, mid = 0, n = 0;
  G.step(seconds, 1 / 30, (dt) => {
    if ((left -= dt) <= 0) { const [x, z] = CORNERS[i++ % CORNERS.length]; for (const c of G.ctx.traffic.cars) c.moved = true; G.ctx.player.teleport(x, z); G.engine.camTarget.set(x, 0, z); left = seconds / 4 + 0.01; for (const c of G.ctx.streets.list.slice()) c.leave(); G.jump = G.time; }
    G.stick.mag = 0; w.look(dt); p.look(dt); const L = G.ctx.walkers.list, see = L.filter((s) => G.ctx.near(s.pos, 0)).length; most = Math.max(most, see); mid += see; n++;
    for (const s of L) { const q = was.get(s); if (q) q.busy = s.busy; if (!q || q.gone) { if (G.time - (G.jump || 0) > 0.5 && G.time > 0.5 && G.ctx.near(s.pos, 0) && !s.busy) bad.pop.push(`${s.pos.x.toFixed(0)},${s.pos.z.toFixed(0)}`); was.set(s, { state: s.state }); continue; } if (q.state !== s.state) { q.state = s.state; if (s.state === 'cross') done.cross++; if (s.state === 'stay') done[s.spot?.sit ? 'sit' : s.spot?.bus ? 'bus' : 'stay']++; }
      for (const c of [...G.ctx.traffic.cars, ...G.ctx.allCars]) if (c.capsule && Math.abs(c.speed || 0) > 0.8 && G.ctx.near(s.pos, 0) && deep(c.capsule, { ax: s.pos.x, az: s.pos.z, bx: s.pos.x, bz: s.pos.z, r: 0.14 }) > 0.05) bad.hit.push(`${s.state} by ${c.kind || c.mode} ${c.speed.toFixed(1)} m/s at ${s.pos.x.toFixed(1)},${s.pos.z.toFixed(1)}`); }
    for (const [s, q] of was) if (!L.includes(s) && !q.gone) { q.gone = true; if (G.time - (G.jump || 0) > 0.5 && G.ctx.near(s.pos, 0) && !q.busy) bad.pop.push(`gone ${s.pos.x.toFixed(0)},${s.pos.z.toFixed(0)}`); }
    return false;
  });
  t.ok(`${name}: they stroll, cross, sit and look`, done.cross > 3 && done.sit > 0 && done.stay > 5, `${JSON.stringify(done)}, ${(mid / n).toFixed(1)} in the picture on average, at most ${most}`);
  t.ok(`${name}: none appears or vanishes in the picture, nobody is run over`, !bad.pop.length && !bad.hit.length, some([...bad.pop, ...bad.hit])); p.judge(t, name); w.judge(t, name + ', cars');
}
export const folk1 = (t) => folk(t, 'pavements, four places', 480, 0);
export const folk2 = (t) => folk(t, 'pavements, four other places', 480, 4);
/** Bus, ice-cream van, rubbish truck, taxi: each comes several times, does what it came for and goes; none gets in the player's or a customer's way. */
export async function stops(t) {
  const { watchPeople } = await import('../lib/people.mjs');
  for (const [kind, x, z, want, secs] of [['bus', -6, 9.8, 'two get out', 170], ['icecream', 21, 4.4, 'people buy', 230], ['garbage', -8, -19.4, 'stands at the skip', 100], ['taxi', 9, 9.6, 'a friend comes', 200]]) {
    const G = await boot('late'), w = watchStreets(G), p = watchPeople(G, { patience: 25, only: (o) => G.ctx.near(o.pos, 0.5) }), S = G.ctx.stops, r = { sent: 0, stood: 0, out: 0, rode: 0, cones: 0, friend: 0, walk: 0, gone: 0 }; let was = null, wait = 6; const seen = new Set(), eat = new Set();
    G.ctx.player.teleport(x, z); G.engine.camTarget.set(x, 0, z); const play = (dt) => {
      G.stick.mag = 0; const c = G.ctx.traffic.cars.find((q) => q.kind === kind && q.keep); if (!c && (wait -= dt) <= 0) { wait = 4; if (S.send(kind)) r.sent++; } if (c && c.stopped && was !== c) { was = c; r.stood++; } if (was && was.gone) { was = null; r.gone++; }
      for (const q of G.ctx.walkers.list) { if (q.step0 > 0 && !seen.has(q)) { seen.add(q); r.out++; } if (!(q.step0 > 0)) seen.delete(q); if (q.cone && !eat.has(q)) { eat.add(q); r.cones++; } if (!q.cone) eat.delete(q); } if (S.state().friend === 'there') r.friend += dt; w.look(dt); p.look(dt); return false;
    }; const did = () => ({ bus: r.out >= 2, icecream: r.cones >= 2, garbage: r.stood >= 2, taxi: r.friend > 8 })[kind]; G.step(secs, 1 / 30, play); if (!did()) G.step(secs, 1 / 30, play);      // (which stop it takes, who is behind it and whom it brings is luck: a second round)
    t.ok(`${kind}: it comes, stops, ${want}, it goes`, r.stood >= 1 && r.gone >= 1 && did(), JSON.stringify({ ...r, state: S.state() })); w.judge(t, kind); p.judge(t, kind);
  }
}
