// Sixteen golden wrenches lie about in the town (TOWN.wrenches, numbers in TOWN.wrench; TOWN.md 4.10). Nothing says so and nothing points at them: a flash of light now and then, two soft
// notes when one is near, and the cat, who looks towards the nearest one (cat-acts.js). Walk up to one: he picks it up, shows it, puts it away; a push of the stick ends that at once.
// It is saved the moment he takes it (state.town.wrenches, ids). The sixteenth of a town: gems, and the first time a golden cap for good (state.goldCap, comes along on the ferry).
// ctx.wrenches: busy, left (places still to be found), find(id) (checks, dev tool), state()
import * as THREE from 'three';
import * as M from '../models/index.js';
import { TOWN } from '../config.js';
import { state, save, addFame, addGems, districtOpen, townOpen } from '../core/state.js';
import { events } from '../core/events.js';
import { input } from '../core/input.js';
import { ui } from '../ui/index.js';
import { registerSystem } from './registry.js';
import { clamp, damp, rand } from './util.js';
import { hop } from './tween.js';

const W = TOWN.wrench, ALL = TOWN.wrenches, PUSH = 0.3, STOP = 0.17;
const { hat, hatColor, hatBadge } = M.playerLook({ goldCap: true }), GOLD_CAP = { hat, hatColor, hatBadge }, SWAP = 1.0;      // SWAP: seconds into capToss when the cap is at its highest
// in the hand: gripped below the middle, the jaw up and a little outwards (clear of his cap, which is as yellow), its face to whoever he shows it to
const HELD = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))), OUT = 0.6, GRIP = new THREE.Vector3(-0.2 * Math.sin(OUT), 0.2 * Math.cos(OUT), -0.05); HELD.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), OUT));

