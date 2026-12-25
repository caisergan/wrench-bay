// Bay Classics (TOWN.md 4.11 point 7): three turntables for finished classics, a sign in front of each, buyers, the collection wall.
//   state.town.show = { cars: [{ uid, id, hex, paint, done, slot, sell, t }], desk: cash waiting on the desk }
// A finished classic that stands on a turntable is one of the showroom's cars: the project's place is free for the next wreck. It keeps its
// turntable while you drive it. Its sign says MY CAR; standing at the sign turns it over to FOR SALE and back. For sale, a buyer comes after
// PROJECT.sellTime, looks it over from all sides, nods, gets in and drives it away for showroomMult times the yard's price. Until the buyer sits in it you can take it back.
// Every different classic that stands here brings the garage 2 % more visitors. ctx.showroom: freeBays(), take(project), forget(rec), wall(), turn().
import * as THREE from 'three';
import * as M from '../models/index.js';
import { PROJECT } from '../config.js';
import { state, save } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createSaleSign } from '../models/special/yard.js';
import { registerPropertySystem } from './registry.js';
import { CashPile } from './cash.js';
import { Walker } from './walker.js';
import { classicModel, classicOf } from './project.js';
import { saleValue, nameOf } from './project-steps.js';
import { tween, ease } from './tween.js';
import { damp, detach, fmt, rand, Emote } from './util.js';

const R = PROJECT.showroom, DOOR = { x: (R.door.minX + R.door.maxX) / 2, z: R.walls.maxZ };
const SIGN_Z = 2.6, SIGN_STAND = 0.82, SIGN_REACH = 0.6, SIGN_TIME = 1;      // they stand a step in front of it, else their head hides it; only a deliberate stop counts (the middle one is in the doorway)
const _v = new THREE.Vector3();

