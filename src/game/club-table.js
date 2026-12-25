// The turntable of the Platinum Club: the second half of a car's visit (club.js). One car at a time:
//   back    the doorman backs it off the lift and gets out
//   polish  the cloth: the side somebody stands at goes from dull to mirror while they walk along it (polish.js). The detailer does it too, but
//           leaves the last side to the boss when the car has its other two stars. Nobody there: after VIP.polishWait it is good enough
//   show    the stars are settled; it turns, all the way round if all three are there; the owner comes down the carpet and looks
//   bye     delight and a bow, or a friendly nod; the money goes from their hand into yours, or onto the tray on their way when you are not there;
//           they get in and drive off by the exit
import * as THREE from 'three';
import * as M from '../models/index.js';
import { VIP, TOWN, PLAYER } from '../config.js';
import { addCash } from '../core/state.js';
import { ui } from '../ui/index.js';
import { createPolishArcs, createSweep } from '../models/special/club.js';
import { Doorman } from './club-staff.js';
import { onGoodbye } from './club.js';
import { HAND } from './getin.js';
import { Glints, panelAt, stepUp } from './polish.js';
import { hands } from './moods.js';
import { ease, hop } from './tween.js';
import { angleDiff, clamp, damp, detach, fmt } from './util.js';

const T = VIP.turntable, DECK = 0.06, DULL = 0.32, ARM = 0.43, ORDER = [2, 1, 0, 3];      // ORDER: the detailer's round; the last one is the flank towards the lounge
const HAND_REACH = 6.5;                       // metres: the owner gives the money to a boss who is this close
const _v = new THREE.Vector3(), at = {};

