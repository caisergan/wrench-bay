// Quick-Fit Express (TOWN.md 4.12). The till earns alone (business.js); cars come in, go up, get four new wheels from the crew, come down and leave, slowly and
// always; and there is one toy: THE PIT STOP. When a car has just come up in bay 0 and the player is there, the chequered mat lights up. Step on it and the
// stopwatch on the wall runs: the crew takes the front, the player the back. Old wheel off, a new one from the tyres, on, nuts tight, other side. No place has
// to be hit exactly (the hands do the rest), no grip takes longer than half a second. Bronze, silver, gold and the own record; slower is fine as well.
//   ctx.quickfit   { live, bays, crew, till, counts, best, run: { t, step } | null, goal: { key, x, z, near } where the player should go now (bots, guide) }
import * as THREE from 'three';
import * as M from '../models/index.js';
import { QUICKFIT as Q } from '../config.js';
import { state, addCash, averagePayout, save } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { registerPropertySystem } from './registry.js';
import { createTill } from './business.js';
import { Passer, crowdOf } from './crowd.js';
import { createPlaceGuide } from './place-guide.js';
import { ZONES } from './guide-steps.js';
import { hop, popIn } from './tween.js';
import { act } from './moods.js';
import { Tag, angleDiff, clamp, damp, detach, fmt, onMat, rand } from './util.js';

const DECK = 0.08, C = Q.crew, H = Q.hand, REAR = [3, 2], NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' }, _v = new THREE.Vector3(), _w = new THREE.Vector3();
const west = (i) => i % 2 === 1;                        // wheels as car.setWheel: 0 front right, 1 front left, 2 rear right, 3 rear left; the cars stand nose north, so left is west

/** One of the crew: works off a list of wheels, on their side of the car. */
class Fitter extends Passer {
  constructor(ctx, i) { super(ctx, M.createCharacter(M.pitCrewLook(i % 2)), C.walk); this.i = i; this.bay = i >> 1; this.west = i % 2 === 0; this.jobs = []; this.state = 'home'; this.t = 0; this.wheel = null; }
  walk(to, yaw) { this.setPath(to); this.idleYaw = yaw; }
}

