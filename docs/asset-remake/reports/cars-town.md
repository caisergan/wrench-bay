STATUS: DONE

# `cars-town`: hatch, suv, muscle, rally, camper, roadster

Branch `mc/agent-cars2-6750244530198184`, last commit: see `git log`. All six types are finished, one commit each, small fixes in the last one.
Look first at `img/town-line-up-all.jpg` (all twelve cars, with the game size in each corner), then `img/town-open-car.jpg`,
`img/town-<type>.jpg` (old and new) and `img/town-states-<type>.jpg`.

| | Triangles (max 5,000) | Draw calls (max 6) | Shadow triangles (max 2,000) | Told apart from above by |
|---|---|---|---|---|
| Hatch | 4,674 | 5 | 272 | black roof and pillars, spoiler, painted slanted C-pillar |
| SUV | 4,873 | 5 | 288 | long roof with chrome rails and sunroof, spare wheel, dark cladding |
| Muscle | 4,971 | 5 | 272 | long hood with a scoop, black twin stripes (the sports car's are cream), ducktail, side pipes |
| Rally | 4,915 | 5 | 272 | white roof with a 4, black hood with four spot lamps, high wing, yellow flaps |
| Camper | 4,863 | 5 | 280 | white living box over the cab, solar panel, hatch, air conditioner, ladder |
| Roadster | 4,993 | 5 | 324 | open cockpit, tan seats, chrome hoops, folded black top |

## Checks (run on the final code)
- `asset-check` on my six, the finished types and the four service cars: 16 assets, 1 failure (the camper, below), 87 warnings.
- `cars-test/run.sh`, the eleven new types: every check passes. `check-steer` run on my six on top of that: clear in 15 states.
- **Camper, one failure left:** `fit`, towed it reaches 21.9 cm behind the 2.8 m box (24.3 cm with flat tyres), and the check allows 15 cm.
  The old camper reached 23.7 cm towed, by the same measure. A box this tall leans back when its nose is lifted 42 cm.
- **Finished cars unchanged:** the new `fingerprint.mjs` hashes every drawn vertex, colour and index of ten finished cars in nine states.
  The hashes are the same before and after all kit changes. That replaces before and after pictures.
- `leaks` fails for "all cars", as it did before my work (847, 847, 855 geometries; now 785, 792, 805). My six types alone stay flat between
  rounds 1 and 2 and gain 3 to 6 in round 3, which adds driving frames.
- Lift pads: sills at 0.206 (hatch), 0.339 (SUV), 0.205 (muscle), 0.283 (rally), 0.242 (camper), 0.189 (roadster). The pads reach 0.15 to 0.34.

## Seen in the game (max save, sound off)
All six drove in, were lifted, repaired, foamed, rinsed and drove off. The rally car was hooked, towed and dropped off. The roadster and the camper were
masked and resprayed. I looked at these in enlarged pictures from the game's renderer, not at the pads touching the sills close up.
After this run I lowered the SUV's sill by 2.5 cm (the pads could not reach it) and trimmed small parts of the SUV, hatch and roadster. Those were checked in the preview and by the scripts, not in the game again.

## Open cars: how to make one
`kit-open.js` was built for the roadster. The tourer and the hot rod can use it; neither has been tried.
1. Describe `cabin` as the car's **raised soft top**. Its columns `ws` and `pa` are the windshield, its foot is the rim of the cockpit. `top` = height of the raised top.
2. In `cab(c)`: windshield cells stay in the body, everything else gets `part: 'top'` (copy the roadster's).
3. Add `open: { card, leather, piping, canvas, screen, hoops, hoopH, seatW, foldReach }`. `hoops: false` leaves the roll hoops out.
4. In `build`: call `openCar(k, shape)` instead of `buildDoorInside` and `inside`. Leave `driver` out.

| You get | From |
|---|---|
| Windshield with an inner side and a frame | `screenBack` |
| Cockpit walls, floor, 15 cm thick doors, a shelf over the rear wheels | `tub` |
| Bucket seats, dash, dials, wheel, gear lever, hoops | `seats` |
| The folded top, drawn while the top is down | `fold` |
| A whole driver with a face and hands on the wheel, from `setDriver` | `openBust` |
| Sunlight in the cockpit | `spec.open` in `shadowKit` |

**The top closes by itself** in 0.45 s when the car is foamed or wet, at once when it is masked, and folds away again when that is over. Gameplay calls nothing.
Foam and masking paper lie on the raised top.

Traps: nothing on the dash may reach under the foot of the windshield, or it pokes through the glass. The windshield needs `wf` as the next column. A car without
any soft top (hot rod) still needs one for the wash, or its own answer there.

## Kit changes, all optional
| New | For |
|---|---|
| `spec.shadow(k)` | extra shadow solids (the camper's box) |
| `inside.top` | height of the headliner when it is not just under `top` |
| `foamSeed` | other foam tongues, when `coplanar` complains about foam |
| `damage.rustIn` | keeps arch rust off the side of a scoop |
| `F.archTrim` `skip: [front, rear]` | ends the trim before a round corner, where it breaks up |
| `steeringWheel` | shared by closed and open cars |

A part made in `build()` is part of the shell: foam, stripes and scratches run over it. One made in `details()` is a fitting and sticks out of the foam.
A box of its own on a body (camper) is an `emitGrid` in the type file.

New tools in `tools/cars-test/`: `fingerprint.mjs`, `closeup.js` (close-ups), `game-row.js` (many cars at game size).

## Decisions
- The camper's entry door and awning are on the car's right, the kerb side. In the lane that side faces the camera.
- A cream rally car wears a navy roof. The camper's box stays white in every colour.
- Axles moved by up to 1.2 cm: SUV rear, roadster front.

## Not done or not verified
- Nothing was seen or measured on an iPhone, and no frame rate was measured.
- The roadster's driver costs 740 triangles and one draw call, so 5,733 and 6 with a driver. While the top moves it is 7 draw calls for 0.45 s. Gameplay does not call `setDriver` yet.
- `check-steer` has a random part. SUV, muscle and rally touched a tyre in some early runs; after the fixes every run was clear.
- The game console showed "Script error." without a source, as earlier reports say. I did not find its source.

## Needed from others
- `lab`: compare a towed car's overhang with the old car of the same type.
- `lead`: show the user the pictures; note in CONTRACTS.md that open cars close their top by themselves.