registerPropertySystem('showroom', (ctx, prop) => {
  const S = state.town.show ||= { cars: [], desk: 0 };
  S.cars = (Array.isArray(S.cars) ? S.cars : []).filter((r) => r && classicOf(r.id));
  const model = () => prop.building || ctx.town?.building?.('showroom') || null;
  const slots = R.turntables.map((t, i) => {
    const sign = createSaleSign();
    sign.group.position.set(t.x, 0.03, t.z + SIGN_Z); sign.group.visible = false; ctx.root.add(sign.group);
    return { i, x: t.x, z: t.z, sign, on: 0, armed: true, bay: { id: 'tt' + i, x: t.x, z: t.z, yaw: Math.PI, along: 1.5, lat: 1.3, angle: 1.6 } };
  });
  const cars = [];                         // { r, v, model, buyer }
  const pile = new CashPile(ctx, R.desk.x - 0.2, 0, R.desk.z + 1.15, { radius: 1.4 });
  if (S.desk > 0) pile.add(Math.round(S.desk));
  const top = () => { const t = model()?.turntables?.[0]; return t ? t.group.position.y + (t.platform?.position.y || 0) : 0.09; };
  const used = (i) => cars.some((c) => c.r.slot === i);
  const steps = () => ctx.project.steps;
  const price = (r) => Math.round(saleValue(r) * PROJECT.showroomMult);

  function join(r, v, m) {
    const c = { r, v, model: m, buyer: null };
    v.classic = r; v.opts.bays = () => [slots[r.slot].bay]; v.opts.hint = undefined; v.opts.ownPointer = false;
    cars.push(c);
    ctx.facilities.garage.mods.spawn.show = 1 / (1 + PROJECT.visitors * new Set(cars.map((k) => k.r.id)).size);
    return c;
  }
  function leave(c) {
    const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1);
    const k = S.cars.indexOf(c.r); if (k >= 0) S.cars.splice(k, 1);
    delete state.town.vehicles['classic' + c.r.uid];
    ctx.facilities.garage.mods.spawn.show = 1 / (1 + PROJECT.visitors * new Set(cars.map((q) => q.r.id)).size);
    ctx.vehicles.remove(c.v);
  }

  const sys = {
    cars, slots, pile, price,
    freeBays: () => slots.filter((s) => !used(s.i)).map((s) => s.bay),
    /** The finished project stands on a turntable: it moves in, and the yard may sell the next wreck. */
    take(project) {
      const { rec, v, model: m } = project;
      if (!rec?.done || !v || v.mode !== 'parked' || !String(v.bay).startsWith('tt')) return false;
      const slot = +v.bay.slice(2);
      if (used(slot)) return false;
      const r = { uid: rec.uid, id: rec.id, hex: rec.hex, paint: rec.paint, done: true, slot, sell: false, t: 0 };
      S.cars.push(r); join(r, v, m); v.saveSpot();
      project.moveOut();
      ui.toast(`${nameOf(r.id)} is in your showroom`);
      return true;
    },
    /** Sold at the yard: its turntable is free. */
    forget(r) { const c = cars.find((k) => k.r === r); if (!c) return; if (c.buyer) sendOff(c); leave(c); save(); },
    wall() { model()?.setCollection?.(state.town.classics); },
    turn(bay, a) { model()?.turntables?.[+String(bay).slice(2)]?.setAngle?.(a); },
    state: () => ({ cars: cars.map((c) => ({ id: c.r.id, slot: c.r.slot, sell: c.r.sell, t: +(c.r.t || 0).toFixed(1), mode: c.v.mode, bay: c.v.bay, buyer: c.buyer?.phase || null })), desk: Math.round(S.desk) }),
  };
  ctx.showroom = sys;

  // ------------------------------------------------------------ buyers
  /** In from the street, a close look at the front wheel, once round, a look along the other side, a nod: that is the one. */
  function callBuyer(c) {
    const look = M.randomCustomerLook(), ch = M.createCharacter(look), w = new Walker(ch, 2.1);
    let d = 13; while (d < 40 && ctx.near({ x: DOOR.x + d, z: -25 }, 2)) d += 4;
    w.pos.set(DOOR.x + d, 0, -25.0); ctx.root.add(ch.group);
    const s = slots[c.r.slot], D = c.model.dims, q = D.width / 2 + 0.62, n = D.length / 2 + 0.75, f = D.length * 0.3;
    w.path = [{ x: DOOR.x + 0.4, z: -25.0 }, { x: DOOR.x, z: DOOR.z - 0.6 }, { x: s.x + 1.1, z: s.z + 2.5 }, { x: s.x + q, z: s.z + f }];
    c.buyer = { w, phase: 'look', t: 0, emo: new Emote(), shirt: look.shirt, stops: [
      { play: 'lookCloser', height: 0.4, next: [{ x: s.x + q, z: s.z - n * 0.8 }, { x: s.x, z: s.z - n }] },
      { play: null, wait: 0.7, next: [{ x: s.x - q, z: s.z - n * 0.8 }, { x: s.x - q, z: s.z }] },
      { play: 'lookCloser', height: 0.9, next: [{ x: s.x - q, z: s.z + n * 0.8 }, { x: s.x - 0.5, z: s.z + n + 0.2 }] },
    ] };
  }
  /** Not for sale after all (you took it, or turned the sign): a shrug and back to the street. */
  function sendOff(c) {
    const b = c.buyer; c.buyer = null;
    b.phase = 'away'; b.t = b.w.ch.play?.('friendlyShrug') || 1; b.w.ch.lookAt?.(null); b.w.path = [];
    away.push(b);
  }
  const away = [];
  function updateBuyer(c, dt) {
    const b = c.buyer, w = b.w, v = c.v;
    let idle = true; if (b.phase === 'board') w.ch.update(dt, 0); else idle = w.step(dt);
    b.emo.update(dt, w.group);
    const face = () => { w.idleYaw = Math.atan2(v.pos.x - w.pos.x, v.pos.z - w.pos.z); };
    if (b.phase === 'look') {
      if (b.stops.length < 3 || w.path.length < 2) w.ch.lookAt?.(_v.set(v.pos.x, 0.7, v.pos.z));
      if (!idle) return;
      face();
      if (b.hold === undefined) { const s = b.stops[0]; b.hold = s ? (s.play && w.ch.play?.(s.play, { height: s.height })) || s.wait || 0.5 : 0; }
      if ((b.hold -= dt) > 0) return;
      b.hold = undefined; w.idleYaw = null;
      const s = b.stops.shift();
      if (s) { w.path = s.next; return; }
      b.phase = 'nod'; face(); b.t = (w.ch.play?.('nod') || 0.7) + 0.1; b.emo.show('star', 1.8);
    } else if (b.phase === 'nod') {
      if ((b.t -= dt) > 0) return;
      if (!b.glad) { b.glad = true; b.t = w.ch.play?.('delighted') || 0.8; return; }
      const d = v.doorSpot(_v.clone()), s = slots[c.r.slot], D = c.model.dims;
      w.ch.lookAt?.(null); w.idleYaw = null;
      // round the end of the car to the driver's door
      w.path = [{ x: s.x + Math.sign(d.x - s.x || 1) * (D.width / 2 + 0.6), z: s.z + D.length / 2 + 0.3 }, { x: d.x, z: d.z }]; b.phase = 'door';
    } else if (b.phase === 'door' && idle) {
      b.phase = 'board'; v.driver = { buyer: true };       // from here on it is sold
      // the driver sits on the car's left; standing on the other side they slide over
      const l = new THREE.Vector3(w.pos.x - v.pos.x, 0, w.pos.z - v.pos.z), left = l.x * Math.cos(v.yaw) - l.z * Math.sin(v.yaw) > 0;
      b.wait = 2.5; if (w.ch.enterCar) w.ch.enterCar(c.model, { side: left ? 'L' : 'R', driver: b.shirt, onDone: () => { b.wait = 0; } }); else b.wait = 0;
    } else if (b.phase === 'board') { if ((b.wait -= dt) <= 0) sold(c); }
  }
  /** They sit in it: the money lies on the desk, the turntable brings the nose round to the door, and out it drives. */
  function sold(c) {
    const { v, r, model: m, buyer: b } = c, value = price(r);
    b.phase = 'in'; detach(b.w.group); b.emo.remove();
    const n = 8; for (let i = 0; i < n; i++) pile.add(i === n - 1 ? value - Math.floor(value / n) * (n - 1) : Math.floor(value / n), _v.set(v.pos.x, 1.2, v.pos.z).clone(), i * 0.07);
    ui.floatText(_v.set(v.pos.x, 2.6, v.pos.z), '+$' + fmt(value), 'cash');
    ctx.sfxAt('classic-sold', v.pos); if (!ctx.near(v.pos, 0)) ui.toast(`Sold: ${nameOf(r.id)} for $${fmt(value)}`);
    const at = v.pos.clone(), y0 = v.yaw, i = r.slot;
    leave(c); S.desk = pile.amount + pile.incoming; save();
    m.group.position.copy(at); m.group.position.y = top(); m.group.rotation.y = y0; ctx.root.add(m.group);
    m.setHazard?.(true);                                    // a blink goodbye
    const turn = ((0 - y0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    tween({ duration: 0.4 + Math.abs(turn) * 0.45, delay: 0.5, ease: ease.inOutQuad, onUpdate: (e) => { m.group.rotation.y = y0 + turn * e; sys.turn('tt' + i, turn * e); m.update(1 / 60, 0); }, onComplete: () => { m.setHazard?.(false); steps().driveOff(m, 0.4); } });
    if (ctx.project?.react) ctx.project.react('goodbye', at);
    events.emit('classic:sold', { id: r.id, value, showroom: true });
  }

  for (const r of S.cars) {
    if (!(r.slot >= 0 && r.slot < slots.length) || used(r.slot)) { const f = slots.find((s) => !used(s.i)); if (!f) continue; r.slot = f.i; }
    const m = classicModel(r), D = m.dims, spot = state.town.vehicles['classic' + r.uid], b = slots[r.slot].bay, there = spot && Number.isFinite(spot.x);
    const v = ctx.vehicles.add({ id: 'classic' + r.uid, model: m, width: Math.max(1.1, D.width), length: D.length, speed: () => PROJECT.speed, at: there ? spot : b, bay: there ? spot.bay : b.id });
    if (v.bay === b.id) v.baseY = top();
    join(r, v, m);
  }
  sys.wall();

  return {
    update(dt) {
      const pl = ctx.player, h = top();
      for (const s of slots) {
        const c = cars.find((k) => k.r.slot === s.i), there = !!c && c.v.mode === 'parked' && c.v.bay === s.bay.id;
        s.sign.group.visible = there;
        if (!there) { s.on = 0; continue; }
        const near = pl.onFoot && Math.hypot(pl.pos.x - s.x, pl.pos.z - (s.z + SIGN_Z + SIGN_STAND)) < SIGN_REACH;
        if (near) pl.face = { x: s.x, z: s.z };
        if (!near) { s.on = 0; s.armed = true; } else if (s.armed) s.on = pl.speed < 0.5 ? s.on + dt : 0;
        if (s.on >= SIGN_TIME) {
          s.on = 0; s.armed = false;
          c.r.sell = !c.r.sell; c.r.t = c.r.sell ? rand(...PROJECT.sellTime) : 0;
          if (!c.r.sell && c.buyer && c.buyer.phase !== 'board') sendOff(c);
          ctx.sfxAt('sign-flip', s, true);
          ui.floatText(_v.set(s.x, 1.8, s.z + SIGN_Z), c.r.sell ? 'For sale' : 'You keep it', 'good');
          save();
        }
        s.sign.set(c.r.sell, '$' + fmt(price(c.r)), dt);
      }
      for (const c of cars.slice()) {
        const here = c.v.mode === 'parked' && c.v.bay === slots[c.r.slot].bay.id;
        // somebody looks at it and nobody stands beside its pipes: the hot rod gets a blip of the gas now and then
        if (here && !c.buyer && Math.hypot(pl.pos.x - c.v.pos.x, pl.pos.z - c.v.pos.z) < 8 && (c.rev = (c.rev ?? rand(3, 6)) - dt) <= 0) { c.rev = rand(12, 20); if (c.model.rev?.()) ctx.sfxAt('flame-rev', c.v.pos); }
        if (c.buyer) { if (!here && c.buyer.phase !== 'board') sendOff(c); else updateBuyer(c, dt); }
        else if (c.r.sell && here && ctx.game.started) { c.r.t -= dt; if (c.r.t <= 0) callBuyer(c); }
      }
      for (let i = away.length - 1; i >= 0; i--) {
        const b = away[i], idle = b.w.step(dt);
        if (b.t > 0) { b.t -= dt; if (b.t <= 0) { const x = b.w.pos.x; b.w.path = [...(b.w.pos.z < DOOR.z ? [{ x: Math.min(36, Math.max(32, x)), z: -29.6 }, { x: DOOR.x, z: DOOR.z + 0.8 }] : []), { x: DOOR.x + 1, z: -25 }, { x: 60, z: -25 }]; } }
        else if (idle || !ctx.near(b.w.pos, 3) && b.w.pos.z > DOOR.z) { away.splice(i, 1); b.emo.remove(); detach(b.w.group); }
      }
      // a car on a turntable stands a step higher
      for (const v of ctx.vehicles.list) if (v.id.startsWith('classic')) { let on = false; for (const s of slots) if (Math.hypot(v.pos.x - s.x, v.pos.z - s.z) < 1.75) on = true; v.baseY = (v.baseY || 0) + ((on ? h : 0) - (v.baseY || 0)) * damp(12, dt); }
      S.desk = pile.amount + pile.incoming;
    },
    dispose() {
      for (const s of slots) s.sign.dispose();
      for (const c of cars) if (c.buyer) detach(c.buyer.w.group);
      for (const b of away) detach(b.w.group);
      delete ctx.facilities.garage?.mods.spawn.show;
      if (ctx.showroom === sys) ctx.showroom = null;
    },
  };
});
