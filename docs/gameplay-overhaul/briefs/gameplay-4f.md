# Role `gameplay`, G4f: nothing in the street or the garage stands for good, whatever the dice

A fresh session (`gameplay-street`), worktree `mc-agent-cars2-6750244530198184`, **no browser, no server**: Node checks only (one short look in the page at the end, port 5211, one silent tab, closed after it). Read `docs/asset-remake/briefs/common.md`, in `../progress/gameplay-town.md` "Fifth session" down to the traps, TOWN.md 4.10, 4.10b, then `src/game/crossing.js`, `room.js`, `passing.js`, `traffic.js`, `cars.js`, `dispatcher.js`, `specials.js`.
**You own** these files and their checks. **Not yours**: `ferry*.js`, `town.js` (agent on port 5217), `gas.js`, `cat*.js`, `towing.js`, `vehicles.js` (agent on port 5214): one line at most, named in the report.

**Why**: every new thing in the town (now the ferry) moves the random numbers, and each time three or four of 170 jobs go red with a *real* rare fault: somebody stands for good or drives through somebody. A player plays for hours, he meets them all. So: look for the simple rules that are missing, not for one more exception.

## 1. The four that are red now (92e9c4f, standard numbers)
- `offersGarage2`: 6 of 25 offers end. An express car is `leaving`, mode `reversing`, for good (t 337). Who holds it on its lift? The worst one: a player's garage loses a lift, and no offers come any more.
- `offersLate3`: 7 of 17 end; the star's car (`phase road`, driven by the test player) gets no farther. Find out whether the test driver is clumsy or a person would be stuck as well (the thumb of `checks/stuck.mjs` finds the way out if there is one).
- `passDriver`: `offerIn` drives 1.5 m through an `arriving` customer for 8 s at (-25.9, 14.6), and a bus stands 60 s behind somebody at (-34.9, 14.5).
- `projectGt`: test driver nose to nose with a taxi / the police car, nobody backs off (3 of 14 sets; notes in `../reports/gameplay-4d.md`). A taxi that stands nose to nose with the player and has room behind it should back up a little after some seconds, as a person would; it must also be fine if he does nothing at all.
Found by the lead today, the kind of rule that is meant: a town car lost `ped` after 12 s in a queue and the customer behind it drove through it (74f6145).
## 2. Then the wide net
A watchdog run you can start with one line: N sets of random numbers of `streets1`, `passJams`, `passDriver`, `passStops`, `offersLate1..3`, `offersGarage1..2`, `townHour1..2`, `clubHour1..3`, `trafficGas`, `trafficQuickfit`, each with 10 sets, and it writes one table: which fault, where, how long. Cheap faults first. Say for each fault: rule, not patch; or why it is left.
**Real world stays**: nobody is teleported, nobody drives through anybody in the picture, people brake, wait, back up, go round. No emergency rule "through everybody" where a camera can see it; if one has to stay for a case nobody has solved, it needs a minute of standing and must be counted by the watchdog.
## Done
The four green with sets 0 to 9; the table of part 2 with at most one red in a hundred runs, each explained; `flowLate1..4`, `wayOut*`, `shutIn`, `ferryTurns1..4`, `trialLap`, `passRate` (nobody got slower) green; whole suite once at the end (three parts side by side, `WORKERS=1` each).
Three agents share this Mac now: **two processes at most**, `nice -n 10`, no long loops without a limit; wait under 3 GB of free disk, stop under 1.5 GB. Commit after each fault. Progress `../progress/gameplay-4f.md`, report `../reports/gameplay-4f.md`. `STATUS: MERGE POINT` as soon as part 1 is green; hand off at 55 %. Never push.
