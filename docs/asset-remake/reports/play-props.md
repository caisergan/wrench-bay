# play-props: things to play with

**Both halves are done.** Second half (cat, fishing, time trial) first, the first half (diner, pumps, pit stop, outfits, movements) below it. Every call: CONTRACTS.md 4a.

# Second half: the garage cat, fishing, the time trial

Pictures, game camera beside close ups: `img/play-cat.jpg`, `play-fishing.jpg`, `play-trial.jpg`. Film of the cat: `/tmp/wb-assets/cat.mp4` (31.5 s, 2.96 MB, no sound track; recorded just before the last small change to the swing of its paws). Lab scenes: `cat`, `cat-moves`, `fishing`, `trial`, `ghosts`, `catches`.

## What there is
| | Triangles (budget) | Note |
|---|---|---|
| Cat, 3 coats (ginger, tuxedo, calico) | up to 1,398 (1,400) | 1 draw call, 2 with the coin; 31 bones, collar and tag in the same mesh |
| Bowl | 248 (none given) | 2 draw calls |
| 14 catches | 172 to 250 (250) | 1 draw call each; 9 fish of different outline, the golden koi is the rare one |
| Rod, line, float, rings and drops, bucket, rest with a fish sign | none given | rings and drops cost 2 draw calls while they are seen, none otherwise |
| Catch board | 172 (300) | 2 draw calls; its pictures are drawn from the catches themselves |
| Arch | 465 (none given) | 2 draw calls; one post on the pavement, 3.36 m free height, highest vehicle 2.94 m |
| Ghost car | up to 6,418, **drawn twice** | **2 draw calls, not 1**: the first writes only depth, so no inside and no far side shows |
| Medals, trial board | 260, 204 (300) | the board shares frame, digits and medals with the pit's stopwatch |

The cat: walk, trot and run in one gait (0 to 4.8 m/s measured), sit, look up, lick a paw, eat, being stroked, sleep curled up, stretch, lay down a coin, rub round somebody's legs, jump up and down. Slow blink, ear twitch, breath and a tail that speaks run on top of every state.

## Checks
- `run.mjs`, everything: 395 assets, 0 failures, 462 warnings. After it only the cat changed (`cat.js`, `cat-poses.js`, `cat-spot.js`: jump down, swing of the paws) and two lab scenes; set `play` run again on the final code: 52 assets, 0 failures. `leaks` was not run again.
- `selftest.mjs` passed. `moves.mjs lift`: fine. Production build works, on the final code.
- `play-test/cat.mjs` (new), on the final code: no failures. No state goes below the floor by more than 1.2 cm, no jerk from frame to frame, planted paws slide 0.1 to 2.4 cm/s on average (0 to 4.8 m/s, straight and turning); in the frame of touching down they move 3 to 8 mm. Rubbing stays 1.9 cm clear of the outline of legs and hands. Leaps up from three sides and down again, on all 22 car looks with a place to lie: at most 4.5 cm (up) and 7 cm (down) in the metal, seen from above.
- `play-test/trial.mjs` (new): 35 vehicles pass under the arch and beside its post; 26 ghosts fine.
- **Found by these checks and repaired**: knees that flipped in the swing, a paw drawn through its own shoulder, hindquarters that swept through the wing when it jumped down, a ghost flickering inside the player's car at the start.
- **Not seen**: the running game (as the brief asks), a phone. Fishing and time trial were looked at as still pictures, only the cat as a film (I looked at frames of it).

## Decisions
- The cat is larger than life (back at 0.30 m, 0.65 m long): at 0.24 m it was hard to read. So `petCat` needs `{ height: CAT.back }`.
- It hops at most 16 cm higher than it must, with real gravity, and walks to the edge before it leaps down.
- It rubs along shins and calves and swings wide at the sides, because the player's hands hang exactly at the height of its head.
- The arch hangs from one mast. Its roof carries the squares and the three lamps, because from the game camera a banner would be seen from its edge.
- `BANDS`, digits and medals moved out of the stopwatch into shared functions of `wheel.js`; the stopwatch looks as before.

## Needed from others (gameplay)
1. **Four cars have no place for the cat**: camper, surf van, bubble and hot rod. `createCatSpot` returns null there.
2. A sleeping cat does not move with a car or a lift. Let it jump down first (about 3.3 s).
3. Call `ghost.giveWay(car.group)` every frame, or the ghost flickers inside the player's car at the start.
4. The cat does not find its way by itself: gameplay steers it round cars and people. `steer()` in `lab/play-cat.js` is a small example.
5. `CATCHES[i].name` holds English working names; the UI may want its own texts.

# First half: diner, pumps, pit stop, outfits, movements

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
