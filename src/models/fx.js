// The game's particle effects under their old names. They are drawn and moved in world/effects.js; this file only ties them to
// the engine's loop and camera. Nothing here makes a draw call per puff: everything flying about is one mesh.
import { onUpdate, scene as gameScene, camera } from '../core/engine.js';
import * as E from './world/effects.js';

let hooked = false;
const hook = () => { if (!hooked) { hooked = true; onUpdate(updateFx); } };
const tied = (f) => (...a) => { hook(); f(...a); };

export function updateFx(dt) { E.tick(dt, camera); }
/** (scene, position, colour): a burst of soft puffs. */
export const poof = tied(E.poof);
/** (scene, position): welding sparks, call repeatedly while wrenching. */
export const sparks = tied(E.sparks);
/** (scene, position): celebration burst. */
export const confetti = tied(E.confetti);
/** (scene, nozzle position, colour, direction): spray-paint mist, 20 to 30 calls a second while a gun sprays. */
export const mist = tied(E.mist);
/** (scene, position): a clump of soap bubbles. */
export const foam = tied(E.foam);
/** (scene, position): a few twinkling glints. */
export const sparkle = tied(E.sparkle);
/** (scene, position): a low cloud of dust. */
export const dust = tied(E.dust);
/** (scene, position): water splash on the ground. */
export const splash = tied(E.splash);
/** (on, { scene, camera, intensity }): storm rain, fades in and out; safe to call every frame. */
export const rain = tied((on, opts = {}) => E.rain(on, opts, gameScene));
