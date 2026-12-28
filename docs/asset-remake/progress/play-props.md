# play-props: progress

**Both halves are done, checked and committed.** Report: `../reports/play-props.md`. API: CONTRACTS.md 4a. Nothing is half-done.

## Where things are
| File | What |
|---|---|
| `src/models/play/cat.js`, `cat-body.js`, `cat-poses.js`, `cat-spot.js` | the cat: behaviour and bones; mesh and coats; every pose and the gait; where it lies on a car |
| `src/models/play/fishing.js`, `catches.js` | rod, line, float, splashes, bucket, rest; the 14 catches and their board |
| `src/models/play/trial.js` | arch, start line, ghost car, medals, board (frame, digits and medals come from `wheel.js`) |
| `src/models/play/lathe.js` | turned shapes whose outline runs back inside (bucket, bowl): `Mesher.tube` twists there |
| `src/models/play/dishes.js`, `hose.js`, `flap.js`, `wheel.js` | first half |
| `src/models/lab/play.js`, `play-cat.js`, `play-fishing.js`, `play-trial.js` | set `play` and the scenes |
| `docs/asset-remake/tools/play-test/` | `cat.mjs [states, go, rub, cars:0/2]`, `trial.mjs`, `flaps.mjs`, `wheels.mjs`; in the lab page `sheet.js` (picture), `wall.js` (strip), `film.js` with `receive.py` (film, silent) |

## Traps
- `run.mjs` takes **one** group: `run.mjs play people` stops with code 2.
- The bones of the cat hang flat on its mesh, `solve()` in `cat.js` places them. Measuring its skin in Node needs `group.updateMatrixWorld(true)`; `updateWorldMatrix` leaves the skin at the old place.
- `S.add` in the lab scenes passes the clock as second argument of `update`: use `S.cat` for a cat, else the time counts as its speed. `S.cue(period, when, f)` for moments, comparing times misses them.
- Two whites one shade apart on one plane are a FAIL in `coplanar`. A mesh that is only drawn by its first `update` has to be invisible until then.
