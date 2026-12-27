# Role `gameplay`, G5c third part: close the fishing, then the time trial

A fresh session takes over from `gameplay-fish`. Port 5214, receiver 5314. Read `docs/asset-remake/briefs/common.md`, `gameplay-5c-2.md` (file ownership and machine rules hold), `../progress/gameplay-5c.md` (all of it: what is done, "STOPPED", next steps for the time trial, traps), `../reports/gameplay-5c-2.md`, then section 3 and "Its own rules" of `gameplay-5c.md`.

## 1. Close the fishing (first, soon: it is finished work that waits to be merged)
- `catWorth` was red in the last whole run and is said to be repaired: run it. `catBusy` SEED=7: for one frame the cat is under the car the **player** drives (191.7 s, cat 5.1, 3.4, car 6.1, 3.6). `catLate` SEED=5 and 8: in six minutes only two things done, 344 s of rest: is the cat dull there, or does the check ask for too much? `fishGood` 14/15 with SEED=0.
- `passDriver`, `streets1`, `streetsParks` go red now and then with other dice, before fishing as well. They belong to the other agent (port 5217), who changes just that: compare 31824c3 and your branch on eight seeds, write the numbers down, do not repair the street.
- Fill the gaps of the report (`@@CAT@@`, `@@FULL@@`, `@@PAY@@`, `@@SUITE@@`, `@@STREETS@@`, `@@GUIDE@@`) with measured numbers only.
- Whole suite once, in parts. Then commit and **end your turn with the first line `STATUS: MERGE POINT`** and the report. The lead merges and tells you to go on.

## 2. After the merge: the time trial
Section 3 of `gameplay-5c.md`, the pieces and the seven lessons in `../progress/gameplay-5c.md`. The measure is joy, not that it works: is the third lap better than the first because the player has learnt something? Drive it by hand at 430x932, twenty laps, in three different vehicles.
- Seen from the game's camera: the line of the lap must be readable without a map; a gate is seen before it is reached; the ghost never hides the road.
- The tow truck, own vehicles and a restored classic each have a best time of their own, and the medal times fit each of them.
- `cars.js`, `traffic.js`, `passing.js`, `player.js`, `vehicles.js` belong to the other agent at the moment: use what is there (`ctx.streets.calm`, `rightOfWay`); a line you need there is one line, named in the report.
- The ferry's square and the quay get a ferry from the other agent: keep the lap off the ramp and the waiting lane.
Film `/tmp/wb-assets/g5c-trial.mp4` (silent, under 6 MB), pictures `../pictures/g5c-trial-*.jpg`. Hand off at 55 % (`STATUS: HANDOFF`). Report: `../reports/gameplay-5c-3.md`.
