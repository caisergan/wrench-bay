# world, task 1: progress

Task 1 is finished (sessions 1 and 2, 2026-12-24). Report: `../reports/world.md`. This file is the short hand-over for whoever builds on it.

## Where things are
- Kit and its rules: `src/models/world/README.md`. Worked examples: `garage-hall.js`, `garage-lot.js`, `stations.js`.
- `environment.js` now only holds the water and the assembly of the old `env-*` modules; the whole garage lot is `world/garage.js`.
- `props.js` hands lift, tire / oil station, tire / oil part and cash to `world/`. Battery, engine, paint and the rest are still the old shapes.

## Open, in this order
1. Gameplay line for the lift (not my file, see the report): `this.model.fitTo?.(car)` next to `setLight?.('busy')` in `src/game/lifts.js`.
2. The other props of the garage: stations and parts for battery, engine and paint, toolbox, scrap bin, coffee cart, valet stand, billboard, pads.
3. Buildings and streets around the lot.

## Traps
- Triangles of one view stand at 1.38 to 1.49 times the old game (limit 1.5), new cars and people included. The next props in the hall
  must not add any: rebuild them at the old count, or trim the hall first.
- Floor heights: hall floor and lot sheet 0.012, the TOW zone starts at 0.020. Things that lie on the floor start 4 mm higher.
- The crew corner and the lot are own detail layers, so they are not drawn when off screen. Keep it like that.
- `corner()` darkens the wall it lies on completely unless limited with `from` / `to`. Things on ribbed walls need 5.5 cm or more.
- `models/index.js` cannot be loaded in Node (`fx.js` starts the engine): import the single files.
- Full asset check: the `cars` group alone takes 158 s in one process. Split it with `--type` into three runs side by side.
- "Script error." in the console comes from loading `snap.js` from another port, not from the game.
- Browser tabs must be silent (user's rule): `wrench-bay-sound` = `off` is set on 5214 and 5209.
