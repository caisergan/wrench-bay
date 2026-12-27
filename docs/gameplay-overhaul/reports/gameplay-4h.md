# G4h: whoever holds the player fast makes room (session `gameplay-room`)

Branch `mc/agent-world-2971029662677688`, merged with `asset-remake` 0c92a12, not pushed. Design as built: TOWN.md 4.10b. Causes and traps: `../progress/gameplay-4h.md`.

**In short**: whoever stands in the player's way backs up, and nobody drives into what the player steers any more. @@SHORT@@

## The one rule
- **`MakeRoom`** (room.js): the stick has been pushed for 1.6 s and the truck, the wreck on its hook, the classic or the customer's car has not got half a metre on (or it wriggles within two metres for 3.5 s): everybody it pushes against is asked. `giveGround` (cars.js, traffic.js, dispatcher.js): two steps back, reversing lamps on, then a moment's patience; whoever stands behind goes first. The waiting line opens at the gap nearest to the player.
- **`intoPlayer` / `keepOut`**: a step that leads deeper into the player's vehicle, wreck or car is not made.
- Who cannot make room (a car backing off its lift) **nudges** the player's car aside at 0.5 m/s, bumper to bumper, never through it.

## Before and after
| | before | now |
|---|---|---|
@@TABLE@@

## Found on the way and repaired
- **The fetched car** drove home along the exit lane, from the wash even against it, and never asked, because it still held ground from backing out of a paint booth. It now comes in by the free strip and asks. A car left in the exit lane itself goes out with the others and round (your `starAlone2`: sets 0 to 4 green).
- **A wreck set down on its place** rolled 0.84 m into the truck that had just set it down (your "special customer parked at (-0.8, 9.7)"). It waits until the truck is out of the way.
- Old standstills that the long games brought up: a way round somebody past the mouth of a lift; a valet whose ground was never free because the next car stood a centimetre beside it; a backed-up car that forgot the way it came.
- The hired driver planned his whole trip in one frame: 75 ms, now 39 ms at most (one route is one piece; splitting it further would be in roads.js).
- Nobody in the street sets off beside somebody who is just driving round him (`passed()`, traffic.js).
- `catComes`: the test's player stood where the cat wants to run; it now steps back as a person would. The limit is unchanged.

## `projectHotrod` on f4b4a66
The test player's clumsiness. It lets go of the stick 2 m beside the hook. From that very spot the truck drives off 10 to 14 m in 1.5 s to the west, east and south; only north is shut, by the wall of the yard. Green here with sets 0 to 4. The test player itself is not repaired.

## Looked at in the page
One silent tab, closed; frame by frame. Valet for the player and customer for a customer (`../pictures/g4h-valet.jpg`, `g4h-customers.jpg`): straight back, smooth, no jerk, nobody turns on the spot. In the truck scene the town car was already swinging out to pass, so **a town car backing up for the truck was not seen**, only measured (`makesRoom`). The reversing lamps are hardly visible from the game camera. A phone or a person at the stick: not tried.

## Checks
New: `makesRoom`, `fetchedHome`; `flowLate1` to `4` also count seconds in others at the wheel.
@@CHECKS@@

## Not done
1. **The customer's car as it is drawn** (part 2 of the brief): not measured, so left as the circle. The version that fits the new rule is in `gameplay-4h-shape.patch` (applies cleanly). To judge it: `truckLot`, `truckLot2`, `flowLate1..4`, `perfectPayLate`, cars finished in 20 minutes.
2. A car whose player has put the phone down is still driven past at walking pace after ten seconds (old rule). Idea: it rolls into the free strip by itself.
3. The limits in `truck.mjs`: see Checks.
@@OPEN@@

Files outside the brief's list: player.js (4 lines), fetch.js, way.js (the exit lane counts as one-way), project.js (the wreck waits), checks cat, stuck, flow, index.
