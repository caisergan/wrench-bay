# play-props: things to play with. First half: diner, pumps, pit stop, outfits, movements

Pictures, game camera beside close ups: `img/play-diner.jpg`, `play-pump.jpg`, `play-pit.jpg`. Every call: CONTRACTS.md 4a. Worked examples: `src/models/lab/play.js`.

## What there is
| | Triangles (budget) | Note |
|---|---|---|
| Burger, pie, milkshake, each full and eaten | 146 to 260 (260) | 1 draw call each; golden dome in a basket, violet wedge, tall pink glass with a straw |
| Serving tray | 164 (200) | 3 lengths, 8 gliding slots; two rows; measured with boxes over all fillings and turns, one dish covers at most 39 % of another |
| Diner table with 2 stools | 350 (none given) | extra, see "Needed" 1 |
| Fuel hose, nozzle | 280 and 220 (none given) | rope with weight, 0.02 ms a frame, asleep when nothing moves, no new geometry |
| Loose wheel | up to 406 (350) | **over budget for the finest rims**: it is the car's own wheel mesh, shared, no extra memory |
| Hub under a missing wheel | 219 | on all 26 car looks |
| Stopwatch board, pit mat | 2 meshes each | canvas drawn only when a digit changes (at most 10 a second) |
| Gas station | 8 draw calls on every level (budget 8) | dial with a needle, bright zone, globe with rays (2 more calls while lit) |
| Quick-Fit | within the old budget | rack with 5 tyres on levels 1 and 2, pads that free the wheels, lower lift, place for the board |

Outfits: cook, 2 waitresses, attendant, 2 pit mechanics. Movements: `nozzle`, `fuel`, `wipeTable`, `serve`, `wheelOff`, `wheelOn`, `capToss`, grips `tray` and `wheel`. Clapping while sitting existed already (`applaud`).

## Tank flaps
Found on each body, above or beside the rear wheel, the same on both sides; the right side (local -x) faces the pumps. Hand height 0.46 (roadster) to 0.75 m (big club SUV). Hot rod and open tourer: at the tail. Full table: `node docs/asset-remake/tools/play-test/flaps.mjs`.

## Checks
- `run.mjs` (everything, on the final code): 363 assets, 0 failures, 439 warnings (the six new outfits add "no baseline entry": `baseline.json` was not touched).
- Before the last change to the feet of `wheelOff` / `wheelOn`: `selftest.mjs` passed; `moves.mjs lift`, `cuts`, `feet` fine (`feet` first found a glide of 8 cm in `wheelOn`; repaired and run again); `compare-old.mjs`: all identical. `moves.mjs work` ran beside `feet` and reported nothing.
- `flaps.mjs`: 26 car looks fine. `wheels.mjs`: 26 looks in 4 tyre stories, wheel off and on again, no trouble.
- Production build worked (also before that small change; not run again).
- Seen in the lab only, still pictures: dishes, tray with 1 to 8, crew, pump, pit, diner. **Not seen**: the running game (as the brief asks), the movements as a film, a phone.

## Decisions
- The pie is a berry pie: burger golden, pie violet, shake pink differ by colour as well as outline.
- The hose lets out only what the way needs, as from a reel: it never heaps up.
- A wheel can only come off when the car hangs free, and Quick-Fit's lifts carry cars on their tyres. `setBusy(i, true, { car })` lets four pads lift it by its sills; without `car` everything is as before.
- `person.js` got two small hooks (`grip`, the flying cap) and `rig.js` one field; I count them to the movements.

## Needed from others (gameplay)
1. **The parasols on the diner's terrace hide table, guests and dishes** from the camera. Use `createDinerTable` or take the parasols down where guests are served.
2. **Between pump island and car there are only 0.70 m**, exactly one player. The hand's place at the flap is about 0.44 m from the car's side, so the player would stand partly in the island's box. Stop visitors 0.2 to 0.3 m further east (`VISITS.gas`, x -54.8), and move the painted lane with it.
3. `quickfitSolids(1 | 2)` has a new box for the rack. The lamp of bay 0 moved to the door post, because the board hangs where it was.
4. Between `wheelOff` and turning round the player has to step back about 0.4 m, else the wheel passes through the car.

## Not done
Second half: cat, fishing, time trial. Next steps in `progress/play-props.md`.
