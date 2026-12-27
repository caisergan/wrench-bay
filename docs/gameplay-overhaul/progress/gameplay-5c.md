# Progress: gameplay, step G5c (pastimes)

**First session, 2026-12-25: small ones and the garage cat are done.** Report: `../reports/gameplay-5c.md`. Then paused on the user's wish: nothing is half-done, fishing and the time trial are not begun. Start with a fresh session.

- [x] Small ones: yard, buildings, special jobs' pay, `PAINT.spawnInterval`, `polishBonus`
- [x] Cat: visits, bowl, acts, walking, save, sounds, checks, pictures, film
- [x] **Fishing** (second session)
- [ ] **Time trial**: built, checks green, seen and driven; film, pictures and a few looks open (hand-off below)

## Second session, 2026-12-26: the cat's near miss, fishing. Report: `../reports/gameplay-5c-2.md`
Fishing is done and documented in TOWN.md 4.20. Nothing is half-done. Open for a person: is it still fun on the third day, and how do sound and vibration feel (tabs are silent).

### STOPPED by the user on 2026-12-26, 18:33, while the last comparison ran (note by the lead)
Everything is committed (9b16a95). Fishing is playable and filmed. Open before it can be merged:
- The report still has gaps: `@@CAT@@`, `@@FULL@@`, `@@PAY@@`, `@@SUITE@@`, `@@STREETS@@`, `@@GUIDE@@`.
- Whole suite: 896 ok, 2 failed: `catWorth` (said to be repaired since: run it again) and `passDriver` (street, 5 stuck behind the tow truck, default random numbers; the other agent changes exactly this: check it after the merge).
- Other random numbers (`/tmp/wb-final.txt`, cut off): `catBusy` seed 7: one frame under the player's car (191.7 s, cat 5.1, 3.4, car 6.1, 3.6); `catLate` seeds 5 and 8: only two things done in 6 minutes (rest 344 s); `fishGood` seed 0: 14/15, times per kind.
- `streets1`, `streetsParks` fail now and then with other random numbers, before fishing as well (3 of 5 sets before, 2 of 5 after).

### DONE after the merge, 2026-12-27: no gate where other cars drive, cars wait before the corner. First section of `../reports/gameplay-5c-3.md`
Try-outs in `/tmp/wb-snap` (may be gone): `corners.mjs` (who drives where, a grid of 0.25 m; who meets cones; depth of bumps), `bumps.mjs` (lap against ordinary driving).

### DONE, 2026-12-27: the time trial is finished, waits to be merged. Report: `../reports/gameplay-5c-3.md`
All five points of the hand-off below are done (looks, people on the pavement, frame rate, film, checks). Open: a person's laps, a phone's frame rate, the whole suite on the merged state.
Traps found: the checks' stand-in camera must follow the car (`G.engine.camTarget.set`), else people far from 0, 0 only slide and never step; `V.vx`, `V.vz` contain whatever pushed the car, take speed and yaw instead; `Walker.giveWay` shoves people sideways into the road; a page tab restarts by itself when memory is short, so measure in short runs.

