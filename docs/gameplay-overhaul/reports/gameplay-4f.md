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

RESULTS
