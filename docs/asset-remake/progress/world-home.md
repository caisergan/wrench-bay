# world-home: progress

Order: 1 car wash, 2 Spray Bay, 3 lounge, 4 tow shed, 5 turntable. Report: `../reports/world-home.md` (at the end).

## Done
1. **Car wash** `src/models/world/wash.js`, `wash-kiosk.js`: checked (props check, compare-old, in the game), picture `../img/world-home-wash.jpg`.

## How I work
- `buildings-home.js` becomes a thin front: every finished piece is a re-export from `world/`.
- Lab set `home` (`/src/models/lab.html?set=home&id=wash-2`), table with the old costs in `src/models/lab/home.js`; `node tools/asset-check/run.mjs home`.
- `node src/models/world/tools/cost.mjs [name]`: triangles, calls, shadow against the old game. `compare-old.mjs` knows the home pieces (all of `userData`).
- `home-kit.js`: `stamp` (static part, built once per look), `part` / `piece` (moving parts), `clearMat` glass, `Jets` + `jetMat` (sprays that fade), `LAMP`.
- Pictures: `tools/shots.mjs` (port 5215) + `snap.js`: `jump(preset, props)` writes a save in the running game and reloads, `HOME` = views of my buildings.
  Long scripts in `javascript_tool` return null: start them in the background and read `window.__o` later.

## Traps
- Shadow casters inside a bent tube: use a thinner tube on the same path, boxes poke out at the bends.
- Things in a plane across the view (curtains, arches) are seen edge-on: give them thickness, put moving parts beside the arch, not in it.
