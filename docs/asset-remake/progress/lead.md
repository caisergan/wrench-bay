# Lead: how to go on (kept current; last change 2026-12-26)

**PAUSED by the user on 2026-12-26, 18:33 ("ajanları durdur şimdilik, daha sonra devam edicez").** Start nothing until the user says so. Both agents were stopped in the middle of their last check; nothing is merged, nothing is lost, everything is committed on their branches. Both stay open (state `stopped`).
- `gameplay-town4` (port 5217, 43 % of its context, brief `gameplay-4b-2.md`): the standstill fix is built (4 commits, be2345d) but **not finished**: `flowLate1` and `flowLate3` still stand for 75 s. First thing when it goes on: "STOPPED" in `docs/gameplay-overhaul/progress/gameplay-town.md` on its branch. Then the merge point, then shoppers, gulls, ferry, golden wrenches (not begun).
- `gameplay-fish` (port 5214, 49 % of its context, brief `gameplay-5c-2.md`): cat and fishing are built and filmed (`/tmp/wb-assets/g5c-fish.mp4`), 896 ok / 2 failed; open points under "STOPPED" in its `gameplay-5c.md`. It may finish its report; the time trial needs a fresh session.
- Order of merging: the standstill fix first, then fishing, then `passDriver`, `streets1`, `streetsParks` with several sets of random numbers on both together.
Then: time trial (5214), `finish`: iPhone (heat, frame rate, start time, sound mix), old preview pages. At most two at once. The version on GitHub (a9258c4) has the standstill fault: ask for the OK to push when the fix is merged.
Disk: 4.1 GB free on 2026-12-26: look at it before anything starts again. Long runs with `nice -n 10`.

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
