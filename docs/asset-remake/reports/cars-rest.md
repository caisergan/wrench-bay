STATUS: DONE

# cars-rest: the door that stops before the post, and a rule for two-wheelers

Jobs 1 and 2 are done. **Job 3 (menu pictures) is left out on the lead's order**: nothing in `src/ui/pics` has changed.
Branch `mc/agent-cars2-6750244530198184`, not pushed. The code is in the commits before this report. Picture: `../img/rest-door.jpg`.

## 1. A door that opens part of the way
- `setDoor(side, open)` takes `true`, `false` or a share 0..1 of the full angle (cars and tow trucks). It still takes 0.18 s. `CONTRACTS.md` says so.
- **No list of numbers for the lift.** `postsOf(lift)` in `people/doors.js` measures the two posts on the bay's own model, once. `doorShare` in the new `cars/kit-door.js` turns the
  car's real door outline until it would come within 2.5 cm of the post. The gold lifts work the same way, as long as their model has `group` and posts at `bayPostOffsetX` under 1.4.
- `boarding.js` has the option `open`. Beside a post the person now steps into the gap between car and post, takes the handle, and goes round the rear edge of the door frame into the seat.
  Before, they stood behind the post and could not reach the handle. `getin.js` passes the numbers on; the times in `DOOR` are unchanged.
- The doors open to between 38 % (van, compact) and 70 % (gt). Camper, classic and hot rod open fully. Every type leaves a gap of at least 28 cm, so nobody needed another way out.

## 2. Two-wheelers in the bench
Anything with two wheels in line (measured, not declared) must lean into the bend, between 0.3 and 1.5 times the 12 degrees that balance it; its swing limit at dt 0.25 allows for that lean.
The scooter passes. The self-test proves that a car leaning inwards still fails, and so do two-wheelers that lean outwards, not at all, or too far.

## Checks
| Check | Result |
|---|---|
| `moves.mjs lift` (new): 21 types, both sides, car both ways round, in and out, 420 times | 0 failures; door never nearer than 2.5 cm |
| `moves.mjs game` (new, only when named): the running game with a bot, "late" and "town" 500 s each, "garage" 120 s, "late" again 300 s | no door touched a post, nearest 2.0 cm |
| `moves.mjs`, the other parts | all fine |
| `asset-check` cars, town, vip, classics | only `leaks` fails: "geometries pile up" |
| `asset-check` vehicles; people | 0 failures; 0 failures |
| `selftest.mjs` | all passed |
| gameplay `peopleDoors`, `peopleWork`, `garage` | 4, 13 and 14 ok, 0 failed |
| Production build | works, folder removed |

**The `leaks` failure is older than this work**: for `town` the old code gives the same numbers (250, 250, 259). I did not compare the other three groups, and I did not look for the cause.

## Seen in the browser
Sedan, van, limo and supercar on the lift: single moments, close up from two sides and from the game camera's angle. I did not watch it move, and not in the running game. "Before" in the picture is
today's person with the door opened all the way.

## Known flaws
- **The door's lower edge still cuts through the hinge of the lift's arm**, 0.5 to 12.5 cm deep, on 11 of 21 types (worst: supercar). It is hidden under the door from the game camera. The door
  cannot stop before it, there would be no room to get out. The fix is in `src/models/world/lift.js`, which is not mine: make the hinge in `armGeo` lower, so that it ends below 0.21 m (today 0.335 m).
- The head still comes up to 12 cm into the space of the post for a moment (22 cm before), and the cap's brim goes through the door's window on some cars (seen on the van).
- In the test, up to 4.7 cm of the body cuts the rear edge of the door frame (van). My limit there is 5 cm; for the door it is 2 cm, 3 cm for the hasty customer.

## Decisions
- The brief says 22 types; there are 21, plus the tow trucks, which never stand on a lift.
- A door that is turned round half-way now takes the full 0.18 s from there.
- People with less than 0.5 s at the door (valet, customers leaving) start on the door a little sooner and go in a little later, also away from the lift. Total times are the same.

## Needed from others
- **World**: the lower arm hinge above.
- **Lead**: job 3, together with the Platinum Club; then the leak in the cars.

Tools: `cars-test/door-room.mjs` (room per type, arm hinge), `people-test/lift-door.js` (the picture).
