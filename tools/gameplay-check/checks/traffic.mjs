// Other people's cars on the streets (game/traffic.js): they come from where nobody looks, turn in, stop at the post, leave, and never touch anything.
import { bootGame, presetSave, src } from '../lib/world.mjs';

/** Overlap in metres of two capsules (their middle lines), 0 = apart. */
function deep(a, b) {
  let m = 1e9; for (let i = 0; i <= 6; i++) { const x = a.ax + ((a.bx - a.ax) * i) / 6, z = a.az + ((a.bz - a.az) * i) / 6, sx = b.bx - b.ax, sz = b.bz - b.az, t = Math.max(0, Math.min(1, ((x - b.ax) * sx + (z - b.az) * sz) / (sx * sx + sz * sz || 1e-6))); m = Math.min(m, Math.hypot(x - b.ax - sx * t, z - b.az - sz * t)); }
  return Math.max(0, a.r + b.r - m);
}
async function boot() { const s = await presetSave('late'); s.town.props.gas = 1; s.town.props.quickfit = 1; const G = await bootGame(s, { env: true }); G.C.GAS.live = G.C.QUICKFIT.live = -1; G.C.TRAFFIC.max = 0;      // (only the visitors these checks send; the ordinary traffic has its own: town-life.mjs)
  G.hits = (await src('game/collision.js')).circleHitsBoxes; await 0; return G; }

