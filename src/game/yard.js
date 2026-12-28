// Rust & Gold Salvage (TOWN.md 4.11 point 1): three stands, a wreck under a tarp on each. You see the outline, the price and a star if
// that classic is missing in the collection. The yard man comes over to the stand you look at; paid on the pad, he pulls the tarp off with
// both hands (models/special/tarp.js) and the board shows the name. From then on it is the project car (project.js). state.town.yard = { stands: [{ id, hex } | null, ...], t: seconds until the oldest one changes, turn, uid }.
// What stands here fits the purse (now or soon) and one of the three is always missing in the collection, as long as one is.
// Nothing changes while you look: stands are filled and changed when they are off the screen. ctx.yard: { man, stands, refill(force) }.
import * as THREE from 'three';
import { PROJECT, CLASSICS } from '../config.js';
import { state, save, shopMult, placeWorks } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createStandBoard } from '../models/special/yard.js';
import { createTarp } from '../models/special/tarp.js';
import { TONE } from '../models/world/color.js';
import { registerPropertySystem, registerSiteWork } from './registry.js';
import { PayPad, groundTag } from './pads.js';
import { classicModel, classicOf } from './project.js';
import { YardMan } from './project-car.js';
import { saleValue } from './project-steps.js';
import { clamp, detach, fmt } from './util.js';

const OLD = [0x7fa6a8, 0xb5533c, 0xd8b45a, 0x8a9a5b, 0x9c6f8f, 0x5b7fa6, 0xc9b79a];     // the old paint under the rust
const CLOTH = [TONE.teal, 0x5b7fa6, 0x8a9a5b];
const HOME = { x: -38.5, z: -28.7 };
// Where he pulls: beside the car, in the gap between two stands (lane = the way in past the boards). side: +1 = east of the car.
const PULL = [{ side: 1, lane: -39.4 }, { side: 1, lane: -34.4 }, { side: -1, lane: -34.4 }], FRONT = -30.4, BACK = 1.55;
const _v = new THREE.Vector3();
const pick = (l) => l[Math.floor(Math.random() * l.length)];

/** What the player has, or will have in a few minutes. */
const purse = () => state.cash + (state.income?.rate || 0) * 8;
export const wreckPrice = (id) => Math.round(classicOf(id).price * shopMult());
/** The three on offer: a missing one you can reach, the best you can pay, and one to look forward to. */
export function chooseOffers(keep = []) {
  const have = new Set(state.town.classics), P = purse(), byPrice = [...CLASSICS].sort((a, b) => a.price - b.price);
  const can = byPrice.filter((c) => wreckPrice(c.id) <= P), out = keep.slice();
  const add = (c) => { if (c && out.length < 3 && !out.includes(c.id)) out.push(c.id); };
  const missing = byPrice.filter((c) => !have.has(c.id));
  if (missing.length && !out.some((id) => !have.has(id))) add([...missing].reverse().find((c) => wreckPrice(c.id) <= P) || missing[0]);
  add(can[can.length - 1]);
  add(byPrice[can.length]);
  for (const c of [...missing, ...[...can].reverse(), ...byPrice]) add(c);
  return out;
}

/** What stands on the three stands, from the save (or an empty yard). */
function yardSave() {
  const Y = state.town.yard ||= { stands: [], t: PROJECT.refresh };
  if (!Array.isArray(Y.stands)) Y.stands = [];
  Y.stands = [0, 1, 2].map((i) => (Y.stands[i] && classicOf(Y.stands[i].id) ? Y.stands[i] : null));
  return Y;
}
// The first three are chosen, and their shapes worked out, while the building site stands: a wreck takes 0.1 s at an iPhone's pace.
registerSiteWork('junkyard', () => {
  const Y = yardSave(), now = Y.stands.filter(Boolean).map((o) => o.id), ids = chooseOffers(now).filter((id) => !now.includes(id));
  Y.stands = Y.stands.map((o) => o || (ids.length ? { id: ids.shift(), hex: pick(OLD) } : null));
  return Y.stands.filter(Boolean).map((o) => () => { classicModel({ id: o.id, hex: o.hex, runs: false }); });
});

