STATUS: DONE (part 1: icon and launch screen, part 2: balance, part 3: the start)

# finish-3

Branch `mc/agent-gameplay-1564524633482209`, not pushed.

## Part 1: icon and launch screen
Both are in: `resources/`, and `ios/App/App/Assets.xcassets` made anew by `npx capacitor-assets generate --ios`. `Package.swift` was not touched. `index.html` names no icon, so there is no web icon to change.

Picture `../img/finish-icon.jpg`: the four compositions at 340, 180, 120, 60 and 40 px on light and dark.

| | At 60 px |
|---|---|
| Coral car | a red car: could be any car game |
| **Mechanic close up, big spanner in his fist** | **face, yellow cap and spanner are read even at 40 px. Chosen** |
| Tow truck | small parts, reads as "yellow thing" (the first truck is mustard, there is no red one) |
| Mechanic and car | two small things again, the fault of the old proposal |

- It is a half-length picture, so there is no ground: his real shadow falls on a wall in the same teal.
- The spanner is the logo's, made for the icon; his gloves are 1.5 times their size there, so that the fist goes round the grip.
- `src/models/icon.html?c=car|hero|truck|duo` draws all four. **Not looked at on a phone or in the simulator.**

## Part 2: balance
**In short: the curve is right again without a change of prices. One number changed: fishing paid more than one's own hands in the garage late in the game.**

### Before / after
`FISHING.share` 0.063 -> **0.04**. Hours:minutes, three seeds each (idle: two; he does not fish, so his runs hold for both).

| | Aim | Before | After |
|---|---|---|---|
| Normal: garage complete | 0:31 | 0:33, 0:32, 0:31 | 0:33, 0:32, 0:31 |
| Normal: all places | 2:15 | 2:10, 2:20, 2:08 | 2:11, 2:25, 2:09 |
| Normal: ferry | 3:10 | 3:07, 3:19, 3:07 | 3:07, 3:19, 3:07 |
| Busy: ferry | 2:50 | 2:50, 3:14, 2:57 | 2:56, 3:02, 2:54 |
| Idle: ferry | 4:10 | 4:21, 4:18 | the same |
| Normal: nothing on sale before the ferry | short | 10 to 11 min | 10 to 11 min |

- Differences of up to ten minutes between two runs are luck. Busy's 3:14 is one such run.
- Longest wait for a purchase, normal player: 1.8 / 3.0 / 11 minutes (aims 4 / 8 / 12).

### Toys against the garage
A good player who does nothing else, a minute. "Garage" is what his own hands add there.

| Fame | Garage | Fishing before | Fishing now | now : garage |
|---|---|---|---|---|
| 4 | $3.0K | $1.8K | $1.1K | 0.37 |
| 5 | $2.4K | $1.8K | $1.1K | 0.48 |
| 7 | $8.4K | $2.5K | $1.6K | 0.19 |
| 9 | $12K | $8.4K | $5.3K | 0.43 |
| 11 | $22K | $11K | $7.2K | 0.33 |
| 13 | not measured | $19K | $12K | - |
| 15 | $24K | $25K | $16K | 0.68 |
| 17 | $34K | $39K | $25K | 0.73 |
| 19 | $45K | $53K | $33K | 0.74 |

- **Gems from fishing**: about 8 an hour from bottles, plus 25 once for the full board. An hour buys less than the cheapest pack (10).
- **Laps** cannot be farmed: one prize a day, two minutes of the town's income and 1 gem for gold. That is worth 1.4 to 3.2 minutes of hands in the garage.
- **Golden wrenches**: 78 gems for all sixteen, once a town. The normal player has 149 to 181 gems at the ferry, the busy one 182 to 202.

### One's own hands
Busy test player in the garage against standing still: 1.70, 1.47, 1.64, 1.52, 1.56 at fame 4 to 11, then 1.38, 1.42, 1.47 at 15, 17, 19. **Below the aim of 1.6 to 2 from fame 13 on.** He wins only 4 to 5 of 7 special jobs there; somebody who wins nearly all should come to about 1.6 (reckoned, not measured). At fame 13 there is no good figure: his test drive got stuck.

### `SPECIALS.minutes` stays 2.1
The 40 minutes between money and fame were mostly **a fault of `curve.mjs`**: skipped time brought cash but no minutes, so the game believed the town earned several times as much and paid special jobs by that. Mended. The busy player now has the money 14 to 23 minutes before the fame. With 1.5 it is 13 to 15 (two runs), and his hands would be worth still less. Not worth it.

### The second town, first 75 minutes
- **Same rhythm**: garage complete at 0:31 (two runs) against 0:33 in the first town.
- If the 2x boost still runs on arrival, it is 0:23, and the club comes at 1:01 instead of about 1:11.
- What is missing for a player: it is the first town once more, only with bigger numbers. The same thirteen pads in the same order, the same streets, places and customers; no new car, person, job or place; the upgrades he bought are gone; the fish board, the cap and the medals are done already. Only the classics and the truck tell that he has come from somewhere. One new thing in the first ten minutes would do more than any number.

### Once more on the merged state (with part 3, no number changed)
| | Aim | Runs |
|---|---|---|
| Normal: garage complete | 0:31 | 0:32, 0:35, 0:33 |
| Normal: all places | 2:15 | 2:17, 2:24, 2:17 |
| Normal: ferry | 3:10 | 3:15, 3:21, 3:16 |
| Busy: ferry | 2:50 | 2:55, 2:52 |
| Idle: ferry | 4:10 | 4:18 |

