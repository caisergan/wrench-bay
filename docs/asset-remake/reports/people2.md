STATUS: DONE

# people, task 2: the full set of movements

Branch `mc/agent-people-2184531450597340`, code at commit `1595e32` (this report is the commit after it). The look of the people is unchanged.

## What was built
- **30 loops and 26 one-shots** (23 and 18 of them new; the old names stay), plus getting in and out of cars, sitting down and getting up. Exact timings are in the tables below and in
  code: `createCharacter.MOVES[name]` (`src/models/people/moves.js`).
- **Working height**: `setActivity(name, { height })` = where the hands work, in metres above the floor. The body kneels, bends, stands or goes on its toes; arms are never
  stretched, the hips follow instead. The height may change while it runs (a lift going up).
- **`workSpot(car, job, { wheel | side })`** (new export of `characters.js`): `{ x, z, yaw, height, ok }` read from the car, for every type and lift height.
- **`enterCar(car, { side, onDone })` / `exitCar(...)`**: the person walks up, pulls the handle, ducks in, legs in, door shut, driver set. Uses `doorSpot`, `seatSpot`, `setDoor`, `setDriver`.
  A cab with its seat above 0.75 m gets a step and a grab handle.
- **Sitting down and getting up** are real movements; the feet stay on their spot while the game moves the group onto the seat.
- **Moods** change step, posture and face. **Heavy load**: `setCarrying(true, { heavy: 0..1 })`: leaning back, short steps.
- **Blending**: a new movement covers the old one and only then replaces it, so a tool stays in the hand. Cut-off one-shots are bridged in 0.26 s. Feet change place by stepping.
- New tools in the hand: wheel wrench, oil can, two clamps, sanding block, brush and pot, cup, spray can, fishing rod, trophy, golden wrench, cat bowl.
- Preview: `/src/models/preview-people.html?strip=tyre,sip&n=9` draws any movement as a strip; `strip=enter`, `strip=tyre&car=sedan&y=0.9` with a real car.

## Checks and results
- `node tools/asset-check/run.mjs people --all`: **187 people, 0 failures** (api, budget, fit, coplanar, mesh, motion, leaks). 154 warnings:
  141 for reaching a little over 0.35 m while idle (known from task 1), 8 for the hands of children under a carried stack, 5 for 1 or 2 faces with a turned normal.
- `node docs/asset-remake/tools/people-test/moves.mjs` (new; parts can run side by side), all fine:
  - **cuts**: 3 people for 150 s each, something else started every 0.37 s in the middle of whatever runs. Per frame at 60 fps the trunk moves at most 9.3 cm (my limit 11.8, about 6.5 m/s) and hands and
    feet 21.5 cm (limit 22.7). The first version jumped up to 39 cm here.
  - **feet**: over a whole movement, stepping into the pose and back, a foot glides 7.8 cm at most (`pick`; my limit is 8). Sitting down 0.8 cm, getting up 1.0 cm. Walking 0.6 to 3.6 cm/s in every mood and with a heavy load.
  - **car**: sedan and sports, both sides, in and out, player and others: hand at most 1.5 cm from the handle when the door starts to move, body never in the door, head never through the roof.
  - **work**: both cars, on the floor and at 0.9 m: hands within 5 cm of where the job is.
- **Update time, 40 people, old and new code in one process** (`people-test/cost.mjs`): idle -5 %, walking +1 %, working +1 %, carrying +4 %, sitting -2 %: the same within the noise. It was up to
  21 % slower before I optimised it.
- `vite build` passes.

## Seen in the browser
- Strips of 5 to 12 moments, not moving pictures: the browser tool gives only stills. Most movements from an angle; the tyre change also from the front, side, back and above. Not every movement
  from every side, and nothing at a quarter speed. The numbers above stand in for the speed: nothing jumps, feet do not glide.
- In the game (`save=people2`, late garage): it runs with the new code; 16 people doing different things next to the lane at the game camera; the player got into a sedan and out of it through
  the new functions, played by hand from the console. The console shows "Script error." without a source now and then; I did not find its cause, a known note says the old game does it too.
- **From the game camera the head covers much of what the hands do** when somebody bends forward. The body's sway, the crouch and the tools that stick out do read; small things (clamps, brush) do not.
- Pictures: `../img/people2-work.jpg`, `-customers`, `-gestures`, `-pastimes`, `-car-in`, `-car-out`, `-sofa`. (`fishShow` was changed a little after its picture: the catch hangs further from the face.)

## For `wiring`
- **The group is only moved by `enterCar` / `exitCar`.** They return the seconds; keep calling `update(dt)` and leave `group.position` alone until `onDone`. Then the person is hidden, full size, at the car's middle.
  `leaveCar()` breaks it off. `opts`: `time`, `driver` (colour, `false` = none), `hide: false`, `yaw` (where to look after getting out), `spots` (own `doorSpot` / `seatSpot`).

