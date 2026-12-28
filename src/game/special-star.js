// Star customer: a celebrity's club car gets the whole treatment, shop by shop, all by the player's hand: repair in the garage, a colour of their
// choice in the Spray Bay (if owned), a run through the car wash (if owned). The player drives it from one to the next and works at each; staff
// leave it alone, a booth and the wash are kept free once it is close (holds). Meanwhile the star is with the fans at the kerb, and stands at the
// way out of the wash when the car rolls out shining. Pay: STAR.mult average cars for each shop, fame and a signed photo (models/special/star.js).
// No clock. Nobody near it for STAR.away seconds, or left standing on the road: the crew finishes it and brings it back for normal pay.
// Phases: offer -> work (lift) -> board -> seat -> back -> road -> work (booth) -> board ... -> road -> tunnel -> out -> meet -> over; or fetch.
import { STAR, LAYOUT, PAINT, PAINT_COLORS, WASH, TOWN, PLAYER } from '../config.js';
import { state, save, townOpen, unlockedPartTypes, repairPayout, addFame, addGems } from '../core/state.js';
import { ui } from '../ui/index.js';
import { createCharacter, randomCustomerLook, valetLook } from '../models/index.js';
import { STARS, createPhoto } from '../models/special/star.js';
import { registerSpecial, rewardFor } from './specials.js';
import { ZONES, bayZone } from './guide-steps.js';
import { rightOfWay } from './special-road.js';
import { fetchCar } from './fetch.js';
import { lendToPaint } from './paint.js';
import { shirtOf } from './getin.js';
import { Walker } from './walker.js';
import { tween } from './tween.js';
import { camera } from '../core/engine.js';
import { detach, rand } from './util.js';

const S = STAR, SPOT = LAYOUT.bossSpot, K = WASH.kioskStop, KERB_Z = LAYOUT.street.sidewalkZ;
const paintOf = (ctx) => { const p = ctx.facilities.paint; return p?.bays.active.length && p.stations.list.length ? p : null; };
/** The shops a star's car goes through today, in order. */
export const shopsOf = (ctx) => ['repair', ...(paintOf(ctx) ? ['paint'] : []), ...(ctx.wash ? ['wash'] : [])];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cssOf = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');
const apart = (a, b) => Math.hypot(((a >> 16) & 255) - ((b >> 16) & 255), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255));

