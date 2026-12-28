# Role `gameplay`, step G4: diner, gas station, Quick-Fit, lunch run

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), TOWN.md 4.12 and 6a, `docs/asset-remake/reports/world-main.md` (models, levels, "Needed from others"), `../reports/gameplay-3.md` (the club: your example of a place that
opens), then `BUSINESS`, `LUNCH`, `VISITS`, `PROPERTIES.diner/gas/quickfit` in `src/config.town.js`, `tillCap`, `addTill`, `takeTill` in `core/state.js` (nobody calls them yet), `levelText` in `game/town.js`, `roads.js`, `special-road.js`, `turn.js`, `stack.js`, `soon` in `town.js`.

**Why**: these are the last three "coming soon" places. A till that fills by itself would be dead again after one look. So each place has three layers: it **earns alone**, it **looks busy because it is busy**, and it has **one toy for the player** that is over in half a minute and feels good in the thumb.

**You own**: `src/game/*`, `src/core/*`, `src/config*.js`, TOWN.md, CONTRACTS.md, `tools/gameplay-check/*`, small props in `src/models/special/*`. In `src/ui/*` the smallest additions. The buildings' models: change only what stands in the way of playing, and say so.

**Two sessions.** First: the common part and the diner with the lunch run. Second: gas station, Quick-Fit, economy of all three, film. Hand off between them or at 55 % of your context, whichever comes first.

## 1. Common part (`src/game/business.js`)
- **Till**: `income` per minute goes into it, up to `capMinutes`. The heap of cash at `till` grows with it, a label up close shows amount and bar. Walking past collects, like every other cash place in the game. A full till is no alarm: the heap is simply big. Offline: at most the full till, no new screen.
- **The heap comes from somewhere**: money lands in it when a guest pays (a car leaves the pump, a plate is empty). The rate stays the configured one: the guests are timed to it, not the other way round. With nobody near, no guests are simulated, only the rate.
- **Visitors' cars** come along the street from outside the picture, signal, turn in, stop at the post, leave the same way (`VISITS`). Write the carrier as `src/game/traffic.js` with keeping distance, braking for the player, for people, for towed cars and for customers turning into a driveway: the next step (G4b "Town life")
  puts the ordinary street traffic on the same rails. Somebody is at the wheel, always. No car appears or disappears inside the picture.
- **Solids** `gasSolids(level)`, `quickfitSolids(level)` into `town.js`; they change with the level, and a player or car standing where a new one appears is moved out gently.
- `soon` goes for the three; old saves that own one find it working. The ferry's goal and the "next place" card count them again. Missions about tills and visits may come up now, only when they can be done.
- Levels: a level-up changes the building at once (models exist), with the usual big purchase feedback, and you see what you paid for: more guests at once, a second pump in use, the second bay working.

## 2. The Greasy Spoon: serving, and lunch for the crew
- Guests walk in from the street, sit on the terrace (inside at level 1), a bubble shows what they want: burger, pie, milkshake (3 props, big enough to read from the game camera). The cook puts plates on the hatch. **Staff serve slowly and always; nobody ever gets angry.**
- **Toy: carry plates.** The player takes plates from the hatch (stack like parts, up to the normal carry limit) and drops each at the guest with the same picture. Served by the player: a tip in the hand, a happy hop. Four in one go without a wrong table: the whole terrace claps, a little extra. The same muscle as bringing parts to a lift, so no teaching.
- **Lunch run.** Three lunch boxes stand on the hatch, restocked every `restock` s. Carry them to the crew table in the garage: the crew finishes its present job, comes over **one after the other, never all at once** (a lift with a waiting customer is not left alone), sits, eats, and works x`buff` for `duration` s with a small sign over them (a
  steaming cup or a sweat-free smile, your choice; no flood of particles). One chip in the HUD. Not hungry = the table keeps the boxes. Boxes left standing are no fault.
- The way is far on foot. Boxes may ride along in the player's vehicle like other parts do; check that and make it work if it does not.

