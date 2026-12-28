// Floor managers (TOWN.md 4.13; hired at the Wrench Academy, MANAGERS in config.town.js). A manager looks after one
// facility: walks to the bays' cash piles, picks the notes up and carries them to the facility's safe, one collection
// point for the player. A trip takes every pile that has cash when it starts, then goes to the safe. The player can still
// collect a pile first. Tips on the lounge's tray and the wash's coins are not the manager's: they stay where they are.
//   - state.town.safes[id] = what the safe holds (with what the manager carries), so a reload loses nothing of it;
//   - speed x Crew training, like all staff. Offline income is not decided here (paint.js, core/state.js).
// Debug: __game.world.managers.state().
import * as THREE from 'three';
import * as M from '../models/index.js';
import { MANAGERS, MANAGER } from '../config.js';
import { state, hasManager, crewMult } from '../core/state.js';
import { registerSystem } from './registry.js';
import { Walker } from './walker.js';
import { PartStack } from './stack.js';
import { CashPile } from './cash.js';
import { popIn } from './tween.js';

const SAFE_TOP = 1.14;                          // the safe's top (createSafe), where the notes pile up
const STAND = { x: -0.8, z: 0.6 };              // where the manager stands at the safe, relative to it
const PILE_GAP = 0.55;                          // ... and north of a pile (the staff lane's side)
const SHOW_MAX = 12;                            // notes in hand at most; more cash is still carried, only not drawn
const _v = new THREE.Vector3();

class Manager extends Walker {
  constructor(ctx, fac, animate) {
    super(M.createCharacter(M.managerLook(fac.id)), MANAGER.speed, 0);
    this.ctx = ctx; this.fac = fac;
    const at = MANAGERS[fac.id].safe;
    this.home = { x: at.x + STAND.x, z: at.z + STAND.z };
    this.pos.set(this.home.x, 0, this.home.z);
    this.idleYaw = 0;
    ctx.root.add(this.group);
    this.safe = M.createSafe();
    this.safe.position.set(at.x, 0, at.z);
    ctx.root.add(this.safe);
    this.solid = ctx.solids.add({ minX: at.x - 0.47, maxX: at.x + 0.47, minZ: at.z - 0.4, maxZ: at.z + 0.46 });
    this.pile = new CashPile(ctx, at.x, SAFE_TOP, at.z, { scale: 0.75, radius: 1.55 });
    this.pile.fac = fac;                         // away.js: coming home to this place
    this.stack = new PartStack(this.ch.carryAnchor, ctx.root, { hopHeight: 0.5, spacing: M.CASH_H });
    this.carried = 0; this.carrying = false;
    this.todo = []; this.target = null;
    this.state = 'idle'; this.timer = MANAGER.idle;
    const kept = Math.round(state.town.safes[fac.id] || 0);
    if (kept > 0) { const n = Math.min(12, 1 + Math.floor(kept / 200)); for (let i = 0; i < n; i++) this.pile.add(i ? Math.floor(kept / n) : kept - Math.floor(kept / n) * (n - 1)); }
    if (animate) { popIn(this.group, 1, 0.4); popIn(this.safe, 1, 0.4); ctx.fx.poof(this.home, 0xf6c453); }
  }

  /** Along the staff lane between the back wall and the bays, like the mechanics. */
  goTo(x, z, way = null) {
    const lane = this.fac.L.staffLaneZ, p = this.pos;
    if (way && p.z > lane + 1) { this.path = [...way.slice(0, -1).reverse().map((q) => ({ ...q })), { x, z: lane }, { x, z }]; return; }      // back from the club's tray
    this.path = [{ x: p.x, z: lane }, { x, z: lane }, { x, z }];
  }
  hasCash(b) { return b && b.pile.amount > 0 && !b.pile.flying; }
  next() {
    while (this.todo.length) {
      const b = this.todo.shift();
      if (!this.hasCash(b)) continue;             // the player was faster
      this.target = b;
      if (b.pile.reach) this.path = [{ x: this.pos.x, z: this.fac.L.staffLaneZ }, ...b.pile.reach.map((p) => ({ ...p }))]; else this.goTo(b.pile.trigger.x, b.pile.trigger.z - PILE_GAP);
      this.idleYaw = 0;
      this.state = 'toPile';
      return;
    }
    const way = this.target?.pile.reach; this.target = null;
    this.goTo(this.home.x, this.home.z, way);
    this.idleYaw = this.carried ? Math.PI / 2 : 0;
    this.state = 'toSafe';
  }
  take(pile) {
    const got = pile.take();
    if (!got) return;
    this.carried += got.value;
    for (const b of got.bundles) {
      if (this.stack.count >= SHOW_MAX) { b.parent?.remove(b); continue; }
      b.userData.partType = 'cash';
      this.stack.add(b, _v.copy(b.position));
    }
  }
  putDown() {
    const n = Math.max(1, Math.min(6, this.stack.count));
    const each = Math.floor(this.carried / n);
    _v.set(this.pos.x, 1.1, this.pos.z);
    for (let i = 0; i < n; i++) this.pile.add(i ? each : this.carried - each * (n - 1), _v, i * 0.06);
    this.stack.clear();
    this.carried = 0;
  }

  update(dt) {
    this.speed = MANAGER.speed * crewMult();
    const arrived = this.step(dt);
    this.stack.settle(dt);
    const c = this.stack.count > 0;
    if (c !== this.carrying) { this.carrying = c; this.ch.setCarrying(c); }
    this.timer -= dt;
    switch (this.state) {
      case 'idle':
        if (this.timer > 0) break;
        this.timer = MANAGER.idle;
        this.todo = this.fac.bays.list.filter((b) => this.hasCash(b)).sort((a, b) => b.x - a.x);
        if (this.todo.length) this.next();
        break;
      case 'toPile':
        if (!this.hasCash(this.target)) { this.next(); break; }
        if (arrived) { this.state = 'pick'; this.timer = MANAGER.pickup; }
        break;
      case 'pick':
        if (this.timer <= 0) { this.take(this.target.pile); this.next(); }
        break;
      case 'toSafe':
        if (!arrived || this.stack.pending) break;
        if (this.carried) this.putDown();
        this.state = 'idle'; this.idleYaw = 0; this.timer = MANAGER.idle;
        break;
    }
    state.town.safes[this.fac.id] = Math.round(this.pile.amount + this.pile.incoming + this.carried);
  }
  dispose() { this.stack.clear(); this.ctx.solids.remove(this.solid); }
}

registerSystem('managers', (ctx) => {
  const list = {};
  let animate = false;                           // the ones from the save simply stand there
  return {
    list,
    update(dt) {
      for (const id in MANAGERS) {
        const fac = ctx.facilities[id];
        if (!list[id] && fac && hasManager(id)) list[id] = new Manager(ctx, fac, animate);
        list[id]?.update(dt);
      }
      animate = true;
    },
    state: () => Object.values(list).map((m) => ({ id: m.fac.id, state: m.state, carried: m.carried, safe: m.pile.amount, x: +m.pos.x.toFixed(1), z: +m.pos.z.toFixed(1) })),
    dispose() { for (const id in list) list[id].dispose(); },
  };
});
