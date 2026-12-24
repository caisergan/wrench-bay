# Asset remake: status

Design: `DESIGN.md`. Briefs: `briefs/`. Progress and reports: `progress/`, `reports/`. Integration branch: `asset-remake`.
Servers: old game 5209 (worktree `asset-baseline`), integration 5210, agents 5211+.

| Role / task | Model, effort | Status |
|---|---|---|
| `lab`: test bench and checks | Opus 5.6, high | **done**, integrated (88a9267). Report `reports/lab.md` |
| `cars` 1: kit, sedan, sports, gold VIP | Opus 5.6, xhigh | **done**, integrated (53c04e1). Report `reports/cars.md`. Town states still empty on these three. Waiting for the user's OK on the style |
| `people` 1: skeleton, body kit, all looks, today's poses | Opus 5.6, xhigh | **done**, integrated (64f21f0). 187 looks, 0 failures. Report `reports/people.md`. Waiting for the user's OK on the style |
| `world` 1: kit, garage hall, forecourt, lift, two stations | Opus 5.6, xhigh | running (2026-12-24) |
| `ui` 1: visual system, HUD, one panel, title | Opus 5.6, xhigh | running (2026-12-24) |
| **Checkpoints**: the user looks at each pilot | | |
| `cars2`: wash, paint and restore states on the three new cars | Opus 5.6, xhigh | running (2026-12-24) |
| `cars` 3: compact, pickup, van | Opus 5.6, high | after the user's OK |
| `cars-town`: hatch, suv, muscle, camper, roadster, rally | Opus 5.6, high | |
| `cars-club`: supercar, limo, classic, gsuv + 6 classics with restore stages | Opus 5.6, high | |
| `vehicles`: tow truck, traffic, ferry | Opus 5.6, high | |
| `people` 2: full clip set | Opus 5.6, xhigh | |
| `world` 2: the other stations, parts, pads, mats, patio, garage extras, fx | Opus 5.6, high | |
| `world-home`: tow shed, wash, lounge, Spray Bay | Opus 5.6, xhigh | |
| `world-main`: the 8 Main Street and corner buildings, fillers | Opus 5.6, high | |
| `world-streets`: streets, terrain, harbour, plants, street life | Opus 5.6, high | waits for the map decision |
| `ui` 2: all panels, boards, labels, icons | Opus 5.6, high | |
| `wiring`: gameplay uses the new motion | Opus 5.6, xhigh | |
| `finish`: iPhone performance, old code out, contracts | Opus 5.6, high | |

At most 3 agents at once (the machine is shared and the disk is nearly full).

**Context rule (user, 2026-12-24)**: no session, the lead's included, goes over 60-65 % of its context window. Agents hand off at
55 % (`STATUS: HANDOFF`, see `briefs/common.md`); the lead then starts a fresh agent in the same worktree. Every new task gets a
fresh session. `python3 docs/asset-remake/tools/context.py` shows all sessions.

## Open questions for the user
- Pilot style: cars and people, then world, then UI.
- Map layout: keep today's (default) or first decide on the `map-redesign` proposals A (bay) / B (compact)? Only
  `world-streets` waits for this.
- The VIP club models (`createVipHall` and friends in `buildings-home.js`) are still empty stubs with no gameplay. Not in this
  remake unless the user asks.
