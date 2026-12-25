# Gameplay overhaul: plan

Source: `FINDINGS.md` (the user's review session). On 2026-12-24 the user asked the lead to give its findings to agents for an overhaul. The lead checked the main
claims in the code: `vip`, `junkyard`, `diner`, `showroom`, `gas` and `quickfit` have no registered system or facility, `proValue('stock')` and `('crew')` are read
nowhere, `hasManager('garage')` changes nothing, lounge tips are not built. The designs for all of it are in `TOWN.md` 4.7, 4.9 and 4.11 to 4.13.

| Step | What | Findings | Status |
|---|---|---|---|
| G1 | Nothing is sold that does not work: places marked "opening soon", dead upgrades made real, missions fixed | 1, 6 | **done**, integrated (8a950b4). Report `reports/gameplay-1.md`, what every purchase does: `reports/gameplay-1-effects.md`. Check: `node tools/gameplay-check/run.mjs` |
| G2 | Rust & Gold Salvage and Bay Classics: buy a wreck, restore it by hand, sell or show it (TOWN.md 4.11) | 1, 2, 3 | the whole way works, **integrated** (4690f28), report `reports/gameplay-2.md`; second session **done**: look, feel, film |
| G3 | Platinum Club (TOWN.md 4.9), with new models | 1, 3 | **running** (2026-12-25), brief `briefs/gameplay-3.md`; the models are in (`world-club`) |
| G4 | The Greasy Spoon, Pump & Go, Quick-Fit and the lunch run (TOWN.md 4.12) | 1, 3 | **user said yes**; after G3. Brief `briefs/gameplay-4.md` (two sessions: common part and diner; then gas station and Quick-Fit) |
| G5 | "Only you": special jobs, skill and pastimes for the player, design in `ONLY-YOU.md`, in parts G5a, G5b, G5c | 2, 4, 5 | **user said yes 2026-12-24** ("keyifli bir şekilde"); **G5a done**, integrated (7b760cf). **G5b done**, integrated (66cfd2f, 2026-12-25): perfect turn, test drive, star customer, nobody drives an empty car. Report `reports/gameplay-5b.md`. Report `reports/gameplay-5a.md`, TOWN.md 4.18 |

Order of the work on `src/game`, one at a time: G1, G5a, G2, `wiring` (asset remake, needs `people2`), G5b, G3, G4, G5c.

Rules: `wiring` (asset remake) and gameplay steps edit the same files, so they never run at the same time. Prices, pace and rules only change after the user agreed.
Common rules for agents: `docs/asset-remake/briefs/common.md` (set-up, context limit, silent tabs, test bench).

Decided 2026-12-24: a garage without its manager keeps earning in full while the player is away (TOWN.md 4.17 said half).

Found by the `vehicles` role: **nothing in the game creates street traffic or the ferry** (`createTrafficVehicle`, `createFerry` have models but no caller; TOWN.md 4.10 and 4.14 describe them). New step **G4b "Town life"** after G4: traffic on the ring with yielding, bus stops, the ferry at its pier. Budget: draw calls of the town views stay under the old game's.
