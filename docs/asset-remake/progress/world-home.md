# world-home: progress (sessions 1 and 2: all five pieces done, report in `../reports/world-home.md`)

Session 2 added the tow shed (`world/tow-shed.js`), the turntable (`world/turntable.js`), the top roller that follows a car (`world/wash-roof.js`, `tools/wash-roller.mjs`), the contracts, the cost of the
town views, buying and level-ups. The list "Next steps" below is history. Then: first pieces of `world-main` (own file `world-main.md`).

## Done and checked (`run.mjs home`: all ok, `leaks` too, but the old tow shed fails; `compare-old.mjs`: "all identical"; build works)
| Piece | Files in `src/models/world/` | Triangles old / new | Draw calls | Shadow triangles | Picture |
|---|---|---|---|---|---|
| Wash level 1, 2, 3 | `wash.js` | 3,864 / 5,457, 4,276 / 6,381, 4,740 / 6,762 | 19 / 17, 20 / 18, 22 / 20 | about 4,000 / 1,200 to 1,900 | `img/world-home-wash.jpg` |
| Kiosk level 1, 2, 3 | `wash-kiosk.js` | 218 / 272, 266 / 381, 302 / 429 | 3, 3, 4 (same) | 252 / 158 | in the wash picture |
| Paint hall | `paint-hall.js`, `paint-lab.js`, `paint-yard.js` | 20,508 / about 17,700 | 19 / 15 | 19,952 / about 2,100 | `img/world-home-paint.jpg` |
| Booth | `booth.js`, `booth-doors.js` | 4,706 / about 4,260 | 9 / 9 | 4,460 / about 4,020 | same |
| Tank, feed rack | `paint-tank.js`, `paint-feed.js` | 2,700 / 1,573, 2,280 / 1,702 | 3, 9 (same) | 2,584 / 1,257, 1,384 / 1,094 | same |
| Lounge level 1, 2 | `lounge.js` | 4,310 / 6,451, 6,176 / 8,830 | 12 / 7, 25 / 10 | 4,024 / 1,764, 5,428 / 2,217 | `img/world-home-lounge.jpg` |

Used in the running game: cars through the wash (level 3: curtain, foam arch, brushes, roller, rinse, blower, coins); two paint jobs by the staff from start to end
(doors shut, spraying, curing with lamps, doors open); customers walking into the lounge (level 1) and sitting on the sofas.

## Next steps (all done in session 2)
1. **Tow shed** (3 levels). Old code: `src/models/buildings-home.js`, search `tow shed (levels 1..3)`. New file `world/tow-shed.js`, then replace the old block by a re-export.
   Limits: triangles 4,152 / 5,178 / 6,567, calls 5 / 8 / 10, shadow 2,752 / 3,220 / 4,132. Keep: `group.group`, `group.update`, `userData` (world, centre, solids in the same order),
   the truck's box (`RESCUE.truck.home`, 1.7 x 3.6 m), the open west side, beacons (level 2), dispatcher's desk and stool (level 3: the dispatcher sits there), mast lamp.
   Ideas: painted floor (`floorSheet`) in the garage's hand with one bay, `ribbedWall`, coping in mustard, glass roof with few bars (nothing long over the truck), rounded sign like the wash.
   Check the new tow truck's size against the posts and the gantry (level 2).
2. **Turntable**: old code at the top of the same file. Limits 1,740 triangles, 4 calls, no shadow. Keep `platform` at y 0.06, `setAngle`, `setGlow`, `update`; a car stands on it.
3. Then `buildings-home.js` can lose its old helpers (only the VIP stubs and re-exports stay).
4. Not yet done of the common points: cost of two town views against port 5209 with `onlyWorld()` (with cars and people the paint views were 162 / 149 and 143 / 134 draw calls, 128,480 / 113,934 and
   122,188 / 109,404 triangles, one measurement each); buying a place and a level-up on the building site seen once for the new buildings; the lines in `CONTRACTS.md` (it has none about these buildings
   so far); the report `../reports/world-home.md`.

## Not verified after session 1
- Nothing on an iPhone. The camper in the wash or in a booth was not watched (by measure it fits: it is 1.82 m tall, the lowest thing over the lane hangs at 1.86 m; a van was painted in booth 2).
- Wash levels 1 and 2 and the kiosk levels 1 and 2 only in the lab. A new customer job by the player's own hands (loading canisters, spraying) was not played, only the staff's.
- The toned-down glow of the curing lamps was changed after the last look at a curing car.

## Decisions
- Wash: no roof bar along the south side any more (it crossed the car), roof glass only over the north half. The brushes hang west of their arch, the roller east of it, so the pipe hides neither.
  The top roller stops at 1.86 m and does not touch low cars: the model only gets the cars' x, not their height.
- Spray Bay: white hall; the eight paints are the only strong colours (block on the wall top and plate over each tank, ring on the floor even where a tank is not owned yet). The forecourt is painted like the garage lot.
- The lounge keeps its glass front and both long sofa rows; level 1 lost the two armchairs of the old model (triangles).

## How I work
- Lab set `home` (`/src/models/lab.html?set=home&id=wash-2`), table with the old costs in `src/models/lab/home.js`; `cost.mjs [name]`; `compare-old.mjs` compares all of `userData` of the home pieces.
- Pictures: `node src/models/world/tools/shots.mjs /tmp/world-home-shots` (port 5215) and `snap.js`: `jump('town', { tow: 3, wash: 3, lounge: 2, paint: 1 }, { unlocked: [...] })` writes a save in the
  running game and reloads (a save written from a `?nogame` page is overwritten when that page closes). `HOME` = views of these buildings. `__game.wash.send({ x: 9 })` sends a car through the wash,
  `__game.spawnPaintCar({ type, color })` a paint customer. Save slots `wh-new` (5214) and `wh-old` (5209).
- Long scripts in `javascript_tool` return null: start them in the background and read `window.__o` later.

## Traps
- Test pages: under load the page draws a frame per second, then walking by keys overshoots: use `player.teleport` onto the mats. Never run two scripts that press keys. `setTimeout` loops slow down too.
- Car geometry holds vertices that are not drawn (smoke, damage): go through the index when measuring.
- `coping` over a `ribbedWall`: `over` at least 0.08, or its edge is flush with the ribs.
- Shadow casters inside a bent tube: a thinner tube on the same path; boxes poke out at the bends.
- Things in a plane across the view (curtains, arches) are seen edge-on: give them thickness, put moving parts beside the arch.
- `lathe` with `colors` blends from ring to ring: for a hard colour edge use two lathes.
- Transparent double-sided materials are drawn twice (two draw calls) unless `forceSinglePass` is set, as in `clearMat` and `jetMat`.
- Additive glow turns white on the pale floors: use normal blending with a strong colour.
