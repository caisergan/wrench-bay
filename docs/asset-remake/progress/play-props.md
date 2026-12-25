# play-props: progress

**First half (diner, pumps, pit stop, outfits, movements): done, checked, committed.** Report: `../reports/play-props.md`. API: CONTRACTS.md 4a.
**Second half (cat, fishing, time trial): not begun.** Nothing is half-done.

## Where things are
| File | What |
|---|---|
| `src/models/play/dishes.js` | dishes, tray, diner table |
| `src/models/play/hose.js`, `flap.js` | rope and nozzle; tank flap found on each car's body |
| `src/models/play/wheel.js` | loose wheel, stopwatch board (`digit`, `time`, `BANDS`: use them again for the time trial's board and medals), pit mat |
| `src/models/people/acts-play.js`, `shots-play.js`, `grips.js` | loops, one-shots, ways to hold a load |
| `src/models/lab/play.js` | set `play`: table `PLAY`, helpers `scene`, `person`, `loaded` |
| `docs/asset-remake/tools/play-test/` | `flaps.mjs`, `wheels.mjs` (all cars), `sheet.js` (picture: game camera beside close ups, in the lab page) |

## Next, in this order (brief, numbers 5 to 7)
1. `play/cat.js`: `createCat(coat)`, three coats, `setState(name)` with soft passages, `update(dt, speed)`, `lookAt`; jump up to 1.1 m; coin in the mouth; bowl full / empty. 1,400 triangles, 2 draw calls. Skinned mesh as in `people/mesher.js` + `skeleton.js` (one draw call), collar tag inside it.
   The people's side exists: `petCat` (back 0.24 m high), `feedCat` (bowl 13 cm above the floor, prop `bowl`). Film `/tmp/wb-assets/cat.mp4`, silent, under 4 MB: MediaRecorder on the lab's canvas, then ffmpeg.
2. `play/fishing.js`: rod with `setBend(0..1)`. Today `fishWait`, `fishBite`, `fishPull`, `fishShow` hold a stiff rod (`people/tools.js` `rod`, end at `ROD` 0.98 m, `TIPS.rod`); switch it off with `{ prop: false }` and hang the new one on `sockets.handR` (palm space: +z along the rod). Line: a thin band or a 3-sided tube rewritten per frame as in `hose.js`,
   not thinner than a device pixel. Bobber, ripples, splash (`fx.js` has `splash`), bucket, rest at the quay (`world/harbour.js`), 14 catches, catch board (canvas, grey outline until caught).
3. `play/trial.js`: arch over one lane (highest vehicle: check `trucks.js`, `bus.js`, 2.33 m for the heavy tow truck), ghost car (`car.group` body geometry of any type in one colour, `depthWrite` first pass or a single pass with front faces only, so no inside shows), medals, board.
4. Lab scenes `cat`, `fishing`, `trial`; pictures `img/play-*.jpg` with `sheet.js`; section in CONTRACTS.md 4a; report; one build at the end.

## Traps
- `run.mjs` takes **one** group: `run.mjs play people` stops with code 2 and prints nothing useful through `grep`. Run them one after the other.
- `shots-play.js` may import `grips.js`, `acts-play.js` may not (circle through `acts.js`).
- One-shots low down: keep the feet's channels constant (`bend` in `shots-play.js`), or `moves.mjs feet` reports a glide.
- Two whites one shade apart on one plane are a FAIL in `coplanar`: use the same constant. Cloth over a skirt needs `like` in `skirt()` (outfits.js), else it cuts through when sitting.
- `Sculpt.lathe` blends `colors(y, r)` between its rings: a sharp change of colour needs its own `lathe`.
- A mesh that is only drawn by its first `update` has to be invisible until then (mesh check).
- The Search screenshot of a page taller than 760 px shows the lab behind the sheet: crop with `ffmpeg -vf crop=1240:760:0:0`.
- Read for the second half: DESIGN.md 2 and 3, `play/wheel.js`, `lab/play.js`, `people/mesher.js`, `people/skeleton.js`, `critters.js`. Can be skipped: `gas.js`, `quickfit.js`, `diner.js`, `cars/*`, `person.js` except its `PROPS` table.
