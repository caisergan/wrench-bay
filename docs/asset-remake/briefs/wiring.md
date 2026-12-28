# Role `wiring`: the game uses the new movements

Port 5217. Read `common.md`, `../reports/people2.md` (all movements, timings, "For `wiring`"), `../../gameplay-overhaul/reports/gameplay-2.md` and `gameplay-5a.md`, then the files you connect. **You own**: `src/game/*` (not `soundscape.js`), `src/core/*`, `src/models/people/*`,
`src/models/special/*`, `tools/gameplay-check/*`, `docs/asset-remake/tools/people-test/*`.

1. **Doors first**: `people-test/moves.mjs` fails since the later cars came in (compact: hand not on the handle, body in the door; one jump of a hand in `cuts`). Fix `boarding.js` for all 22 car types, wrecks and the three tow trucks, then the test covers them all.
2. **Getting in and out** everywhere, instead of shrinking: player, valet, customers, prep tech, drivers, buyer, yard man. The player's way in stays as quick as today (0.45 s, movement starts at once); a queue never waits longer than before.
3. **Work**: each repair its own movement with `workSpot`: tyre at the wheel, drain below, battery / engine / pour at the bonnet (lower the lift as far as it needs), paint touch-up. The player stays on the mat's spot and the mechanic on theirs unless walking there costs no time. Sparks, oil and
   mist come from `workPoint`.
4. **Hands**: pick, put down, hand over, throw away, grab cash, push a door, heavy stacks. **Customers**: wait, look at the watch, annoyed, delighted, goodbye, sofa, TV, coffee, phone. **Crew**: attention, folded arms, applause, radio, high five after a perfect car, tired at closing time. The gestures in `models/special/people.js` give way to
   the ones in `people`.
5. **Small lines others asked for**: `createForSaleSign().setState('soon')` instead of `soon-sign.js`; the wash roller's height (`docs/asset-remake/reports/world-home.md`, once it is there); build one car of each new type and one with a town state behind the title screen, spread over frames.

Rules: nothing gets slower: time per repair, cars per minute and time to garage complete as before (measure with the bots). Cars, lanes, seats and solids stay. Real-world logic: nobody passes through a car, a door or another person; whoever is hidden in a car is really the driver you see. At most 1 ms more per frame with 40 people.
Check: gameplay check, `asset-check people`, people-test, build; then watch five minutes of an early, a late and a town save at 430x932 in strips (`tools/gameplay-check/browser/page-strip.mjs`). One silent film of 40 s in `/tmp/wb-assets/wiring.mp4`, under 6 MB. Hand off after 2 or 3 if the context asks for it.
