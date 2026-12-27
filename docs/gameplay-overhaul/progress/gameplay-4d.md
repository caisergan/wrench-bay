# G4d the ferry: progress (role gameplay-ferry)
Test slot in the browser: `?autoplay&save=ferry&view=mobile` on 5217 (preset late). Receiver 5317. Tool: `tools/gameplay-check/browser/page-ferry.mjs` (`stage`, `cost`, `turn`), plan picture: `page-finds.mjs` `map()`.
**Part 1 is built** (design as built: TOWN.md 4.15). **Part 2 (setting sail) is not begun**; it starts after the lead's word.

**Merge point**: the tip of this branch (2026-12-27). Open with the standard random numbers, not from the ferry's rules: passDriver, streetsKerb, projectGt, offersGarage2, offersLate3 (report).

## Files
`src/game/ferry.js` (the turn, cars, people, camera on the square), `src/game/ferry-way.js` (the way as a table), `src/models/vehicles/ferry-wake.js` (foam), `models/vehicles/ferry.js` (`deck`, `moor`, `update(dt, t, calm, heel, trim)`), `models/world/ferry-terminal.js` (new square, `setNext`, solids),
`FERRY` in config.town.js, hooks: `release()`, `own`, `polite` in traffic.js; `carry`, `person({ extra })` in pedestrians.js; activity `case` (people/*). Checks: `checks/ferry.mjs`.

## Decisions
- Harbour Street is one-way east and the square lies east of East Avenue: cars off the ferry can only leave through the tunnel.
- The square is laid out again: ticket house 1.15 m to the west (the gap to the tunnel was 2 m, no car could turn in), waiting place + timetable at the west edge beside the ramp, own way out for cars at x 52.88, bay north-south at (55.1, 17.95), pad (57.4, 19.2) before the ticket window,
  waiting lane z 21.2 with its barrier at x 53.8. Whoever stands on the pad is in nobody's way.
- The barrier holds the lane of those who wait; whoever comes off turns off before it. So it opens after the last one is off (brief: before).
- Moored sailing boat (38.2, 21.2) moved to x 15.5, green buoy (44.5, 25) to (52.6, 25.7), mooring post (50.85, 20.4) gone (it stood on the ramp).
- The ticket house had no solid walls at all: now it has.

## For part 2 (ideas, nothing built)
- `ferry.skip('quay')` / a flag "wanted" can bring the next one within 20 s after the ticket. Slots on the deck behind the two used ones (x 47.3) are free for his truck; `stow()` puts any body on the deck, `carry` any person. The player himself needs the same as `carry` (his `pos` is a world place everywhere: keep it one).
- The water box (TOWN.water) keeps him off the ship: it needs a hole while he may go aboard. `sail()` / `refreshBoarding()` in town.js still call `nextShop()` at once.
- The world ends: land to x +-124, sea to x +-160, z 127; camera far 140, fog.
## Traps
- One turn costs about 230 s of play: 585 s in Node are about 25 s. `F.skip(part)` clears everybody first.
- Cars see each other only on their rail in steps of 0.4 m: leave 1.25 m between two in the lane or the second never "arrives".
- Whatever is moved on the square: check cars turning (real corners, not only axles) against bay, posts, waiting people, ticket house. Two faults came only with other random numbers.
- A tab that answers nothing to `1+1` is dead: close it, open a new one, sound off first.