/** Cars visit a place for a while; act(dt) moves the player. Returns what went wrong. */
function watch(G, id, seconds, { every = 9, wait = 5, act = null, spot } = {}) {
  const T = G.ctx.traffic, bad = { box: [], car: [], pop: [], me: [], empty: 0 }, r = { came: 0, stopped: 0, gone: 0, stuck: 0, longest: 0 }, born = new Map(); let next = 0; G.ctx.player.teleport(spot.x, spot.z);
  G.step(seconds, 1 / 30, (dt) => {
    if (act) act(dt); else G.stick.mag = 0;
    if ((next -= dt) <= 0) { const c = T.visit(id, { onStop: (q) => { r.stopped++; q.leaveT = wait; }, onGone: () => r.gone++ }); if (c) { r.came++; next = every; born.set(c, G.time); if (G.ctx.near(c.pos, 0)) bad.pop.push(`${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); } else next = 1; }
    for (const c of T.cars) {
      if (c.stopped && c.leg + 1 < c.legs.length) { c.leaveT -= dt; if (!(c.leaveT > 0)) c.go(); }
      r.longest = Math.max(r.longest, c.blockT); const k = c.capsule;
      for (const [x, z] of [[k.ax, k.az], [k.bx, k.bz], [c.pos.x, c.pos.z]]) if (G.hits(x, z, k.r - 0.06, G.ctx.obstacles)) bad.box.push(`${x.toFixed(1)},${z.toFixed(1)}`);
      for (const o of G.ctx.capsules) if (o.owner !== c) { const d = deep(k, o); if (d > 0.12) bad.car.push(`${d.toFixed(2)} ${o.owner?.constructor?.name} ${o.owner?.mode ?? ''} at ${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); }
      const p = G.ctx.player; if (p.onFoot && c.speed > 0.6 && deep(k, { ax: p.pos.x, az: p.pos.z, bx: p.pos.x, bz: p.pos.z, r: 0.2 }) > 0) bad.me.push(`${c.speed.toFixed(1)} m/s at ${p.pos.x.toFixed(0)},${p.pos.z.toFixed(0)}`);
    }
    return false;
  });
  r.stuck = [...born].filter(([c, t]) => !c.gone && G.time - t > 70).length;
  return { bad, r };
}
const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 4).join(' | ')}`;
function judge(t, name, { bad, r }, least) {
  t.ok(`${name}: they come, stop and leave`, r.came >= least && r.stopped >= least - 2 && r.gone >= least - 4 && !r.stuck, JSON.stringify(r));
  t.ok(`${name}: never into something solid`, !bad.box.length, some(bad.box)); t.ok(`${name}: never into another car`, !bad.car.length, some(bad.car));
  t.ok(`${name}: none appears in the picture`, !bad.pop.length, some(bad.pop)); t.ok(`${name}: nobody is run over`, !bad.me.length, some(bad.me));
}
export async function trafficGas(t) {
  const G = await boot(); judge(t, 'Pump & Go', watch(G, 'gas', 150, { spot: { x: -52.4, z: 6.5 } }), 9);
  // the boss walks up and down across the way in
  let to = 1; judge(t, 'boss in the way', watch(G, 'gas', 120, { spot: { x: -51.5, z: 0 }, act: () => { const p = G.ctx.player.pos; if (p.x < -56) to = 1; if (p.x > -46.5) to = -1; G.stick.x = to; G.stick.z = 0; G.stick.mag = Math.sin(G.time / 3) > 0.3 ? 0 : 0.7; } }), 6);
}
export async function trafficQuickfit(t) {
  const G = await boot(); judge(t, 'Quick-Fit', watch(G, 'quickfit', 150, { spot: { x: 54, z: 5.2 }, every: 24 }), 5);
  G.ctx.player.teleport(56, 11.2); const w = watch(G, 'quickfit', 40, { spot: { x: 56, z: 11 }, every: 60 }); t.ok('somebody stands on the forecourt: they wait for the way to be free', !w.bad.me.length, some(w.bad.me));
}
/** The tow truck with a car on the hook drives along Harbor Street while visitors join it, and the garage's customers come and go. */
export async function trafficTow(t) {
  const G = await boot(), T = G.ctx.traffic, tow = G.ctx.vehicles.get('tow'), roads = G.ctx.roads; const hit = []; let joined = 0;
  const { getRoads } = await src('game/roads.js'), R = roads || getRoads(G.ctx);
  G.ctx.player.teleport(-52, 8); const ghost = { pos: { x: -72, y: 0, z: 12.8 }, yaw: Math.PI / 2, speed: 6, wheelSpeed: 6, capsule: { ax: -73.4, az: 12.8, bx: -70.6, bz: 12.8, r: 0.9, owner: null }, id: 'ghost', update() {} };
  ghost.capsule.owner = ghost; const caps = (out) => out.push(ghost.capsule); G.ctx.capsuleSources.push(caps); G.ctx.vehicles.list.push(ghost); let next = 0;
  G.step(150, 1 / 30, (dt) => {
    // (it brakes for nobody who has just pulled out; for those who have been on the street for 3 s it does, like any driver)
    for (const c of T.cars) if (c.lane === undefined && c.leg > 0 && Math.abs(c.pos.z - 12.8) < 0.7) c.lane = G.time;
    const slow = T.cars.some((c) => G.time - c.lane > 3 && c.pos.x > ghost.pos.x && c.pos.x - ghost.pos.x < 9); ghost.speed = ghost.wheelSpeed = Math.max(0, Math.min(6, ghost.speed + (slow ? -7 : 4) * dt));
    ghost.pos.x += ghost.speed * dt; if (ghost.pos.x > 0) ghost.pos.x = -112; ghost.capsule.ax = ghost.pos.x - 1.4; ghost.capsule.bx = ghost.pos.x + 1.4; G.stick.mag = 0;
    if ((next -= dt) <= 0) { next = T.visit('gas', { onStop: (q) => { q.leaveT = 2 + Math.random() * 4; } }) ? 7 : 1; }
    for (const c of T.cars) { if (c.stopped) { c.leaveT -= dt; if (!(c.leaveT > 0)) { c.go(); joined++; } } const d = deep(c.capsule, ghost.capsule); if (d > 0.1 && ghost.pos.x > -60) hit.push(d.toFixed(2) + ' at ' + c.pos.x.toFixed(0) + ' speed ' + c.speed.toFixed(1) + ` ${(G.time - c.lane).toFixed(1)} s on the street, tow at ${ghost.pos.x.toFixed(1)} v ${ghost.speed.toFixed(1)}, by ${c.by === ghost} d ${c.pos.x.toFixed(1)}`); }
    return false;
  });
  G.ctx.vehicles.list.splice(G.ctx.vehicles.list.indexOf(ghost), 1);
  t.ok('a tow that keeps coming at 6 m/s is let through by those who pull out', joined >= 8 && !hit.length, `${joined} pulled out, ${some(hit)}`);
  t.ok('the tow truck itself is still there', !!tow && !!R, '');
}
