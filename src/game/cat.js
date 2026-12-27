// The garage cat (docs/gameplay-overhaul/ONLY-YOU.md part C, numbers in CAT_LIFE). A pastime: nothing depends on it, it never costs anything but a tin.
//   One quiet moment after the second mechanic it sits at the edge of the lot and looks; on the next visit it is nearer; then it sits by the empty
//   bowl. Whoever fills the bowl has a cat. Save: state.cat. What it does all day: cat-acts.js; how it gets about: cat-walk.js; the model: models/play/cat.js.
// ctx.cat: { cat, walk, act, adopted, cosy (it is being stroked: no offers now), on(car) -> it lies on this car, state(), and for the dev tool: come(stage),
//            hungry(), want(name) }
import * as THREE from 'three';
import * as M from '../models/index.js';
import { CAT_LIFE as C } from '../config.js';
import { state, save, mechanicCount, trySpend, averagePayout } from '../core/state.js';
import { events } from '../core/events.js';
import { camTarget } from '../core/engine.js';
import { ui } from '../ui/index.js';
import { registerSystem } from './registry.js';
import { createCatWalk } from './cat-walk.js';
import { createCatActs } from './cat-acts.js';
import { Emote, Tag, detach, fmt, rand } from './util.js';
import { hop, popIn } from './tween.js';

registerSystem('cat', (ctx) => createCatSystem(ctx));

