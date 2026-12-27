// The ferry (TOWN.md 4.15): it comes and goes in turns of about four minutes. The ship's way is a table over time (ferry-way.js), everything on the quay goes step by step:
//   away   out of sight. The next cars and people for it come to the square, those who will get off stand on the deck already.
//   in     from the south, slower, half a circle, backwards to the quay.
//   quay   land > down (ramp) > off (cars, then people) > open (barrier) > on (cars, people) > shut (barrier, ramp) > out
// Rules: the ramp moves only when nobody is under it or on it; the barrier only when its line is free; whoever is on their way aboard is waited for. If the player stands in
// the way (on foot, in a truck, in any car), everything waits for him; a short horn after a while. Whoever is aboard is part of the ship (deck group) and rocks with it.
// When the harbour is out of the picture and the player is far away, nobody exists and only the clock runs. Cars are the town's own (traffic.js: release() and `own`), people too
// (pedestrians.js: person(), `carry` = somebody else moves them).
//   ctx.ferry   { phase, step, t, ship, state(), skip(to) }      Debug: __game.ferry('in' | 'quay' | 'out' | 'away')
import { Vector2 } from 'three';
import * as M from '../models/index.js';
import { FERRY as F, LANES, TOWN, TRAFFIC_TYPES } from '../config.js';
import { townOpen } from '../core/state.js';
import { events } from '../core/events.js';
import * as engine from '../core/engine.js';
import { registerSystem } from './registry.js';
import { IN, OUT, LINES } from './ferry-way.js';
import { act } from './moods.js';
import { sailing } from './ferry-voyage.js';
import { createBoarding } from './ferry-board.js';
import { clamp, damp, detach, lerpAngle, rand } from './util.js';

const D = M.FERRY_DOCK, DECK = 0.3, HINGE = -5.5, TIP = -5.5 - 1.4 * Math.cos(Math.asin(DECK / 1.4)), H1 = LANES.harbor[1];
const RAMP_T = 2.6, GATE_T = 1.3, WALK = 1.55, SHUT = 13;      // seconds the ramp and the barrier take; m/s on the deck; seconds before it sails nobody new goes aboard
/** Places at the ship's rail (its own coordinates), where they look, and the way there from the ramp: along the side, past the cars. */
const RAIL = [[2.17, -1.1, 1], [2.17, 0.35, 1], [-2.17, -1.1, -1], [-2.17, 0.35, -1], [2.17, -2.5, 1], [-2.17, -2.5, -1]];
const wayIn = (x, z) => [[-1.25, -5.45], [Math.sign(x) * 2.1, -4.25], [x, z]], wayOut = (x) => [[Math.sign(x) * 2.1, -4.25], [-1.25, -5.45], [-1.25, TIP - 0.06]];
const KINDS = ['car', 'car', 'taxi', 'car', 'delivery'];
/** Another kind than the one beside it: never two alike side by side. */
const kindBeside = (other, n = KINDS.length) => { const l = KINDS.slice(0, n).filter((k) => k !== other); return l[Math.floor(Math.random() * l.length)]; };
/** The deckhand: navy jumper, white peaked cap. He stands between the bollard and the ramp. */
const HAND = { at: [2.16, DECK, -5.02], look: { role: 'sailor', shirt: 0x2f4d6b, longSleeves: true, pants: 0x2b3440, shoe: 0x1d1a1a, skin: 0xd99a6c, hair: 0xb9b4a8, hairStyle: 'short', beard: 0xb9b4a8, beardStyle: 'full', hat: 'valet', hatColor: 0xfaf6ec, hatBadge: 0xf6c12f } };