registerPropertySystem('quickfit', (ctx, prop) => {
  const till = createTill(ctx, 'quickfit'), root = ctx.root, pl = ctx.player, bays = [], crew = [], board = M.createStopwatchBoard(), mat = M.createPitMat(Q.mat.size), mark = new Tag({ text: '', kind: 'job' }, 0), saved = (state.town.pit ||= {});
  mark.setJobs([{ type: 'tire', state: 'need' }]); mark.setVisible(false); mat.group.position.set(Q.mat.x, 0, Q.mat.z); root.add(mat.group); board.setRecord(saved.best ?? null);
  let level = prop.level, G = null, live = false, comeT = 0, run = null, glow = 0, full = 0, showT = 0, next = 0; const counts = { cars: 0, runs: 0, gold: 0, silver: 0, bronze: 0, none: 0, left: 0, tips: 0, off: 0, swap: 0, on: 0 };

  function plan() {
    G = prop.building; G.board.add(board.group); const n = G.bays.length;
    while (bays.length < n) bays.push({ i: bays.length, x: G.bays[bays.length].x, z: G.bays[bays.length].z, v: null });
    while (crew.length < n * 2) { const m = new Fitter(ctx, crew.length); crew.push(m); if (live) enter(m); }
    for (const b of bays) if (b.v && ['up', 'offer', 'race', 'work'].includes(b.v.state)) { G.setBusy(b.i, true, { rise: Q.rise, car: b.v.car.model, gun: null }); for (let k = 0; k < 80; k++) G.update(0.05); }
  }
  const rate = (v) => Q.pace[level - 1] * (v?.state === 'race' ? C.race : 1);
  const home = (m) => ({ x: bays[m.bay].x + [-1.45, 1.35, -1.15, 1.4][m.i], z: m.i === 2 ? 0.75 : 1.2, yaw: 0 });
  function enter(m) { const h = home(m); root.add(m.group); m.pos.set(h.x, 0, h.z); m.enter(); m.walk([h], 0); m.state = 'home'; m.jobs = []; }

  // ---------------------------------------------------------------- wheels
  /** Where one stands to work at wheel i of the car in a bay; yaw = towards it. */
  function spot(v, i, out = {}) { v.car.model.wheelSpot(i, _v); const s = west(i) ? -1 : 1; out.x = _v.x + s * (M.WHEEL_REACH + 0.02); out.z = _v.z; out.y = _v.y; out.yaw = (-s * Math.PI) / 2; return out; }
  const wheelR = (v) => v.car.model.dims.wheelR;
  /** Hands on the old wheel: it comes off at the touch and is in the arms from then on. */
  function takeOff(ch, v, i, sec) { const w = M.createLooseWheel(v.car.model, i, { worn: true }), speed = 0.95 / sec; ch.setCarrying(true, { grip: 'wheel', wide: w.r }); ch.play('wheelOff', { height: spot(v, i).y, wide: w.r, speed }); return { w, i, at: 0.26 / speed, on: false }; }
  function putOn(ch, v, i, w, sec) { const speed = 0.95 / sec; ch.play('wheelOn', { height: spot(v, i).y, wide: w.r, speed }); return { w, i, at: 0.46 / speed }; }
  /** The old wheel flies over to the tyres and is gone behind them, a new one is in the arms. */
  function swap(ch, w, mine) {
    const g = w.group; g.updateWorldMatrix(true, false); g.getWorldPosition(_v); const from = _v.clone(); root.add(g); g.position.copy(from); hop(g, from, (o) => o.set(Q.rack.x - 0.1, 0.35, Q.rack.z + 0.75), { duration: 0.3, height: 0.5, scaleFrom: 1, scaleTo: 0.55, onComplete: () => { ctx.sfxAt('wheel-drop', g.position, mine); w.dispose(); } });
  }
  function fresh(ch, v, i) { const w = M.createLooseWheel(v.car.model, i); w.carry(ch.carryAnchor); popIn(w.group, 1, 0.2); return w; }
  const drop = (ch, w) => { w?.dispose(); ch.setCarrying(false); };

  // ---------------------------------------------------------------- cars
  const moving = () => bays.some((b) => b.v && (b.v.state === 'come' || b.v.state === 'leave'));
  function come(b, there = false) {
    const W = Q.ways[b.i], v = { bay: b, state: 'come', t: 0, off: new Set(), left: new Set([0, 1, 2, 3]), clock: 0 };
    v.car = ctx.traffic?.visit('quickfit', { there, inn: there ? [{ x: b.x, z: b.z + 3.4 }, { x: b.x, z: b.z }] : W.inn, away: W.away, onStop: (c, leg) => { v.t = 0; if (leg === 0) { v.state = 'up'; G.setBusy(b.i, true, { rise: Q.rise, car: c.model, gun: null }); ctx.sfxAt('lift', c.pos); } }, onGone: () => {} });
    if (!v.car) return false; b.v = v; return true;
  }
  /** Finished: down, the money, and off. */
  function finish(v) { v.state = 'down'; v.t = 0; G.setBusy(v.bay.i, false); counts.cars++; }
  function toCrew(v) {
    v.state = 'work'; v.t = 0; for (const m of crew) if (m.bay === v.bay.i) for (const i of m.west ? [1, 3] : [0, 2]) if (v.left.has(i) && !m.jobs.includes(i) && m.wheel?.i !== i) m.jobs.push(i);
  }
  function carUpdate(b, dt) {
    const v = b.v; if (!v) return; v.t += dt; const c = v.car, h = G.liftHeight(b.i);
    c.pos.y = v.state === 'come' || v.state === 'leave' ? DECK * clamp(1.6 - (c.pos.z - b.z) * 0.9, 0, 1) * (Math.abs(c.pos.x - b.x) < 0.5 ? 1 : 0) : DECK + h;
    switch (v.state) {
      case 'up': if (v.t > 0.5 && h > Q.rise + 0.05) { if (b.i === 0 && here()) { v.state = 'offer'; v.t = 0; ctx.sfxAt('pit-ready', mat.group.position); } else toCrew(v); } break;
      case 'offer': if (!here() || v.t > Q.offer) toCrew(v); break;
      case 'race': v.clock += dt; if (!v.left.size) over(v); break;
      case 'work': if (!v.left.size) finish(v); break;
      case 'down': if (h < 0.01 && v.t > 0.4) { v.state = 'ready'; v.t = 0; till.pay(_w.set(c.pos.x, 1.2, c.pos.z).clone()); } break;
      case 'ready': if (v.t > 0.35 && !moving() && c.go()) { v.state = 'leave'; v.t = 0; } break;
      case 'leave':
        if (c.leg === 1 && c.stopped && v.t > 0.3) { c.go(); if (v.band === 'gold') { v.spin = 0.7; } }
        if (v.spin > 0) { v.spin -= dt; if (Math.floor(v.spin * 12) !== Math.floor((v.spin + dt) * 12)) for (const i of [2, 3]) ctx.fx.dust(v.car.model.wheelSpot(i, _v).setY(0.05).clone()); }
        if (c.gone || c.pos.z > 11.6) b.v = null; break;
    }
  }

  // ---------------------------------------------------------------- the crew
  function fit(m, dt) {
    const v = bays[m.bay].v, there = m.step(dt), k = rate(v), i = m.job; m.speed = C.walk * k; m.t -= dt * k;
    const go = (to, yaw, st) => { act(m, null); m.walk(to, yaw); m.state = st; }, S = () => spot(v, i), facing = () => there && Math.abs(angleDiff(m.yaw, m.idleYaw)) < 0.25;
    const x = bays[m.bay].x, rack = m.bay ? [{ x: x + (m.west ? -1.25 : 1.35), z: 5.5 }, { x: x - 1.3, z: 5.6 }, { x: 53.4, z: 5.0 - m.i * 0.1 }] : m.west ? [{ x: 53.35, z: 4.15 }] : i === 0 ? [{ x: x + 1.25, z: 0.95 }, { x: x - 1.3, z: 0.95 }, { x: 53.35, z: 3.7 }] : [{ x: x + 1.25, z: 5.3 }, { x: x - 1.2, z: 5.3 }, { x: 53.4, z: 5.2 }];
    if (!v && m.state !== 'home') { drop(m.ch, m.wheel?.w); m.wheel = null; m.jobs = []; const h = home(m); go([h], 0, 'home'); return; }
    switch (m.state) {
      case 'home':
        if (m.jobs.length && v) { m.job = m.jobs.shift(); const s = spot(v, m.job); if (v.off.has(m.job)) { m.wheel = null; go([{ ...s }], s.yaw, 'toHub'); m.state = 'bare'; } else go([{ ...s }], s.yaw, 'toHub'); break; }
        if (there && !m.cheer) act(m, v?.state === 'race' ? 'attention' : 'wait'); break;
      case 'bare': go(rack, -Math.PI / 2, 'toRack'); break;                         // the boss has had this wheel off already
      case 'toHub': if (facing()) { m.wheel = takeOff(m.ch, v, i, C.off / k); m.state = 'off'; m.t = C.off; m.u = 0; } break;
      case 'off': m.u += dt; if (!m.wheel.on && m.u >= m.wheel.at) { m.wheel.on = true; v.off.add(i); v.car.model.setWheel(i, false); m.wheel.w.carry(m.ch.carryAnchor); ctx.sfxAt('wheel-off', m.pos); } if (m.t <= 0) go(rack, -Math.PI / 2, 'toRack'); break;
      case 'toRack': if (there) { if (m.wheel) swap(m.ch, m.wheel.w, false); else m.ch.setCarrying(true, { grip: 'wheel', wide: wheelR(v) }); m.wheel = null; m.state = 'swap'; m.t = C.swap; } break;
      case 'swap': if (m.t <= 0) { m.wheel = { w: fresh(m.ch, v, i), i }; const s = S(); go([...rack.slice(0, -1).reverse(), { ...s }], s.yaw, 'back'); } break;
      case 'back': if (facing()) { m.wheel = putOn(m.ch, v, i, m.wheel.w, C.on / k); m.state = 'on'; m.t = C.on; m.u = 0; } break;
      case 'on': m.u += dt; if (m.wheel && m.u >= m.wheel.at) { v.off.delete(i); v.car.model.setWheel(i, true); drop(m.ch, m.wheel.w); m.wheel = null; ctx.sfxAt('wheel-on', m.pos); } if (m.t <= 0) { act(m, 'tyre', { height: S().y }); G.setGun(m.bay, i); ctx.sfxAt('pit-gun', m.pos); m.state = 'gun'; m.t = C.gun; } break;
      case 'gun': if (m.t <= 0) { act(m, null); G.setGun(m.bay, null); v.left.delete(i); m.job = null; m.state = 'home'; if (!m.jobs.length) { const h = home(m); go([h], 0, 'home'); } } break;
    }
    if (m.cheer > 0 && (m.cheer -= dt) <= 0) m.cheer = 0;
  }

  // ---------------------------------------------------------------- the pit stop
  const here = () => pl.onFoot && Math.hypot(pl.pos.x - Q.mid.x, pl.pos.z - Q.mid.z) < Q.near;
  function begin(v) {
    v.state = 'race'; v.clock = 0; run = { v, step: 'hub', i: null, t: 0, wheel: null, done: 0 }; counts.runs++; board.setBand(null); showT = 0; ctx.sfxAt('pit-go', pl.pos, true); events.emit('quickfit:go', {});
    for (const m of crew) if (m.bay === 0) m.jobs = [m.west ? 1 : 0];
  }
  /** Which of the back wheels next: the one in the hands, else the nearer one. */
  function target() { if (run.i !== null) return run.i; let b = null, d = 1e9; for (const i of REAR) if (run.v.left.has(i)) { const s = spot(run.v, i), e = Math.hypot(s.x - pl.pos.x, s.z - pl.pos.z); if (e < d) { d = e; b = i; } } return b; }
  const lock = (s) => { pl.hold = { x: s.x, z: s.z, yaw: s.yaw }; };
  function race(dt) {
    const v = run.v, ch = pl.ch; if (!pl.onFoot || Math.hypot(pl.pos.x - Q.mid.x, pl.pos.z - Q.mid.z) > Q.near + 2.5 || (run.t > 12 && pl.speed < 0.3)) { leave(); return; }      // (gone, or has thought better of it)
    run.t += dt; const i = target();
    switch (run.step) {
      case 'hub': { if (i === null) break; const s = spot(v, i); if (Math.hypot(s.x - pl.pos.x, s.z - pl.pos.z) < Q.reach) { run.i = i; run.wheel = takeOff(ch, v, i, H.off + 0.08); run.step = 'off'; run.t = 0; lock(s); } break; }
      case 'off': lock(spot(v, i)); if (!run.wheel.on && run.t >= run.wheel.at) { run.wheel.on = true; v.off.add(i); v.car.model.setWheel(i, false); run.wheel.w.carry(ch.carryAnchor); ctx.sfxAt('wheel-off', pl.pos, true); counts.off++; } if (run.t >= H.off && run.wheel.on) { run.step = 'rack'; run.t = 0; } break;
      case 'rack': if (Math.hypot(Q.rack.x - pl.pos.x, Q.rack.z - pl.pos.z) < Q.rack.reach) { swap(ch, run.wheel.w, true); run.wheel = null; run.step = 'swap'; run.t = 0; counts.swap++; } break;
      case 'swap': if (run.t >= H.swap) { run.wheel = { w: fresh(ch, v, i) }; run.step = 'back'; run.t = 0; } break;
      case 'back': { const s = spot(v, i); if (Math.hypot(s.x - pl.pos.x, s.z - pl.pos.z) < Q.reach) { run.wheel = putOn(ch, v, i, run.wheel.w, H.on + 0.08); run.step = 'on'; run.t = 0; lock(s); } break; }
      case 'on': lock(spot(v, i)); if (run.wheel && run.t >= run.wheel.at) { v.off.delete(i); v.car.model.setWheel(i, true); drop(ch, run.wheel.w); run.wheel = null; ctx.sfxAt('wheel-on', pl.pos, true); counts.on++; } if (run.t >= H.on && !run.wheel) { run.step = 'gun'; run.t = 0; act(pl, 'tyre', { height: spot(v, i).y }); G.setGun(0, i); ctx.sfxAt('pit-gun', pl.pos, true); } break;
      case 'gun': lock(spot(v, i)); if (run.t >= H.gun) { act(pl, null); G.setGun(0, null); v.left.delete(i); run.i = null; run.done++; run.step = 'hub'; run.t = 0; } break;
    }
  }
  /** All four are on: the time stands. */
  function over(v) {
    const t = Math.round(v.clock * 10) / 10, band = t <= Q.bands.gold ? 'gold' : t <= Q.bands.silver ? 'silver' : t <= Q.bands.bronze ? 'bronze' : 'none', record = !saved.best || t < saved.best; run = null; act(pl, null); counts[band]++; v.band = band;
    board.setTime(t); board.setBand(band === 'none' ? null : band); showT = 14; ctx.sfxAt('pit-done', pl.pos, true, { band: { gold: 3, silver: 2, bronze: 1, none: 1 }[band] });
    const at = { x: pl.pos.x, y: 2.5, z: pl.pos.z }; ui.floatText(at, band === 'none' ? `${t.toFixed(1)} s` : `${NAMES[band]}! ${t.toFixed(1)} s`, 'good');
    if (record) { saved.best = t; save(); board.setRecord(t); board.flash(); ctx.sfxAt('pit-record', pl.pos, true, null); if (counts.runs > 1 || band !== 'none') ctx.fx.confetti(pl.pos); }
    const tip = Math.max(1, Math.round(averagePayout() * Q.tip[band])); counts.tips += tip; const n = band === 'gold' ? 4 : band === 'none' ? 1 : 2;
    for (let j = 0; j < n; j++) { const b = M.createCashStack(), from = v.car.pos.clone(); from.y = 1.3; root.add(b); b.position.copy(from); b.visible = !j; hop(b, from, (o) => { b.visible = true; o.copy(pl.pos); o.y += 1; return o; }, { delay: 0.1 + j * 0.07, duration: 0.36, height: 0.8, scaleFrom: 0.8, scaleTo: 0.35, onComplete: () => { detach(b); if (j === n - 1) { const q = pl.pos.clone(); q.y += 1.8; addCash(tip, q); ui.floatText(q, '+$' + fmt(tip), 'cash'); ctx.sfxAt('tip', pl.pos, true); } } }); }
    for (const m of crew) if (m.bay === 0) { m.cheer = 1.8; act(m, null); m.ch.play(band === 'gold' ? 'capToss' : 'nod', { speed: 0.94 + 0.08 * m.i }); }
    if (band === 'gold') pl.ch.cheer?.(); events.emit('quickfit:pitstop', { band, time: t, record }); finish(v);
  }
  /** The player walks off in the middle: no harm, the crew does the rest. */
  function leave() { const v = run.v; if (run.wheel) drop(pl.ch, run.wheel.w); else pl.ch.setCarrying(pl.stack.count > 0); act(pl, null); G.setGun(0, null); run = null; counts.left++; board.setTime(null); toCrew(v); }

  function toy(dt) {
    const v = bays[0].v; if (run) race(dt);
    const offer = !run && v?.state === 'offer', want = offer ? 0.62 + 0.38 * Math.sin(v.t * 6) : run && run.v.clock < 0.4 ? 1 : 0; glow += (want - glow) * damp(12, dt); mat.setGlow(glow);
    if (offer && pl.onFoot && onMat(pl.pos, Q.mat, { w: Q.mat.size, d: Q.mat.size }, 0.1)) { if (!pl.stack.count) begin(v); else if ((full -= dt) <= 0) { full = 8; ui.floatText({ x: pl.pos.x, y: 2, z: pl.pos.z }, 'Hands full', 'good'); } }
    if (run) board.setTime(Math.floor(run.v.clock * 10) / 10); else if (showT > 0 && (showT -= dt) <= 0) { board.setTime(null); board.setBand(null); }
    const g = run && sys.goal, on = !!g && g.key !== 'busy'; mark.setVisible(on); if (on) mark.place(g.key === 'rack' ? Q.rack.x + 0.3 : g.x, g.key === 'rack' ? 1.75 : 1.5, g.key === 'rack' ? Q.rack.z : g.z); board.update(dt);
  }

  // ---------------------------------------------------------------- there or not
  const mid = () => _w.set(Q.mid.x, 0, Q.mid.z);
  function start() { live = true; comeT = 1; for (const m of crew) enter(m); if (!ctx.near(mid(), 3)) for (const b of bays) if (!b.v) come(b, true); }
  function sleep() {
    live = false; till.flush(); if (run) leave(); for (const b of bays) { if (b.v && b.v.state !== 'leave') b.v.car.remove(); else if (b.v) { const c = b.v.car, on = () => { if (c.leg + 1 < c.legs.length) c.go(); }; c.o.onStop = on; if (c.stopped) on(); }      // (who is on their way out turns round by themselves now)
      G.setBusy(b.i, false); G.setGun(b.i, null); b.v = null; }
    for (const m of crew) { drop(m.ch, m.wheel?.w); m.wheel = null; m.jobs = []; m.state = 'home'; act(m, null); m.exit(); detach(m.group); } mark.setVisible(false); mat.setGlow(0); board.setTime(null); board.setBand(null);
  }
  plan();
  const seen = (k) => () => counts[k] > 0, at = (key, icon, zone, up) => () => { const g = sys.goal; return g && g.key === key ? { x: g.x, z: g.z, icon, zone, up } : null; };
  const guide = createPlaceGuide(ctx, { id: 'quickfit', mid: Q.mid, busy: () => !!run, steps: [
    { key: 'mat', say: 'Pit stop! Step on the mat: the crew takes the front, you the back', done: seen('runs'), at: () => (!pl.stack.count && bays[0].v?.state === 'offer' ? { x: Q.mat.x, z: Q.mat.z, icon: 'flag', zone: { w: Q.mat.size, d: Q.mat.size, r: 0.16 } } : null) },
    { key: 'off', say: 'Old wheel off: just walk up to it', done: seen('off'), at: at('hub', 'tire', ZONES.spot) },
    { key: 'swap', say: 'Get a new one from the tyres', done: seen('swap'), at: at('rack', 'tire', ZONES.spot) },
    { key: 'on', say: 'And on with it. Then the other side!', done: seen('on'), at: at('back', 'tire', ZONES.spot) }] });

  const sys = {
    till, counts, crew, bays, board, get live() { return live; }, get best() { return saved.best ?? null; }, get run() { return run && { t: run.v.clock, step: run.step, i: run.i }; },
    get goal() {
      if (!run) return bays[0].v?.state === 'offer' ? { key: 'mat', x: Q.mat.x, z: Q.mat.z, near: 0.3 } : null;
      if (run.step === 'rack') return { key: 'rack', x: Q.rack.x + 1.3, z: Q.rack.z - 0.1, near: 0.25 }; const i = target();
      if (i === null || run.step === 'off' || run.step === 'on' || run.step === 'gun' || run.step === 'swap') return i === null ? null : { key: 'busy', x: pl.pos.x, z: pl.pos.z, near: 9 }; return { key: run.step, ...spot(run.v, i), near: 0.3 };
    },
    onLevel(l) { level = l; plan(); },
    update(dt, t) {
      const p = (pl.vehicle || pl.car || pl).pos, d = Math.hypot(p.x - Q.mid.x, p.z - Q.mid.z);
      if (!live && d < Q.live && ctx.traffic) start(); else if (live && d > Q.live + 4 && !ctx.near(mid(), 7) && !bays.some((b) => b.v?.car && ctx.near(b.v.car.pos, 3))) sleep();
      if (live) {
        crowdOf(ctx).player(dt, t);
        if ((comeT -= dt) <= 0) { comeT = 0.4; const kerb = ctx.rescue?.calls?.some((c) => c.spot?.id === 'h7' || c.spot?.id === 'h4'), b = [bays[0], bays[1]].find((q) => q && !q.v); if (b && !kerb && !moving() && !run && (next -= 0.4) <= 0 && come(b)) next = rand(0, 1.2); }
        for (const b of bays) carUpdate(b, dt); G.update(dt); for (const m of crew) fit(m, dt); toy(dt);
      }
      till.update(dt, live); guide.update(dt);
    },
    dispose() { if (run) leave(); live = false; till.dispose(); guide.dispose(); mark.remove(); board.dispose(); mat.dispose(); for (const b of bays) b.v?.car.remove(); for (const m of crew) { m.exit(); detach(m.group); } },
  };
  ctx.quickfit = sys; ctx.guide.toys.push(() => !!run);
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.quickfit = () => ({ live, best: saved.best ?? null, ...counts, till: till.amount, bays: bays.map((b) => b.v && [b.v.state, +b.v.t.toFixed(1), [...b.v.left].join('')]), crew: crew.map((m) => m.state), run: sys.run, goal: sys.goal?.key }); });
  return sys;
});
