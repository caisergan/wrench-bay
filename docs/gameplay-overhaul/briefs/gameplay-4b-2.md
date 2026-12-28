# Role `gameplay`, G4b second part: the garage that stands still, then the rest of town life

Port 5217, receiver 5317. Read `docs/asset-remake/briefs/common.md`, then `../progress/gameplay-town.md` (your predecessor's notes and traps), then only what a part needs. The first brief is `gameplay-4b.md` (its rules still hold).
**You own** `src/game/*` without `cat*.js`, `fishing.js` (another agent, port 5214, works on the cat and on fishing at the same time), `src/config*.js` (only your own blocks), TOWN.md, CONTRACTS.md, `tools/gameplay-check/*` without `checks/cat.mjs` and `checks/fish*.mjs`.

## 1. First, before anything new: the garage stands still for good (a real fault, it is in the pushed version)
Found by the lead on a9258c4. `node --no-warnings tools/gameplay-check/probe-stuck.mjs` shows it in about 45 s (stage `late`, default random numbers):
- At about 938 s the player drives a customer's car along the exit lane, right behind a car that waits for the wash (`washWait` at 8.30, 3.00). At that moment a car backs off its lift into the lane (`reversing`, 6.30, 2.75). The player's car is at 7.85, 3.65, half inside the waiting one.
- From then on the player's car only turns on the spot. **All eight directions of the stick move it by 0.00 m.** `washWait` becomes `washDrive` and does not move because the player is in it (`waits 1`), everybody behind waits for that: `toPickup` 2 and 3, the valet 4. No car is finished any more, for ever.
- It is also why `perfectPayLate` failed (11 rings on 29 visits: there were no more visits after 1000 s). That check was right; do not lower what it asks and do not only make it longer.
What has to be true afterwards:
- **A player at a wheel can always get out**, wherever the car is and whoever stands round it: find out who holds it (two bodies that push it against each other, a fixed one, or a rule that refuses every step), and solve the cause. Whoever is inside somebody must be allowed every step that leads out of him. The same for the customer's car the player drives, the tow truck, own vehicles, a restored classic, the player on foot.
- **It does not come to that**: a car that backs off a lift, or sets off to the wash, looks at the player's car as well; nobody drives into it, nobody is let into a gap that closes. Keep it real: people brake and wait, nobody is teleported, nobody drives through anybody in the picture.
- **Nothing waits for ever**: a watchdog in the checks (not in the game): in every long run of the check suite, no garage without a finished car for 60 s while cars wait. If it is cheap, one shared helper for `busyDay`, `pay`, the town hours.
- New jobs: the player's car pushed into every kind of neighbour (waiting, reversing, wash, valet, truck, walls) at 200 random places, then out within 3 s by the thumb; the late garage for 25 minutes with four sets of random numbers as four jobs. Say in the report since when the fault exists (`git log`, or the probe on `before-asset-remake` / earlier merges if it runs there) and how often it came (how many of ten sets of random numbers).
- **Merge point** as soon as this is green: commit, write the SHA into `../progress/gameplay-town.md` under "Merge points", go on. The lead takes it from there.

## 2. The rest of town life, in the order of `../progress/gameplay-town.md` ("Next, in this order")
Shoppers and the driver with the bag; a filled car on its whole way in the browser; gulls; ferry; golden wrenches (16, TOWN.md 4.10: they must be findable by somebody who looks, never point them out with a pin; the cat already looks towards one now and then: `state.town.wrenches` is what it reads); film and pictures.
The wash bay with the turning brush (needs a deeper bay): only if it costs less than an hour, else leave it out and say so.
The ferry is the goal of the whole game: it should be the finest thing in the harbour. Real order of things: horn far off, it slows down, touches, ramp down, barrier up, first off then on, ramp up, horn, out. Nobody stands on the ramp while it moves, no car rolls through the barrier, the player cannot fall between quay and ship or be carried off.

## Machine
Two agents share a Mac with 16 GB, and the user's own sessions run beside you. `WORKERS=2` at most, one game tab at a time, closed after each look. Before every long run: `df -h /System/Volumes/Data` (under 3 GB free: wait, look again after five minutes; under 1.5 GB: stop and report). Long suites in parts, side by side, never more than two processes. The `iPhone 17` simulator is in use by somebody else: do not touch simulators at all.
Hand off at 55 % (`STATUS: HANDOFF`). Report: `../reports/gameplay-town-life-2.md`.
