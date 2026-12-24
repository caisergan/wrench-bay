// Every car of the game: the facade gameplay imports. The implementation lives in ./cars/.
//   cars/types/<id>.js   one new car each: a declarative spec (surfaces, colours, wheels) plus its own details
//   cars/build.js        createCar for the new types (the motion, damage and town states every car shares)
//   cars/kit-*.js        the machinery: mesh builder, body lofts, wheels, lamps, overlays, motion
//   cars/legacy.js       the old box cars, still used by every type that has no new spec yet
import * as legacy from './cars/legacy.js';
import * as build from './cars/build.js';
import { tarp } from './cars/kit-tarp.js';
import bubble from './cars/types/bubble.js';
import camper from './cars/types/camper.js';
import classic from './cars/types/classic.js';
import compact from './cars/types/compact.js';
import finback from './cars/types/finback.js';
import gsuv from './cars/types/gsuv.js';
import gt from './cars/types/gt.js';
import hatch from './cars/types/hatch.js';
import hotrod from './cars/types/hotrod.js';
import limo from './cars/types/limo.js';
import muscle from './cars/types/muscle.js';
import pickup from './cars/types/pickup.js';
import rally from './cars/types/rally.js';
import roadster from './cars/types/roadster.js';
import sedan from './cars/types/sedan.js';
import supercar from './cars/types/supercar.js';
import surfvan from './cars/types/surfvan.js';
import suv from './cars/types/suv.js';
import van from './cars/types/van.js';
import woody from './cars/types/woody.js';
import { sports, sportsVip } from './cars/types/sports.js';
import { SERVICE } from './cars/types/service.js';

/** The types that have a new model. */
const NEW_TYPES = { compact, pickup, van, sedan, sports, hatch, suv, muscle, rally, camper, roadster,
  bubble, surfvan, woody, finback, gt, hotrod,
  supercar, limo, gsuv, classic };
/** Their look as a gold VIP car. */
const VIP_TYPES = { sports: sportsVip };

export { CAR_COLORS, VIP_COLORS, TOW_LIFT, CAR_TYPE_IDS, randomCarLook, lookOf } from './cars/legacy.js';

/** The service cars of the express job, ids for look.service: ambulance, chief, police, race. */
export const SERVICE_IDS = Object.keys(SERVICE);

/** A cloth lying over a car of this type: { geometry, width, length, height }. Same place and direction as the car (it faces
 *  local +z, floor at y = 0); it covers a car at restore stage 0. The colour attribute only shades, so the colour is the
 *  material's (vertexColors: true, side: DoubleSide). Shared: do not change or dispose it. A type without a new model gets the sedan's. */
export const tarpShape = (type) => tarp(NEW_TYPES[type] ?? NEW_TYPES.sedan);

/** One car. look.service (one of SERVICE_IDS) decides type and livery; its colour is the livery's. Which build a type gets depends on whether it has a new spec (NEW_TYPES). */
export function createCar(look = legacy.randomCarLook()) {
  if (SERVICE[look.service]) { const [type, spec] = SERVICE[look.service]; return build.createCar(spec, { ...look, type, color: spec.color, vip: false }); }
  const spec = (look.vip && VIP_TYPES[look.type]) || NEW_TYPES[look.type];
  return spec ? build.createCar(spec, { ...look }) : legacy.createCar(look);
}
