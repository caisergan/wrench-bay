STATUS: HANDOFF

# Role `gameplay`, step G4b, town life: first session

Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` with perf merged in. Design as built: TOWN.md 4.10. What is left, in order: `../progress/gameplay-town.md`.

## Done
- **Oil drops**: a small one every 1.5 to 2.5 m, uneven, gone after 8 to 10 s. The puddle under a standing car stays.
- **Guide**: pin and trail step back while the player fills, does a pit stop, a perfect turn, serves or polishes, and come back 2 s later. Chips and edge pointers stay. On the very first visit the outline on the floor stays, so the lesson is not lost.
- **"stuck: Hook up your wreck"**: not reproduced in 88 runs with other random numbers. One run got stuck at another step: the test player walks straight into a car in the lane. A person walks round it.
- **Traffic**: taxis, delivery vans, scooters, police, ordinary cars, in from one tunnel and out at another. Indicators, brake lights, somebody at every wheel. They stop at the line for people, never in a crossing or a drive,
  go round the player's truck and the bus, let the player out of a drive. Empty street during a test drive, 4 cars at most while towing.
- **Bus** (two get out, one gets in), **ice-cream van** in the lay-by at the park with a queue, **rubbish truck** at the green skip, **taxi** that brings a friend to the lounge.
- **People**: stroll, cross, sit on benches, look at the sea and into windows, wait for the bus, buy ice cream. Two or three wave after a rescue or a finished classic.
- Found on the way and fixed: customers and visitors could block each other for ever at Quick-Fit's exit; a car that breaks down rolled through whoever was in front of it; customers cut the corner into a standing car;
  Quick-Fit's visitor vanished in the picture when the player drove away; gas visitors turned off Main Street from the wrong lane.

## Numbers
| | Without traffic | With traffic |
|---|---|---|
| Cars a minute at the garage (6 runs of 12 minutes) | 9.43 | 9.42 |
| ... after the last change of the customers' cars (4 runs of 8 minutes) | 9.28 | 9.56 |
| A customer's way from the tunnel to the lane | 13.6 s | 13.6 s |

| View | Draw calls, old game | Now, with traffic and people |
|---|---|---|
| Harbour | 534 | 179 |
| Street corner | 305 | 75 |

All 14 views were measured, the others are between 44 and 173. The new systems need 0.25 ms a frame on average in Node; a frame in the browser was not timed, neither was a phone.

## Checks
@@

## Not done
Shoppers, the driver who fetches a bag and the turning brush at Pump & Go; gulls; ferry; golden wrenches; the film. A filled car was not watched on its way to the garage in the browser.
Not seen in the browser: rubbish truck, taxi with friend, waving, overtaking, the guide stepping back. All of these are only checked in Node.

## Decisions
- `TRAFFIC_TYPES` has a new entry `car` (ordinary people); speed 7 -> 6.4 m/s, one car about every 4 s. New blocks `STOPS`, `PEDESTRIANS.lines` and `spots`, `TRAFFIC.clear`.
- The ice-cream van uses the player's P bay at the park and leaves as soon as the player is at a wheel.
- `cars.js` (customers): they look round the corner before they turn, and a queue behind a crossing is no deadlock any more.
- Changed old checks, please look: `lib/people.mjs` ignores people of the town whom nobody sees, `traffic.mjs` runs without the ordinary traffic, `drive.mjs` does not count strollers as people left behind.
- Tolerances in the new checks: a customer's car may touch a traffic car by up to 0.5 m at a corner, standing on a crossing counts from 3 s.
