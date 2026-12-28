// The first visit to the Platinum Club: the guide (guide.js) shows each step until the player has done it once, ever (state.town.hints.club_*), and
// says one line with it: take the car, a gold case, the work mat, the cloth, the tray. Only while they are at the club: nobody is called over by it. While
// one of its cars is being looked after there it goes before everything else, also in the pauses: a rescue call that waits keeps its chip and its pointer.
import { VIP } from '../config.js';
import { state, save } from '../core/state.js';
import { ZONES } from './guide-steps.js';

const THINK = 0.15, NEAR = 5;                                              // seconds between two looks; metres round the plot that still count as "at the club"
const SAY = {
  lift: 'Careful, fast, spotless: three stars pay double!',
  cloth: 'Walk once round the car with the cloth!',
  money: 'Guests pay here when you are not at the car',
};
const DECK = { w: 4.6, d: 5.6, r: 1.6, y: 0.1 };

export function createClubGuide(fac) {
  const { ctx } = fac, F = VIP.forecourt, W = VIP.walls, at = { x: 0, y: 0, z: 0 }, steps = ['car', 'case', 'work', 'cloth', 'money'];
  let t = 0, had = 0;
  const open = (k) => !state.town.hints['club_' + k];
  const learnt = (k) => { if (!open(k)) return; state.town.hints['club_' + k] = 1; save(); ctx.guide?.hide('club', true); };
  const to = (key, icon, p, zone, more) => { at.x = p.x; at.y = 0; at.z = p.z; ctx.guide?.show('club', { key, kind: 'club-' + key, icon, pos: at, zone, rank: ctx.guide.RANK.place, ...more }); };

  /** What was done since the last look. */
  function watch(pl) {
    const T = fac.table, car = pl.car;
    if (car?.fac === fac && car.mode === 'driven') learnt('car');
    if (pl.workLift?.fac === fac && pl.working) learnt('work');
    if (pl.stack.countOf('premium', true)) learnt('case');
    if (T.phase === 'show' && T.car.byHand) learnt('cloth');
    if (had > 0 && !fac.tray.amount && Math.hypot(pl.pos.x - VIP.tray.x, pl.pos.z - VIP.tray.z) < 2.2) learnt('money');
    had = fac.tray.amount;
  }
  const here = (pl) => { const p = pl.pos; return !pl.vehicle && p.x > F.minX - NEAR && p.x < F.maxX + NEAR && p.z > W.minZ - 2 && p.z < F.maxZ + NEAR; };
  function next(pl) {
    const T = fac.table;
    if (!pl.onFoot || !here(pl)) return false;
    if (open('cloth') && T.phase === 'polish' && T.left >= 0) { to('cloth', 'sparkle', T.car.pos, DECK, { up: 0.9 }); say('cloth'); return true; }
    if (open('case') || open('work')) for (const b of fac.bays.active) {
      if (!b.isWorkable()) continue;
      const hold = pl.stack.countOf('premium', true) > 0, need = b.car.jobs.some((j) => j.state === 'need' && !j.incoming), ready = !!b.car.firstReady() || b.car.jobs.some((j) => j.incoming);
      say('lift');
      if (open('work') && (ready || (need && hold))) { to('work', 'wrench', b.workPos, ZONES.work); return true; }
      if (need && !hold && !ready) { to('case', 'premium', fac.stations.get('premium').zonePos, ZONES.station); return true; }      // (also the second time, while the mat is still new)
    }
    if (open('money') && fac.tray.amount > 0) { to('money', 'cash', VIP.tray, ZONES.spot, { up: 0.95 }); say('money'); return true; }
    const car = fac.cars.lane[0];
    if (open('car') && car && fac.cars.isWaiting(car) && fac.bays.freeCount() > 0) { to('car', 'steer', { x: car.pos.x, z: car.pos.z + VIP.queuePickupOffsetZ }, ZONES.car, { ring: car.ring }); return true; }
    return false;
  }
  const say = (k) => ctx.specials?.hint('club_' + k, SAY[k]);

  return {
    update(dt) {
      if ((t -= dt) > 0) return; t = THINK;
      if (!steps.some(open)) { ctx.guide?.stay('club', false); return; }
      const pl = ctx.player; watch(pl);
      ctx.guide?.stay('club', here(pl) && (pl.car?.fac === fac || !!fac.table.car || fac.bays.active.some((b) => b.car)));
      if (!next(pl)) ctx.guide?.hide('club');
    },
    dispose() { ctx.guide?.hide('club'); ctx.guide?.stay('club', false); },
  };
}
