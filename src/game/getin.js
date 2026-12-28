// Getting in and out of cars and trucks: the movement itself is models/people/boarding.js, this says who takes which door and
// how fast. Whoever gets in is the driver you see behind the glass until they get out again.
// While somebody gets in or out only ch.update(dt) may run (every frame, also far from the camera): it moves the group.
import { postsOf, besidePost } from '../models/people/doors.js';

/** The yard hand: whoever moves a customer's car when nobody you know can be the one (they are busy or somewhere else): only seen behind the glass. */
export const HAND = 0x66707a;
export const shirtOf = (look) => look?.outfitColor ?? look?.shirt ?? 0x4a7fb5;
/** Seconds at the door. staff: they do it all day; customer: in the lane; called: somebody stands there to take the car; leave: the car behind waits. */
export const DOOR = { player: 0.45, playerOut: 0.42, staff: 0.42, staffOut: 0.45, customer: 0.75, called: 0.4, leave: 0.38, truck: 0.5, truckCrew: 0.7 };
/** A lift's posts stand right beside the front doors. What the bay's own model says about them (postsOf), or null: nothing in the way. */
export const postOf = (bay) => (bay && bay.L.bayPostOffsetX < 1.4 ? postsOf(bay.model) : null);
/** What boarding.js needs to know about the post beside this door: where the body passes (post), how far the door may open (open). */
function room(model, { post, side = 'L' }) {
  return post ? besidePost(model, side, post) : null;
}

/** The front door on p's side of the car: 'L' = the driver's. (From the other side they slide over.) */
export function nearDoor(p, pos, yaw) { return (p.x - pos.x) * Math.cos(yaw) - (p.z - pos.z) * Math.sin(yaw) >= 0 ? 'L' : 'R'; }
/** A place beside the car: side metres to its left, ahead metres to its front. */
export function beside(pos, yaw, side, ahead, out = {}) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  out.x = pos.x + c * side + s * ahead; out.z = pos.z - s * side + c * ahead;
  return out;
}

/** w: a Walker (or { ch }). opts: side, time, post, driver, onDone. */
export function getIn(w, model, opts = {}) {
  if (w.path) w.path.length = 0;
  return w.ch.enterCar(model, { ...opts, ...room(model, opts) });
}
/** Out again; afterwards the Walker looks where the body looks. */
export function getOut(w, model, opts = {}) {
  if (w.path) w.path.length = 0;
  return w.ch.exitCar(model, { ...opts, ...room(model, opts), onDone: () => {
    const g = w.ch.group;
    g.position.y = 0; g.scale.setScalar(1); g.visible = true;
    if (w.yaw !== undefined) { w.yaw = w.targetYaw = g.rotation.y; w.cur = 0; }
    opts.onDone?.();
  } });
}
