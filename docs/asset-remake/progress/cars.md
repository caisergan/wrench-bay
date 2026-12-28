# Progress: `cars`, task 1

**Context rule (from the user)**: stay under 60 % of the context window. Before every new part, and at least every 15 tool
calls: `python3 /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/docs/asset-remake/tools/context.py --here`.
From 50 % start no new part; at 55 % commit, write the hand-off here, end with `STATUS: HANDOFF`. Slow checks run in
parallel. Good hand-off points: after the finished sedan, after the sports car.

Port 5211. Checks: `docs/asset-remake/tools/cars-test/run.sh` (parallel).

- [x] Split: old code in `src/models/cars/legacy.js`, `src/models/cars.js` is the facade.
- [x] Kit: `kit-mesh` (roles, parts, shadow stand-in), `kit-mat`, `kit-curve`, `kit-body`, `kit-wheel`, `kit-parts`, `kit-skin`
  (surface sampler), `kit-inside` (interior, engine bay), `kit-damage`, `kit-fx`, `kit-motion`, `build` (createCar)
- [x] Sedan, sports, gold VIP: looks, five problems, shine, towed, hazard, doors, driver, steering, springs, lamps
- [x] Checks clean: run.sh, check-steer.mjs, count.mjs, the lead's asset-check (its shadow count does not see the stand-in)
- [x] Played in the game (sedan: full loop and tow), pictures in `docs/asset-remake/img/`, report in `reports/cars.md`

**Next (task 2)**: town states on the new cars (use `Sampler.decal` / `shell` + `layer()` in `build.js`), then compact, pickup, van.

View: `preview-cars.html?view=sheet&type=sedan|sports[&vip][&color=hex][&big=0,1][&k=zoom][&state=js][&side=old]`.
