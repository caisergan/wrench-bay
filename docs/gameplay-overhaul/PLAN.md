# Gameplay overhaul: plan

Source: `FINDINGS.md` (the user's review session). On 2026-12-24 the user asked the lead to give its findings to agents for an overhaul. The lead checked the main
claims in the code: `vip`, `junkyard`, `diner`, `showroom`, `gas` and `quickfit` have no registered system or facility, `proValue('stock')` and `('crew')` are read
nowhere, `hasManager('garage')` changes nothing, lounge tips are not built. The designs for all of it are in `TOWN.md` 4.7, 4.9 and 4.11 to 4.13.

| Step | What | Findings | Status |
|---|---|---|---|
| G1 | Nothing is sold that does not work: places marked "opening soon", dead upgrades made real, missions fixed | 1, 6 | running (2026-12-24), brief `briefs/gameplay-1.md` |
| G2 | Rust & Gold Salvage and Bay Classics: buy a wreck, restore it by hand, sell or show it (TOWN.md 4.11) | 1, 2, 3 | after the classics have new models; **user to confirm the order** |
| G3 | Platinum Club (TOWN.md 4.9), with new models | 1, 3 | **user to confirm** |
| G4 | The Greasy Spoon, Pump & Go, Quick-Fit and the lunch run (TOWN.md 4.12) | 1, 3 | **user to confirm** |
| G5 | A reason to keep playing once the garage runs itself: jobs only the player can do, more to choose, a streak that goes on | 2, 4, 5 | **design to be agreed with the user first** |

Rules: `wiring` (asset remake) and gameplay steps edit the same files, so they never run at the same time. Prices, pace and rules only change after the user agreed.
Common rules for agents: `docs/asset-remake/briefs/common.md` (set-up, context limit, silent tabs, test bench).
