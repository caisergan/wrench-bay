# Progress: role `vehicles` (port 5219)

## Done and checked
- `src/models/vehicles/rig.js`: shared rig (body skin, wheels, `kit-motion`, lamps as index lists of the body = no draw call, doors, driver).
- **Tow truck 1 to 3** (`tow-shape.js`, `tow.js`): asset-check clean; `cars-test/check-hitch.mjs`: path equal to the old one, every car type on the hitch, 33.6 cm of air to the tail.
  Played in the game (level 2): called, hooked, towed with turns to 72 degrees (0 mm off in 4,685 frames), unloaded, parked. The driver steps on the real step.
- **Taxi, police** (`town-cars.js`), clean. Police = the service car's spec.

- Delivery, bus, ice cream, garbage, scooter, ferry; `legacy.js` removed; pictures and report written. Nothing left to do in this role.

## Found, not mine to change
- `src/models/people/boarding.js:39`: `step` has no `yaw`, one leg becomes NaN in every high cab (in and out, both sides).
  Fix: add `yaw: 0`. Proven in a scratch copy: no NaN left, the shoe stands on the truck's step (7 mm above it) at all three levels.

## Tools
`preview-vehicles.html?view=sheet&ids=tow-1&old=1`, `?view=enter&id=tow-1`, `tools/vehicles-test/rescue.js` (plays a rescue in the game).
