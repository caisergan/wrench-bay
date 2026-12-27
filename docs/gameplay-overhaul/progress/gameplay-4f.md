# G4f: nothing stands for good: progress (session `gameplay-street`)

## Tools
- `tools/gameplay-check/watchdog.mjs`: the wide net (16 jobs, ten sets, one table). `lib/watch.mjs` looks at every step: who stands longer than 45 s and who is at the head of the queue, who is deeper than 0.35 m in whom. `--why` prints everybody near a fault.
- `PROBE=from,to,x,z` (or `from,to,player`), `EVERY=` (half seconds), `WIDE=` (m) with `WATCH=1 SEED=n node tools/gameplay-check/run.mjs --job <job>` prints what everybody at a place is doing.

## Part 1: causes found and the rules
| Red | Cause | Rule |
|---|---|---|
| all | in the street a customer braked for the queue too late: 1.95 m from the next one's middle, 0.85 m inside them | brake in time everywhere, not only on the lot (`findBlocker`, cars.js) |
| offersGarage2 | a car on its way round the player's car (`goRound`) stood for good before the boss's car that had parked there meanwhile | a way round that is shut is given up after 1.5 s: back to the lane, look again (`drive`, cars.js) |
| offersLate3 | the star's car: a booth is kept 25 s, and that time ran while all booths were full; then the crew took every free one: a person never got in either | the time counts only while a booth is free (one line in special-star.js) |
| projectGt | the taxi never backed up: a wedged truck has the `speed` the stick asks for (5 m/s), so it "drove"; and the drive behind the taxi counted as a crossing | who stands is decided by the metres really made (`pace`, passing.js); a drive is no crossing (`canBack`, traffic.js) |
| passDriver | see below | |
