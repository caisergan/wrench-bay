# G4b town life: progress

Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` (perf) merged in. Design as built: TOWN.md 4.10. Checks: `tools/gameplay-check/checks/town-life.mjs`.

## Merge points
- **`3131cf7` can be merged** (2026-12-25): the whole check in both parts, 595 + 773 ok, 0 failed. `projectHotrod` was a gap in the test player (nobody steered the customer's car it had got into by accident; three of four lifts were free),
  not a stuck game: `liftKept`, `liftKept2`, `liftMeets` prove that the last lift stays free for whoever sits in a car.
- **Passing the tow truck: `844cd4a` can be merged** (2026-12-25): the whole check in both parts on a frozen copy, 653 + 813 = 1466 ok, 0 failed (26 minutes, one process a part). Later commits only add the film's script, two pictures and documents: merge the tip of the branch.
  `asset-remake` with balance (c8cfe70) is in it.
- **The standstill: `0ae3c5d` can be merged** (2026-12-27; `asset-remake` with fishing, ea426c3, is in it; the time trial, 990d535, is not). Whole suite on 07bea3a: 141 of 143 jobs green, red were `passDriver` and `townHour2`; both causes repaired in 0ae3c5d (street rules only). On 0ae3c5d again: 47 runs of every job that commit can touch, 45 green.
  Red there: `passStops` 8/10 with the standard numbers (below; it was green on 07bea3a) and `passJams` with SEED=1 (solved in 22fdb7e). `guideTown` 4/5: no way for the guide from the end of the fishing pier (0.1, 25.5); the same on `asset-remake` ea426c3, comes from the fishing merge.
- **Paused here** (the user's wish: all agents stop after their current task). Nothing of the ferry, the gulls or the wrenches was begun: "Next, in this order" below is untouched.

## Fifth session (gameplay-town5): the standstill at its cause (design as built: TOWN.md 4.10b)
**Cause**: the valet drove into the exit lane although it was full. He stood on it, nose to tail with the car that wanted off the same lift, and everybody else behind. Until 6 s were over; then he drove *through* the others: on be2345d cars stood inside each other for 16 to 44 % of the time (valet and exit lane, up to 1.5 m deep).
The player's pushing made the valet roll back again and again (`askRoom`), his 6 s never ran out: that is why hands off the stick let it run.
**One rule** (`src/game/crossing.js`, 70 lines): the exit lane is a crossing. Who crosses it asks for all the ground he needs and goes when it is free; the lane stops before ground somebody asked for. One waits only for cars further down the lane, so no ring is possible.
**Taken out**: `askRoom`, `giveRoom`, `leaned`, `canGo`, `canRoll`, `ROLLS`, `roomPast`, squeezing past customers on the lot. **Kept**: `stepBody` and `WayOut` (the net below), `goRound` (only for the player's car left standing), `solid()`.
**Measured** on 0ae3c5d, late garage, 25 minutes, ten sets of random numbers besides `flowLate1..4`: no pause over 26 s, 256 to 268 cars (262 before), the garage's own cars never in each other in half of the runs, else under 0.3 % of the time.
**In the street** (old faults that other random numbers brought up; the street rules themselves are those of 31824c3):
- The hired truck looked at where a moving car is now and in 0.9 s, nothing between, and never at the town's traffic (it has `speed`, no `vx`): it turned off across the nose of a car beside it, and both stood for good. Now three moments of that second, everybody (`hitAt` in dispatcher.js).
- People at a crossing waited for a car that stood on it, the car waited for the people: whoever waits for a standing car has no turn yet (`shut` in pedestrians.js).
- A car on its way back to its lane when the truck stops again may pull out again at once (`think` in passing.js).
- A town car that had changed lanes shortly before a corner took the lane of the old street (a coordinate) as a place in the new one and cut across the paint shop (`road0` in traffic.js).
- A car that had made a small step round the wreck never decided again when the truck stopped before it: now it does, and backs up if it has no room to swing out (`cramped`). The stretch behind a truck is his at the kerb too, not only on the street (`keepOff`).
- Whoever left the wash never let the cars on the street go first (its way enters the street at an angle, the rule did not see it: `giveWay` in cars.js), and after 7 s of waiting nobody looked at all. This is the old weak spot at (27, 12).
- A second rubbish truck was sent while the first was still driving: there is one model, two shared it (`send` in streets.js).
- A special car and a customer came out of the tunnel in the same place and drove inside each other all the way; its old emergency rule (through everybody after 45 s on the way) now needs 25 s of standing.
- Strollers: keep apart while they wait for a car (`stand`), are not pushed off the kerb into the road (`offRoad`), do not step aside into a wall (`aside`).
**The thrown car** (`catBusy` SEED=7, other agent's finding): `resolveCircle` pushed the player's car out of a car that rolled into it, at the edge of the lot in one jump. `notThrown` shows 0.90 m in one frame on 31824c3, none now (`stepBody` never moves it by more than its own step plus 5 cm). The watchdog (`flow.mjs`) looks for it in every long run.
**Checks changed**: thumb in `stuck.mjs` keeps its goal; `streets*`: the line at a pump has a limit of its own (45 s: whoever stands behind a car that is being filled is not stuck); `stops`: a second round where luck decides (which stop, whom the taxi brings). Out of the bus over four sets of random numbers: 34 people, 32 on 31824c3.
**In the browser** with a real finger (`browser/page-finger.mjs`: the test player sends pointer events to the game's own joystick and watches): 280 s, 48 cars, nobody of the garage's cars in another, no jump; picture `pictures/g4b-crossing.jpg`. Seen there: the waiting valet's car turned on the spot (fixed, `stand`).
Known and left alone: the player's car is a circle of 0.85 m for others, drawn 2.8 m long, so its nose or tail can stand in a car it pushes against (6 to 13 % of the time with a test player who pushes on).
**After 0ae3c5d** (22fdb7e, then `asset-remake` with the time trial merged in): the jam of `passJams` SEED=1 is solved. Whoever stands behind somebody who wants to back up for a truck backs up first (`askBack` in cars.js and traffic.js); a town car caught between truck and wreck squeezes out after ten seconds (`byStill > 10` in `relane`).
**Open in the street**, in this order:
0. **Number 1 below is solved** (lead, 2026-12-27): a town car lost `ped` after 12 s in a queue, was then a 'player' for the customer behind it, who drove through after 1.2 s. Now nobody squeezes through a town car that faces the same way in the same line (`held` in `findBlocker`, cars.js); only one that comes towards or across. `passSlow` seeds 0 to 6, `passJams` 0, 1, 4, 6, 7, `streets1` 0 to 4, `streets2` 0 to 2, `passRate` green. Left: `passStops` SEED=2: the truck cuts off the bus and stands 0.86 m in it (old; brief `gameplay-4e.md` part 3).
1. **A customer drives into a standing town car** (lead: `passSlow` on 0ae3c5d + trial, taxi at (23.0, 12.6); here with 22fdb7e: seeds 0 to 4 green, SEED=5 red, t 182, `exiting` at (20.7 to 21.5, 12.6) into a car at (22.8, 12.6), up to 1.4 m). Not traced yet. Suspect: squeezing. In the street `pass()` in cars.js sets `ghostBy = 'all'`, so who squeezes past one customer sees nobody else for 1.6 s; and the movers of the town's traffic lose `ped` after 12 s of blocking, then customers squeeze through them on purpose.
   First try: `ghostBy = who` in the street too; keep `ped` as long as somebody can see it. Check `passSlow` with SEED=0 to 5, `passJams` 0, 1, 4, 6, 7, `passRate`.
2. `passStops`, standard numbers, 8/10 on 0ae3c5d (tail of the car on the hook, truck turns off at (45, 12.6), customer at 41.9, 14.5): not looked at.
3. `passHalf` bus and rubbish truck 0.15 m (lead, 0ae3c5d + trial): green on the merged state with seeds 0, 1, 2; not traced.
`shutIn`: the scene is built safely now (it waits for the tunnel). 0.0 m in one of the four directions is allowed: the thumb pushes straight into the wall there, two of the four have to lead out.
Traps:
- `rest()` and `free()` must use the same distance (`AIR`): a car that is a hand's breadth too near for one and not near enough for the other makes both wait for ever.
- The player's claim is the way he takes from where he is, not only the column before the lift: whoever he leans on must be "on it", else that car yields to him and he waits for it.
- `standT` (no half metre in n seconds) is what counts as standing, not the stick.

## Fourth session: the garage that stood still for good (design as built: TOWN.md 4.10b)
Cause, a chain of four: (1) after 6 s of waiting a car backing off a lift was allowed to "squeeze past" the player's car, drove into it and pushed it into the next one; (2) the collision step pushed the player back into the same place
from every side, so no stick direction moved it; (3) a lounge guest at the kerb waited for the player's car (its `speed` was what the stick asked for, 4.7 m/s against a wall) and the front car waited for the guest: his limit of 2.5 s let him
walk in one frame out of three only; (4) the last lift's cars backed out into the car at the pick-up stop (0.8 m deep, always).
**Since when**: 1, 2 and 4 since the first commit (89e4dde, 2026-11-12), 3 since 0d8aa14 (2026-12-24), so standing still *for good* is that young. The tag `before-asset-remake` has no check suite, nothing could be measured there.
**How often**: late garage, 25 minutes, ten sets of random numbers: 1 of 10 stood still before (a9258c4), 0 of 10 now, with as many cars (262 and 261). Cars standing in each other on the exit lane: 14 % of all frames before, none now.
Files: `room.js` (new: `stepBody`, `pocket`, `WayOut`), cars.js (`backOut`, `goRound`, `isClear`, `roomPast`, `askRoom` / `giveRoom`, `ghostBy`, `stays`, `easeV`), passing.js (`solid` with the player's car, `byPlayer`, `between`), walker.js (`wayMine`), player.js (`restT`, real `car.speed`).
Checks: `checks/stuck.mjs` (`WHY=1` prints the way of whoever stays in), `lib/flow.mjs` = watchdog (in perfectPay*, townHour*, flowLate*). **`busyDay` in cat.mjs belongs to the cat's agent**: two lines are missing there (`const f = flow(G)`, `f(dt)`, `f.ok(t, name)`).
Traps:
- **Squeezing was also what broke rings of four** (valet waits for the player, a car for the valet, ...). Whoever takes a squeeze away has to give the others another way: round it (`goRound`), past it by real shapes (`roomPast`), a metre back (`askRoom`).
- **The new rules are for the lots (z < `LOT`)**. The same rules in the street made 7 of 24 street runs red instead of 1: there passing.js decides.
- The tow driver's stretch (`ctx.keepOff`): whoever stands between the truck and it waited for ever (old, hidden by luck; `between` lets them through).
- One set of random numbers proves nothing in the street: compare 14 sets with the old code (`SEED=n`). Known weak spots there, old and new alike: 5 of 56 runs red before, 8 of 56 now, never with the standard set: strollers at (-30.6, 11.6) and
  (35.4, 11.9) in `folk2`, a car leaving the wash through one arriving at (27, 12), a taxi beside an arriving car at (-12.5, 14).
- Load (the user's wish): every long run with `nice -n 10`, two processes in total, `guideTown` alone (`run.mjs --not guideTown`), tab closed (2 GB).

### STOPPED by the user on 2026-12-26, 18:33, in the middle of the full check. NOT a merge point (note by the lead)
The run on a frozen copy of be2345d was cut off after 29 jobs, 25 of them green. Red, all four to be looked at first:
- **`flowLate1`** 1/4: longest 75 s without a finished car, 67 cars from 389 s on; the player at a wheel stands 72 s at (3.9, 6.0) from 464 s; around him: reversing (2.1, 2.6), toPickup (0.1, 3.0) and (-2.8, 3.0), valet (2.1, 4.7). `shut` 56, `squeezed` 27.
- **`flowLate3`** 3/4: 75 s, 183 cars from 1048 s on; player (3.3, 4.3), reversing (2.1, 2.6) and (-2.1, 0.9), toPickup (0.6, 3.0), valet (1.4, 4.9). The same ring of player, valet, backing-off car and exit lane: find out whether it ends by itself or stands for good.
- `stops` 32/33: a bus stood five times and nobody got out. `wayOutLane` 3/4: one of 100 places, 1.2 m in 8 s from (5.6, 8.4).
So "0 of 10 now" above was measured before the last change (be2345d) and does not hold for it. Logs: `/tmp/t4-full-1.txt`, `/tmp/t4-full-2.txt`.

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