registerSystem('wrenches', (ctx) => {
  const pl = ctx.player, have = () => state.town.wrenches, places = ALL.filter((w) => !have().includes(w.id)).map((w) => ({ w, item: null, flash: rand(...W.glint), heard: false }));
  let act = null;                       // { q: place, step: 'reach' | 'show' | 'cap', t, touch, push, x, z, yaw, count, all, cap }

  if (have().length >= ALL.length && !state.goldCap) state.goldCap = true;      // a save from before the cap
  if (state.goldCap) pl.ch.setHat(GOLD_CAP);

  const shine = M.createGlint(), _v = new THREE.Vector3(); let shineT = 2;
  /** The golden cap catches the light now and then: from up there one would take it for his old one. */
  function shineCap(dt) {
    if (!shine.on && (!pl.onFoot || pl.ch.suited || pl.ch.look.hat !== GOLD_CAP.hat || (shineT -= dt) > 0)) return; if (!shine.on) { shineT = rand(...W.shine); shine.flash(); }
    pl.ch.bones.headTop.getWorldPosition(_v); shine.at(ctx.root, _v.x + 0.12, _v.y + 0.12, _v.z + 0.12); shine.update(dt, 0.75);
  }
  function make(q) { q.item = M.createGoldenWrench().rest(q.w); ctx.root.add(q.item.group); }

  // ---- found
  function take(q) {
    places.splice(places.indexOf(q), 1); have().push(q.w.id); const count = have().length, all = count >= ALL.length;
    addGems(TOWN.wrenchGems + (all ? TOWN.wrenchSetGems : 0)); addFame('wrench', pl.pos); const cap = all && !state.goldCap; if (cap) state.goldCap = true; save();
    events.emit('wrench:found', { count, total: ALL.length });
    if (pl.stack.count) {               // both arms full: it goes into the pocket by itself
      const g = q.item.group; hop(g, g.position.clone(), (o) => o.set(pl.pos.x, pl.pos.y + 0.6, pl.pos.z), { duration: 0.42, height: 0.6, scaleFrom: 1, scaleTo: 0.2, onComplete: () => q.item.dispose() });
      tell(count, all, cap); if (cap) pl.ch.setHat(GOLD_CAP); return;
    }
    const height = clamp(q.w.y + 0.06, 0.15, 1.2), S = M.createCharacter.MOVES.pick, slow = height < 0.5 ? 1.35 : 1; pl.ch.play('pick', { height });
    act = { q, count, all, cap, step: 'reach', t: 0, touch: S.touch * slow, x: 0, z: 0, yaw: Math.atan2(q.w.x - pl.pos.x, q.w.z - pl.pos.z), push: 0 };
  }
  function tell(count, all, cap) {
    const at = pl.pos; ctx.sfxAt(all ? 'wrench-all' : 'wrench-found', at, true);
    ui.toast(!all ? `Golden wrench ${count}/${ALL.length}` : cap ? `All ${ALL.length} golden wrenches! A golden cap, and ${TOWN.wrenchSetGems} gems.` : `All ${ALL.length} golden wrenches! ${TOWN.wrenchSetGems} gems.`);
    ui.floatText({ x: at.x, y: 2.1, z: at.z }, '+' + (TOWN.wrenchGems + (all ? TOWN.wrenchSetGems : 0)), 'gem');
    ctx.fx.sparkle({ x: at.x, y: 1.5, z: at.z }); if (all) ctx.fx.confetti({ x: at.x, y: 0.4, z: at.z });
  }
  const next = (step) => { act.step = step; act.t = 0; };
  function intoHand() {
    const g = act.q.item.group, hand = pl.ch.sockets.handR; act.q.item.mesh.castShadow = true; hand.updateWorldMatrix(true, false); hand.attach(g);      // where it is just now, seen from the hand
    act.inHand = true;
  }
  function away() {                     // the wrench is put away, the hands are free
    const a = act; act = null; pl.ch.setActivity(null); pl.ch.setMood('neutral'); a.q.item.dispose(); if (a.cap) pl.ch.setHat(GOLD_CAP); if (a.near) ctx.cam.reset();
  }
  function show(dt) {
    const a = act, g = a.q.item.group; a.t += dt; a.push = input.vector.mag > PUSH ? a.push + dt : 0;
    if (!pl.onFoot) { away(); return; }
    if (a.inHand) { g.position.lerp(GRIP, damp(16, dt)); g.quaternion.slerp(HELD, damp(16, dt)); }
    if (a.step === 'reach') {
      if (a.t < STOP) { pl.pace = 0.01; a.x = pl.pos.x; a.z = pl.pos.z; } else pl.hold = { x: a.x, z: a.z, yaw: a.yaw };      // he comes to a stand by himself first, then turns to it
      if (!a.inHand && a.t >= a.touch) intoHand();
      if (a.t < a.touch + 0.16) return;
      next('show'); pl.ch.setActivity('holdUp', { prop: false }); pl.ch.setMood('happy'); tell(a.count, a.all, a.cap); if (a.all) { a.near = true; ctx.cam.low(0.7, 0.12); }
    }
    if (a.step === 'show') {
      const len = a.all ? 2.2 : W.hold;
      if (a.push > 0.12 || a.t > len) { if (a.cap && a.push <= 0.12) { a.q.item.group.visible = false; pl.ch.setActivity(null); pl.ch.play('capToss'); next('cap'); } else away(); return; }
      pl.hold = { x: a.x, z: a.z, yaw: 0 };                                     // towards the camera
      const left = Math.min(len - a.t, a.t * 4); g.scale.setScalar(clamp(left / 0.22, 0.001, 1) ** 0.5);
      if (a.t > 0.35 && !a.lit) { a.lit = true; a.q.item.glint(); }
    } else if (a.step === 'cap') {      // the old cap goes up, a golden one comes down
      if (a.push > 0.12) { away(); return; } pl.hold = { x: a.x, z: a.z, yaw: 0 };
      if (a.t >= SWAP && !a.gold) { a.gold = true; pl.ch.setHat(GOLD_CAP); ctx.fx.poof({ x: a.x - 0.24, y: 1.75, z: a.z + 0.28 }, 0xffe27a); ctx.fx.sparkle({ x: a.x - 0.24, y: 2.25, z: a.z + 0.28 }); }
      if (a.t > 1.95 && !a.party) { a.party = true; ctx.fx.confetti({ x: a.x, y: 0.4, z: a.z }); }
      if (a.t > 2.35) { a.cap = false; away(); }
    }
  }

  return {
    get busy() { return !!act; }, get left() { return places.map((q) => q.w); }, get act() { return act; },
    find(id) { const q = places.find((o) => o.w.id === id); if (!q || act) return false; if (!q.item) make(q); take(q); return true; },
    sparks: () => places.some((q) => q.item?.group.visible && q.item.glinting),
    state: () => ({ found: have().length, busy: act?.step ?? null, cap: state.goldCap }),
    update(dt) {
      if (!ctx.game.started || !(dt > 0)) return; shineCap(dt); if (!townOpen()) return;
      if (act) show(dt);
      const free = !act && pl.onFoot;
      for (let i = places.length - 1; i >= 0; i--) {
        const q = places[i], w = q.w, near = ctx.near(w, 1) && districtOpen(w.d); if (q.item) q.item.group.visible = near;
        if (!near) continue; if (!q.item) make(q);
        const d = Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z);
        if ((q.flash -= dt) < 0) { q.flash = rand(...W.glint); q.item.glint(); } q.item.update(dt);
        if (!free) continue;
        if (d > W.again) q.heard = false; else if (d < W.hear && !q.heard) { q.heard = true; q.flash = 0.25; ctx.sfxAt('wrench-near', w); }
        if (d < W.reach && !act) take(q);
      }
      if (act) act.q.item.update(dt);
    },
    dispose() { if (act) away(); shine.dispose(); for (const q of places) q.item?.dispose(); },
  };
});
