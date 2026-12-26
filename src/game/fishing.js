// Fishing off the end of the pier opposite the garage (docs/gameplay-overhaul/briefs/gameplay-5c.md part 2, numbers in FISHING). A pastime: nobody has to.
//   Stand at the rod's rest: the line goes out by itself. A shadow comes, looks, nibbles; when the float goes under, pull the stick away from the water.
//   Then it is on the hook (fish-fight.js): pull it in, give it line when it runs. What is caught goes into the bucket and onto the board beside the pier;
//   on the way back the bucket is emptied into the diner's fish box at the pier's foot, the cook pays. Save: state.fish. The water: fish-sea.js.
//   Stick held while nothing is on the line = walk away, at any moment. In the tussle a pull is a pull; towards the water for a while = let it swim.
// ctx.fishing: busy (the hands are at it: no special job now), phase, fight, kind, fish(id) the next one that bites (checks, dev tool), state()
import * as THREE from 'three';
import * as M from '../models/index.js';
import { FISHING as F, CAT_LIFE, SPECIALS, TOWN } from '../config.js';
import { state, save, addCash, addGems, townOpen } from '../core/state.js';
import { events } from '../core/events.js';
import { input } from '../core/input.js';
import { setCameraBounds } from '../core/engine.js';
import { ui } from '../ui/index.js';
import { registerSystem } from './registry.js';
import { rewardFor } from './specials.js';
import { createFight } from './fish-fight.js';
import { createShade, createLeap, createShoal, around } from './fish-sea.js';
import { Emote, Tag, clamp, damp, rand } from './util.js';
import { hop, popIn, popOut } from './tween.js';

const KINDS = F.kinds, IDS = Object.keys(KINDS), W = F.water, S = F.stand, C = F.crate, INFO = Object.fromEntries(M.CATCHES.map((c) => [c.id, c]));
const CAP = 0.075;                               // the crown of the cap above the bone at the top of the head
const PULLS = 0.3, REST = 0.15;                  // the stick: this far out it pulls, below this it is at rest
const inn = (r) => rand(r[0], r[1]);

/** What bites next: by weight, more often what the board does not have yet, the golden one at the latest after F.gold catches. The very first is a perch. */
export function pickCatch(s, rnd = Math.random) {
  if (!s.n) return 'perch'; if (s.dry >= F.gold && !s.best.goldfish) return 'goldfish';
  const w = IDS.map((id) => KINDS[id].w * (s.best[id] ? 1 : F.fresh)); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < IDS.length; i++) if ((r -= w[i]) < 0) return IDS[i]; return IDS[0];
}
/** What the cook pays for one, in round dollars. */
export const catchPay = (id) => { const v = Math.max(1, rewardFor(SPECIALS.express.mult) * F.share * KINDS[id].pay), step = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / step) * step; };

registerSystem('fishing', (ctx) => createFishing(ctx));

