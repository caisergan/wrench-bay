# Role `cars-rest`: the small rest of the cars, and the menu pictures

Port 5211. Read `common.md`, `../reports/wiring.md` (known flaws), `src/ui/pics/README.md`. Three small jobs, one after the other, a commit for each.

1. **A door that opens part of the way.** In the garage the open door's tip cuts through the lift's post for a moment. `setDoor(side, open)` in `src/models/cars/build.js` and `src/models/vehicles/rig.js` takes `true / false`; let it also take a share 0..1. `boarding.js` (`src/models/people/`)
   gets an option for it, the hand stays on the handle, and the body still fits through (`docs/asset-remake/tools/people-test/moves.mjs` measures it). In `src/game/getin.js` find the share from the real distance between hinge and post when a car stands on a lift (all four garage lifts, gold lift later: use the
   lift's own measures, no list of numbers). If a car type leaves too little room to get out, let the person slide out sideways rather than let metal pass through metal. All 22 types, both sides. Only these lines of `getin.js` are yours: another agent works in `src/game` at the same time.
   Look at it: sedan, van, limo and supercar on a lift, close up, door open, in and out.
2. **The bench's two false alarms**: the scooter fails two `motion` checks that are written for cars (it must lean inwards). Give two-wheelers their own rule: they must lean **into** the bend, and prove that the check still catches a car that does.
3. **Menu pictures.** All models are new, the pictures in the menus are not. In `src/ui/pics/shots.js` take the `wait` out of the building, booth and ferry lines and look at every one in `studio.html`: a building must be recognisable at 84 px by its big idea, seen from the front and a little from above, all in the same light and size.
   Choose angle and crop for each. Then bake **all** pictures (`node src/ui/pics/bake.mjs http://127.0.0.1:5211`, open the printed link once) and look at each menu that shows them in the game (garage upgrades, map, showroom, salvage yard, Spray Bay). Cars and people changed as well: compare old and new, fix the shots that look worse.
   Size of all pictures together at most 1.4 MB. The Platinum Club is being built right now by another agent: leave its line out and say how to bake it alone.

**You own**: `src/models/cars/*`, `src/models/vehicles/*`, `src/models/people/boarding.js` and `doors.js`, `src/ui/pics/*`, `tools/asset-check/checks/*` for point 2, the door lines in `src/game/getin.js`, `CONTRACTS.md` lines for `setDoor`.

## Check
`node tools/asset-check/run.mjs --type <all cars>` and `people`, `selftest.mjs`, `people-test/moves.mjs`, `tools/gameplay-check/run.mjs peopleDoors peopleWork garage` and a build, side by side. Pictures: `../img/rest-door.jpg` (before | after on the lift) and `../img/rest-menu-pics.jpg`.

## Session `pics` (lead, 2026-12-25): job 3 only
Jobs 1 and 2 are integrated. All buildings, the ferry, the Platinum Club and the new Flame Rod are in. So: **all** menu pictures, the club too (`shots.js` gets a line for it, and the menu entry that shows it uses it instead of the icon). The Flame Rod's picture with burning flames (`hotrod.webp`) is already good: keep its look.
Refined is the word of the user this day: calm background, one light, the thing large and centred, no heavy outlines, readable at 84 px. Look at the sheet of all pictures together before you bake: does it look like one family?
The town map (`src/ui/panels-town.js`) draws the streets and lots itself: check that it still matches the new streets and lots (boxes of the back lane are gone, bus stop on Main Street at x 9.5), and correct colours only if they no longer fit.
Port 5211. Two agents work at once on this Mac, memory and disk are short: one tab, closed after each look.
