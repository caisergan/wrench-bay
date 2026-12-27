# G4f: nothing in the street or the garage stands for good (session `gameplay-street`)

**In short**: the four red jobs had one thing in common. Cars had no manners for the moment when two of them block each other: after 2.5 to 6 seconds one drove through the other, and where that was forbidden (garage lot, since G4b) they stood for good. Now they look along their own way, brake in time, keep an order, and back up. Driving through somebody is left only as the very last way out and is counted.

## The four, and what was behind them
| Job | What stood | Cause | Rule now |
|---|---|---|---|
| offersGarage2 | the whole garage, for good | a car on its way round the player's car faced the boss's car that had parked there meanwhile, and never tried again | a way round claims its ground like everybody on the exit lane, and is given up when it is shut |
| offersLate3 | the star's car: no booth ever free | not the clumsy driver: a booth is kept 25 s, and that time ran while all booths were full. **A real player was shut out as well** | the time counts only while a booth is free |
| passDriver | cars through each other at the way in | a car set down by the truck stood first and was last in the line; two that blocked each other drove through; customers followed the truck so closely that the car on its hook had no way out | the line is in the order they stand; two in each other's way back up; the end of the way in is kept free while a car is set down |
| projectGt | taxi and the player's truck, nose to nose | the truck pushed, so it counted as driving (5 m/s on the stick, 0 on the road); and the drive behind the taxi counted as a crossing | who stands is decided by the metres made; the taxi backs up after about four seconds, also when the player does nothing |

Found on the way and repaired the same way: customers stopped 0.85 m inside the car before them in every queue in the street; cars just filled at Pump & Go changed lanes without looking (`streetsKerb`, red since the ferry); customers and town cars squeezed through each other; the hired truck never backed up; rings of three and more; a car set down rolled into the one waiting beside it.

The rules as built: `TOWN.md` 4.10b, "Manners". Details, traps: `../progress/gameplay-4f.md`.

## The watchdog
`nice -n 10 node tools/gameplay-check/watchdog.mjs` (16 jobs, ten sets each). It sees every step of every run: who stands longer than 45 s and who is at the head of that queue, who is in whom and how deep. Red = a check of the job fails, somebody stands over a minute (not behind the player), or somebody is more than half a metre deep or longer than 2 s in somebody in the picture.

**Result, 170 runs (17 jobs x sets 0 to 9) on 288113d: 4 red**, first run of the day for comparison: every job had faults in most sets, `passJams` 9 of 10 red.
| Red | What | |
|---|---|---|
| offersLate2 set 8 | the garage stood **for good**: the player's car had pushed a waiting guest into the lane; the car before their own waited for them, they waited for their own | **repaired** in 94f7a92 (owners.js: whoever is pushed off their waiting place goes back to it); set 8 and set 3 green after it |
| passStops set 3 | Main Street: the rubbish truck pulls back into its lane while the delivery van it has just passed sets off, 0.58 m for 1.7 s, nobody looks | left: the town's long vehicles, needs a rule for whoever is being passed (do not set off beside somebody) |
| townHour2 set 7 | two town cars on Main Street touch at (20, -21), two moments | left, same kind |
| passJams set 5 | a broken-down car comes out of the west tunnel in the same moment as a taxi, 0.85 m for 1.4 s | left: rescue-scene.js clears the tunnel only where nobody looks |

Left are therefore 3 in 170 (1.8 %), all of them brushes for one or two seconds; **nobody stands for good in any of them**. That is above the one in a hundred of the brief.
`forced` (driving through somebody as the last way out, in the picture): **never used** in 170 runs.
Not red, but in the table: out of the picture, club entrance against wash exit and the valet's crossing at the club, 0.4 to 0.9 m for a second.
