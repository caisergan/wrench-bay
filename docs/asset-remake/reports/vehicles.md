STATUS: DONE

# `vehicles`: tow truck 1 to 3, traffic, ferry

Branch `mc/agent-people-2184531450597340`, last commit: see `git log`. All old models of `vehicles.js` are replaced; the file is now a facade over `src/models/vehicles/*`.
Look first at `img/vehicles-next-to-cars.jpg`, `vehicles-tow.jpg` (levels 1 and 3, new above old), then `vehicles-traffic-1`, `-traffic-2`, `-scooter`, `-ferry`, `-enter`, `-in-game`.

| | Triangles | Draw calls (before) | Shadow triangles (before) |
|---|---|---|---|
| Tow truck 1 / 2 | 6,611 / 6,937 | 11 (11) / 13 (13) | 948 (2,784) / 960 (3,556) |
| Taxi / police | 4,998 / 4,996 | 5 (7) / 5 (6) | 272 (2,100 / 1,524) |
| Delivery / ice cream | 3,976 / 4,856 | 5 (5) | 276 / 348 (1,648 / 1,924) |
| Bus / garbage | 4,608 / 4,824 | 7 (9) / 7 (8) | 340 / 376 (1,692 / 2,320) |
| Scooter / ferry | 2,352 / 4,774 | 3 (3) / 4 (7) | 154 (960) / 460 (3,108) |

## Needs a decision or a fix by others
1. **`people`: one leg disappears when somebody climbs into the truck.** `src/models/people/boarding.js:39`: `step` has no `yaw`, so a thigh-to-foot chain becomes NaN
   in every cab with a high seat, in and out, both sides. Fix: add `yaw: 0` to that object. Tried in a scratch copy: no NaN left, and the shoe stands on
   the truck's step (7 mm above it) at all three levels. I did not change the file, it is not mine. Do it before gameplay uses `enterCar` on the truck.
2. **No gameplay code creates traffic or the ferry.** Only previews and the lab call `createTrafficVehicle`; `createFerry` is also used for a menu picture.
   So neither was seen in the running game, only in `preview-vehicles.html?view=game` (real camera, real town).
3. **`lab`: two checks fail for the scooter, and I left them.** "Leans into the bend, a car rolls outwards" and the 12 cm swing limit (34.7 cm) are rules for cars. A
   two-wheeler must lean inwards or it would fall over. Please exempt the scooter.

## Checks
- `asset-check vehicles`: 10 assets, everything clean but for those two scooter lines; `leaks` level at 151 geometries.
- Full `asset-check` before my last change (lamp lists only, vehicles checked again after it): the other failures are the ten types without a new model, and "all car leaks", known since `cars-town`.
- `cars-test/run.sh`: all passed, after the truck and before the traffic. New `check-hitch.mjs` (it runs with it): the hitch path equals the old formula at all three levels; every car type keeps its
  front axle on the hitch through bends and in reverse; at least 33.6 cm of air between car and tail.
- In the game (level 2): got in, answered a call, hooked a pickup, towed it with turns to 72 degrees (0 mm off the hitch in 4,685 frames), unloaded, parked; the truck backed into its shed.
  My keyboard script got stuck on the way back, so I set the truck down at the drop zone and at the parking bay by hand.

## What is new for gameplay
- Truck: `setDoor`, `doorSpot`, `seatSpot`, `setDriver`, `dims`, `setLoad(0..1 | null)`. The tail sinks by itself when the lift rests at `TOW_BOOM`. The old methods and numbers are unchanged; `level` still says 2 for level 3.
- Level 3 looks like level 2 plus a second exhaust stack, a radio aerial with a pennant and a dome on the roof.
- Police: the service car's own spec, with somebody at the wheel. `setSiren` starts on, as before.
- Bus: `setDoors`. **The door moved** from z 1.45..2.35 to 0.40..1.24 (local -x): the old one stood on the front wheel.
- Scooter: leans into bends, puts a foot down at a standstill.

## Not done or not verified
- **Towing with the rear wheels up**: the brief names it, but neither the game nor `setTowed` can do it. The cradles are wide enough for rear tyres. The salvage yard would need it in `towing.js` and the car kit.
- Wrecks: not towed in the game by me. `asset-check` covers the towed wreck of the cars, and `setTowed` puts it on the same point.
- Level 1 and 3 were not driven in the game, only checked by script and in the preview. Nothing was seen on an iPhone, no frame rate was measured.
- "Script error." without a source shows in the console, as in earlier reports. I did not find its source.
- The baked menu pictures still show the old truck and ferry: bake them again.

## Code
Car kit: **no changes**. `rig.js` keeps lamps, driver and leg poses as index lists of the one body mesh, so they cost no draw call. A new vehicle is one spec, see the head of `rig.js`; `big-kit.js` has the hull without a hood and
the rounded box. Preview: `?view=sheet&ids=...`, `?view=enter&id=tow-1`. Rescue player: `docs/asset-remake/tools/vehicles-test/rescue.js`.
