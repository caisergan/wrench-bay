// Cars of the town with something to do at the kerb (TOWN.md 4.10). They drive like all the others (streets.js, traffic.js) and never stand where they hold up a customer:
//   the bus       stops at its shelter, doors open, two people get out, one who waits gets in. It drives by when a customer comes behind it who has to go further on.
//   the ice-cream van  stands in the lay-by at the park for a minute, up to three people queue and walk on with a cone. The lay-by is the player's: as soon as they are at
//                 a wheel or their truck stands there, it packs up.
//   the rubbish truck  stops on Main Street where the green skip stands between the houses, warning lights on, the others drive round it.
//   the taxi      brings a customer's friend to the lounge: they keep each other company for a while, then the friend walks home.
//   ctx.stops   { state() }        Debug: __game.stops('bus' | 'icecream' | 'garbage' | 'taxi') sends one now.
import { LOUNGE, STOPS as S, TOWN, TRAFFIC_TYPES } from '../config.js';
import { propLevel, townOpen } from '../core/state.js';
import { registerSystem } from './registry.js';
import { act, hands } from './moods.js';
import { beside } from './getin.js';
import { clamp, rand } from './util.js';

const HALF = (k) => TRAFFIC_TYPES[k].size[1] / 2, PARK = TOWN.parking.find((p) => p.id === 'garden');