| | Player | Others | Moments (share of the time) | Where the group moves |
|---|---|---|---|---|
| `enterCar` | 0.45 s | 0.8 s | hand on the handle 0.12, door starts 0.15 (player) / 0.19, in the opening 0.6, seated 0.96 | up to the door (+ the run there if it starts more than 0.5 m away), beside the handle, into the opening, onto the seat while shrinking to 0.64 |
| `exitCar` | 0.5 s | 0.8 s | door starts 0, foot on the ground 0.36, upright 0.6, pushes the door shut 0.74 | the same way back; ends 0.33 m beside the car, behind the door's edge, looking away from it |
| both, cab with a step | x 1.3 | x 1.3 | the inner foot is on the step from 0.5 to 0.68 | as above |
| `setSitting(true)` | 0.6 s | 0.6 s | on the seat at 0.56 s | you move it: 0.45 m straight back while it sits down |
| `setSitting(false)` | 0.55 s | 0.55 s | upright at 0.55 s | it stands 0.38 m ahead of the group; move the group forward, or walk on: it catches up |

- `lounge.js` waits `STAND_T` = 0.3 s before walking off: better 0.55 s. Turn fully before `setSitting(true)` (it now snaps the last 0.2 rad).
- **Lift height**: wheels and drain plug fit a car that is 0.9 m up. Battery, engine and pouring need the bonnet: `workSpot(...).ok` turns false above 0.39 m (pour), 0.41 m (battery) and 0.49 m (engine). Lower the lift for them
  (`setHeight` takes any value) or play `wrench` / `drain` there.
