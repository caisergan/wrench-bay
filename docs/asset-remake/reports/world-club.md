STATUS: DONE

# world-club: the Platinum Club

Branch `mc/agent-people-2184531450597340`, not pushed. Look first at `../img/club-hall-game.jpg`, then `club-hall-street.jpg`, `club-hall-lounge.jpg`, `club-hall-close.jpg`
(six close-ups) and `club-hall-plan.jpg` (every way of cars and people, drawn before the furniture).

## Built
| Piece | Triangles | Draw calls | Shadow triangles |
|---|---|---|---|
| Hall with forecourt, lounge, sign, lamps, planting | 7,001 | 5 | 980 |
| Gold lift (each) | 1,780 | 4 | 56 |
| Bar / cabinet | 1,879 / 1,012 | 3 / 3 | 288 / 30 |
| Carpet / photo wall | 12 / 678 | 1 / 2 (4 during a flash) | 0 / 676 |
| Host's desk / polish trolley | 908 / 1,014 | 2 / 2 | 50 / 36 |

- **Floor**: dark hall, pale forecourt, one sunburst in two close tones from the turntable, calm circles for the lifts, the turntable and the lounge rug. Two gold lines go on from the carpet
  to the lounge. Navy, cream, walnut, a little gold; the one accent is velvet red.
- **Sign**: one thin plate on the back wall, the platinum wrench across a gold star above it. From the street the back wall is out of the picture, so the name is also laid into the paving.
- **Gold lift**: same API and measures as the red one; its lamp is a ring of light in the floor (warm white, slow amber, green).
- **Arm hinge**: ends at 0.195 m (was 0.335) on both lifts. No open door of the 21 types reaches it. The pads still meet every sill (0.0 mm gap).
- **`createPolishKit()`** is new and exported from `models/index.js`. No new sparkle: `effects.js` and the cars' own glints cover it. `createPart('premium')` is the new part and fits.
- **Full gloss**: the hoods of limo and gold SUV did go nearly white. Fixed in `cars/kit-town.js`: on level faces the reflection is now a soft band in the paint's colour that glides as the car
  turns. Only the four club cars use that branch. Six other types at three gloss levels gave 18 byte-identical pictures before and after.

## Over the budget, if "everything" includes the equipment
The hall alone is inside 9,000 triangles, 10 draw calls, 2,500 shadow triangles. With every piece and the turntable it is about 17,000 triangles and 30 draw calls. Shadow triangles stay near 2,200.
The pieces are bought one by one, so they cannot share meshes; two lifts and the turntable alone are 12 draw calls.
Same view in the game (430 x 932, player at x 36, z -1), picture / shadow pass:

| | Draw calls | Triangles |
|---|---|---|
| Empty plot | 50 / 102 | 56,897 / 77,415 |
| Club with every piece | 83 / 113 | 74,957 / 80,583 |
| Plus 3 cars and 10 people | 111 / 127 | 103,770 / 85,185 |

The town's "Opening soon" sign was still in these counts; it is hidden in the pictures.

## Checks
- `asset-check`, all 331 assets: 0 failures (371 warnings, one of them mine: 4 edges in the host's umbrellas). New set `club` with its budgets in `lab/club.js`.
- `compare-old.mjs`: all identical. Production build works.
- Gameplay `garage`, `peopleDoors`, `peopleWork`, `places`: 14, 4, 13 and 21 ok, 0 failed. The other gameplay jobs were not run.
- `moves.mjs lift`, red and gold, 420 times in and out each: all fine. It first crashed on the gold lift: the door code measures posts by their corners, and my smooth post had none at door height. Fixed.
- `vip-plan.mjs` (new): the furniture is clear of every fixed way, walkway, pad and mat.

## The config collides with itself (not changed)
1. **Host's desk** (`valetStand` 41.9, 6.3) stands 0.6 m before the nose of a car in slot 0. On the usual line to a lift the car touches it, which costs the "careful" star. Proposal: stand and pad at 41.6, 9.7.
2. **A car in slot 1** stands 55 cm inside the polish ring. 30 cm are left to walk, a person needs 35. Proposal: `queueLaneZ` and `carEntry[1].z` 8.0, `redCarpet.zFrom` 7.0, `ownerWalkZ` 6.65: 70 cm.
3. **Paparazzi pad** (31.0, 9.4) lies 12 m from the photo wall, which has to stand beside the carpet, and 3 cm in the arrival lane. Proposal: 43.0, 2.1.

With these numbers the plan check has no conflict left except pads lying where their own piece will stand.

## For the gameplay step (G3)
- Places and turns: `PLACES` in `world/vip-places.js` (the bar needs its `yaw`), boxes to add when a piece is bought: `pieceSolids()`. Barista and stools: `BARISTA`, `STOOLS` in `vip-bar.js`.
- Call `lift.fitTo(car)` as for the red lift; `photoWall.update(dt, busy)` flashes by itself, softly, never twice within 1.6 s; `setFlash()` asks for one.
- The place is still marked `soon`. A save that already owns it will now show the hall, because the model is no longer empty.
- `models/preview-town.js` puts the bar without its turn and the photo wall at the old place. It is not my file.

## Not verified
- Nothing on an iPhone, no frame rate. The club stood in the running game as scenery; nobody drove, walked or bought anything in it.
- The slot-to-lift lines are my guess of how a player drives. The flash was seen in one still picture, not in motion.
- From a very low camera, which the game does not have, the gold SUV's hood still looks pale at full gloss.
- The kerb cuts and the edge to the pavement belong to `world-streets2`; I saw them only in the state of this branch.