export function createTable(fac) {
  const { ctx } = fac, deck = M.createTurntable(), arcs = createPolishArcs(), glints = new Glints(ctx);
  deck.group.position.set(T.x, 0, T.z); ctx.root.add(deck.group);
  arcs.group.position.set(T.x, 0, T.z); arcs.group.rotation.y = Math.PI; arcs.fade(0); ctx.root.add(arcs.group);
  ctx.guide.toys.push(() => cloth);
  let car = null, phase = 'free', t = 0, clock = 0, idle = 0, arcK = 0, side = -1, sfxT = 0, cloth = false, sweep = null, sweepT = -1, turn = null, lap = null, waited = 0, wasIn = false;

  const sys = {
    get car() { return car; }, get phase() { return phase; },
    /** Seconds since the boss last had the cloth on this car. */
    bossT: 99,
    /** Nothing stands on it and nothing is on its way. */
    get open() { return !car; },
    get left() { for (const i of ORDER) if (!shines(i)) return i; return -1; },
    /** The detailer is done with what is hers: the last side is the boss's. */
    get waits() { return phase === 'polish' && car.stars.careful === true && car.stars.fast === true && !car.byHand && sidesDone() === 3; },
    sideFor() { return phase !== 'polish' || sys.waits ? -1 : sys.left; },
    expect(c) { car = c; phase = 'back'; t = 0; },
    back, arrived, wipe, atTray, meet, missed, update, bossNear: () => bossNear(),
    state: () => ({ phase, t: +t.toFixed(1), car: car?.id ?? null, gloss: car ? car.gloss.map((g) => +g.toFixed(2)) : null, flow: !!car?.flow, boss: +Math.min(99, sys.bossT).toFixed(1), left: car && phase === 'polish' ? sys.left : -1, waits: car ? sys.waits : false }),
    dispose() { cloth && wiping(false); arcs.dispose(); sweep?.dispose(); },
  };
  const shines = (i) => car.done[i] >= 1, sidesDone = () => car.done.reduce((n, d) => n + (d >= 1), 0);
  const doorman = sys.doorman = new Doorman(fac);

  // ------------------------------------------------------------ onto it
  function back(c, bay) {
    bay.release(c); c.lift = null; c.mode = 'backing'; c.pos.y = 0;
    c.setPath([{ x: bay.x, z: 0.1 }, { x: T.x + (bay.x - T.x) * 0.25, z: 1.7 }, { x: T.x, z: T.z }], { reverse: true, restYaw: Math.PI, maxSpeed: 5.2 });
    ctx.sfxAt('engine', c.pos);
  }
  function arrived(c) {
    if (phase !== 'back') return;
    c.mode = 'table'; c.speed = 0; c.wheelSpeed = 0; phase = 'polish'; t = 0; waited = 0; sys.bossT = 99; lap = null;
    doorman.alight(c);
  }

  // ------------------------------------------------------------ the cloth
  /** k = share of a side that was wiped now; pl = the player, or null (the detailer). */
  function wipe(i, k, pl) {
    if (phase !== 'polish' || i < 0 || car.done[i] >= 1) return;
    car.done[i] = Math.min(1, car.done[i] + k);
    car.gloss[i] = DULL + (1 - DULL) * car.done[i]; car.model.setGloss?.(car.gloss);
    car.shine = car.done.reduce((a, b) => a + b, 0) / 4;
    if (pl) car.byHand = true;
    waited = 0;
    if (car.done[i] < 1) return;
    glints.run(car.pos, car.yaw, car.model.dims, i);
    ctx.sfxAt('polish-side', car.pos, !!pl);
    if (sidesDone() === 4) { if (pl && lap?.ok && lap.sides.size === 4) car.flow = true; judge(); }
    else if (sidesDone() === 3 || (pl && sidesDone() === 2)) car.owner?.come?.();                    // nearly done: they put the glass down and come
  }
  /** The cloth in the player's hand, at the height of the doors. */
  function wiping(on) { if (on === cloth) return; cloth = on; ctx.player.ch.setActivity(on ? 'polish' : null, on ? { height: 0.8 } : undefined); }

  function byPlayer(dt) {
    const pl = ctx.player, D = car.model.dims;
    const q = panelAt(pl.pos, car.pos, car.yaw, D, VIP.polishReach, at), here = pl.onFoot && q.side >= 0;
    side = here && !shines(q.side) ? q.side : -1;
    wiping(side >= 0 && !pl.stack.count);
    if (!here) { lap && !lap.sides.size && (lap = null); if (lap && (lap.rest += dt) > 1) lap.ok = false; return; }
    if (!pl.stack.count) pl.pace = VIP.polishSpeed;                      // nobody runs with a cloth
    // one flowing round: never stopped, never turned back
    const a = Math.atan2(q.lx, q.lz); lap ||= { ok: true, last: a, dir: 0, back: 0, rest: 0, sides: new Set() };
    const d = angleDiff(lap.last, a); lap.last = a;
    if (Math.abs(d) > 1e-4) { if (!lap.dir) { lap.sum = (lap.sum || 0) + d; if (Math.abs(lap.sum) > 0.25) lap.dir = Math.sign(lap.sum); } else lap.back = Math.max(0, lap.back - d * lap.dir); }
    if (pl.speed < 0.5) lap.rest += dt;
    if (lap.back > 0.45 || lap.rest > 1.1) lap.ok = false;
    const walks = pl.speed > 0.5;
    if (!walks && side >= 0) stepUp(pl, q, car.yaw, D, ARM);
    if (walks) toPaint(pl, q, dt);
    if (side < 0) return;
    sys.bossT = 0; lap.sides.add(side);
    const len = side % 2 ? D.length : D.width;                           // walking along it counts by the metre, standing still by the clock
    wipe(side, Math.max(walks ? (pl.speed * dt) / (len * 0.8) : 0, dt / (VIP.polishTime * (walks ? 1 : 2))), pl);
    if ((sfxT -= dt) <= 0 && car) { sfxT = 0.28; ctx.sfxAt('polish-wipe', car.pos, true); if (pl.ch.workPoint) ctx.fx.sparkle(pl.ch.workPoint(_v)); }
  }
  /** A walk along the car bends to the paint by itself, so the cloth stays on it. Only when they go along it, never against the thumb. */
  function toPaint(pl, q, dt) {
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw), X = q.side === 1 ? 1 : q.side === 3 ? -1 : 0, Z = q.side === 0 ? 1 : q.side === 2 ? -1 : 0, nx = X * c + Z * s, nz = -X * s + Z * c;
    const far = (q.side % 2 ? q.ox : q.oz) - ARM - 0.08, g = pl.group.rotation.y, along = Math.abs(Math.sin(g) * nz - Math.cos(g) * nx);
    if (far < 0.03 || along < 0.7) return;
    const m = Math.min(far, 1.5 * dt); pl.pos.x -= nx * m; pl.pos.z -= nz * m;
  }

  // ------------------------------------------------------------ the stars are settled
  function judge() {
    const all = sidesDone() === 4, near = ctx.near(car.pos, 2);
    phase = 'show'; t = 0; wiping(false); side = -1;
    if (all) car.earn('spotless', car.byHand);
    const perfect = car.count === 3;
    turn = { from: car.yaw, by: angleDiff(car.yaw, Math.PI / 2) - (perfect ? Math.PI * 2 : 0), time: perfect ? 5 : 2.4, wait: 0.5 };
    deck.setGlow(perfect);
    if (car.flow) { ctx.sfxAt('polish-sweep', car.pos, true); if (near) { sweep = createSweep(car.model.dims); car.group.add(sweep.group); sweepT = 0; } }
    if (perfect) { fac.flash(); doorman.applaud(); }
    car.owner?.come?.();
  }
  const bossNear = () => !!car && ctx.player.onFoot && Math.hypot(ctx.player.pos.x - car.pos.x, ctx.player.pos.z - car.pos.z) < HAND_REACH;

  // ------------------------------------------------------------ money: never on the floor
  const due = () => { const p = car.bill || fac.h('payout', car);          // (bill: written once they have seen the car; streak and fame go up after that)
    return { ...p, left: Math.max(0, p.total - (car.paid || 0)) }; };
  /** The owner stops at the tray and leaves what the visit costs so far. */
  function atTray(o) {
    const p = due();
    o.gesture('putDown', 'down', { face: VIP.tray, least: 0.8, then: () => { o.path = o.trayPath; o.trayPath = null; } });
    if (p.left > 0) { car.paid = p.total; lay(o, p.left); }
  }
  function lay(o, value) {
    const n = clamp(Math.round(2 + car.kinds.length), 3, 6), each = Math.floor(value / n), from = _v.set(o.pos.x, 1.05, o.pos.z).clone();
    for (let i = 0; i < n; i++) fac.tray.add(i ? each : value - each * (n - 1), from, 0.25 + i * 0.06);
    if (ctx.near(o.pos)) ui.floatText({ x: VIP.tray.x, y: 1.7, z: VIP.tray.z }, '+$' + fmt(value), 'cash');
  }
  /** From hand to hand. */
  function give(o, value) {
    const pl = ctx.player, from = new THREE.Vector3(o.pos.x, 1.1, o.pos.z), to = (out) => { out.copy(pl.pos); out.y += 1.05; return out; };
    for (let i = 0; i < 4; i++) {
      const b = M.createCashStack(); b.scale.setScalar(0.5); b.visible = false; ctx.root.add(b); b.position.copy(from);
      hop(b, from, to, { duration: 0.3, delay: 0.4 + i * 0.08, height: 0.12, scaleFrom: 0.5, scaleTo: 0.3, onComplete: () => { detach(b); if (i === 0) ctx.sfxAt('cash', pl.pos, true); } });
      const show = () => { b.visible = true; }; hop(b, from, from, { duration: 0.001, delay: 0.39 + i * 0.08, height: 0, onComplete: show });
    }
    addCash(value, new THREE.Vector3(pl.pos.x, 1.8, pl.pos.z));          // it is yours at once, whatever happens to the notes in the air
    ui.floatText({ x: pl.pos.x, y: 2.3, z: pl.pos.z }, '+$' + fmt(value), 'cash');
    if (!pl.stack.count) hands(pl.ch, 'grabCash', 1.0);
  }

  /** Face to face with the boss: hand over, a bow for a perfect visit, then to the car. */
  function meet(o) {
    const pl = ctx.player, p = due(), perfect = car.count === 3;
    car.paid = p.total; pl.face = { x: o.pos.x, z: o.pos.z };
    give(o, p.left);
    o.gesture('handOver', 'wait', { face: pl.pos, least: 0.9, then: () => (perfect ? o.gesture('bow', 'wait', { face: pl.pos, then: () => o.toDoor() }) : o.toDoor()) });
  }
  function missed(o) { o.backToTray(); }

  /** They stand before the car: one gesture says it, then the money, then the door. */
  function react(o) {
    const p = due(), perfect = car.count === 3, face = car.pos;
    car.bill = p; phase = 'bye'; t = 0;
    const gems = onGoodbye(fac, car, p);
    if (gems) ui.floatText({ x: car.pos.x, y: 2.5, z: car.pos.z }, '+' + gems, 'gem');
    car.tag.setVisible(false);
    o.emote(perfect ? 'star' : 'happy', 2.2); o.ch.setMood('happy');
    if (perfect) { fac.flash(); ctx.sfxAt('club-goodbye', car.pos, bossNear()); if (ctx.near(car.pos)) ctx.fx.sparkle({ x: car.pos.x, y: 1.3, z: car.pos.z }); }
    const pay = () => { if (p.left <= 0) o.toDoor(); else if (bossNear()) o.toBoss(); else o.backToTray(); };
    o.gesture(perfect ? 'delighted' : 'nod', 'wait', { face, least: perfect ? 1.2 : 0.9, then: pay });
  }

  function leave() {
    phase = 'out'; t = 0; deck.setGlow(false); arcK = Math.min(arcK, 0.5);
    car.mode = 'exiting'; car.setPath(fac.h('exitPath', car)); car.model.setShine?.(true);
    car.model.rev?.(); ctx.sfxAt('engine', car.pos);
  }

  // ------------------------------------------------------------ every frame
  function update(dt) {
    clock += dt; t += dt; sys.bossT += dt;
    if (car && car.mode === 'gone') { car = null; phase = 'free'; wiping(false); side = -1; }
    // ---- the next one: the doorman goes to it while the last job is still being done
    if (doorman.free && (!car || phase === 'out')) {
      let best = null, soon = 1e9;
      for (const b of fac.bays.active) {
        const c = b.car; if (!c || c.mode === 'snap' || c === car) continue;
        const wait = c.finished ? -c.readyT : b.phase === 'up' && c.jobs.every((j) => j.state !== 'need') ? 1 + b.timeLeft() * c.jobs.filter((j) => j.state !== 'done').length : 1e9;
        if (wait < 3.5 && wait < soon) { soon = wait; best = c; }
      }
      if (best) doorman.fetch(best);
    }
    doorman.update(dt);
    deck.update(dt); glints.update(dt);
    if (car) {
      const d = Math.hypot(car.pos.x - T.x, car.pos.z - T.z), y = DECK * clamp((2.5 - d) / 0.5, 0, 1);
      if (phase !== 'back' || car.mode === 'backing') car.pos.y = y;
    }
    if (phase === 'polish') {
      car.yaw += angleDiff(car.yaw, Math.PI) * damp(6, dt); car.wheelSpeed = 0;
      byPlayer(dt);
      if (phase === 'polish') {
        const pl = ctx.player, F = VIP.forecourt, inClub = pl.pos.x > F.minX && pl.pos.x < F.maxX && pl.pos.z > VIP.walls.minZ && pl.pos.z < F.maxZ;
        if (inClub && !wasIn) waited = 0;                                  // they have just come over: the car is theirs again
        wasIn = inClub; waited += dt;
        // (a detailer who is on her way does not count as waiting)
        const W = VIP.finishWait, next = fac.bays.active.some((b) => b.car && b.car !== car && b.car.finished);
        if (sys.waits ? waited > (inClub ? W.near : next ? W.busy : W.away) && sys.bossT > 2 : waited > (inClub ? VIP.polishWait.near : fac.detailer ? 30 : next ? VIP.polishWait.busy : VIP.polishWait.away)) judge();
      }
    }
    if (phase === 'show' || phase === 'bye') {
      if (turn) {
        turn.wait -= dt;
        if (turn.wait <= 0) {
          turn.k = Math.min(1, (turn.k || 0) + dt / turn.time);
          car.yaw = turn.from + turn.by * ease.inOutQuad(turn.k); deck.setAngle(car.yaw - Math.PI);
          clearDeck();
          if (turn.k >= 1) { turn = null; car.yaw = Math.PI / 2; }
        }
      }
      const o = car.owner;
      if (phase === 'show' && o) { if (o.state === 'look' && !turn) react(o); else if (o.state === 'lounge' || (t > 20 && o.state !== 'toTray' && o.state !== 'gesture' && o.state !== 'toBoss' && o.state !== 'down' && o.state !== 'look')) o.come?.(); }
      if (phase === 'bye' && o?.state === 'look') o.toDoor();                   // (back from the tray)
      if (phase === 'bye' && car.ownerIn) leave();
      if (!o && !car.ownerIn) { car.model.setDriver?.(HAND); leave(); }        // (cannot happen; it would never stay in the way)
    }
    if (phase === 'out' && (car.pos.x > T.x + 3.6 || car.mode !== 'exiting')) { car = null; phase = 'free'; }
    if (sweepT >= 0) { sweepT += dt / 0.95; if (sweepT > 2 || !sweep.group.parent) { sweep.dispose(); sweep = null; sweepT = -1; } else sweep.set(sweepT % 1.0001 || 0.001); }
    // ---- the arcs: there while there is something to polish
    arcK += ((phase === 'polish' ? 1 : 0) - arcK) * damp(7, dt); arcs.fade(arcK);
    if (arcK > 0.01) { const w = phase === 'polish' && sys.waits ? sys.left : -1; for (let i = 0; i < 4; i++) arcs.set(i, car ? car.done[i] : 1, i === side, i === w, clock); }
  }
  /** It turns: whoever is on foot beside it steps back and looks. */
  function clearDeck() {
    const pl = ctx.player, dx = pl.pos.x - car.pos.x, dz = pl.pos.z - car.pos.z, d = Math.hypot(dx, dz) || 1, room = car.model.dims.length / 2 + 0.6;
    if (pl.onFoot && d < 4.5) { pl.face = { x: car.pos.x, z: car.pos.z }; if (d < room) pl.drift = { x: dx / d * 2.6, z: dz / d * 2.6 }; }
  }
  return sys;
}
