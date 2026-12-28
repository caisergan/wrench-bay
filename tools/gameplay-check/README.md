# Gameplay check

`node tools/gameplay-check/run.mjs` proves that nothing is sold that does not work. It runs the real game (state, world, staff, cars, models) in
plain Node, with stand-ins only for the renderer, the interface and the joystick (`lib/`). About 80 seconds with four processes; `WORKERS=2` before the command uses fewer.

| Job | What it checks |
|---|---|
| places | `soon` flags match the code (`auditPlaces`), such a place has a sign but no pad, price or manager; the dev tool can still give it |
| goals | the top card's goals never lead to a "soon" place, the ferry is the last goal and can be bought, removing the flags brings all 28 levels back |
| missions | only missions that can be finished, every kind of purchase counts, impossible ones are swapped, "Earn" follows the income, old saves keep progress |
| saves | every dev preset, with and without the six places, new and older formats: loads into a running world with and without the flags, loses nothing |
| flowLate1, 2, 3, 4 | 25 minutes of the late garage each, other random numbers: never 60 s without a finished car while cars wait, whoever drives gets on (`lib/flow.mjs`, also in perfectPay* and townHour*) |
| notThrown | a car drives right through the player's car at the edge of the lot, 40 times: nobody is thrown out at the side |
| makesRoom, fetchedHome | whoever stands in the player's way backs up (valet on the lot, town car in the street); a car the crew brings home gets over the exit lane into nobody |
| wayOutLane, Lift, Truck, Foot | the player's car (200 places), the truck and the player on foot (60 each) put into every kind of neighbour and into walls: out within 3 s with a thumb, then two metres on; `WHY=1` prints the way of whoever stays in |
| shutIn, backOff | the pocket that stood still for good; seven minutes in which no leaving car stands in another |
| garage, paint, upgrades, wash, lounge, dispatcher, managers, paintAndFerry | the measured effect of everything that is for sale |
| offersCrew, offersGarage, offersTown (2), offersLate (2) | 200 special jobs, 50 at each of four stages, played well, slowly, wrongly, ignored, left alone, left for town: every one ends, no lift is blocked, the garage never stops |
| specialRules | when an offer may come, what ignoring one costs (nothing), the lift the valet keeps free, saves in the middle of every phase, old saves |
| specialJobs | the clues never lie and always solve the fault, every check spot can be reached between full lifts, the express time against a real way, honours |
| starShops, starAlone, starAlone2, starRules, starReload, starPhotos | star customer: every shop in turn and with one of them missing, left alone in every phase, a place kept free, a reload in every phase, the twelve photos |
| catBusy, catLate, catCrew | six or seven minutes of a busy garage with a player who works and drives: the cat is never under a car, in a wall, in a person or on a lift, a car it lies on never moves (three frames after the game has thrown the player's car more than 0.42 m in one frame do not count; `LONG=1` prints them) |
| catComes, catPlayer, catReload, catWorth | its three visits, bowl, tin and lunch box; stroking, rub, present, golden wrench, a car the player wants; a save in every act; as many cars a minute with it as without |
| fishGood, fishClumsy, fishAll | fishing with the stick alone, well, slowly, greedily (never gives line), sideways, not at all: how many are caught, how long one takes, nothing is lost but the fish; rod, line, float and feet where they belong; full board, shoals, the big one |
| fishLeave, fishBucket, fishReload, fishWorth | he walks within 0.7 s in every phase, passing by never starts it; fish box, pay, a fish for the cat; a save in every phase; half of what special jobs bring |
| trialRules | the time trial without a world: hundreds of laps by thumbs of all kinds with the game's own handling; who knows the way is quicker, medal times for every vehicle, the ghost, its size, what ends a lap and what does not |
| trialLap, trialLeave, trialReload | laps in the real town, no cone in a wall; four laps half or wholly on the pavement with people there: they step back, nobody is in the car's side; nine laps in the busy town: no other car's real shape within 5 cm of a standing cone, the corner onto Harbor Street free when he comes out; every way out, driving through, a car on the hook, a quick start, a classic; a save in every phase, odd saves |
| trialSeen | what a phone's camera shows of a lap: the car, every gate a good second before one is there, lamps and board at the start |
| findsPlaces, findsPlaces2 | the sixteen golden wrenches in six states of the town: each lies on something and in nothing, he can walk to it, the camera sees it, it is off roads, bays, pads, fishing and the trial |
| findsHour1 to 6 | an hour of a busy town in six parts: no car's real shape near a wrench or him beside it |
| findsTake, findsRules, findsReload | the find with the stick, saved at once, all sixteen and the cap; full hands, running by, at the wheel, the cat; a save in every step, the next town, old saves |
| gullsPerch, gullsHour1 to 4, gullsScare | every place to sit is there; half an hour along the quay: through nothing, never two in one place, no jump, more gliding than flapping; horn, somebody close, the fisherman, the bucket, following a ship, a reload, what they cost |
| ferryTurns1 to 4 | ten turns of the ferry, other random numbers each: the player on the square, along the quay, round the block in the truck, in the time trial; nobody in anybody or in the water, nobody on the ramp or under the barrier while it moves, nobody left behind |
| ferryBlocked, ferryReload, ferryWay | the player in every place where he is in the way: all wait, ask with the horn, go on; a save in every part of a turn; the ship's way touches nothing |
| ferrySail | setting sail: "Set sail!", convoy through the lane, on foot aboard, voyage, next town, and from there once more: nobody in anybody, truck, classic and cat aboard, gems kept, nothing left behind, the stick is his |
| ferrySailTruck, Leave, Reload, Skip | aboard at the wheel of his own truck; he walks away in three stages and asks again; the game closed at ten moments (always the old town with the ticket or the new one); a touch, early, once, twice |
| openings, specialPay | a building is made while its site stands, the yard's wrecks one a frame; what a special job pays in a small and a big town |
| perfectTurn, perfectPay, perfectPayGarage, perfectPayLate | a hit, too early, too late, standing still, in a row, where there is no ring; what it is worth to somebody who hits 70 % |
| driveCourses, driveSmooth, driveRough, driveRules | test drive in the real streets (`bootGame(save, { env: true })`): gates off every other car's way, smooth / rough / left standing, saves in the middle |
| atTheWheel | whoever moves on their own wheels has somebody behind the glass: a rescue to the lane, the truck into its shed |
| passFull, Half, Stops (2), Slow | the player tows a car round the block through full traffic at five kinds of speed: nobody drives into truck or towed car (real shapes), nobody through anybody, nobody waits over 4 s while the other lane is open |
| passAcross, passHook (2), passLane | the truck across both lanes for 20 s; hooking up at each of the eleven places; the truck drifts into its lane and never fights the stick |
| passDriver, passJams, passRate | the hired tow driver in full traffic, call after call; cars a minute at the garage with a truck on tour |
| liftKept (2), liftMeets | the player boards while one lift is left: it stays theirs with a valet, a wreck, a towed car, a special job waiting; a car backing off the only lift |
| peopleDoors | the player drives off 0.6 s after stepping up to a car, is on the work mat a second after leaving the wheel, never hangs in a door |
| peopleWork | every job has its own movement, the lift comes down for the bonnet, nobody walks through a car, the driver is who gets out, customers and crew pass the time |
| projectBubble, Woody, Surfvan, Hotrod, Finback, Gt | each classic from the pad to the money with the stick, with and without truck, Spray Bay, crew and showroom; no lift or booth stays blocked |
| projectReload | the save is loaded into a new world at 14 moments of the way: nothing lost, there is a next step, it can be finished |
| projectRules, projectShare | offers, no loss, crew and customers first, a booth without a colour, the ferry, three cars in the showroom, a buyer, one truck for everything |
| clubStars, clubStaff, clubNobody | the Platinum Club: three stars, none, one bump; staff alone never the third; without staff cars wait and nobody gets angry |
| clubWish | the quiet word when the last side waits: no bell, not too often, enough time to come over |
| clubGuide | the first visit while a rescue call waits: the club's own steps go first |
| clubSeats, clubLeave, clubReload, clubOpens | guests sit and get up; the player leaves, or the game is saved and loaded, in each of 8 phases; a gold VIP on the lot when the club opens |
| clubBar, clubCrew, clubMore, clubManager | what each piece of its chain, the place itself and its manager change |
| clubHour1, 2, 3 | an hour of a busy club: nobody stuck, no car in another, nobody walks through a car or is in two places |
| till | the diner's till: the same money with and without the player, the cap, offline, walking past |
| dinerLevels | what each of the five levels brings: money, seats, meals |
| dinerStaff, dinerHand | staff alone at levels 1 and 5, five minutes by hand well and five clumsily: as many plates as wishes, nobody waits for ever, nobody walks through a table |
| dinerLeave, dinerGuide | the player leaves with plates, the game is closed in each phase of a meal, the diner grows while guests sit; the first visit, with a rescue call waiting |
| gasLevels, pitLevels | what each of the five levels of Pump & Go and Quick-Fit brings: money, cars, places |
| shopFirst, shopSecond, shopMarket, shopBot, shopWalk | Pump & Go's market, eight minutes each at level 1, 3 and 5: the boss stands by, fills by hand, runs about in between. Order of every trip, nobody in a car, pump, hose or person, how long a full car waits for its driver, the pavement stays free (`WHY=1` prints the times) |
| shopMoney, shopInTheWay, shopLeave1 to 4 | the till earns the same with and without them; the boss stands where they want to go; leaving, closing the game and a new level in every step |
| gasStaff, pitStaff | staff alone at levels 1 and 5: always, slowly; nobody walks through anybody, no car in another |
| gasHand, pitHand | the toys four minutes well and clumsily: round numbers, globe, bands, a record that stays, no harm done |
| gasLeave, pitLeave | the player leaves, the game is closed, a new level is bought, in every phase: hands free, it goes on |
| gasGarage, placesGuide | filled cars that become the garage's customers and the bonus; the first visits |
| townHour1, 2 | ten minutes of a busy town each: diner, gas station, Quick-Fit, garage in turn; nobody stuck, no car in another, nobody in two places |
| lunchRun, lunchBusy, lunchWorth | one after the other, also with a VIP or a special job in the garage, valet too, not hungry = the box waits, save, truck; cars a minute with and without |
| trafficGas, trafficQuickfit, trafficTow | visitors' cars: come and go unseen, touch nothing, stop for the player, let a tow pass |
| guide, guideTown | a player who only follows the guide gets to the third purchase; targets change calmly; the trail from 200 places to every target never goes through anything, and what a search costs |

`project-income.mjs [stage:car ...]` measures what a project brings a minute against an active player without one (half a minute).
`lib/project-bot.mjs` takes a wreck the whole way, `browser/page-project.mjs` lets it play in the page. Without arguments the measurement ends with the time
from "garage complete" to the ferry (`pace.mjs`, worked out from the measured rates).

`club-income.mjs [runs] [town | late] [from=5]`: what the club brings at every point of its chain, staff alone and with the player, and when a piece has paid for
itself (half a minute a run). `lib/club-bot.mjs` plays there, `browser/page-club.mjs` in the page.

`place-income.mjs [table]`: garage, Spray Bay and club by staff at three stages, what each toy brings by hand, prices and pay-back of the side businesses (a minute). `lib/places-bot.mjs` plays pump and pit stop,
`browser/page-places.mjs` in the page; `lib/people.mjs` watches that nobody walks through anybody.

`thumb.mjs` and `thumb-drop.mjs`: the same with a person's stick (late, a few degrees off) for pushing the wreck and putting it down, 10 to 20 seconds each.
The bot hides what is hard for a thumb: use these before you believe that something is easy. A second `bootGame()` in the same process loads its save into the world that is there (one world a process).

`lib/diner-bot.mjs` carries plates (`createWalker` in it walks anywhere along the guide's own way finder), `browser/page-diner.mjs` lets it play in the page.

`browser/page-cat.mjs` films the cat's scenes in the page.

`browser/page-fish.mjs`: fishing in the page, `hands(20)` plays with a real finger on the glass and keeps a diary.

`browser/page-finger.mjs`: the test player plays in the page with a real finger (pointer events) and watches whether cars drive through each other or jump.
`browser/page-strip.mjs` stops the page's clock and moves it by hand: sheets of pictures of any moment, frame by frame, and silent films (`shots.mjs` receives the pictures).

`lib/guide-bot.mjs` only follows the guide; `browser/page-guide.mjs` lets it play in the page and freezes the game at a target for a look (`pg.stopAt('part')`).

`lib/bot.mjs` is a player that steers the real joystick (repairs, drives, takes special jobs). `browser/page-bot.mjs` lets it play in the page.
`node tools/gameplay-check/income.mjs [runs] [stage | player ...]` compares what four kinds of players earn and how fast they complete the garage.

`SEED=1` before the command: other random numbers (what is green with one set only is luck).
The money of the whole game, from an empty save to the ferry, is measured in `tools/balance` (`curve.mjs`, `hands.mjs`, `places.mjs`).

On a busy Mac: `WORKERS=2`, and `--part 1/2`, then `--part 2/2` (together everything; the last part says whether all that is sold was measured).

A new entry in a shop table (`UNLOCKS`, `PAINT_UNLOCKS`, `VIP_UNLOCKS`, `UPGRADES`, `PRO_UPGRADES`, `MANAGERS`, `BOOSTS`, `PROPERTIES`) fails the check until a job
measures its effect with `t.row('TABLE.id', promise, measured, pass)`. `--table` prints that table, job names as arguments run only those.

`browser/page-trial.mjs`: the time trial in the page, `bot()` drives laps, `hands()` with a finger on the glass, `along(lat)` the same way without a lap, `gates(ps, name)` a picture of every gate, `hidden(s, lat)` what stands before one, `rate()` and `cost(ps)` a lap's frame rate and frame time against ordinary driving, `film(ps, scene)`; the thumb itself is `lib/trial-thumb.mjs`, the same as in the checks.
