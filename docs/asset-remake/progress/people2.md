# people, task 2: the full set of movements - progress

Port 5212. Brief `../briefs/people-2.md` plus the additions for special jobs and pastimes. **Done**, report `../reports/people2.md`.

- [x] blending layers in `person.js` (a new action covers the old one, bridge over interruptions, feet step into place)
- [x] work actions with `opts.height`, `workSpot` at real cars
- [x] `enterCar` / `exitCar` (`boarding.js`), step up into a truck cab
- [x] handling things, customers, staff, specials, pastimes (`acts*.js`, `shots.js`, `clips.js`), tools, table `moves.js`
- [x] moods in posture, step and face, heavy load
- [x] checks, tests in `../tools/people-test/`, strips in `../img/people2-*.jpg`, cost

Open: compact, pickup, van and the new tow truck (not made yet when this was written): run `node docs/asset-remake/tools/people-test/moves.mjs car` when they are in. iPhone not measured.

Traps: never hang an extra field on a `THREE.Vector3` (it slowed every vector call down); an action writes its full pose, the layers do the weights; `begin()` must get the person's
proportions, or children kneel through the floor.
