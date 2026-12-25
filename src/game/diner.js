// The Greasy Spoon (TOWN.md 4.12). Three layers: the till earns alone (business.js), guests make it look busy because it is, and there is one toy:
// CARRY PLATES. The cook puts what is ordered on the hatch; standing on the mat takes the plates onto a tray (the normal carry limit), each guest gets the one
// with their picture as the player walks past, never a wrong one. A tip in the hand and a happy hop; four in one go without a wrong table and the terrace claps.
// The waitresses do the same, slowly and always. Guests exist only while the player is near (DINER.live); the money is the same without them.
//   ctx.diner   { live, guests, seats, plates, till, served, counts }        window.__game.diner() for checks and dev
import * as THREE from 'three';
import * as M from '../models/index.js';
import { DINER } from '../config.js';
import { state, addCash, averagePayout } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { registerPropertySystem } from './registry.js';
import { createTill } from './business.js';
import { Guest, Waitress, STREET, LINE, toSlot } from './diner-people.js';
import { crowdOf } from './crowd.js';
import { createLunch } from './lunch.js';
import { createDinerGuide } from './diner-guide.js';
import { hop, popIn, popOut } from './tween.js';
import { hands } from './moods.js';
import { detach, fmt, onMat, rand } from './util.js';

const KINDS = ['burger', 'pie', 'shake'], C = DINER.counter, MID = { x: 0, z: -27.5 }, TRAY_Y = 0.018;
const isDish = (o) => String(o.userData.partType).startsWith('dish:');
const _a = new THREE.Vector3(), _q = { x: 0, z: 0 };

