STATUS: DONE

# wiring: the game uses the people's movements

Branch `mc/agent-gameplay-1564524633482209`, with `asset-remake` (e5af58b) merged in. Not pushed. Code at commit 80de4b3; this report is the commit after it.
Film, silent, 36 s, 1.6 MB: `/tmp/wb-assets/wiring.mp4`. Pictures: `../img/wiring-doors.jpg`, `-lift`, `-work`, `-waiting`.

## What is new
- **Doors**: `boarding.js` guessed the handle from the seat. Now `people/doors.js` has hinge, handle and edge of all 21 car types and the tow trucks. Service cars use the type they are built on.
- **In and out by the door** for the player, valets, customers, tow driver, rescued drivers, special drivers. The driver behind the glass is the person who gets in or out. `src/game/getin.js` has all times.
- **Repairs** (`src/game/repair.js`): wheel, drain, fresh oil, battery, engine, paint. The lift comes down for work at the bonnet. A mechanic walks to the front wheel or the side panel only if there is time
  for the way back. The player moves at most 18 cm on the mat. Sparks, oil and paint come from the tool.
- **Customers and crew** (`src/game/moods.js`): phone, coffee, TV, a look at the watch, annoyed, delighted, goodbye; attention, folded arms, applause, radio, high five. Hands pick, hand over, throw away and grab cash.
- **People and moving cars**: they wait for a car that pulls out, hurry, or step aside.
- **Your two points**: the wash roller follows the car. The `popIn` idea would have missed the depot and academy (no `centre`), so the game passes the plot's centre. While the tow shed and the wash popped up,
  their centre moved 0.000 m. Depot and academy use the same line, I did not watch those two.
- **"Soon" sign** from the model; `soon-sign.js` is gone. **One car of each type** is built behind the title screen: the first one then takes 0 to 3 ms instead of 0.1 to 0.3 s.

## Nothing got slower
| | Old | New |
|---|---|---|
| Stepping up to a car until driving | 0.57 s | 0.57 s |
| Player with one lift, repairs in 7 min (5 seeds) | 37.4 | 38.2 |
| Crew, 10 min (10 seeds): cars / jobs / wait in the lane | 81.7 / 203.5 / 14.5 s | 82.2 / 205.6 / 14.4 s |
| Second mechanic to garage complete, idle / active (8 runs) | 6.3 / 3.3 min | 5.7 / 3.5 min |
| Game step per frame, 18 people, median in Node | 0.21 to 0.24 ms | 0.26 to 0.27 ms |

**One thing is slower for the hand: wheel to work mat, 0.97 s instead of about 0.6 s.** The mat lies in front of the nose, and the player now has to go round the lift's post. With the stick at rest they run there by
themselves; the stick takes over at once. I won the time back elsewhere: shorter roll onto the lift (0.40 instead of 0.50 s), a little extra speed for 1.3 s after getting out. The valet walks at 3.85 instead of 3.4 m/s.

## Checks
- Gameplay check: **715 ok, 0 failed, 62 s**. New jobs `peopleDoors` and `peopleWork`.
- `people-test/moves.mjs`: all fine. 288 times in or out of 24 vehicles, also as wrecks. `cuts` passes with seeds 7 to 10; before, all four failed. A speed limit for trunk and arms fixed it.
- `asset-check people --all`: 187 people, 0 failures. Production build works.
- The checks found real hangs that I fixed: a player on the way to a wreck was pulled into a customer's car; somebody just out of a parked car could be pulled back in. 21 project runs with other random numbers: no hang.
- People inside cars, busy garage, 4 minutes: about 33 s before, about 5 s now.

## Seen in the browser (430x932, silent)
Getting in and out, all of one repair, busy garage, lounge, wash, tow truck, a purchase. Five minutes of the garage and the town save as 27 pictures each. **Not done**: five minutes of the early save in the
browser; I watched 16 s there and ran 7 minutes in Node.

## Known flaws
- **The open door's tip cuts through the lift's post** for a moment, because the doors open right beside it. `setDoor(side, open)` in `src/models/cars/build.js` only knows open or shut; if it took a share
  (0.5), I could stop the door before the post. Not my file.
- Customers at the pick-up get in on the kerb side and slide over to the wheel. Walking round the car would have held up the lane.
- Flat tyres show at the rear first, mechanics work at the front wheel: the way to the rear is too long.
- Two cars still drive without a driver, as before: the rescued car from the tow zone to its slot, and the tow truck backing into its shed.
- In the shed only the nose is free, so getting into the tow truck takes about 0.3 s longer than before.

## Not built, not verified
- `pushDoor`: every door in the game opens by itself. `tired`: the game has no closing time. The valet's `bow` and `pointWay` are not used.
- High five was checked in numbers only (4 of 4, hands 5 cm apart). Rescue, dispatcher radio, special drivers and the Spray Bay ran in the checks; I did not look at them.
- No person has played it, and it was not on an iPhone.

## Needed from others
- **Lead**: `CONTRACTS.md` still describes the old hop in and out and the player popping out on the mat.
- **`cars`**: the partly open door above.
