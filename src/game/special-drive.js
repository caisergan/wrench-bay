// Test drive: "listen to this". The player takes the owner's car off the boss spot, out of the lot, through the gates of a course (DRIVE in
// config.js) and back. No clock: driving smoothly is the skill. A mug of coffee on the roof and five sparks over it show how it goes; every
// bump and every hard stop costs one, one always stays. The next two gates stand on the road; one that was left out costs a spark as well.
// Standing still for DRIVE.still seconds: somebody from the garage fetches the car (fetch.js) and it pays like a normal one.
import { DRIVE, LAYOUT, TOWN, CAR, CAR_TYPES, TOWN_CAR_TYPES } from '../config.js';
import { state, townOpen, districtOpen, unlockedPartTypes, repairPayout, carTypesAvailable } from '../core/state.js';
import { camera } from '../core/engine.js';
import { randomCarLook } from '../models/index.js';
import { createGate, createMug, roofOf } from '../models/special/drive.js';
import { registerSpecial, rewardFor } from './specials.js';
import { fetchCar } from './fetch.js';
import { corridor, roomFor } from './way.js';
import { clamp, damp } from './util.js';

const D = DRIVE, SPOT = LAYOUT.bossSpot;
/** Where a gate really stands: as planned, or slid along its way (and a little across) to where both cones and a car have room. */
export function placeGate(ctx, g) {
  const s = Math.sin(g.yaw), c = Math.cos(g.yaw), w = D.gate / 2;
  let best = null, cost = Infinity;
  for (let a = -D.slide; a <= D.slide; a += 0.5) for (let l = -0.6; l <= 0.61; l += 0.2) {
    const k = Math.abs(a) + Math.abs(l) * 1.5; if (k >= cost) continue;
    const x = g.x + s * a + c * l, z = g.z + c * a - s * l;
    if (D.zebras.some((b) => x > b.minX - 1.4 && x < b.maxX + 1.4 && z > b.minZ - 1.4 && z < b.maxZ + 1.4)) continue;
    if (corridor(ctx, x, z, g.yaw, 1.8, 0.95) && roomFor(ctx, x + c * w, z - s * w, 0.3) && roomFor(ctx, x - c * w, z + s * w, 0.3)) { best = { x, z, yaw: g.yaw }; cost = k; }
  }
  return best;
}
/** The gates of a course as they stand today; a course needs D.least of them. */
const gatesOf = (ctx, c) => c.gates.map((g) => placeGate(ctx, g)).filter(Boolean);
/** Can a car get along the course's line, a little to the left or right of it? */
export function passable(ctx, via) {
  for (let i = 1; i < via.length; i++) {
    const [ax, az] = via[i - 1], [bx, bz] = via[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let s = 0; s <= l; s += 0.8) if (![0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].some((o) => roomFor(ctx, ax + ux * s + uz * o, az + uz * s - ux * o, 0.95))) return false;
  }
  return true;
}
export const coursesOpen = (ctx) => D.courses.filter((c) => districtOpen(c.needs) && gatesOf(ctx, c).length >= D.least && passable(ctx, c.via));

