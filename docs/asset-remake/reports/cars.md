STATUS: DONE

# `cars`, task 1: car kit, sedan, sports, gold VIP

Branch `mc/agent-cars-3568418900037101`. The code is final at 17a2abc; the commit after it only adds this report.

## Result
| | Triangles (max 5,000) | Draw calls (max 6) | Shadow triangles (max 2,000) |
|---|---|---|---|
| Sedan | 4,700 | 5 | 272, in 1 draw |
| Sports | 4,841 | 5 | 272, in 1 draw |
| Gold VIP | 4,991 | 5 | 272, in 1 draw |

Pictures, new next to old: `docs/asset-remake/img/cars-*.jpg` (start with `sedan-new/old`, `vip-new/old`, `game-*`).

## What was built
- **Split**: old code in `cars/legacy.js` (only its three import paths changed), `cars.js` is a facade with the same exports.
- **Kit** (`src/models/cars/kit-*.js`): mesh builder, one shared glossy material, lofted bodies, wheels in five rim designs,
  fittings, surface sampler, interior and engine bay, damage, effects, motion. A new type is one file in `cars/types/`.
- **Pilots**: sedan, sports, gold VIP with crown. All five problems, tyre stories, shine, towing, hazard lamps.
- **Motion**: steering up to 32 degrees, pitch, roll, settling, brake and reversing lamps, doors with a real interior,
  `doorSpot`, `seatSpot`, `setDriver`.
- `preview-cars.html?view=sheet&type=sedan|sports[&vip][&color=hex][&big=0,1][&side=old][&state=js]`: one car, many cameras.

## Checks
- `tools/asset-check` for sedan, sports, sports-gold: one failure each, the shadow budget (3,420 / 3,441 / 3,591). It counts the
  visible mesh. The renderer itself drew 544 shadow triangles in 2 draws for two cars, so 272 each. `leaks` ok.
- `docs/asset-remake/tools/cars-test/run.sh`: smoke, hood, tow, tow2 pass; tyre clearance clear for all 21 types x 17 states.
- New `check-steer.mjs`: both pilots clear in 15 more states (full lock, flat at full lock, braking, open doors and hood).
- `regress.mjs` reports 256 of 256 differences. I did not use it: it compares with a copy older than this branch.

## Seen in the game (430x932)
- Lane with sedan, sports and VIP. The sedan went through the whole loop: driven to the lift, raised, tyre and battery repaired,
  lowered, reversed out, owner picked up, gone. Largest front-wheel step in one frame 3.5 degrees.
- Sedan towed by the truck for 36 m with turns: axle exactly on the hitch, front wheels still, no jitter.

## Not done or not verified
- **Missing town states on the pilots** (task 2): `setStripe`, `setMasked`, `setDirt`, `setFoam`, `setWet`, `setGloss`,
  `setRestore` do nothing. `setColor` recolours the whole car at k = 0.5 instead of sweeping. Until then a sedan or sports car
  shows no dirt, foam or masking in the wash and the paint shop.
- In the game only the sedan was driven, lifted and towed; the sports cars were only seen in the lane. I marked the parts as
  delivered instead of carrying them. Oil, engine and paint repairs were not played.
- No frame rate was measured, on the iPhone or anywhere else.
- Gameplay does not call the doors or the driver yet (the `wiring` task). They were only tested in the preview.
- The driver behind shut windows is a flat silhouette on the glass: right from the game camera, plain close up.

## Decisions
- Wheel centres moved in by 2 to 4 cm and the sports tyre is 2 cm narrower, so the cars fit the 1.5 m box. A flat tyre bulges
  less sideways and its rim sinks 33 % of the radius instead of 38 %.
- `dims.width` keeps the old value, since collision and towing use it. The visible body is about 1.45 m wide.
- The air gap in the wheel arches is 4 cm (was 3), to give the springs room.

## Needed from others
- `lab`: count `geometry.userData.shadowTriangles` when it exists. The stand-in is swapped in by `onBeforeShadow`.
- `lead`: show the user the pilot pictures; add the new `createCar` methods to CONTRACTS.md (not my file).
