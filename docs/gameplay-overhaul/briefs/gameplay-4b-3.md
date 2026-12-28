# Role `gameplay`, G4b third part: finish the standstill fix, then the rest of town life

A fresh session takes over from `gameplay-town4`. Port 5217, receiver 5317. Read `docs/asset-remake/briefs/common.md`, `gameplay-4b-2.md` (the task; file ownership and machine rules there hold), `../progress/gameplay-town.md` from "Fourth session" down to the traps (what was built, what is red), TOWN.md 4.10b, then `src/game/room.js` and `git diff 31824c3..be2345d -- src`.
`tools/gameplay-check/checks/stuck.mjs` and `lib/flow.mjs` hold the checks.

## 1. The garage still stands still for good (measured by the lead on 874c04b, 2026-12-27)
`node --no-warnings tools/gameplay-check/probe-flow.mjs` (default random numbers): the last car is finished at second 389, then none until 1500. SEED=1 (268 cars) and SEED=3 (261) run without a pause. It is one ring:
- player at a wheel 4.0, 5.8 | valet 2.1, 4.7 | car backing off its lift 2.1, 2.6 | exit lane 0.1, 3.0 and -2.8, 3.0 | drop-off lane 3.3 / 0.2 / -3.2 / -6.6, 7.6.
- **A person cannot get out**: `HOW=E` 0.21 m in 3 s, NE 0.01, N 0.00, W 0.23, S 0.21. To the east nothing stands in the list of cars: find out what holds him there (a box, `driveArea`, the car behind him, a rule).
- **Hands off the stick (`HOW=off`) and the garage runs again**: 2 to 4 cars in 60 s, but the player stays where he is. So pushing itself keeps the others waiting: whoever pushes and gets nowhere must count as somebody who stands. That is the shortest way into it, but only half: he has to get out as well.
- Four red jobs of the cut-off run are listed in the progress file (`flowLate1`, `flowLate3`, `stops`, `wayOutLane`). `stops` may only be other dice: compare several seeds with 31824c3.
**Look for the simple rule, not for the next exception.** The fix has grown to 500 lines with a dozen special cases (`askRoom`, `giveRoom`, `roomPast`, `goRound`, `backOut`, `ghostBy`, `stays` ...). If you find that one plain rule makes several of them needless (for instance: the player always gets out along the way he came in, because nobody closes it), take them out. You decide; say in the report why.
**Done** means: `flowLate1..4` and ten more seeds without a pause over 60 s; from every place of `wayOut*` out within 3 s; whoever sits in a car and does nothing does not stop the garage; the street runs as good as on 31824c3 over 14 seeds (`streets1`, `streets2`, `streetsParks`, `folk2`, `passDriver`, `passJams`); whole suite green; once in the browser with a finger: nobody drives through anybody, nobody jumps.
Then commit, write the SHA under "Merge points", and **end your turn with the first line `STATUS: MERGE POINT`**. The lead merges and tells you to go on.

## 2. After the merge: the rest of town life
As in `gameplay-4b-2.md`, part 2: shoppers and the driver with the bag, a filled car on its way in the browser, gulls, **ferry**, 16 golden wrenches, film and pictures. **Fishing is there**: no gull, boat or ferry in the water x -0.5 to 5, z 24.5 to 31.
Hand off at 55 % (`STATUS: HANDOFF`). Report: `../reports/gameplay-town-life-2.md`.
