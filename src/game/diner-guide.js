// The first visit to The Greasy Spoon: the guide (guide.js) shows each step until the player has done it once, ever (state.town.hints.diner_*): the plates on
// the hatch, a guest with the same picture, a lunch box, the crew table. Only while they are there (the way to the table: while they carry a box).
import { DINER, LUNCH } from '../config.js';
import { state, save } from '../core/state.js';
import { ZONES } from './guide-steps.js';

const THINK = 0.15, HERE = 11;
const SAY = { plates: 'Bring every guest the plate they think of!', box: 'Lunch for your crew: a fed mechanic works faster', table: 'Put the lunch box on the crew table in the garage' };

export function createDinerGuide(ctx, { plates, guests, held, lunch }) {
  const hints = state.town.hints, open = (k) => !hints['diner_' + k], zoneOf = (m) => ({ w: m.w, d: m.d, r: 0.16 });
  let t = 0, linger = 0;
  const learnt = (k) => { if (!open(k)) return; hints['diner_' + k] = 1; save(); ctx.guide?.hide('diner', true); };
  const to = (key, icon, p, zone, more) => ctx.guide.show('diner', { key, kind: 'diner-' + key, icon, pos: { x: p.x, y: 0, z: p.z }, zone, rank: ctx.guide.RANK.place, ...more });
  const say = (k) => ctx.specials?.hint('diner_' + k, SAY[k]);

  function next(pl) {
    const n = held(), there = Math.hypot(pl.pos.x - 0, pl.pos.z + 27.5) < HERE;
    if (!pl.onFoot) return false;
    if (lunch.carried() && open('table') && !n) { say('table'); to('table', 'lunch', { x: LUNCH.table.x, z: LUNCH.table.z + 1.3 }, ZONES.spot); return true; }      // (they took it on purpose, and it is a short way: also before a call that waits)
    if (!there) return false;
    if (n && open('serve')) {
      let g = null, d = 1e9; for (const q of guests) if (q.wants && pl.stack.countOf('dish:' + q.wants)) { const e = Math.hypot(q.pos.x - pl.pos.x, q.pos.z - pl.pos.z); if (e < d) { d = e; g = q; } }
      if (g) { to('serve', g.wants, g.seat.spot, ZONES.spot, { key: 'serve' + g.seat.i, up: 0.7 }); return true; }
      return false;
    }
    if (!n && open('plates')) { if (!plates.some((p) => p.dish && !p.claim)) return false; say('plates'); to('plates', 'burger', DINER.hatch, zoneOf(DINER.hatch)); return true; }
    if (!n && !open('serve') && open('box') && lunch.shelf.some((q) => q.box)) { say('box'); to('box', 'lunch', LUNCH.mat, zoneOf(LUNCH.mat)); return true; }
    return false;
  }
  return {
    update(dt) {
      if ((t -= dt) > 0 || !ctx.guide) return; t = THINK;
      if (held()) learnt('plates'); if (ctx.diner?.counts.served) learnt('serve'); if (lunch.carried()) learnt('box'); if (hints.lunch_table) learnt('table');
      const pl = ctx.player, more = ['plates', 'serve', 'box', 'table'].some(open);
      const shown = more && next(pl);
      // (a rescue call that waits keeps its chip and its pointer, but does not lead away in the middle of the visit)
      if (shown || held() > 0) linger = 1.5; else linger -= THINK;                                // (also for the moment between two steps)
      ctx.guide.stay('diner', more && pl.onFoot && Math.hypot(pl.pos.x, pl.pos.z + 27.5) < HERE && linger > 0);
      if (more && !shown) ctx.guide.hide('diner');
    },
    dispose() { ctx.guide?.hide('diner'); ctx.guide?.stay('diner', false); },
  };
}
