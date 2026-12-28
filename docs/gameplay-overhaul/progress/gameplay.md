# Progress: gameplay, step G1

Done and committed (2026-12-24), see `../reports/gameplay-1.md`:
1. `soon: true` for six places, sign, map, goals, ferry, academy, Fame panel. Old saves keep what they own.
2. Deep shelves, Crew training, lounge tips, floor managers with a safe.
3. Missions in `src/core/missions.js`.
4. Ferry ticket: "Set sail" pad, so "Not yet" no longer costs $2M.
5. `tools/gameplay-check` (README there), TOWN.md 2, 4.3, 4.7, 4.13 to 4.16, 6a.9.

Next: nothing open in G1. To open a place (G2 to G4): register its system or facility, delete its `soon` flag, add its effect to `tools/gameplay-check/checks/effects.mjs`.

Traps:
- `node tools/gameplay-check/run.mjs` runs the game without a browser, about 140x real time. `bootGame('late')` in `lib/world.mjs` gives a world to measure in.
- A player standing on the apron west of the hall blocks the tow driver's truck. It looks as if the dispatcher does nothing.
- `__game.unlockAll()` does not open the town, buying on the upgrade board or a reload does (it was like that before).
- "Script error. @ :0:0" in the Search console comes from the browser's own JS tool, not from the game: a load without JS calls shows none.