registerPropertySystem('diner', (ctx, prop) => {
  const till = createTill(ctx, 'diner'), root = ctx.root, pl = ctx.player;
  const seats = [], tables = [], guests = [], free = [], staff = [], roof = [];
  const plates = DINER.plates.map((x) => ({ x, dish: null, kind: null, age: 0, claim: null }));      // the hatch
  let kitchen = [], live = false, level = prop.level, last = null, dropT = 0, run = null, wrongT = 0, wake = 0, comeT = 0, handT = 0;      // handT: the player is serving (or stands at the hatch): the staff leave the plates to them
  const counts = { served: 0, tips: 0, runs: 0, staff: 0, meals: 0 };
  const tray = M.createServingTray();
  const mat = M.createFloorMat(DINER.hatch.w, DINER.hatch.d, { icon: 'burger', kind: 'station' });
  mat.group.position.set(DINER.hatch.x, 0, DINER.hatch.z); root.add(mat.group);

  // ---------------------------------------------------------------- tables
  function furnish(animate) {
    const list = M.tablesOf(level);
    for (let i = tables.length; i < list.length; i++) {
      const q = list[i], t = M.createDinerTable(q.c); t.position.set(q.x, 0, q.z); root.add(t); if (animate) popIn(t, 1, 0.45, 0.35 + i * 0.05); t.x = q.x; t.z = q.z; t.seats = []; tables.push(t);
      for (const n of [1, 0]) {                                   // (the model's seat 0 is the east one)
        const s = t.seatAt(n), d = t.dishAt(n), k = s.x > 0 ? 1 : 0;
        const seat = { i: seats.length, k, table: t, x: q.x + s.x, z: q.z + s.z, yaw: s.yaw, spot: new THREE.Vector3(q.x + d.x, d.y, q.z + d.z), dish: null, dirty: false, ready: true, guest: null, claim: null }; seats.push(seat); t.seats.push(seat);
      }
    }
    const n = DINER.waitresses[level - 1]; while (staff.length < n) { const w = new Waitress(D, staff.length); if (!live) w.off(); staff.push(w); }
    if (!roof.length && DINER.roof[level - 1]) for (const p of M.roofSeats()) {
      const c = M.createCharacter(M.pedestrianLook(60 + roof.length * 5)); c.group.position.set(p.x, p.y, p.z); c.group.rotation.y = p.yaw; c.setSitting(true, { now: true }); c.setActivity(roof.length % 2 ? 'sip' : 'phone'); roof.push(c); if (live) root.add(c.group);
    }
  }

  // ---------------------------------------------------------------- the kitchen: an order becomes a plate
  const D = {
    ctx, get live() { return live; }, get here() { return pl.onFoot && Math.hypot(pl.pos.x - MID.x, pl.pos.z - MID.z) < DINER.near; },
    pickKind() { let k; do k = KINDS[Math.floor(Math.random() * 3)]; while (k === last && Math.random() < 0.7); return (last = k); },
    order(kind) { kitchen.push({ kind, t: rand(...DINER.cook) }); },
    /** The plate that has waited longest and that the staff may take now. */
    duePlate() { const wait = D.here && handT > 0 ? DINER.leave : 0.7; let b = null; for (const p of plates) if (p.dish && !p.claim && p.age > wait && (!b || p.age > b.age)) b = p; return b; },
    waiting(kind, open) { let b = null; for (const g of guests) if (g.wants === kind && !(open && g.claim) && (!b || g.t < b.t)) b = g; return b; },
    wantedLater: (kind) => guests.some((g) => g.wants === kind),
    /** A place to clear; from: the one just done (first the other side of that table). */
    dirtySeat: (from = null) => from?.table.seats.find((s) => s.dirty && !s.claim) || seats.find((s) => s.dirty && !s.claim && s.table.seats.every((q) => !q.claim && !q.guest)) || null,      // (one of them at a table, and nobody wipes under a guest's nose)
    /** From the hatch onto somebody's tray. */
    lift(p, slot) { const d = p.dish; p.dish = p.claim = null; p.kind = null; toSlot(root, d, slot); return d; },
    onTray(d, slot) { toSlot(root, d, slot, 0.4); },
    /** A dish goes to a guest's place on the table. */
    put(d, g, delay = 0) {
      const s = g.seat; d.dropped = true; d.updateWorldMatrix(true, false); const from = d.getWorldPosition(new THREE.Vector3()); root.add(d); d.position.copy(from); d.rotation.set(0, 0, 0); d.scale.setScalar(1);
      hop(d, from, (out) => out.copy(s.spot), { duration: 0.3, delay, height: 0.3, onComplete: () => { if (s.guest !== g || !live) { detach(d); return; } d.position.copy(s.spot); s.dish = d; g.landed(); ctx.sfxAt('plate-down', s.spot, g.by === 'player'); } });
      counts.meals++; if (g.by !== 'player') counts.staff++;
    },
    lay(s, kind) { const d = M.createDish(kind); d.position.copy(s.spot); root.add(d); s.dish = d; },
    /** An empty plate goes back through the hatch. */
    clear(d) { d.dropped = true; d.updateWorldMatrix(true, false); const from = d.getWorldPosition(new THREE.Vector3()); root.add(d); d.position.copy(from); hop(d, from, (out) => out.set(-0.95, C.y, C.z - 0.1), { duration: 0.3, height: 0.25, onComplete: () => popOut(d, 0.15, () => detach(d)) }); },
    paid(g) { till.pay(_a.set(g.pos.x, 1.1, g.pos.z).clone()); },
    /** Nobody has a use for this plate any more: it goes back unserved. */
    refuse(d) { D.clear(d); },
    freeTable: (g) => (guests.some((q) => q.state === 'in' && q.slot < g.slot && !q.k && !q.path.length) ? null : tables.find((t) => t.seats.every((s) => s.ready && !s.guest)) || null),      // (first come, first served)
    /** Two couples on their way or waiting before the door while somebody is there to see it: a table that has been cleared fills at once. */
    comeAlong() {
      const used = guests.filter((g) => g.state === 'in' && !g.k).map((g) => g.slot), open = tables.filter((t) => t.seats.every((s) => !s.guest)).length;
      if (used.length >= Math.max(D.here ? 2 : 1, Math.min(2, open))) return;
      while (free.length < 2 && guests.length < seats.length + 8) free.push(make());
      if (free.length < 2) return;
      const from = D.offscreen(), a = free.pop(), b = free.pop(), slot = used.includes(0) ? 1 : 0; a.come(from, b, slot, 0); b.come(from, a, slot, 1);
    },
    gone(g) { g.off(); free.push(g); },
    /** Where the line at the kerb begins: further east while somebody is stranded in front of the diner. */
    lineX: () => (ctx.rescue?.calls?.some((c) => c.spot?.id === 'm2') ? LINE.busy : LINE.x),
    /** A place on the pavement that is not in the picture. */
    offscreen() { const side = Math.random() < 0.5 ? 1 : -1; for (const d of [12, 15, 18, 22]) for (const s of [side, -side]) if (!ctx.near(_a.set(s * d, 0, STREET), 1.5)) return { x: s * d, z: STREET }; return { x: side * 24, z: STREET }; },
  };
  const make = () => { const g = new Guest(D); guests.push(g); return g; };

  function cook(dt) {
    for (const k of kitchen) k.t -= dt;
    for (const p of plates) if (p.dish) p.age += dt;
    const i = kitchen.findIndex((k) => k.t <= 0), p = i < 0 ? null : plates.find((q) => !q.dish);
    if (!p) return;
    p.kind = kitchen.splice(i, 1)[0].kind; p.age = 0; p.claim = null; p.dish = M.createDish(p.kind); p.dish.position.set(p.x, C.y, C.z); root.add(p.dish); popIn(p.dish, 1, 0.3);
    ctx.sfxAt('plate-up', p.dish.position);
  }

  // ---------------------------------------------------------------- the toy
  const held = () => { let n = 0; for (const o of pl.stack.items) if (isDish(o)) n++; return n; };
  const pending = () => KINDS.reduce((n, k) => n + (pl.stack.incoming['dish:' + k] || 0), 0);
  function carryTray(on) {
    const s = pl.stack; if (!!s.layout === on) return;
    if (on) { s.layout = (i, n, out) => { M.traySlot(i, Math.min(8, n), _q); return out.set(_q.x, TRAY_Y, M.TRAY_Z + _q.z); }; s.grip = { grip: 'tray' }; tray.arrange(0, true); pl.ch.carryAnchor.add(tray.group); popIn(tray.group, 1, 0.2); }
    else { s.layout = null; s.grip = null; detach(tray.group); }
  }
  /** What is on the tray goes back to the cook: the player drives off, or leaves the diner. */
  function giveBack() {
    const s = pl.stack;
    for (let i = s.items.length - 1; i >= 0; i--) {
      if (!isDish(s.items[i])) continue;
      const d = s.takeAt(i), kind = d.kind; kitchen.unshift({ kind, t: 0.35 });
      if (live && pl.onFoot) hop(d, d.position.clone(), (out) => out.set(-0.95, C.y, C.z - 0.1), { duration: 0.6, height: 1.2, onComplete: () => detach(d) }); else detach(d);
    }
    run = null;
  }
  function tip(g, k = 1) {
    const v = Math.max(1, Math.round(averagePayout() * DINER.tip * k)), from = new THREE.Vector3(g.pos.x, 1.2, g.pos.z), b = M.createCashStack();
    counts.tips += v; root.add(b); b.position.copy(from);
    hop(b, from, (out) => { out.copy(pl.pos); out.y += 1.0; return out; }, { duration: 0.36, height: 0.7, scaleFrom: 0.7, scaleTo: 0.3, onComplete: () => { detach(b); const p = pl.pos.clone(); p.y += 1.8; addCash(v, p); sum += v; sumT = 0.28; ctx.sfxAt('tip', pl.pos, true); } });
  }
  /** Tips that come close together are one number over the player's head. */
  let sum = 0, sumT = 0;
  function tally(dt) { if (sum && (sumT -= dt) <= 0) { ui.floatText({ x: pl.pos.x, y: 1.9, z: pl.pos.z }, '+$' + fmt(sum), 'cash'); sum = 0; } }
  function clap() {
    counts.runs++; const t = 1.7;
    for (const g of guests) if (g.sitting) g.clap(t);
    for (const w of staff) if (w.state === 'home') w.clapT = t;
    ctx.sfxAt('terrace-clap', pl.pos, true); ctx.fx.confetti(pl.pos); ui.floatText({ x: pl.pos.x, y: 2.9, z: pl.pos.z }, 'All served!', 'good');
  }
  function play(dt) {
    const s = pl.stack, n = held(), foot = pl.onFoot, d = Math.hypot(pl.pos.x - MID.x, pl.pos.z - MID.z);
    if (n && (!foot || d > DINER.near)) { giveBack(); return; }
    carryTray(n + pending() > 0);
    if (n + pending()) { tray.arrange(Math.min(8, s.count)); tray.update(dt); }
    if (!foot || d > DINER.near) return;
    // take: the mat in front of the hatch
    handT = n || Math.hypot(pl.pos.x - DINER.hatch.x, pl.pos.z - DINER.hatch.z) < 2.6 ? 15 : handT - dt;
    const on = onMat(pl.pos, DINER.hatch, DINER.hatch), room = Math.min(8, pl.capacity()) - s.count;
    mat.set(on ? 'on' : room > 0 && plates.some((q) => q.dish) ? 'want' : 'idle');
    if (on && room > 0 && pl.pickTimer <= 0) {
      let p = null; for (const q of plates) if (q.dish && !q.claim && q.age > 0.25 && (!p || q.age > p.age)) p = q;
      if (p) { const o = p.dish; o.userData.partType = 'dish:' + p.kind; o.scale.setScalar(1); p.dish = null; p.kind = null; carryTray(true); s.add(o, o.position.clone(), { height: 0.45 }); hands(pl.ch, 'pick', 1.0); pl.pickTimer = DINER.every; ctx.sfxAt('plate-take', pl.pos, true); if (!run || !n) run = { n: 0, clean: true, done: false }; }
    }
    // serve: whoever is in reach and wants what is on the tray
    dropT -= dt;
    let close = null, best = null, bd = DINER.reach;
    for (const g of guests) {
      if (!g.wants) continue;
      const r = Math.hypot(g.seat.spot.x - pl.pos.x, g.seat.spot.z - pl.pos.z);
      if (r < 1.1 && n) close = g;
      if (r < bd && s.countOf('dish:' + g.wants)) { bd = r; best = g; }
    }
    if (best && dropT <= 0) {
      const o = s.take('dish:' + best.wants); dropT = DINER.every; hands(pl.ch, 'serve', 0.68); best.take('player'); D.put(o, best); counts.served++; wrongT = 0;
      tip(best); events.emit('diner:served', { by: 'player' });
      if (run && ++run.n >= Math.min(DINER.run, pl.capacity()) && run.clean && !run.done) { run.done = true; clap(); tip(best, DINER.runTip / DINER.tip); }
    } else if (close && !best && pl.speed < 0.3) { if ((wrongT += dt) > 0.55 && run) { if (run.clean) close.ch.play('shakeHead'); run.clean = false; } } else wrongT = 0;
  }

  // ---------------------------------------------------------------- there or not
  function start() {
    live = true; wake = 0;
    for (const w of staff) w.on(); for (const c of roof) root.add(c.group);
  }
  /** One table a frame fills up (the place is still out of the picture): some eat already, some are about to order. */
  function settleIn() {
    const t = tables[wake++]; if (!t || t.seats.some((s) => s.guest)) return;
    while (free.length < 2) free.push(make());
    const a = free.pop(), b = free.pop(), eat = wake % 2 === 0, w = eat ? rand(2, 7) : rand(0.4, 2.5); a.seated(t.seats[0], eat ? 'eat' : 'think', b, w); b.seated(t.seats[1], eat ? 'eat' : 'think', a, w + rand(0, 1));
  }
  function stop() {
    live = false; till.flush(); giveBack(); carryTray(false); kitchen = [];
    for (const g of guests) g.off(); free.length = 0; free.push(...guests);
    for (const s of seats) { if (s.dish) detach(s.dish); s.dish = s.guest = s.claim = null; s.dirty = false; s.ready = true; }
    for (const p of plates) { if (p.dish) detach(p.dish); p.dish = p.claim = p.kind = null; }
    for (const w of staff) w.off(); for (const c of roof) detach(c.group);
  }
  furnish(false);
  const lunch = createLunch(ctx, prop), guide = createDinerGuide(ctx, { plates, guests, held, lunch });

  const sys = {
    guests, seats, plates, till, staff, counts, lunch, D, get live() { return live; }, get kitchen() { return kitchen; }, get run() { return run; },
    onLevel(l, animate) { level = l; furnish(animate); },
    update(dt, t) {
      const at = (pl.vehicle || pl.car || pl).pos, d = Math.hypot(at.x - MID.x, at.z - MID.z);
      if (!live && d < DINER.live) start(); else if (live && d > DINER.live + 3 && !ctx.near(MID, 9)) stop();
      if (live) {
        if (wake < tables.length) settleIn(); else if ((comeT -= dt) <= 0) { comeT = 0.5; D.comeAlong(); }
        cook(dt); tally(dt); crowdOf(ctx).player(dt, t);
        for (const g of guests) g.update(dt);
        for (const w of staff) w.update(dt);
        const tr = held() ? pl.stack : null; for (const g of guests) if (g.wants) g.want(g.wants, !!tr && tr.countOf('dish:' + g.wants) > 0);
        for (const c of roof) if (ctx.near(c.group.position, 2)) c.update(dt, 0);
        play(dt);
      } else if (held()) giveBack();
      till.update(dt, live); lunch.update(dt, t); guide.update(dt);
    },
    dispose() { live = false; carryTray(false); till.dispose(); lunch.dispose(); guide.dispose(); for (const g of guests) g.dispose(); for (const w of staff) w.dispose(); },
  };
  ctx.diner = sys; ctx.guide.toys.push(() => held() > 0);
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.diner = () => ({ live, counts: { ...counts }, till: till.amount, kitchen: kitchen.length, plates: plates.map((p) => p.kind), guests: guests.map((g) => [g.state, g.kind, g.seat?.i]), staff: staff.map((w) => w.state), run, held: held(), lunch: lunch.state() }); });
  return sys;
});
