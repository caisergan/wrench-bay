// The side businesses (BUSINESS: diner, gas station, Quick-Fit): the till that all three have. What happens at each place is in its own file (diner.js ...).
//
//   const till = createTill(ctx, id)
//   till.update(dt, live)   live = guests are there to be seen: the money comes with them (pay); else it simply grows
//   till.pay(from)          a guest pays: everything earned since the last one hops from there onto the heap
//   till.amount             $ in it          till.pile  the heap (a CashPile: walking past collects it, like every other cash in the game)
//
// The rate is the configured one (state.js tillRate), whoever is watching: guests are timed to it, not the other way round. The till lives in the save
// (state.town.tills) and is filled for the time the game was closed when it is loaded (state.js). A full one is no alarm: the heap is simply big.
import * as THREE from 'three';
import { BUSINESS } from '../config.js';
import { state, addTill, takeTill, tillCap, tillRate } from '../core/state.js';
import { ui } from '../ui/index.js';
import { CashPile } from './cash.js';
import { detach } from './util.js';

const CELLS = []; for (const z of [0.29, 0, -0.29]) for (const x of [-0.45, 0, 0.45]) CELLS.push({ x, z });
const MOST = 27;                 // bundles of a full till: three layers of nine
const LABEL = 6, WAIT = 25;      // m: the sum is shown; seconds without a paying guest after which the money goes into the till all the same

export function createTill(ctx, id) {
  const at = BUSINESS[id].till, pile = new CashPile(ctx, at.x, 0, at.z, { radius: 1.25, cap: MOST, cells: CELLS });
  const tag = ui.label({ text: '', kind: 'till', worldPos: new THREE.Vector3(at.x, 0.1, at.z + 1.25) });
  pile.quiet = true;                                               // (there is always something in it: the guide does not lead there)
  let owed = 0, dry = 0, tick = 0, shown = -1, seen = null;
  const held = () => state.town.tills[id] || 0;
  const wanted = () => { const v = held(), cap = tillCap(id); return v < 1 || !cap ? 0 : Math.max(1, Math.round(MOST * Math.min(1, v / cap))); };

  /** The heap as high as the till is full. */
  function sync(flying = 0) {
    pile.amount = Math.floor(held());
    const n = wanted() - flying;
    while (pile.bundles.length > Math.max(0, n)) detach(pile.bundles.pop());
    for (let left = 3; pile.bundles.length < n && left > 0; left--) { const v = pile.amount; pile._land(0, null); pile.amount = v; }      // (three a frame: a big heap builds up, nothing hitches)
  }
  pile.collect = function (target) { takeTill(id); return CashPile.prototype.collect.call(this, target); };

  return {
    pile, get amount() { return held() + owed; }, get owed() { return owed; },
    pay(from) {
      const v = owed; owed = 0; dry = 0;
      if (v < 1) return 0;
      const n = wanted(); addTill(id, v);
      if (from && wanted() > n && n < MOST) {                      // it is worth another bundle: that one is seen flying
        const b = pile.make(); b.scale.setScalar(pile.scale); ctx.root.add(b); b.position.copy(from);
        pile.fly(b, from, n, () => ctx.sfxAt('coin', pile.group.position));
      } else if (from) ctx.sfxAt('coin', from);
      return v;
    },
    update(dt, live = false) {
      owed = Math.min(owed + tillRate(id) * dt, Math.max(0, tillCap(id) - held()));
      dry += dt; tick -= dt;
      if (live ? dry > WAIT : tick <= 0) { tick = 1; dry = 0; if (owed > 0) { addTill(id, owed); owed = 0; } }
      sync(pile.flying);
      const p = ctx.player.pos, near = ctx.player.onFoot && pile.amount > 0 && Math.hypot(p.x - at.x, p.z - at.z) < LABEL;
      if (near !== seen) { seen = near; tag.setVisible(near); }
      if (near && pile.amount !== shown) { shown = pile.amount; tag.setText(shown); tag.setProgress(Math.min(0.99, held() / Math.max(1, tillCap(id)))); }      // (never "full": that would pulse)
    },
    /** Before the place goes to sleep or the world is rebuilt: nothing is lost. */
    flush() { if (owed > 0) addTill(id, owed); owed = 0; },
    dispose() { this.flush(); tag.remove(); },
  };
}
