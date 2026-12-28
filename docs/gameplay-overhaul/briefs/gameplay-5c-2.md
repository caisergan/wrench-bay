# Role `gameplay`, G5c second part: one flaw of the cat, then fishing

Port 5214, receiver 5314. Read `docs/asset-remake/briefs/common.md`, `../progress/gameplay-5c.md` (your predecessor's notes: next steps, traps, decisions), `gameplay-5c.md` (the first brief: section 2 and "Its own rules" hold), then only what a part needs.
**You own** `src/game/fishing.js` (new), `src/game/cat*.js`, `checks/cat.mjs`, `checks/fish*.mjs`, your own blocks in `src/config*.js`, `src/core/state.js` (your entry), small additions in `src/ui/*`, and one condition in `specials.js`. **Another agent (port 5217) changes `cars.js`, `player.js`, `traffic.js`, `wash.js`, `streets.js`, `town.js` at the same time**: if you need a line there, keep it to one line and name it in the report.

## 1. The cat, small (first)
`catBusy` failed once with the default random numbers on a9258c4 (7 of 8; `SEED=1`, 2, 3 are clean): for one frame the cat runs under a car that rolls onto a lift at -6.4, -1.4 with 7.2 m/s; the cat is at -7.2, -2.5. It should not be beside a lift whose car is on its way, or step off earlier. Then the job with ten sets of random numbers.
Give the player's look at the cat in the browser one minute too: how long does it take until somebody who does not know it is there notices it?

## 2. Fishing (as in the first brief, section 2; steps in `../progress/gameplay-5c.md`)
The user's words: "oyuncunun zaman geçirebileceği şeyler olsun keyifli bir şekilde". So the measure is not that it works but that it is a joy: play twenty fish by hand in the browser at 430x932 before you call it done, and change what gets dull. What makes it: the quiet before the bite, a float that dips so that the thumb twitches, a rod that bends with the pull, a fish that comes out of the water with drops and weight, the board that fills.
- Learnt without a text: the first fish is patient and forgiving. A strike too early or too late costs nothing but this fish.
- The camera goes a little nearer and lower so that float, rod and boss are in the picture; it comes back when the stick leads away. Away calls and the edge pointers stay quiet as decided.
- Somebody who walks past on the quay is never caught by it: it begins only when you stand at the rest for a moment.
- What a fish brings: `tools/balance` numbers, about half of what special jobs bring in the same time. It must never be the best way to earn.
- Real: rod in both hands, the line from the rod's tip to the float, the float on the water and not in the quay, the fish on the line and not beside it, no gull or ferry through the line (the ferry comes from the other agent: say in the report which water you use).

## 3. Not in this session: the time trial
Traffic is merged, so it can come next. Write what you learnt for it into the progress file.

## Machine
Two agents share a Mac with 16 GB, and the user's own sessions run beside you. `WORKERS=2` at most, one game tab at a time, closed after each look. Before every long run: `df -h /System/Volumes/Data` (under 3 GB free: wait, look again after five minutes; under 1.5 GB: stop and report). Long suites in parts, side by side, never more than two processes. The `iPhone 17` simulator is in use by somebody else: do not touch simulators at all.
Film `/tmp/wb-assets/g5c-fish.mp4` (silent, under 6 MB), pictures `../pictures/g5c-fish-*.jpg`. Hand off at 55 % (`STATUS: HANDOFF`). Report: `../reports/gameplay-5c-2.md`.