- The normal player is 7 minutes late on average, one run 11. I left the numbers alone: two runs differ by that much through luck.
- Money for the ferry 6 to 10 minutes before the fame (normal), 14 for both busy runs; the idle one has the fame first.
- **Four cars stood on their way for more than 40 s and were freed by the tool** in these six runs: busy seed 2 at 1:26 (backing off a lift, -2.1 / 3.0) and 1:31 (one on its way to its owner at 8.3 / 3.0, the valet's at 2.1 / -0.2), normal seed 3 at 0:24 (leaving town, 72.0 / 12.6). Whether they would have got free by themselves I did not check. `node tools/balance/play.mjs who=busy seed=2 jams=0 debug` shows it.

## Part 3: the start
**The block right after the first picture is 128 to 158 ms instead of 435 to 472** (2.5 times slower than this Mac, save "late", three runs each of `tools/perf/load.mjs`). In the one run I looked into, 33 of the 158 ms were our code; the rest I did not trace.

| After the first picture | Longest | The next ones |
|---|---|---|
| Before | 472, 435, 448 ms | up to 137, 126, 114 ms |
| After | 158, 128, 136 ms | up to 113, 111, 105 ms |

- **How**: `createOpening()` in `warmup.js`. The first customer's car of every hall and the first cars on the streets are chosen at once, their shapes worked out one step a frame, and each car comes when its shape is ready. The garage's customer is first.
- The fishing pier and the people on the pavements get their first turn in frames 2 and 3 (`LATER` in `world.js`); both are out of the picture at the start. The managers stay in frame 1: one may stand in view.
- Later the next car for the street is prepared the same way before it sets off.
- **Nothing pops up**: in 56 starts (four saves, 14 seeds, 12 seconds each) no car and no person appeared in the picture, before and after alike.
- **Not emptier**: after 4, 8 and 12 seconds there are as many cars, customers and people as before, also in view. On a cold start the three street cars arrive within about 65 frames instead of in the first one; at that moment none of them is in view, before or after.
- Changed: `world.js`, `streets.js`, `warmup.js`, and one line in `cars.js` (the spawner asks for the first look). `traffic.js` and `index.js` not.
- **Still there**: the wrecks in the salvage yard (40 to 60 ms each in Node, one every 0.4 s from second 1.2 on). `yard.js` could ask the same queue.

**Voyage** (`tools/perf/voyage.mjs`, Chrome, load about 4): 99 % of the frames under 19 ms. Over the aim of 33 ms: one of 39 ms while waiting (24 of it garbage collection) and one of 37 ms at second 9 (reading pixels back, which the tool itself does to wait for the card). The change of town took 23 ms at most. The 70 ms block while he waits did not come again. WebKit was not measured.

## Found on the way, for the agents of the street (both repaired in d963179, says the lead)
1. **This branch and `asset-remake`: the garage stands still for good.** `node tools/balance/play.mjs who=idle seed=1 until=60 full jams=0 debug`: from minute 52 the front car stands on Harbor Street at -14.6 / 14.6, a special job's car behind it, all lifts empty. On `cars2` (288113d) the same run goes on.
2. **`cars2` (288113d): a new one.** `play.mjs who=busy seed=2 until=31 jams=0 debug`: at minute 27 a car that backs off lift 2 (2.1 / 0.9) and the valet's car (-0.5 / 4.1) wait for each other for good. The player circled there before; it stays so when he is at the other end of the town.

**Because of 1 all figures above were measured on a copy of `cars2`** with this branch's `tools/balance`; its config differs from ours in one number of the cat. Cars that stand for 40 s are put on their way by the tool and counted: 2 in fourteen runs, both the one under 2. The curve should be run once more when `cars2` is merged.

## Tools
- `tools/balance/toys.mjs`: fishing and laps against the garage, at every stage.
- `lib/pastimes.mjs`: busy and normal players fish, race and find wrenches every 14 to 18 minutes (`fun=0`: never). Time and success are measured or estimated, the pay is the game's own.
- `play.mjs`: `town2`, `jams=0`. The test player no longer circles before a lift and brings a stranded driver home before he fetches his wreck.

## Checks
- **Parts 1 and 2**: `gameplay-check` goals, missions, saves, places, fish (7 jobs), trialRules, finds (11 jobs), gasLevels: 629 ok, 0 failed. 
- Production build passes (into `/tmp`).
- The nine saves in `tools/balance/saves` are new, from the normal player after the change.
- **Part 3, the whole suite** (without `guideTown`): 2,239 ok, 9 failed in 7 jobs. None of them is shown to come from this part, one is not explained:
  - `truckTow30`, `wayOutTruck`, `openings`, `starAlone2` fail on the merged state without my change too. `openings` still expects the yard to fill in the first second; `yard.js` starts at 1.2 s now.
  - `clubReload`, `clubCrew`: the checks were too tight in time (a guest refused because another car was in the tunnel; 30 s for a drive through the town that takes up to 25). Mended in `checks/club.mjs`, both pass.
  - `projectHotrod`: the test player stops 2 m beside the hook, at the default seed only. Five other seeds pass, and all six on the old code. **Not explained, not mended.**
- One look at the start in a silent tab: runs, queue empty, no error of the game.
