# Role `people2`: the full set of movements

Port 5212. Read `common.md`, `../DESIGN.md` (sections 2, 3, 5), `../reports/people.md`, then `src/models/people/acts.js`, `clips.js`, `gait.js`, `rig.js`, `person.js`.
To see where each movement belongs: `src/game/player.js`, `staff.js`, `owners.js`, `lounge.js`, `paint.js`, `lifts.js`, `rescue-scene.js`, `dispatcher.js` (grep, do not read whole).

**Why**: the user approved the look of the people on 2026-12-24 ("yes"). Now everybody needs movements that fit what they do. The next role, `wiring`, connects them
to the game, so clear names and exact timings matter.

**You own**: `src/models/people/*`, `src/models/characters.js`, `src/models/preview-people.*`.

## Deliverables (new names in `ACTIVITIES` / `ONE_SHOTS`; the existing ones stay)
1. **Work, one per job**: change a tyre (crouched at the wheel, wheel wrench, both hands), drain and pour oil (under the raised car, then the can), battery (leaning into the bay,
   clamps), engine (leaning in, wrench, now and then wiping the forehead), sanding and touching up paint. `opts.height`: where the hands work, because the car stands on the floor
   or 0.9 m up; reach within human limits, step or crouch instead of stretching the arms.
2. **Getting in and out of cars**: `enterCar` / `exitCar` with the door side: pull the handle, turn, sit down, legs in (about 0.45 s for the player, at most 0.8 s for others), and back. It
   gives the root path relative to `doorSpot` and `seatSpot` so gameplay only has to play it. The same for the truck's higher cab.
3. **Handling things**: pick up from a shelf, put down, hand over into a car, throw into the scrap bin, grab cash, carry something heavy (leaning back, short steps), push open a door.
4. **Customers**: wait and look around, check the watch, tap a foot, arms crossed and annoyed, happy when the car is ready, wave goodbye, sip coffee, watch TV seated, sit down and stand up as real
   movements, look at the phone. **Staff**: valet stands straight and bows, painter shakes the can, host points the way, driver on the radio, tired stretch, high five.
5. **Moods** change posture, step and face, readable from the game camera.
6. Every change of movement blends without a snap, also when interrupted half-way.

## Check
`node tools/asset-check/run.mjs people --all`, clean (motion, budgets, hands on tools). Add your one-shots and activities to the lab's list if they do not appear by themselves.
**Watch them move**, not only stills: at normal and at a quarter speed, front, side, back and game camera; if a tool only gives you stills, take strips of 12 frames per movement.
Measure the update time for 40 people before and after: not slower. Pictures as strips, `../img/people2-*.jpg`, 200 KB each at most.
