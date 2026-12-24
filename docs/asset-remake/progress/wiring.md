# wiring: progress (finished, see ../reports/wiring.md)

| Part | State |
|---|---|
| 1 Doors: 21 car types, wrecks, three tow trucks (`people/doors.js`, `boarding.js`), tests for all | done, tested |
| 2 In and out by the door: player, valets, customers, tow driver, rescue, special drivers, buyer, yard man | done, tested, seen |
| 3 A movement for every job, lift comes down for the bonnet, sparks / oil / paint from `workPoint` | done, tested, seen |
| 4 Hands, customers' pastimes and moods, crew poses, high five | done, tested; not every gesture seen |
| 5 "Soon" sign, wash roller, buildings pop in place, cars built behind the title | done, seen |

Traps for whoever goes on:
- While `ch.boarding` only `ch.update(dt)` may run, every frame, also far from the camera: it moves the person. Anything that skips updates for far people hangs them in a door.
- The front doors open right between a lift's posts: `POST` in `getin.js` keeps the body behind the post.
- Speed is balanced: valet pace, door times, roll onto the bay and the short run after getting out belong together. Measure with several seeds and count jobs, not cars.
- `player.enterDelay`: the early start at a door must stay strict, else people on their way somewhere are pulled into customers' cars.
