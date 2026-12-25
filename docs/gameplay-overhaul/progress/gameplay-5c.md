# Progress: gameplay, step G5c (pastimes)

**First session, 2026-12-25: small ones and the garage cat are done.** Report: `../reports/gameplay-5c.md`. Then paused on the user's wish: nothing is half-done, fishing and the time trial are not begun. Start with a fresh session.

- [x] Small ones: yard, buildings, special jobs' pay, `PAINT.spawnInterval`, `polishBonus`
- [x] Cat: visits, bowl, acts, walking, save, sounds, checks, pictures, film
- [ ] **Fishing** (next session)
- [ ] **Time trial** (waits for the town's traffic)

## Next: fishing
1. New file `src/game/fishing.js`, numbers `FISHING` in config.js, save `state.fish = { caught: [], bucket }` as a top-level entry like `state.cat` (in `fresh()` and `load()`; it must not hold null or a negative number, the check `saves` refuses both).
2. Props: `createRodRest`, `createFishingRod`, `createFishingLine`, `createFloat`, `createSplashes`, `createBucket`, `createCatch`, `createCatchBoard` (CONTRACTS.md 4a, worked example `src/models/lab/play-fishing.js`). Look for the place on the quay with a heat map of who walks there (method: below).
3. Sounds: `rod-cast`, `float-plop` 0.75 s after it, `float-dip` (`shy: true` for a nibble), `rod-strike`, the loop `reel` every frame with `load`, `fish-out`, `fish-away`, `catch-new`, `catch-gold`, `catch-odd`.
4. No special job during a cast: one more condition beside `ctx.cat?.cosy` in `allowed()` of `specials.js`. A special job must not begin while a fish is on the line, nor the cat's `follow` pull the player's eye: nothing else is needed.
5. The cat takes one fish from the bucket: `S.bowl = true` without paying, or an act of its own in `ACTS` (cat-acts.js).

## Traps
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