registerSystem('stops', (ctx) => {
  const st = ctx.streets, tr = ctx.traffic, wk = ctx.walkers, next = { bus: rand(6, 14), icecream: rand(35, 70), garbage: rand(50, 90), taxi: rand(25, 60) }, on = {};
  const me = () => (ctx.player.vehicle || ctx.player.car || ctx.player).pos, near = (p, d) => Math.hypot(p.x - me().x, p.z - me().z) < d;
  /** Metres along a straight shared line where the middle of the car is at x. */
  const atX = (r, x) => { let a = 0; while (a < r.length - 1 && (r[0].x < r[r.length - 1].x ? r[a].x < x : r[a].x > x)) a++; return r[a].s; };
  const begin = (kind, c, o) => { if (!c) return null; c.keep = true; on[kind] = { c, t: 0, step: 0, ...o }; c.plan = { stop: () => { const p = on[kind]; if (p?.c === c && p.step === 0) { p.step = 1; p.t = 0; } } }; return on[kind]; };
  const legsAt = (x, half) => (r, s) => { const e = atX(r, x); return s > e - 12 - half ? null : [{ line: r, from: s, to: e }, { line: r, from: e, out: true }]; };

  // ---------------------------------------------------------------- the bus
  function bus(stop) {
    const l = stop.road === 'harbor' ? 'quayOuterWide' : 'mainOuterWide', c = st.send('bus', { line: l, plan: legsAt(stop.x, HALF('bus')), to: (r) => atX(r, stop.x) }); return begin('bus', c, { stop, out: 2, out1: 0, rider: null });
  }
  /** Customers for the club who come behind the bus would have to wait for it: then nobody wants to get off here. */
  const behind = (p) => p.stop.road === 'harbor' && ctx.allCars.some((o) => o.mode === 'arriving' && o.pos.z > 13.5 && o.pos.x < p.c.pos.x + 3 && p.c.pos.x - o.pos.x < 60 && (o.fac?.L.carEntry?.[0].x ?? -99) > p.stop.x - 4);
  const _a = {}, _b = {};
  function busStep(p, dt) {
    const c = p.c; p.t += dt;
    p.held = c.speed < 0.3 ? (p.held || 0) + dt : Math.max(0, (p.held || 0) - dt * 0.5);      // (its own clock: a few steps back and forth are no progress)
    if (p.step === 0) { const d = c.end - c.s; if (!p.sure && d < 17) { p.sure = true; const calls = ctx.rescue?.calls?.some((q) => Math.abs(q.spot.x - p.stop.x) < 14 && Math.abs(q.spot.z - p.stop.z) < 3); if (behind(p) || calls || c.blockT > 8) { c.through(); p.step = 9; } } else if (c.blockT > 8 || p.held > 9) { c.through(); p.step = 9; } return; }
    const seen = ctx.near(c.pos, 4), door = beside(c.pos, c.yaw, -1.45, 0.82, _a), inn = beside(c.pos, c.yaw, -0.45, 0.82, _b);
    if (p.step === 1) { p.step = 2; p.t = 0; ctx.sfxAt('bus-stop', c.pos); if (!seen) p.out = 0; p.rider = wk.waiting(p.stop.id).sort((a, b) => Math.hypot(a.pos.x - door.x, a.pos.z - door.z) - Math.hypot(b.pos.x - door.x, b.pos.z - door.z))[0] || null; }
    if (p.step === 2 && p.t > 0.45) { c.model.setDoors(true); p.step = 3; p.t = 0; }
    if (p.step === 3) {
      // out they come, one after the other, out of the dark of the door
      if (p.out1 < p.out && p.t > 0.9 + p.out1 * 1.25) { const w = wk.person({ x: inn.x, z: inn.z, yaw: c.yaw - Math.PI / 2 }); if (w) { const s = p.out1 ? 1 : -1, f = p.stop.road === 'harbor' ? 1 : -1; w.pos.y = 0.3; w.step0 = 0.5; w.follow([{ x: door.x, z: door.z }, { x: door.x + s * 1.1, z: door.z + f * 0.35 }], (q) => q.free()); } p.out1++; }
      if (p.out1 >= p.out && p.t > 1 + p.out * 1.25) { p.step = 4; p.t = 0; if (p.rider && p.rider.state !== 'off') p.rider.follow([{ x: door.x, z: door.z }, { x: inn.x, z: inn.z }], (q) => { wk.gone(q); p.rider = null; }); else p.rider = null; }
    }
    if (p.step === 4 && ((!p.rider && p.t > 0.7) || p.t > 6)) { if (p.rider) p.rider.free(); c.model.setDoors(false); p.step = 5; p.t = 0; }
    if (p.step === 5 && p.t > 0.7) { ctx.sfxAt('bus-go', c.pos); c.go(); p.step = 9; }
  }

  // ---------------------------------------------------------------- the ice-cream van
  const mine = () => ctx.player.vehicle || ctx.player.car || ctx.vehicles.list.some((v) => v.bay === PARK || Math.hypot(v.pos.x - PARK.x, v.pos.z - PARK.z) < 5) || ctx.specials?.current;
  function van() {
    if (mine()) return null; const r = st.lines.find((l) => l.id === 'quay'), H = TOWN.roads.harbor.lanes[0], X = TOWN.edge.eastX, V = S.van;
    const c = st.send('icecream', { line: r.id, to: (rail) => atX(rail, S.van.inn[0].x), plan: (rail, s) => (rail[Math.round((s / rail[rail.length - 1].s) * (rail.length - 1))].x > V.inn[0].x - 9 ? null : [{ pts: [{ x: TOWN.edge.westX, z: H }, ...V.inn], from: s, radius: 2.4 }, { pts: [...V.out, { x: X, z: H }], out: true, radius: 2.4 }]) }); return begin('icecream', c, { queue: [], served: 0, wantT: 1 });
  }
  const place = (i) => ({ x: S.van.queue.x - i * S.van.queue.gap, z: S.van.queue.z });
  function vanStep(p, dt) {
    const c = p.c; p.t += dt; const Q = p.queue; if (p.step === 0 || p.step === 9) return; if (p.step === 1) { p.step = 2; const V = S.van.queue; for (let i = 0; i < 3; i++) { const w = wk.nearest(c.pos, 42, (o) => !o.cone && !o.called && o.state !== 'cross' && o.state !== 'kerb'); if (w) { w.called = true; w.goTo({ x: V.x - 2.6 - i * 0.7, z: 11.3, yaw: Math.PI / 2 }); } } for (const o of wk.list) o.called = false; }      // (word gets round: three more come over)
    const over = mine() || p.t > S.van.stay || p.served >= 5; if (p.step === 2 && over) { p.step = 3; for (const w of Q) { act(w, null); w.free(); } Q.length = 0; p.t = 0; }
    if (p.step === 3) { if (p.t > 1.1 && !wk.list.some((w) => Math.abs(w.pos.x - c.pos.x) < 2.6 && Math.abs(w.pos.z - c.pos.z) < 0.9)) { p.step = 9; c.go(); } return; }
    // up to three stand in line; the first gets a cone and walks on with it
    if ((p.wantT -= dt) <= 0) { p.wantT = rand(1.2, 3); if (Q.length < 3 && p.t < S.van.stay - 14) { const w = wk.nearest(c.pos, 26, (o) => o.state !== 'cross' && o.state !== 'kerb' && !o.cone && !o.sitting && o.pos.z > 11 && o.pos.z < 11.7); if (w) { Q.push(w); w.lineT = 0; line(Q); } } }
    const f = Q[0]; if (f && !f.path.length) { f.lineT += dt; act(f, null); if (f.lineT > 1.2 && !f.asked) { f.asked = true; hands(f.ch, 'nod'); } if (f.lineT > 5) { Q.shift(); f.asked = false; p.served++; cone(f); f.free(); line(Q); } }
  }
  function line(Q) { Q.forEach((w, i) => { const q = place(i); const yaw = i ? Math.PI / 2 : Math.PI; if (Math.hypot(w.pos.x - q.x, w.pos.z - q.z) < 3 || !w.come(q, null, yaw)) w.follow([q], null, yaw); }); }
  const cones = [];
  function cone(w) { w.cone = true; act(w, 'cone'); cones.push({ w, t: rand(18, 26) }); }
  function conesStep(dt) { for (let i = cones.length - 1; i >= 0; i--) { const q = cones[i]; q.t -= dt; if (q.t > 0 && q.w.state !== 'off') { if (q.w.actName !== 'cone') act(q.w, 'cone'); continue; } q.w.cone = false; if (q.w.actName === 'cone') act(q.w, null); cones.splice(i, 1); } }

  // ---------------------------------------------------------------- the rubbish truck
  function garbage() { const c = st.send('garbage', { line: 'mainOuterWide', plan: legsAt(S.skip.x, HALF('garbage')), to: (r) => atX(r, S.skip.x) }); return begin('garbage', c, {}); }
  function garbageStep(p, dt) { const c = p.c; p.t += dt; if (p.step === 1) p.step = 2; if (p.step === 2) { const b = p.t % 0.8 < 0.42; c.lamps[0].visible = c.lamps[1].visible = b; if (p.t > S.skip.stay) { p.step = 9; c.go(); } } }

  // ---------------------------------------------------------------- the taxi with a customer's friend
  let friend = null;
  const host = () => (propLevel('lounge') > 0 ? ctx.facilities.garage.owners.list.find((o) => o.sitting && o.car && !o.car.patienceGone && LOUNGE.seats.some((s) => Math.hypot(s.x - o.pos.x, s.z - o.pos.z) < 0.6)) : null);
  function taxi() { if (friend || !host()) return null; const c = st.send('taxi', { line: 'quay', plan: legsAt(S.taxi.x, HALF('taxi')), to: (r) => atX(r, S.taxi.x) }); return begin('taxi', c, {}); }
  function taxiStep(p, dt) {
    const c = p.c; p.t += dt; if (p.step === 0) { p.held = c.speed < 0.3 ? (p.held || 0) + dt : 0; if (c.blockT > 8 || p.held > 9) { c.through(); p.step = 9; } return; }
    if (p.step === 1) { p.step = 2; const h = host(); if (h) { const d = beside(c.pos, c.yaw, 1.05, -0.35), w = wk.person({ x: d.x, z: d.z, yaw: c.yaw + Math.PI / 2 }); if (w) { friend = { w, h, t: 0, state: 'come' }; w.follow([...S.taxi.way, sideOf(h)], () => { friend.state = 'there'; friend.t = 0; }); } } }
    if (p.step === 2 && p.t > 3.2) { p.step = 9; c.go(); }
  }
  const sideOf = (h) => ({ x: LOUNGE.aisleX[h.pos.x > 17 ? 1 : 0], z: h.pos.z + 0.15 });
  function friendStep(dt) {
    const f = friend; if (!f) return; f.t += dt; if (f.w.state === 'off') { friend = null; return; }
    if (f.state === 'there') { if (!f.h.sitting) f.h = host() || f.h;      // (theirs has just gone to the car: there is somebody else they know)
      f.w.idleYaw = Math.atan2(f.h.pos.x - f.w.pos.x, f.h.pos.z - f.w.pos.z); if (f.t > 1) act(f.w, f.t % 9 < 5 ? 'phone' : null); if (f.t > (f.h.sitting ? S.taxi.stay : 9)) { f.state = 'go'; act(f.w, null); f.w.follow([...S.taxi.way].reverse(), (q) => { q.free(); friend = null; }); } }
  }

  const run = { bus: busStep, icecream: vanStep, garbage: garbageStep, taxi: taxiStep }, make = { bus: () => { const l = TOWN.busStops, a = l.filter((s) => near(s, 44)), v = a.find((s) => ctx.near(s, 0)); return bus(v && Math.random() < 0.7 ? v : (a.length ? a : l)[Math.floor(Math.random() * (a.length || l.length))]); }, icecream: van, garbage, taxi };
  /** Is there any point in sending it now: only for places the player is near enough to. */
  const worth = { bus: () => true, icecream: () => near(PARK, 40), garbage: () => near({ x: S.skip.x, z: -22 }, 40), taxi: () => near({ x: S.taxi.x, z: 8 }, 26) };
  const sys = {
    state: () => ({ ...Object.fromEntries(Object.keys(on).map((k) => [k, on[k] && [on[k].step, +on[k].t.toFixed(1), +on[k].c.pos.x.toFixed(1)]])), friend: friend?.state || null, cones: cones.length, next: Object.fromEntries(Object.entries(next).map(([k, v]) => [k, Math.round(v)])) }),
    send(kind) { if (on[kind]) return false; next[kind] = 0; return !!make[kind](); },
    update(dt) {
      if (!townOpen()) return; const room = st.list.length < st.limit();
      for (const k in run) {
        const p = on[k]; if (p) { if (p.c.gone) { for (const w of p.queue || []) if (w.state === 'script') w.free(); if (p.rider?.state === 'script') p.rider.free(); on[k] = null; next[k] = rand(...S.every[k]); } else run[k](p, dt); continue; }
        if ((next[k] -= dt) <= 0) next[k] = room && worth[k]() && make[k]() ? 0 : 3;
      }
      conesStep(dt); friendStep(dt);
      for (const w of wk.list) if (w.step0 > 0) { w.step0 -= dt; w.pos.y = 0.3 * clamp(w.step0 / 0.5, 0, 1); }      // down the step of the bus
    },
    dispose() { cones.length = 0; },
  };
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.stops = (k) => (k ? sys.send(k) : sys.state()); });
  return sys;
}, { after: 'streets' });
