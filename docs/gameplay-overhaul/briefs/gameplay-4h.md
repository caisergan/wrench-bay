# Role `gameplay`, G4h: whoever holds the player fast makes room

A fresh session (`gameplay-room`) after `gameplay-street` (G4f) **and** `gameplay-truck` (G4g) are merged. Worktree `mc-agent-world-2971029662677688`, Node only, one short look in the page at the end (port 5214). Read `docs/asset-remake/briefs/common.md`, both reports (`../reports/gameplay-4f.md`, `gameplay-4g.md`), both progress files (traps), TOWN.md 4.4, 4.5, 4.10b, then `src/game/room.js`, `crossing.js`, `passing.js`, `cars.js`, `traffic.js`, `specials.js`, `dispatcher.js`, `towing.js`, `vehicles.js`. **All of these are yours alone now.**

**Why**: each of the two sessions built its half with its own random numbers. Together (ca10d55, lead's measurement): `truckTow60` standard numbers 19 times and 12.0 s "SHUT IN" (truck through others because it is shut in, up to 1.55 m; wreck and truck at (-26.0, 9.1) by the paint valet, at (-34.3, 9.6)); `truckTow30` SEED=1 10 times, 9.2 s; `wayOutTruck` 1 of 60 over 4 s at (8.4, 2.1). Before G4g it was 58 to 93 s: far better, not done.
## 1. The one rule that is missing
**Whoever stands in the player's way and has room behind him backs up**, for the truck (with its wreck), for his own classic, for the customer's car on the lot, as people would: after two to three seconds of being pushed or waited for, lights on, the one behind him first (`askBack` in the street does this already for the hired truck). Cars never step deeper into the truck (`../reports/gameplay-4g-street.patch`, `intoPlayer`), together with that.
Then "SHUT IN" (through somebody after 6.5 s) should hardly ever be needed: count it.
## 2. The customer's car on the lot
Drawn inside others for a third of the time at the wheel (circle of 0.85 m, drawn 2.8 m long). As the drawn shape 5 %, but nose to nose with a special customer in the 3.1 m alley for minutes. With rule 1 the oncoming one backs up: try the drawn shape again (it is in the history of G4g: 60e2cef to 7a5b993). Only if `flowLate1..4`, `perfectPayLate`, cars finished in 20 minutes are as good as now; else leave it and say why.
## 3. Left over
- `passSlow` standard numbers: bus and rubbish truck 0.14 m in each other on Main Street (`stops`, `passHalf`: the same pair).
- 69 to 82 ms in one frame while he waits for the ferry: `runScript` in `vehicles.js`, probably the dispatcher planning a trip (`docs/asset-remake/reports/finish-2.md`): plan it over several frames.
- `perfectPayLate`: a ring on 36 % of the visits, the check wants 40 %: is it the player's chance (visits come faster since Pump & Go's staff works faster), or does something take the ring away?
- What `gameplay-street` leaves open in its report.
## Done
`truck*` with SEED 0 to 4 at 30 and 60 frames: SHUT IN under 2 s in 10 minutes; `wayOut*` SEED 0 to 4; `flowLate1..4`; the watchdog of G4f with ten sets no worse than in its report; `passRate`, `trialLap`, `ferrySail*`, `ferryTurns1..4`; whole suite once at the end. Tighten the limits in `truck.mjs` to what is reached.
Two processes at most, `nice -n 10`. Progress `../progress/gameplay-4h.md`, report `../reports/gameplay-4h.md`. Commit after each fault, hand off at 55 %, end with `STATUS: MERGE POINT`. Never push.
