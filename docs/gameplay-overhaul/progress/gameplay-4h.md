# G4h: whoever holds the player fast makes room: progress (session `gameplay-room`)

Tools of this session (scratch, /tmp/wb-room): `freeze.sh name` (copy of the code for long runs), `days.sh name seeds until` + `sum.sh name` (whole games, seconds in which somebody is in the customer's car at the player's wheel), `jobs.sh name "jobs" seeds`, `truck.py name`.

## Before (24026a1, ten games of 75 minutes, busy and normal, seeds 11 to 15)
23.1 s in others at the wheel on the lot, up to 1.60 m; the fetched car in `toPickup` 3 times; a wreck set down rolled 0.84 m into the truck 3 times.

## Causes and rules
| What | Cause | Now |
|---|---|---|
| leaving car in the player's car on the exit lane | it brakes too late when they cut in, is 0.35 m in them, and 0.8 s later the net `WayOut` lets the player right through it | a step deeper into what the player steers is not made (`keepOut`) |
| nobody makes room | each only for his own reasons (nose to nose for so long) | `MakeRoom` (room.js) asks whoever is touched after 1.6 s, `giveGround` in cars.js, traffic.js, dispatcher.js |
| car off a lift and player want the same place | both right | the car nudges at 0.5 m/s (`NUDGE`) |
| fetched car | way home along (from the wash: against) the exit lane; still held ground from backing out of a booth, so it never asked | west gate, free strip, `cross.done` then `asks` |
| standstill (normal 11): way round past the mouth of a lift, somebody backs out | `blockT` stands still while the other one waits for a reason | own clock `viaT`; rather over the strip |
| wreck rolls into the truck that set it down | tween at once | waits until no vehicle is in the way (`settles`, project.js) |
| 75 ms in one frame | dispatcher plans the trip at once | one route or sweep a frame (`think`): 39 ms |
