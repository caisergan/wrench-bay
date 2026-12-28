// Feeds the daily missions with playing time (core/missions.js trackIncome): only simulated seconds count, so a paused or
// closed game does not lower what the player "earns a minute".
import { registerSystem } from './registry.js';
import { trackIncome, countLump } from '../core/missions.js';
import { events } from '../core/events.js';

registerSystem('income', (ctx) => {
  // money in one piece for the player's own hands is not what the town brings by itself (townIncome)
  const offs = [events.on('car:repaired', (e) => { if (e.car?.special && e.car.won) countLump(e.total); }), events.on('classic:sold', (e) => countLump(e.value))];
  return { update(dt) { if (ctx.game.started) trackIncome(dt); }, dispose() { for (const f of offs) f(); } };
});
