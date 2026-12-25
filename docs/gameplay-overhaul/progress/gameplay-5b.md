# Progress: gameplay, step G5b (perfect turn, test drive, star customer)

**HAND-OFF at 50 % of the context, 2026-12-25.** Port 5217, save slots `g5b-early|garage|town|late` (dev tool presets, already in the browser's storage of 127.0.0.1:5217).
Brief `../briefs/gameplay-5b.md`. What is built and measured: `../reports/gameplay-5b.md`.

Rules from the lead during the work (they replace older ones): at most TWO Node check processes (`WORKERS=2`), one browser tab, closed after each look, no build before the
very end, `df -h /System/Volumes/Data` before a full check run; under 1.5 GB free: commit and end with `STATUS: BLOCKED`.
The agent `guide` owns `src/game/guide*.js`, `src/game/pointers.js`, `src/ui/guidance.js`, `makeArrow` in `src/game/util.js`, the free-lift marker in `lifts.js`, the arrow in
`project.js`. No arrows of our own: only `ctx.pointers` and `ctx.town.setGuide`.

## Second session (2026-12-25), six points of the brief
- [x] 1. slim ring (`src/models/special/turn.js`, one quad, distances in pixels)
- [x] 2. one ring for all parts at the car (`turn.js`, `TURN.shortest` 0.8, `tipJobs` 2.5); means of long runs: tips early 6 %, garage 7.6 %, late 4.2 %; ring on 88 / 74 / 58 % of the visits
- [x] 3. star customer: `special-star.js`, `special-road.js`, `models/special/star.js`, `STAR`; `lendToPaint` (paint.js), `ctx.wash.take` (wash.js); checks `star*`; seen in the browser
- [ ] 4. nobody drives an empty car (owners.js, cars.js)
- [ ] 5. offers with four kinds, income, time to complete, film, build
- [ ] 6. small ones: yellow hint, particle sheet, trail on a test drive

## First session
- [x] 1. perfect turn: `src/game/turn.js`, `src/models/special/turn.js`, `TURN`; checks `perfectTurn`, `perfectPay`; seen in the browser
- [x] 2. test drive: `src/game/special-drive.js`, `fetch.js`, `way.js`, `src/models/special/drive.js`, `DRIVE`; checks `drive*`; seen in the browser
- [x] 4. rest from `wiring`: rescued car and tow truck have a driver; check `atTheWheel`; seen in the browser
- [ ] **3. star customer: not begun, no code** (plan below)
- [ ] after it: `offers*` with all four kinds, `income.mjs` again, film `/tmp/wb-assets/g5b.mp4` of all three (< 6 MB, silent), pictures, one production build, final report

## Plan for the star customer (`src/game/special-star.js`, models in `src/models/special/star.js`)
1. `SPECIALS.order` gets `'star'` as the fourth: that alone makes it at most every fourth offer. `can: (ctx) => owns('wash') || paint facility exists`.
2. Look: 12 celebrities as a table (look fields as in `models/people/looks.js`: glasses, hat, outfit, hair; a scarf needs a look at `outfits.js`), a club car type (`VIP_CAR_TYPES`:
   limo, supercar, classic, gsuv). Which ones are on the wall: `state.specials.photos: []` (add to `fresh()` and `load()` in `core/state.js` like `learnt`).
3. Phases, the bubble shows them through `tiles()` of the job (`[{ type: 'engine', state }, { type: 'spray', color, state }, { type: 'wash', state }]`):
   - repair: an ordinary special on a garage lift (`onLift`, `bossOnly`). When its jobs are done it must not pay and leave: use `car.onBayDone` (lifts.js `finish`), as project cars do;
     see `project-steps.js` for lift -> driven again (`pl.board`, `seat`) and booth capture.
   - paint: the player drives there with `car.ownWay` (as the test drive: `area`, `driven(dt, push)`), `ctx.town.setGuide(booth)`. `project-steps.js` / `project-car.js` already put a foreign
     car into a Spray Bay booth, with colour and back out: reuse that, do not write it again. A booth is kept free with `project.holdBay` (see staff.js, paint.js).
   - wash: `special-star` drives it to `WASH.kioskStop`; `wash.js` takes any car whose `car.wash` is set through the tunnel (mode `washDrive`), give it a way to hand the car back
     after the blower instead of `leaveWash`. `rollDirt` skips a car with `washDirt` set: set 0.8 so the wash shows.
   - home: `sys.dock(car, ...)` on the boss spot, `sys.settle(car, { total, won: true }, 'bow')`.
4. Left alone 60 s: `sys.release()` on the lift; on the road `fetchCar` (as in special-drive.js `handOver`), normal pay.
5. Pay `rewardFor([3, 8])` x number of shops, `addFame`, the photo hops to the lounge wall (one canvas like `createFaultBoard` in `models/special/wall.js`; the wall's place comes from
   `models/world/lounge.js`, `LOUNGE.walls`). 12 of 12: gems, a small golden star on the roof sign (`createGoldFrame` knows where the sign is).
6. Fans: 2 or 3 people at the kerb (`ch.setActivity('readPhone')` or the `phone` move), only while the star is on the lot.

## Decisions so far
- Perfect turn counts from the moment the player sets off (the work stops then), not at the mat's edge.
- The job had no ring, only a tile that fills up: the new ring stands round the player and the bubble moves up, so the player shows while working.
- Time saved is worth 1 % of income only, so every hit pays a tip. 70 % hits: early +7.6 %, finished garage +2.5 %, late +0.4 % in tips.
- Three courses, none through the east alley: washed cars come out of it, and crates leave 1.0 m at z -9.
- Boxes and skips are real for the player: `bootGame(save, { env: true })` puts them into the headless world. Use it for everything outside the lot.

## Traps
- `G.step(..., every)` stops only on exactly `true`, not on a truthy value.
- The dev presets have `stats.unlocks` 0: use `state.unlocked.length` as well when you ask "is this a beginner?".
- `page-strip.mjs` films only the canvas: bubbles and hints need a screenshot. Click "Collect" first, the welcome sheet covers everything.
- `tabs_create` takes width and height (430 x 932); the batch step `open` does not and gives a desktop window.
- `pl.stepOut(side)` works only in mode `driving`; the owner stands at the left door of the boss spot, so the player leaves on the right.
- `sys.settle` emits `car:repaired`: the count by hand, missions, streak and the income check all hang on it.
- Scratch scripts of this session: `/tmp/wb-assets/g5b/one.mjs <job>` prints every result of one check job; `d1.mjs`, `d2.mjs` drive many courses. `shots.mjs` must run on port 5317 for pictures.

Files to read first: `specials.js`, `special-drive.js`, `project-steps.js`, `project-car.js`, `wash.js`. Can be skipped: `roads.js`, `dispatcher.js`, `rescue*.js`, `staff.js`.
