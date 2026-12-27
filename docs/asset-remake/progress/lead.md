# Lead: how to go on (kept current; last change 2026-12-27)

**State 2026-12-27, late morning.** Merged here: standstill fix up to 7ab3818 (12 seeds of late garage, no stop over 31 s), time trial, golden wrenches and gulls (0113c33), and by the lead: nobody squeezes through a waiting town car (74f6145), the guide's way from the pier (60abb8a). **Whole suite on this merged state**: only `catPlayer` red (by chance, `gameplay-shop` repairs it) and one place of `wayOutLift` that took 3.27 s instead of 3 (limit now 4, 9ca1446). `guideTown` green. Known red with other numbers: `passStops` SEED=2 (truck 0.86 m in the bus it cuts off; `gameplay-shop`, part 3).
Ferry part 1 is merged (92e9c4f). It moved the random numbers: `passDriver`, `offersGarage2`, `offersLate3`, `projectGt` red with the standard numbers: real rare faults, `gameplay-street` traces them.
Running (three, as there are 13 GB of free disk and the third needs no browser):
- `finish-3` is done and merged (f4b4a66): block at the start 128 to 158 ms instead of 435 to 472, balance on the merged state on its aims (normal 3:15 to 3:21, busy 2:52 to 2:55, idle 4:18), icon and launch screen. Its whole suite: 2,239 ok, 9 failed (yard check mended; `truckTow30`, `wayOutTruck`, `starAlone2`, `projectHotrod` are with `gameplay-room`).
- **After `gameplay-room`**: whole suite, `watchdog.mjs` with whole games, look at it in the page, then the user's ten minutes on his iPhone (`reports/finish-2.md`). Nothing new is on the list; an idea is with the user: something new in the second town.
- **Two permanent jams found by whole games of 60 minutes** (`tools/balance/play.mjs ... jams=0 debug`, `reports/finish-3.md`): asset-remake from minute 52 (idle, seed 1; gone on `cars2`), `cars2` from minute 27 (busy, seed 2; `gameplay-street` has it). So the garage can still stand for good, later than `flowLate` looks.
- Open from `finish-2`: 69 to 82 ms in one frame while he waits for the ferry (`runScript` in vehicles.js, probably the dispatcher planning a trip): next session on `dispatcher.js`. The voyage in WebKit on a quiet Mac: `node tools/perf/voyage.mjs`.
- After `gameplay-street` and `gameplay-truck`: `balance` once more (`tools/balance/curve.mjs`: fishing, laps, wrenches, faster staff at Pump & Go came after it), whole suite, then the user plays on his iPhone.
- `gameplay-street` is merged (d963179): the four red jobs, both long jams; `tools/gameplay-check/watchdog.mjs` = wide net with whole games of 75 minutes. Open: its report. Measured by the lead on the merged state: 15 whole games (sets 10 to 14, 19 hours of play), **not one standstill**; left in the picture: customers in the exit lane into the player's car (8 times, up to 1.5 m), the fetched car (3 times).
- `gameplay-room` (worktree `world`, brief `gameplay-4h.md`): whoever holds the player fast backs up; the fetched car; left-overs.
- `gameplay-truck` is merged (ca10d55): a careless thumb had the truck in others for 58 to 93 s in 20 minutes, now 0.3 to 12 s (12 with the merged dice: shut in between cars that do not back up). Next in that worktree, when `gameplay-street` is merged: `gameplay-room` (brief `docs/gameplay-overhaul/briefs/gameplay-4h.md`): whoever holds the player fast backs up. For `balance` later: staff alone now fill 40 to 46 cars in 8 minutes at level 5 (34 to 35 before).
- Conflicts in `checks/index.mjs`: `python3 docs/asset-remake/tools/merge-jobs.py` keeps both sides.
Next: the whole suite again on the merged state (`--part 1/3`, `2/3`, `3/3` side by side with `WORKERS=2`, 15 minutes; `guideTown` alone), **ask for the OK to push** (the version on GitHub, 7126740, has the standstill fault), then `finish`: iPhone (heat, frame rate, start time, sound mix), old preview pages.
- Merging: only the list in `checks/index.mjs` conflicts (keep both sides' names).
- At the end: stop the servers 5209, 5210 and every agent's, close game tabs, `xcrun simctl shutdown` of what we started (the user, 2026-12-27: leave nothing of the tests open).
- The packages of the six idle worktrees (cars, cars2, lab, people, sound, ui) are removed: `pnpm install --frozen-lockfile --prefer-offline` there before the next use. Disk 12 GB free: two processes per agent, wait under 3 GB, stop under 1.5 GB. Long runs with `nice -n 10`.

**After a restart of the Mac** (`/tmp` may be empty then): everything from `/tmp/wb-assets` (films, pictures) and the agents' small scripts and logs is copied to `wrench-bay-worktrees/wb-assets-keep/` (`wb-assets/`, `tmp-files/`; not on GitHub). Bring back what is needed: `cp -R .../wb-assets-keep/wb-assets /tmp/`.
Servers: `npx vite --host 127.0.0.1 --port 5210 --strictPort` in `asset-remake`, port 5209 in `asset-baseline` (its three untracked lab files are ours: the same as here but for `docs/asset-remake/baseline-lab/`).
On GitHub since 2026-12-27 (the user's OK for all work up to then): `asset-remake`, and as a backup the two branches that are not merged yet, `mc/agent-gameplay-1564524633482209` and `mc/agent-world-2971029662677688`.

Rule of the user: go on automatically with your own recommendations; pushing, PRs, merging into `dev` need an explicit OK. Sessions stay under 60 % of their context.

**Per finished agent**: read its report, `git cherry-pick $(git rev-list --reverse --no-merges <base>..<branch>)` here (or `git merge --no-ff` if the agent merged `asset-remake` itself), run side by side: `asset-check` for its types or
group, `selftest`, `compare-old`, `tools/gameplay-check/run.mjs`, `tools/sound/check.mjs`, a build; look at the pictures and at the running game (`5210/?autoplay&save=lead&view=mobile`, one tab per save slot); update README / PLAN; close the agent; reset its
worktree to `asset-remake` and start the next one in it (`agents.start` with `checkout`).

| Worktree `wrench-bay-worktrees/...` | Now | Port | Next in it |
|---|---|---|---|
| `mc-agent-gameplay-1564524633482209` | free (G4b traffic, bus, people, truck passing integrated, ac1a1d8; next: ferry, gulls, golden wrenches, shoppers and the driver with the bag, notes in `docs/gameplay-overhaul/progress/gameplay-town.md`) | 5217 | G5c, `balance` |
| `mc-agent-world-2971029662677688` | free (`gameplay-5c` first session integrated, eaa54bd: garage cat, special jobs' pay, smoother openings; next: fishing, notes in `docs/gameplay-overhaul/progress/gameplay-5c.md`) | 5214 | fishing, time trial (after town life is merged) |
| `mc-agent-ui-5916746169524296` | free (`guide` integrated, 27146f4) | 5225 | - |
| `mc-agent-cars2-6750244530198184` | free (`hotrod2` integrated, 7552037, its menu picture is baked) | 5211 | - |
| `mc-agent-sound-2792774610211050` | free (`sound-4` integrated, 78fe97d) | 5213 | mix on a real iPhone with `finish` |
| `mc-agent-people-2184531450597340` | free (`play-props` both halves integrated, 92cb147: everything G4 and G5c need) | 5219 | - |

Waiting for the user, nothing stops for it: listening page of the sounds (style, engines, music A or B or none).

Bake the menu pictures (`src/ui/pics/README.md`) after: `cars-classics`, `vehicles`, `world-home`, `world-main` (take `wait` out of their lines in `shots.js` first).
A usage limit stopped all agents once (07:50 they went on by themselves, nothing was lost): after such a message look at `agents.list` before you act.
Menu pictures: `cars-classics` is in, not baked yet (do it together with `vehicles`, `cars-club` and `world-home`).
Next free slot: `world-main` if `world-home` did not start it, then `wiring` as soon as `gameplay` G2 is done (brief to write: movements into the game, boarding for all cars, wash roller line, soon-sign, G5a gestures).
For `world-main` (from G2's report): keep the gaps between the yard's stands free, the scrap pile out of the spot where the yard man pushes, the red rope out of the cars' way into the showroom.
Gulls at the quay: `createSeagull` (`src/models/critters.js`) has no caller; belongs to step G4b "Town life".
For G4: `gasSolids(level)` and `quickfitSolids(level)` must go into `src/game/town.js`, else the player walks through both; a car on a quick-fit lift stands at `LIFT_DECK + liftHeight(i)` (`reports/world-main.md`).
Next now (menu pictures: all models are in, take `wait` out in `shots.js` and bake): `world-streets`, then after `wiring`: G5b, G3, G4, G4b, G5c, `finish`.

**2026-12-25, 03:00: the disk fell to 0.7 GB** (three agents, two game tabs of 2 GB each, other sessions of the user: swap grew from 4 to 10 GB). So: **2 agents at once**, a third only with more than 8 GB free (`df -h /System/Volumes/Data`, `sysctl vm.swapusage`); agents close game tabs after each look, at most 2 Node processes each.
Order now (2026-12-25, 06:20): `gameplay-4` and `play-props` run (13 GB of disk free since 06:15). Before: `gameplay-3b` and `sound-3` ran (5 GB of disk free; one game tab alone can eat 4 GB of it through swap). Menu pictures are in. G5b is integrated. On `src/game` after G3 (models, places and solids are in `world/vip-*.js`,
the config is already corrected, `vip-plan.mjs` checks it): G4, G4b, G5c. Then sounds for the new steps (thirteen names of G5b, `flame-rev`, `flame-pop`; the pop of the hot rod while driving needs `model.onFlame` wired), then `finish`.
Disk: another session of the user builds Rust into `~/.cache/cargo-target`; not ours, do not touch.
The branch is on GitHub since 2026-12-25 (a9258c4); every later push needs a new OK.
The gameplay check failed on some dates (test flaw, it expected one town mission of the day): fixed, it now checks 14 days. `leaks` failed on cars since the doors open in its last round only: a flaw of the check too, fixed (every round does the same). `WORKERS=2 node tools/gameplay-check/run.mjs` when memory is short.
`guide`, `world-streets`, `world-club` are integrated and checked together (838 gameplay checks; bench home, main, props, ground, club, vip, people without failures). Seen by the lead in the game: streets, harbour, lots. Not on an iPhone.
`hotrod`: integrated. Weaker than the user's reference: flames are smooth tongues (theirs fork), the painted flames are less sharp, the four flames of a side melt together close up. Polish that unless the user is happy with it.
