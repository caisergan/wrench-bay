# Lead: how to go on (kept current; last change 2026-12-25)

Rule of the user: go on automatically with your own recommendations; pushing, PRs, merging into `dev` need an explicit OK. Sessions stay under 60 % of their context.

**Per finished agent**: read its report, `git cherry-pick $(git rev-list --reverse --no-merges <base>..<branch>)` here (or `git merge --no-ff` if the agent merged `asset-remake` itself), run side by side: `asset-check` for its types or
group, `selftest`, `compare-old`, `tools/gameplay-check/run.mjs`, `tools/sound/check.mjs`, a build; look at the pictures and at the running game (`5210/?autoplay&save=lead&view=mobile`, one tab per save slot); update README / PLAN; close the agent; reset its
worktree to `asset-remake` and start the next one in it (`agents.start` with `checkout`).

| Worktree `wrench-bay-worktrees/...` | Now | Port | Next in it |
|---|---|---|---|
| `mc-agent-gameplay-1564524633482209` | free (first half of G5b integrated) | 5217 | **G5b second session** (end of `briefs/gameplay-5b.md`), after `guide` is integrated; then G3, G4, G4b, G5c |
| `mc-agent-world-2971029662677688` | `world-streets` stopped by the lead for memory, only baseline + plan done (e37aa22) | 5214 | start again: brief `world-streets.md` + its progress file |
| `mc-agent-ui-5916746169524296` | **`guide`** running (user, 2026-12-25; brief `guide.md`) | 5225 | `world-club` (brief `world-club.md`) |
| `mc-agent-cars2-6750244530198184` | free (`cars-rest` integrated) | 5211 | menu pictures (job 3 of `cars-rest.md`), after the club |
| `mc-agent-sound-2792774610211050` | free | 5213 | - |
| `mc-agent-people-2184531450597340` | free | 5219 | - |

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
Order now: **`guide`** and **`hotrod`** run; after `guide`: G5b second session; then -> (`hotrod`: (user, 2026-12-25: the Flame Rod as fiery as in their pixel-art showcase, but in the game's style; brief `hotrod.md`, worktree cars2, port 5211) `world-streets` -> `world-club` -> bake all menu pictures once (job 3 of `cars-rest.md`) . On `src/game`: after `gameplay-5b` and `guide`: G3 (needs `world-club`), G4, G4b, G5c. Then sounds for the new steps, then `finish`.
The branch exists only on this Mac: whether to push it to GitHub as a backup is the user's decision (asked 2026-12-25).
The gameplay check failed on some dates (test flaw, it expected one town mission of the day): fixed, it now checks 14 days. `leaks` failed on cars since the doors open in its last round only: a flaw of the check too, fixed (every round does the same). `WORKERS=2 node tools/gameplay-check/run.mjs` when memory is short.
`guide`: the user found the gold drop pin not refined enough (03:17). Of four calmer ones (sheet `img/guide-pins.jpg` on its branch) the lead chose **A, the navy drop**, trail in teal; the user has the sheet and may choose another (B, C, D stay switchable on the lab board until the agent's last commit). The agent goes on with the behaviour.
