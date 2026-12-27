# Progress: G4g, the truck drawn in a car (`gameplay-truck`)

Brief: `../briefs/gameplay-4e.md` part 3 and the lead's message (also the player's customer car on the lot). Design as built: TOWN.md 4.4 and 4.5. Numbers: `../reports/gameplay-4g.md`.

## Done
1. **Measurement**: `tools/gameplay-check/checks/truck.mjs`, `lib/bodies.mjs` (outlines as drawn, 0.25 to 1.2 m over the road; an open door, a lid, a hose do not count). The thumb rams, weaves, turns on the spot and sees nobody.
   `truckLaps30/60` (12 laps), `truckTow30`, `30b`, `60`, `60b` (ten minutes each), `truckClassic`, `truckTrial`, `truckLot`, `truckLot2`. `SAY=1` prints the numbers, `WHY=1` every shove, `TRACE='from,to from,to'` who is how deep frame by frame (`ALL=1`: also when nobody is).
   Every bump says whose steps led deeper ("by it", "by them") and `SHUT IN` when a net was at work.
2. **`room.js`**: `between` (two boxes with round corners), `shapeOf`, `looksOf` (outline of a model, once), `stepBody(..., own)`, `stepDrawn` (a step or a turn as far as there is room, along whoever is in front), `slim`, `intoPlayer` (for cars.js and traffic.js, nobody asks it yet).
3. **`vehicles.js`** (`collide`, `turnTo`, `feelHeld`), **`project-car.js`**, **`player.js`** (`body.turn`), **`towing.js`** (`solve`, `fits`, `truckShapes`).

## Causes
Two circles with a waist between them; turning after the collision step; the truck's arm (0.42 m) and, while towing, the bar of the wheel-lift (to 3.4 m behind the middle) unknown to everybody; the car on the hook pulled through others; `WayOut` driving through whoever it was deep in; steps of up to half a metre in one frame.

## Next (not mine)
`../reports/gameplay-4g-street.patch`: cars.js and traffic.js ask `intoPlayer`, so nobody drives into the truck (measured, see the report).

## Traps
- "Not deeper than before" must be strict (2e-4 m a frame): 1.5 mm a frame are half a metre in a few seconds.
- A wall that wins against a car pushes the body into the car: `stepBody.short` says so, then the step is halved.
- Every net that lets the vehicle through somebody must wait longer than a thumb needs to try another way (2.2 s in the check), and must never be there only for the truck's own comfort: 1.6 s made it drive 4 s through a customer.
- The step without any net stands still for good on the lot: two cars nose to nose in an alley of 3.1 m (`truckLot` stood 11 minutes).
- `wayOut*` allows 4 s to get out and 8 s for two metres: nets must fit into that.
- Taking the vehicle along with whoever drives into it only while the stick is pushed: a car left standing was pushed 50 m.

## The customer's car on the lot: tried and taken back
As the drawn box (four roundings, with a fallback to the circle after 5 and after 3 s) it blocked the lot for minutes in 4 of about 25 runs; see the report. `player.js` has only `body.turn`. The tried versions are in the history of `player.js`.
