// What people do besides their job: customers who wait, crew with nothing to do, hands that take, give and throw, a high five.
// The movements themselves are in models/people/moves.js. Nothing here may hold up a car, a job or the player.
import { rand } from './util.js';

/** A loop on / off; does nothing while it stays the same. w: a Walker (or { ch }). */
export function act(w, name, opts) {
  if ((w.actName ?? null) === name) return;
  w.actName = name; w.ch.setActivity(name, opts);
}
/** One movement of the hands, unless they are busy with one already. */
export function hands(ch, name, height) { if (!ch.playing && !ch.boarding) ch.play(name, height === undefined ? undefined : { height }); }
/** How heavy a stack of n parts is to carry: 0..1. */
const LOAD = [0, 0.25, 0.5, 0.75, 1].map((heavy) => ({ heavy }));
export const load = (n) => LOAD[Math.max(0, Math.min(4, Math.round((n - 2) * 0.7)))];

const SEAT = ['watchTv', 'watchTv', 'readPhone', 'sip', 'phone', 'eat'], STAND = ['wait', 'readPhone', 'wait', 'phone'], COFFEE = ['sip', 'wait', 'readPhone', 'sip', 'phone'];
/** A waiting customer, every frame while they stand or sit there: they pass the time, look at the watch when it gets long, are annoyed after that. */
export function passTime(o, dt, coffee) {
  const car = o.car, p = !car ? 1 : car.patienceGone ? 0 : car.patienceOn ? car.patience / car.patienceMax : 1, stage = p <= 0 ? 2 : p < 0.3 ? 1 : 0;
  o.passT = (o.passT ?? rand(0.4, 2)) - dt;
  if (stage !== o.passStage) { o.passStage = stage; o.passT = Math.min(o.passT, rand(0, 0.6)); if (stage === 2) o.ch.setMood('angry'); }
  if (o.passT > 0) return;
  if (stage === 2) { act(o, 'annoyed'); o.passT = 9; return; }
  if (stage === 1) { act(o, o.sitting ? null : 'wait'); hands(o.ch, 'checkWatch'); o.passT = rand(4, 7); return; }
  // something else, with a short pause between two pastimes
  if (o.actName) { act(o, null); o.passT = rand(0.8, 2.5); return; }
  const list = o.sitting ? SEAT : coffee ? COFFEE : STAND;
  act(o, list[Math.floor(Math.random() * list.length)]); o.passT = rand(7, 14);
}
/** Crew with nothing to do: after a while arms folded, a coffee, the phone. */
export function idleCrew(m, dt, coffee) {
  m.idleT = (m.idleT ?? rand(2, 6)) - dt;
  if (m.idleT > 0) return;
  if (m.actName) { act(m, null); m.idleT = rand(3, 7); return; }
  const list = coffee ? ['sip', 'armsFolded', 'readPhone'] : ['armsFolded', 'readPhone'];
  act(m, list[Math.floor(Math.random() * list.length)]); m.idleT = rand(5, 10);
}

// ---- high five: a car finished in time, a mechanic with nothing else to do stands at the same lift, the player's stick rests
const AHEAD = 0.62, RIGHT = 0.4, DIST = Math.hypot(AHEAD, RIGHT), OFF = Math.atan2(RIGHT, AHEAD);
export function offerHighFive(bay) {
  const pl = bay.ctx.player, crew = bay.fac.staff.mechanics;
  if (!pl.onFoot || pl.stack.count || pl.ch.boarding || !bay.playerCanWork()) return;
  if (bay.fac.bays.list.some((b) => b && b !== bay && b.isWorkable())) return;            // customers first
  const m = crew.find((k) => k.lift === bay && !k.stack.count && !k.five && Math.hypot(k.pos.x - pl.pos.x, k.pos.z - pl.pos.z) < 2.4);
  if (m) m.five = { t: 0, hit: false };
}
/** A mechanic on the way to a high five; true while it lasts. */
export function highFive(m, dt, pl, walk) {
  const f = m.five, away = Math.atan2(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z);
  f.t += dt;
  if (!f.hit) {
    if (!pl.onFoot || pl.speed > 0.6 || pl.stack.count || f.t > 1.6) { m.five = null; m.path = []; return false; }
    // each stands ahead and a little to the right of the other, face to face (a person's right is at -x when they look along +z)
    const x = pl.pos.x + Math.sin(away) * DIST, z = pl.pos.z + Math.cos(away) * DIST, look = away + OFF;
    pl.face = { x: pl.pos.x + Math.sin(look), z: pl.pos.z + Math.cos(look) };
    m.idleYaw = look + Math.PI; m.path = Math.hypot(x - m.pos.x, z - m.pos.z) > 0.08 ? [{ x, z }] : [];
    if (walk() && f.t > 0.35) { f.hit = true; f.t = 0; pl.ch.play('highFive'); m.ch.play('highFive'); }
    return true;
  }
  walk();
  if (f.t > 1) { m.five = null; return false; }
  return true;
}