### HAND-OFF, 2026-12-27, 05:15 (context 55 %): the time trial has been seen and driven, film and last looks are open
**Seen in the game and good**: start (arch, box, lamps, line, board now on the south side by the line), arrows into the gates, bends, the ghost (blue glass, road and gates show through), a cone flying the way it is hit, the camera (car 62 against 75 px in ordinary driving), lap time over the roof, prize after it, truck and Gran Corsa.
**Changed because of what was seen**: trees, lamp and bin away before the start (`TOWN.trialStart`, `keep.js`, one lantern in `street-life.js`), gates off the pavement (`lat` 0.6 / -0.8, width 2.7), yellow arrows, shove (`pace.kick`), guide pin and hint pill hidden during a lap, no lane help during a lap, street cleared from 18 m on, less dust, medal times.
**Driven with a finger on the glass** (real pointer events, 0.27 s late, sees only what is in the picture, from the third lap on it knows the way and is 0.15 s late: my assumption of learning), seven laps each, before the last change of the medal times:
Gran Corsa 25.2 23.4 21.9 21.6 21.5 21.3 22.4 | second truck 20.9 22.4 19.3 18.0 18.2 19.1 19.6 | first truck 24.7 24.8 24.3 23.5 23.2 23.4 23.0. Once people walked into the truck's side on the quay (x -5, z 15: it drove half on the pavement).
**Next, in this order**
1. Not looked at since the last edits: confetti ahead of the car after a gold or a record, the lighter dust at full pace, the street really empty at the start (a car rolled over a cone before `traffic: 0`), an overtaking on Harbor Street as a sheet, silver and gold tags.
2. Frame rate: 40.8 a second with 38 long frames in a tab in the background, 272 draw calls, 223,000 triangles at most; 59 a second standing. Compare with ordinary driving on the same way before judging it.
3. Film: `page-trial.mjs`, `await q.stage(5314)`, then `q.film(ps, 'arrive' | 'lights' | 'lap' | 'harbor' | 'line' | 'second')`, `q.ready('gt')` + `'classic'`; never run yet. Then pictures `g5c-trial-*.jpg`, report (`../reports/gameplay-5c-3.md` still has the state before the looks), `STATUS: MERGE POINT`.
**Traps in the page**: saves are ready in `127.0.0.1:5214`: `?autoplay&save=trial1x` (first truck), `save=trial2` (second truck, three classics). An edit of a source file reloads the page: never edit while something runs. With the clock held (`stage`) a long `await` in one call may come back as null or an error although it ran: start it without await, sleep, read a `window` variable. `performance.getEntriesByType('resource')` is full after a while: use `q.rules()`. One tab died once; a new one was fine. Sheets that are worth seeing: `/tmp/wb-assets/g5c-trial/` (start2, run3, bend3, ghost4, cone6, gt7, side7).

### Third session, part 2: the time trial. Report: `../reports/gameplay-5c-3.md`, how it works: TOWN.md 4.21
Done: rules (`trial-lap.js`), scene (`trial.js`), save, sounds, learning without text, five checks, page script. **Next, in this order**: the eight looks listed in the report (needs a game tab), tune `TRIAL.look`, `.medals`, `.pace` by hand-driven laps, film, pictures, then `STATUS: DONE`.
Traps: customers' cars drive in on Harbor Street's OUTER lane and out on the inner one; `rightOfWay` brakes the car in front of you; `V.slowK` is the only handle on a vehicle's speed (0 holds it); after `V.speed = 0` in a check the drive state still rolls for a second (wait before you put it somewhere); the engine's camera trails by v / 5 metres, `look()` adds that.
Try-out: `/tmp/wb-snap/laps.mjs <seed> <laps> '{}' '{"see":15,"lag":0.24,"slip":0.1}'` prints lap times in the town, where steps are lost, who is under the wheels (`LV=1` first truck).

### Third session, 2026-12-27: closing the fishing, held up by the disk (under 3 GB free for over half an hour)
Done: cat repaired (four faults, see report), `catBusy`, `catLate`, `catCrew` 30 of 30 on seeds 0 to 9; `catWorth` green on seeds 0 to 6; the fishing jobs and `catComes` green on seeds 4 to 6 (0 to 3 were run in the session before). `fishGood` 14/15 was no failure: `LONG=1` printed its times as one, now it only prints.
Whole suite in seven parts on a snapshot of the final code (`/tmp/wb-snap/now`): part 3 has 153 ok, 2 failed (`passDriver`, `streets1`: street, not ours), part 4 has 160 ok, 0 failed. Streets on this branch, seeds 0 to 3: `streets1` red on 0 and 2, `streetsParks` and `passDriver` red on 0, the other eight runs green.
**Left before the merge**, one after the other, each a few minutes, refuses to start under 3 GB: `zsh /tmp/wb-snap/all.sh s1`, `s2`, `s5`, `s6`, `s7` (suite), `b0`, `b4`, `n4` (streets before and now), `g` (guideTown alone). Then `@@SUITE@@`, `@@STREETS@@`, `@@GUIDE@@` in the report, a production build, commit, `STATUS: MERGE POINT`.
If `/tmp/wb-snap` is gone: `git archive HEAD src tools package.json | tar x -C <dir>` and a link to node_modules, the same with 31824c3 for "before".

