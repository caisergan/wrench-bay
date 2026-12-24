# Progress: gameplay, step G2 (Rust & Gold Salvage, project cars, Bay Classics)

Port 5217, save slots `g2-*`. Brief `../briefs/gameplay-2.md`. What was built and measured: `../reports/gameplay-2.md`. How it works: TOWN.md 4.11.

- [x] points 1 to 7 of the brief in code: `src/game/project.js`, `project-car.js`, `project-steps.js`, `yard.js`, `showroom.js`, `src/models/special/yard.js`; hauls in `rescue.js`
- [x] `soon` removed from `junkyard` and `showroom`, their effect measured by the check
- [x] `lib/project-bot.mjs` (plays the whole way with the stick), jobs `project*` in `checks/projects.mjs`, `project-income.mjs`
- [x] sale values set from the measurement; TOWN.md 4.11, README of the check
- [x] seen in the page at 430x932: tarp, roll-out, tow, drop, push, lift, first start (once, puffs not visible yet), booth, polish on a turntable, showroom with three cars

## Next, in this order
1. **Look closely at what I have not seen**: the first start (slow motion: `__game.timeScale = 0.3` from `s.start > 0.4`; I made the exhaust puffs bigger after the one look and have not looked again), the moment
   after polishing (turn, glints, banner), polishing on the lot (no showroom), the buyer, the sign turning over (is the back of the plate the right way up?), the sale at the yard's kerb, the yard's own truck.
2. **Is it fun under a thumb?** Pushing (`PROJECT.push`: speed, turn), the drop into the lay-by (`PROJECT.lot` along / side / angle), polish time (`PROJECT.polish`). Only the bot has played it so far.
3. Time from garage complete to the ferry, before and after (`tools/gameplay-check/income.mjs` stops at garage complete, so this needs a small new run).
4. Dev tool: a card in `src/dev/tabs-game.js` for the project (give a wreck, next step), like the one for special jobs.
5. The video of one whole project (muted, under 8 MB, `/tmp/wb-assets/g2-project.mp4`), pictures for `../pictures/`.
6. Report: turn it into STATUS: DONE.

## Decisions
- Marked place = lay-by at (-0.6, 9.85) between two flower beds. All other places on the lot are somebody's way: the west strip is the truck's way into its shed, the east side has the hedge, the
  coffee cart and the way to the lounge.
- The wreck waits on the kerb in front of the yard, not on its stand: with the nose at the back wall no truck gets in front of it. The yard man rolls it out.
- Towing uses the rescue's own hook-up (`addHaul`), so it feels the same and is fixed in one place.
- MY CAR is the default of the sign: nobody sells a car by accident.
- The parked car's door ring is on the pavement side on the lot (`v.doorSide = -1`): the other side is tight when the lane is full.

## Traps
- `player.teleport` only works on foot (after a lift or a booth wait until `onFoot`).
- In a synchronous `G.step` no microtask runs: never `queueMicrotask` inside the simulation.
- A script step of a `PlayerVehicle` may start another script in its `onDone` (runScript checks that now).
- `rec.at` is only written by `keep()` (`sys.save()`); call it after every hand-over.
- In the page `import('/src/core/state.js')` can be a second copy of the module: use `__game.state` or `src/dev/actions.js`. Reload after a file changed: the page drops `window.pp`.
- A hidden tab runs slowly (few frames): use short waits and `pp.until(..., ms)`, one browser call must stay under 180 s.
- Do not read again: `rescue.js`, `vehicles.js`, `cars.js`, `lifts.js`, `paint.js` (large; the headers of the five new files say what they use).
