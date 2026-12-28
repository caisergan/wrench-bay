# Role `vehicles`: tow truck, traffic, ferry

Port 5219. Read `common.md`, `../DESIGN.md` (sections 2, 3, 4), `../reports/cars.md`, `src/models/cars/types/sedan.js`, `build.js` and the kit; `src/models/vehicles.js`; TOWN.md on the tow truck and
traffic; `src/game/vehicles.js`, `towing.js`, `rescue-scene.js`, `roads.js` for how the truck is used.

The user approved the car style on 2026-12-24: build these with the same kit and level of detail (`../img/pilot-cars.jpg`). Start only after `cars3` is integrated.

**You own**: `src/models/vehicles.js`, new `src/models/vehicles/*`, `src/models/preview-vehicles.*`. The car kit: additions only, list them.

1. **Tow truck**, levels 1-3 as today (looks, equipment, colours): boom, winch, under-lift with the same hitch path (`TOW_BOOM`, `TOW_LIFT`, `hitch`, `setBoom`, `setBeacon`), working lights, tool
   boxes, doors for `enterCar`, steering, suspension that sinks under load. A towed car must stay exactly on the hitch.
2. **Traffic**: taxi, delivery van, bus (doors on its right, local -x), police car (`setSiren`), ice-cream van, garbage truck, scooter with rider. Same sizes as `TRAFFIC_TYPES`.
3. **Ferry**: same deck, ramp and dock numbers.

Check: `node tools/asset-check/run.mjs vehicles` clean, the tow tests in `docs/asset-remake/tools/cars-test/run.sh`, a rescue played in the game (`?autoplay&save=vehicles`): drive out, hook up, tow with turns, unload,
park. Pictures old and new, `../img/vehicles-*.jpg`, 200 KB each at most.
