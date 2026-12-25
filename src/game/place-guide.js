// The first visit to a side business: each step is shown until it has been done once, ever (state.town.hints.<id>_<key>), and only while the player is there.
//   createPlaceGuide(ctx, { id, mid, here, steps: [{ key, say, done() -> learnt, at() -> { x, z, zone, icon, up? } or null = not now }], busy() })      .update(dt), .dispose()
import { state, save } from '../core/state.js';

const THINK = 0.15;
export function createPlaceGuide(ctx, { id, mid, here = 11, steps, busy = () => false }) {
  const hints = state.town.hints, open = (s) => !hints[id + '_' + s.key]; let t = 0, linger = 0;
  return {
    update(dt) {
      if ((t -= dt) > 0 || !ctx.guide) return; t = THINK;
      for (const s of steps) if (open(s) && s.done()) { hints[id + '_' + s.key] = 1; save(); ctx.guide.hide(id, true); }
      const pl = ctx.player, left = steps.filter(open), there = pl.onFoot && Math.hypot(pl.pos.x - mid.x, pl.pos.z - mid.z) < here; let shown = false;
      if (there) for (const s of left) {
        const q = s.at(); if (!q) continue; ctx.specials?.hint(id + '_' + s.key, s.say); shown = true;
        ctx.guide.show(id, { key: s.key, kind: `${id}-${s.key}`, icon: q.icon, pos: { x: q.x, y: 0, z: q.z }, zone: q.zone, rank: ctx.guide.RANK.place, up: q.up }); break;
      }
      // (a call that waits does not lead away in the middle of the visit, nor in the pause between two steps)
      linger = shown || busy() ? 1.5 : linger - THINK; ctx.guide.stay(id, left.length > 0 && there && linger > 0);
      if (left.length && !shown) ctx.guide.hide(id);
    },
    dispose() { ctx.guide?.hide(id); ctx.guide?.stay(id, false); },
  };
}
