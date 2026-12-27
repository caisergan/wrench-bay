# Progress: G4g, the truck drawn in a car (`gameplay-truck`)

Brief: `../briefs/gameplay-4e.md` part 3 and the lead's message (also the player's customer car on the lot).

## Done
1. **Measurement** `tools/gameplay-check/checks/truck.mjs` with `lib/bodies.mjs`: the outlines as drawn (0.25 to 1.2 m over the road), a thumb that rams, weaves, turns on the spot. Jobs: `truckLaps30/60` (12 laps),
   `truckTow30`, `30b`, `60`, `60b` (ten minutes each, two halves = the twenty minutes), `truckClassic`, `truckTrial`, `truckLot`, `truckLot2`. `SAY=1` prints the numbers, `WHY=1` every shove, `TRACE='from,to from,to'` who is how deep, frame by frame.
2. **`room.js`**: `between` (two boxes with round corners), `shapeOf` (outline of a model, once), `stepDrawn` (a step or a turn as far as there is room). Walls still meet circles, cars the drawn box.
3. **`vehicles.js`, `project-car.js`, `player.js`** step with it; **`towing.js`**: the car on the hook swings out of others or the truck stops (`fits`), the bar of the wheel-lift is part of the truck while it tows.

## Causes found
Two circles with a waist between them; turning after the collision step; the truck's arm (0.42 m) and, while towing, the bar (to 3.4 m behind the middle) unknown to everybody; the wreck pulled through others; `WayOut` driving through whoever it was deep in; one push of up to half a metre in one frame.
