# world-main: progress (all pieces done; report in `../reports/world-main.md`)

Done: depot, academy (session 1), salvage yard, showroom, diner, gas station, quick-fit, ferry terminal, filler houses (session 2). `buildings-main.js` is only a front.
Checks: `run.mjs main` 24 assets, 0 failures; `compare-old.mjs` all identical; production build works.

## What worked
- One big idea on the roof, one open room or lit hatch on the street side; levels add things around it.
- Windows, goods, people behind glass: drawn cells of one `SignSheet`. A window costs 2 triangles, with frame and sill 22.
- `snap.js`: `levels(id, 'createX', view)` swaps every level into the running game and takes a picture of each; views in `MAIN`.
- The diner, gas station and quick-fit "open soon": to see them in the game, write them into the save: `jump('town', { diner: 1, ... })`.

## Traps
- `awning`, `shopfront`, `windowSet` draw in a wall frame (z = 0): without `n.at(0, 0, zFront, ...)` they land in the middle of the map. Print the bounding box of a new building once.
- `coping` path: outside is on the right of the travel direction (south side of a wall when you go east).
- Posts under a glass roof: check them against the visitors' way in `VISITS`, not only against the stop.
- Long scripts in the `search` browser return null: start them with `import(...).then(...)`, store the result in `window.__c`, read it in a later step.
- `node` checks do not load `env-town.js` the way the game does: a missing name there only shows in the browser.
