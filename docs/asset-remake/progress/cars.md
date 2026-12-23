# Progress: `cars`, task 1

**Context rule (from the user)**: stay under 60 % of the context window. Before every new part, and at least every 15 tool
calls: `python3 /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/docs/asset-remake/tools/context.py --here`.
From 50 % start no new part; at 55 % commit, write the hand-off here, end with `STATUS: HANDOFF`. Slow checks run in
parallel. Good hand-off points: after the finished sedan, after the sports car.

Port 5211. Checks: `docs/asset-remake/tools/cars-test/run.sh` (parallel).

- [x] Split: old code in `src/models/cars/legacy.js`, `src/models/cars.js` is the facade.
- [ ] Kit: written, not yet looked at (`kit-mesh`, `kit-mat`, `kit-curve`, `kit-body`, `kit-wheel`, `kit-parts`, `kit-skin`)
- [ ] Sedan looks
- [ ] Sports + gold VIP looks
- [ ] States: the five problems, shine, towed, hazard
- [ ] Motion: steering, pitch, roll, lamps, doors, driver
- [ ] Checks, screenshots, report