registerSpecial('drive', {
  icon: 'gauge',
  hintAt: 'arrive', hint: 'Take it for a spin. Easy on the brakes, mind the coffee!',
  can: (ctx) => townOpen() && coursesOpen(ctx).length > 0,
  look(ctx, { type } = {}) {
    const look = randomCarLook({ vip: false }), open = carTypesAvailable(), list = D.cars.filter((t) => CAR_TYPES[t] || (TOWN_CAR_TYPES[t] && open[t]));
    look.type = D.cars.includes(type) ? type : list[Math.floor(Math.random() * list.length)];
    return look;
  },
  types: () => { const p = unlockedPartTypes(); return [p[Math.floor(Math.random() * p.length)]]; },
  begin(car, ctx, sys, { course } = {}) {
    const open = coursesOpen(ctx), fresh = open.filter((c) => c.id !== state.specials.course), pool = fresh.length ? fresh : open;
    const plan = open.find((c) => c.id === course) || pool[Math.floor(Math.random() * pool.length)], C = { id: plan.id, gates: gatesOf(ctx, plan) };
    state.specials.course = C.id;
    car.model.setProblems([]); car.washDirt = 0;                     // it has just been repaired and cleaned (wash.js rolls no mud for it)
    const reward = rewardFor(D.mult); car.promise(reward);
    // it has the right of way: others wait for where it will be in a moment (as for people on a crossing: no horn, never through it)
    const ahead = [2.6, 5.2, 7.8].map((m) => ({ m, pos: { x: 0, y: 0, z: 0 }, radius: 0.75, ped: true, ignore: car, hidden: true }));
    ctx.movers.push(...ahead);
    let lotT = 0;
    function announce(on, dt) {
      const p = car.pos, lot = on && p.z < 11 && Math.abs(p.x) < 12;
      lotT = lot ? lotT + dt : 0; car.sys.clearWay = lot && lotT < 8;

      const v = Math.max(0, car.speed), s = Math.sin(car.yaw), c = Math.cos(car.yaw);
      ahead.forEach((a, i) => { a.hidden = !on || v < 1 + i * 1.8; a.pos.x = car.pos.x + s * a.m; a.pos.z = car.pos.z + c * a.m; });
    }
    const pl = ctx.player, gates = [], past = [], log = [];
    let mug = null, idx = 0, phase = 'offer', still = 0, bumpT = 0, hitT = 9, fetch = null, guide = null, show = 0, px = 0, pz = 0, vx = 0, vz = 0, missed = 0, bumps = 0, stops = 0, before = null;
    const put = (i) => { const g = C.gates[i]; if (!g || gates.some((q) => q.i === i)) return; const m = createGate(D.gate); m.group.position.set(g.x, 0, g.z); m.group.rotation.y = g.yaw; ctx.root.add(m.group); gates.push({ i, g, m, along: 0, hit: false }); };

    /** One spark less (never the last). why: 'bump' | 'stop' | 'gate' */
    function lose(why) {
      const had = mug.left; mug.lose(car.vx, car.vz); log.push(why);
      ctx.sfxAt(had > 1 ? 'coffee-spill' : 'coffee-drip', car.pos, true);
    }
    function aim() {
      const g = C.gates[idx];
      for (const q of gates) q.m.set(q.i === idx ? 'next' : 'after');
      guide = g ? { x: g.x, z: g.z, yaw: g.yaw } : { x: SPOT.x, z: SPOT.z };
      ctx.town.setGuide(guide, 'drive');
    }
    function through(q) {
      if (q.i > idx) { missed += q.i - idx; lose('gate'); for (const o of gates.slice()) if (o.i < q.i) clear(o); }
      clear(q); idx = q.i + 1;
      ctx.sfxAt('gate-pass', car.pos, true);
      put(idx); put(idx + 1); aim();
    }
    function clear(q) { gates.splice(gates.indexOf(q), 1); past.push(q); q.m.pass(); }

    function start() {
      phase = 'drive'; sys.phase('drive');
      mug = createMug(car.group, roofOf(car.model), ctx.root);
      px = car.pos.x; pz = car.pos.z; vx = vz = 0; still = 0;
      before = ctx.town.picked;
      put(0); put(1); aim();
      ctx.sfxAt('drive-go', car.pos, true);
    }
    /** Every gate is behind us and the car is at the boss spot. */
    function home() {
      if (idx < C.gates.length) { missed += C.gates.length - idx; lose('gate'); idx = C.gates.length; }
      phase = 'home'; tidy();
      sys.dock(car, () => {
        const n = mug.left, how = n >= 5 ? 'delighted' : n >= 3 ? 'nod' : 'friendlyShrug';
        ctx.sfxAt(n >= 5 ? 'drive-perfect' : 'drive-done', car.pos, true);
        sys.settle(car, { total: Math.max(1, Math.round(reward * D.share[n])), won: true }, how);
        if (n >= 5) for (const s of [-1, 1]) ctx.fx.confetti({ x: car.pos.x + s * 1.4, y: 0.4, z: car.pos.z + 0.6 });
      });
      pl.stepOut('R');                                               // the owner stands at the other door
    }
    /** Nobody drives any more: it comes home without the player and pays like any other car. */
    function handOver() {
      phase = 'fetch'; sys.phase('fetch'); tidy();
      const normal = () => sys.settle(car, { total: repairPayout(car.types, { tier: car.tier, speedy: true }).total, won: false }, 'nod');
      if (Math.hypot(car.pos.x - SPOT.x, car.pos.z - SPOT.z) < 4) { pl.stepOut('R'); sys.dock(car, normal); return; }      // it never left
      fetch = fetchCar(ctx, car, { onCancel: () => { phase = 'drive'; sys.phase('drive'); still = 0; put(idx); put(idx + 1); aim(); }, onHome: (f) => sys.dock(car, () => { f.alight(); normal(); }) });
    }
    function tidy() {
      ctx.town.setGuide(before, before?.id ?? null); guide = null;
      for (const q of gates.slice()) clear(q);
    }

    car.ownWay = {
      area: () => TOWN.bounds,
      driven(dt, push) {
        if (phase === 'offer') start();
        if (phase !== 'drive') return;
        // ---- the ride: what the coffee feels
        const nx = (car.pos.x - px) / dt, nz = (car.pos.z - pz) / dt, ax = clamp((nx - vx) / dt, -45, 45), az = clamp((nz - vz) / dt, -45, 45), s = Math.sin(car.yaw), c = Math.cos(car.yaw);
        mug.push(ax * c - az * s, ax * s + az * c, dt);
        const was = Math.hypot(vx, vz); px = car.pos.x; pz = car.pos.z; vx = nx; vz = nz; car.vx = nx; car.vz = nz;
        bumpT -= dt; hitT += dt;
        if (push > D.bump.push && was > D.bump.speed && bumpT <= 0) { bumpT = D.bump.gap; hitT = 0; bumps++; ctx.sfxAt('thud', car.pos, true); ctx.fx.dust({ x: car.pos.x, y: 0.3, z: car.pos.z }); lose('bump'); }
        else if (push > 0.5) bumpT = Math.max(bumpT, 0.25);           // still leaning on the same wall
        // ---- a hard stop: from quick to nearly nothing in half a second
        fast.push([car.speed, 0]); for (const f of fast) f[1] += dt; while (fast.length && fast[0][1] > D.stop.time) fast.shift();
        if (car.speed < D.stop.to && hitT > 0.8 && fast.some((f) => f[0] > D.stop.from)) { fast.length = 0; stops++; ctx.sfxAt('tyre-squeal', car.pos, true); lose('stop'); }
        // ---- gates
        for (const q of gates.slice()) {
          const dx = car.pos.x - q.g.x, dz = car.pos.z - q.g.z, gs = Math.sin(q.g.yaw), gc = Math.cos(q.g.yaw), along = dx * gs + dz * gc, lat = dx * gc - dz * gs;
          for (const side of [-1, 1]) {
            if (q.hit) break;
            const ex = q.g.x + gc * side * D.gate / 2 - car.pos.x, ez = q.g.z - gs * side * D.gate / 2 - car.pos.z, a = ex * c - ez * s, b = ex * s + ez * c;
            if (Math.abs(a) < 0.86 && Math.abs(b) < CAR.length / 2 + 0.15) { q.hit = true; q.m.knock(side, (nx * gc - nz * gs) * 1.1, (nx * gs + nz * gc) * 1.1); ctx.sfxAt('cone', car.pos, true); bumps++; hitT = 0; lose('bump'); }
          }
          if (q.along < 0 && along >= 0 && Math.abs(lat) < D.gate / 2 + 0.35) { through(q); break; }
          q.along = along;
        }
        // ---- back at the owner's
        if (phase === 'drive' && idx >= C.gates.length - 1 && gone(12) && Math.abs(car.pos.x - SPOT.x) < D.home.x && Math.abs(car.pos.z - SPOT.z) < D.home.z) { home(); return; }
        still = car.speed < 0.3 ? still + dt : 0;
        car.holding = still < 5 || Math.abs(car.pos.z - 6) > 5.5 || Math.abs(car.pos.x) > 11.5;      // nobody drives through it; only on the lot, when it blocks the way for long, they do as ever
        if (still >= D.still) handOver();
      },
    };
    const fast = [];
    let far = 0;
    const gone = (m) => { far = Math.max(far, Math.hypot(car.pos.x - SPOT.x, car.pos.z - SPOT.z)); return far > m; };

    return {
      tiles: () => [{ type: 'gauge', state: 'need' }, { type: 'flag', state: 'need' }],
      arrive() { sys.current.driver.showAt({ x: car.pos.x - 0.6, z: car.pos.z + 0.85 }); },
      wantsSpot: () => phase === 'drive' && idx >= C.gates.length,
      onLift() {},
      update(dt) {
        if (car.mode === 'driven' || phase === 'drive') gone(0);
        for (const q of gates) q.m.update(dt);
        for (let i = past.length - 1; i >= 0; i--) if (!past[i].m.update(dt)) { past[i].m.dispose(); past.splice(i, 1); }
        if (phase === 'drive' && !ctx.town.guideTarget && guide) aim();
        show += ((phase === 'drive' || phase === 'home' || phase === 'fetch' ? 1 : 0) - show) * damp(7, dt);
        if (mug) { if (phase !== 'drive') mug.push(0, 0, dt); mug.update(dt, camera, show); if (sys.current?.driver?.state === 'boarding') { phase = 'over'; mug.hide(); } }
        announce(phase === 'drive' && car.mode === 'driven', dt);
        fetch?.update(dt); if (fetch?.done) fetch = null;
      },
      leave() {},
      finished() { car.holding = false; },
      state: () => ({ course: C.id, phase, gate: idx, of: C.gates.length, left: mug?.left ?? 5, still: +still.toFixed(1), missed, bumps, stops, log: log.join(), fetch: fetch?.state || null, reward, next: C.gates[idx] || null }),
      dispose() { car.sys.clearWay = false; for (const a of ahead) { const i = ctx.movers.indexOf(a); if (i >= 0) ctx.movers.splice(i, 1); } if (guide) ctx.town.setGuide(before, before?.id ?? null); for (const q of [...gates, ...past]) q.m.dispose(); gates.length = past.length = 0; mug?.dispose(); mug = null; fetch?.dispose(); fetch = null; },
    };
  },
});
