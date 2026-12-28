# Lead: how to go on (kept current; last change 2026-12-27)

**State 2026-12-27, afternoon. Everything is merged here and pushed with the user's OK of this day ("commit and push everything"); no agent runs.** Every later push needs a new OK.
Merged last: `gameplay-room` (634112e, brief `gameplay-4h.md`): whoever holds the player fast backs up, the fetched car, the star's car left on the road.
- **The whole suite on this last state is not finished**: it was stopped after 88 of about 200 jobs were green and 2 red: `gullsScare` ("one follows a ship: 29.1 m") and `ferryTurns2` ("along the quay: cars 0 off, 14 on": do cars never come off there, or is it the count?). To be run again: `--part 1/4` to `4/4` side by side with `WORKERS=2` and `--not guideTown`, about 12 minutes; `guideTown` alone.
- The last whole suite that ran to its end: 2,263 ok, 7 failed, on the branch of `gameplay-room` before its last three small changes. Left of these: `offersLate`, `folk2`, `ferryTurns2`, `gullsScare` with the standard numbers only, `perfectPayLate` (38 % instead of 40).
- Before that merge 15 whole games of 75 minutes ran without a standstill (lead), after it 8 (agent). `watchdog.mjs dayBusy dayNormal dayIdle --sets 10-14` repeats it.
- Known in the picture: the player's car up to 1.5 m in another one at the mouth of a paint booth (2 of 8 games); a customer brushes the ice cream van on the way into the paint shop.
Next: the two red jobs, suite, whole games, one look in the page; then the user's ten minutes on his iPhone (steps in `reports/finish-2.md`: frame rate, heat, shadows, sound, vibration: nothing was ever measured on a real phone). Open question to the user: something new in the second town.
- At the end: stop the servers 5209 and 5210, close game tabs, no simulator left open.
- Conflicts in `checks/index.mjs`: `python3 docs/asset-remake/tools/merge-jobs.py` keeps both sides.
- The packages of the idle worktrees cars, lab, people, sound, ui are removed: `pnpm install --frozen-lockfile --prefer-offline` there before the next use. Disk 11 GB free: two processes per agent, wait under 3 GB, stop under 1.5 GB. Long runs with `nice -n 10`.

**After a restart of the Mac** (`/tmp` may be empty then): everything from `/tmp/wb-assets` (films, pictures) and the agents' small scripts and logs is copied to `wrench-bay-worktrees/wb-assets-keep/` (`wb-assets/`, `tmp-files/`; not on GitHub). Bring back what is needed: `cp -R .../wb-assets-keep/wb-assets /tmp/`.
Servers: `npx vite --host 127.0.0.1 --port 5210 --strictPort` in `asset-remake`, port 5209 in `asset-baseline` (its three untracked lab files are ours: the same as here but for `docs/asset-remake/baseline-lab/`).
On GitHub: `asset-remake` with everything. The two backup branches there (`mc/agent-gameplay-1564524633482209`, `mc/agent-world-2971029662677688`) are contained in it.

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