## 3. Pump & Go: the exact fill
- Cars stop at the pumps, the driver stays seated or strolls into the kiosk (level 5: comes back with a bag). An attendant fills them, slowly.
- **Toy: fill it to the round number.** The player stands at the pump: takes the nozzle (visible hose from pump to car), the dial on the giant pump and a small ring on the car climb, first fast, then slower towards the end. Step away in the bright part: "clack", a round number, a tip. Too early: the attendant tops it up, normal pay. Too late: the nozzle clicks off by itself as real
  ones do, normal pay. **Nothing spills, nothing fails.** Same rule as the perfect turn of the garage (`turn.js`): share the code, not the look. Three round numbers in a row light the globe on the roof.
- Its other gift: `spawnBonusPerLevel` for the garage. Make it visible once in a while: a car that has been filled there drives on to the garage's lane as a customer (it takes the place of a normal arrival, never an extra one).

## 4. Quick-Fit: the pit stop
- Cars come in, the lift goes up, its own two mechanics change tyres with sparks from the wrench. They do a car in about 25 s.
- **Toy: pit stop.** When a car has just come up and the player is on the forecourt, a chequered mat lights up. Step on it: the two mechanics take the front, the player the back: old wheel off, take the new tyre from the tower (short walk), on, wrench, other side. A stopwatch board on the wall (seven-segment, drawn, big) counts **up**. Three bands bronze, silver, gold with the player's
  own record beside it. Gold: the mechanics throw their caps, the car leaves with a wheelspin. No band missed costs anything. The record stays in the save and hangs on the board.
- It must feel quick: each hand grip under 2 s, no pads that need exact standing, the camera shows the whole car.

## Its own rules
- **At most one toy at a time asks for attention**, and only when the player is near (about 12 m). No arrows, no HUD offers for the toys, the guide shows each place once after buying. They are found by standing there.
- The hand is better than the staff: working a toy without pause pays about 1.3 to 1.7 x what the same minutes in the garage pay at that stage; staff income is the same with or without the player.
- **Economy**: the garage's income has changed since `BUSINESS.income` was written. Measure (`income.mjs`): pay-back time of each level of each place between about 8 and 20 minutes at the stage where it is bought, rising. Put the table into the report and say what you changed. The lunch buff is worth walking for (measure cars per minute with and without), but nobody has to live on it.
- Real-world logic: a car at the pump has its engine off; the hose is back in its place before the car goes; a wheel that is off is off (hub visible); the car is lowered before it drives; guests who leave the table leave an empty plate that somebody clears; nobody walks through a car or a table.
- Bubbles, rings and boards in the style of the job bubbles (thin navy line, thin cream wall, picture as big as possible, no gold gradients).
- Sounds: call names that make sense, list them in the report (the sound role makes them). Until then fall back to an existing one, never silence with an error.
- Draw calls: the view of each place not above the old game's plus 15 %; cars, guests and staff only exist when the player is within `TRAFFIC.activeRadius` or the place is in the picture.

## Small ones from the lead's look at G3 (do them first, each is an hour at most)
- **Label over the stars**: at the club the pay pad of the master tech (icon and "$35K", with its name when you stand near) lies over the star strip of the car on lift 0. A job bubble always wins: the pad's label moves aside or steps back while a car stands there. Look at the other places for the same.
- **A rescue call that waits (it never runs out) silences the club's first-visit guide**: the trail leads out of the club while you stand at the car with a gold case in your hand. The first steps of the place you are in go before the call; the call keeps its chip and its pointer at the edge. Same rule for the three places of this step.
- The first half metre of a trail may cut a corner when one starts tight beside something (two of ten random seeds of `guideTown`).

