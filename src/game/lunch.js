// The lunch run (TOWN.md 4.12): three lunch boxes stand on the diner's hatch, one more every LUNCH.restock s. The player carries them (like parts, also in a
// vehicle) to the crew table in the garage. Mechanics and valet come over one after the other when they have finished what they are at, never two at once, and
// nobody leaves a customer's car alone for it before LUNCH.wait s; they sit down, eat, and work and walk x LUNCH.buff for LUNCH.duration s with a steaming
// cup over their heads. One chip in the HUD. Whoever is not hungry leaves the box on the table for later.
// (The valet belongs to it: with four lifts he is who the others wait for, a faster mechanic alone brings no car more. Measured: `lunchWorth`.)
// Saved: state.town.lunch = { table: boxes on the table, fed: { m0, m1 ..., v: seconds left } }.
//   lunch.calls(mechanic)   asked when one looks for work: true = they go and eat now (mechanic.meal)      lunch.eat(mechanic, dt)   their meal, every frame
import * as THREE from 'three';
import * as M from '../models/index.js';
import { DINER, LUNCH, LAYOUT } from '../config.js';
import { state } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { makePart } from './stack.js';
import { hop, popIn, popOut } from './tween.js';
import { act, hands } from './moods.js';
import { angleDiff, damp, detach, onMat } from './util.js';

const C = DINER.counter, T = LUNCH.table, TOP = 0.77, REACH = 1.75, FRONT = T.z + 1.24, LANE = LAYOUT.staffLaneZ;      // FRONT: before the south bench
const PLACES = [[-0.36, 0.14], [0.36, 0.14], [0, -0.16]];                                      // on the table: three beside each other, then a second layer

let cupTex = null;
/** The sign over somebody who has had lunch: a steaming cup on a cream token, one texture for all. */
function cup() {
  if (!cupTex) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); cupTex = new THREE.CanvasTexture(c); cupTex.colorSpace = THREE.SRGBColorSpace;
    const img = M.iconImage?.('coffee');
    const draw = () => { g.clearRect(0, 0, 96, 96); g.fillStyle = '#24384a'; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.fillStyle = '#2f9e90'; g.beginPath(); g.arc(48, 48, 41, 0, 7); g.fill(); if (img) g.drawImage(img, 17, 14, 64, 64); cupTex.needsUpdate = true; };
    if (img && !img.complete) img.addEventListener('load', draw, { once: true }); draw();
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cupTex, transparent: true, depthWrite: false })); s.scale.setScalar(0.46); s.renderOrder = 5; return s;
}

