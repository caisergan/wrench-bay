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

# Part 2: setting sail (role gameplay-sail, begun 2026-12-27)
Slots in the browser on 5217: `sail`, `sail2` (preset late + ticket; the clean copy is in localStorage `sail-base`). Tool: `tools/gameplay-check/browser/page-sail.mjs`.
Measured before the start: `nextShop()` with the whole rebuild 29 ms, longest frame after it 27 ms: the town can change in the middle of the picture. The town from a low camera at sea: 118 to 231 draw calls.

## The shots, on paper
The day goes by while he sails: he leaves in the afternoon, the sun sets, his town lights up, mist, and in the morning the next town comes out of it. So the change of town is a night at sea, not a black screen.
| | s | Picture | What it says |
|---|---|---|---|
| 0 | before | game's own camera: the ferry comes (20 s at most), somebody from the crew brings his truck (and a finished classic) through the lane onto the deck, the cat sits on it; he walks up the ramp; barrier, ramp, horn | everything of mine comes along |
| 1 | 0 to 3.5 | the camera sinks from the game's height to above the wheelhouse and looks back over the deck: truck, cat, he at the stern rail, waving; the gap of water grows; people on the square wave | goodbye |
| 2 | 3.5 to 9 | same shot, no cut: the ship turns south and east, so its stern looks along the whole town. The sun sets, sky from gold to violet. One place after the other lights up, in the order in which he bought them, each with a note a step higher; the garage first and strongest | this is all mine |
| 3 | 9 to 13 | the camera lets the ship go, rises: ship small with its wake below, the town a string of lights with their streaks on the water; mist comes | it gets small, he goes on |
| 4 | 13 to 14 | mist all over, the ship's lamps in it; the name of the next town writes itself; behind it `nextShop()` | one night |
| 5 | 0 to 4 | morning, from behind the stern over the ship: bow ahead, he looks forward, the mist opens, the same bay with empty plots; "x3" | something bigger |
| 6 | 4 to 7.5 | at the quay: ramp down, he drives the truck off | arrived |
| 7 | 7.5 to 12 | the garage: the truck comes along the street, stops in the corner where a truck sleeps under a tarpaulin in every new town (lots.js `tow`), he gets out, the tarpaulin is on; the picture is the game's own, the stick is his | mine to begin |
A touch after 2 s skips to the next town's first picture, another one to the garage.
**Honest**: the truck stays his and waits under its tarpaulin until he has a shed; classics wait as before (TOWN.md 4.7). No price changes.
**Save**: `nextShop()` in the middle of the mist saves at once: before it he is in the old town with the ticket, after it at the new garage.

## State: built and committed (merge point), report `../reports/gameplay-4d-2.md`, design as built TOWN.md 4.15
Files: `ferry-board.js` (boarding), `ferry-voyage.js` (voyage: `T`, `MOOD`, camera), `ferry-arrival.js`, `models/world/evening.js`, `ui/voyage.js` + `.css`, `checks/ferry-sail.mjs`. As built the arrival takes 15 s, not 12.
Page tool `page-sail.mjs`: `stage`, `board` (the real way with the stick), `cast` (voyage at once), `moments`, `slow`, `cost`, `film`.
## Traps of part 2
- The page saves when it is left: go to `/package.json` first, then write the slot (with `lastSeen` in the future, or "Welcome back" holds the stick), then load the game.
- The voyage outlives the world: whatever it shows must hang in the ship or in its stage, never in `ctx.root`.
- Aboard the guide must have a goal beside him: from the ship no way leads anywhere, and the search for one took 140 ms.
- `drive()` in traffic.js: a car with two legs that goes aboard must be cut down to its last one first (goAboard writes leg 1).
- Resizing a tab to another view killed it: close it, open a new one.
