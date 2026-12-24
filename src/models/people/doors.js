// Where each vehicle's front door hangs and where its handle is, for getting in and out (boarding.js). In the vehicle's own
// frame at rest, its left side (mirror x for the right one). The numbers repeat those of the types (`door.hinge`, `door.open`,
// seam 'b', F.handle); `people-test/moves.mjs doors` measures them on the models and fails when a type has changed.
//          hinge x, z     opens   handle x, y, z       rear edge z   seat y
const T = {
  bubble:   [0.635, 0.367, 1.12, 0.672, 0.575, -0.3, -0.39, 0.45],
  camper:   [0.66, 0.618, 1.12, 0.725, 0.68, 0.33, 0.235, 0.56],
  classic:  [0.44, 0.208, 1.1, 0.483, 0.62, -0.24, -0.32, 0.52],
  compact:  [0.655, 0.393, 1.12, 0.706, 0.6, -0.27, -0.375, 0.47],
  finback:  [0.66, 0.408, 1.12, 0.708, 0.6, -0.08, -0.18, 0.42],
  gsuv:     [0.67, 0.483, 1.12, 0.723, 0.8, 0.08, -0.02, 0.72],
  gt:       [0.625, 0.138, 1, 0.692, 0.52, -0.37, -0.45, 0.34],
  hatch:    [0.655, 0.428, 1.12, 0.705, 0.6, 0.02, -0.075, 0.47],
  hotrod:   [0.385, -0.03, 1.1, 0.448, 0.655, -0.32, -0.4, 0.55],
  limo:     [0.66, 0.608, 1.1, 0.718, 0.6, 0.14, 0.045, 0.46],
  muscle:   [0.65, 0.298, 1.05, 0.7, 0.56, -0.25, -0.355, 0.4],
  pickup:   [0.66, 0.493, 1.12, 0.717, 0.735, -0.03, -0.125, 0.61],
  rally:    [0.63, 0.438, 1.12, 0.672, 0.7, -0.2, -0.3, 0.54],
  roadster: [0.64, 0.265, 1.05, 0.701, 0.53, -0.27, -0.37, 0.4],
  sedan:    [0.655, 0.408, 1.12, 0.704, 0.585, -0.02, -0.12, 0.45],
  sports:   [0.64, 0.378, 1, 0.712, 0.465, -0.25, -0.355, 0.33],
  supercar: [0.64, 0.508, 1, 0.687, 0.45, -0.19, -0.275, 0.3],         // no handle: the fingers go under the door's edge
  surfvan:  [0.665, 0.508, 1.12, 0.72, 0.7, 0.03, -0.05, 0.56],
  suv:      [0.66, 0.508, 1.12, 0.71, 0.86, 0.07, -0.03, 0.68],
  van:      [0.665, 0.568, 1.12, 0.727, 0.665, 0.03, -0.09, 0.54],
  woody:    [0.655, 0.368, 1.12, 0.707, 0.575, -0.06, -0.15, 0.46],
  tow1:     [0.755, 0.743, 1.12, 0.816, 0.855, 0.33, 0.135, 0.8],
  tow2:     [0.767, 0.613, 1.12, 0.828, 0.995, 0.2, -0.005, 0.93],
};
const unpack = ([hx, hz, open, x, y, z, rear, seatY]) => ({ hx, hz, open, x, y, z, rear, seatY });
export const DOORS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, unpack(v)]));

/** The door of this vehicle, or null: one that does not say what it is. */
export function doorOf(car) {
  const t = car.look?.type;
  if (t) return DOORS[t] ?? null;
  return car.setBoom ? DOORS[car.level >= 2 ? 'tow2' : 'tow1'] : null;
}
