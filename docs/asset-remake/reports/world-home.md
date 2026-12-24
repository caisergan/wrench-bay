STATUS: DONE

# world-home: tow shed, car wash, lounge, Spray Bay, turntable; then the parts depot and the academy

Branch `mc/agent-world-2971029662677688`. Pictures (old left, new right): `docs/asset-remake/img/world-home-{wash,paint,lounge,tow}.jpg`; `world-home-roller.jpg` (top roller on a
sports car and a camper), `world-home-buy.jpg` (building site, finished place, level-up). `src/models/buildings-home.js` is only a front now; the VIP club is still placeholders.

## Built
| Piece | Triangles old / new | Draw calls | Shadow triangles |
|---|---|---|---|
| Tow shed level 1, 2, 3 | 2,768 / 3,635, 3,452 / 5,000, 4,366 / 5,695 | 5 / 5, 8 / 8, 9 / 9 | 2,752 / 496, 3,220 / 504, 4,132 / 754 |
| Turntable | 1,160 / 1,000 | 4 / 4 | 0 / 0 |
| Wash level 1, 2, 3 | 3,864 / 5,457, 4,276 / 6,389, 4,740 / 6,770 | 19 / 17, 20 / 19, 22 / 21 | 3,644 / 1,222, 4,056 / 1,735, 4,392 / 1,795 |
| Kiosk, lounge, paint hall, booth, tank, rack | see `progress/world-home.md` | same or fewer | fewer |

- **Tow shed**: curved glass on two hoops, no bars over the truck; painted bay with a hook tag; the sign has a real tow hook hanging over its end. Level 2: hoist parked beside the truck, cable
  reel, wheel dollies, two beacons whose lamp has a bright and a dark side, so their turning is the flash. Level 3: dispatch desk, wall map, radio mast. Nothing over the bay hangs lower than 2.45 m
  (today's heavy truck is 2.33 m tall): **the new truck of the `vehicles` role must stay below that.**
- **Turntable**: the deck is one painted disc, nothing on it can flicker.
- **Top roller of the wash**: rides over the car's own outline, down in front of the nose, over hood, windshield, roof and tail, on two slides with a yellow carriage. Measured once per body from its
  own mesh. `setCars` takes numbers (as now: roller stays at 1.86 m), `{ x, h }`, or cars.
- `SignSheet.floor` never drew anything: the line stood behind a comment. Fixed; nobody used it yet.

- **First two buildings of `world-main`** (`world-main-depot.jpg`, `world-main-academy.jpg`; `progress/world-main.md`): *Harbor Parts Co.*, blue saw-tooth roof, an open crate with giant parts on it, a loading bay you look
  into (2,980 / 4,403 triangles, 6 / 5 draw calls, 2,220 / 578 shadow). *Wrench Academy*, gear clock tower with a graduation cap, a class in the open air on the roof, practice bay with an engine on a stand
  (2,250 / 3,366, 7 / 6, 1,584 / 835). Names on the signs are unchanged. The old practice car, forklift and flagpole stood where people walk, without a solid: gone or moved onto the roof / into the building.

## Changes for others
1. **`src/game/wash.js`, line 194**: `xs.push(list[i].pos.x);` becomes `xs.push(list[i]);`. Nothing else. The model reads `pos.x` and `model`. A single height would not do: over a
   hood 50 cm lower than the roof the roller would brush air again. I tested with this line and took it out again.
2. **Suggestion, `src/game/tween.js`, `popIn`**: buildings stand in world coordinates, so the pop scales them about the middle of the map: a new building or level slides in from about a metre away for half a second
   (4th column of `world-home-buy.jpg`; the old game does the same). Fix, not tested: in `onUpdate`
   `const s = Math.max(0.0001, target * e), c = obj.userData.world && obj.userData.centre; obj.scale.setScalar(s); if (c) obj.position.set(c.x * (1 - s), 0, c.z * (1 - s));`

## Checks
- `run.mjs home`: 19 assets, 0 failures (33 warnings about single normals). `run.mjs main`: 2 assets, 0 failures, 0 warnings. `compare-old.mjs`: all identical (solids, anchors, `userData`, API). Production build works.
- `wash-roller.mjs` (new): 17 car types through the brushes; the roller never goes into a car and touches it on 67 to 86 % of the way. The rest is the way down behind steep tails.
- Town views without cars and people, 430 x 932, one measurement each (draw calls and triangles of the picture, then of the shadow pass):

  | View | Old | New | Triangles |
  |---|---|---|---|
  | tow shed | 88, 89,652; 123, 159,576 | 93, 116,321; 118, 110,937 | 1.30x |
  | wash | 97, 76,846; 97, 125,228 | 79, 107,084; 96, 83,877 | 1.39x |
  | lounge | 113, 71,256; 97, 134,352 | 94, 103,224; 95, 92,287 | 1.45x |
  | paint west | 99, 104,366; 97, 121,524 | 99, 92,253; 92, 83,614 | 0.88x |
  | paint east | 71, 92,330; 109, 135,652 | 64, 82,372; 105, 91,216 | 0.89x |

  The tow shed view has 5 more draw calls in the picture and 5 fewer in the shadow pass. The shed itself has the same number as before; the 5 come from other things in that view, I did not look which.

## Seen in the running game
- Sports car and camper through the wash at level 3, with the one-line change in. The camper fits under everything.
- A camper resprayed by the player: driven in, masked, three cans loaded, sprayed, cured, paid. My script moved the player; the Mac was so busy that walking by keys missed the mats, so for the
  spraying I put the player on the mat directly. Loading and spraying themselves ran through the normal game code.
- Tow shed, wash and lounge bought (building site, then the building) and raised to level 2. Tow shed at all three levels with the truck in it. In one level 3 picture the truck stands further out and the
  dispatcher is not to be seen, probably on the way to a call; I did not follow the drive.

- Depot and academy: both pads open their sheets; the player stands at the counter and at the bay without touching a wall. In their views the picture has 5 and 3 more draw calls than in the old game
  (47 / 42 and 55 / 52; whole scene with cars and people), although both buildings have one less than before.

## Not verified
- Nothing on an iPhone. The turntable only in the lab (the showroom uses it). Buying the paint place was not watched. Wash and kiosk levels 1 and 2 were seen in the game only while buying, without cars.
- The new tow truck was not there yet: check it once in the shed, level 2 above all (mirrors against the dollies on the east side, light bar under the hoist beam).