// ------------------------------------------------------------------ the fans
/** Two or three people who come along the pavement, film with their phones and cheer; they step aside for cars and walk off at the end. */
function createFans(ctx) {
  const list = [];
  let look = null, leaving = false, wait = 0;
  const place = (f, p) => { f.home = p; const z = f.pos.z > KERB_Z - 0.2 ? [] : [{ x: f.pos.x, z: KERB_Z }]; f.path = Math.abs(p.x - f.pos.x) > 3 ? [...z, { x: p.x > 20 ? S.out.by : p.x, z: KERB_Z }, ...(p.x > 20 ? [{ x: S.out.by, z: p.z }] : []), { x: p.x, z: p.z }] : [{ x: p.x, z: p.z }]; };
  return {
    come(places) {
      places.slice(0, S.fans).forEach((p, i) => {
        const f = new Walker(createCharacter(randomCustomerLook()), rand(2.4, 2.9));
        f.pos.set(i === 1 ? 21 : -10.2 - i * 0.7, 0, KERB_Z); f.group.rotation.y = f.yaw = i === 1 ? -Math.PI / 2 : Math.PI / 2; f.t = rand(1, 4); f.film = false;
        f.mover = { pos: f.pos, radius: 0.3, ped: true, hidden: true, fan: true }; ctx.movers.push(f.mover); ctx.root.add(f.group); place(f, p); list.push(f);
      });
    },
    go(places) { list.forEach((f, i) => place(f, places[i])); },
    watch(fn) { look = fn; },
    cheer() { for (const f of list) { f.t = rand(2.5, 4); f.ch.play('cheer'); } },
    /** They walk off, `after` seconds from now. */
    leave(after = 0) { if (!leaving && !wait) wait = after + 0.01; },
    get done() { return leaving && !list.length; },
    off() { leaving = true; list.forEach((f, i) => { f.path = [{ x: f.pos.x > 20 ? S.out.by : f.pos.x, z: f.pos.z }, { x: f.pos.x > 20 ? S.out.by : f.pos.x, z: KERB_Z }, { x: f.pos.x + (i % 2 ? -18 : 18), z: KERB_Z }]; }); },
    update(dt) {
      if (wait > 0 && (wait -= dt) <= 0) { wait = 0; this.off(); }
      for (let i = list.length - 1; i >= 0; i--) {
        const f = list[i], idle = !f.path.length;
        if (idle && !leaving) { const at = look?.(); if (at) f.idleYaw = Math.atan2(at.x - f.pos.x, at.z - f.pos.z); }
        if (f.film !== (idle && !leaving)) { f.film = idle && !leaving; f.ch.setActivity(f.film ? 'readPhone' : null); }
        f.mover.hidden = idle;
        if (idle && (f.t -= dt) < 0) { f.t = rand(4, 9); f.ch.play(pick(['goodbye', 'cheer', 'nod'])); }
        if (f.giveWay(dt, ctx.allCars)) { f.cur = 0; f.ch.update(dt, 0); if (idle && f.home) f.path = [{ x: f.home.x, z: f.home.z }]; } else f.step(dt);
        if (leaving && (!f.path.length || !ctx.near(f.pos, 2))) { this.drop(f); }
      }
    },
    drop(f) { const m = ctx.movers.indexOf(f.mover); if (m >= 0) ctx.movers.splice(m, 1); detach(f.group); list.splice(list.indexOf(f), 1); },
    get count() { return list.length; },
    dispose() { for (const f of list.slice()) this.drop(f); },
  };
}

/** The signed photo: from the star's hand up in front of the player's eyes, then away to the wall. */
function givePhoto(ctx, id, from) {
  const p = createPhoto(id), g = p.group, a = { x: from.x, z: from.z }, pl = ctx.player;
  ctx.root.add(g); ctx.sfxAt('photo', from, true);
  tween({ duration: 2.4, onUpdate: (e, k) => {
    const up = Math.min(1, k / 0.22), u = 1 - (1 - up) ** 3, out = Math.max(0, (k - 0.84) / 0.16);
    g.position.set(a.x + (pl.pos.x - a.x) * u, 1.2 + 2.1 * u + out * 2.2, a.z + (pl.pos.z - a.z) * u);
    g.quaternion.copy(camera.quaternion); g.rotateZ((1 - u) * 1.4 + Math.sin(k * 9) * 0.05); g.scale.setScalar(Math.max(0.001, (0.4 + 2.2 * u) * (1 - out)));
  }, onComplete: () => p.dispose() });
}