## Next: the time trial (what fishing taught, and where the pieces are)
1. **Pieces**: models `createTrialArch`, `createStartLine`, `createGhostCar`, `createMedal`, `createTrialBoard` (CONTRACTS.md 4a, example `src/models/lab/play-trial.js`). Streets: `ctx.streets.calm(id, n)` thins the traffic out while something runs
   (made for this), `rightOfWay(ctx, car)` in `special-road.js` lets whoever is still there give way, gates and lines of the test drive in `special-drive.js`, cars pass a slow truck by themselves (`passing.js`).
2. **Split it as fishing is split**: the rules without any drawing in a file of its own (`fish-fight.js`: lap, gates, times, medals), so that a check plays hundreds of laps in seconds; the scene beside it.
3. **Learning without words**: `ui.nudge('pull' | 'let' | null)` draws a stick that shows the thumb what to do; add a kind in `nudge.js` + `ui.css`. `ui.calm(true)` hides the pointers at the edges while something runs.
4. **Begin and end**: it begins when somebody *stops*, never when somebody drives through; every phase needs its way out. `fishLeave` in `checks/fish.mjs` is the pattern: leave in every phase, pass by, hands full.
5. **Save**: one top-level entry in `fresh()` and `load()`, no null, no negative number, every sub-object merged by itself.
6. **Money**: `catchPay` hangs on `rewardFor` of the special jobs, so it grows with the town without feeding itself (`addCash(..., { gift: true })`). A medal's daily prize can do the same.
7. **Look at it with the clock in your hands**: `page-fish.mjs` `stage(port)`, `sheet(...)` and `page-strip.mjs` (own port: `window.__shotPort`). Every fault that mattered was seen there and in no check: the rod that pointed at the camera, fish flying back to the box from
   the street, the cat that sat outside the picture.

## Traps
- **Any new `Math.random()` in a system changes the dice of all jobs with the fixed seed**: `streets1`, `streetsParks`, `passDriver` failed after fishing came in without having anything to do with it. Compare with the old state on several seeds before you look for the fault in your own work.
- The stand-in camera of the checks (`lib/stub-engine.mjs`) stands still at 0, 0: whatever asks "is it in the picture" needs `camTarget.set(...)` in the check. A new export of `engine.js` needs its stand-in there too.
- `ctx.near` reaches much further than the picture of a phone (12 m to each side, the picture has about 6): for "does the player see it" use `inView` in `cat.js`.
- `G.game.rebuild()` makes a new player: never keep `G.ctx.player` over a reload in a check.
- An overloaded Mac (load 20 to 60) makes the page stall for seconds: a real-time play test then shows misses that are none.
- **Look at it in the page.** The Node checks were green while the cat lay in an open engine bay and the bowl stood behind the hall's pillar, where the camera never sees it. North of z 1.2 the pillars at x +-9.4 hide about 1.5 m.
- Vite adds `?t=` to a module after an edit: `import('/src/core/input.js')` is then a second copy. Use the `url()` helper (page-cat.mjs, page-bot.mjs).
- `_v` as return value and as scratch in the same expression: the target moved under the cat. Return new vectors from callbacks.
- UI labels are pooled: whatever is added to `label.el` has to be taken off again before `remove()`.
- The front of the lane is empty or taken within 1.4 s in a running garage, and the lane is nearly always full: anything that wants a parked customer's car has to claim it.
- Standing still in the exit lane (z 3) or on lifts is no place for a scene: cars push the player away. Quiet: x 5 to 9, z 9 to 10.5.
- Measure while you work on: `rsync` src and tools to `/tmp/wb-snap/<name>`, link node_modules, run there. Every fork reads the source anew.
- Other random numbers: a small script that seeds `Math.random` and calls a job of `checks/cat.mjs` ran the cat with 12 to 15 seeds; the fixed seed of `run.mjs` alone hid half of the faults.

- `guideTown` measures milliseconds: run it alone on a quiet Mac.
- `tools/balance` bot: it drives to its wreck with a rescued car on the hook and then waits for ever (`project stuck` in the notes). Worth a condition in `lib/player.mjs` before the next curve.

## Decisions
- No file of the other gameplay role was touched and none needs a line for the cat: `car.claim = 'cat'` keeps valet and player away, `car.maxSpeed = 0` keeps the car from rolling up.
- The cat walks to a person, never through one; a person who stands still is gone round, one who walks is let past.