function createCatSystem(ctx) {
  const S = state.cat, B = C.bowl, pl = ctx.player, _v = new THREE.Vector3(), eyes = new THREE.Vector3();
  let cat = null, walk = null, acts = null, visit = null, bowl = null, tag = null, fillT = 0, feedT = 0, foodShown = -1, tapped = null, late = 0, unseen = 0;
  const emo = new Emote();

  // ---- the bowl: a price over it while it is empty, its tag with the name once the cat is yours (a tap = the next name)
  function setBowl() {
    if (bowl) return;
    bowl = M.createCatBowl(0); bowl.position.set(B.x, 0, B.z); bowl.rotation.y = 0.4; ctx.root.add(bowl);
    popIn(bowl, 1, 0.3);
  }
  const price = () => Math.max(2, Math.round(averagePayout() * C.tin));
  /** Is there room for a tin: nothing in the bowl, and it would eat it soon. */
  const empty = () => !S.bowl && feedT <= 0 && (S.stage < 4 || S.fed < C.meal * 0.6);
  function showTag() {
    const near = pl.onFoot && Math.hypot(pl.pos.x - B.x, pl.pos.z - B.z) < 2.6, kind = !near || (empty() && ctx.fishing?.treat) ? null : empty() ? 'price' : S.stage >= 4 ? 'info' : null;
    if (tag && tag.kind !== kind) dropTag();
    if (kind && !tag) {
      tag = new Tag({ text: '', kind }, 0.75); tag.kind = kind; tag.place(B.x, 0, B.z);
      const el = tag.label.el; if (kind === 'info' && el?.append) {       // it can be tapped, a finger's width round it
        const hit = document.createElement('i'); hit.style.cssText = 'position:absolute;inset:-10px -8px;pointer-events:auto'; hit.dataset.ui = ''; hit.addEventListener('pointerdown', rename); el.append(hit); tapped = hit;
      }
    }
    if (tag) { const text = kind === 'price' ? price() : C.names[S.name % C.names.length]; if (tag.shown !== text) { tag.shown = text; tag.setText(text); } }
  }
  /** (Labels are used again by others: nothing of ours stays on it.) */
  function dropTag() { tapped?.remove(); tapped = null; tag?.remove(); tag = null; }
  function rename(e) {
    e?.stopPropagation?.(); if (S.stage < 4) return;
    S.name = (S.name + 1) % C.names.length; save(); ui.sfx('click'); ctx.sfxAt('cat-meow', cat.group.position); acts?.called();
  }
  /** Standing at the empty bowl for a moment fills it: with a fish from the pier, a lunch box from the hatch, else with a tin for a few coins. */
  function feed(dt) {
    if (feedT > 0) {
      feedT -= dt; pl.face = { x: B.x, z: B.z };
      if (feedT <= 0) { pl.ch.setActivity(null); S.bowl = true; save(); if (S.stage < 3 && !visit) S.t = 3; acts?.called(); }
      return;
    }
    const on = pl.onFoot && empty() && !pl.workLift && Math.hypot(pl.pos.x - B.x, pl.pos.z - B.z) < B.reach && pl.speed < 0.4;
    fillT = on ? fillT + dt : 0; tag?.setProgress(on ? Math.min(1, fillT / 0.6) : 0);
    if (fillT < 0.6) return;
    fillT = -2;
    const fish = ctx.fishing?.treat ? ctx.fishing.giveTreat() : null, box = !fish && pl.stack.countOf('lunch') ? pl.stack.take('lunch') : null, cost = price();
    if (fish) hop(fish.group, fish.group.position.clone(), new THREE.Vector3(B.x, 0.12, B.z), { duration: 0.4, height: 0.5, scaleTo: 0.5, onComplete: () => fish.dispose() }); else
    if (box) hop(box, box.position.clone(), _v.set(B.x, 0.05, B.z).clone(), { duration: 0.35, height: 0.5, scaleTo: 0.3, onComplete: () => detach(box) });
    else if (!trySpend(cost)) { ui.sfx('error'); return; }
    else ui.floatText({ x: B.x, y: 1, z: B.z }, '-$' + fmt(cost), 'cash');
    if (!pl.stack.count) pl.ch.setActivity('feedCat', { prop: false });
    feedT = 1.1; ctx.sfxAt('lunch-open', B, true);
  }

  // ---- the cat comes into the world
  function make() {
    if (cat) return cat;
    S.coat ||= M.CAT_COATS[Math.floor(Math.random() * M.CAT_COATS.length)]; if (!S.met) { S.met = 1; S.name = Math.floor(Math.random() * C.names.length); }
    cat = M.createCat(S.coat); ctx.root.add(cat.group);
    walk = createCatWalk(ctx, cat);
    acts = createCatActs(ctx, { cat, walk, S, emo, eyes, eaten });
    return cat;
  }
  const hidden = (p) => !ctx.near(p, 1);
  /** In the picture of a phone held upright, clear of the buttons (ctx.near reaches further: it is for what must not stop at the edge). */
  const inView = (p) => Math.abs(p.x - camTarget.x) < 5.8 && p.z > camTarget.z - 11 && p.z < camTarget.z + 7;
  /** Where it would sit now: a place in the picture, not at the player's feet; null = none of them is. */
  const placeFor = (n) => (C.places[n] || [B]).find((p) => inView(p) && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) > C.shy + 0.8) || null;
  function put(p, yaw = 0) { make(); cat.group.position.set(p.x, 0, p.z); cat.group.rotation.y = yaw; walk.sync(); cat.setState('sit', { now: true }); }
  /** Nobody at the wheel, nothing going on: a good moment to be noticed. */
  const quiet = () => pl.onFoot && walkLot(pl.pos) && !pl.workLift && !ctx.specials?.current && !ui.anyModalOpen?.();
  const walkLot = (p) => p.x > -13 && p.x < 11 && p.z > -10.8 && p.z < 11;

  function beginVisit() {
    const n = Math.min(S.stage, 2), at = placeFor(n) || (C.places[n] || [B]).reduce((a, b) => (Math.abs(b.x - pl.pos.x) < Math.abs(a.x - pl.pos.x) ? b : a)), off = (q) => Math.hypot(q.x - at.x, q.z - at.z), door = C.from.filter(hidden).sort((a, b) => off(a) - off(b))[0];
    if (!door) { S.t = 4; return; }
    setBowl(); put(door); visit = { n, at, phase: 'come', t: 0, door, call: 2, seen: 0 }; late = 0;
    if (n >= 2 || S.bowl) { visit = null; S.stage = Math.max(S.stage, 3); acts.begin(); save(); }
  }
  function updateVisit(dt) {
    const q = visit, at = q.at, d = pl.onFoot ? Math.hypot(pl.pos.x - cat.group.position.x, pl.pos.z - cat.group.position.z) : 99;
    q.t += dt; if (inView(cat.group.position)) q.seen += dt; eyes.set(pl.pos.x, 1.2, pl.pos.z); cat.lookAt(d < 14 ? eyes : null);
    if (S.bowl && q.phase !== 'go') { visit = null; S.stage = 3; acts.begin(); save(); return; }
    if (q.phase === 'come') {
      if (cat.state !== 'stand') cat.setState('stand');
      walk.to(at.x, at.z, { speed: 1.3, yaw: Math.atan2(pl.pos.x - at.x, pl.pos.z - at.z) }); if (walk.update(dt) || q.t > 40) { q.phase = 'sit'; q.t = 0; walk.stop(); cat.setState('sit'); }
    } else if (q.phase === 'sit') {
      if (!walk.safe()) { cat.setState('stand'); q.phase = 'come'; q.t = 20; walk.update(dt); return; }
      if ((q.call -= dt) <= 0 && ctx.near(cat.group.position)) { q.call = rand(9, 14); cat.setState(cat.state === 'sit' ? 'lookUp' : 'sit'); ctx.sfxAt('cat-meow', cat.group.position); emo.show('happy', 1.8); }
      if (q.t < C.stay && (d > C.shy || q.t < 1)) return;
      q.phase = 'go'; q.t = 0; cat.setState('stand'); q.fast = d < C.shy;
      const c = cat.group.position, off = (a) => Math.hypot(a.x - c.x, a.z - c.z); q.door = C.from.filter((a) => hidden(a) && far(a) > off(a) * 0.6).sort((a, b) => off(a) - off(b))[0] || q.door;      // the nearest way out, not past the player
    } else {
      walk.to(q.door.x, q.door.z, { speed: q.fast ? 3.4 : 1.4 });
      if (walk.update(dt) || q.t > 60 || (q.t > 4 && hidden(cat.group.position))) { visit = null; cat.group.visible = false; if (q.seen >= C.seen || ++unseen > 3) { S.stage = q.n + 1; S.t = C.visits[S.stage]; unseen = 0; } else S.t = C.again; save(); }
    }
  }
  const far = (p) => Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z);

  /** The bowl is empty again. The first meal makes it yours. */
  function eaten() {
    const first = S.stage < 4; S.bowl = false; S.fed = C.meal; S.stage = 4; save();
    if (first) { ctx.fx.sparkle({ x: B.x, y: 0.8, z: B.z }); emo.show('star', 2.6); ctx.sfxAt('cat-chirp', cat.group.position, true); events.emit('cat:adopted', { coat: S.coat, name: C.names[S.name] }); }
  }

  if (S.stage > 0 || S.bowl) setBowl();
  if (S.stage >= 3) { put({ x: C.sun[0].x, z: C.sun[0].z }, C.sun[0].yaw); acts.begin(); }

  const sys = {
    get cat() { return cat; }, get walk() { return walk; }, get act() { return visit ? 'visit' : acts?.name ?? null; }, get adopted() { return S.stage >= 4; },
    get acts_() { return acts; }, get cosy() { return !!acts?.cosy; }, get bowl() { return bowl; }, get visit() { return visit; },
    /** It lies on this car, or is on its way up or down: the car waits (its claim keeps valet and player away). */
    on: (car) => acts?.car === car && !!car,
    state: () => ({ stage: S.stage, t: S.t, act: sys.act, visit: visit?.phase ?? null, fed: Math.round(S.fed), bowl: S.bowl, name: C.names[S.name], coat: S.coat, at: cat ? [+cat.group.position.x.toFixed(2), +cat.group.position.z.toFixed(2)] : null }),
    come(stage = S.stage) { S.stage = stage; S.t = 0; if (stage >= 3) { setBowl(); put(C.sun[0], 1); visit = null; acts.begin(); } else { visit = null; setBowl(); beginVisit(); } },
    rename, hungry() { S.fed = 0; }, want: (name) => acts?.want(name),
    update(dt) {
      if (!ctx.game.started || !(dt > 0)) return;
      if (bowl) { showTag(); feed(dt); const f = S.bowl ? 1 - (acts?.meal ?? 0) : 0; if (f !== foodShown) { foodShown = f; bowl.setFood(f); } }
      if (S.stage < 3 && !visit) {
        if (mechanicCount() < C.crew) return;
        if (quiet()) S.t = Math.max(0, S.t - dt);
        if (S.t <= 0 && (S.stage >= 2 || placeFor(S.stage) || (late += dt) > 60)) beginVisit();      // while its place is in the picture, or after a minute all the same
        return;
      }
      if (bowl && !S.told && S.stage < 4 && ctx.specials && Math.hypot(pl.pos.x - B.x, pl.pos.z - B.z) < 3.2) { S.told = 1; ctx.specials.hint('cat', 'An empty bowl. Fill it, and somebody may stay.'); }
      cat.group.visible = true; walk.look(dt);
      if (visit) updateVisit(dt); else { S.fed = Math.max(0, S.fed - dt); acts.update(dt); }
      if (ctx.near(cat.group.position, 1) || cat.busy || cat.playing) cat.update(dt);
      emo.update(dt, cat.group);
    },
    dispose() { acts?.dispose(); emo.remove(); dropTag(); cat?.dispose(); },
  };
  return sys;
}
