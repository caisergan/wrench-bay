// What the garage cat does all day (cat.js). One act at a time, each a small object { name, update(dt) -> true when it is over, end?() }.
//   calls to it: gift (once a day), eat, ask (hungry), tell (looks towards a golden wrench), bonnet, bench, follow, rest; beg = sits by the empty bowl, not
//   yours yet. The player's part: standing beside it strokes it (pet), standing still for a while gets a rub. Nothing here is announced or needed.
import * as THREE from 'three';
import * as M from '../models/index.js';
import { CAT_LIFE as C, ECONOMY, LUNCH, TOWN } from '../config.js';
import { state, save, addCash, addGems, districtOpen } from '../core/state.js';
import { townIncome } from '../core/missions.js';
import { ui } from '../ui/index.js';
import { hop, popOut } from './tween.js';
import { angleDiff, detach, fmt, rand } from './util.js';

const B = C.bowl, TWO = Math.PI * 2, DISH = [1.12, 2.05, 0.35, 2.8];           // DISH: from which side it stands at the bowl, the one with most room
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export function createCatActs(ctx, { cat, walk, S, emo, eyes, eaten }) {
  const pl = ctx.player, g = cat.group, p = g.position, garage = ctx.facilities.garage, _v = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3(), aim = new THREE.Vector3();
  const dist = (q) => Math.hypot(q.x - p.x, q.z - p.z), to = (q) => Math.atan2(q.x - p.x, q.z - p.z), sfx = (n) => ctx.sfxAt(n, p);
  const onLot = (q) => q.x > -12 && q.x < 10.8 && q.z > -10.8 && q.z < 10.9, here = () => pl.onFoot && onLot(pl.pos);
  const wait = { bonnet: rand(20, 50), follow: rand(5, 15), rub: 8, pet: 0, gift: rand(...C.gift.after), ask: 0, tell: rand(...C.tell.every), greet: 0 };
  let act = null, last = '', away = 0, coin = null, asked = null;

  // ---- small steps the acts are made of
  const state_ = (n) => { if (cat.state !== n) cat.setState(n); };
  /** On its way to (x, z); true when it is there. */
  function go(x, z, dt, opts) { state_('stand'); walk.to(x, z, opts); return walk.update(dt); }
  /** Stays where it is, sitting or lying (n); false while it has to get out of somebody's way, or off a lift. */
  function stay(n, dt) { if (!walk.free(p.x, p.z)) { go(p.x, p.z, dt, { speed: 2.4 }); return false; } walk.stop(); walk.update(dt); if (walk.dodging || walk.speed > 0.2) { state_('stand'); return false; } state_(n); return true; }
  const watch = (on = true) => cat.lookAt(on && dist(pl.pos) < 7 ? eyes : null);

  const ACTS = {
    /** Sits by the empty bowl and hopes. */
    beg() {
      let t = 0, call = 3, x = B.x + 0.55, z = B.z + 0.75, up = 0;
      return { name: 'beg', update(dt) {
        t += dt; watch(); if (dist({ x, z }) > 0.3 && walk.calm(x, z)) { go(x, z, dt, { speed: 1.2, yaw: 0.9 }); return S.bowl; }
        if ((call -= dt) <= 0) { call = rand(8, 13); if (dist(pl.pos) < 8) { up = 2.4; sfx('cat-meow'); } }
        up -= dt; stay(up > 0 ? 'lookUp' : t % 24 > 17 ? 'lick' : 'sit', dt);
        return S.bowl;
      } };
    },
    /** To the full bowl, eat, wash. */
    eat() {
      let phase = 'go', t = 0, munch = 0; walk.mind = pl;
      const room = (a) => (walk.free(B.x + 0.5 * Math.sin(a), B.z + 0.5 * Math.cos(a)) ? Math.min(1, Math.hypot(B.x + 0.42 * Math.sin(a) - pl.pos.x, B.z + 0.42 * Math.cos(a) - pl.pos.z)) : -1), dish = DISH.reduce((a, b) => (room(b) > room(a) + 0.05 ? b : a)), x = B.x + M.CAT.bowl * Math.sin(dish), z = B.z + M.CAT.bowl * Math.cos(dish), yaw = dish - Math.PI;
      const me = { name: 'eat', meal: 0, busy: true, update(dt) {
        t += dt; cat.lookAt(null);
        if (phase === 'go') { if (go(x, z, dt, { speed: 2.6, yaw })) { phase = 'eat'; } return t > 30; }
        if (phase === 'eat') {
          if (!stay('eat', dt)) { phase = 'go'; return false; }
          if ((me.settled = (me.settled || 0) + dt) < 0.5) return false;
          me.meal = Math.min(1, me.meal + dt / 5); if ((munch -= dt) <= 0) { munch = 0.4; sfx('cat-eat'); }
          if (me.meal >= 1) { phase = 'wash'; t = 0; eaten(); me.meal = 0; me.busy = false; } return false;
        }
        stay('lick', dt); return t > 4.5;
      }, end() { walk.mind = null; } };
      return me;
    },
    /** Hungry: comes over, says so, and leads the way to the bowl. */
    ask() {
      let phase = 'come', t = 0, said = false; wait.ask = rand(...C.asks);
      return { name: 'ask', update(dt) {
        t += dt; watch();
        if (phase === 'come') { if (!here()) return true; const d = dist(pl.pos), a = to(pl.pos); if (d > 1.7 && t < 14) { go(pl.pos.x - Math.sin(a) * 1.4, pl.pos.z - Math.cos(a) * 1.4, dt, { speed: 2.2, mind: null }); return false; }
          if (stay('lookUp', dt) && !said) { said = true; sfx('cat-meow'); t = 20; } if (t > 22.5) { phase = 'lead'; t = 0; } return false; }
        const x = B.x + 0.6, z = B.z + 0.7; if (t < 9 && !go(x, z, dt, { speed: 1.5, yaw: to(pl.pos) })) return false;
        if (t < 90) { t = 90; sfx('cat-meow'); } stay('lookUp', dt); return t > 97;
      } };
    },
    /** Today's present: carried over in its mouth and laid at the player's feet. */
    gift() {
      let phase = 'come', t = 0; cat.setCoin(true); wait.gift = 60;
      return { name: 'gift', busy: true, update(dt) {
        t += dt; watch();
        if (phase === 'come') {
          if (!here() || t > 25) return true; const d = dist(pl.pos), a = to(pl.pos);
          if (d > 1.25 || pl.speed > 0.6) { go(pl.pos.x - Math.sin(a) * 1.0, pl.pos.z - Math.cos(a) * 1.0, dt, { speed: Math.min(4.2, 1.4 + d), yaw: a }); return false; }
          walk.stop(); if (!walk.update(dt) || Math.abs(angleDiff(g.rotation.y, a)) > 0.5) { go(p.x + Math.sin(a) * 0.05, p.z + Math.cos(a) * 0.05, dt, { speed: 0.4, yaw: a }); return false; }
          if (!walk.calm(p.x, p.z)) return t > 24; phase = 'drop'; t = 0; walk.stop(); if (!cat.play('drop')) return true; return false;
        }
        if (cat.playing && t < 2.2) return false;
        lay(); sfx('cat-coin'); state_('lookUp'); return true;
      }, end() { cat.setCoin(false); } };
    },
    /** Round the player's legs. */
    rub() {
      let phase = 'come', t = 0; wait.rub = C.rub.every;
      return { name: 'rub', busy: true, update(dt) {
        t += dt; watch();
        if (phase === 'come') { if (pl.speed > 0.4 || !pl.onFoot || t > 7) return true; const a = to(pl.pos); if (dist(pl.pos) > 0.95) { go(pl.pos.x - Math.sin(a) * 0.8, pl.pos.z - Math.cos(a) * 0.8, dt, { speed: 1.3, mind: pl }); return false; }
          walk.stop(); walk.update(dt); if (walk.dodging) return true; phase = 'round'; sfx('cat-chirp'); cat.rub(pl.group); return false; }
        ctx.sfxAt('cat-purr', p);
        if (cat.busy && (pl.speed > 0.5 || !pl.onFoot || !walk.safe(pl))) cat.stop();
        if (cat.busy) return false; walk.sync(); return true;
      }, end() { if (cat.busy) cat.stop(); walk.sync(); } };
    },
    /** Being stroked: it stands across in front of the player, eyes shut. */
    pet() {
      let phase = 'near', t = 0, long = 0; const a = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z), at = { x: pl.pos.x, z: pl.pos.z }, x = at.x + 0.42 * Math.sin(a), z = at.z + 0.42 * Math.cos(a), turn = a + Math.PI / 2;
      return { name: 'pet', busy: true, cosy: true, update(dt) {
        t += dt; if (!pl.onFoot || pl.workLift || pl.stack.count || Math.hypot(pl.pos.x - at.x, pl.pos.z - at.z) > 0.12 || !walk.safe(pl)) return true;
        pl.face = { x, z };
        if (phase === 'near') { cat.lookAt(eyes); if (go(x, z, dt, { speed: 0.7, yaw: turn, mind: pl })) { phase = 'stroke'; t = 0; cat.setState('enjoy'); cat.lookAt(null); pl.ch.setActivity('petCat', { height: M.CAT.back }); } return t > 3.5; }
        long += dt; ctx.sfxAt('cat-purr', p); if (long > 2.4 && long - dt <= 2.4) emo.show('happy', 2.2); return false;
      }, end() { if (phase === 'stroke') pl.ch.setActivity(null); wait.pet = long > 0 ? 1.2 : 4; wait.rub = Math.max(wait.rub, 20); state_('stand'); } };
    },
    /** Trots along behind the player, sits down where they stop, washes when it takes long. */
    follow() {
      let t = rand(...C.follow.last), still = 0, up = 0; wait.follow = rand(...C.follow.every) + t; if (wait.greet > 0) { wait.greet = 0; sfx('cat-chirp'); }
      return { name: 'follow', update(dt) {
        t -= dt; watch(); if (!here()) return true; const d = dist(pl.pos), a = to(pl.pos), near = C.follow.near;
        if (d > near + 0.55 || (still <= 0 && d > near + 0.1)) { still = 0; go(pl.pos.x - Math.sin(a) * near, pl.pos.z - Math.cos(a) * near, dt, { speed: Math.min(4.6, Math.max(1.1, (d - near) * 1.6 + pl.speed * 0.8)) }); return false; }
        still += dt; const calm = stay(still < 0.4 ? 'stand' : up > 0 ? 'lookUp' : still > 9 && still % 14 > 8 ? 'lick' : 'sit', dt); if (!calm) still = 0.01;
        up -= dt; if (still > 1.2 && up < -7) up = 2.2;
        return t <= 0 && still > 3;
      } };
    },
    /** A golden wrench nobody has found yet: it sits down near the player and looks that way. */
    tell() {
      const have = new Set(state.town.wrenches), list = TOWN.wrenches.filter((w) => !have.has(w.id) && districtOpen(w.d)).sort((a, b) => dist(a) - dist(b)); wait.tell = rand(...C.tell.every);
      let t = 0, said = 0; const w = list[0]; if (!w) return null;
      return { name: 'tell', wrench: w, get told() { return said > 1; }, update(dt) {
        t += dt; const d = dist(pl.pos), a = to(pl.pos); if (!here()) return true;
        if (!said && d > 2.2 && t < 9) { watch(); go(pl.pos.x - Math.sin(a) * 1.7, pl.pos.z - Math.cos(a) * 1.7, dt, { speed: 2.4 }); return false; }
        const yaw = to(w); if (!said) { said = 1; t = 0; aim.set(p.x + Math.sin(yaw) * 6, 0.5, p.z + Math.cos(yaw) * 6); cat.lookAt(aim); }
        if (said === 1) { if (go(p.x + Math.sin(yaw) * 0.04, p.z + Math.cos(yaw) * 0.04, dt, { speed: 0.4, yaw }) || t > 2.5) { said = 2; t = 0; sfx('cat-meow'); } return false; }
        stay('sit', dt); return t > 6;
      } };
    },
    /** In the sun: sits, washes, curls up and sleeps; stretches when it gets up. */
    rest(spot = null) {
      const free = C.sun.filter((q) => walk.free(q.x, q.z) && walk.calm(q.x, q.z)); if (!spot && !free.length) return null;
      const at = spot || free.sort((a, b) => dist(a) - dist(b))[Math.random() < 0.7 ? 0 : free.length - 1], plan = [['sit', rand(2, 5)], ['lick', rand(3, 6)], ['sleep', rand(18, 40)]]; let i = 0, t = 0, on = 0, woke = false;
      return { name: 'rest', get lying() { return cat.state === 'sleep'; }, update(dt) {
        on += dt; if (!i && !t) { if (!go(at.x, at.z, dt, { speed: 1.2, yaw: at.yaw }) && on < 25) return false; if (on >= 25) return true; }
        if (cat.playing) { cat.lookAt(null); if (walk.safe()) return false; cat.setState('stand'); return true; } if (woke) return true;      // (somebody drives at it: no stretch now)
        t += dt; const [n, secs] = plan[i]; watch(n !== 'sleep'); if (!stay(n, dt)) return true;
        if (n === 'sleep' && t > 2 && dist(pl.pos) < 2.4) { ctx.sfxAt('cat-purr', p); if (pl.stillT > 1 && !(Math.floor(t) % 5)) cat.slowBlink(); }
        if (t < secs) return false; t = 1e-6;
        if (++i < plan.length) return false; woke = true; i = plan.length - 1; sfx('cat-yawn'); cat.setState('stand'); return !cat.play('stretch');
      } };
    },
    /** On the south bench of the crew table, as long as nobody has lunch there. */
    bench() {
      const L = LUNCH.table, b = C.bench, x = L.x + b.x, z = L.z + b.z, floor = { x: x + C.bench.side, z }, lunch = ctx.diner?.lunch; if (!lunch || lunch.boxes.length || lunch.eater || !walk.free(floor.x, floor.z)) return null;
      const taken = () => lunch.boxes.length || lunch.eater || pl.stack.countOf('lunch');
      return ledge('bench', { lie: rand(20, 40), floor: () => floor, up: () => _v.set(x, b.y, z), tilt: () => null, yaw: [Math.PI / 2, -Math.PI / 2], down: () => floor, edge: () => _w.set(x + 0.3, b.y, z), off: taken });
    },
    /** On the warm bonnet of a car that has just parked at the front of the lane. The car is the cat's meanwhile: nobody takes it before it is down again, and its sand
     *  stands still. The valet takes the next one, so the garage loses nothing (measured: catWorth). It gets off when the player wants the car or the lane has to move. */
    bonnet() {
      const cars = garage.cars, k = C.bonnet, car = cars.lane[0]; if (!car || !fits(car)) return null;
      const spot = M.createCatSpot(car); if (!spot || spot.height > 1.12) { wait.bonnet = 8; return null; }
      const from = (s) => { const q = spot.from(s, new THREE.Vector3()); return walk.free(q.x, q.z) && walk.calm(q.x, q.z) ? q : null; }, side = () => ['R', 'front', 'L'].find(from);
      const s0 = side(); if (!s0 || dist(from(s0)) > k.far) { wait.bonnet = 3; return null; }
      car.claim = 'cat'; const sand = car.patienceOn; car.patienceOn = false; wait.bonnet = rand(...k.every);
      const wanted = () => cars.lane[0] !== car || cars.gap !== null || !!car.path.length || cars.clearWay || pl.driving
        || (pl.onFoot && Math.hypot(pl.pos.x - car.pos.x, pl.pos.z - (car.pos.z - 1.5)) < 1.3) || (!garage.staff.valet && Math.hypot(pl.pos.x - car.pos.x, pl.pos.z - car.pos.z) < 5);
      let s = s0; const me = ledge('bonnet', { lie: rand(...k.lie), floor: () => from(s) || spot.from(s, _w), up: () => spot.at(_v), tilt: () => spot.up(_n), yaw: spot.yaw(), down: () => { s = side() || 'R'; return spot.from(s, _w).clone(); }, edge: () => spot.edge(s, _v).clone(), off: wanted,
        lies: () => { car.owner?.emote('happy', 2.4); car.owner?.ch.setMood?.('happy'); } });
      const step = me.update, end = me.end; me.car = car;
      me.update = (dt) => { if (car.path.length) car.maxSpeed = 0; return car.mode !== 'queued' && !me.up ? true : step(dt); };
      me.end = () => { end(); if (car.claim === 'cat') car.claim = null; if (sand && !car.patienceGone) car.patienceOn = true; car.maxSpeed = ECONOMY.carSpeed; };
      return me;
    },
  };
  /** Could it lie on this car: an ordinary customer who has just pulled up. (A dead battery: the bonnet stands open. A sick engine smokes out of it.) */
  function fits(car) {
    const cars = garage.cars; return cars.isWaiting(car) && !car.vip && !car.special && !car.rescue && !car.types.includes('battery') && !car.types.includes('engine') && car.queuedT < C.bonnet.warm && cars.gap === null && !cars.clearWay && !pl.driving && !ctx.specials?.current && !ctx.project?.pushing?.()
      && car.owner?.state !== 'inCar' && !(pl.onFoot && Math.hypot(pl.pos.x - car.pos.x, pl.pos.z - car.pos.z) < 4);
  }
  /** Up onto something, a stretch, a sleep, and down again. q: { lie, floor() -> where it leaps from, up() -> the place, tilt(), yaw, down(), edge(), off() -> it has to go, lies?() } */
  function ledge(name, q) {
    let phase = 'go', t = 0, landed = false;
    const me = { name, busy: true, up: false, update(dt) {
      t += dt;
      if (phase === 'go') {
        if (q.off() || t > 14) return true; const f = q.floor(), v = q.up(), yaw = Math.atan2(v.x - f.x, v.z - f.z);
        if (!go(f.x, f.z, dt, { speed: 3.2, yaw })) return false;
        const u = q.up(), n = q.tilt(); phase = 'leap'; t = 0; landed = false; me.up = true; cat.lookAt(null); me.secs = cat.jump(u.clone(), { up: n?.clone() ?? null, yaw: q.yaw }); return false;
      }
      if (phase === 'leap' || phase === 'down') {
        if (!me.off && t > (phase === 'leap' ? 0.55 : me.secs - 1.0)) { me.off = true; sfx('cat-jump'); } if (!landed && t > me.secs - 0.4) { landed = true; sfx('cat-land'); }
        if (cat.busy) return false; me.off = false;
        if (phase === 'down') { me.up = false; walk.sync(); cat.setGround(null); return true; }
        phase = 'lie'; t = 0; q.lies?.(); cat.play('stretch'); return false;
      }
      // lying: it opens its eyes when the player comes, and purrs
      if ((q.off() || t > q.lie) && (walk.calm(q.down().x, q.down().z) || (me.held = (me.held || 0) + dt) > 4)) { phase = 'down'; t = 0; landed = false; if (cat.state === 'sleep') sfx('cat-yawn'); cat.setState('stand'); const f = q.down(), d = new THREE.Vector3(f.x, 0, f.z); me.secs = cat.jump(d, { edge: q.edge() }) || 3.3; return false; }
      if (!cat.playing) { state_('sleep'); if (dist(pl.pos) < 2.6) { ctx.sfxAt('cat-purr', p); if (pl.stillT > 0.8 && t % 6 < dt) cat.slowBlink(); } }
      return false;
    }, end() { if (me.up) { p.y = 0; cat.setGround(null); } walk.sync(); } };
    return me;
  }

  // ---- the present on the floor: it waits until somebody steps up to it
  function lay() {
    const m = cat.coinMesh; m.updateWorldMatrix(true, false); const mesh = new THREE.Mesh(m.geometry, m.material); m.getWorldPosition(mesh.position); mesh.position.y = 0.013; mesh.rotation.y = g.rotation.y; mesh.castShadow = true;
    cat.setCoin(false); ctx.root.add(mesh); coin = { mesh, t: 0, gem: Math.random() < C.gift.gem };
  }
  function pickUp(dt) {
    coin.t += dt; const m = coin.mesh; if (coin.t < 0.5 || !pl.onFoot || Math.hypot(pl.pos.x - m.position.x, pl.pos.z - m.position.z) > 0.8) return;
    const { gem } = coin, at = { x: m.position.x, y: 0.9, z: m.position.z }; coin = null; S.gift = day();
    hop(m, m.position.clone(), (out) => out.set(pl.pos.x, 1.1, pl.pos.z), { duration: 0.4, height: 0.7, onComplete: () => popOut(m, 0.12, () => detach(m)) });
    if (gem) { addGems(1); ui.floatText(at, '+1', 'gem'); ui.sfx('perfect'); } else { const n = Math.max(C.gift.least, Math.round(townIncome() * C.gift.minutes)); addCash(n, at, { gift: true }); ui.floatText(at, '+$' + fmt(n), 'cash'); ctx.sfxAt('coins', at, true); }
    save();
  }

  // ---- what next
  const start = (name, ...a) => { const n = ACTS[name]?.(...a); if (n) { act?.end?.(); act = n; last = name; } return !!n; };
  function next() {
    if (asked && start(asked)) { asked = null; return; } asked = null;
    if (S.bowl && (S.stage < 4 || S.fed < C.meal * 0.6)) return start('eat');
    if (S.stage < 4) return start('beg');
    const yes = here() && !pl.workLift && !ui.anyModalOpen?.();
    if (yes && !coin && wait.gift <= 0 && S.gift !== day() && start('gift')) return;
    if (yes && S.fed <= 0 && wait.ask <= 0 && start('ask')) return;
    if (yes && wait.tell <= 0 && start('tell')) return;
    if (here() && (wait.follow <= 0 || wait.greet > 0) && start('follow')) return;
    if (last !== 'bench' && last !== 'bonnet' && Math.random() < 0.3 && start('bench')) return;
    if (!start('rest')) start('rest', { x: p.x, z: p.z, yaw: g.rotation.y });
  }

  /** While it sleeps on the floor it is a small thing in the way: nobody steps on it, no car the player drives rolls over it. */
  const cap = { ax: 0, az: 0, bx: 0, bz: 0, r: 0.16, owner: cat }, bed = (out) => { if (act?.lying && p.y < 0.05 && g.visible) { cap.ax = cap.bx = p.x; cap.az = cap.bz = p.z; cap.bx += 0.01; out.push(cap); } };
  ctx.capsuleSources.push(bed);

  const api = {
    get name() { return act?.name ?? null; }, get cosy() { return !!act?.cosy; }, get car() { return act?.car ?? null; }, get meal() { return act?.meal ?? 0; }, get act() { return act; }, get coin() { return coin; }, wait,
    begin() { act?.end?.(); act = null; g.position.y = 0; walk.sync(); next(); },
    /** It was called (its bowl is full, somebody tapped its name). */
    called() { if (act && !act.busy) { act.end?.(); act = null; if (!S.bowl && S.stage >= 4 && here()) asked = 'follow'; } },
    /** Checks: does exactly this. */ set(a) { act?.end?.(); act = a; },
    /** Dev tool and checks: this one next. */
    want(name) { wait[name] = 0; if (name === 'gift') S.gift = ''; asked = name; if (act && !act.busy) { act.end?.(); act = null; } },
    update(dt) {
      for (const k in wait) if (k !== 'greet') wait[k] -= dt;
      eyes.set(pl.pos.x, 1.25, pl.pos.z); if (coin) pickUp(dt);
      if (here()) { if (away > 20) { wait.greet = 1; if (act && !act.busy) { act.end?.(); act = null; } } away = 0; } else away += dt;
      const free = act && !act.busy && S.stage >= 4 && pl.onFoot && !pl.workLift && !pl.stack.count && pl.speed < 0.3 && !walk.dodging && !coin;
      if (free) {
        const d = dist(pl.pos), pad = garage.pads?.list.some((q) => q.pos && Math.hypot(q.pos.x - pl.pos.x, q.pos.z - pl.pos.z) < 1.1);
        if (!pad && wait.pet <= 0 && pl.stillT > C.pet.still && d < C.pet.reach) {
          const a = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z), x = pl.pos.x + 0.42 * Math.sin(a), z = pl.pos.z + 0.42 * Math.cos(a); if (walk.free(x, z)) start('pet'); else wait.pet = 3;
        } else if (!pad && wait.rub <= 0 && pl.stillT > C.rub.still && d < 5 && walk.safe(pl) && roomRound()) start('rub');
      }
      // a car has just pulled up, warm: that beats every place in the sun
      if (act && S.stage >= 4 && wait.bonnet <= 0 && (act.name === 'rest' || act.name === 'follow') && garage.cars.lane[0] && fits(garage.cars.lane[0])) start('bonnet');
      // a busy player is on foot for a few seconds at a time, never just when a nap is over: once it has waited long enough it gets up for them
      if (act?.name === 'rest' && S.stage >= 4 && wait.follow < -C.follow.miss && !cat.playing && here() && !pl.workLift && dist(pl.pos) < C.follow.see && start('follow')) wait.follow = Math.max(wait.follow, C.follow.every[1]);
      if (act?.update(dt)) { act.end?.(); act = null; }
      if (!act) next();
    },
    dispose() { const i = ctx.capsuleSources.indexOf(bed); if (i >= 0) ctx.capsuleSources.splice(i, 1); act?.end?.(); act = null; if (coin) detach(coin.mesh); },
  };
  return api;
  /** Nothing solid and nobody else right round the player: room for a round about their legs. */
  function roomRound() { for (let a = 0; a < TWO; a += TWO / 8) if (!walk.free(pl.pos.x + Math.sin(a) * 0.62, pl.pos.z + Math.cos(a) * 0.62)) return false; for (const o of walk.people) if (o.o !== pl && Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z) < 1.3) return false; for (const c of walk.cars) if (Math.hypot(c.x - pl.pos.x, c.z - pl.pos.z) < 2.3) return false; return true; }
}
