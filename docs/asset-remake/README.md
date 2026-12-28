# Asset remake: status

Design: `DESIGN.md`. Briefs: `briefs/`. Progress and reports: `progress/`, `reports/`. Integration branch: `asset-remake`.
Servers: old game 5209 (worktree `asset-baseline`), integration 5210, agents 5211+.

| Role / task | Model, effort | Status |
|---|---|---|
| `lab`: test bench and checks | Opus 5.6, high | **done**, integrated (88a9267). Report `reports/lab.md` |
| `cars` 1: kit, sedan, sports, gold VIP | Opus 5.6, xhigh | **done**, integrated (53c04e1). Report `reports/cars.md`. **User approved the style 2026-12-24** |
| `people` 1: skeleton, body kit, all looks, today's poses | Opus 5.6, xhigh | **done**, integrated (64f21f0). 187 looks, 0 failures. Report `reports/people.md`. **User approved the style 2026-12-24** |
| `world` 1: kit, garage hall, lot, lift, two stations | Opus 5.6, xhigh | **done**, integrated (03bd571, plus the call of `fitTo` in `lifts.js`). Report `reports/world.md`, picture `img/world-garage-before-after.jpg`. Style accepted 2026-12-24 (the user: go on automatically with your recommendations) |
| `ui` 1: visual system, HUD, Missions, title screen, logo, job bubble | Opus 5.6, xhigh | **done**, integrated (89373ca). Report `reports/ui.md`, pictures `img/ui-*.jpg` |
| **Checkpoints**: the user looks at each pilot | | |
| `cars2`: wash, paint and restore states on the three new cars | Opus 5.6, xhigh | **done**, integrated (7c3e2b9). Report `reports/cars2.md`, pictures `img/cars2-states-*.jpg` |
| `cars3`: compact, pickup, van, four service cars | Opus 5.6, high | **done**, integrated (58ce120). Report `reports/cars3.md` (**how to make a new type**), pictures `img/cars3-*.jpg` |
| `cars-town`: hatch, suv, muscle, camper, roadster, rally | Opus 5.6, high | **done**, integrated (584230c). Report `reports/cars-town.md` (**open cars**), pictures `img/town-*.jpg` |
| `cars-club`: supercar, limo, classic, gsuv | Opus 5.6, high | **done**, integrated. Report `reports/cars-club.md`, pictures `img/club-*.jpg`. **All 22 car types are new now**; `legacy.js` is gone |
| `cars-classics`: 6 classics with restore stages and tarps | Opus 5.6, xhigh | **done**, integrated (7577866). Report `reports/cars-classics.md`, pictures `img/classics-*.jpg` |
| `vehicles`: tow truck, traffic, ferry | Opus 5.6, high | **done**, integrated (91d438d). Report `reports/vehicles.md`, pictures `img/vehicles-*.jpg` |
| `people2`: the full set of movements | Opus 5.6, xhigh | **done**, integrated (587d3cb). Report `reports/people2.md` (**all movements with timings, for `wiring`**) |
| `world2`: the other stations, parts, pads, mats, garage extras, town props, fx | Opus 5.6, xhigh | **done**, integrated (44bd6ca). Report `reports/world2.md`, pictures `img/world2-*.jpg` |
| `world-home`: tow shed, wash, lounge, Spray Bay, turntable, depot, academy | Opus 5.6, xhigh | **done**, integrated. Report `reports/world-home.md`, pictures `img/world-home-*.jpg` |
| `world-main`: junkyard, showroom, diner, gas station, quick-fit, ferry terminal, filler houses | Opus 5.6, xhigh | **done**, integrated. Report `reports/world-main.md`, pictures `img/world-main-*.jpg` |
| `guide`: pin, zone and trail instead of the yellow arrow (user, 2026-12-25) | Opus 5.6, xhigh | **done**, integrated (27146f4). Report `reports/guide.md`, pictures `img/guide-*.jpg` |
| `hotrod`: the Flame Rod with an open engine and real fire (user, 2026-12-25), reference `img/hotrod-reference.jpg` | Opus 5.6, xhigh | **done**, integrated (6ef3e67). Report `reports/hotrod.md`, pictures `img/hotrod-old-new.jpg`, `img/hotrod-stages.jpg` |
| `world-streets`: streets, terrain, harbour, plants, street life, back row | Opus 5.6, xhigh | **done**, integrated (bf2b82c). Report `reports/world-streets.md`, pictures `img/streets-*.jpg` |
| `cars-rest`: door part open at the lift, two-wheelers in the bench | Opus 5.6, high | **done**, integrated (dfc3da0). Report `reports/cars-rest.md`, picture `img/rest-door.jpg`. The menu pictures (its job 3) wait for the club |
| `world-club`: models of the Platinum Club | Opus 5.6, xhigh | **done**, integrated (a3aae0b). Report `reports/world-club.md`, pictures `img/club-hall-*.jpg` |
| `ui` 2: all panels, boards, labels, icons, menu pictures | Opus 5.6, xhigh | **done**, integrated (b5632b5). Report `reports/ui2.md`, pictures `img/ui2-*.jpg`. After new models: bake the menu pictures again (`src/ui/pics/README.md`) |
| `gameplay`: overhaul of the weak points found in the user's review session | Opus 5.6, xhigh | own plan: `docs/gameplay-overhaul/PLAN.md`; G1, G5a **integrated**, G2 running (2026-12-24) |
| `sound`: all sounds designed again (user, 2026-12-24) | Opus 5.6, xhigh | own plan: `docs/sound-overhaul/DESIGN.md`; S1 **integrated** (af8a183), S2, S3 and S4 (all that was missing) **integrated**; the user has not listened yet |
| `wiring`: gameplay uses the new motion | Opus 5.6, xhigh | **done**, integrated (fb9451b). Report `reports/wiring.md`. Small rest: customers get in on the kerb side; rescued car without a driver (in G5b) |
| `play-props`: small things for G4 and G5c (dishes, hose, pit stop, cat, fishing, time trial) | Opus 5.6, xhigh | first half (diner, pumps, pit stop) **done**, integrated (be4dddd), pictures `img/play-*.jpg`; second half (cat, fishing, time trial) **done**, integrated (92cb147). Brief `briefs/play-props.md`, report `reports/play-props.md` |
| `perf`: every view cheaper than in the old game, loading, old code out | Opus 5.6, xhigh | **done**, integrated (d80a42b). All 14 measured views draw 1.2 to 5 times fewer calls than the old game. Report `reports/perf.md`. Open: a real iPhone |
| `finish`: speed, iPhone simulator, old code out, contracts | Opus 5.6, high | parts 1 to 3 **done**. Reports `reports/finish-1.md`, `reports/finish-2.md`. Open: the ten minutes on a real iPhone (list in `finish-2.md`), icon and splash screen |

