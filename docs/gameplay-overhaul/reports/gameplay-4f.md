# G4f: nothing in the street or the garage stands for good (session `gameplay-street`)

**In short**: the four red jobs had one thing in common. Cars had no manners for the moment when two of them block each other: after 2.5 to 6 seconds one drove through the other, and where that was forbidden (garage lot, since G4b) they stood for good. Now they look along their own way, brake in time, keep an order, and back up. Driving through somebody is left only as the very last way out and is counted.

## The four, and what was behind them
| Job | What stood | Cause | Rule now |
|---|---|---|---|
| offersGarage2 | the whole garage, for good | a car on its way round the player's car faced the boss's car that had parked there meanwhile, and never tried again | a way round claims its ground like everybody on the exit lane, and is given up when it is shut |
| offersLate3 | the star's car: no booth ever free | not the clumsy driver: a booth is kept 25 s, and that time ran while all booths were full. **A real player was shut out as well** | the time counts only while a booth is free |
| passDriver | cars through each other at the way in | a car set down by the truck stood first and was last in the line; two that blocked each other drove through; customers followed the truck so closely that the car on its hook had no way out | the line is in the order they stand; two in each other's way back up; the end of the way in is kept free while a car is set down |
| projectGt | taxi and the player's truck, nose to nose | the truck pushed, so it counted as driving (5 m/s on the stick, 0 on the road); and the drive behind the taxi counted as a crossing | who stands is decided by the metres made; the taxi backs up after about four seconds, also when the player does nothing |

Found on the way and repaired the same way: customers stopped 0.85 m inside the car before them in every queue in the street; cars just filled at Pump & Go changed lanes without looking (`streetsKerb`, red since the ferry); customers and town cars squeezed through each other; the hired truck never backed up; rings of three and more; a car set down rolled into the one waiting beside it.

The rules as built: `TOWN.md` 4.10b, "Manners". Details, traps: `../progress/gameplay-4f.md`.

## The watchdog
`nice -n 10 node tools/gameplay-check/watchdog.mjs` (16 jobs, ten sets each). It sees every step of every run: who stands longer than 45 s and who is at the head of that queue, who is in whom and how deep. Red = a check of the job fails, somebody stands over a minute (not behind the player), or somebody is more than half a metre deep or longer than 2 s in somebody in the picture.

**Result, 170 runs (17 jobs x sets 0 to 9) on 288113d: 4 red**, first run of the day for comparison: every job had faults in most sets, `passJams` 9 of 10 red.
| Red | What | |
|---|---|---|
| offersLate2 set 8 | the garage stood **for good**: the player's car had pushed a waiting guest into the lane; the car before their own waited for them, they waited for their own | **repaired** in 94f7a92 (owners.js: whoever is pushed off their waiting place goes back to it); set 8 and set 3 green after it |
| passStops set 3 | Main Street: the rubbish truck pulls back into its lane while the delivery van it has just passed sets off, 0.58 m for 1.7 s, nobody looks | left: the town's long vehicles, needs a rule for whoever is being passed (do not set off beside somebody) |
| townHour2 set 7 | two town cars on Main Street touch at (20, -21), two moments | left, same kind |
| passJams set 5 | a broken-down car comes out of the west tunnel in the same moment as a taxi, 0.85 m for 1.4 s | left: rescue-scene.js clears the tunnel only where nobody looks |

Left are therefore 3 in 170 (1.8 %), all of them brushes for one or two seconds; **nobody stands for good in any of them**. That is above the one in a hundred of the brief.
`forced` (driving through somebody as the last way out, in the picture): **never used** in 170 runs.
Not red, but in the table: out of the picture, club entrance against wash exit and the valet's crossing at the club, 0.4 to 0.9 m for a second.

## After the merge with `asset-remake` (truck G4g, balance; no conflicts)
- **The lead's jam** (`play.mjs who=busy seed=2 until=31 jams=0`, valet between the lanes against a car that backs off lift 2): does not come any more. Cause: the valet held ground on the exit lane while the player stood in his way. Rule: whoever is held up on claimed ground gives it back, backs out of the exit lane and asks again later (`mayGo`, cars.js).
  The same fault in the Spray Bay (`dayNormal` set 1, over ten minutes) went with it.
- **Long whole games are in the watchdog**: `dayBusy`, `dayNormal`, `dayIdle`, 75 minutes each from the first screwdriver on (`until=90` as `--until 90`), 40 s of computing per game.
- On the merged state, standard numbers, green: passDriver, offersGarage2, offersLate3, projectGt, flowLate1 to 4, ferryTurns1 to 4, ferryBlocked, ferryReload, ferryWay, trialLap, streetsKerb, shutIn, wayOutLane, leftAtTheWheel, dinerStaff, driveSmooth.
- 80 more runs on the merged state (passDriver, projectGt, offersGarage2, offersLate2, offersLate3 and the three long games, sets 0 to 9): 8 red. One stood **for good** (offersLate3 set 4: a valet on his way round somebody stopped before ground that others only asked for): repaired in the last commit. projectGt set 5 by its check (Open 2), the other six are short overlaps, five of them the fetched car (Open 1).
- After that last repair: offersLate3 sets 4, 0, 1, offersGarage2, passDriver, projectGt, flowLate1 to 4, the seven ferry jobs, shutIn, leftAtTheWheel green; dayBusy and dayNormal set 1 without a standstill. **The ten sets were not run again after it.**

## The whole suite
Once, on 94f7a92 (before the merge, without `guideTown`): 1973 ok, 7 failed in 5 jobs. **It was not run again on the merged state.**
| Red | Now |
|---|---|
| leftAtTheWheel | mine, repaired (commit "A car left standing"), green |
| dinerStaff (60 s, limit 60), driveSmooth | green on the merged state |
| catPlayer | red before this work |
| catComes | standard numbers only (1 of 9 sets; before this work 0 of 7): the cat wants to run where the test's player stands and needs 16 s instead of 15. For the cat's owner |
`wayOutTruck` (the new truck, G4g): red with the standard numbers on the merged state, green with sets 1 and 2; on `asset-remake` without this work red in both sets tried. One of 60 places each time. For the truck's owner.

## Open, in this order
1. **A car somebody of the crew brings home** (`fetch.js`, mode `valet` to the boss spot) crosses the exit lane without asking: at (4, 2.4) it is 0.6 to 0.95 m in a car for a second, **in the picture**, in about every fourth long game. It should ask like the valet (`mayGo`).
2. projectGt set 5: the player drives his classic against the one-way street, nose to nose with a taxi; it backs up only every 12 s and the test driver runs out of time.
3. Main Street: a town car sets off beside a long one that is just passing it (passStops set 3, townHour2 set 7).
4. A car whose player has put the phone down in the exit lane is still driven through at walking pace after ten seconds (old rule, `leftAtTheWheel`), up to 1.5 m deep.
5. Not looked at in the page: no browser was used at all. How the backing up looks to the eye is unchecked.

Files of others with small changes: special-star.js (1 line), rescue.js (`wayClear`, `MOVING`), gas.js (1 condition in `toGarage`), owners.js (waiting place at the kerb).
