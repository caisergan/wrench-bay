// Rust & Gold Salvage (TOWN.md 4.11 point 1): three stands, a wreck under a tarp on each. You see the outline, the price and a star if
// that classic is missing in the collection; paid on the pad, the tarp flies off and the board shows its name. From then on it is the
// project car (project.js). state.town.yard = { stands: [{ id, hex } | null, ...], t: seconds until the oldest one changes, turn, uid }.
// What stands here fits the purse (now or soon) and one of the three is always missing in the collection, as long as one is.
// Nothing changes while you look: stands are filled and changed when they are off the screen. ctx.yard: { man, stands, refill(force) }.
import * as THREE from 'three';
import { PROJECT, CLASSICS } from '../config.js';
import { state, save, shopMult, placeWorks } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createTarp, createStandBoard } from '../models/special/yard.js';
import { TONE } from '../models/world/color.js';
import { registerPropertySystem } from './registry.js';
import { PayPad, groundTag } from './pads.js';
import { classicModel, classicOf } from './project.js';
import { YardMan } from './project-car.js';
import { saleValue } from './project-steps.js';
import { tween, ease } from './tween.js';
import { detach, fmt } from './util.js';

const OLD = [0x7fa6a8, 0xb5533c, 0xd8b45a, 0x8a9a5b, 0x9c6f8f, 0x5b7fa6, 0xc9b79a];     // the old paint under the rust
const CLOTH = [TONE.teal, 0x5b7fa6, 0x8a9a5b];
const HOME = { x: -38.5, z: -28.7 };
const TARP_TIME = 1.25;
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

registerPropertySystem('junkyard', (ctx) => {
  const Y = state.town.yard ||= { stands: [], t: PROJECT.refresh };
  if (!Array.isArray(Y.stands)) Y.stands = [];
  Y.stands = [0, 1, 2].map((i) => (Y.stands[i] && classicOf(Y.stands[i].id) ? Y.stands[i] : null));
  if (!(Y.t > 0)) Y.t = PROJECT.refresh;
  const man = new YardMan(ctx, HOME.x, HOME.z);
  const stands = PROJECT.stands.map((p, i) => ({ i, x: p.x, z: p.z, id: null, model: null, tarp: null, pad: null, board: createStandBoard(), box: null }));
  for (const s of stands) { s.board.group.position.set(s.x - 1.9, 0, s.z + 2.0); ctx.root.add(s.board.group); }

  function put(s, offer) {
    clear(s);
    s.id = offer.id;
    s.model = classicModel({ id: offer.id, hex: offer.hex, runs: false });
    const g = s.model.group;
    g.position.set(s.x, 0, s.z); g.rotation.y = Math.PI;
    s.tarp = createTarp(s.model, CLOTH[s.i]);
    s.tarp.group.position.copy(g.position); s.tarp.group.rotation.y = Math.PI;
    ctx.root.add(g); ctx.root.add(s.tarp.group);
    g.visible = false;                                     // nobody sees it under there, so it need not be drawn
    s.board.set(null, !state.town.classics.includes(offer.id));
    const d = s.model.dims;
    s.box = ctx.solids.add({ minX: s.x - d.width / 2 - 0.1, maxX: s.x + d.width / 2 + 0.1, minZ: s.z - d.length / 2 - 0.1, maxZ: s.z + d.length / 2 + 0.1 });
  }
  function clear(s) {
    s.pad?.remove(); s.pad = null;
    s.tarp?.dispose(); s.tarp = null;
    if (s.model) detach(s.model.group); s.model = null;
    if (s.box) { ctx.solids.remove(s.box); s.box = null; }
    s.id = null;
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
  /** Paid: the tarp flies off, dust, the name; then it is the player's project. */
  function sell(s) {
    const { model, tarp, i } = s, c = classicOf(s.id), offer = Y.stands[i];
    s.pad?.remove(); s.pad = null; s.tarp = null; s.model = null;
    if (s.box) { ctx.solids.remove(s.box); s.box = null; }
    s.id = null; s.sold = 4;
    Y.stands[i] = null; Y.t = PROJECT.refresh;
    model.group.visible = true;
    s.board.set(c.name, !state.town.classics.includes(c.id));
    ctx.sfxAt('tarp', s, true);
    _v.set(s.x, 0.3, s.z);
    tween({ duration: TARP_TIME, ease: ease.linear, onUpdate: (e) => tarp.fly(e), onComplete: () => tarp.dispose() });
    for (let k = 0; k < 4; k++) setDust(s, 0.12 + k * 0.16, k);
    ctx.project.take({ id: c.id, hex: offer.hex, model, x: s.x, z: s.z });
    ui.sfx('unlock');
    events.emit('project:bought', { id: c.id });
  }
  const dusts = [];
  const setDust = (s, t, k) => dusts.push({ t, x: s.x + (k % 2 ? 0.7 : -0.7), z: s.z + (k < 2 ? 0.9 : -0.9) });

  /** Fill empty stands and, every now and then, change the one that stands longest. Off the screen, unless force. */
  function refill(force = false) {
    const free = stands.filter((s) => !s.id && !(s.sold > 0) && (force || !ctx.near(s, 3)));
    if (!free.length) return;
    const now = stands.map((s) => s.id).filter(Boolean), ids = chooseOffers(now).filter((id) => !now.includes(id));
    for (const s of free) { const id = ids.shift(); if (!id) break; put(s, (Y.stands[s.i] = { id, hex: pick(OLD) })); }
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

  for (const s of stands) if (Y.stands[s.i]) put(s, Y.stands[s.i]);
  refill(true);
  const sys = { man, stands, refill, change };
  ctx.yard = sys;
  return {
    update(dt) {
      if (!man.busy) { if (man.arrived && Math.hypot(man.pos.x - HOME.x, man.pos.z - HOME.z) > 0.3) man.path = [{ x: -35.6, z: -27.2 }, { ...HOME }]; }
      if (!man.push && ctx.near(man.pos, 4)) man.update(dt); else if (!man.push) man.step(dt);
      for (let i = dusts.length - 1; i >= 0; i--) { const d = dusts[i]; if ((d.t -= dt) <= 0) { dusts.splice(i, 1); ctx.fx.poof(_v.set(d.x, 0.2, d.z), 0xc9b48c); } }
      const can = !!ctx.project?.can;
      for (const s of stands) {
        if (s.sold > 0) { s.sold -= dt; if (s.sold <= 0) s.sold = ctx.near(s, 3) || ctx.project?.haulNear?.(s) ? 0.5 : 0; if (!(s.sold > 0)) s.board.set(null, false); continue; }
        if (can && s.id && !s.pad) pad(s);
        else if (!can && s.pad) { s.pad.remove(); s.pad = null; }
        if (s.pad?.update(dt)) return;
      }
      Y.t -= dt;
      if (Y.t <= 0) Y.t = change() ? PROJECT.refresh : 5;
      if (stands.some((s) => !s.id && !(s.sold > 0))) refill();
    },
    dispose() {
      for (const s of stands) { clear(s); s.board.dispose(); }
      man.dispose();
      if (ctx.yard === sys) ctx.yard = null;
    },
  };
});