At most 2 agents at once since 2026-12-25 (memory is tight and the disk is nearly full; see `progress/lead.md`).

**Context rule (user, 2026-12-24)**: no session, the lead's included, goes over 60-65 % of its context window. Agents hand off at
55 % (`STATUS: HANDOFF`, see `briefs/common.md`); the lead then starts a fresh agent in the same worktree. Every new task gets a
fresh session. `python3 docs/asset-remake/tools/context.py` shows all sessions.

## Where everything lives (user, 2026-12-24: keep the old game reachable, do all of this in another worktree)
- **The old game** is safe: branch `dev` (untouched), tag `before-asset-remake` (407b559), worktree `wrench-bay-worktrees/asset-baseline`, playable on port 5209.
- **Everything new**, done and to come, is only on branch `asset-remake` in the worktree `wrench-bay-worktrees/asset-remake`, port 5210. Nothing goes into `dev` without the user's OK.

## Notes for `wiring` and `finish`
- Build one car of each new type (and one with a town state, for its shader) behind the title screen: the first build of a type takes 70 to 270 ms, the first town state 45 ms (`reports/cars.md`, `cars2.md`).
- 40 people cost about 0.6 ms more CPU per frame than before on the Mac (`reports/people.md`): measure on the iPhone.

- The garage view is at 1.49x to 1.53x of the old triangles (limit 1.5x), with fewer draw calls and shadow triangles than the old game: `finish` measures on the iPhone and trims if needed.
- `wiring`: `docs/asset-remake/tools/people-test/moves.mjs` has 16 failures since compact, pickup and van are in (hand not on the handle, body in the door of the compact): fix `boarding.js` for all 22 car types and the truck before `enterCar` is used in the game.
- `world/fillers.js` still brings two meshes per block; moved into the town's shared layers (`town-kit.js`) it would save up to eight calls.

## Decisions
- **2026-12-24, the user: "from now on go on automatically with your recommendations".** The lead decides checkpoints and open questions, starts the next step at once and reports with pictures. Pushing, PRs and merging into `dev` still need an
  explicit OK.
- Styles: cars, people, UI approved by the user; world accepted under the rule above.
- The map layout stays as it is today (the `map-redesign` proposals A and B are not taken up).
- Offline income of a garage without a manager stays in full.
