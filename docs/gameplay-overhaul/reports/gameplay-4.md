# Role `gameplay`, step G4, first session: common part, The Greasy Spoon, lunch run

Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` (play-props, first half) merged in. Design as built: TOWN.md 4.12. Next session: `../progress/gameplay-4.md`.
Film `/tmp/wb-assets/g4-diner.mp4` (38 s, 3.7 MB, silent), pictures `../pictures/g4-serve.jpg`, `g4-level5.jpg`, `g4-lunch.jpg`.

## Small ones from the look at G3
- **Label over the stars**: a pay pad's tag moves up to 46 px out from under any job bubble, or steps back while the car is there. For all places. Seen at the club.
- **Rescue call and first visit**: the steps of the place you are in go before the call, also in the pauses between two steps; the call keeps chip and pointer. Club and diner. New check `clubGuide`.
- **Trail cuts a corner**: near the player it is now measured, not read from the grid. Ten of ten seeds clean (before: 6 of 12 failed). The check no longer starts in pockets nobody can walk to.
- Found on the way: a guide step that ended and was followed by another in the same moment kept the old picture. Fixed for all.

## What the player gets
- **The diner is for sale.** Guests come in pairs, wait on the pavement, sit, think of a burger, pie or shake, eat, pay, leave their plates. Waitresses serve and clear, slowly and always.
- **Carry plates**: plates hop onto a tray, each guest gets the one with their picture as you walk past. A tip each; four in one go and everybody claps. Works from level 1 (two tables on the pavement).
- **Lunch run**: three boxes, seven seconds on foot to the crew table; one after the other they eat, then work faster with a steaming cup over their heads.
- Five levels: terrace, second waitress, milkshake car, roof terrace with a third waitress.
- The parasols over the served tables are gone; the terrace can be walked on.
- **Common**: till with heap, offline fill, visitors' cars (`traffic.js`), solids of all three places, whoever stands in the way of something new is moved aside.

## Numbers (town stage, fame 8)
| Level | Price | Earns a minute | Pays itself back | Seats | Meals a minute by staff |
|---|---|---|---|---|---|
| 1 | $30K | $3.1K | 10 min | 4 | 4.8 |
| 2 | $60K | $7.4K | 14 min | 6 | 4.8 |
| 3 | $120K | $14.9K | 16 min | 8 | 9.2 |
| 4 | $240K | $27.3K | 19 min | 10 | 8.4 |
| 5 | $480K | $49.6K | 22 min | 10 | 12.8 |

- `BUSINESS.diner.income` was 40 to 560, now 2,500 to 40,000. **Reckoned from your 8 to 20 minutes, not measured against the garage.** Level 5 earns more than the late garage and club together: please look at it when the economy of all three is done.
- **By hand**, level 1: 9 to 10 plates a minute; $2.8K to $5K a minute in tips, the upper end for a bot that waits for four plates. Not yet compared with special jobs (1.3 to 1.7 x is the goal).
- **Lunch**: 8.9 -> 9.9 cars a minute with a queue. With mechanics alone it was nothing, because everybody waits for the valet: so he eats too, and the buff is 1.4 instead of 1.25.

## Checks
- Full gameplay check: `--part 1/2` 705 ok, `--part 2/2` 414 ok, 0 failed (163 and 146 s with two processes). Everything for sale is measured.
- 15 new jobs: `till`, `dinerLevels`, `dinerStaff`, `dinerHand` (five minutes well, five clumsily), `dinerLeave`, `dinerGuide`, `lunchRun`, `lunchBusy`, `lunchWorth`, `townHour1-2` (ten minutes of a busy town each), `trafficGas`, `trafficQuickfit`, `trafficTow`, `clubGuide`.
  60 minutes of a busy town in all, with other random numbers (20 + 2 x 10 + 2 x 10): clean. `lunchBusy` (VIP, express, mystery) was added after the full run: 5 ok on its own. Not done: lunch with a star customer.
- `saves` asked that tills stay exactly equal; the diner earns now, so it asks that nothing gets less.
- `vite build` fine; `asset-check --type diner`: coplanar and mesh ok; sound names: 0 problems. The two full parts ran before the stand-in sounds went in (Node does not play them).

## Seen in the browser (430x932, silent)
Buying it on its pad and the building site, first visit with the guide, serving, a clap, levels 2 to 5, lunch at the hatch and at the table, two fed mechanics, the club's tag. 183 draw calls at level 5 with everybody there.
**Not seen**: visitors' cars (only checked in Node, both places are still closed), boxes inside the truck (they stay with the player, how it looks is open), a real phone, a real thumb. No comparison of draw calls with the old game.

## Decisions
- P bay of the diner moved from x 4.5 to x -5.7, beside the lunch boxes; upgrade pad to x -8.5. Otherwise the guests' tables would stand in the bay and you would pay by accident with a tray in your hands.
- Whatever else you carry rides on the tray. Walk off and the plates go back to the cook, the boxes stay.
- While you serve, staff leave a plate for 12 s. If you only stand and watch, they do it.
- The cook is only the picture in the hatch; the cook model is not used.

## Open
- Quick-Fit: a truck in its P bay blocks the visitors' way. `VISITS.gas` still stops 0.2 to 0.3 m too close to the pump.
- Guests and waitresses walk through each other and through the player.
- `guideTown`: the limit for a whole search is 1.5 ms instead of 1. The unchanged G3 code needs 1.2 to 1.4 ms on this Mac today; the limit for a frame is as before.

## Needs from others
- `sound`: `plate-up` (cook's bell), `plate-take`, `plate-down`, `tip`, `terrace-clap`, `lunch-open`, `lunch-table`, `lunch-done`. Stand-ins are in `sounds.js` (one line, I touched your file for it).