function createFishing(ctx) {
  const pl = ctx.player, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), emo = new Emote(), H = () => pl.ch.sockets;
  const out = { x: Math.sin(S.yaw), z: Math.cos(S.yaw) }, side = { x: Math.cos(S.yaw), z: -Math.sin(S.yaw) }, rec = () => state.fish;      // out: over the water; side: across it, to the right in the picture
  /** A place on the water: d metres ahead of the boss, s to the side. */
  const spot = (d, s, o = {}) => { o.x = S.x + out.x * d + side.x * s; o.z = S.z + out.z * d + side.z * s; return o; };
  let P = null, phase = 'idle', t = 0, armed = false, held = 0, cool = 0, wait = null, kind = null, K = null, fight = null, asked = null, at = { x: 0, z: 0, d: 0, s: 0, v: 0, out: 0, dir: 1 }, slack = 0.55, tag = null, inHand = null, jumpT = 4, bk = 'rest', sell = null, bounds = null, thrown = false, len = 0, gulp = null, treat = null, badge = null;
  const shoal = { next: Math.round(inn(F.shoal.after)), left: 0 };

  // ---- what stands there
  function make() {
    const sea = new THREE.Group(); sea.position.y = W; ctx.root.add(sea);
    const put = (o, x, y, z, yaw = 0) => { const g = o.group ?? o; g.position.set(x, y, z); g.rotation.y = yaw; ctx.root.add(g); return o; };
    const splashes = M.createSplashes(), float = M.createFloat(splashes), shade = createShade(), other = createShade(); sea.add(other.mesh, splashes.group, float.group, shade.mesh); float.setState('off'); float.group.scale.setScalar(1.6);      // a little larger than life: one sees it from the usual height
    P = { sea, splashes, float, shade, other, shoal: createShoal(sea), line: M.createFishingLine(), rod: M.createFishingRod(), rest: put(M.createRodRest(), F.rest.x, F.deck, F.rest.z, S.yaw), bucket: put(M.createBucket(0), F.bucket.x, F.deck, F.bucket.z, 0.5), board: put(M.createCatchBoard(), F.board.x, F.board.y, F.board.z, F.board.yaw), leap: createLeap(ctx.root) };
    P.board.group.scale.setScalar(F.board.scale); P.board.group.rotation.set(-F.board.lean, F.board.yaw, 0, 'YXZ'); posts(); P.rod.group.scale.setScalar(1.3); P.rest.hold(P.rod); ctx.root.add(P.line.mesh); P.color = P.line.mesh.material.color.clone(); P.board.set(Object.keys(rec().best)); fill(); if (rec().cap) wear();
  }
  /** The board stands on two piles in the water, a little behind it. */
  function posts() {
    const B = F.board, g = P.posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.07, 1.5, 7), new THREE.MeshLambertMaterial({ color: 0x7a5236 }), 2), m = new THREE.Matrix4(); g.castShadow = true;
    [-1, 1].forEach((s, i) => g.setMatrixAt(i, m.makeTranslation(B.x + s * 0.72 * Math.cos(B.yaw) - 0.12 * Math.sin(B.yaw), W + 0.32, B.z - s * 0.72 * Math.sin(B.yaw) - 0.2))); ctx.root.add(g);
  }
  const fill = () => P.bucket.setFish(Math.min(3, rec().bucket.length));

  // ---- the bucket: at the rest, in the left hand on the way, empty beside the fish box
  function bucketTo(where, now = false) {
    if (bk === where) return; bk = where; const b = P.bucket; b.removeFromParent();
    if (where === 'hand') { H().handL.add(b); return; }
    const p = where === 'rest' ? F.bucket : C.empty; ctx.root.add(b); b.position.set(p.x, F.deck, p.z); b.rotation.set(0, 0.5, 0); if (!now) popIn(b, 1, 0.25);
  }
  const hungry = () => ctx.cat?.adopted && !state.cat.bowl && state.cat.fed < CAT_LIFE.meal * 0.6, K0 = (id) => KINDS[id].gold;
  /** It hangs plumb from the hand, whatever the arm does. */
  function carryBucket() {
    const b = P.bucket, h = b.parent; h.updateWorldMatrix(true, false); h.getWorldQuaternion(_q).invert(); _b.set(0, 1, 0).applyQuaternion(_q); b.quaternion.copy(_q).multiply(pl.group.quaternion); _b.set(0, -0.375, -0.15).applyQuaternion(b.quaternion); b.position.copy(_b);
  }
  function updateBucket(dt) {
    const p = pl.pos, d = Math.hypot(p.x - C.x, p.z - C.z), free = pl.onFoot && !pl.stack.count;
    if (sell) {
      if ((sell.t -= dt) > 0) return; const id = rec().bucket.shift();      // (all of them within a third of a second: he may be running)
      if (!id) { if (sell.sum) ui.floatText({ x: C.x, y: 1.5, z: C.z }, '+$' + sell.sum.toLocaleString('en-US'), 'cash'); sell = null; if (!treat) bucketTo('crate'); else P.bucket.setFish(1); save(); return; }
      if (!treat && !INFO[id].odd && !K0(id) && hungry()) { treat = { id, t: F.treat }; return; }
      const c = M.createCatch(id), pay = catchPay(id), i = sell.i++; P.bucket.getWorldPosition(_a); _a.y += 0.3; ctx.root.add(c.group); fill(); sell.sum += pay; sell.t += sell.gap; addCash(pay, null, { gift: true });
      hop(c.group, _a.clone(), new THREE.Vector3(C.x, F.deck + 0.12, C.z), { duration: 0.36, height: 0.7, scaleFrom: 1, scaleTo: 0.6, onComplete: () => { c.dispose(); ctx.sfxAt('cash', C, true, { n: i }); } });
      return;
    }
    if (treat) {      // one stays in the bucket for the cat; if the hands are needed first, the cook gets it after all
      if (free && (treat.t -= dt) > 0) carryBucket(); else { addCash(catchPay(treat.id), null, { gift: true }); treat = null; bucketTo('crate'); fill(); } return;
    }
    if (bk === 'hand') { if (!free || p.z < 15.6 || (d < C.reach && rec().bucket.length)) { if (rec().bucket.length) sell = { t: 0, i: 0, sum: 0, gap: Math.min(0.06, 0.32 / rec().bucket.length) }; else bucketTo('crate'); } else carryBucket(); }
    else if (bk === 'crate' && free && phase === 'idle' && d < C.reach && pl.speed > 0.5 && Math.cos(pl.group.rotation.y) > 0.4) bucketTo('hand');      // on the way out again
  }

  // ---- phases
  function go(name) { phase = name; t = 0; }
  const act = (name) => pl.ch.setActivity(name, name ? { prop: false } : undefined);
  function begin() {
    go('take'); armed = input.vector.mag < REST; held = 0; H().handR.add(P.rod.group); P.rod.group.position.set(0, 0, 0); P.rod.group.rotation.set(0, 0, 0); P.rod.setBend(0.06); act('fishWait'); bucketTo('rest'); frame(F.cam.wait); ui.calm(true);
    events.emit('fishing:start', {});
  }
  function frame([x, z, zoom]) { ctx.cam.focus({ x, z }); ctx.cam.low(zoom, F.cam.tilt); }
  function cast() { go('cast'); thrown = false; pl.ch.play('cast'); ctx.sfxAt('rod-cast', pl.pos, true); at.d = F.far + rand(-0.25, 0.45); at.s = rand(-F.wide, F.wide); at.v = at.out = 0; spot(at.d, at.s, at); }
  /** A new one: how long until it comes, how often it only nibbles. */
  function plan(secs) {
    const s = rec(); kind = asked || pickCatch(s); asked = null; K = KINDS[kind]; const first = !s.n;
    if (shoal.left > 0) { shoal.left--; if (!K.size || K.gold) { kind = Math.random() < 0.6 ? 'sprat' : 'perch'; K = KINDS[kind]; } secs = inn(F.shoal.wait) + 1.9; } else if (P.shoal.on) P.shoal.show(false); else if (!first && --shoal.next <= 0) { shoal.next = Math.round(inn(F.shoal.after)); shoal.left = Math.round(inn(F.shoal.fish)); P.shoal.show(true, at.x, at.z); }
    wait = { first, quiet: Math.max(0.3, (first ? F.first.wait : secs) - (K.size ? 1.9 : 0)), step: 'quiet', t: 0, shy: first ? 1 : P.shoal.on ? 0 : K.shy ? Math.round(inn(K.shy)) : 0, side: Math.random() < 0.5 ? -1 : 1, bite: first ? F.first.bite : F.bite * (K.bite ?? 1) };
    P.float.setState('rest'); act('fishWait'); go('wait');
  }
  /** The first times the thumb is shown what to do: pull at the bite, let go when it runs. */
  function show(dt) {
    const n = rec().n; if (n > 2) return null; if (phase === 'bite') return t > 0.45 ? 'pull' : null; if (phase !== 'fight') return null;
    if (fight.phase === 'run') return input.vector.mag > PULLS && fight.strain > 0.08 ? 'let' : null; return fight.pull < 0.2 && (lazy += dt) > 0.9 ? 'pull' : ((fight.pull > 0.2 && (lazy = 0)), null);
  }
  let lazy = 0, nudged = false;
  function flee() { if (P.shade.on) { P.shade.fade(); wait.flee = { x: P.shade.x + out.x * 4 + 2 * wait.side, z: P.shade.z + 4 }; } }
  function updateWait(dt) {
    const q = wait, f = P.float.group.position, sh = P.shade; q.t += dt;
    if (q.step === 'quiet') { if (q.t < q.quiet) return; q.t = 0; if (!K.size) { q.step = 'odd'; return; } q.step = 'come'; const a = S.yaw * 0.6 + q.side * rand(0.3, 1.2); sh.look(K); sh.depth = 0.6; sh.put(f.x + Math.sin(a) * 3.1, f.z + Math.cos(a) * 2.6, a + Math.PI + q.side * 0.9); return; }
    if (q.step === 'odd') { if (q.t > 0.8) bite(); return; }
    if (q.step === 'come') { if (sh.swim(f.x + q.side * 0.1, f.z + 0.05, 1.7, dt, 2.6) < 0.62 || q.t > 4) { q.step = 'look'; q.t = 0; q.pause = rand(0.35, 1.1); } return; }
    if (q.step === 'look') {      // hangs before the float and looks at it
      sh.depth = 0.7; const d = Math.hypot(sh.x - f.x, sh.z - f.z); if (d < 0.5) { const a = Math.atan2(sh.x - f.x, sh.z - f.z); sh.mesh.position.x += Math.sin(a) * dt * 0.7; sh.mesh.position.z += Math.cos(a) * dt * 0.7; } sh.swim(f.x, f.z, 0.02, dt, 3);
      if (q.t > q.pause) { q.step = 'dart'; q.t = 0; } return;
    }
    if (q.step === 'dart') {
      sh.depth = 1; if (sh.swim(f.x, f.z, 3.2, dt, 9) > 0.09 && q.t < 0.8) return;
      if (q.shy-- <= 0) { bite(); return; } q.step = 'nip'; q.t = 0; P.float.setState('dip'); P.rod.setBend(0.16); ctx.sfxAt('float-dip', f, false, { shy: true }); return;
    }
    if (q.step === 'nip' && q.t > 0.42) { P.float.setState('rest'); P.rod.setBend(0.06); q.step = 'look'; q.t = 0; q.pause = rand(0.5, 1.4); }
  }
  function bite() { go('bite'); P.float.setState('pull'); P.shade.depth = 1; act('fishBite'); ctx.sfxAt('float-dip', P.float.group.position, true); P.rod.setBend(0.72); emo.show('star', 0.01); emo.remove?.(); }
  function strike() {
    const f = P.float.group.position; ctx.sfxAt('rod-strike', pl.pos, true); P.splashes.splash(f.x, f.z, 0.9); at.far = at.d = (f.x - S.x) * out.x + (f.z - S.z) * out.z; at.s = (f.x - S.x) * side.x + (f.z - S.z) * side.z; at.v = at.out = 0;
    fight = createFight(K, { easy: wait.first, absent: F.absent, len: wait.first ? F.first.len : K.len, on: (e) => onFight(e) }); go('fight'); act('fishPull'); frame(F.cam.fight);
  }
  function onFight(e) {
    const f = P.float.group.position;
    if (e === 'sign') { at.dir = at.s > 0.7 ? -1 : at.s < -0.7 ? 1 : Math.random() < 0.5 ? -1 : 1; P.splashes.splash(f.x, f.z, 0.45); }
    if (e === 'run') { at.v = at.dir * (1.5 + K.force * 1.2); if (Math.random() < (K.leap || 0) && !P.leap.flying) jump(kind, { x: at.x, z: at.z }, spot(at.d + 0.35, at.s + at.dir * (0.7 + 0.45 * K.size)), 0.5 + 0.35 * K.force); }
    if (e === 'calm' && !gulp && fight.left < 0.75 && F.gulp.of.includes(kind) && rec().n >= F.gulp.from && Math.random() < F.gulp.chance) gulp = { t: 0, id: asked === null ? F.gulp.by[Math.floor(Math.random() * F.gulp.by.length)] : 'pike' };
    if (e === 'heave') { P.splashes.splash(f.x, f.z, 1); ctx.sfxAt('rod-strike', pl.pos, true); }
  }
  /** Out of the water and in again, with drops on both sides. */
  function jump(id, a, b, high) {
    P.splashes.splash(a.x, a.z, 0.9); ctx.sfxAt('float-plop', a);
    P.leap.fly(id, new THREE.Vector3(a.x, W, a.z), new THREE.Vector3(b.x, W, b.z), { high, time: 0.55 + high * 0.45, end: () => { P.splashes.splash(b.x, b.z, 0.8); P.splashes.ring(b.x, b.z, 0.9); ctx.sfxAt('float-plop', b); } });
  }
  function updateFight(dt, pull) {
    const r = fight.step(dt, pull), run = fight.phase === 'run', st = input.vector, k = clamp(fight.left, 0, 1), wide = 0.35 + 0.9 * k;
    at.out += ((run ? 0.55 : fight.heave ? -0.2 : 0) - at.out) * damp(run ? 3 : 2, dt); at.v += ((run ? at.dir * (1.1 + K.force) : 0.35 * Math.sin(fight.time * 1.7)) + (st.x * side.x + st.z * side.z) * pull * 0.9 - at.v) * damp(3, dt); at.s += at.v * dt;
    if (Math.abs(at.s) > wide) { at.s += (Math.sign(at.s) * wide - at.s) * damp(8, dt); if (Math.sign(at.dir) === Math.sign(at.s)) at.dir = -at.dir; }
    at.d += (F.near + (at.far - F.near) * k + at.out - at.d) * damp(7, dt); spot(at.d, at.s, at); const f = P.float.group.position; f.x = at.x; f.z = at.z;
    const j = P.leap.flying ? 0 : 1, sh = P.shade; if (K.size) { sh.depth = j; if (!sh.on) sh.put(at.x, at.z, S.yaw); const m = P.float.mesh.position, off = run || fight.phase === 'sign' ? 1.2 : -1.2, w = off > 0 ? at.dir * 1.3 : 0.5 * Math.sin(fight.time * 3); sh.mesh.position.x = at.x + m.x; sh.mesh.position.z = at.z + m.z; sh.swim(at.x + m.x + out.x * off + side.x * w, at.z + m.z + out.z * off + side.z * w, 0, dt, 9); }      // its nose towards the pier while it comes, away when it runs: the sign to let go
    P.rod.setBend(clamp(fight.bend + (run ? 0.05 * Math.sin(fight.time * 31) : 0.02 * Math.sin(fight.time * 13)), 0, 1)); act(pull < 0.25 ? 'fishWait' : run ? 'fishBite' : 'fishPull');
    if (pull > 0.25) ctx.sfxAt('reel', pl.pos, true, { load: clamp(fight.bend * 0.75 + fight.strain * 0.3, 0, 1) });
    if (gulp && swallow(dt)) return; if (r === 'landed') land(); else if (r === 'away') lost();
  }
  /** A large shadow comes from the side, there is a boil, and now something quite different hangs on the line. */
  function swallow(dt) {
    const o = P.other, g = gulp; if (!g.t) { o.look(KINDS[g.id]); o.depth = 0.95; o.put(at.x + side.x * 3 * at.dir + out.x * 1.2, at.z + side.z * 3 * at.dir + out.z * 1.2, S.yaw); } g.t += dt;
    if (o.swim(at.x, at.z, 4.2, dt, 9) > 0.25 && g.t < 2) return false; const f = P.float.group.position; gulp = null; o.fade(); o.mesh.visible = false; kind = g.id; K = KINDS[kind]; P.shade.look(K); P.splashes.splash(f.x, f.z, 1); P.splashes.ring(f.x, f.z, 1.3); ctx.sfxAt('float-dip', f, true); ctx.sfxAt('fish-out', f, true);
    at.far = Math.max(F.far, at.d); fight = createFight(K, { absent: F.absent, len: K.len * 0.85, on: (q) => onFight(q) }); if (K.leap) jump(kind, { x: at.x, z: at.z }, spot(at.d + 0.7, at.s + at.dir * 0.6), 0.85); return true;
  }
  function lost() { const f = P.float.group.position; ctx.sfxAt('fish-away', f, true); P.splashes.splash(f.x, f.z, 0.5); P.shade.fade(); P.leap.stop(); P.float.setState('rest'); P.rod.setBend(0.04); act('fishWait'); pl.ch.setMood('neutral'); fight = null; gulp = null; P.other.fade(); armed = false; go('lost'); }

  // ---- out of the water, into the hand, onto the board
  function land() {
    const s = rec(), f = P.float.group.position, info = INFO[kind], fresh = !s.best[kind], cm = info.odd ? 1 : Math.round(K.cm[0] + (K.cm[1] - K.cm[0]) * Math.random() ** 1.7), best = !fresh && cm > s.best[kind];
    gulp = null; P.other.fade(); s.n++; s.dry = K.gold ? 0 : s.dry + 1; if (fresh || best) s.best[kind] = cm; if (s.bucket.length < 60) s.bucket.push(kind); fight = null; armed = false; len = fresh || K.gold ? 3 : 2.1; go('land'); frame(fresh ? F.cam.fresh : F.cam.show);
    ctx.sfxAt('fish-out', f, true); P.splashes.splash(f.x, f.z, 1); P.splashes.ring(f.x, f.z, 1.1); P.shade.fade(); P.leap.stop(); P.float.setState('off'); P.line.mesh.visible = false; P.rod.setBend(0.02); act('fishShow'); pl.ch.setMood('happy');
    const text = info.odd ? info.name : `${info.name}, ${cm} cm`; const got = { fresh, best, text, big: info.odd ? 1.35 : 1.25 + 0.6 * clamp((cm - K.cm[0]) / (K.cm[1] - K.cm[0]), 0, 1) };
    P.leap.fly(kind, new THREE.Vector3(f.x, W, f.z), (o) => H().handL.getWorldPosition(o), { high: 0.75, time: 0.62, end: () => shown(got) }).group.scale.setScalar(got.big);
    if (kind === 'bottle') addGems(F.gems.bottle); save(); events.emit('fishing:catch', { id: kind, cm, fresh, best });
  }
  function shown({ fresh, best, text, big = 1.35 }) {
    if (phase !== 'land') return; inHand = M.createCatch(kind); inHand.hang(H().handL, pl.group); inHand.group.scale.setScalar(big); go('show');
    ctx.sfxAt(K.gold ? 'catch-gold' : INFO[kind].odd ? 'catch-odd' : fresh ? 'catch-new' : 'cash-pick', pl.pos, true); if (INFO[kind].odd && fresh) ctx.sfxAt('catch-new', pl.pos, true);
    tag = new Tag({ text: (fresh ? 'New! ' : best ? 'Record! ' : '') + text, kind: 'info' }, 2.15); tag.place(pl.pos.x, F.deck, pl.pos.z);
    if (fresh) { P.board.set(Object.keys(rec().best)); P.board.flash(kind); } if (K.gold) ctx.fx.confetti({ x: pl.pos.x, y: 0.4, z: pl.pos.z }); if (!rec().cap && IDS.every((id) => rec().best[id])) full(); if (kind === 'bottle') ui.floatText({ x: pl.pos.x, y: 1.6, z: pl.pos.z }, '+' + F.gems.bottle, 'gem');
  }
  /** All fourteen on the board: gems, and a little fish on the cap for good. */
  function full() { rec().cap = true; addGems(F.gems.all); save(); ui.toast(`All ${IDS.length} on the board! A fisher's cap, and ${F.gems.all} gems.`); ctx.sfxAt('honour', pl.pos, true); ctx.fx.confetti({ x: pl.pos.x, y: 0.4, z: pl.pos.z }); wear(); }
  function wear() { const top = pl.ch.bones?.headTop; if (badge || !top) return; badge = M.createCatch('perch'); badge.group.scale.setScalar(0.78); badge.group.position.set(-0.19, CAP, 0.07); badge.group.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.35, 'YXZ'); top.add(badge.group); }
  /** The catch goes from the hand into the bucket. */
  function keep() {
    tag?.remove(); tag = null; if (!inHand) return; const c = inHand; inHand = null; c.group.getWorldPosition(_a); ctx.root.add(c.group); c.group.position.copy(_a); c.group.rotation.set(0, 0, 0);
    hop(c.group, _a.clone(), () => P.bucket.getWorldPosition(_b).clone().setY(_b.y + 0.3), { duration: 0.34, height: 0.35, scaleFrom: c.group.scale.x, scaleTo: 0.8, onComplete: () => { c.dispose(); fill(); ctx.sfxAt('float-plop', F.bucket); } });
  }
  function leave() {
    if (phase === 'land') { P.leap.stop(); } keep(); fill(); fight = null; P.leap.stop(); P.shade.fade(); P.other.fade(); P.shoal.show(false); gulp = null; P.float.setState('off'); P.line.mesh.visible = false; P.rest.hold(P.rod); ui.nudge(null); act(null); pl.ch.setMood('neutral'); ctx.cam.reset(); ui.calm(false); go('idle'); cool = 0.9;
    if (rec().bucket.length && pl.onFoot) bucketTo('hand'); events.emit('fishing:end', {});
  }

  // ---- the stick
  function stick(dt) {
    const v = input.vector, on = v.mag > PULLS, off = v.x * out.x + v.z * out.z < 0.5 * Math.hypot(v.x, v.z); if (v.mag < REST) { if (phase === 'show' && held > 0 && t > 0.5) t = Math.max(t, len); armed = true; held = 0; }      // (a flick while he shows it: on with the next one)
    if (phase === 'fight') { held = on && !off ? held + dt : 0; if (held > 0.8) { lost(); leave(); return 0; } return on && off ? 1 : 0; }
    if (phase === 'show' && t > 1.7) armed = true;                       // still pulling since the fish came out: now it means going
    if (!on || !armed) return 0;
    if (phase === 'bite') { if (off) { armed = false; strike(); } return 0; }
    if (held === 0 && phase === 'wait') {                                 // pulled for nothing: the float hops, a fish that was near is off
      const f = P.float.group.position; P.rod.setBend(0.4); if (Math.hypot(f.x - S.x, f.z - S.z) > F.near + 0.6) { f.x -= out.x * 0.25; f.z -= out.z * 0.25; } P.splashes.ring(f.x, f.z, 0.7); ctx.sfxAt('float-plop', f, true); if (wait.step !== 'quiet') { flee(); const w = wait; plan(inn(F.again)); wait.flee = w.flee; }
    }
    held += dt; if (held > F.leave) leave(); return 0;
  }

  const sys = {
    get busy() { return phase !== 'idle'; }, get phase() { return phase; }, get fight() { return fight; }, get kind() { return kind; }, get step() { return wait?.step; }, get props() { return P; }, get bucketAt() { return bk; },
    /** A fish for the cat is in the bucket in his hand; giveTreat(): it is taken out (cat.js throws it into the bowl). */
    get treat() { return treat?.id ?? null; }, giveTreat() { const id = treat.id, c = M.createCatch(id); P.bucket.getWorldPosition(_a); treat = null; ctx.root.add(c.group); c.group.position.copy(_a); c.group.position.y += 0.3; bucketTo('crate'); fill(); return c; },
    fish(id) { asked = id; }, state: () => ({ phase, t: +t.toFixed(2), step: wait?.step, kind, left: fight && +fight.left.toFixed(2), bend: P && +P.rod.bend.toFixed(2), strain: fight && +fight.strain.toFixed(2), run: fight?.phase, bucket: bk, ...rec() }),
    update(dt) {
      if (!ctx.game.started || !(dt > 0)) return; if (!P) { if (!townOpen()) return; make(); }
      const p = pl.pos, onPier = pl.onFoot && p.z > TOWN.pier.minZ - 0.3 && p.z < TOWN.pier.maxZ && Math.abs(p.x) < 1; if (onPier) pl.group.position.y = F.deck * clamp((p.z - 16.75) / 0.3, 0, 1);
      // the camera goes along onto the pier; elsewhere the town's own limits hold
      const maxZ = phase !== 'idle' ? 28 : onPier ? Math.max(TOWN.camClamp.maxZ, 15.5 + (p.z - 17) * 1.05) : TOWN.camClamp.maxZ; if (maxZ !== bounds) { bounds = maxZ; setCameraBounds({ ...TOWN.camClamp, maxZ }); }
      updateBucket(dt); t += dt; cool -= dt;
      if (phase === 'idle') {
        if (pl.onFoot && p.z > S.from && Math.abs(p.x) < 1 && p.z < TOWN.pier.maxZ && !pl.stack.count && pl.stillT > S.still && cool <= 0 && !sell && !ui.anyModalOpen?.()) begin();
        else if (ctx.near(S, 4) && (jumpT -= dt) < 0) { jumpT = rand(7, 15); const o = around(1), x = 1.8 + 1.4 * o.x, z = 28.4 + 1.2 * o.z, id = ['sprat', 'perch', 'pike', 'moonfish'][Math.floor(Math.random() * 4)]; if (!P.leap.flying) jump(id, { x, z }, { x: x + (o.x > 0 ? -1 : 1), z: z + 0.2 }, 0.7); }
      } else if (!pl.onFoot || Math.hypot(p.x - S.x, p.z - S.z) > 1.7) leave();
      else {
        const pull = stick(dt); if (phase !== 'idle') { pl.hold = { x: S.x, z: S.z, yaw: phase === 'land' || phase === 'show' ? 0.12 : S.yaw }; pl.stillT = 0; }
        if (phase === 'take') { if (t > 0.35) cast(); }
        else if (phase === 'cast') { if (!thrown && t > 0.62) { thrown = true; P.float.throwTo(P.rod.tip(_a), at.x, at.z); P.rod.setBend(0.2); } if (thrown && t > 0.62 + 0.75) { ctx.sfxAt('float-plop', at, true); P.rod.setBend(0.06); plan(inn(F.wait)); } }
        else if (phase === 'wait') { updateWait(dt); if (held === 0 && wait.step !== 'nip') P.rod.setBend(0.06); if (wait.flee) P.shade.swim(wait.flee.x, wait.flee.z, 4, dt, 9); }
        else if (phase === 'bite') { P.rod.setBend(0.66 + 0.14 * Math.sin(t * 13)); if (t > wait.bite) { ctx.sfxAt('float-plop', at); P.rod.setBend(0.06); flee(); const w = wait; plan(inn(F.again)); wait.first = w.first && !rec().n; wait.flee = w.flee; } }
        else if (phase === 'fight') updateFight(dt, pull);
        else if (phase === 'land') { if (t > 1.2) shown({ text: INFO[kind].name }); }
        else if (phase === 'show') { if (t > len) { keep(); frame(F.cam.wait); cast(); } }
        else if (phase === 'lost') { if (t > 1.1) { P.line.mesh.visible = false; P.float.setState('off'); frame(F.cam.wait); cast(); } }
      }
      if (phase === 'bite' || phase === 'fight' || nudged) { const k = show(dt); nudged = !!k; ui.nudge(k); }
      draw(dt);
    },
    dispose() { if (phase !== 'idle') leave(); badge?.dispose(); tag?.remove(); emo.remove(); if (P) { P.leap.dispose(); P.shade.dispose(); for (const o of [P.splashes, P.float, P.line, P.rod, P.rest, P.board, P.other, P.shoal]) o.dispose(); P.posts.geometry.dispose(); P.posts.material.dispose(); P.posts.dispose(); P.posts.removeFromParent(); P.bucket.removeFromParent(); P.sea.removeFromParent(); } setCameraBounds(null); },
  };
  function draw(dt) {
    const see = phase !== 'idle' || ctx.near(S, 5); if (!see) return;
    P.splashes.update(dt); P.float.update(dt); P.shade.update(dt); P.other.update(dt); P.shoal.update(dt, at.x, at.z); P.leap.update(dt); P.board.update(dt); inHand?.update(dt); if (tag) tag.place(pl.pos.x, F.deck, pl.pos.z);
    const wet = P.float.state !== 'off' && phase !== 'idle', leap = P.leap.flying && phase === 'fight'; if (wet) P.rod.aim(leap ? P.leap.mouth(_b) : P.float.top(_b)); P.rod.update(dt);
    if (!wet || (phase === 'cast' && !thrown)) { P.line.mesh.visible = false; return; }
    const want = phase === 'fight' ? (fight.pull > 0.3 || fight.phase === 'run' ? 0 : 0.35) : phase === 'bite' ? 0 : P.float.flying ? 0.15 : phase === 'lost' ? 0.9 : 0.55; slack += (want - slack) * damp(9, dt);
    P.rod.tip(_a); P.line.set(_a, leap ? P.leap.mouth(_b) : P.float.top(_b), slack); P.line.mesh.material.color.copy(P.color).lerp(RED, fight ? clamp(fight.strain * 1.3, 0, 1) : 0);
  }
  return sys;
}
const RED = new THREE.Color(0xff5a3c);
