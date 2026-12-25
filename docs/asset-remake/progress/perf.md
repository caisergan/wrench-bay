# Role perf: where it stands

Tools: `tools/perf/` (views.mjs = the table and pixel comparison, ab.mjs = A against B in one page, profile.mjs, unused.mjs; lib/prelude/probe are shared). A run repeats itself to
the pixel: seeded random, a clock that only moves with pumped frames, timers on that clock, names of three's objects from their own numbers.

## Done (each its own commit with the numbers)
1. Shadow pass leaves out what throws no shadow into the picture (`src/core/shadow-reach.js`), depth materials per kind.
2. Equal things in one draw call (`src/models/crowd.js`): parts, cash, coins, lifts, tanks, wheels (per car in townMat, across cars in carMat).
3. Big meshes are asked by their box (`src/core/cull.js`), moving rows by their pieces (`rowSeen`).
4. People and cars out of sight are not walked through (`src/models/sleep.js`).
5. Shadow map 12 MB instead of 32.
6. Stand boards, glass drawn twice.
7. Old code out: box cars, dead helpers.
Switch: `__game.engine.perf.savings = false` draws the old way (1 to 4) for a comparison.

## Done too
8. Building the world 3 to 4 times faster (car shapes, sea). 9. Perf tab: this view as a line. 10. docs/performance.md, checks, report: `../reports/perf.md`.

## Next
Nothing open. Waiting for the lead's decisions and the phone.

## Decisions for the lead
- Floors painted at 80 px/m instead of 95 to 110: 20 MB less on the card, 15 MB less canvas; picture `img/perf-floor-80.jpg` (one line in `ground.js`).