registerSpecial('star', {
  icon: 'star', away: S.away,
  hintAt: 'arrive', hint: 'A star wants the full treatment. You drive the car from shop to shop!',
  can: (ctx) => townOpen() && shopsOf(ctx).length > 1,
  look(ctx, { star } = {}) {
    const have = state.specials.photos, open = STARS.filter((s) => !have.includes(s.id)), s = STARS.find((q) => q.id === star) || pick(open.length ? open : STARS);
    return { ...s.car, star: s.id };
  },
  driver: (look) => STARS.find((s) => s.id === look.star).look,
  types() { const p = unlockedPartTypes().slice(), out = []; while (p.length && out.length < S.jobs) out.push(...p.splice(Math.floor(Math.random() * p.length), 1)); return out; },
  begin(car, ctx, sys, { colour } = {}) {
    const pl = ctx.player, who = STARS.find((s) => s.id === car.look.star), paint = paintOf(ctx), steps = shopsOf(ctx).map((id) => ({ id, done: false })), repairs = car.types.slice();
    const stock = paint ? Object.keys(paint.stations.map) : [], other = stock.filter((k) => apart(PAINT_COLORS[k].hex, car.look.color) > PAINT.sameColorDist);
    const key = stock.includes(colour) ? colour : pick(other.length ? other : stock), hex = PAINT_COLORS[key]?.hex;
    const reward = rewardFor(S.mult.map((m) => m * steps.length)); car.promise(reward);
    // dust from the road; somebody wipes it off before the paint, else the wash takes the mud
    car.washDirt = ctx.wash ? (paint ? 0.3 : 0.8) : 0; car.model.setDirt?.(car.washDirt);
    const road = rightOfWay(ctx, car), fans = sys.keep(createFans(ctx)), own = { rides: false, area: () => TOWN.bounds, driven };
    let phase = 'offer', step = 0, bay = null, enter = 0, alone = 0, still = 0, held = 0, crew = false, back = null, fetch = null, posing = 0, slow = 0;
    const star = () => sys.current?.driver, next = () => steps[step]?.id || 'home', go = (name) => { phase = name; sys.phase('star'); };
    const dist = (p) => Math.hypot(car.pos.x - p.x, car.pos.z - p.z);
    const booths = () => paint.bays.active.filter((b) => b.canCapture).sort((a, b) => dist(a) - dist(b));

    // ---------------------------------------------------------------- where the star is meanwhile
    const walk = (path, yaw) => { const d = star(); if (!d || ['hopOut', 'boarding', 'leaving', 'gone'].includes(d.state)) return; d.stroll(path, yaw); posing = 2; };
    const toFans = () => { const d = star(); if (d) walk([{ x: d.pos.x, z: 1 }, { x: S.kerb.by, z: 1 }, { x: S.kerb.by, z: 8.9 }, { x: S.kerb.x, z: S.kerb.z }], 0); fans.watch(() => star()?.pos); };
    const toWash = () => {
      const d = star(); if (!d) return; d.speed = 4;
      walk([...(d.pos.z < 8 ? [{ x: d.pos.x, z: 1 }, { x: S.kerb.by, z: 1 }, { x: S.kerb.by, z: 8.9 }, { x: S.kerb.x, z: S.kerb.z }] : []), { x: S.kerb.x, z: KERB_Z }, { x: 24.3, z: KERB_Z }, { x: S.out.x, z: S.out.z }], Math.PI * 0.85);
      fans.go(S.out.fans);
    };
    const toSpot = () => { const d = star(), far = d && d.pos.x > 12; if (d) walk([...(far ? [{ x: 24.3, z: 8.4 }, { x: 24.3, z: KERB_Z }, { x: S.kerb.x, z: KERB_Z }, { x: S.kerb.x, z: S.kerb.z }] : []), ...(d.pos.z > 4 ? [{ x: S.kerb.by, z: 8.9 }] : []), { x: S.kerb.by, z: 1.4 }, { x: SPOT.x + 1.35, z: 1.4 }], -0.6); fans.go(S.kerb.fans); };

    // ---------------------------------------------------------------- a shop
    /** A bay says the work is done (instead of paying). */
    function bayDone(b) {
      steps[step].done = true; step++; sys.phase('star'); phase = 'down';
      ctx.sfxAt('step-done', car.pos, true); ctx.fx.confetti({ x: car.pos.x, y: 0.6, z: car.pos.z });
      b.model.setLight?.('done');
      if (b.fac === paint) { state.town.stats.resprays = (state.town.stats.resprays | 0) + 1; car.look.color = hex; }
      star()?.emote('happy', 2);
      b.lowerAndRelease(car);
    }
    function bayReady() {
      if (crew) { crewDrives(); return; }
      go('board'); enter = alone = 0; car.docked = car.dockHid = false;
      car.tag.setVisible(true); car.markJobsDirty();
    }
    /** Backwards out of the bay with somebody in it. */
    function leaveBay(then) {
      const b = bay, z = b.fac === paint ? PAINT.exitLaneZ + 0.2 : LAYOUT.exitLaneZ;
      b.release(car); car.lift = null; bay = null; back?.(); back = null;
      car.pos.y = 0; car.mode = 'ride'; own.rides = true; car.tag.setVisible(false);
      car.setPath([{ x: b.x, z }], { reverse: true, restYaw: Math.PI });
      car.onRide = () => { own.rides = false; car.onRide = null; then(); };
      ctx.sfxAt('engine', car.pos);
    }
    function enterBooth(b) {
      go('work'); bay = b; alone = slow = 0;
      back = lendToPaint(car, paint, key, S.cans);
      car.tag.setVisible(true);
      b.capture(car, 'player');
      car.washDirt = 0; car.model.setDirt?.(0);
    }

    // ---------------------------------------------------------------- the road
    function toRoad() {
      go('road'); still = held = 0; car.mode = 'driven';
      if (next() === 'paint') toFans(); else if (next() === 'wash') toWash(); else toSpot();
    }
    function driven(dt) {
      if (phase === 'seat') { go('back'); leaveBay(toRoad); return; }
      if (phase !== 'road') return;
      const to = next();
      let busy = false;
      if (to === 'paint') { const b = paint.bays.active.find((q) => q.canCapture && q.inCapture(car.pos)); if (b) { enterBooth(b); return; } busy = !booths().length && car.pos.x < -20; }
      else if (to === 'wash') {
        if (!ctx.wash) { washed(); return; }
        const k = Math.max(0, Math.min(1, (car.pos.x - 13.4) / (K.x - 13.4))), at = { x: 13.4 + (K.x - 13.4) * k, z: 3.2 + (K.z - 3.2) * k };
        if (dist(at) < 1.5) { if (ctx.wash.take(car, washed)) { go('tunnel'); own.rides = true; return; } busy = true; }
      } else if (Math.abs(car.pos.x - SPOT.x) < 1.25 && Math.abs(car.pos.z - SPOT.z) < 2.1) { go('meet'); alone = 0; pl.stepOut('R'); sys.dock(car, () => { car.there = true; }); return; }
      still = car.speed < 0.3 && !busy ? still + dt : 0;
      car.holding = still < 5 || Math.abs(car.pos.z - 6) > 5.5 || Math.abs(car.pos.x) > 11.5;
      if (still >= S.away) fetchIt();
    }
    /** Out of the blower: it rolls to where the star waits, the player still in it. */
    function washed() {
      if (phase === 'over') return;
      steps[step].done = true; step++; go('out'); own.rides = true; car.mode = 'ride'; car.holding = true;
      car.setPath([{ x: 24.3, z: 3.8 }, { x: 25.2, z: 4.4 }, { x: S.out.car.x, z: 5.6 }, { x: S.out.car.x, z: S.out.car.z }], { restYaw: 0, maxSpeed: 3 });
      car.onRide = () => { car.onRide = null; own.rides = false; go('meet'); alone = 0; car.mode = 'offer'; car.restYaw = 0; car.there = true; pl.stepOut('R'); };
    }
    /** Car and star are there: joy, money, the photo. */
    function finale() {
      phase = 'over'; car.there = false;
      const d = star(), out = step >= steps.length && steps[steps.length - 1].id === 'wash', id = who.id, P = state.specials.photos, fresh = !P.includes(id);
      if (out) car.wayOut = [...WASH.exit.slice(3).map((p) => ({ x: p.x, z: p.z })), { x: TOWN.edge.eastX, z: WASH.exit[4].z }];
      d.speed = 3.2;
      sys.settle(car, { total: reward, won: true }, 'delighted', out ? S.out.pile : null);
      ctx.sfxAt('star-done', car.pos, true); fans.cheer();
      addFame(S.fame * steps.length, { x: car.pos.x, y: 1.5, z: car.pos.z });
      if (!fresh) return;
      P.push(id); save();
      givePhoto(ctx, id, d.pos); ctx.honours?.photo();
      const all = STARS.every((s) => P.includes(s.id));
      ui.toast(all ? `All twelve stars! +${S.gems} gems and a golden star for the sign` : `Signed photo: ${who.name}! ${P.length} of ${STARS.length}`);
      if (all) { addGems(S.gems); save(); }
    }

    // ---------------------------------------------------------------- left alone
    const normal = () => { phase = 'over'; car.there = false; sys.settle(car, { total: repairPayout(repairs, { tier: car.tier, speedy: true }).total, won: false }, 'nod'); };
    const bringHome = (opts) => { fetch = fetchCar(ctx, car, { ...opts, onHome: (f) => sys.dock(car, () => { f.alight(); normal(); }) }); };
    function fetchIt() { go('fetch'); toSpot(); bringHome({ onCancel: () => { toRoad(); } }); }
    /** Nobody comes any more: from here on it is the crew's. */
    function crewTakes() {
      crew = true; car.promise(0); car.markJobsDirty();
      if (phase === 'board' && bay.fac !== paint) {                    // on the garage's lift, repaired: it leaves like any other car
        const f = car.fac, p = f.h('payout', car), b = bay; phase = 'over'; car.ownWay = car.onBayDone = car.onReady = null; car.bossOnly = false;
        b.payOut(car, p); star()?.carReady(true); f.h('onFinished', car, p); f.cars.setReady(car); fans.leave();
      } else if (phase === 'board') crewDrives();
      else car.bossOnly = false;                                       // in the booth: the painters finish it
    }
    function crewDrives() { go('fetch'); toSpot(); car.model.setDriver?.(shirtOf(valetLook())); leaveBay(() => bringHome({ seated: true })); }
    /** No painter is there, or none has the time: it is finished all the same. */
    function rushPaint() { for (const j of car.jobs) if (j.state !== 'done') car.jobDone(j); car.model.setColor?.(hex, 1); }

    // ---------------------------------------------------------------- the way for the player
    function guide() {
      const G = ctx.guide; if (!G) return;
      const show = (o) => G.show('star', { rank: G.RANK.rescue - 1, kind: 'star-' + o.icon, key: o.icon + step, ...o });
      if (phase === 'board') { show({ pos: car.pos, icon: 'steer', zone: ZONES.body, yaw: car.yaw, up: 1.1 }); return; }
      if (phase === 'road') {
        const to = next();
        if (to === 'paint') { const b = booths()[0] || paint.bays.active[0]; show({ pos: { x: b.x, z: b.z + 0.6 }, icon: 'spray', key: 'booth' + b.index, zone: { ...bayZone(b), dz: 0 }, to: { x: b.x, z: b.z + 3.6 }, tail: { x: b.x, z: b.z + 1 }, skip: car }); return; }
        if (to === 'wash') { show({ pos: K, icon: 'wash', zone: { w: 3.0, d: 1.7, r: 0.4 }, to: { x: 13.8, z: 3.25 }, tail: { x: K.x, z: K.z }, skip: car }); return; }
        show({ pos: SPOT, icon: 'star', zone: { w: SPOT.w, d: SPOT.d, r: 0.3 }, to: { x: SPOT.x, z: SPOT.z + 2.4 }, tail: SPOT, skip: car }); return;
      }
      if (phase === 'work' && bay?.fac === paint && bay.phase === 'up' && !crew && pl.onFoot) {
        const type = 'spray:' + key, open = car.jobs.filter((j) => j.state === 'need' && !j.incoming).length, hold = pl.stack.items.some((it) => it.userData.partType === type), st = paint.stations.map[key];
        if (open && hold) { show({ pos: bay.feedPos, icon: 'spray', key: 'feed', zone: ZONES.feed }); return; }
        if (open && st && pl.stack.count < pl.capacity()) { show({ pos: st.zonePos, icon: 'spray', key: 'can', zone: ZONES.station }); return; }
        if (!open && !bay.playerHere && car.firstReady()) { show({ pos: bay.workPos, icon: 'sprayGun', key: 'gun', zone: ZONES.work }); return; }
      }
      G.hide('star', true);
    }

    car.ownWay = null;
    return {
      tiles: () => (phase === 'work' || phase === 'over' && car.mode === 'lift' ? undefined : steps.map((s) => ({ type: s.id === 'repair' ? 'wrench' : s.id === 'paint' ? 'spray' : 'wash', color: s.id === 'paint' ? cssOf(hex) : undefined, state: s.done ? 'done' : 'need' }))),
      arrive() { fans.come(S.kerb.fans); fans.watch(() => star()?.pos ?? car.pos); ctx.sfxAt('star-arrives', car.pos); },
      wantsSpot: () => phase === 'road' && next() === 'home',
      holds: (what) => phase === 'road' && held < S.hold && (what === 'wash' ? next() === 'wash' && dist(K) < S.near : what === paint && next() === 'paint' && dist(paint.bays.active[0]) < S.near),
      onLift(b) { phase = 'work'; bay = b; car.ownWay = own; car.onBayDone = bayDone; car.onReady = bayReady; car.markJobsDirty(); },
      /** The rules of every special (nobody at the lift for STAR.away seconds): the crew repairs it, it pays and leaves like any other. */
      release() { phase = 'over'; crew = true; car.ownWay = car.onBayDone = car.onReady = null; fans.leave(); },
      update(dt) {
        road.update(dt, phase === 'road' && car.mode === 'driven');
        fetch?.update(dt); if (fetch?.done) fetch = null;
        if (['over', 'offer'].includes(phase)) { if (phase === 'over' && car.mode === 'exiting') fans.leave(1.6); ctx.guide?.hide('star', true); return; }
        if (phase === 'road' && next() === 'paint' && !booths().length) held = 0; else if (phase === 'road' && this.holds(next() === 'wash' ? 'wash' : paint)) held += dt;      // (all booths full: that is no time of theirs, or whoever waits there never gets in)
        if (phase === 'board') {
          const near = pl.onFoot && Math.abs(pl.pos.x - car.pos.x) < 1.75 && Math.abs(pl.pos.z - car.pos.z) < 3.4;
          enter = near && pl.speed < 1.6 ? enter + dt : 0; alone = near ? 0 : alone + dt;
          if (enter >= PLAYER.enterCarDelay && pl.enterCar(car, bay)) go('seat'); else if (alone > S.away) crewTakes();
        } else if (phase === 'work' && bay.fac === paint) {
          const W = PAINT.walls, near = Math.abs(pl.pos.x - (W.minX + W.maxX) / 2) < 14 && pl.pos.z < 5;
          alone = near ? 0 : alone + dt;
          if (!crew && alone > S.away) crewTakes();
          if (crew && bay.phase === 'up' && (slow += dt) > (paint.staff.mechanics.length ? 60 : 1)) { slow = 0; rushPaint(); }
        } else if (phase === 'meet') {
          alone += dt; const d = star();
          if (car.there && alone > 0.7 && d && ((!d.path.length && d.state === 'lounge') || alone > 9)) finale();      // (the player gets out first)
        }
        // the star and the fans: a wave, a bow, a pose now and then
        const d = star();
        if (d && d.state === 'lounge' && !d.path.length && phase !== 'work' && phase !== 'meet' && (posing -= dt) < 0) { posing = rand(2.6, 5); d.ch.play(pick(['goodbye', 'bow', 'cheer', 'nod'])); }
        guide();
      },
      finished(won) { car.holding = false; if (!won) fans.leave(); },
      leave() { fans.leave(); },
      state: () => ({ who: who.id, phase, step, next: next(), steps: steps.map((s) => s.id + (s.done ? '+' : '')).join(), key: key || null, bay: bay ? bay.fac.id + bay.index : null, crew, still: +still.toFixed(1), alone: +alone.toFixed(1), fans: fans.count, reward, fetch: fetch?.state || null }),
      dispose() { road.dispose(); fans.leave(); fetch?.dispose(); fetch = null; ctx.guide?.hide('star'); },
    };
  },
});
