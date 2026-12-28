# The rest of the world (roles `world2`, `world-home`, `world-main`)

Port 5214. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), `../reports/world.md`, `src/models/world/README.md`, then `src/models/world/gallery.js` and the finished pieces (`garage-hall.js`, `garage-lot.js`,
`stations.js`, `lift.js`). Of the old model files read only the functions you replace. How the game uses a piece: grep its name in `src/game`.

**The style of the garage pilot is approved (2026-12-24).** Match it: soft rounded toy shapes, baked light, calm floors, few draw calls, rich where the eye rests and quiet where cars, people and cash must read.
Look at `../img/world-garage-before-after.jpg` first, and compare yours with it all the time from the game camera at 430x932.

| Role | Replace | Its own points |
|---|---|---|
| `world2` | rest of `props.js`: stations and parts for battery, engine, paint; unlock pad, upgrade pad, zone ring, floor mats (`mats.js`), scrap bin, coffee cart, billboard, valet stand, toolbox; `props-town.js` (for-sale sign with a new `setState('soon')` as in `src/game/soon-sign.js`, construction site, boom gate, chain barrier, parking bay, drop ring, tip tray, coin stack, safe, crew table, bus stop, golden wrench); `props-rescue.js`; `fx.js` (puffs, sparks, confetti, mist, foam, dust, oil puddles: soft shapes instead of black cubes) | The garage view already uses 1.49x of its 1.5x triangles: **what you add there you must save there**. The mats and pads keep their meaning, size and icons (`docs/pickup-redesign/`, `docs/pad-redesign/`) |
| `world-home` | `buildings-home.js` without the VIP parts: turntable, tow shed, wash arches and kiosk, lounge annex, paint tank, spray booth, feed rack, paint hall | Machines that move: brushes, booth doors, curtains, lamps, timer. People stand, sit and walk in them: seats and spots stay to the centimetre. Seen into from above: the insides are the picture |
| `world-main` | `buildings-main.js`: junkyard, depot, diner, academy, showroom, gas station, quick-fit, ferry terminal, each with its levels; the filler houses of `env-town.js` | Each recognisable from above by one big idea (the diner a chrome loaf with a coffee cup, the junkyard a crane over stacked cars ...). Six of them open later with gameplay (`TOWN.md` 4.11, 4.12; `docs/gameplay-overhaul/PLAN.md`): counters, tills, workplaces and doors must be where those chapters need them. Hand off after four |

**You own**: `src/models/world/*`, the old files of your row (they become thin fronts that keep every export), your entries in `src/models/lab/registry.js`, the world lines of CONTRACTS.md. Everything else is read-only.

## Rules
- Names, arguments, returned methods, `userData`, anchors, footprints and solids stay exactly as today: `node src/models/world/tools/compare-old.mjs` must say "all identical" (add your pieces to it first).
- Per building: at most 1.5x the old triangles, no more draw calls and no more shadow triangles than the old one; per small prop at most 3 draw calls. No new package, no image file.
- Signs keep their names. No real brands. Nothing flush, nothing flickers, nothing hides the player, a customer or a cash pile from the game camera.
- Things that go in and out of the game often (parts, coins, fx) are shared and pooled: `leaks` must stay clean.
- One piece at a time: build, look, check, commit. Pieces you finished stay finished; do not rework the garage.

## Check
`node tools/asset-check/run.mjs props`, `compare-old.mjs` and a build side by side. In the game (`?autoplay&save=<role>`, dev tool for places and levels): each piece used once for real (a car through the wash, a paint job, a rescue, buying a place,
a level-up on the building site). One picture per building, old | new, `../img/<role>-<piece>.jpg`, 200 KB at most, and one sheet of all small props. Cost of the garage view and of two town views against the old game on port 5209.