export function createLunch(ctx) {
  const root = ctx.root, pl = ctx.player, garage = ctx.facilities.garage, save = (state.town.lunch ||= { table: 0, fed: {} });
  // ---- at the hatch
  const shelf = LUNCH.shelf.map((x) => ({ x, box: null }));
  const mat = M.createFloorMat(LUNCH.mat.w, LUNCH.mat.d, { icon: 'lunch', kind: 'station' }); mat.group.position.set(LUNCH.mat.x, 0, LUNCH.mat.z); root.add(mat.group);
  let restock = 0, stand = 0, putT = 0, chipT = 0, chipKey = '', hungryT = 0, eater = null, turn = 0, eaten = 0;
  const stockUp = (q, pop) => { q.box = makePart('lunch'); q.box.position.set(q.x, C.y, C.z); root.add(q.box); if (pop) popIn(q.box, 1, 0.35); };
  for (const q of shelf) stockUp(q, false);
  // ---- in the garage
  const table = M.createCrewTable(); table.position.set(T.x, 0, T.z); root.add(table);
  const solid = ctx.solids.add({ minX: T.x - 0.61, maxX: T.x + 0.61, minZ: T.z - 0.77, maxZ: T.z + 0.77 });
  const boxes = [], signs = new Map();
  const place = (i, out) => { const q = PLACES[i % 3]; return out.set(T.x + q[0], TOP + Math.floor(i / 3) * 0.25, T.z + q[1]); };
  for (let i = 0; i < Math.min(LUNCH.max, save.table | 0); i++) { const b = makePart('lunch'); place(i, b.position); root.add(b); boxes.push(b); }
  const list = [], keyOf = (m) => (m === garage.staff.valet ? 'v' : 'm' + m.index);
  /** Mechanics and valet, whoever has been hired by now. */
  const crew = () => { const S = garage.staff, n = S.mechanics.length + (S.valet ? 1 : 0); if (list.length !== n) { list.length = 0; list.push(...S.mechanics); if (S.valet) list.push(S.valet); for (const m of list) m.fedT ||= save.fed[keyOf(m)] || 0; } return list; };
  crew();
  const carried = () => pl.stack.countOf('lunch');

  /** Is there a car on a lift that nobody but m would look after? */
  function needed(m) {
    if (m === garage.staff.valet) return garage.bays.freeCount() > 0 && garage.cars.lane.some((c) => garage.cars.isWaiting(c));
    for (const b of garage.bays.list) {
      if (!b?.isWorkable() || !b.car.jobs.some((j) => j.state !== 'done')) continue;
      if (!crew().some((o) => o !== m && !o.meal && o.lift === b)) return true;
    }
    return false;
  }
  function calls(m) {
    if (eater || !boxes.length || m.fac !== garage || m.fedT > 0 || m.meal || m.stack?.count || (m === garage.staff.valet && ctx.specials?.current)) return false;
    if (needed(m) && hungryT < LUNCH.wait) return false;
    m.releaseClaims?.(); m.lift = null; m.state = 'lunch'; eater = m; hungryT = 0;
    const seat = M_SEATS[turn++ % 2]; m.meal = { phase: 'go', seat, t: 0, box: null };
    if (m.goTo) m.goTo(T.x + seat.x, FRONT); else m.setPath([{ x: 4.2, z: 4.4 }, { x: 4.2, z: LANE }, { x: T.x + seat.x, z: LANE }, { x: T.x + seat.x, z: FRONT }]);      // (the valet: between lifts 2 and 4, where the boss spot is empty)
    m.idleYaw = Math.PI; act(m, null);
    return true;
  }
  const M_SEATS = table.userData.seats.filter((s) => s.z > 0);
  function eat(m, dt) {
    const e = m.meal; if (!m.stack && (e.phase === 'go' || e.phase === 'home') && m.giveWay(dt, ctx.allCars)) { m.cur = 0; m.ch.update(dt, 0); return; }
    const there = m.step(dt); e.t -= dt; m.stack?.settle(dt);
    const x = T.x + e.seat.x, z = T.z + e.seat.z;
    switch (e.phase) {
      case 'go': if (there && Math.abs(angleDiff(m.yaw, Math.PI)) < 0.2) { if (!boxes.length) { done(m, false); break; } m.setPath([{ x, z }]); e.phase = 'in'; } break;
      case 'in': if (there) { m.sitting = true; m.ch.setSitting(true); m.yaw = m.targetYaw = Math.PI; m.group.rotation.y = Math.PI; e.phase = 'sit'; e.t = 0.45; } break;
      case 'sit': if (e.t <= 0) {
        e.box = boxes.pop(); save.table = boxes.length; e.phase = 'eat'; e.t = LUNCH.eat; act(m, 'eat'); ctx.sfxAt('lunch-open', m.pos);
        if (e.box) hop(e.box, e.box.position.clone(), (out) => out.set(x, TOP, T.z + 0.2), { duration: 0.25, height: 0.2 });
      } break;
      case 'eat': if (e.t <= 0) { act(m, null); if (e.box) popOut(e.box, 0.2, () => detach(e.box)); m.sitting = false; m.ch.setSitting(false); e.phase = 'up'; e.t = 0.4; m.fedT = LUNCH.duration; m.pace = LUNCH.buff; eaten++; ctx.sfxAt('lunch-done', m.pos); } break;
      case 'up': if (e.t <= 0) { m.setPath([{ x, z: FRONT }]); e.phase = 'out'; } break;
      case 'out': if (there) { if (m.goTo) done(m, true); else { m.setPath([{ x, z: LANE }, { x: 4.2, z: LANE }, { x: 4.2, z: 4.4 }, { x: m.home.x, z: m.home.z }]); m.idleYaw = 0; e.phase = 'home'; if (eater === m) eater = null; } } break;
      case 'home': if (there) done(m, true); break;
    }
  }
  function done(m, happy) { m.meal = null; m.state = 'idle'; m.timer = 0; m.sitting = false; if (eater === m) eater = null; if (happy) m.ch.play('nod'); }

  function hatch(dt) {
    if (shelf.some((q) => !q.box)) { restock += dt; if (restock >= LUNCH.restock) { restock = 0; const q = shelf.find((o) => !o.box); stockUp(q, true); ctx.sfxAt('plate-up', q.box.position); } } else restock = 0;
    const on = pl.onFoot && onMat(pl.pos, LUNCH.mat, LUNCH.mat), room = pl.capacity() - pl.stack.count;
    stand = on ? stand + dt : 0; mat.set(on ? 'on' : shelf.some((q) => q.box) && ctx.diner?.live && !carried() ? 'want' : 'idle');
    // (a moment's pause, longer with plates on the tray: whoever only walks past to the plates takes no box)
    if (!on || room <= 0 || pl.pickTimer > 0 || stand < (pl.stack.layout ? 0.9 : 0.25)) return;
    const q = shelf.findLast((o) => o.box && o.box.scale.x > 0.95); if (!q) return;
    const b = q.box; q.box = null; pl.stack.add(b, b.position.clone(), { height: 0.4 }); hands(pl.ch, 'pick', 1.0); pl.pickTimer = 0.22; ctx.sfxAt('pickup', pl.pos, true);
  }
  function bring(dt) {
    putT -= dt;
    if (!pl.onFoot || putT > 0 || boxes.length >= LUNCH.max || !carried() || Math.hypot(pl.pos.x - T.x, pl.pos.z - T.z) > REACH) return;
    const b = pl.stack.take('lunch'), i = boxes.length; boxes.push(b); save.table = boxes.length; putT = 0.2; hands(pl.ch, 'handOver', 0.77); hungryT = 0;
    hop(b, b.position.clone(), (out) => place(i, out), { duration: 0.32, height: 0.5, onComplete: () => { if (boxes.includes(b)) place(i, b.position); ctx.sfxAt('lunch-table', table.position, true); } });
    state.town.hints.lunch_table = 1; events.emit('lunch:brought', { boxes: boxes.length });
  }
  /** One chip: somebody of the crew works faster, and for how long the last of them. */
  function chip(dt) {
    let n = 0, most = 0; for (const m of crew()) if (m.fedT > 0) { n++; most = Math.max(most, m.fedT); }
    const key = n ? n + ':' + eaten : ''; chipT -= dt;
    if (key !== chipKey || (n && chipT <= 0)) { chipKey = key; chipT = 5; ui.chip?.('buff', n ? { icon: 'coffee', text: `Lunch: ${n < crew().length ? n + ' of the crew' : 'whole crew'} faster`, seconds: Math.ceil(most) } : null); }
  }

  return {
    calls, eat, shelf, boxes, get eater() { return eater; }, carried, mat,
    state: () => ({ shelf: shelf.filter((q) => q.box).length, table: boxes.length, eater: eater ? keyOf(eater) : null, fed: crew().map((m) => Math.round(m.fedT || 0)), eaten }),
    update(dt, t) {
      hatch(dt); bring(dt);
      if (boxes.length && !eater) hungryT += dt;
      crew().forEach((m, i) => {
        if (m.fedT > 0) { m.fedT = Math.max(0, m.fedT - dt); if (!m.fedT) m.pace = 1; else m.pace = LUNCH.buff; }
        save.fed[keyOf(m)] = Math.round(m.fedT || 0);
        let s = signs.get(m);
        if (m.fedT > 0 && !m.meal) { if (!s) { signs.set(m, s = cup()); root.add(s); popIn(s, 0.46, 0.35); } s.visible = ctx.near(m.pos, 2); s.position.set(m.pos.x, 2.08 + Math.sin(t * 2.2 + i) * 0.03, m.pos.z); }
        else if (s) { signs.delete(m); popOut(s, 0.25, () => { detach(s); s.material.dispose(); }); }
      });
      chip(dt);
    },
    dispose() { ui.chip?.('buff', null); ctx.solids.remove(solid); for (const m of crew()) { m.meal = null; m.pace = 1; } mat.dispose(); },
  };
}