- High five: the other one stands 0.62 m ahead and 0.4 m to the right, face to face, and plays it at the same moment (hands meet at 0.34 s). The catch hangs on `sockets.handL`, other things you hold up on `sockets.handR` with `prop: false`.
- `setGolden(true)`: golden wrench for the streak. `workPoint(out)`: world position where the tool works (sparks, oil, fishing line from the rod's tip). `play(null)` stops a one-shot.
- One-shots with a stack in the arms: `putDown`, `handOver`, `throwBin` move `carryAnchor` along; take the part off at "let go". `pick` uses the right hand only when a stack is there.
- Below 0.5 m of `opts.height` a one-shot takes 1.35 times as long; `play()` returns the real length.

| Loop (`setActivity`) | Cycle s | `height` low / usual / high | Also | For |
|---|---|---|---|---|
| `wrench` | 0.92 | 0.2 / 1 / 1.25 | walk | any bolt, chest high |
| `tyre` | 1.05 | 0.2 / 0.27 / 1.2 | - | wheel nuts with a wheel wrench, both hands |
| `drain` | 1.05 | 0.9 / 1.02 / 1.15 | - | drain plug below the raised car |
| `pour` | 3.6 | 0.5 / 0.72 / 1 | - | fresh oil; it runs from 0.9 to 2.4 s of the cycle |
| `battery` | 2.8 | 0.5 / 0.64 / 1.02 | - | clamps on; they bite at 0.7 and 1.95 s |
| `engine` | 6 | 0.5 / 0.66 / 1.1 | - | wrench in the bay, wipes the forehead at 4.5 s |
| `spray` | 2.99 | 0.35 / 0.97 / 1.25 | - | spray gun; the mist comes from sprayTip |
| `sand` | 4.2 | 0.35 / 0.8 / 1.25 | - | sanding block, a feel with the hand at 3.3 s |
| `touchUp` | 3.4 | 0.35 / 0.8 / 1.25 | - | small brush, dips at 2.7 s |
| `polish` | 1.16 | 0.35 / 0.94 / 1.25 | - | cloth on a panel |
| `shakeCan` | 2.6 | - | walk | painter shakes the spray can, first 2 s |
| `attention` | 6 | - | - | valet on duty, hands behind the back |
| `armsFolded` | 6.4 | - | walk, sit | crew looks on while the boss does it alone |
| `applaud` | 0.62 | - | walk, sit | clapping, a clap every 0.31 s |
| `radio` | 3.2 | - | walk, sit | driver or dispatcher on the radio |
| `wait` | 7.2 | - | walk | patient, looks around |
| `annoyed` | 5.4 | - | walk, sit | arms folded, foot tapping, angry face |
| `sip` | 4.4 | - | walk, sit | coffee; drinks at 1.4 to 2 s |
| `watchTv` | 9.5 | - | sit | on the sofa: laughs at 2.2 s, on the edge of the seat at 6 s |
| `readPhone` | 1.6 | - | walk, sit | looks at the phone |
| `phone` | 6.98 | - | walk, sit | talks on the phone |
| `eat` | 2.3 | - | walk, sit | a sandwich, bite at 0.7 s |
| `wave` | 0.72 | - | walk, sit | waves until stopped |
| `fishWait` | 4.83 | - | - | rod in hand, waiting |
| `fishBite` | 0.57 | - | - | something bites |
| `fishPull` | 1.25 | - | - | pulling it in, heave at 0.5 s |
| `fishShow` | 1.5 | - | - | shows the catch: hang it on sockets.handL |
| `petCat` | 1.35 | 0.18 / 0.24 / 0.35 | - | strokes the cat, hand on its back for 0.9 s |
| `feedCat` | 2.42 | - | - | holds out a bowl 13 cm above the floor |
| `holdUp` | 1.7 | - | - | something won, right hand up; prop 'trophy' (default), 'goldWrench' or false |

| One-shot (`play`) | Length s | Hands touch s | Let go s | `height` | Also | For |
|---|---|---|---|---|---|---|
| `pick` | 0.66 | 0.25 | - | 0.15 / 0.8 / 1.2 | walk | take from a shelf or a pile |
| `putDown` | 0.65 | 0 | 0.32 | 0.2 / 0.5 / 1 | - | set the stack down |
| `handOver` | 0.66 | 0 | 0.28 | 0.6 / 0.95 / 1.2 | - | into the car or over the counter |
| `throwBin` | 0.8 | 0 | 0.4 | - | - | heave into the scrap bin |
| `grabCash` | 0.7 | 0.28 | - | 0.15 / 0.35 / 1 | walk | money off the pile and into the pocket |
| `pushDoor` | 0.95 | 0.17 | 0.66 | - | walk | push a door open and walk on; opts.side 'L' = left hand |
| `checkWatch` | 1.8 | 0.35 | - | - | walk, sit | looks at the watch, sighs |
| `delighted` | 1.7 | - | - | - | - | my car is ready! |
| `goodbye` | 1.9 | - | - | - | walk, sit | big wave |
| `friendlyShrug` | 1.5 | - | - | - | - | maybe next time, with a smile |
| `shrug` | 1 | - | - | - | sit | no idea |
| `salute` | 1.5 | 0.24 | - | - | - | hand to the brow |
| `bow` | 1.5 | - | - | - | - | the valet bows |
| `pointWay` | 2 | 0.6 | - | - | - | this way please; opts.yaw (to the left) or opts.at |
| `pointAt` | 1.6 | 0.32 | - | - | walk | look there: opts.at = world point, or opts.yaw and pitch |
| `lookCloser` | 2.2 | 0.45 | - | 0.25 / 0.4 / 1 | - | a thoughtful look at opts.height; opts.up: from below |
| `highFive` | 1 | 0.34 | - | - | - | two people at the same moment, face to face, each 0.62 m ahead and 0.4 m to the right of the other |
| `tired` | 3 | - | - | - | - | end of a long shift |
| `cast` | 1.15 | - | 0.62 | - | - | throws the line out, over fishWait |
| `cheer` | 0.95 | - | - | - | - | jump with both arms up |
| `nod` | 0.7 | - | - | - | walk, sit | yes |
| `shakeHead` | 0.95 | - | - | - | walk, sit | no |
| `lookAround` | 3.2 | - | - | - | sit | fidget |
| `stretch` | 2.6 | - | - | - | - | fidget |
| `tapFoot` | 1.9 | - | - | - | - | fidget |
| `scratch` | 2.1 | - | - | - | sit | fidget |

No loop or one-shot moves the group. "Hands touch" and "let go" count from the start of `play()` at speed 1. "walk": may run while walking; "sit": also looks right on a seat.

## Decisions and assumptions
- A car's cabin is built for a driver of 0.64 of a person, so people shrink to that on their way through the door (today they shrink to 0.3 in the air).
- `annoyed`, `applaud`, `sip` and others put their own expression on the face; the mood stays what the game set.
- `sitting` takes 0.6 s now instead of about 0.3 s; carrying fades in within 0.2 s.
- Cars that do not have `doorSpot` / `seatSpot` yet (compact, pickup, van, the other old types) use a usual place from their width: the person goes through the shut door there. The same for today's tow truck: with door
  and seat given by hand the climb looks right, but it has no door that opens. Both solve themselves when `cars3` and `vehicles` deliver those functions.

## Not finished, not verified
- compact, pickup and van: not tried, they did not exist here. Run `node docs/asset-remake/tools/people-test/moves.mjs car` after `cars3` is merged; it picks them up by itself.
- "walk" and "sit" in the tables: on a seat I looked at `sip`, `readPhone`, `eat` and `watchTv` only, while walking at none of them; the others are built for it and pass the jump test.
- The jobs under the bonnet were seen on cars with the bonnet shut: in the preview it did not open.
- Not measured on an iPhone. Tools are one draw call each, `battery`, `touchUp` two.