## Models that are being made for you
The role `play-props` (branch `mc/agent-people-2184531450597340`) has made: dishes full and eaten, a serving tray with gliding slots, hose and nozzle with the tank flap of every car, movements (`nozzle`, `fuel`, `wipeTable`, `serve`, `wheelOff`, `wheelOn`, `capToss`), cook, waitress, attendant, pit crew, `setWheel` on cars, loose wheel, stopwatch board, chequered mat, dial and globe of the gas station.
**It is in `asset-remake` since be4dddd**: merge that before you need them (API: CONTRACTS.md 4a, report `docs/asset-remake/reports/play-props.md`). Do not build your own. From its report, for you:
1. The terrace's parasols hide guests and dishes from the camera: use `createDinerTable` where guests are served, or take those parasols away.
2. Only 0.70 m between pump island and car, exactly one player wide: visitors stop 0.2 to 0.3 m further east, the painted lane moves with it.
3. `quickfitSolids(1 | 2)` has a new box for the tyre rack.
4. After `wheelOff` the player steps back about 0.4 m before turning, or the wheel passes through the car.

## Check
- New jobs: till with and without the player, cap, offline; ten minutes of each toy by a bot (perfect and clumsy); player leaves in every phase; save and load in every phase; level-up while a car stands at the pump or on the lift and while guests sit; lunch while a VIP, an express job or a star is in the garage; every place at levels 1 and 5; a rescue tow passing a visitor who turns in.
- 60 minutes of a busy town: nobody stuck, no car inside another, nobody in two places. The checks of the steps before stay green. `--part 1/2`, `--part 2/2`.
- In the browser at 430x932, silent, one tab at a time: buy each on its building site, guide, each toy played by hand, levels 1 to 5. Do you see from the game camera what to do, without a word? Is each toy pleasant a tenth time?
- Film, silent, under 6 MB each: `/tmp/wb-assets/g4-diner.mp4`, `/tmp/wb-assets/g4.mp4`; pictures `pictures/g4-*.jpg`.

Commit after each part.

---

# Second session (lead, 2026-12-25): Pump & Go, Quick-Fit, economy

Read `../progress/gameplay-4.md` first (what is ready, order, traps), then parts 1, 3, 4 and "Its own rules" above. The first session is integrated (846a130) and I played the diner: the tray, the clap and the guests are a joy, keep that tone.

## Before the pumps
1. **Nobody walks through anybody** at the diner (the user is strict about this): guests, waitresses and the player give way to each other, a waitress waits or goes round, a seated guest is never walked through. The club's hour check has the pattern (`club-hour.mjs`); ask the same of the diner and of the two new places. Waiting couples stand in a line on the pavement and not between the chairs of those who eat.
2. When the last plate, the tips and the till come in one moment, "All served!", "+$1.2K" and "+$247" lie on top of each other: one after the other or side by side.
3. The boxes in the truck: look at it once and make it right (they stand on the seat beside the driver or on the bed, not in the air).

## The two places
As in parts 3 and 4. Look at the visitors' cars in the browser, that has not happened yet: they come from outside the picture, signal, turn in and leave cleanly, and the driver sits at the wheel.

## Economy: the rule
`BUSINESS.diner.income` went from 560 to 40,000 at level 5; the diner alone then earns more than the late garage, the paint shop and the club together ($38.5K a minute by staff). That kills the game around it. The rule for all three:
- **All three places at level 5 together earn at most what garage, Spray Bay and club earn by staff at that stage**, about $35K to $38K a minute; diner : gas : Quick-Fit about 1 : 1.5 : 2.2. Playing stays worth it at every moment.
- Pay-back of a level about 10 minutes for the first, rising to 25 to 35 for the last. Prices go down where they have to; the first level of each place stays a goal one saves for (each dearer than the one before), the last ones are for those who love the place.
- The first level comes at a stage where it doubles nobody's income: at the moment one can buy it, it adds 15 to 30 %.
- From the finished garage to the ferry it stays at 2.5 to 3.5 hours (your sum as in `gameplay-3.md`, now with club, diner, gas and Quick-Fit in it).
- By hand: each toy without pause brings 1.3 to 1.7 x the idle income of that stage, like special jobs. Say what it is for plates, pump and pit stop.
Put one table of the whole town into the report: place, level, price, income, pay-back, by staff and with you. It is the start for the step `balance`.

**Sounds**: the names for the pumps, the pit stop and everything after it are fixed in `docs/sound-overhaul/briefs/sound-4.md` (table). Call those, with the events named there; `sound-4` makes them right now. An unknown name is silent and no error.