registerSystem('ferry', (ctx) => {
  const wk = ctx.walkers, st = ctx.streets, tr = ctx.traffic, pl = ctx.player, pose = {}, aboard = { cars: [], folk: [] }, queue = [], folk = [];
  let S = null, wake = null, gull = null, phase = 'away', step = '', t = 0, stepT = 0, ramp = 0, gate = 0, awake = false, power = 0, blockT = 0, honkT = 0, opened = false, prep = null, due = 0, hand = null, handT = 0, looks = false, bar = null, trip = null, heel = 0, moving = [], sent = 0, called = 0;
  const me = () => (pl.vehicle || pl.car || pl).pos, terminal = () => ctx.town?.building('ferry'), at = (x, z) => ({ x, z }), go = (s) => { step = s; stepT = 0; blockT = honkT = 0; };
  const left = () => (phase === 'away' ? F.away - t + IN.time : phase === 'in' ? IN.time - t : 0);      // seconds until it lands

  // ---------------------------------------------------------------- the ship
  function make() {
    if (S) return; S = M.createFerry(); wake = M.createFerryWake(LINES.map((l, i) => ({ line: l, from: [24, 0, 30, 0, 0][i], to: l.len }))); S.group.add(wake.hull); S.deck.rotation.order = 'YXZ'; S.group.visible = false;
    hand = M.createCharacter(HAND.look); hand.group.position.set(...HAND.at); hand.group.rotation.y = Math.PI; S.deck.add(hand.group);
    ctx.root.add(S.group, wake.root);
    try { engine.renderer?.compile?.(wake.root, engine.camera, engine.scene); engine.renderer?.compile?.(S.group, engine.camera, engine.scene); } catch { /* (no picture yet: then with the first one) */ }
  }
  /** Where it is now, how it leans. */
  function sail(dt, time) {
    if (phase === 'quay') { pose.x = D.x; pose.z = D.z; pose.yaw = D.yaw; pose.v = pose.turn = 0; pose.line = 1; pose.s = LINES[1].len; } else (phase === 'in' ? IN : OUT).at(t, pose);
    const g = S.group; g.position.set(pose.x, 0, pose.z); g.rotation.y = pose.yaw; g.visible = ctx.near(g.position, 9); if (!g.visible && phase !== 'quay') { wake.root.visible = false; return; } wake.root.visible = true;
    power += (clamp(Math.abs(pose.v) / 2.7, 0, 1) - power) * damp(1.6, dt); heel += (clamp(pose.turn * pose.v * 0.045, -0.05, 0.05) - heel) * damp(1.2, dt); if (power < 0.004) power = 0;
    S.update(dt, time, phase === 'quay' ? 0.35 : 1, heel, clamp(pose.v, 0, 6) * 0.004); wake.sail(pose.line ?? 1, pose.s || 0, phase === 'out' ? -1 : 1, power, pose.v < -0.02 ? -1 : 1); wake.update(time); handLives(dt); S.group.updateMatrixWorld(true);
  }
  /** The deckhand: looks aft while it backs in, makes the rope fast and casts it off, shows the cars the way, has time in between. */
  function handLives(dt) {
    if ((handT -= dt) <= 0) { handT = rand(5, 9); const busy = phase === 'quay' && moving.some((c) => c.pos.x < 54); hand.setActivity(busy ? null : phase === 'quay' ? (hand.idle = !hand.idle) ? 'wait' : null : phase === 'in' && t > IN.time - 9 ? 'attention' : null); if (busy) hand.play('pointWay'); }
    const to = phase === 'quay' && moving.length ? Math.PI * 0.75 : Math.PI; hand.group.rotation.y = lerpAngle(hand.group.rotation.y, to, damp(3, dt)); hand.update(dt, 0);
  }
  const ropes = () => { hand.setActivity(null); hand.play('putDown', { height: 0.3 }); handT = 3; };
  /** Height of the ground at a place of the ship's own coordinates (quay, ramp, deck), before it rocks. */
  const floor = (z) => (z > HINGE ? DECK : z < TIP ? 0 : (DECK * (z - TIP)) / (HINGE - TIP));
  /** The same in the world with the ship at its berth: how high a wheel stands at x, z. */
  function height(x, z) { const lz = D.x - x, lx = z - D.z, k = clamp((lz - TIP) / (HINGE - TIP), 0, 1), q = S.deck; return Math.max(0, floor(lz) + k * (q.position.y + lx * q.rotation.z - lz * q.rotation.x)); }
  /** A car between quay and deck: each axle at its own height. */
  function ride(c) { const s = Math.sin(c.yaw) * c.axle, k = Math.cos(c.yaw) * c.axle, a = height(c.pos.x + s, c.pos.z + k), b = height(c.pos.x - s, c.pos.z - k), g = c.group; g.rotation.order = 'YXZ'; g.position.y = (a + b) / 2; g.rotation.x = -Math.asin(clamp((a - b) / (2 * c.axle), -0.5, 0.5)); }
  const flat = (g) => { g.position.y = 0; g.rotation.x = g.rotation.z = 0; };

  // ---------------------------------------------------------------- is a place free?
  const inside = (r, x, z, m) => x > r.minX - m && x < r.maxX + m && z > r.minZ - m && z < r.maxZ + m;
  /** Who is in this rectangle: the player (also at a wheel), a car, somebody on foot. null = free. */
  function whoIn(r, m = 0) {
    if (pl.onFoot && inside(r, pl.pos.x, pl.pos.z, 0.36 + m)) return pl;
    for (const c of ctx.capsules) for (let k = 0; k <= 4; k++) if (inside(r, c.ax + ((c.bx - c.ax) * k) / 4, c.az + ((c.bz - c.az) * k) / 4, c.r + m)) return c.owner || c;
    for (const w of wk.list) if (!w.carry && inside(r, w.pos.x, w.pos.z, 0.25 + m)) return w;
    return null;
  }
  const LINE = { minX: F.gate.x - 0.1, maxX: F.gate.x + 0.1, minZ: F.gate.minZ, maxZ: F.gate.maxZ };
  /** Something wants to move there: true = go on; else it waits, and asks with the horn after a while. */
  function clear(dt, r, m = 0.1) { const who = whoIn(r, m); if (!who) { blockT = 0; return true; } blockT += dt; ask(dt, who); return false; }
  function ask(dt, who) { if (who !== pl && who?.driver !== 'player' && who !== pl.car && who !== pl.vehicle) return; if ((honkT += dt) > F.honk[0]) { honkT = F.honk[0] - F.honk[1]; ctx.sfxAt('horn', { x: 49, z: 20.3 }); } }
  const barred = (on) => { if (on === !!bar) return; if (on) bar = ctx.solids.add({ ...LINE }); else { ctx.solids.remove(bar); bar = null; } };
  function setGate(k) { gate = clamp(k, 0, 1); const e = gate * gate * (3 - 2 * gate); terminal()?.setOpen?.(e); barred(gate < 0.04); }
  function setRamp(k) { ramp = clamp(k, 0, 1); S.setRamp(ramp); }

  // ---------------------------------------------------------------- cars
  /** A body of the town's fleet stands on the deck, at slot i; off = it looks at the ramp. */
  function stow(own, kind, i, off) { const [x, z] = F.slots[i], g = own.model.group; S.deck.add(g); g.rotation.order = 'YXZ'; g.position.set(z - D.z, DECK, D.x - x); g.rotation.set(0, off ? Math.PI : 0, 0); const c = { own, kind, slot: i, off }; aboard.cars.push(c); return c; }
  function unstow(c) { const i = aboard.cars.indexOf(c); if (i >= 0) aboard.cars.splice(i, 1); detach(c.own.model.group); flat(c.own.model.group); }
  /** One of those who came with it drives off: down the ramp, left past the waiting place, onto the street like everybody who comes out of a drive. */
  function driveOff(c) {
    unstow(c); const [x, z] = F.slots[c.slot], x0 = x - 3, X = F.out.x, q = tr.drive({ kind: c.kind, own: c.own, street: true, speed: 2.3, legs: [{ pts: [at(x0, z), ...(z > 20 ? [at(46.1, z), at(49, F.out.shift), at(X, F.out.shift)] : [at(X, z)]), at(X, H1), at(TOWN.edge.eastX, H1)], from: x - x0, out: true, radius: F.lane.radius }] });
    q.polite = q.keep = true; q.ferry = 'off'; st.list.push(q); moving.push(q); ride(q); return q;
  }
  /** Somebody in the street traffic wants to go aboard: along the quay, round the ticket house, into the lane. */
  function callCar() {
    const i = queue.length; if (i > 1 || st.limit() < 4 || st.list.length >= st.limit() || taken()) return false; const L = F.lane, kind = kindBeside(queue[0]?.kind, i ? 3 : KINDS.length), half = TRAFFIC_TYPES[kind].size[1] / 2, x = L.nose + half + (i ? queue[0].half * 2 + L.gap : 0), r = st.lines.find((l) => l.id === 'quayOuter');
    const pts = [at(TOWN.edge.westX, H1), at(L.inn, H1), at(L.inn, L.z), at(x, L.z)], c = st.send(kind, { line: r.id, to: () => 58 - TOWN.edge.westX, plan: (rail, s) => (s > 116 ? null : [{ pts, from: s, radius: L.radius }, { pts, radius: L.radius }]) });
    if (!c) return false; c.keep = true; c.ferry = 'queue'; c.plan = { stop() { c.waits1 = true; c.street = false; const k = st.list.indexOf(c); if (k >= 0) st.list.splice(k, 1); } }; queue.push(c); return true;
  }
  /** Is the lane taken by somebody who is not going aboard (a truck left there, the player's car)? */
  const LANE = { minX: F.lane.nose - 0.1, maxX: F.lane.inn + 0.8, minZ: F.lane.z - 0.8, maxZ: F.lane.z + 0.8 };
  function taken() { for (const c of ctx.capsules) if (!c.owner?.ferry && inside(LANE, (c.ax + c.bx) / 2, (c.az + c.bz) / 2, c.r + 0.2)) return true; return false; }
  /** It has not turned in yet and the lane is taken: it drives on through the tunnel. */
  function driveOn(c) { const r = st.lines.find((l) => l.id === 'quayOuter').rail; c.legs = [{ line: r, rail: r, from: c.pos.x - r[0].x, out: true }]; c.leg = 0; c.s = c.pos.x - r[0].x; c.end = r[r.length - 1].s; c.ferry = null; c.keep = false; c.lane0 = undefined; const i = queue.indexOf(c); queue.splice(i, 1); }
  function goAboard(c, i) {
    const [x, z] = F.slots[i], L = F.lane, X = c.pos.x; c.legs[1] = { pts: i ? [at(X + 2, L.z), at(53.4, L.z), at(50, z), at(x - 2.5, z)] : [at(X + 2, L.z), at(53.2, L.z), at(50.6, z), at(x - 2.5, z)], speed: 2.2 };
    const q = c.legs[1]; q.rail = tr.rail(q.pts, 2.2); q.rail.zones = []; q.rail.joins = []; q.from = 2; let e = 0; while (e < q.rail.length - 1 && q.rail[e].x > x) e++; q.to = q.rail[e].s; c.slot = i; c.polite = true; c.o.onStop = () => { c.landed = true; }; c.go(); moving.push(c);
  }
  function drives(dt) {
    if (wk.cars.length) for (const q of folk) if (q.there && !q.go && !q.w.path.length) q.w.aside(dt);      // (a truck comes right at them: a step out of its way)
    for (let i = queue.length - 1; i >= 0; i--) {
      const c = queue[i]; if (c.gone) { queue.splice(i, 1); continue; } if (c.waits1) continue;
      if (Math.abs(c.pos.z - H1) < 0.1 && c.lane0 === undefined && c.pos.x < F.lane.inn - 5 && c.pos.x > 46 && (taken() || (phase === 'quay' && step === 'shut'))) driveOn(c);
    }
    for (let i = moving.length - 1; i >= 0; i--) {
      const c = moving[i]; if (c.gone) { moving.splice(i, 1); continue; } if (c.pos.x < 53.6) ride(c); else flat(c.group);
      if (c.blockT > 0) ask(dt, c.by);
      if (c.ferry === 'off') { if (c.pos.z < 17.4) { c.polite = c.keep = false; c.cruise = 6; flat(c.group); c.ferry = null; moving.splice(i, 1); } continue; }
      if (c.landed) { moving.splice(i, 1); const own = c.release(), q = stow(own, c.kind, c.slot, false); if (c.ferry === 'mine') { q.mine = true; trip?.landed(c); } }
    }
  }

  // ---------------------------------------------------------------- people
  /** Somebody belongs to the ship: they walk along a way of its own coordinates and stand there, looking out. */
  function carry(w, way, yaw, then = null) {
    w.exit(); act(w, w.case ? 'case' : null); const g = w.group; if (g.parent !== S.deck) { S.group.updateMatrixWorld(true); S.deck.worldToLocal(g.position); S.deck.add(g); w.yaw -= S.group.rotation.y; } w.way = way.map((p) => p.slice()); w.lookTo = yaw; w.after = then; w.mover.hidden = true;
    w.carry = (dt) => {
      const p = w.group.position, q = w.way[0]; let v = 0;
      if (q) { const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), s = WALK * (w.rush || 1) * dt; w.yaw = lerpAngle(w.yaw, Math.atan2(dx, dz), damp(9, dt)); if (d <= s) { p.x = q[0]; p.z = q[1]; w.way.shift(); } else { p.x += (dx / d) * s; p.z += (dz / d) * s; } v = 0.62 * (w.rush || 1); }
      else if (w.after) { const f = w.after; w.after = null; f(w); return; } else if (w.lookTo !== null) w.yaw = lerpAngle(w.yaw, w.lookTo, damp(5, dt));
      p.y = floor(p.z); w.group.rotation.set(0, w.yaw, 0); if (S.group.visible) w.ch.update(dt, v);
    };
  }
  /** Back on the quay. */
  function land(w) { const g = w.group; S.deck.localToWorld(g.position); ctx.root.add(g); g.position.y = 0; w.yaw = w.targetYaw = w.yaw + S.group.rotation.y; g.rotation.set(0, w.yaw, 0); w.carry = null; w.enter(); }
  function drop(w) { w.carry = null; w.case = false; w.rush = 1; w.group.rotation.set(0, 0, 0); wk.gone(w); }
  /** Somebody stands at the rail when it comes. */
  function passenger(i) { const w = wk.person({ x: 0, z: 60, extra: 8 }); if (!w) return; const [x, z, s] = RAIL[i]; w.case = i % 2 === 0; ctx.root.remove(w.group); w.group.position.set(x, DECK, z); S.deck.add(w.group); w.yaw = (s * Math.PI) / 2; carry(w, [], w.yaw); w.spot0 = i; aboard.folk.push({ w, i, off: true }); }
  /** Somebody comes to the waiting place, on foot from where nobody looks; or they have been there a while. */
  function waiter(i, late = false) {
    const [x, z] = F.wait[i]; let from = null; if (!ctx.near(at(51, 17), 2)) from = at(x, z); else for (let u = 44; u > -14; u -= 2) if (!ctx.near(at(u, 15.92), 1.5)) { from = at(u, 15.92); break; } if (!from) return false;
    const w = wk.person({ ...from, yaw: Math.PI / 2, extra: 8 }); if (!w) return false; w.case = i !== 1; w.rush = late ? 1.7 : 1; act(w, w.case ? 'case' : null); const q = { w, i, there: false }; folk.push(q);
    if (from.x === x) { q.there = true; w.idleYaw = -Math.PI / 2; } else { w.follow([at(49.4, 15.66), at(52.3, 15.62), at(52.3, 16.5 + i * 0.25), at(x, z)], () => { q.there = true; }, -Math.PI / 2); act(w, w.case ? 'case' : null); }
    return true;
  }
  function walkOn(q) {
    const { w } = q, k = aboard.folk.map((o) => o.i), i = [0, 1, 2, 3, 4, 5].find((n) => !k.includes(n)); q.go = true; if (i === undefined) return; const [x, z, s] = RAIL[i]; const slot = { w, i, off: false, coming: true }; aboard.folk.push(slot);
    w.follow([at(...F.walk.ramp), at(50.95, 19.05)], () => { folk.splice(folk.indexOf(q), 1); carry(w, wayIn(x, z), (s * Math.PI) / 2, () => { slot.coming = false; w.rush = 1; }); }); act(w, w.case ? 'case' : null);
  }
  function walkOff(o) { o.going = true; const { w } = o; carry(w, wayOut(RAIL[o.i][0]), null, () => { aboard.folk.splice(aboard.folk.indexOf(o), 1); land(w); w.follow([at(51.5, 18.45), at(52.35, 17.6), at(52.35, 15.66), at(48.6, 15.8)], (q) => { act(q, null); q.case = false; q.free(); }); act(w, w.case ? 'case' : null); }); }
  const wave = (n) => { for (const o of aboard.folk) if (n-- > 0 && !o.coming && !o.going && S.group.visible) { act(o.w, null); o.w.ch.play('wave'); } };

  // ---------------------------------------------------------------- the clock
  /** Those who get off are on board before it comes into the picture: one body at a time. */
  function prepare(dt) { if (!prep) prep = { n: 0, people: Math.round(rand(...F.people.off)), t: 0 }; if ((prep.t -= dt) > 0) return; prep.t = 0.25; const k = prep.n++; if (k < 2) { const kind = kindBeside(aboard.cars[0]?.kind); stow(tr.fleet.take(kind), kind, k, true); } else if (k - 2 < prep.people) passenger(k - 2); }
  function unload() { for (const c of aboard.cars.slice()) { unstow(c); if (!c.mine) tr.fleet.give(c.kind, c.own); } for (const o of aboard.folk) drop(o.w); aboard.folk.length = 0; prep = null; }
  /** Nobody looks and nobody is near: only the clock goes on. */
  function sleep() { if (trip) { trip.cancel(); trip = null; } for (const c of aboard.cars.slice()) if (c.mine) unstow(c); unload(); for (const c of moving) if (c.ferry && !c.gone) c.leave(); moving.length = 0; for (const c of queue) if (!c.gone) c.leave(); queue.length = 0; for (const q of folk) drop(q.w); folk.length = 0; }
  function begin(p, from = 0) { phase = p; t = from; go(p === 'quay' ? 'land' : ''); if (p === 'away') { unload(); gull?.stop(); gull = null; S.group.visible = wake.root.visible = false; sent = called = 0; } if (p === 'in') S.moor(false); if (p === 'out') { if (!awake) { S.moor(false); setRamp(0); setGate(0); } else ctx.gulls?.scare?.({ x: 45, z: 20.3 }, 7); } }
  /** People and cars for the next one, spread over the time before it lands. */
  function invite() {
    if (trip) return;      // (the next one is his)
    const l = left(); if (sent < 2 && l < F.lane.call[sent] && callCar()) sent++;
    if (called < due && l < 58 - called * 12 && waiter(called)) called++;
  }

  function quay(dt) {
    stepT += dt; const cars = aboard.cars.filter((c) => c.off), out = aboard.folk.filter((o) => o.off), last = moving[moving.length - 1];
    switch (step) {
      case 'land': if (stepT > 0.45 && !hand.playing && handT < 90) { ropes(); handT = 99; } if (stepT > 1.1) { S.moor(true); handT = 2; go('down'); } break;
      case 'down': if (clear(dt, F.ramp)) { if (!ramp) ctx.sfxAt('gate', { x: 50, z: 20 }); setRamp(ramp + dt / RAMP_T); if (ramp >= 1) go('off'); } break;
      case 'off':      // first off: the cars one behind the other, then the people
        if (cars.length) { if (!last || last.pos.z < 17.9) driveOff(cars[0]); } else if (!moving.length) { const o = out.find((q) => !q.going); if (o && stepT > 0.4) { stepT = 0.4 - rand(0.75, 1.2); walkOff(o); } else if (!out.length) go('open'); } break;
      case 'open': setGate(gate + dt / GATE_T); if (gate >= 1) go('on'); break;      // (it swings up: whoever leans on it is in nobody's way)
      case 'on': {      // then on: the cars, then whoever waits on foot
        const c = queue[0], busy = moving.length > 0, i = [0, 1].find((n) => !aboard.cars.some((q) => q.slot === n) && !moving.some((q) => q.slot === n)), late = trip ? trip.aboard : t > F.quay - SHUT;
        const mine = trip && !busy && !(c && c.waits1) && !folk.some((o) => o.go || o.there) ? trip.next() : null; if (mine) { mine.rolls = true; goAboard(mine, mine.slotFor === 0 && aboard.cars.some((q) => q.slot === 0) ? 1 : mine.slotFor); break; }
        if (c?.waits1 && i !== undefined && !late && (!last || last.pos.x < 50)) { queue.shift(); goAboard(c, i); }
        else if (!busy && !(c && !late && c.waits1)) { const q = folk.find((o) => o.there && !o.go); if (q && stepT > 0.5) { stepT = 0.5 - rand(0.8, 1.3); walkOn(q); } }
        if (!trip && called === due && t > 30 && t < F.quay - 30) { called++; if (!waiter(3, true)) called--; }      // (one of them is always late, and runs)
        if (late && !busy && !aboard.folk.some((o) => o.coming) && !folk.some((o) => o.go || (o.there && t < F.quay && !trip))) go('shut'); break;
      }
      case 'shut':
        if (gate > 0) { if (clear(dt, LINE, 0.12)) setGate(gate - dt / GATE_T); else setGate(Math.min(1, gate + dt / GATE_T)); break; }
        if (ramp > 0) { if (ramp < 1 || clear(dt, F.ramp)) { if (ramp >= 1) ctx.sfxAt('gate', { x: 50, z: 20 }); setRamp(ramp - dt / RAMP_T); } break; }
        if (stepT < 1) break; if (handT < 90) { ropes(); handT = 99; } S.moor(false); if (stepT > 1.6) { ctx.sfxAt('ferry', { x: 45, z: 20.3 }); wave(3); handT = 6; if (trip?.aboard) { const B = trip; trip = null; for (const o of aboard.folk.slice()) if (o.coming) { aboard.folk.splice(aboard.folk.indexOf(o), 1); drop(o.w); } B.start(); break; } begin('out'); } break;
    }
  }
  /** The player came while it lies there: everything is as it would be in the middle of its stay. */
  function wakeUp() {
    due = Math.round(rand(...F.people.on)) - 1; const load = () => { for (const i of [0, 1]) if (!S.group.visible && Math.random() < 0.85) { const kind = kindBeside(aboard.cars[0]?.kind); stow(tr.fleet.take(kind), kind, i, false); } };
    if (phase === 'out' && t < 3) load(); if (phase === 'quay') { S.moor(true); prep = { n: 99 }; load(); if (t < F.quay - SHUT - 4) { setRamp(1); setGate(1); go('on'); called = 0; sent = 2; while (called < due && !ctx.near(at(51, 17), 2) && waiter(called)) called++; } else { setRamp(0); setGate(0); go('shut'); } } else { setRamp(0); setGate(0); } }

  // ---------------------------------------------------------------- the sign, the camera
  let text = '', textT = 0;
  function sign(dt) { if ((textT -= dt) > 0) return; textT = 0.5; const l = left(), s = phase === 'quay' ? (step === 'shut' || t > F.quay - SHUT ? 'DEPARTING' : step === 'on' ? 'BOARDING' : 'ARRIVED') : phase === 'out' ? 'BON VOYAGE' : l > 40 ? `IN ${Math.ceil(l / 60)} MIN` : 'ARRIVING'; if (s !== text) { text = s; terminal()?.setNext?.(s); } }
  /** On the square he sees the ship: the picture moves over towards it and draws back, as far as he stays in it himself. Without a ship it rests on the water before the berth. */
  const eye = { x: 0, z: 0, k: 0, far: 0 };
  function look(dt) {
    const L = F.look, p = pl.pos, on = pl.onFoot && p.x > (trip ? 42 : L.minX) && p.z > L.minZ && !ctx.fishing?.busy; if (!on) { if (looks) { looks = false; if (pl.onFoot) ctx.cam.lead(0, 0, 1); engine.setCameraBounds({ ...TOWN.camClamp }); } return; }
    if (!looks) { looks = true; eye.x = eye.z = eye.k = eye.far = 0; engine.setCameraBounds({ ...TOWN.camClamp, maxZ: L.maxZ }); }
    const there = phase !== 'away' && awake && S.group.position.z < 42, k = (eye.k += ((there ? 1 : 0) - eye.k) * damp(1.2, dt)), q = there ? S.group.position : D, e = damp(2.5, dt);
    // (while it turns before the quay it is farthest away: as long as he stands still the picture goes over as far as it can without losing him)
    const turns = there && phase === 'in' && t > L.turn[0] && t < L.turn[1] && !(pl.speed > 0.3) && p.x > 52, T = (eye.far += ((turns ? 1 : 0) - eye.far) * damp(turns ? 0.9 : 1.6, dt));
    eye.x += (clamp((q.x - p.x) * (0.62 + 0.38 * T), -L.side[0] - (L.side[1] - L.side[0]) * k - (L.side[2] - L.side[1]) * T, 0) - eye.x) * e; eye.z += (clamp((q.z - 4 - p.z) * 0.6, -4, L.down * k) - eye.z) * e; ctx.cam.lead(eye.x, eye.z, L.zoom[0] + (L.zoom[1] - L.zoom[0]) * k + (L.zoom[2] - L.zoom[1]) * T);
  }

  // ---------------------------------------------------------------- the system
  const sys = {
    /** He has the ticket and wants to go: the next one is his, and it comes soon. false: he is on his way already. */
    board() {
      if (trip || sailing() || !townOpen()) return false; make(); if (phase === 'away') { begin('in'); t = 6.5; prep = { n: 99 }; ctx.sfxAt('farHorn', { x: 44, z: 27 }); }
      trip = createBoarding(ctx, lend); if (phase === 'quay' && step === 'shut') go('down'); return true;
    },
    get trip() { return trip; },
    get phase() { return phase; }, get step() { return step; }, get t() { return t; }, get ship() { return S; }, get ramp() { return ramp; }, get gate() { return gate; }, aboard, queue, folk, moving,
    state: () => ({ phase, step, t: +t.toFixed(1), left: +left().toFixed(0), awake, ramp: +ramp.toFixed(2), gate: +gate.toFixed(2), queue: queue.length, waiting: folk.length, cars: aboard.cars.map((c) => (c.off ? 'off' : 'on')).join(), people: aboard.folk.length, moving: moving.length, blockT: +blockT.toFixed(1), text }),
    /** (dev, checks) straight to the beginning of a part. */
    skip(p) { make(); sleep(); sent = called = 0; due = Math.round(rand(...F.people.on)) - 1; setGate(0); setRamp(0); S.moor(false); if (p === 'quay') { begin('in', IN.time - 0.2); } else begin(p, 0); if (p === 'out') prep = { n: 99 }; return sys.state(); },
    update(dt, time) {
      const V = sailing(); if (V && dt > 0) { V.update(ctx, dt); return; }      // (he is at sea: everything else about the ferry rests)
      if (!townOpen() || !(dt > 0)) return; if (!opened) { opened = true; setGate(0); }
      t += dt * (trip && phase !== 'quay' ? (phase === 'in' ? 1.35 : 2) : 1); if (trip && phase === 'away') { begin('in'); t = 6.5; prep = { n: 99 }; } if (phase === 'away' && t >= F.away) { begin('in'); if (awake) ctx.sfxAt('farHorn', { x: 44, z: 27 }); }
      const p = me(), was = awake; awake = ctx.near(at(46, 20), 9) || Math.hypot(p.x - 50, p.z - 19) < F.reach; if (awake !== was) { if (awake) wakeUp(); else if (!moving.some((c) => ctx.near(c.pos, 3))) sleep(); else awake = true; }
      if (phase === 'in' && t >= IN.time) { begin('quay'); if (awake) ctx.sfxAt('ferry-in', { x: 47, z: 20.3 }); } if (phase === 'out' && t >= Math.min(OUT.time, 24)) begin('away');
      if (!awake) { if (phase === 'quay' && t > F.quay) begin('out'); if (S.group.visible) S.group.visible = wake.root.visible = false; if (looks) look(dt); return; }
      if (phase !== 'away') sail(dt, time);
      // (the horn has sent some of them up: one that is in the air near the ship goes along; none is taken from its perch)
      if (phase === 'out' && !gull && t > 1.5 && t < 11) { const G = ctx.gulls, a = G?.list?.find((g) => g.state === 'air'); if (a && Math.hypot(a.pos.x - S.group.position.x, a.pos.z - S.group.position.z) < 16) gull = G.follow(S.group, { back: 5.5, up: 4.6 }); } if ((phase === 'away' && left() < 62) || phase === 'in') { if (!prep || prep.n < 2 + prep.people) prepare(dt); invite(); }
      if (trip) { trip.update(dt); trip.lift(); if (Math.hypot(p.x - 51, p.z - 19) > F.reach - 4 && !trip.aboard) { trip.cancel(); trip = null; for (const c of aboard.cars.slice()) if (c.mine) unstow(c); } }
      if (phase === 'quay') quay(dt); if (sailing()) return; drives(dt); sign(dt); look(dt);
    },
    dispose() { off(); if (sailing()?.ship === S) { aboard.cars.length = 0; for (const o of aboard.folk) drop(o.w); aboard.folk.length = 0; S = wake = null; } sleep(); gull?.stop(); if (looks) { looks = false; ctx.cam?.lead(0, 0, 1); } if (S) { detach(S.group); wake.dispose(); detach(wake.root); } },
  };
  /** What the boarding needs of the ship. */
  const lend = { room: () => aboard.cars.filter((c) => !c.off).length + queue.length + moving.filter((c) => c.ferry !== 'off').length < 2, quiet: () => !queue.some((c) => !c.gone) && !folk.some((o) => o.go || o.there) && !aboard.folk.some((o) => o.coming), ship: () => S, wake: () => wake, hand: () => hand, phase: () => phase, step: () => step, ramp: () => ramp, aboard, moving, ride, height, warm(g) { try { S.group.parent.add(g); g.visible = true; engine.renderer?.compile?.(g, engine.camera, engine.scene); } catch { /* (then with the first picture) */ } g.removeFromParent(); } };
  /** One picture from somewhere else, 8 x 8 pixels in the corner of the frame that is drawn right after it: only so that everything there is known. */
  let spy = null;
  lend.look = (x, z, tx, tz, far, dry = false) => {
    const r = engine.renderer; if (!r?.setViewport || !r.getSize) return; const size = r.getSize(new Vector2()), auto = r.shadowMap.autoUpdate; spy ||= engine.camera.clone(); spy.fov = 30; spy.aspect = 0.5; spy.far = far; spy.updateProjectionMatrix(); spy.position.set(x, 5, z); spy.lookAt(tx, 2, tz); spy.updateMatrixWorld(true); if (dry) { engine.dryLook?.(spy); return; }
    r.shadowMap.autoUpdate = false; r.setViewport(0, 0, 8, 8); try { r.render(engine.scene, spy); } finally { r.setViewport(0, 0, size.x, size.y); r.shadowMap.autoUpdate = auto; }
  };
  const off = events.on('town:opened', () => { phase = 'away'; t = F.away - F.first; });
  make(); setRamp(0);      // (behind the title screen, also while the town is still closed: no pause when it opens)
  if (townOpen()) { phase = 'quay'; t = 34; step = 'on'; }      // (a loaded town: it lies at the quay)
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.ferry = (p) => (p ? sys.skip(p) : sys.state()); });
  return sys;
}, { after: 'stops' });
