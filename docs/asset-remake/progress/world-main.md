# world-main: progress (depot and academy done by the second `world-home` session)

## Done (`run.mjs main`: 2 assets, 0 failures, 0 warnings; `compare-old.mjs`: all identical)
| Piece | File | Triangles old / new | Draw calls | Shadow triangles | Picture |
|---|---|---|---|---|---|
| Parts depot | `src/models/world/depot.js` | 2,980 / 4,403 | 6 / 5 | 2,220 / 578 | `img/world-main-depot.jpg` |
| Academy | `src/models/world/academy.js` | 2,250 / 3,366 | 7 / 6 | 1,584 / 835 | `img/world-main-academy.jpg` |
| Salvage yard | `src/models/world/junkyard.js` | 7,278 / 10,620 | 22 / 9 | 6,832 / 1,586 | `img/world-main-junkyard.jpg` |
| Showroom | `src/models/world/showroom.js` | 6,628 / 6,424 | 30 / 19 | 2,580 / 540 | `img/world-main-showroom.jpg` |
| Diner, level 1 to 5 | `src/models/world/diner.js` | 1,232 / 1,660, 2,080 / 2,222, 2,636 / 3,336, 2,828 / 4,020, 3,776 / 4,637 | 6, 6, 11, 11, 11 / 6, 6, 7, 7, 7 | 820 to 3,000 / 678 to 1,266 | `img/world-main-diner.jpg` |
| Gas station, level 1 to 5 | `src/models/world/gas.js` | see `cost.mjs gas` (1.2x to 1.35x) | 8 / 6 | 856 to 1,792 / 580 to 848 | `img/world-main-gas.jpg` |
| Quick-fit, level 1 to 5 | `src/models/world/quickfit.js` | see `cost.mjs quickfit` (1.07x to 1.21x) | 9, 13, 13, 15, 15 / 6, 8, 9, 10, 10 | 1,364 to 2,932 / 494 to 1,018 | `img/world-main-quickfit.jpg` |

Both pads were used in the game: Pro Gear and the managers' sheet open. The player stands at the counter and at the bay without touching a wall.

## Next
Ferry terminal (`buildings-main.js`), then the filler houses of `env-town.js`. For each: add it to `src/models/lab/main.js` (cost.mjs prints the old numbers,
put them into the table: triangles, draw calls, shadow triangles), build `world/<name>.js`, replace the old block in `buildings-main.js` by a re-export.

## What worked
- One big idea on the roof, one open room on the street side: from the game camera you see about 1.7 m deep into a 2.9 m high opening. The room is real: the solid block behind the wall is split round it.
- Windows, clock, blackboard, goods in the shop: drawn cells of one `SignSheet`, with a plain box as frame. A window costs 22 triangles.
- `brickWall` with bricks of 1.0 x 0.48 m reads as brick from the game camera and is cheap.
- The solids of depot and academy end at z = -28.1 (`defaultSolids` in `src/game/town.js`), a player's middle gets to -27.75. The old walls stood at -27.8, inside the player. The new ones stand at -28.06.

## Traps
- Things without a solid in walkable gaps (old forklift at x -24.4, old practice car at z -27, old flagpole): people walked through them. They stand inside or on the roof now.
- `userData` must stay identical: `createAcademy` also carries `userData.u` (the preview pages use it).
- No invisible "shadow blocks" between furniture: they are drawn too.
