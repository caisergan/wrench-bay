# Lead: how to go on (kept current; last change 2026-12-25)

Rule of the user: go on automatically with your own recommendations; pushing, PRs, merging into `dev` need an explicit OK. Sessions stay under 60 % of their context.

**Per finished agent**: read its report, `git cherry-pick $(git rev-list --reverse --no-merges <base>..<branch>)` here (or `git merge --no-ff` if the agent merged `asset-remake` itself), run side by side: `asset-check` for its types or
group, `selftest`, `compare-old`, `tools/gameplay-check/run.mjs`, `tools/sound/check.mjs`, a build; look at the pictures and at the running game (`5210/?autoplay&save=lead&view=mobile`, one tab per save slot); update README / PLAN; close the agent; reset its
worktree to `asset-remake` and start the next one in it (`agents.start` with `checkout`).

| Worktree `wrench-bay-worktrees/...` | Now | Port | Next in it |
|---|---|---|---|
| `mc-agent-gameplay-1564524633482209` | **`gameplay-5b2`** running (second session of G5b, end of `briefs/gameplay-5b.md`) | 5217 | G3 (club), G4, G4b, G5c |
| `mc-agent-world-2971029662677688` | free (`world-streets` integrated, bf2b82c) | 5214 | - |
| `mc-agent-ui-5916746169524296` | free (`guide` integrated, 27146f4) | 5225 | - |
| `mc-agent-cars2-6750244530198184` | free (`hotrod` integrated, 6ef3e67) | 5211 | menu pictures (job 3 of `cars-rest.md`) after the club, with the polish of the Flame Rod below |
| `mc-agent-sound-2792774610211050` | free | 5213 | - |
| `mc-agent-people-2184531450597340` | free (`world-club` integrated, a3aae0b) | 5219 | - |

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
Order now (2026-12-25, 04:45): `gameplay-5b2` runs alone, 2.9 GB of disk free. As soon as there are more than 4 GB: **menu pictures** (job 3 of `cars-rest.md`, all buildings and the club are in, worktree cars2) beside it. On `src/game` after it: **G3** (Platinum Club gameplay, TOWN.md 4.9; models, places and solids are in `world/vip-*.js`,
the config is already corrected, `vip-plan.mjs` checks it), G4, G4b, G5c. Then sounds for the new steps (nine names of G5b, `flame-rev`, `flame-pop`; the pop of the hot rod while driving needs `model.onFlame` wired), then `finish`.
Disk: another session of the user builds Rust into `~/.cache/cargo-target`; not ours, do not touch.
The branch exists only on this Mac: whether to push it to GitHub as a backup is the user's decision (asked 2026-12-25).
The gameplay check failed on some dates (test flaw, it expected one town mission of the day): fixed, it now checks 14 days. `leaks` failed on cars since the doors open in its last round only: a flaw of the check too, fixed (every round does the same). `WORKERS=2 node tools/gameplay-check/run.mjs` when memory is short.
`guide`, `world-streets`, `world-club` are integrated and checked together (838 gameplay checks; bench home, main, props, ground, club, vip, people without failures). Seen by the lead in the game: streets, harbour, lots. Not on an iPhone.
`hotrod`: integrated. Weaker than the user's reference: flames are smooth tongues (theirs fork), the painted flames are less sharp, the four flames of a side melt together close up. Polish that unless the user is happy with it.
