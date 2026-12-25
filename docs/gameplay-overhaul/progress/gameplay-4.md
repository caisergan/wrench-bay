# G4 diner, gas station, Quick-Fit: progress

**First session: done** (small ones from G3, common part, the diner with serving and the lunch run). Report: `../reports/gameplay-4.md`, design as built: TOWN.md 4.12.
**Second session: not begun**: Pump & Go, Quick-Fit, economy of all three, film `/tmp/wb-assets/g4.mp4`. Both places are still `soon`. Nothing is half-done.

## What the second session finds ready
| Need | There |
|---|---|
| Till | `createTill(ctx, id)` in `business.js`: `update(dt, live)`, `pay(from)`; works for any id in `BUSINESS` as soon as its `soon` flag is gone |
| Cars | `ctx.traffic.visit(id, { look, onStop, onGone })`, `car.go()`, `car.stopped`, `car.engine`, `car.leg`. Quick-Fit's way out backs off the lift first (`VISITS.quickfit.away`). Dev: `__game.visit('gas')` |
| Solids | `gasSolids(level)`, `quickfitSolids(level)` are in `town.js` (also with the `soon` building of an old save) |
| "Only near, one toy at a time" | the pattern of `diner.js`: `live`, `start` / `stop`, `D.here`, `handT` (staff wait only for a player who is really at it) |
| Guide of a first visit | `diner-guide.js`: `ctx.guide.show(..., rank: RANK.place)` and `ctx.guide.stay(id, on)` with a second and a half of lingering |
| Bots | `lib/diner-bot.mjs`: `createWalker(G).to(x, z)` walks anywhere; `browser/page-diner.mjs`: `save`, `start`, `play`, `labels` for films with bubbles |
| Models | CONTRACTS.md 4a (hose, flap, dial, globe, `setWheel`, stopwatch, mat, outfits, movements) |

## Order for the second session
1. Pump & Go: `src/game/gas.js` (`registerPropertySystem('gas')`), delete `soon`, `levels[1..4].label`. Brief points 2 and 4 of `From its report, for you`: the stop 0.2 to 0.3 m further east, the painted lane with it (`VISITS.gas.path`; ask `trafficGas` again).
2. The exact fill: take the ring's rules out of `turn.js` (`ringFor`, `done`, `lose`) into something both use.
3. Quick-Fit: `src/game/quickfit.js`, its P bay (56, 8.8) lies on the visitors' way: a truck parked there stops them. Move the bay or the way.
4. Economy: `BUSINESS.diner.income` was set by reckoning (12 to 21 minutes pay-back a step), not measured against the garage at each stage. `gas` and `quickfit` still have the old numbers.
5. `row()` for `PROPERTIES.gas.*` and `.quickfit.*` (the full check fails without them), film, pictures, report.

## Traps
- Editing any file reloads the game tab (Vite). Write the save from `/package.json`, and only after that page has really loaded: the old game page saves once more when it is left.
- `queueMicrotask` helpers (`__game.diner`) need an `await 0` after `bootGame`; `__game.rescue` needs 300 ms.
- A step of the guide that is learnt and followed by another in the same moment used to keep the old picture; keys are unique now.
- Mechanics alone do not limit the garage, the valet does (4 lifts, 1.8 occupied): measure cars a minute, not work speed.
- `guideTown`'s limit for a whole search is 1.5 ms now: the unchanged code of G3 needs 1.2 to 1.4 ms on this Mac today.
