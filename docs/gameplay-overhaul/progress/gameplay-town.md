# G4b town life: progress

Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` (perf) merged in. Design as built: TOWN.md 4.10. Checks: `tools/gameplay-check/checks/town-life.mjs`.

## Merge points
- **`3131cf7` can be merged** (2026-12-25): the whole check in both parts, 595 + 773 ok, 0 failed. `projectHotrod` was a gap in the test player (nobody steered the customer's car it had got into by accident; three of four lifts were free),
  not a stuck game: `liftKept`, `liftKept2`, `liftMeets` prove that the last lift stays free for whoever sits in a car.
- **Passing the tow truck: `844cd4a` can be merged** (2026-12-25): the whole check in both parts on a frozen copy, 653 + 813 = 1466 ok, 0 failed (26 minutes, one process a part). Later commits only add the film's script, two pictures and documents: merge the tip of the branch.
  `asset-remake` with balance (c8cfe70) is in it.
- **Paused here** (the user's wish: all agents stop after their current task). Nothing of the ferry, the gulls or the wrenches was begun: "Next, in this order" below is untouched.

## Third session: what was red and why (all seven fixed)
- `clubSeats`: the check put two guests in the same place at the tunnel; `spawn()` refuses the second since the truck work (rightly). Now one behind the other.
- `clubManager`: the owner lays the money on the tray 9 s before the goodbye (`vip:done`); the snapshot fell in between. Now it is taken when nobody is at the club any more.
- `lunchBusy`: the check's boss stood at (0, 3), the special car stopped beside him, he got in (that is how the game works) and carried no boxes. Now he stands on the pavement. The VIP part never had a VIP (lane full): fixed, it is checked now.
- `gasLevels`: levels 2 to 5 have two places each; how many cars come in three minutes is luck (3.3 to 5.3 a minute). Now the attendants' filling time is measured as well and must fall with every level; cars may be up to a quarter fewer.
- `streets2`: game faults, fixed. (1) visitors on the street made no gap for somebody who stood on a crossing; (2) after 5 s the next pedestrian took the crossing again, so a car at a corner had no turn: the cars' turn now lasts until the long wait is over;
  (3) somebody who rolled out of a drive just upstream was not seen; (4) people stepped out before a car that could only stop on the crossing. Limits in the check: 20 s, at a corner 25 s, behind the boss in the road 40 s.
- `streetsPlayer`: the wait was the boss's own (he stands in the road, the ice-cream van creeps past him).
- `passRate`: mean of six sets of random numbers, 5 % allowed (the lead's decision). Measured over 13 minutes a set: 9.42 cars a minute without, 9.17 with the truck: -2.7 %. `giveWay` behind the pavement costs next to nothing (it is not among the first five reasons).
- Found while rehearsing the film, and the user's very complaint: who took a small step round the truck at the kerb never decided again when it pulled out before them, and crept behind it for 15 m; beside a truck at 3 m/s they went only 4.2; above 3.2 m/s nobody
  passed at all. Now: decide again, 3 m/s faster than the truck, up to 4.4 m/s. And at a corner the towed car's tail swung into a van beside it: whoever is beside a truck that turns off drops back.

## Passing the tow truck (built in the second session; design as built: TOWN.md 4.10)
- `src/game/passing.js` = shared eyes: `ahead`, `laneFree`, `LaneKeeper` (customers), `bodyAhead`, `comes`, `comesOut`, `waitsToJoin`, `queueOf`, `shapes` (+ `ctx.keepOff`). Customers: `clearRoad`, `giveWay`, `roomFor`, `makeRoom` in cars.js. Traffic: `relane` in traffic.js.
  Truck: `keepLane` in vehicles.js. Hired driver: `keepOff`, `PASS_GAP` 0.15, waits behind the pavement (`mouthT`) in dispatcher.js. Lanes: `LANES` in config.town.js.
- Checks: `checks/pass.mjs`, `lib/steer.mjs`; `SEED=1 node tools/gameplay-check/run.mjs job` = other random numbers. `tools/balance/jam.mjs save=tools/balance/saves/fame17.json min=6 seed= spot= at=`: 12 of 12 clean.
- Old faults found on the way and fixed: two customers out of the tunnel in the same place; visitors jumped 0.9 m when they set off; Quick-Fit forgot a visitor on its way out; customers of two halls drove through each other at the drives; a bus gave up neither its stop nor its way.
- **The film** is made: `/tmp/wb-assets/pass-the-truck.mp4` (30 s, silent, 5 MB), pictures `pictures/pass-1-van.jpg`, `pass-2-police.jpg`. Again: slot `pass` (late + gas, quickfit, diner 5, tow 2, no managers), vite on 5217, `browser/shots.mjs /tmp/wb-assets/pass 5317`,
  in the page `pp = import('/tools/gameplay-check/browser/page-pass.mjs')`, `ps = import('.../page-strip.mjs')`, `await pp.ready(); await pp.take(ps, 'a')` (a take is 40 to 60 s, says who passed and how near; several takes without a reload). The route: `browser/pass-route.mjs`, also for Node.
  Why earlier attempts failed: vite adds `?import` to a computed `import()`, so the script held a stick of a second copy of `input.js`. `load()` in page-pass.mjs is the browser's own import.

## Traps of the passing
- **Reasons to wait must come from the head of the queue** (`waits`, `truckWait` count places and run out at 9): a yes/no that is passed on lives for ever between two cars that wait for each other. Three jams came from that.
- Who stands is not coming: every "somebody is coming" needs a speed, or two wait for each other.
- One long run finds more than ten short ones: `passJams`, `/tmp/lock.mjs`-like traces (who stands longer than 25 s, and everybody near with `by`, `waits`, `letIn`).

## Done and verified
- **Oil drops**, **guide steps back while a toy runs** (`ctx.guide.toys.push(() => running)`; `guide.quiet`), **"stuck: Hook up your wreck"** (not reproduced, see the report).
- **Street traffic**: `streets.js` + `traffic.js`. **Bus, ice-cream van, rubbish truck, taxi**: `street-stops.js`. **People**: `pedestrians.js`.
- Seen in the browser: bus stop, ice-cream van, Main Street, corner at West Avenue. Draw calls measured.

## Next, in this order
1. **Rest of the small ones** (Pump & Go): shoppers at the fruit stand (level 5: stand at z -0.65, x -59.95 / -59.09 / -58.23, looking north; crates belong to the model), a driver who strolls to the kiosk window and comes
   back with a bag (`act(w, 'bag')` is ready, drawn in `people/tools.js`, not seen yet), the wash bay of level 3 with a turning brush. `src/models` is free again: the bay in `world/gas.js` `washBay()` is only 1.9 m deep and its two brush
   columns are part of the merged building, so a car does not fit between them today (0.9 m); it needs a deeper bay and brushes as meshes of their own. The way in crosses the visitors' way to the pumps.
   `ctx.walkers.person({ x, z, yaw })` gives the people; the driver: `getOut` / `getIn` of `getin.js`, driver's door is on the car's left (east side).
2. **A filled car as the garage's customer, once in the browser on its whole way** (Node: green).
3. **Gulls** (`M.createSeagull`, `src/models/critters.js`; join their meshes with `crowd(mesh)` from `src/models/crowd.js`): quay rail and roofs, take off when you come close or honk, one follows the ferry.
4. **Ferry** (`M.createFerry`, `FERRY_DOCK`; terminal in `world/ferry-terminal.js`): turns of four minutes, `ferry-in`, barrier, two cars and people off and on, suitcase person at the rail before the ticket. Who creates the docked ferry today: look in `town.js`.
5. **Golden wrenches**: nothing in the game hands them out yet (`ui/panels-town.js` has the row, `state.town.wrenches`, `M.createGoldenWrench`, `playerLook({ goldCap: true })`). Build TOWN.md 4.10: 16, toast, gems and fame, cap.
6. Film `/tmp/wb-assets/g4b.mp4`, pictures `pictures/g4b-*.jpg`, 90 seconds at each of five corners, final report, all jobs green.


## Traps
- **Politeness jams**: whoever is let out must not wait for the one who lets them out (`coming`, `meets`, `free` in traffic.js). Two such jams were found only by the old pit stop check; run `streetsKerb pitHand` after every change there.
- `ZONES` in traffic.js are merged for a car that does not fit between two of them (`clear`). Lanes are 1.6 m apart, cars 1.5 m wide: 0.08 m more or less decides whether somebody gets past.
- Shared rails (`sys.line`) are never changed; a car that changes lanes gets a rail of its own (`relane`).
- Customers' cars see traffic as `ped` movers; `ped` is false after 12 s of blocking, then they squeeze through. `car.waits` stops them from doing that behind a crossing.
- `streets.send(kind, { plan })` returns null when there is no unseen place far enough before the stop; `street-stops` tries again after 3 s.
- Check with `WHY=1` (what everybody near a bad moment did) or `TRACE=from,to,x,z` (once a second). `run.mjs` uses two workers with `WORKERS=2`. `/tmp/rate.mjs` (not in the repo): cars a minute with `rate(max, seconds)` from town-life.mjs, several seeds.
- Background checks and edits collide: copy the tree with `git archive` first if a run takes longer than a minute.
- The first picture of `page-strip.mjs` after loading can be black: run a few seconds and take it again. Save for the browser: preset `late` + gas, quickfit, diner 5 in slot `town` (`?autoplay&save=town&view=mobile`).
