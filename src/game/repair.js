// Every repair looks like that repair. For each kind of job: the movement (models/people/moves.js), how far the lift lets the car down
// for it, and where a person stands. The work itself (progress, time) is counted in lifts.js and does not wait for any of this.
import { workSpot } from '../models/people/spots.js';
import { clamp } from './util.js';
import { beside } from './getin.js';

// dip: how far the lift comes down (lifts.js: 0 = up, 1 = on its wheels); up: height of the hands above the car's floor, max: as high as they get
const JOB = {
  tyre: { up: 0.33, max: 1.2, dip: 0 },
  drain: { up: 0.12, max: 1.15, dip: 0 },
  pour: { up: 0.64, max: 1.0, dip: 0.57 },
  battery: { up: 0.64, max: 1.02, dip: 0.55 },
  engine: { up: 0.64, max: 1.1, dip: 0.49 },
  touchUp: { up: 0.52, max: 1.25, dip: 0.3 },
};
/** The movement for a job right now: old oil out from below, then the car comes down and the new oil goes in at the top. */
export function moveFor(job) {
  switch (job.kind || job.type) {                          // (club: one gold case for everything, job.kind says what is broken)
    case 'tire': return 'tyre';
    case 'oil': return job.progress < 0.5 ? 'drain' : 'pour';
    case 'battery': return 'battery';
    case 'engine': case 'premium': return 'engine';
    case 'paint': return 'touchUp';
    default: return 'wrench';
  }
}
export const dipFor = (job) => JOB[moveFor(job)]?.dip ?? 0.49;
/** Height of the hands for a movement at this car (it changes while the lift moves). */
export function handsAt(name, car) { const J = JOB[name]; return J ? clamp(car.pos.y + (name === 'tyre' ? car.model.dims.wheelRF ?? J.up : J.up), 0.2, J.max) : 1; }

/**
 * Where to stand, in the world: { x, z, yaw }. bay: the car's nose points at the work mat. side: +1 / -1 = which side of the nose (the
 * car's left / right). near: stay before the nose, on the mat; otherwise a wheel or a panel is worked on right beside it.
 */
export function standAt(bay, name, side, near, out = {}) {
  const car = bay.car, D = car.model.dims;
  if (!near && name === 'tyre') return Object.assign(out, workSpot(car.model, 'tyre', { wheel: side > 0 ? 'FL' : 'FR' }));
  if (!near && name === 'touchUp') return Object.assign(out, workSpot(car.model, 'touchUp', { side: side > 0 ? 'L' : 'R', at: 0.78 }));
  const x = name === 'tyre' ? 0.7 : name === 'touchUp' ? 0.5 : 0.34;
  beside(car.pos, car.yaw, side * x, D.length / 2 + 0.33, out);
  out.yaw = car.yaw + Math.PI;
  return out;
}

const _t = {}, STEP = 0.18;
/**
 * A mechanic at a job (Mechanic, state 'work'): walks to the wheel or the panel when there is time for the way there and back (the work
 * goes on meanwhile, so it costs none) and is back at the spot when the job is done. Returns the movement, null while walking.
 */
export function mechanicAt(m, bay, job, left) {
  const name = moveFor(job), W = m.job ||= { job: null, name: '', far: false, back: false, opts: { height: 1 } }, base = m.spotAt(bay), side = base.x < bay.x ? 1 : -1;
  if (W.job !== job || W.name !== name) {
    standAt(bay, name, side, false, _t);
    const way = Math.hypot(_t.x - base.x, _t.z - base.z) / m.speed;
    W.far = W.job === job ? W.far : left > way * 2 + 0.7;
    W.job = job; W.name = name; W.back = false;
    if (!W.far) standAt(bay, name, side, true, _t);
    m.path = [{ x: _t.x, z: _t.z }]; m.idleYaw = _t.yaw;
  } else if (W.far && !W.back && left < Math.hypot(m.pos.x - base.x, m.pos.z - base.z) / m.speed) { W.back = true; m.path = [{ x: base.x, z: base.z }]; m.idleYaw = 0; }
  W.opts.height = handsAt(name, bay.car);
  return m.path.length ? null : name;
}

/** The player works from where they stopped on the mat: half a step up to the car while the stick rests, looking at the part. */
export function playerAt(pl, bay, job) {
  const name = moveFor(job), T = pl.task ||= { name, height: 1, yaw: 0, on: false }, car = bay.car, lx = (pl.pos.x - car.pos.x) * Math.cos(car.yaw) - (pl.pos.z - car.pos.z) * Math.sin(car.yaw);
  if (!T.on) { T.on = true; T.side = lx >= 0 ? 1 : -1; T.x = pl.pos.x; T.z = pl.pos.z; }
  T.name = name;
  standAt(bay, name, T.side, true, _t);
  T.height = handsAt(name, car); T.yaw = _t.yaw;
  // at most STEP from where they stopped, so leaving takes as long as ever; slower than PLAYER.stillSpeed: it does not count as walking
  const far = Math.hypot(_t.x - T.x, _t.z - T.z), k = far > STEP ? STEP / far : 1;
  const dx = T.x + (_t.x - T.x) * k - pl.pos.x, dz = T.z + (_t.z - T.z) * k - pl.pos.z, d = Math.hypot(dx, dz), v = Math.min(0.42, d * 5);
  if (d > 0.04) pl.drift = { x: dx / d * v, z: dz / d * v };
}