registerPropertySystem('junkyard', (ctx) => {
  const Y = yardSave();
  if (!(Y.t > 0)) Y.t = PROJECT.refresh;
  const man = new YardMan(ctx, HOME.x, HOME.z);
  const stands = PROJECT.stands.map((p, i) => ({ i, x: p.x, z: p.z, id: null, model: null, tarp: null, heap: null, pad: null, board: createStandBoard(), box: null, next: null }));      // next: its wreck is on the way, one a frame
  for (const s of stands) { s.board.group.position.set(s.x - 1.9, 0, s.z + 2.0); ctx.root.add(s.board.group); }

  function put(s, offer) {
    clear(s);
    s.id = offer.id;
    s.model = classicModel({ id: offer.id, hex: offer.hex, runs: false });
    const g = s.model.group;
    g.position.set(s.x, 0, s.z); g.rotation.y = Math.PI;
    s.tarp = createTarp(s.model, CLOTH[s.i]);
    ctx.root.add(g); ctx.root.add(s.tarp.group);
    g.visible = false;                                     // nobody sees it under there, so it need not be drawn
    s.board.set(null, !state.town.classics.includes(offer.id));
    const d = s.model.dims;
    s.box = ctx.solids.add({ minX: s.x - d.width / 2 - 0.1, maxX: s.x + d.width / 2 + 0.1, minZ: s.z - d.length / 2 - 0.1, maxZ: s.z + d.length / 2 + 0.1 });
  }
  function clear(s) {
    s.pad?.remove(); s.pad = null;
    s.tarp?.dispose(); s.tarp = null; s.heap?.dispose(); s.heap = null;
    if (s.model) detach(s.model.group); s.model = null;
    if (s.box) { ctx.solids.remove(s.box); s.box = null; }
    s.id = s.next = null;
  }
  function pad(s) {
    const pos = { x: s.x, z: s.z + PROJECT.standPadOffsetZ }, c = classicOf(s.id), isNew = () => !state.town.classics.includes(s.id);
    const price = () => wreckPrice(c.id);
    const tag = groundTag({ name: 'Wreck', icon: 'junk', price: price() }, pos.x, pos.z);
    s.pad = new PayPad(ctx, {
      id: 'wreck:' + s.i + ':' + c.id, pos, price, label: tag, ownsLabel: true, ground: true, canHint: true, animate: true, armOnLeave: true,
      dock: () => ({ kind: 'buy', icon: 'junk', name: 'Wreck under a tarp', rib: isNew() ? 'New' : null, what: `Restore it with your own hands. It will sell for $${fmt(Math.round(saleValue({ id: c.id, paint: placeWorks('paint') }) * (placeWorks('showroom') ? PROJECT.showroomMult : 1)))}`, levels: 0, owned: 0, price: price(), fame: 0, fameOk: true }),
      doneText: () => `${c.name}!`,
      onPaid: () => sell(s),
    });
  }
  /** Paid: from now on it is the player's project; the yard man pulls the tarp off, then the board shows its name. */
  function sell(s) {
    const { model, tarp, i } = s, c = classicOf(s.id), offer = Y.stands[i];
    s.pad?.remove(); s.pad = null; s.tarp = null; s.model = null; s.heap = tarp;
    if (s.box) { ctx.solids.remove(s.box); s.box = null; }
    s.id = null; s.sold = 4;
    Y.stands[i] = null; Y.t = PROJECT.refresh;
    show = { s, c, model, tarp, star: !state.town.classics.includes(c.id), phase: 'come', t: 0 };
    man.busy = true;
    if (!trip) { if (atStand !== i) { atStand = i; man.path = wayTo(i); } man.speed = 4.4; }
    ctx.project.take({ id: c.id, hex: offer.hex, model, x: s.x, z: s.z });
    ctx.project.closeUp({ x: s.x + PULL[i].side * 0.6, z: s.z + 0.9 }, 6);
    events.emit('project:bought', { id: c.id });
  }
  // ---- the yard man at the stands
  let show = null, atStand = -1, greeted = -1;
  const spotOf = (i) => ({ x: stands[i].x + PULL[i].side * ((stands[i].tarp || stands[i].heap)?.width / 2 + 0.34 || 1.5), z: stands[i].z + 0.1 });
  function wayOut() { const x = man.pos.x, z = man.pos.z; if (z > FRONT - 0.3) return []; const lane = Math.abs(x + 39.4) < Math.abs(x + 34.4) ? -39.4 : -34.4; return [{ x: lane, z }, { x: lane, z: FRONT }]; }
  function wayTo(i) { const p = spotOf(i), l = PULL[i].lane; return [...wayOut(), { x: l, z: FRONT }, { x: l, z: p.z }, p]; }
  /** He comes over to the stand somebody stands at, and shows it. */
  function attend(dt) {
    const pl = ctx.player, can = !!ctx.project?.can;
    let i = -1; if (can && pl.onFoot) for (const s of stands) if (s.id && Math.hypot(pl.pos.x - s.x, pl.pos.z - (s.z + PROJECT.standPadOffsetZ)) < 2.3) i = s.i;
    if (atStand === 9) { atStand = -1; man.idleYaw = null; man.path = [{ ...HOME }]; }
    if (i >= 0) { if (atStand !== i) { atStand = i; greeted = -1; man.path = wayTo(i); man.idleYaw = null; man.speed = 3.4; } gone = 0; }
    else if (atStand >= 0 && (gone += dt) > 2.5) { atStand = -1; man.idleYaw = null; man.speed = 2.4; man.path = [...wayOut(), { ...HOME }]; }
    if (atStand >= 0 && man.arrived) {
      man.idleYaw = -PULL[atStand].side * Math.PI / 2;
      if (greeted !== atStand && man.cur < 0.2) { greeted = atStand; man.ch.play?.('pointAt', { at: _v.set(stands[atStand].x, 0.9, stands[atStand].z).clone() }); }
    }
  }
  let gone = 0;
  const L = new THREE.Vector3(), R = new THREE.Vector3();
  /** The tarp comes off: he grabs the edge, straightens up and goes back with it, fast; it slides over the car and falls in a heap. */
  function unveil(dt) {
    const q = show, { s, tarp } = q, side = PULL[s.i].side, p = spotOf(s.i);
    q.t += dt;
    if (q.phase === 'come') {
      const near = Math.hypot(man.pos.x - p.x, man.pos.z - p.z) < 0.12;
      if (!near && q.t < 3) return;
      man.path = []; man.cur = 0; man.pos.set(p.x, 0, p.z); man.yaw = man.targetYaw = man.idleYaw = -side * Math.PI / 2;
      q.phase = 'grab'; q.t = 0; man.ch.play?.('pick', { height: 0.5 });
    } else if (q.phase === 'grab') {
      if (q.t < 0.27) return;
      q.phase = 'pull'; q.t = 0; q.model.group.visible = true;
      man.ch.setCarrying(true, { heavy: 1 }); tarp.grab(-side); man.push = true;      // the stands look north: the car's left is west
      ctx.sfxAt('tarp', s, true);
    } else if (q.phase === 'pull') {
      const k = clamp((q.t - 0.16) / 0.8, 0, 1), was = man.pos.x;
      man.pos.x = p.x + side * BACK * (1 - (1 - k) ** 1.8) * Math.min(1, k * 3); man.group.rotation.y = man.yaw;
      man.ch.update(dt, Math.min(1, Math.abs(man.pos.x - was) / dt / 2.4));
      const h = man.ch.sockets; man.group.updateWorldMatrix(true, true); h.handL.getWorldPosition(L); h.handR.getWorldPosition(R);
      if (q.t < 1.2) tarp.pull(dt, L, R, clamp((q.t - 0.2) * 5, 0, 1) * clamp((1.05 - q.t) * 6, 0, 1));
      if (!q.named && q.t > 0.75) {
        q.named = true; s.board.set(q.c.name, q.star); ui.sfx('unlock');
        for (let k2 = 0; k2 < 4; k2++) setDust(s, k2 * 0.06, k2);
        ui.floatText(_v.set(s.x, 2.1, s.z), q.c.name, 'good'); ctx.project.react('delighted', s);
      }
      if (q.t < 1.2) return;
      tarp.drop(); man.ch.setCarrying(false); man.push = false; q.phase = 'look'; q.t = 0;
    } else if (q.t > 0.55) { show = null; atStand = -1; man.speed = 2.6; man.idleYaw = null; }
  }
  // ---- a classic is sold at the kerb: he waits in the gate, gets in and drives it away, and walks back along the pavement
  const K = PROJECT.kerb, GATE = { x: -36.4, z: -26.4 }, FAR = -60;
  let met = 0, trip = null;
  function fetch(model, done) {
    const D = model.dims, x0 = K.x - D.length / 2 - 0.55, z1 = K.z + D.width / 2 + 0.5;
    trip = { model, done, phase: 'walk', t: 0 }; man.busy = true; man.idleYaw = null; man.speed = 3.2;
    man.path = [...wayOut(), { ...GATE }, { x: x0, z: -25.2 }, { x: x0 + 0.1, z: z1 }, { x: K.x - 0.1, z: z1 }];
  }
  function drive(dt) {
    const q = trip; q.t += dt;
    if (q.phase === 'walk') {
      if (!man.arrived && q.t < 7) return;
      q.phase = 'board'; q.t = 0; man.push = true; man.path = [];
      if (man.ch.enterCar) man.ch.enterCar(q.model, { side: 'L', driver: 0x7c5a3b, onDone: () => { q.in = true; } }); else q.in = true;
    } else if (q.phase === 'board') {
      man.ch.update(dt, 0);
      if (!q.in && q.t < 3) return;
      q.phase = 'away'; q.t = 0; man.group.visible = false; q.done();
    } else if (q.phase === 'away') {                       // the car is gone by then
      let x = K.x - 13; while (x > FAR && ctx.near({ x, z: -25 }, 2)) x -= 3;
      if (q.t < (show ? 3 : 6)) return;
      man.pos.set(x, 0, -25.1); man.group.rotation.set(0, Math.PI / 2, 0); man.group.scale.setScalar(1); man.group.visible = true; man.yaw = man.targetYaw = Math.PI / 2;
      man.push = man.busy = false; man.speed = show ? 4.4 : 2.4; trip = null; atStand = -1;
      man.path = [{ x: GATE.x, z: -25.1 }, { x: -35.6, z: -27.4 }, { ...HOME }];
      if (show) { man.busy = true; atStand = show.s.i; man.path = [{ x: GATE.x, z: -25.1 }, { ...GATE }, ...wayTo(show.s.i)]; show.t = -6; }
    }
  }
  const dusts = [];
  const setDust = (s, t, k) => dusts.push({ t, x: s.x + (k % 2 ? 0.7 : -0.7), z: s.z + (k < 2 ? 0.9 : -0.9) });

  /** Fill empty stands and, every now and then, change the one that stands longest. Off the screen, unless force. */
  function refill(force = false) {
    const free = stands.filter((s) => !s.id && !s.next && !(s.sold > 0) && (force || !ctx.near(s, 3)));
    if (!free.length) return;
    const now = stands.map((s) => s.id || s.next?.id).filter(Boolean), ids = chooseOffers(now).filter((id) => !now.includes(id));
    for (const s of free) { const id = ids.shift(); if (!id) break; s.next = Y.stands[s.i] = { id, hex: pick(OLD) }; }
    save();
  }
  function change() {
    const s = stands[(Y.turn = ((Y.turn | 0) + 1) % 3)];
    if (!s.id || ctx.near(s, 3) || s.pad?.paid) return false;
    const have = state.town.classics, rest = stands.filter((o) => o !== s && o.id).map((o) => o.id), all = chooseOffers(rest), id = all.find((k) => !rest.includes(k) && k !== s.id) || CLASSICS.map((c) => c.id).filter((k) => !rest.includes(k) && k !== s.id).find((k) => rest.some((o) => !have.includes(o)) || !have.includes(k));
    if (!id) return true;
    put(s, (Y.stands[s.i] = { id, hex: pick(OLD) }));
    save();
    return true;
  }

  let fillT = 1.2;
  for (const s of stands) s.next = Y.stands[s.i];
  refill(true);
  const sys = { man, stands, refill, change, fetch, meet: () => { met = 0.6; }, get unveiling() { return !!show; } };
  ctx.yard = sys;
  return {
    update(dt) {
      met -= dt;
      if (trip) drive(dt);
      if (show) { if (!trip) unveil(dt); }
      else if (!man.busy) {
        if (met > 0) { if (atStand !== 9) { atStand = 9; man.idleYaw = null; man.speed = 3.2; man.path = [...wayOut(), { ...GATE }]; } else if (man.arrived) man.idleYaw = Math.PI * 0.35; }
        else attend(dt);
        if (atStand < 0 && man.arrived && Math.hypot(man.pos.x - HOME.x, man.pos.z - HOME.z) > 0.3) man.path = [...wayOut(), { x: -35.6, z: -27.2 }, { ...HOME }];
      } else atStand = -1;
      for (const s of stands) if (s.heap?.moving && !(show?.s === s && show.phase !== 'look')) s.heap.pull(dt);
      if (!man.push && !man.away) { if (ctx.near(man.pos, 4) || show) man.update(dt); else man.step(dt); }
      for (let i = dusts.length - 1; i >= 0; i--) { const d = dusts[i]; if ((d.t -= dt) <= 0) { dusts.splice(i, 1); ctx.fx.dust(_v.set(d.x, 0.2, d.z)); } }
      const can = !!ctx.project?.can;
      for (const s of stands) {
        if (s.sold > 0) { if (show?.s !== s) s.sold -= dt; if (s.sold <= 0) s.sold = ctx.near(s, 3) || ctx.project?.haulNear?.(s) ? 0.5 : 0; if (!(s.sold > 0)) { s.board.set(null, false); s.heap?.dispose(); s.heap = null; } continue; }
        if (can && s.id && !s.pad) pad(s);
        else if (!can && s.pad) { s.pad.remove(); s.pad = null; }
        if (s.pad?.update(dt)) return;
      }
      const n = stands.find((s) => s.next); if (n && ((fillT -= dt) < 0 || ctx.near(n, 3))) { fillT = 0.4; put(n, n.next); }      // (a wreck is 40 ms of work: not in the first second of the game, when everything else is made as well)
      Y.t -= dt;
      if (Y.t <= 0) Y.t = change() ? PROJECT.refresh : 5;
      if (stands.some((s) => !s.id && !s.next && !(s.sold > 0))) refill();
    },
    dispose() {
      for (const s of stands) { clear(s); s.board.dispose(); }
      man.dispose();
      if (ctx.yard === sys) ctx.yard = null;
    },
  };
});
