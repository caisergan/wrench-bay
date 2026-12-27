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
| passDriver | the wreck set down at the front of the line got the last place in it: cars that stood behind it had to get through it; two that blocked each other drove through each other after 2.5 s; the hired truck's wreck rolled into a car that stood in the way in | the four rules below |

## The rules (cars.js unless named)
1. **Everybody looks along his own way**, round the bends too, by real shapes (`onWay`), and brakes in time. Nobody gets deeper into anybody by himself.
2. **The line is in the order in which they stand** (`sys.order`): whoever is further on comes first, also when he was set down by the truck or comes from Pump & Go.
3. **Two in each other's way**: past each other where there is real room (`roomFor`), else the later one, or whoever has room behind, backs up two steps (`roomAgain`, `askBack` through the queue). The same between a customer and a town car (the town car first).
   Driving through is the last way out only: after 12 s where nobody looks, after a minute in the picture; counted in `ctx.forced` (the watchdog reports it as `forced`).
4. **A way round claims its ground** on the exit lane like everybody who crosses it (`cross.round`, crossing.js), and is given up when it is shut.
5. **Who goes first at a drive**: whoever turns in goes before whoever comes out, also when both wait for the same gap (`turnsAcross`, passing.js); decided by the time they need, not by metres. The town's cars let the boss's customer (`offerIn`) turn in like any other.
6. **Who stands is decided by the metres really made** (`pace`), never by the stick.
7. **The end of the way in is kept free** while a truck comes in with a car on its hook, until that car is in the line (`sys.look`, `setDown`, cars.js).
8. **The hired truck** backs up 3 m and waits 3 s when whoever holds it waits for it (`TruckDriver.step`, dispatcher.js). Rings: `waitsFor` (passing.js).
Lines in files of others: special-star.js (1, the booth's time), rescue.js (`wayClear`: a car with its nose in the way of the wreck is asked to back up; `offerIn` counts as moving).

## Traps
- `WORKERS` / two processes: run long nets on a frozen copy (`cp -R src tools package.json` to /tmp, node_modules as a link), or edits get into half of the runs.
- Whoever has claimed ground (`cross.rounds`) must not wait for those who only ask (`cross.rest`): ring at once.
- `roomFor` for both at the same moment = both go = into each other. One of the two.
- A car that `asks` (specials.js) does not call `drive`: backing up has to be called there too.

## Where this stands
All parts committed, `asset-remake` merged in. Next steps = "Open" in `../reports/gameplay-4f.md`, first the fetched car (`fetch.js`). Read for it: `crossing.js`, `mayGo` / `roomAgain` / `onWay` / `clearRoad` in cars.js; the rest can be skipped.
Trace a fault: `watchdog.mjs <job> --sets n --why`, then `PROBE=from,to,x,z WATCH=1 SEED=n node --no-warnings tools/gameplay-check/run.mjs --job <job>`.
