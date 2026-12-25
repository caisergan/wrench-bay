# Role `world-club`: the Platinum Club

Port 5225. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), `src/models/world/README.md`, `../reports/world-home.md`, then as worked examples `src/models/world/lounge.js` (a room without a roof, with seats) and `lift.js`. TOWN.md 4.9 (how the club is played) and 7
(names of the factories); all positions in `VIP` in `src/config.town.js`.

**Why**: the user wants the club to exist. It is for sale in the town and there is nothing behind it: seven factories in `src/models/buildings-home.js` are grey boxes. You build the models; the gameplay (step G3) comes right after you.

## The idea
The best room in town, and it belongs to a garage. Warm and glamorous, not cold: deep navy and cream, brushed gold, walnut, one velvet red. A polished dark floor with a soft painted reflection under the lamps. From 29 m up the **floor and the
furniture are the picture** (no roof, walls 2.6 m, open front to the south), so give the floor a big quiet pattern: a sunburst whose centre is the turntable, a gold inlay leading from the carpet through the hall. One big sign that reads from the street:
a platinum wrench crossed with a star, "PLATINUM CLUB". The customers arrive in a limo, a supercar, a classic or a gold SUV (`VIP_CAR_TYPES`): **the cars stay the glossiest things in the room.**

## What to build (names and returned methods as in TOWN.md 7)
| Factory | What |
|---|---|
| `createVipHall()` | shell, floor, forecourt with the red-carpet drop-off, lounge corner with sofas at `VIP.loungeSpots` (people sit there: seat height and depth like the lounge's), velvet ropes, sign, lamps, plants. World coordinates, `userData.world = true`. New: `userData.solids` = boxes for walls, sofas, ropes, tall planters (same form as the other halls, see `src/game/town.js`) |
| `createVipBar()` | sparkling bar: curved counter, bottles without labels or alcohol names (lemonade, sparkling water), stools, a lit shelf. A barista may stand behind it |
| `createGoldLift()` | same API and measures as `createLift` including `fitTo(car)`, gold and navy, a ring of light in the floor |
| `createPremiumCabinet()` | a glass and walnut cabinet with gold service cases, station API as the kit's stations; `createPart('premium')` is the part, check that it is new and fits |
| `createRedCarpet()` | from `redCarpet.zFrom` to `zTo`, flat on the floor, no edge that flickers |
| `createPaparazziWall()` | photo wall with the club's pattern, two camera tripods; `setFlash()` or `update` for flashes (rare, soft: no strobing) |
| `createHostStand()` | desk with a key board and an umbrella stand |
| New: `createPolishKit()` | a small trolley with cloths and bottles for beside the turntable (the turntable itself exists: `world/turntable.js`, `VIP.turntable`), and a dull-to-gloss sparkle if `fx` lacks one |

## Its own points
- **Everything moves through here**: cars from `carEntry` to the drop-off, onto a lift, backwards onto the turntable, out by `carExit`; people on the carpet, on `ownerWalkZ`, on the `polishRing` (2.1 to 3.3 m round the turntable), at the pads of `VIP_UNLOCKS`.
  Draw all of these into a test picture first and keep them free. If positions in the config collide with each other or with the car sizes (the limo is long), write it in the report with a proposal; do not change the config.
- The equipment is bought one by one: the hall must look finished with only one lift and no bar, and better with each piece.
- Look at limo and gold SUV on the turntable with `setGloss([1,1,1,1])`: their flat hoods go nearly white. If so, fix it in the shared car paint only if all other cars keep their look (`src/models/cars/`, another agent works in `cars/build.js`: tell the lead instead if it is there).
- Cost: hall with everything at most 9,000 triangles, 10 draw calls, 2,500 shadow triangles. Use `stamp`, `floorSheet`, one `SignSheet`.

**You own**: new files `src/models/world/vip-*.js`, the club part of `buildings-home.js`, your entries in `src/models/lab/registry.js`, `CONTRACTS.md` lines of these factories, TOWN.md 7. `lift.js` for the hinge. Everything else is read-only; `env-*.js` and the streets belong to `world-streets`, which runs at the same time.

- **The lift's arm hinge is too high** (`src/models/world/lift.js`, `reports/cars-rest.md`): the lower edge of an open door cuts through it on 11 car types. Let it end below 0.21 m (today 0.335 m), on the red and on the gold lift, with every car still sitting right on its arms (`fitTo`, bench check `fit`).

## Check
Bench on your types plus `home`, `compare-old.mjs`, build. In the game: put the whole club on its plot with a script (dev tool and `ctx.scene`), with a limo at the drop-off, one on a lift, one on the turntable, four people on the sofas, one at the bar. Pictures at 430x932 from the
game camera and one close-up each: `../img/club-hall-*.jpg`, 250 KB at most. State the calls and triangles of that view.
