// Express job: an ambulance, a fire chief's, police or race car with its lights on. 2 or 3 jobs, alone, before the big ring round the
// lift has run out. In time: the sum on its bubble. Late: a normal car, the crew may help, normal pay and a thank-you.
import { SPECIALS, PLAYER, PROBLEMS, ECONOMY, LAYOUT } from '../config.js';
import { state, unlockedPartTypes, upgradeValue, speedBoostActive } from '../core/state.js';
import { ui } from '../ui/index.js';
import { createBeacon } from '../models/special/fx.js';
import { createTimeRing } from '../models/special/marks.js';
import { serviceLook } from '../models/special/people.js';
import { registerSpecial, rewardFor } from './specials.js';

const X = SPECIALS.express;
export const SERVICES = {
  ambulance: { type: 'van', color: 0xfff6e6, beacon: '#ff4a3c' },
  chief: { type: 'pickup', color: 0xd23c30, beacon: '#ff4a3c' },
  police: { type: 'sedan', color: 0x3f6fa8, beacon: '#3f8cff' },
  race: { type: 'sports', color: 0xf6c453, beacon: '#f2a03a' },
};
const IDS = Object.keys(SERVICES);

/** Seconds the shortest way takes at the player's upgrade level: out of the car, one mat after the other, back, the work. */
export function needTime(ctx, bay, types) {
  const fac = bay.fac, L = LAYOUT, v = PLAYER.speed * upgradeValue('speed') * (speedBoostActive() ? 1.5 : 1) * 0.88;
  const kinds = [...new Set(types)], xs = kinds.map((k) => fac.stations.get(k)?.zonePos.x ?? 0).sort((a, b) => a - b);
  const mz = bay.workPos.z, sz = fac.stations.list[0].zonePos.z;
  const leg = (x) => Math.hypot(x - bay.x, sz - mz), span = xs[xs.length - 1] - xs[0];
  const trips = Math.ceil(types.length / Math.max(1, ctx.player.capacity()));
  let s = 1.2 + (leg(xs[0]) + span + leg(xs[xs.length - 1])) * trips / v;                       // getting out, all the walking
  s += kinds.length * 0.25 + types.length * (ECONOMY.pickupInterval + ECONOMY.deliverInterval) + 0.5;
  for (const k of types) s += PROBLEMS[k].work / upgradeValue('repair');
  for (const k of kinds) { const st = fac.stations.get(k), n = types.filter((x) => x === k).length - st.stack.ready; if (n > 0) s += n * st.restockTime; }    // an empty shelf is not the player's fault
  return s;
}
export function limit(ctx, bay, types, first = false) {
  const s = needTime(ctx, bay, types) * X.human * (1 + X.spare) * (first ? X.firstBonus : 1);
  return Math.min(X.time[1], Math.max(X.time[0], s));
}

registerSpecial('express', {
  icon: 'beacon',
  hintAt: 'arrive', hint: 'Rush job! Hop in, only you are quick enough',
  look(ctx, { service } = {}) {
    // never the same one twice in a row
    const last = state.specials.service, list = IDS.filter((s) => s !== last), id = SERVICES[service] ? service : list[Math.floor(Math.random() * list.length)];
    state.specials.service = id;
    return { type: SERVICES[id].type, color: SERVICES[id].color, service: id };
  },
  driver: (look) => serviceLook(look.service),
  types(ctx) {
    const pool = unlockedPartTypes(), n = X.jobs[0] + Math.floor(Math.random() * (X.jobs[1] - X.jobs[0] + 1)), out = [];
    // different parts while there are enough of them: more to run for, and nobody waits at an empty shelf
    const bag = pool.slice();
    for (let i = 0; i < n; i++) { if (!bag.length) bag.push(...pool); out.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]); }
    return out;
  },
  begin(car, ctx, sys) {
    const look = car.look, S = SERVICES[look.service], m = car.model;
    // a service car brings its own light bar (setBeacon); until it does, a plain car wears ours, the race car flashes its hazards
    const own = !m.setBeacon && look.service !== 'race' ? createBeacon(look.service, look.type) : null;
    if (own) m.group.add(own.group);
    const lights = (on) => { if (m.setBeacon) m.setBeacon(on); else if (own) own.set(on); else m.setHazard?.(on); };
    lights(true);
    car.maxSpeed = 8;
    car.promise(rewardFor(X.mult));        // until the time is up
    let ring = null, time = 0, left = 0, beat = 9, siren = 1.2;
    const first = !state.specials.hints.expressDone;
    const drop = () => { ring?.dispose(); ring = null; car.tag.call('setExpress', null); };
    return {
      offer(k) { car.tag.call('setExpress', k, S.beacon); },
      onLift(bay) {
        time = left = limit(ctx, bay, car.types, first);
        state.specials.hints.expressDone = 1;
        ring = createTimeRing(1.78, 2.5, 0.85, 0.27);
        ring.group.position.set(bay.x, 0, bay.z - 0.5);
        ctx.root.add(ring.group);
        ring.set(1);
        ctx.sfxAt('express-go', car.pos, true);
      },
      update(dt) {
        own?.update(dt);
        if (['offerIn', 'exiting', 'toPickup'].includes(car.mode) && (car.mode === 'offerIn' || car.wonOut)) {
          siren -= dt; if (siren <= 0) { siren = 1.6; ctx.sfxAt('siren', car.pos); }
        }
        if (!ring) return;
        if (car.bossOnly && !car.finished) {
          left -= dt;
          // the last seconds are heard: one beat a second, two a second at the very end
          const b = Math.ceil(left / time > 0.12 ? left : left * 2);
          if (left < time * 0.3 && b !== beat) { beat = b; ctx.sfxAt('express-beat', car.pos); }
          if (left <= 0) { sys.release(); return; }
        }
        ring.set(left / time); ring.update(dt);
        car.tag.call('setExpress', left / time, S.beacon);
      },
      release() { drop(); lights(false); ctx.sfxAt('express-late', car.pos); },
      finished(won) {
        drop(); lights(won); car.wonOut = won;
        if (won) ui.floatText(car.nose({ set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }, 3.6), 'In time!', 'good');
      },
      leave() { car.wonOut = false; },
      progress: () => 0,
      state: () => ({ time: +time.toFixed(1), left: +left.toFixed(1), service: look.service, ring: !!ring }),
      dispose() { ring?.dispose(); ring = null; },
    };
  },
});
