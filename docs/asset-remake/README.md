# Asset remake: status

Design: `DESIGN.md`. Briefs: `briefs/`. Progress and reports: `progress/`, `reports/`. Integration branch: `asset-remake`.
Servers: old game 5209 (worktree `asset-baseline`), integration 5210, agents 5211+.

| Role / task | Model, effort | Status |
|---|---|---|
| `lab`: test bench and checks | Opus 5.6, high | **done**, integrated (88a9267). Report `reports/lab.md` |
| `cars` 1: kit, sedan, sports, gold VIP | Opus 5.6, xhigh | **done**, integrated (53c04e1). Report `reports/cars.md`. **User approved the style 2026-12-24** |
| `people` 1: skeleton, body kit, all looks, today's poses | Opus 5.6, xhigh | **done**, integrated (64f21f0). 187 looks, 0 failures. Report `reports/people.md`. **User approved the style 2026-12-24** |
| `world` 1: kit, garage hall, lot, lift, two stations | Opus 5.6, xhigh | **done**, integrated (03bd571, plus the call of `fitTo` in `lifts.js`). Report `reports/world.md`, picture `img/world-garage-before-after.jpg`. **Waiting for the user's approval of the style** |
| `ui` 1: visual system, HUD, one panel, title | Opus 5.6, xhigh | system, HUD, Missions **integrated** (b2a9b10); second session running: title screen, job bubble (`progress/ui.md`, port 5225). **User approved the style** |
| **Checkpoints**: the user looks at each pilot | | |
| `cars2`: wash, paint and restore states on the three new cars | Opus 5.6, xhigh | **done**, integrated (7c3e2b9). Report `reports/cars2.md`, pictures `img/cars2-states-*.jpg` |
| `cars3`: compact, pickup, van (makes the kit ready for the rest), four service cars | Opus 5.6, high | running (2026-12-24), brief `cars-types.md`, port 5216 |
| `cars-town`: hatch, suv, muscle, camper, roadster, rally | Opus 5.6, high | brief `cars-types.md`; after `cars3` |
| `cars-club`: supercar, limo, classic, gsuv | Opus 5.6, high | brief `cars-types.md`; after `cars3` |
| `cars-classics`: 6 classics with restore stages | Opus 5.6, high | brief `cars-types.md`; after `cars3` |
| `vehicles`: tow truck, traffic, ferry | Opus 5.6, high | brief `vehicles.md`; after `cars3` |
| `people2`: the full set of movements | Opus 5.6, xhigh | brief `people-2.md`; **first free slot** |
| `world` 2: the other stations, parts, pads, mats, patio, garage extras, fx | Opus 5.6, high | |
| `world-home`: tow shed, wash, lounge, Spray Bay | Opus 5.6, xhigh | |
| `world-main`: the 8 Main Street and corner buildings, fillers | Opus 5.6, high | |
| `world-streets`: streets, terrain, harbour, plants, street life | Opus 5.6, high | waits for the map decision |
| `ui` 2: all panels, boards, labels, icons | Opus 5.6, high | |
| `gameplay`: overhaul of the weak points found in the user's review session | Opus 5.6, xhigh | own plan: `docs/gameplay-overhaul/PLAN.md`; G1 **integrated**, G5a running (2026-12-24) |
| `sound`: all sounds designed again (user, 2026-12-24) | Opus 5.6, xhigh | own plan: `docs/sound-overhaul/DESIGN.md`; step S1 running (2026-12-24), port 5213 |
| `wiring`: gameplay uses the new motion | Opus 5.6, xhigh | |
| `finish`: iPhone performance, old code out, contracts | Opus 5.6, high | |

At most 3 agents at once that use the browser and 3D (the machine is shared and the disk is nearly full); `sound` runs beside them, it hardly needs either.

**Context rule (user, 2026-12-24)**: no session, the lead's included, goes over 60-65 % of its context window. Agents hand off at
55 % (`STATUS: HANDOFF`, see `briefs/common.md`); the lead then starts a fresh agent in the same worktree. Every new task gets a
fresh session. `python3 docs/asset-remake/tools/context.py` shows all sessions.

## Where everything lives (user, 2026-12-24: keep the old game reachable, do all of this in another worktree)
- **The old game** is safe: branch `dev` (untouched), tag `before-asset-remake` (407b559), worktree `wrench-bay-worktrees/asset-baseline`, playable on port 5209.
- **Everything new**, done and to come, is only on branch `asset-remake` in the worktree `wrench-bay-worktrees/asset-remake`, port 5210. Nothing goes into `dev` without the user's OK.

## Notes for `wiring` and `finish`
- Build one car of each new type (and one with a town state, for its shader) behind the title screen: the first build of a type takes 70 to 270 ms, the first town state 45 ms (`reports/cars.md`, `cars2.md`).
- 40 people cost about 0.6 ms more CPU per frame than before on the Mac (`reports/people.md`): measure on the iPhone.

- The garage view is at 1.49x of the 1.5x triangle budget: `world` 2 must not add triangles there (engine, paint and battery stations, props).

## Open questions for the user
- Pilot style: cars and people **approved by the user on 2026-12-24**; UI approved the same day ("onun dışında iyi", after the ticks in the plan strip were centred); world: garage pilot shown on 2026-12-24, asked.
- Map layout: keep today's (default) or first decide on the `map-redesign` proposals A (bay) / B (compact)? Only
  `world-streets` waits for this.
- The VIP club models (`createVipHall` and friends in `buildings-home.js`) are still empty stubs with no gameplay. Not in this
  remake unless the user asks.
