// The first car of a type is worked out from its curves: 0.1 to 0.3 s in one go, a visible hitch when it rolls in during play. So one of each
// type that can come is built behind the title screen, in small steps with free frames between them. The shapes are kept by the models, the
// cars themselves are thrown away. The sheet of the particle effects (12 ms) comes first. Stops as soon as somebody plays.
import { createCar, createTrafficVehicle, warmCar, warmTow, warmTraffic } from '../models/index.js';
import { TRAFFIC_TYPES, VIP_CAR_TYPES } from '../config.js';
import { warmEffects } from '../models/world/effects.js';
import { scene } from '../core/engine.js';
import { perfStats } from '../core/perf.js';
import { carTypesAvailable, propLevel, townOpen } from '../core/state.js';
import { SERVICE_IDS } from '../models/cars.js';

const REST = 5, ALL = ['tire', 'oil', 'battery', 'engine', 'paint'];       // free frames between two steps

export function warmCars(playing) {
  const types = Object.entries(carTypesAvailable()).sort((a, b) => (b[1].weight || 0) - (a[1].weight || 0)).map(([t]) => t), steps = [() => warmEffects(scene)];
  let car = null;
  const one = (look) => steps.push(
    () => { car = createCar(look); },
    () => { car.setProblems(ALL); car.update(0.016, 0); },
    () => { car.setDoor?.('L', true); car.setDriver?.(0x3366aa); car.update(0.05, 0); car.setProblems([]); car.update(0.05, 0); },
  );
  for (const type of types) one({ type, color: 0x3366aa });
  if (townOpen()) steps.push(() => { car.setDirt?.(1); car.update(0.016, 0); }, () => { car.setFoam?.(1); car.setWet?.(1); car.update(0.016, 0); }, () => { car.setMasked?.(true); car.update(0.016, 0); });
  for (const service of SERVICE_IDS) one({ service });
  if (townOpen()) for (const kind of Object.keys(TRAFFIC_TYPES)) if (kind !== 'car') steps.push(() => createTrafficVehicle(kind));
  let n = 0;
  const tick = () => {
    if (playing() || !steps.length) { car = null; return; }
    if (++n % (REST + 1) === 0) { try { steps.shift()(); } catch (err) { console.warn('[wrench-bay] warm-up', err); steps.length = 0; } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Whoever comes back in the app sees no title screen, and somebody quick is through it at once. So the shapes that are still missing are worked out while he plays: a few
// milliseconds every PLAY frames, and only when the last frame left room for it (ten to twenty seconds for all of them). What is needed sooner is made when it is needed.
const PLAY = 5, ROOM = 9;
let going = false;
export function warmShapes() {
  if (going || typeof requestAnimationFrame !== 'function') return; going = true;
  const types = Object.entries(carTypesAvailable()).sort((a, b) => (b[1].weight || 0) - (a[1].weight || 0)).map(([t]) => t), jobs = types.map((type) => () => warmCar({ type }));
  if (townOpen()) {
    for (const kind of Object.keys(TRAFFIC_TYPES)) if (kind !== 'car') jobs.push(() => warmTraffic(kind));
    if (propLevel('tow') > 0) jobs.push(() => warmTow(propLevel('tow')));
    if (propLevel('vip') > 0) for (const type of Object.keys(VIP_CAR_TYPES)) jobs.push(() => warmCar({ type }));
  }
  let n = 0, waited = 0;
  const tick = () => {
    if (!jobs.length) return;
    if (++n % PLAY === 0) { if (perfStats.ms > ROOM && ++waited < 6) n--; else { waited = 0; try { if (jobs[0]()) jobs.shift(); } catch (err) { console.warn('[wrench-bay] warm-up', err); return; } } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
